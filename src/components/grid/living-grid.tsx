"use client";

/*
  The living grid (docs/STYLE_GUIDE.md, "Pixel grid"): the home hero's
  signature element. It opens by spelling "RB", the letters turn into food,
  and a few accent pixel-bots forage it greedily while keeping out of each
  other's way. Modes: agents, Conway's Life (seeded from what's on the
  grid), and draw. The canvas is decorative (aria-hidden); every control
  is a real button.

  Motion: ~12 ticks/s on requestAnimationFrame, paused off-screen and in a
  hidden tab; under prefers-reduced-motion it starts still, with play one
  click away.
*/

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Mode } from "@/lib/grid/sim";
import { GridEngine, type GridStats } from "./engine";

const MODES: Mode[] = ["agents", "life", "draw"];
const ACTION: Record<Mode, { label: string; title: string }> = {
  agents: { label: "feed", title: "Drop some food for the agents" },
  life: { label: "seed", title: "Drop a glider into the field" },
  draw: { label: "clear", title: "Clear the painted cells" },
};

// Until the canvas paints, the wrapper shows the empty grid as a CSS
// pattern (faint cells, page-coloured gaps), so there's no blank flash
// and no layout shift: the box's size comes from aspect-ratio alone.
const PLACEHOLDER: CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, transparent calc(100% - var(--gg)), var(--color-bg) calc(100% - var(--gg)))",
    "linear-gradient(to bottom, transparent calc(100% - var(--gg)), var(--color-bg) calc(100% - var(--gg)))",
    "linear-gradient(var(--color-faint), var(--color-faint))",
  ].join(","),
  backgroundSize:
    "calc((100% + var(--gg)) / var(--gc)) 100%, 100% calc((100% + var(--gg)) / var(--gr)), 100% 100%",
};

function caption(s: GridStats | null) {
  if (!s) return { stat: " ", hint: "" };
  if (s.mode === "agents") {
    if (s.intro) return { stat: "hello", hint: "agents arriving…" };
    return {
      stat: `${s.agents} agents · ${s.food} food`,
      hint: "{v} to drop food",
    };
  }
  if (s.mode === "life") return { stat: `gen ${s.gen} · ${s.alive} alive`, hint: "{v} a cell to flip it" };
  return { stat: `${s.alive} painted`, hint: "{v} or drag to paint" };
}

export function LivingGrid({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const engine = useRef<GridEngine | null>(null);
  const [stats, setStats] = useState<GridStats | null>(null);
  const [playing, setPlaying] = useState(true);
  const mode = stats?.mode ?? "agents";

  useEffect(() => {
    const e = new GridEngine(canvasRef.current!, wrapRef.current!, tipRef.current!, setStats);
    engine.current = e;
    setPlaying(e.isPlaying());
    return () => {
      e.destroy();
      engine.current = null;
    };
  }, []);

  const pick = (m: Mode) => engine.current?.setMode(m);
  const toggle = () => {
    const next = !playing;
    engine.current?.setPlaying(next);
    setPlaying(next);
  };

  const { stat, hint } = caption(stats);
  const btn =
    "rounded-md px-1.5 py-2 transition-colors hover:text-(--color-accent) motion-reduce:transition-none";

  return (
    <div className={className}>
      <div
        ref={wrapRef}
        className="relative aspect-[2/1] [--gc:18] [--gg:3px] [--gr:9] md:aspect-square md:[--gc:16] md:[--gg:4px] md:[--gr:16]"
        style={PLACEHOLDER}
      >
        <canvas
          ref={canvasRef}
          aria-hidden
          className="absolute inset-0 h-full w-full cursor-crosshair touch-manipulation"
        />
        <div
          ref={tipRef}
          aria-hidden
          hidden
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-md border border-line bg-(--color-surface) px-2 py-1 font-mono text-[11px] whitespace-nowrap text-(--color-ink) shadow-sm"
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 font-mono text-xs text-(--color-muted)">
        <div role="group" aria-label="Grid mode" className="flex items-center">
          <span aria-hidden className="pr-0.5">[</span>
          {MODES.map((m, i) => (
            <span key={m} className="flex items-center">
              {i > 0 && <span aria-hidden>·</span>}
              <button
                type="button"
                aria-pressed={mode === m}
                onClick={() => pick(m)}
                className={`${btn} mx-0.5 ${
                  mode === m ? "bg-(--color-accent-soft) text-(--color-accent)" : ""
                }`}
              >
                {m}
              </button>
            </span>
          ))}
          <span aria-hidden className="pl-0.5">]</span>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            title={ACTION[mode].title}
            onClick={() => engine.current?.action()}
            className={btn}
          >
            {ACTION[mode].label}
          </button>
          <span aria-hidden>·</span>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause the grid" : "Play the grid"}
            className={`${btn} min-w-[calc(5ch+0.75rem)]`}
          >
            {playing ? "pause" : "play"}
          </button>
          <span aria-hidden>·</span>
          <button
            type="button"
            title="Start over"
            onClick={() => engine.current?.reset()}
            className={btn}
          >
            reset
          </button>
        </div>
      </div>
      <p aria-hidden className="truncate px-1.5 font-mono text-[11px] text-(--color-muted)">
        <span className="text-(--color-ink)">{stat}</span>
        {hint && (
          <>
            {" · "}
            <span className="pointer-coarse:hidden">{hint.replace("{v}", "click")}</span>
            <span className="hidden pointer-coarse:inline">{hint.replace("{v}", "tap")}</span>
          </>
        )}
      </p>
    </div>
  );
}
