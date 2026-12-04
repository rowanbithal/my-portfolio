"use client";

import { useRef, useState } from "react";
import { mulberry32, PreviewFrame, usePlayback, useTicker } from "./playback";

/*
  House prices: the forest's trees "vote" one at a time. Each tree's
  prediction drops into a pixel histogram, and the running mean (the
  forest's estimate) settles as more trees land.
*/

const TREES = 60;
const BINS = 26;
const ROWS = 10;
const LO = 470_000;
const HI = 760_000;
const HOLD = 30;
const CELL = 10;
const GAP = 2;

const PREDICTIONS = (() => {
  const rand = mulberry32(7);
  return Array.from({ length: TREES }, () => {
    // Sum of uniforms: a soft bell around £612k.
    const z = (rand() + rand() + rand() + rand() - 2) / 0.58;
    return Math.round((612_000 + z * 52_000) / 100) * 100;
  });
})();

const binOf = (v: number) =>
  Math.max(0, Math.min(BINS - 1, Math.floor(((v - LO) / (HI - LO)) * BINS)));

const gbp = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");

export function HousePricesPreview({ active = true, className }: { active?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ref, active);
  const [tick, setTick] = useState(18);
  useTicker(playback.playing, 120, () => setTick((t) => (t + 1) % (TREES + HOLD)));

  const landed = playback.reduced ? TREES : Math.min(TREES, Math.max(1, tick));
  const counts = new Array<number>(BINS).fill(0);
  for (let i = 0; i < landed; i++) counts[binOf(PREDICTIONS[i])]++;
  const latestBin = landed < TREES || !playback.reduced ? binOf(PREDICTIONS[landed - 1]) : -1;
  const mean = PREDICTIONS.slice(0, landed).reduce((a, b) => a + b, 0) / landed;
  const meanX = ((mean - LO) / (HI - LO)) * BINS * (CELL + GAP);
  const W = BINS * (CELL + GAP) - GAP;
  const H = ROWS * (CELL + GAP) - GAP;
  const done = landed === TREES;

  return (
    <PreviewFrame
      frameRef={ref}
      name="house prices · random forest"
      label="Animated preview: predictions from individual decision trees stack into a histogram and settle into one price estimate."
      playback={playback}
      frame={tick}
      className={className}
    >
      <div className="absolute inset-0 flex items-stretch gap-4 p-3">
        <svg viewBox={`0 -8 ${W} ${H + 8}`} className="h-full min-w-0 flex-1" preserveAspectRatio="xMidYMax meet">
          {counts.map((c, b) =>
            Array.from({ length: ROWS }, (_, r) => {
              const filled = r < c;
              const top = r === c - 1;
              return (
                <rect
                  key={`${b}-${r}`}
                  x={b * (CELL + GAP)}
                  y={H - (r + 1) * (CELL + GAP) + GAP}
                  width={CELL}
                  height={CELL}
                  rx={1}
                  className={
                    filled
                      ? top && b === latestBin && !done
                        ? "fill-(--color-accent)"
                        : "fill-(--color-accent)/40"
                      : "fill-(--color-faint)"
                  }
                />
              );
            }),
          )}
          <line
            x1={meanX}
            x2={meanX}
            y1={-8}
            y2={H}
            strokeWidth={2}
            strokeDasharray="3 3"
            className="stroke-(--color-accent) transition-[x1,x2] duration-200 motion-reduce:transition-none"
          />
        </svg>
        <div className="flex w-28 shrink-0 flex-col justify-center gap-1 font-mono text-[10px] text-(--color-muted) tabular-nums">
          <span className="tracking-[0.14em] uppercase">trees</span>
          <span className="text-xs text-(--color-ink)">
            {landed}/{TREES}
          </span>
          <span className="mt-1 tracking-[0.14em] uppercase">{done ? "estimate" : "running mean"}</span>
          <span className="text-sm font-semibold text-(--color-accent)">{gbp(mean)}</span>
        </div>
      </div>
    </PreviewFrame>
  );
}
