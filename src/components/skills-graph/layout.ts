import type { Project } from "@/data/projects";
import { projectSlug } from "@/lib/project-meta";
import type { Tool, ToolCategory } from "./types";

/*
  A static radial layout, computed once (on the server; it's deterministic).

  - Tools sit on an outer ellipse, grouped by category with a gap between
    groups, spaced at equal arc length so they're evenly apart all round.
  - Projects sit on an inner ellipse. Each one is drawn towards the average
    direction of its tools, then they're snapped to evenly spaced slots in
    that order, so related things end up near each other without overlaps.
  - Edges are quadratic curves bowed towards the centre.

  Coordinates are in a W x H box; the component maps them to percentages.
*/

export const W = 1000;
export const H = 620;
const CX = W / 2;
const CY = H / 2;
export const OUTER = { rx: 432, ry: 248 };
export const INNER = { rx: 228, ry: 118 };

export type ToolNode = Tool & {
  id: string;
  category: string;
  x: number;
  y: number;
  /** Slugs of the projects that list this tool in their tech. */
  projects: string[];
};
export type ProjectNode = { id: string; project: Project; x: number; y: number; tools: string[] };
export type Edge = { id: string; tool: string; project: string; d: string };
export type GraphLayout = {
  tools: ToolNode[];
  projects: ProjectNode[];
  edges: Edge[];
};

const toolId = (name: string) => "tool-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Points at equal arc length around an ellipse, starting at angle `start`. */
function evenPointsOnEllipse(n: number, rx: number, ry: number, start: number) {
  const SAMPLES = 2048;
  const pts: { x: number; y: number; t: number }[] = [];
  const cum: number[] = [0];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = start + (i / SAMPLES) * Math.PI * 2;
    pts.push({ x: CX + rx * Math.cos(t), y: CY + ry * Math.sin(t), t });
    if (i > 0) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[SAMPLES];
  const out: { x: number; y: number; t: number }[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (cum[j + 1] < target) j++;
    out.push(pts[j]);
  }
  return out;
}

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  return permutations(n - 1).flatMap((p) =>
    Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]),
  );
}

const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const angDist = (a: number, b: number) => {
  const d = Math.abs(norm(a) - norm(b));
  return Math.min(d, 2 * Math.PI - d);
};

export function layoutGraph(categories: ToolCategory[], projects: Project[]): GraphLayout {
  // ── Tools ──
  const slots = categories.reduce((n, c) => n + c.tools.length + 1, 0);
  // Start a little before 12 o'clock so the first group straddles the top.
  const ring = evenPointsOnEllipse(slots, OUTER.rx, OUTER.ry, -Math.PI / 2 - 0.62);
  const tools: ToolNode[] = [];
  let s = 0;
  for (const cat of categories) {
    for (const tool of cat.tools) {
      const p = ring[s++];
      tools.push({
        ...tool,
        id: toolId(tool.name),
        category: cat.name,
        x: p.x,
        y: p.y,
        projects: projects.filter((pr) => pr.tech.includes(tool.name)).map(projectSlug),
      });
    }
    s++; // gap between categories
  }

  // ── Projects ──
  const withAngle = projects.map((project) => {
    const slug = projectSlug(project);
    const mine = tools.filter((t) => t.projects.includes(slug));
    let vx = 0;
    let vy = 0;
    for (const t of mine) {
      vx += (t.x - CX) / OUTER.rx;
      vy += (t.y - CY) / OUTER.ry;
    }
    return { project, slug, tools: mine.map((t) => t.id), angle: Math.atan2(vy, vx) };
  });
  const n = withAngle.length;
  const step = (2 * Math.PI) / n;
  // Pick the rotation of the evenly spaced slots, and which project takes
  // which slot, that keeps every project closest to its preferred
  // direction. A handful of projects, so brute force is fine (n! x 72);
  // above 7 fall back to sorted order.
  const perms = n <= 7 ? permutations(n) : [withAngle.map((_, i) => i)];
  if (n > 7) withAngle.sort((a, b) => norm(a.angle) - norm(b.angle));
  let best = { offset: 0, perm: perms[0], cost: Infinity };
  for (let k = 0; k < 72; k++) {
    const offset = (k / 72) * step - Math.PI / 2;
    for (const perm of perms) {
      let cost = 0;
      perm.forEach((slot, i) => {
        cost += angDist(withAngle[i].angle, offset + slot * step) ** 2;
      });
      if (cost < best.cost) best = { offset, perm, cost };
    }
  }
  const projectNodes: ProjectNode[] = withAngle.map((p, i) => {
    const a = best.offset + best.perm[i] * step;
    return {
      id: p.slug,
      project: p.project,
      tools: p.tools,
      x: CX + INNER.rx * Math.cos(a),
      y: CY + INNER.ry * Math.sin(a),
    };
  });

  // ── Edges ──
  const edges: Edge[] = [];
  for (const pn of projectNodes) {
    for (const tid of pn.tools) {
      const t = tools.find((x) => x.id === tid)!;
      const mx = (t.x + pn.x) / 2;
      const my = (t.y + pn.y) / 2;
      const qx = mx + (CX - mx) * 0.35;
      const qy = my + (CY - my) * 0.35;
      edges.push({
        id: `${tid}--${pn.id}`,
        tool: tid,
        project: pn.id,
        d: `M${t.x.toFixed(1)},${t.y.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${pn.x.toFixed(1)},${pn.y.toFixed(1)}`,
      });
    }
  }

  return { tools, projects: projectNodes, edges };
}
