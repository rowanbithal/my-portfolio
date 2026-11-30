/*
  Decorative pixel grid (docs/STYLE_GUIDE.md, "Pixel grid").

  A field of small rounded-md squares in a faint neutral, a few darker ones
  scattered through it, and one cluster in the accent colour. The layout
  comes from a seeded PRNG, so it is identical on every render (server and
  client) and needs no JavaScript in the browser. Purely decorative:
  aria-hidden, and it never carries text.
*/

type Cell = "base" | "dark" | "accent" | "accent-soft";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function layout(cols: number, rows: number, seed: number): Cell[] {
  const rand = mulberry32(seed);
  // The cluster sits low and a little right of centre, like a stack
  // settling at the bottom of the field.
  const cx = cols * 0.62;
  const cy = rows - 0.5;
  const r = Math.max(2, Math.min(cols, rows) * 0.34);
  const cells: Cell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const d = Math.hypot((x + 0.5 - cx) * 0.8, y + 0.5 - cy);
      const n = rand();
      if (d < r - 0.5 && n > 0.2) cells.push("accent");
      else if (d < r + 0.5 && n > 0.55) cells.push("accent-soft");
      else if (n > 0.94) cells.push("dark");
      else cells.push("base");
    }
  }
  return cells;
}

const CELL_CLASS: Record<Cell, string> = {
  base: "bg-(--color-faint)",
  dark: "bg-(--color-muted)/45",
  accent: "bg-(--color-accent)",
  "accent-soft": "bg-(--color-accent)/35",
};

export function PixelGrid({
  cols = 16,
  rows = 6,
  seed = 7,
  className = "",
}: {
  cols?: number;
  rows?: number;
  seed?: number;
  className?: string;
}) {
  const cells = layout(cols, rows, seed);
  return (
    <div
      aria-hidden
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {cells.map((c, i) => (
        <span key={i} className={`aspect-square rounded-[1px] ${CELL_CLASS[c]}`} />
      ))}
    </div>
  );
}
