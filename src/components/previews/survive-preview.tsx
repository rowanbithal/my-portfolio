"use client";

import { useMemo, useRef, useState } from "react";
import { mulberry32, PreviewFrame, usePlayback, useTicker } from "./playback";

/*
  Survive.io: a handful of pixel bots roam a mini map, each heading for the
  nearest food pellet and leaving a short fading trail. Eaten pellets
  respawn elsewhere, and the HUD counts the reward up.
*/

const COLS = 40;
const ROWS = 12;
const CELL = 10;
const GAP = 2;
const BOTS = 5;
const PELLETS = 16;
const TRAIL = 3;

type P = { x: number; y: number };
type Bot = { pos: P; trail: P[] };
type Sim = { rand: () => number; bots: Bot[]; pellets: P[]; reward: number; steps: number };

function freeCell(sim: Pick<Sim, "rand" | "pellets"> & { bots: Bot[] }): P {
  for (;;) {
    const p = { x: Math.floor(sim.rand() * COLS), y: Math.floor(sim.rand() * ROWS) };
    const taken =
      sim.pellets.some((q) => q.x === p.x && q.y === p.y) ||
      sim.bots.some((b) => b.pos.x === p.x && b.pos.y === p.y);
    if (!taken) return p;
  }
}

function createSim(): Sim {
  const sim: Sim = { rand: mulberry32(1234), bots: [], pellets: [], reward: 12.4, steps: 0 };
  for (let i = 0; i < BOTS; i++) sim.bots.push({ pos: freeCell(sim), trail: [] });
  for (let i = 0; i < PELLETS; i++) sim.pellets.push(freeCell(sim));
  // Warm up so the first (and reduced-motion) frame already shows trails.
  for (let i = 0; i < TRAIL + 1; i++) stepSim(sim);
  return sim;
}

function stepSim(sim: Sim) {
  sim.steps++;
  for (const bot of sim.bots) {
    const { pos } = bot;
    let best = sim.pellets[0];
    let bestD = Infinity;
    for (const q of sim.pellets) {
      const d = Math.abs(q.x - pos.x) + Math.abs(q.y - pos.y);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
    const dx = Math.sign(best.x - pos.x);
    const dy = Math.sign(best.y - pos.y);
    // Mostly greedy, with a little noise so they don't move in lockstep.
    const r = sim.rand();
    let next: P;
    if (r < 0.12) {
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const [ax, ay] = dirs[Math.floor(sim.rand() * 4)];
      next = { x: pos.x + ax, y: pos.y + ay };
    } else if (dx !== 0 && (dy === 0 || r < 0.56)) {
      next = { x: pos.x + dx, y: pos.y };
    } else {
      next = { x: pos.x, y: pos.y + dy };
    }
    next.x = Math.max(0, Math.min(COLS - 1, next.x));
    next.y = Math.max(0, Math.min(ROWS - 1, next.y));
    const blocked = sim.bots.some((b) => b !== bot && b.pos.x === next.x && b.pos.y === next.y);
    if (blocked) continue;
    bot.trail = [{ ...pos }, ...bot.trail].slice(0, TRAIL);
    bot.pos = next;
    const eaten = sim.pellets.findIndex((q) => q.x === next.x && q.y === next.y);
    if (eaten >= 0) {
      sim.pellets.splice(eaten, 1);
      sim.pellets.push(freeCell(sim));
      sim.reward += 1;
    }
  }
  sim.reward += 0.02 * sim.bots.length;
}

const TRAIL_CLASS = ["fill-(--color-accent)/45", "fill-(--color-accent)/25", "fill-(--color-accent)/12"];

export function SurvivePreview({ active = true, className }: { active?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ref, active);
  const sim = useRef<Sim | null>(null);
  if (!sim.current) sim.current = createSim();
  const [, setFrame] = useState(0);
  useTicker(playback.playing, 170, () => {
    stepSim(sim.current!);
    setFrame((f) => f + 1);
  });
  const s = sim.current;

  const background = useMemo(() => {
    const cells = [];
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++)
        cells.push(
          <rect
            key={`${x}-${y}`}
            x={x * (CELL + GAP)}
            y={y * (CELL + GAP)}
            width={CELL}
            height={CELL}
            rx={1}
            className="fill-(--color-faint)"
          />,
        );
    return cells;
  }, []);

  const W = COLS * (CELL + GAP) - GAP;
  const H = ROWS * (CELL + GAP) - GAP;
  const at = (p: P) => ({ x: p.x * (CELL + GAP), y: p.y * (CELL + GAP) });

  return (
    <PreviewFrame
      frameRef={ref}
      name="survive.io · training"
      label="Animated preview: reinforcement-learning bots moving around a pixel map and gathering food."
      playback={playback}
      frame={s.steps}
      className={className}
    >
      <svg
        viewBox={`-6 -6 ${W + 12} ${H + 12}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        {background}
        {s.pellets.map((p, i) => (
          <rect
            key={`p${i}`}
            {...at(p)}
            width={CELL}
            height={CELL}
            rx={1}
            className="fill-(--color-muted)/55"
          />
        ))}
        {s.bots.map((b, i) =>
          b.trail.map((t, j) => (
            <rect
              key={`t${i}-${j}`}
              {...at(t)}
              width={CELL}
              height={CELL}
              rx={1}
              className={TRAIL_CLASS[j]}
            />
          )),
        )}
        {s.bots.map((b, i) => (
          <rect
            key={`b${i}`}
            {...at(b.pos)}
            width={CELL}
            height={CELL}
            rx={1}
            className="fill-(--color-accent)"
          />
        ))}
      </svg>
      <span className="absolute right-2 bottom-2 rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[10px] text-(--color-muted) tabular-nums">
        bots {BOTS} · reward <span className="text-(--color-accent)">+{s.reward.toFixed(1)}</span>
      </span>
    </PreviewFrame>
  );
}
