/*
  The morphing pixel-grid diagram behind the /fde scrollytelling.

  One fixed grid of cells; each scene paints every cell as one of five
  kinds. Switching scene only changes each cell's class, so the colours
  cross-fade cell by cell, staggered left to right (motion-safe only:
  under reduced motion the switch is instant). Decorative: aria-hidden,
  the caption next to it carries the meaning.
*/
import type { Scene } from "./copy";

export const COLS = 18;
export const ROWS = 12;

type Kind = "base" | "client" | "edge" | "accent" | "soft";

const inRect = (x: number, y: number, x0: number, y0: number, w: number, h: number) =>
  x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
const onRectEdge = (x: number, y: number, x0: number, y0: number, w: number, h: number) =>
  inRect(x, y, x0, y0, w, h) && (x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1);

function paint(scene: Scene, x: number, y: number): Kind {
  switch (scene) {
    case "consultant": {
      // Big client block on the left; a consultant cluster outside it on the
      // right; a dotted line of advice between them.
      if (inRect(x, y, 13, 4, 3, 3)) return "accent";
      if (y === 5 && x >= 9 && x <= 12 && x % 2 === 1) return "soft";
      if (onRectEdge(x, y, 1, 1, 8, 10)) return "edge";
      if (inRect(x, y, 2, 2, 6, 8)) return "client";
      return "base";
    }
    case "product": {
      // One product block at the top, lines down to four small clients.
      if (inRect(x, y, 7, 1, 4, 3)) return "accent";
      if (y >= 4 && y <= 7 && (x === 2 || x === 6 || x === 11 || x === 15) && y % 2 === 0) return "soft";
      if (y === 4 && x >= 2 && x <= 15) return "soft";
      for (const cx of [1, 5, 10, 14]) {
        if (onRectEdge(x, y, cx, 8, 3, 3)) return "edge";
        if (inRect(x, y, cx, 8, 3, 3)) return "client";
      }
      return "base";
    }
    case "fde": {
      // Client block, an accent engineer inside it, and a line back up to a
      // product block in the top-right corner.
      if (inRect(x, y, 14, 1, 3, 2)) return "accent";
      if (x === 15 && y >= 3 && y <= 6) return "soft";
      if (y === 6 && x >= 9 && x <= 15) return "soft";
      if (inRect(x, y, 5, 5, 3, 3)) return "accent";
      if (inRect(x, y, 4, 4, 5, 5)) return "soft";
      if (onRectEdge(x, y, 1, 1, 12, 10)) return "edge";
      if (inRect(x, y, 2, 2, 10, 8)) return "client";
      return "base";
    }
    case "agents": {
      // Same client block, now with many small agents spread through it.
      const agents = [
        [3, 3], [6, 2], [9, 3], [4, 6], [7, 5], [10, 6], [3, 8], [6, 8], [9, 8], [11, 4],
      ];
      if (agents.some(([ax, ay]) => ax === x && ay === y)) return "accent";
      if (agents.some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) === 1)) return "soft";
      if (inRect(x, y, 14, 1, 3, 2)) return "accent";
      if (x === 15 && y >= 3 && y <= 6) return "soft";
      if (y === 6 && x >= 13 && x <= 15) return "soft";
      if (onRectEdge(x, y, 1, 1, 12, 10)) return "edge";
      if (inRect(x, y, 2, 2, 10, 8)) return "client";
      return "base";
    }
    case "me": {
      // A rising trajectory, bottom-left to top-right, with three milestones.
      const path = (px: number) => Math.round(10 - (px * 8) / (COLS - 1));
      const milestones = [2, 8, 15];
      for (const m of milestones) {
        const my = path(m);
        if (Math.abs(x - m) <= 1 && Math.abs(y - my) <= 1) return m === 15 ? "accent" : "edge";
      }
      if (y === path(x)) return x > 11 ? "soft" : "client";
      return "base";
    }
  }
}

const KIND_CLASS: Record<Kind, string> = {
  base: "bg-(--color-faint)",
  client: "bg-(--color-muted)/25",
  edge: "bg-(--color-muted)/55",
  accent: "bg-(--color-accent)",
  soft: "bg-(--color-accent)/35",
};

export const SCENE_LABEL: Record<Scene, string> = {
  consultant: "Consultant",
  product: "Product engineer",
  fde: "Forward-deployed",
  agents: "With agents",
  me: "My trajectory",
};

export function SceneGrid({ scene, className = "" }: { scene: Scene; className?: string }) {
  const cells: Kind[] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) cells.push(paint(scene, x, y));
  return (
    <div
      aria-hidden
      data-scene={scene}
      className={`grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
    >
      {cells.map((k, i) => (
        <span
          key={i}
          className={`aspect-square rounded-[1px] transition-colors duration-500 ease-out motion-reduce:transition-none ${KIND_CLASS[k]}`}
          style={{ transitionDelay: `${(i % COLS) * 18}ms` }}
        />
      ))}
    </div>
  );
}
