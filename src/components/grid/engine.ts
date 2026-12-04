// The living grid's imperative side: canvas, loop, pointer, palette.
// React owns the controls; this owns everything that runs 12 times a second,
// so nothing in the loop causes a React render.

import {
  EMPTY,
  LIVE,
  RESOURCE,
  ROCK,
  TICK_HZ,
  countCells,
  createWorld,
  describeCell,
  dropResource,
  glow,
  hasTrail,
  idx,
  inBounds,
  introReveal,
  paintCell,
  seedGlider,
  setMode,
  step,
  type Mode,
  type World,
} from "@/lib/grid/sim";
import { cell, eye, layoutFor, readPalette, watchPalette, type Palette } from "./palette";

export interface GridStats {
  mode: Mode;
  agents: number;
  food: number;
  alive: number;
  gen: number;
  intro: boolean;
}

const WIDE = "(min-width: 768px)";
const REDUCED = "(prefers-reduced-motion: reduce)";
const HOVER = "(hover: hover) and (pointer: fine)";
const INTERVAL = 1000 / TICK_HZ;

export function dimsFor(wide: boolean): [number, number] {
  return wide ? [16, 16] : [18, 9];
}

export class GridEngine {
  private world: World;
  private pal: Palette;
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private dirty = true;
  private visible = true;
  private playing: boolean;
  private hover: { x: number; y: number } | null = null;
  private painting: boolean | null = null;
  private lastStats = "";
  private cleanups: (() => void)[] = [];
  readonly reduced: boolean;

