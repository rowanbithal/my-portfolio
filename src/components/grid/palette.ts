// Canvas colours come from the same --color-* tokens as everything else, so
// the accent picker and the theme toggle recolour the grid too. They are
// read from the computed style of <html> and re-read whenever something
// that can change them does: data-theme / data-accent on <html> (the
// toggle and the picker), or the system colour scheme.

import { subscribeTheme } from "@/lib/theme";

export interface Palette {
  faint: string;
  muted: string;
  accent: string;
  ink: string;
  onAccent: string;
  surface: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    faint: v("--color-faint", "#ebe4e6"),
    muted: v("--color-muted", "#6b6b6b"),
    accent: v("--color-accent", "#197664"),
    ink: v("--color-ink", "#252525"),
    onAccent: v("--color-on-accent", "#ffffff"),
    surface: v("--color-surface", "#ffffff"),
  };
}

/** Calls onChange with a fresh palette whenever the tokens may have changed. */
export function watchPalette(onChange: (p: Palette) => void): () => void {
  const fire = () => onChange(readPalette());
  const mo = new MutationObserver(fire);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-accent", "class", "style"],
  });
  const unsub = subscribeTheme(fire);
  return () => {
    mo.disconnect();
    unsub();
  };
}

/** A filled square with the grid's 1px-ish corner, in canvas pixels. */
export function cell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  r: number,
) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, s, s, r);
  else ctx.rect(x, y, s, s);
  ctx.fill();
}

/** The pixel-bot "eye": a small square nudged the way it faces. */
export function eye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  dx: number,
  dy: number,
  closed = false,
) {
  const e = Math.max(2, Math.round(s * 0.24));
  const cx = x + s / 2 + dx * s * 0.2;
  const cy = y + s / 2 + dy * s * 0.2;
  if (closed) ctx.fillRect(cx - e / 2, cy - e / 6, e, Math.max(1, e / 3));
  else ctx.fillRect(cx - e / 2, cy - e / 2, e, e);
}

export interface Layout {
  size: number; // cell size, canvas px
  pitch: number; // cell + gap
  radius: number;
}

/** Cells flush with the edges and a fixed gap between them. */
export function layoutFor(width: number, cols: number, gap: number, dpr: number): Layout {
  const g = gap * dpr;
  const size = (width - g * (cols - 1)) / cols;
  return { size, pitch: size + g, radius: Math.max(1, 1.25 * dpr) };
}
