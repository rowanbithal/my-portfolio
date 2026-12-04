"use client";

// The easter-egg game (src/lib/grid/game.ts) in a modal <dialog>. Loaded
// lazily, only once someone finds it.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GAME_HZ,
  KEY_DIRS,
  createGame,
  move,
  survivedSeconds,
  tick,
  type Game,
} from "@/lib/grid/game";
import { cell, eye, layoutFor, readPalette, watchPalette, type Palette } from "./palette";

const BEST_KEY = "survive-best";
const GAP = 3;

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    // Storage blocked: the best score lasts for this visit.
  }
}

function draw(canvas: HTMLCanvasElement, g: Game, pal: Palette) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const { size, pitch, radius } = layoutFor(canvas.width, g.size, GAP, dpr);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < g.size; y++) {
    for (let x = 0; x < g.size; x++) {
      const i = y * g.size + x;
      ctx.globalAlpha = 1;
      if (g.food.includes(i)) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = pal.accent;
      } else {
        ctx.fillStyle = pal.faint;
      }
      cell(ctx, x * pitch, y * pitch, size, radius);
      const f = g.flash.get(i);
      if (f) {
        ctx.globalAlpha = f * 0.7;
        ctx.fillStyle = pal.accent;
        cell(ctx, x * pitch, y * pitch, size, radius);
      }
    }
  }
  ctx.globalAlpha = 1;
  for (const b of g.bots) {
    // Wandering bots are muted; once they've spotted you they turn ink.
    ctx.fillStyle = b.chasing ? pal.ink : pal.muted;
    cell(ctx, b.x * pitch, b.y * pitch, size, radius);
    ctx.fillStyle = pal.surface;
    eye(ctx, b.x * pitch, b.y * pitch, size, b.dx, b.dy);
  }
  ctx.fillStyle = pal.accent;
  cell(ctx, g.px * pitch, g.py * pitch, size, radius);
  ctx.fillStyle = pal.onAccent;
  eye(ctx, g.px * pitch, g.py * pitch, size, g.pdx, g.pdy, g.phase === "over");
}