  constructor(
    private canvas: HTMLCanvasElement,
    private wrap: HTMLElement,
    private tip: HTMLElement,
    private onStats: (s: GridStats) => void,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.reduced = matchMedia(REDUCED).matches;
    // Reduced motion: a still frame (the letters already turned to food,
    // the agents in place). Play is still one click away.
    this.playing = !this.reduced;
    this.world = this.freshWorld();
    this.pal = readPalette();

    this.resize();
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    this.cleanups.push(() => ro.disconnect());

    this.cleanups.push(
      watchPalette((p) => {
        this.pal = p;
        this.invalidate();
      }),
    );

    const io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.wake();
    });
    io.observe(wrap);
    this.cleanups.push(() => io.disconnect());

    const onVis = () => this.wake();
    document.addEventListener("visibilitychange", onVis);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVis));

    const mq = matchMedia(WIDE);
    const onWide = () => {
      const mode = this.world.mode;
      this.world = this.freshWorld(false);
      setMode(this.world, mode);
      this.invalidate();
    };
    mq.addEventListener("change", onWide);
    this.cleanups.push(() => mq.removeEventListener("change", onWide));

    this.bindPointer();
    // The server-rendered placeholder pattern can go now the canvas paints.
    wrap.style.backgroundImage = "none";
    wrap.dataset.ready = "true";
    this.render();
    this.emitStats();
    this.wake();
  }

  private freshWorld(intro = !this.reduced) {
    const [c, r] = dimsFor(matchMedia(WIDE).matches);
    return createWorld(c, r, { seed: (Date.now() & 0xffff) + 1, intro });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cleanups.forEach((f) => f());
  }

  // ── Controls ──────────────────────────────────────────────────

  setPlaying(on: boolean) {
    this.playing = on;
    this.wrap.dataset.running = String(this.running());
    this.wake();
  }

  isPlaying() {
    return this.playing;
  }

  setMode(mode: Mode) {
    setMode(this.world, mode);
    this.canvas.style.touchAction = mode === "draw" ? "none" : "manipulation";
    this.invalidate();
  }

  reset() {
    const mode = this.world.mode;
    this.world = this.freshWorld(mode === "agents" && !this.reduced);
    setMode(this.world, mode);
    this.invalidate();
  }

  /** The contextual action: feed (agents), seed a glider (life), clear (draw). */
  action() {
    const w = this.world;
    if (w.mode === "agents") {
      for (let k = 0; k < 3; k++) {
        for (let guard = 0; guard < 50; guard++) {
          const x = Math.floor(w.rand() * w.cols);
          const y = Math.floor(w.rand() * w.rows);
          if (w.cells[idx(w, x, y)] === EMPTY && dropResource(w, x, y)) break;
        }
      }
    } else if (w.mode === "life") {
      seedGlider(w);
    } else {
      for (let i = 0; i < w.cells.length; i++) {
        if (w.cells[i] === LIVE) {
          w.cells[i] = EMPTY;
          w.trail[i] = 0.6;
        }
      }
    }
    this.invalidate();
  }

  // ── Loop ──────────────────────────────────────────────────────

  private running() {
    return this.visible && !document.hidden;
  }

  private simulating() {
    return this.playing && this.world.mode !== "draw";
  }

  private invalidate() {
    this.dirty = true;
    this.emitStats();
    this.wake();
  }

  private wake() {
    this.wrap.dataset.running = String(this.running() && this.simulating());
    if (this.raf || !this.running()) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    this.raf = 0;
    if (!this.running()) {
      this.wrap.dataset.running = "false";
      return; // IntersectionObserver / visibilitychange wake us again
    }
    if (now - this.last >= INTERVAL) {
      // Don't try to catch up after a pause: one tick per frame at most.
      this.last = now - ((now - this.last) % INTERVAL);
      if (step(this.world, { simulate: this.simulating() })) this.dirty = true;
      this.wrap.dataset.tick = String(this.world.tick);
      if (this.hover) this.showTip(this.hover); // agents walk under the cursor
      this.emitStats();
    }
    if (this.dirty) this.render();
    if (this.simulating() || hasTrail(this.world) || this.dirty) {
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  private emitStats() {
    const w = this.world;
    const s: GridStats = {
      mode: w.mode,
      agents: w.agents.length,
      food: countCells(w, RESOURCE),
      alive: countCells(w, LIVE),
      gen: w.gen,
      intro: w.intro > 0,
    };
    const key = JSON.stringify(s);
    if (key === this.lastStats) return;
    this.lastStats = key;
    this.wrap.dataset.mode = w.mode;
    this.wrap.dataset.food = String(s.food);
    this.wrap.dataset.alive = String(s.alive);
    this.onStats(s);
  }

  // ── Drawing ───────────────────────────────────────────────────

  private resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = this.canvas.getBoundingClientRect();
    const W = Math.max(1, Math.round(r.width * dpr));
    const H = Math.max(1, Math.round(r.height * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.dirty = true;
    this.render();
  }

  private gap() {
    return parseFloat(getComputedStyle(this.wrap).getPropertyValue("--gg")) || 4;
  }

  private render() {
    this.dirty = false;
    const { ctx, world: w, pal } = this;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = this.canvas.width;
    const { size, pitch, radius } = layoutFor(W, w.cols, this.gap(), dpr);
    ctx.clearRect(0, 0, W, this.canvas.height);

    for (let y = 0; y < w.rows; y++) {
      for (let x = 0; x < w.cols; x++) {
        const i = y * w.cols + x;
        const px = x * pitch;
        const py = y * pitch;
        const m = w.cells[i];
        const letter = w.intro && w.letters[i] ? introReveal(w, x) : 0;
        ctx.globalAlpha = 1;
        if (letter > 0) {
          ctx.fillStyle = pal.faint;
          cell(ctx, px, py, size, radius);
          ctx.globalAlpha = letter;
          ctx.fillStyle = pal.accent;
          cell(ctx, px, py, size, radius);
          continue;
        }
        if (m === ROCK) {
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = pal.muted;
        } else if (m === RESOURCE) {
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = pal.accent;
        } else if (m === LIVE) {
          ctx.fillStyle = pal.accent;
        } else {
          ctx.fillStyle = pal.faint;
        }
        cell(ctx, px, py, size, radius);
        const t = w.trail[i];
        if (t > 0 && m !== LIVE) {
          ctx.globalAlpha = t * 0.6;
          ctx.fillStyle = pal.accent;
          cell(ctx, px, py, size, radius);
        }
      }
    }

    ctx.globalAlpha = 1;
    for (const a of w.agents) {
      const px = a.x * pitch;
      const py = a.y * pitch;
      ctx.fillStyle = pal.accent;
      cell(ctx, px, py, size, radius);
      ctx.fillStyle = pal.onAccent;
      eye(ctx, px, py, size, a.dx, a.dy, a.state === "resting");
    }

    if (this.hover && inBounds(w, this.hover.x, this.hover.y) && w.mode !== "agents") {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = dpr;
      const o = dpr / 2;
      ctx.beginPath();
      ctx.roundRect?.(this.hover.x * pitch + o, this.hover.y * pitch + o, size - 2 * o, size - 2 * o, radius);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // ── Pointer ───────────────────────────────────────────────────

  private cellAt(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * this.world.cols);
    const y = Math.floor(((e.clientY - r.top) / r.height) * this.world.rows);
    return inBounds(this.world, x, y) ? { x, y } : null;
  }

  private bindPointer() {
    const c = this.canvas;
    const canHover = () => matchMedia(HOVER).matches;

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const p = this.cellAt(e);
      if (!p) return;
      const w = this.world;
      if (w.mode === "agents") {
        if (w.intro) {
          // Clicking during the intro skips straight to the agents.
          w.intro = 1;
          step(w);
        }
        dropResource(w, p.x, p.y);
      } else {
        const on = w.cells[idx(w, p.x, p.y)] !== LIVE;
        paintCell(w, p.x, p.y, on);
        if (w.mode === "draw") {
          this.painting = on;
          c.setPointerCapture(e.pointerId);
        }
      }
      this.invalidate();
    };

    const move = (e: PointerEvent) => {
      const p = this.cellAt(e);
      const w = this.world;
      if (this.painting !== null && p) {
        paintCell(w, p.x, p.y, this.painting);
        this.invalidate();
      }
      if (e.pointerType === "touch" || !canHover()) return;
      const changed = p?.x !== this.hover?.x || p?.y !== this.hover?.y;
      this.hover = p;
      if (p && !this.reduced && changed) {
        // A soft trail in the accent that fades behind the cursor.
        glow(w, p.x, p.y, 0.85);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          glow(w, p.x + dx, p.y + dy, 0.3);
      }
      if (changed) this.dirty = true;
      this.showTip(p);
      this.wake();
    };

    const up = () => {
      this.painting = null;
    };

    const leave = () => {
      this.hover = null;
      this.showTip(null);
      this.dirty = true;
      this.wake();
    };

    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("pointerleave", leave);
    this.cleanups.push(() => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("pointerleave", leave);
    });
  }

  private showTip(p: { x: number; y: number } | null) {
    const tip = this.tip;
    const label = p ? describeCell(this.world, p.x, p.y) : null;
    if (!p || !label) {
      tip.hidden = true;
      return;
    }
    tip.textContent = label;
    tip.hidden = false;
    const w = this.world;
    const r = this.wrap.getBoundingClientRect();
    const cw = r.width / w.cols;
    const ch = r.height / w.rows;
    const tw = tip.offsetWidth;
    const left = Math.max(0, Math.min(r.width - tw, (p.x + 0.5) * cw - tw / 2));
    const below = p.y < 2;
    const top = below ? (p.y + 1) * ch + 6 : p.y * ch - tip.offsetHeight - 6;
    tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }
}
