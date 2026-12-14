"use client";

/*
  The Survive game board (logic in src/lib/grid/game.ts): score line,
  canvas, status, "Play again" and the touch pad. Used in two places:

  - inline, as the home hero's signature element. Until someone clicks,
    the bots forage the food on their own (the "demo" phase; kept still under
    prefers-reduced-motion). A click, tap, or Enter on the focused board
    drops the player in. It never takes focus on its own, and arrow keys
    only steer while the board has focus, so the page still scrolls
    normally. A game in progress pauses when focus leaves the board; all of
    it pauses off-screen and in a hidden tab.
  - in the easter-egg <dialog> (survive-game.tsx), where it takes focus
    straight away.
*/

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GAME_HZ,
  KEY_DIRS,
  createGame,
  join,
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
  if (g.phase === "demo") return; // no player yet
  ctx.fillStyle = pal.accent;
  cell(ctx, g.px * pitch, g.py * pitch, size, radius);
  ctx.fillStyle = pal.onAccent;
  eye(ctx, g.px * pitch, g.py * pitch, size, g.pdx, g.pdy, g.phase === "over");
}

export function SurviveBoard({ inline = false }: { inline?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(createGame(Date.now(), undefined, inline));
  const pal = useRef<Palette | null>(null);
  const [hud, setHud] = useState({
    score: 0,
    bots: 2,
    secs: 0,
    phase: inline ? "demo" : "ready",
    caughtBy: 0,
    player: "",
    food: "",
  });
  const [best, setBest] = useState(0);
  const [announce, setAnnounce] = useState("");
  // Inline only: whether focus is inside the board, and whether it's on screen.
  const [focused, setFocused] = useState(!inline);
  const onScreen = useRef(true);
  const reduced = useRef(false);
  const paused = inline && !focused && hud.phase !== "demo";
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const sync = useCallback(() => {
    const g = game.current;
    setHud((h) => {
      const next = {
        score: g.score,
        bots: g.bots.length,
        secs: g.phase === "demo" ? 0 : survivedSeconds(g),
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
    // Keep focus on the board as "Play again" goes away.
    canvasRef.current?.focus({ preventScroll: true });
    setAnnounce("New game. Use the arrow keys or WASD.");
    sync();
    paint();
  }, [paint, sync]);

  // Demo → the player joins where the bots aren't.
  const enter = useCallback(() => {
    const g = game.current;
    if (g.phase !== "demo") return false;
    join(g);
    setAnnounce("You're in. Use the arrow keys or WASD to move.");
    sync();
    paint();
    return true;
  }, [paint, sync]);

  const go = useCallback(
    (dx: number, dy: number) => {
      const g = game.current;
      if (g.phase === "over") return;
      enter();
      move(g, dx, dy);
      sync();
      paint();
    },
    [paint, sync],
  );

  useEffect(() => {
    setBest(readBest());
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  // Inline: pause while scrolled off-screen.
  useEffect(() => {
    if (!inline) return;
    const io = new IntersectionObserver(([e]) => {
      onScreen.current = e.isIntersecting;
    });
    io.observe(rootRef.current!);
    return () => io.disconnect();
  }, [inline]);

  // The loop: bots move on ticks; paused in a hidden tab (and, inline,
  // off-screen or without focus).
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || !onScreen.current || pausedRef.current) return;
      // The demo is decoration: it stays still under reduced motion.
      if (game.current.phase === "demo" && reduced.current) return;
      if (now - last < 1000 / GAME_HZ) return;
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
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const dir = KEY_DIRS[e.key];
    const g = game.current;
    if (dir) {
      // Steering keys stay on the board: no page scroll, and they don't
      // feed the footer's Konami-code listener mid-game.
      e.preventDefault();
      e.stopPropagation();
      if (g.phase === "over") return;
      go(dir[0], dir[1]);
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && e.target === canvasRef.current) {
      if (g.phase === "demo") {
        e.preventDefault();
        enter();
      } else if (g.phase === "over") {
        e.preventDefault();
        restart();
      }
    }
  };

  // Swipes on the board, for touch. A tap focuses the board (inline).
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    canvasRef.current?.focus({ preventScroll: true });
    // The first click only brings the player in; swipes steer after that.
    swipe.current = enter() ? null : { x: e.clientX, y: e.clientY };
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

  const verb = (
    <>
      <span className="pointer-coarse:hidden">click</span>
      <span className="hidden pointer-coarse:inline">tap</span>
    </>
  );
  const status =
    hud.phase === "over" ? (
      `caught by bot ${hud.caughtBy} · enter to retry`
    ) : hud.phase === "demo" ? (
      <>{verb} the board to join in</>
    ) : paused ? (
      <>paused · {verb} the board to resume</>
    ) : hud.phase === "ready" ? (
      "arrows / wasd · eat the pale squares"
    ) : (
      "dark bots can see you"
    );

  return (
    <div
      ref={rootRef}
      onKeyDown={onKey}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (inline && !e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <dl className="flex gap-4 font-mono text-xs text-(--color-muted)">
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
        aria-label={`Survive game board. Score ${hud.score}, ${hud.bots} bots. Use the arrow keys or WASD to move.`}
        tabIndex={0}
        autoFocus={!inline}
        data-player={hud.player}
        data-food={hud.food}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className={`mt-3 block aspect-square w-full touch-none rounded-[2px] outline-offset-4 ${
          inline ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-(--color-accent)" : ""
        }`}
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
      <div
        className="mt-3 hidden grid-cols-3 justify-center gap-1.5 pointer-coarse:grid"
        style={{ gridTemplateColumns: "repeat(3, 2.75rem)" }}
      >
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
  );
}