export default function SurviveGame({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(createGame());
  const pal = useRef<Palette | null>(null);
  const [hud, setHud] = useState({
    score: 0,
    bots: 2,
    secs: 0,
    phase: "ready",
    caughtBy: 0,
    player: "",
    food: "",
  });
  const [best, setBest] = useState(0);
  const [announce, setAnnounce] = useState("");

  const sync = useCallback(() => {
    const g = game.current;
    setHud((h) => {
      const next = {
        score: g.score,
        bots: g.bots.length,
        secs: survivedSeconds(g),
        phase: g.phase,
        caughtBy: g.caughtBy,
        // Exposed on the board as data attributes (handy for tests).
        player: `${g.px},${g.py}`,
        food: g.food.join(","),
      };
      return JSON.stringify(h) === JSON.stringify(next) ? h : next;
    });
  }, []);

  const paint = useCallback(() => {
    if (canvasRef.current && pal.current) draw(canvasRef.current, game.current, pal.current);
  }, []);

  const restart = useCallback(() => {
    game.current = createGame();
    setAnnounce("New game. Use the arrow keys or WASD.");
    sync();
    paint();
  }, [paint, sync]);

  const go = useCallback(
    (dx: number, dy: number) => {
      const g = game.current;
      if (g.phase === "over") return;
      move(g, dx, dy);
      sync();
      paint();
    },
    [paint, sync],
  );

  // Open as a modal; Esc / the close button close it.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const d = dialogRef.current!;
    if (!d.open) d.showModal();
    setBest(readBest());
    const onCloseEvt = () => closeRef.current();
    d.addEventListener("close", onCloseEvt);
    return () => d.removeEventListener("close", onCloseEvt);
  }, []);

  // Size the canvas, follow the theme and accent.
  useEffect(() => {
    const c = canvasRef.current!;
    pal.current = readPalette();
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(c.getBoundingClientRect().width * dpr);
      c.width = w;
      c.height = w;
      paint();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const stop = watchPalette((p) => {
      pal.current = p;
      paint();
    });
    return () => {
      ro.disconnect();
      stop();
    };
  }, [paint]);

  // The loop: bots move on ticks; paused in a hidden tab.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 1000 / GAME_HZ) return;
      last = now;
      const g = game.current;
      const wasOver = g.phase === "over";
      if (tick(g)) paint();
      sync();
      if (!wasOver && g.phase === "over") {
        setAnnounce(`Caught by bot ${g.caughtBy}. Score ${g.score}. Press Enter to play again.`);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paint, sync]);

  // Best score.
  useEffect(() => {
    if (hud.phase === "over" && hud.score > best) {
      setBest(hud.score);
      saveBest(hud.score);
    }
  }, [hud.phase, hud.score, best]);

  const onKey = (e: React.KeyboardEvent) => {
    const dir = KEY_DIRS[e.key];
    const g = game.current;
    if (dir) {
      e.preventDefault();
      if (g.phase === "over") return;
      go(dir[0], dir[1]);
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && g.phase === "over") {
      e.preventDefault();
      restart();
    }
  };

  // Swipes on the board, for touch.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx), 0);
    else go(0, Math.sign(dy));
  };

  const pad =
    "flex h-11 w-11 items-center justify-center rounded-md border border-line font-mono text-sm text-(--color-ink) active:border-(--color-accent) active:text-(--color-accent)";

  const status =
    hud.phase === "ready"
      ? "arrows / wasd · eat the pale squares"
      : hud.phase === "over"
        ? `caught by bot ${hud.caughtBy} · enter to retry`
        : "dark bots can see you";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="survive-title"
      onKeyDown={onKey}
      className="m-auto w-[min(calc(100vw-2rem),24rem)] rounded-md border border-line bg-(--color-surface) p-0 text-(--color-ink) shadow-xl backdrop:bg-black/50"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
              You found it
            </p>
            <h2 id="survive-title" className="mt-1 font-serif text-xl font-semibold">
              Survive
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md border border-line px-2.5 py-1.5 font-mono text-xs text-(--color-muted) hover:border-(--color-accent) hover:text-(--color-accent)"
          >
            esc ✕
          </button>
        </div>

        <dl className="mt-3 flex gap-4 font-mono text-xs text-(--color-muted)">
          <div className="flex gap-1.5">
            <dt>score</dt>
            <dd data-testid="survive-score" className="text-(--color-accent) tabular-nums">
              {hud.score}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt>best</dt>
            <dd className="text-(--color-ink) tabular-nums">{Math.max(best, hud.score)}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>bots</dt>
            <dd className="text-(--color-ink) tabular-nums">{hud.bots}</dd>
          </div>
          <div className="ml-auto flex gap-1.5">
            <dt className="sr-only">time</dt>
            <dd className="tabular-nums">{hud.secs}s</dd>
          </div>
        </dl>

        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Game board. Score ${hud.score}, ${hud.bots} bots.`}
          tabIndex={0}
          autoFocus
          data-player={hud.player}
          data-food={hud.food}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          className="mt-3 block aspect-square w-full touch-none"
        />

        <p className="mt-3 font-mono text-xs text-(--color-muted)" data-phase={hud.phase}>
          {status}
        </p>
        {hud.phase === "over" && (
          <button
            type="button"
            onClick={restart}
            autoFocus
            className="mt-3 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) hover:opacity-90"
          >
            Play again →
          </button>
        )}

        {/* On-screen pad for touch screens. */}
        <div className="mt-3 hidden grid-cols-3 justify-center gap-1.5 pointer-coarse:grid" style={{ gridTemplateColumns: "repeat(3, 2.75rem)" }}>
          <span />
          <button type="button" aria-label="Up" className={pad} onClick={() => go(0, -1)}>↑</button>
          <span />
          <button type="button" aria-label="Left" className={pad} onClick={() => go(-1, 0)}>←</button>
          <button type="button" aria-label="Down" className={pad} onClick={() => go(0, 1)}>↓</button>
          <button type="button" aria-label="Right" className={pad} onClick={() => go(1, 0)}>→</button>
        </div>

        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </div>
    </dialog>
  );
}
