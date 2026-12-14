"use client";

/*
  Survive, the home hero's game (logic in src/lib/grid/game.ts): score
  line, canvas, status, "Play again" and the touch pad.

  Until someone clicks, the bots forage the food on their own (the "demo"
  phase; kept still under prefers-reduced-motion). A click, tap, or Enter
  on the focused board drops the player in. It never takes focus on its
  own, and steering keys only work while the board has focus, so the page
  still scrolls normally. A game in progress pauses when focus moves
  elsewhere or someone clicks or taps outside the board; everything pauses
  off-screen and in a hidden tab.

  The command palette's "Play the grid game" (and `play` in its terminal)
  scrolls to it and focuses it: GRID_GAME_EVENT on the home page, or a
  visit to /#play from anywhere else.
*/

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GAME_HZ,
  GRID_GAME_EVENT,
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

export function SurviveBoard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(createGame(Date.now(), undefined, true));
  const pal = useRef<Palette | null>(null);
  const [hud, setHud] = useState({
    score: 0,
    bots: 2,
    secs: 0,
    phase: "demo",
    caughtBy: 0,
    player: "",
    food: "",
  });
  const [best, setBest] = useState(0);
  const [announce, setAnnounce] = useState("");
  // Whether the visitor is "at" the board, and whether it's on screen.
  // Engaged follows focus for keyboard users, but on touch it follows taps:
  // iOS Safari doesn't focus a tapped button, so a tap on the arrow pad
  // blurs the board with nowhere to go. Only focus moving somewhere else,
  // or a tap or click outside the board, disengages it.
  const [focused, setFocused] = useState(false);
  const onScreen = useRef(true);
  const reduced = useRef(false);
  const paused = !focused && hud.phase !== "demo";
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

  // The palette (or a link to /#play) brings the board into view
  // and focus.
  useEffect(() => {
    const show = () => {
      rootRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      canvasRef.current?.focus({ preventScroll: true });
    };
    if (window.location.hash === "#play") show();
    window.addEventListener(GRID_GAME_EVENT, show);
    return () => window.removeEventListener(GRID_GAME_EVENT, show);
  }, []);

  // A press anywhere outside the board pauses a game in progress.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  // Pause while scrolled off-screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      onScreen.current = e.isIntersecting;
    });
    io.observe(rootRef.current!);
    return () => io.disconnect();
  }, []);

  // The loop: bots move on ticks; paused in a hidden tab (and
  // off-screen, and mid-game without focus).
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
      // Steering keys stay on the board: no page scroll.
      e.preventDefault();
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

  // Swipes on the board, for touch. A tap focuses the board.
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
    "flex h-11 w-11 touch-manipulation items-center justify-center rounded-md border border-line font-mono text-sm text-(--color-ink) active:border-(--color-accent) active:text-(--color-accent)";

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
      id="play"
      onKeyDown={onKey}
      onFocus={() => setFocused(true)}
      onPointerDown={() => setFocused(true)}
      onBlur={(e) => {
        // relatedTarget is null when focus goes nowhere (a tapped button on
        // iOS, or the page itself): the outside-press listener covers that.
        const to = e.relatedTarget as Node | null;
        if (to && !e.currentTarget.contains(to)) setFocused(false);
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
        data-player={hud.player}
        data-food={hud.food}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className="mt-3 block aspect-square w-full cursor-pointer touch-none rounded-[2px] outline-offset-4 focus-visible:outline-2 focus-visible:outline-(--color-accent)"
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
