/*
  The living grid's simulation (docs/STYLE_GUIDE.md, "Pixel grid").

  Pure and framework-free, so it runs the same in the browser and in tests.
  One World holds a cols × rows field of cells plus a few "agents": small
  greedy bots that walk to the nearest resource, eat it, rest a beat and go
  again, stepping around rocks and keeping a little distance from each
  other. The same field also runs Conway's Game of Life and a paint mode.

  Cell materials:
    EMPTY    faint background square
    RESOURCE pale accent square, food for the agents
    ROCK     muted square; agents walk around it, life never grows on it
    LIVE     solid accent square: a live Life cell, or a painted one
*/

export const EMPTY = 0;
export const RESOURCE = 1;
export const ROCK = 2;
export const LIVE = 3;
export type Material = typeof EMPTY | typeof RESOURCE | typeof ROCK | typeof LIVE;

export type Mode = "agents" | "life" | "draw";
export type AgentState = "gathering" | "wandering" | "resting";

export interface Agent {
  id: number;
  x: number;
  y: number;
  /** Facing, for the little eye: one of the four unit steps. */
  dx: number;
  dy: number;
  /** Target resource cell index, or -1. */
  target: number;
  state: AgentState;
  rest: number;
  collected: number;
  /** Offsets the agents' move ticks so they don't step in lockstep. */
  phase: number;
}

export interface World {
  cols: number;
  rows: number;
  cells: Uint8Array;
  /** 0..1 glow per cell: cursor trail, agent footprints, Life ghosts. */
  trail: Float32Array;
  agents: Agent[];
  mode: Mode;
  tick: number;
  /** Life generations since entering life mode. */
  gen: number;
  /** Ticks left in the "RB" intro; 0 once it has dissolved. */
  intro: number;
  /** Letter mask for the intro. */
  letters: Uint8Array;
  rand: () => number;
  /** Life stagnation tracking. */
  lastHash: number;
  still: number;
}

// Timing, in ticks of the ~12 Hz loop.
export const TICK_HZ = 12;
export const AGENT_MOVE_EVERY = 3; // each agent steps 4×/s
export const LIFE_EVERY = 3; // 4 generations/s
export const RESPAWN_EVERY = 22;
export const INTRO_REVEAL = 10;
export const INTRO_HOLD = 16;
export const INTRO_TICKS = INTRO_REVEAL + INTRO_HOLD;
const TRAIL_DECAY = 0.84;

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 5×7 glyphs for the intro.
const GLYPHS: Record<string, string[]> = {
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
};

export function letterMask(cols: number, rows: number, text = "RB"): Uint8Array {
  const mask = new Uint8Array(cols * rows);
  const w = text.length * 5 + (text.length - 1);
  if (w > cols || rows < 7) return mask;
  const ox = Math.floor((cols - w) / 2);
  const oy = Math.floor((rows - 7) / 2);
  [...text].forEach((ch, i) => {
    const g = GLYPHS[ch];
    if (!g) return;
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 5; x++)
        if (g[y][x] === "1") mask[(oy + y) * cols + ox + i * 6 + x] = 1;
  });
  return mask;
}

export const idx = (w: World, x: number, y: number) => y * w.cols + x;
export const inBounds = (w: World, x: number, y: number) =>
  x >= 0 && y >= 0 && x < w.cols && y < w.rows;

export function agentCount(cols: number, rows: number) {
  return Math.max(3, Math.min(5, Math.round((cols * rows) / 60)));
}

function resourceGoal(w: World) {
  return Math.max(5, Math.round((w.cols * w.rows) / 26));
}

export function createWorld(
  cols: number,
  rows: number,
  { seed = 7, intro = true }: { seed?: number; intro?: boolean } = {},
): World {
  const w: World = {
    cols,
    rows,
    cells: new Uint8Array(cols * rows),
    trail: new Float32Array(cols * rows),
    agents: [],
    mode: "agents",
    tick: 0,
    gen: 0,
    intro: 0,
    letters: letterMask(cols, rows),
    rand: mulberry32(seed),
    lastHash: 0,
    still: 0,
  };
  // A few rocks, like the darker squares of the old static grid. Never on
  // the letters, never on the outer ring, so the field stays open.
  const rocks = Math.round(cols * rows * 0.035);
  for (let n = 0, guard = 0; n < rocks && guard < 500; guard++) {
    const x = 1 + Math.floor(w.rand() * (cols - 2));
    const y = 1 + Math.floor(w.rand() * (rows - 2));
    const i = idx(w, x, y);
    if (w.letters[i] || w.cells[i] !== EMPTY) continue;
    w.cells[i] = ROCK;
    n++;
  }
  if (intro && w.letters.some(Boolean)) w.intro = INTRO_TICKS;
  else dissolveIntro(w);
  return w;
}

/** Ends the intro: the letters become food and the agents arrive. */
export function dissolveIntro(w: World) {
  w.intro = 0;
  let any = false;
  for (let i = 0; i < w.letters.length; i++) {
    if (w.letters[i] && w.cells[i] === EMPTY) {
      w.cells[i] = RESOURCE;
      any = true;
    }
  }
  if (!any) topUpResources(w, resourceGoal(w));
  spawnAgents(w, agentCount(w.cols, w.rows));
}

/** How far through the intro reveal a column is, 0..1 (left to right). */
export function introReveal(w: World, x: number) {
  if (!w.intro) return 1;
  const elapsed = INTRO_TICKS - w.intro;
  const t = elapsed / INTRO_REVEAL;
  return Math.max(0, Math.min(1, t * 1.6 - (x / w.cols) * 0.6));
}

function isFree(w: World, x: number, y: number) {
  if (!inBounds(w, x, y)) return false;
  if (w.cells[idx(w, x, y)] === ROCK) return false;
  return !w.agents.some((a) => a.x === x && a.y === y);
}

export function spawnAgents(w: World, n: number) {
  // Arrive from the edges, spread around the field.
  const spots: [number, number][] = [
    [0, 0],
    [w.cols - 1, w.rows - 1],
    [w.cols - 1, 0],
    [0, w.rows - 1],
    [Math.floor(w.cols / 2), 0],
    [Math.floor(w.cols / 2), w.rows - 1],
  ];
  for (let k = 0; k < n; k++) {
    let [x, y] = spots[k % spots.length];
    for (let guard = 0; !isFree(w, x, y) && guard < 200; guard++) {
      x = Math.floor(w.rand() * w.cols);
      y = Math.floor(w.rand() * w.rows);
    }
    if (w.cells[idx(w, x, y)] !== ROCK) w.cells[idx(w, x, y)] = EMPTY;
    w.agents.push({
      id: w.agents.length + 1,
      x,
      y,
      dx: x === 0 ? 1 : -1,
      dy: 0,
      target: -1,
      state: "wandering",
      rest: 0,
      collected: 0,
      phase: k % AGENT_MOVE_EVERY,
    });
  }
}

export function countCells(w: World, m: Material) {
  let n = 0;
  for (let i = 0; i < w.cells.length; i++) if (w.cells[i] === m) n++;
  return n;
}

function randomEmpty(w: World): number {
  for (let guard = 0; guard < 300; guard++) {
    const i = Math.floor(w.rand() * w.cells.length);
    const x = i % w.cols;
    const y = (i / w.cols) | 0;
    if (w.cells[i] === EMPTY && isFree(w, x, y)) return i;
  }
  return -1;
}

/** Spawns one resource, usually next to another so food comes in patches. */
function spawnResource(w: World) {
  const existing: number[] = [];
  for (let i = 0; i < w.cells.length; i++) if (w.cells[i] === RESOURCE) existing.push(i);
  if (existing.length && w.rand() < 0.6) {
    const from = existing[Math.floor(w.rand() * existing.length)];
    const fx = from % w.cols;
    const fy = (from / w.cols) | 0;
    const dirs = shuffle(w, [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]);
    for (const [dx, dy] of dirs) {
      const x = fx + dx;
      const y = fy + dy;
      if (inBounds(w, x, y) && w.cells[idx(w, x, y)] === EMPTY && isFree(w, x, y)) {
        w.cells[idx(w, x, y)] = RESOURCE;
        return;
      }
    }
  }
  const i = randomEmpty(w);
  if (i >= 0) w.cells[i] = RESOURCE;
}

function topUpResources(w: World, goal: number) {
  for (let n = countCells(w, RESOURCE); n < goal; n++) spawnResource(w);
}

function shuffle<T>(w: World, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(w.rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Drops a resource at a cell (a click in agents mode). */
export function dropResource(w: World, x: number, y: number): boolean {
  if (!inBounds(w, x, y)) return false;
  const i = idx(w, x, y);
  if (w.agents.some((a) => a.x === x && a.y === y)) return false;
  w.cells[i] = RESOURCE;
  w.trail[i] = 1;
  // A fresh drop is worth chasing: let everyone reconsider.
  for (const a of w.agents) if (a.state !== "resting") a.target = -1;
  return true;
}

/** Sets a cell live or empty (life / draw modes). */
export function paintCell(w: World, x: number, y: number, on: boolean) {
  if (!inBounds(w, x, y)) return;
  const i = idx(w, x, y);
  w.cells[i] = on ? LIVE : EMPTY;
  if (!on) w.trail[i] = Math.max(w.trail[i], 0.5);
}

export function glow(w: World, x: number, y: number, amount: number) {
  if (!inBounds(w, x, y)) return;
  const i = idx(w, x, y);
  w.trail[i] = Math.max(w.trail[i], amount);
}

const manhattan = (ax: number, ay: number, bx: number, by: number) =>
  Math.abs(ax - bx) + Math.abs(ay - by);

function chooseTarget(w: World, a: Agent): number {
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < w.cells.length; i++) {
    if (w.cells[i] !== RESOURCE) continue;
    const x = i % w.cols;
    const y = (i / w.cols) | 0;
    let score = manhattan(a.x, a.y, x, y);
    // Leave food that another agent is already heading for and is closer to.
    for (const o of w.agents) {
      if (o !== a && o.target === i && manhattan(o.x, o.y, x, y) <= score) score += 8;
    }
    score += w.rand() * 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

const STEPS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function crowding(w: World, a: Agent, x: number, y: number) {
  let n = 0;
  for (const o of w.agents) {
    if (o === a) continue;
    const d = Math.max(Math.abs(o.x - x), Math.abs(o.y - y));
    if (d <= 1) n += 1;
    else if (d === 2) n += 0.35;
  }
  return n;
}

function stepAgent(w: World, a: Agent) {
  if (a.rest > 0) {
    a.rest--;
    if (a.rest === 0) a.state = "wandering";
    return;
  }
  if (a.target < 0 || w.cells[a.target] !== RESOURCE) a.target = chooseTarget(w, a);
  a.state = a.target >= 0 ? "gathering" : "wandering";

  const tx = a.target % w.cols;
  const ty = (a.target / w.cols) | 0;
  let best: [number, number] | null = null;
  let bestScore = Infinity;
  for (const [dx, dy] of STEPS) {
    const x = a.x + dx;
    const y = a.y + dy;
    if (!isFree(w, x, y)) continue;
    let score: number;
    if (a.target >= 0) {
      score = manhattan(x, y, tx, ty) * 1.2;
    } else {
      // Wander: keep going roughly the same way, turn now and then.
      score = dx === a.dx && dy === a.dy ? 0 : dx === -a.dx && dy === -a.dy ? 2.2 : 0.9;
    }
    score += crowding(w, a, x, y) * 1.4 + w.rand() * 0.6;
    if (score < bestScore) {
      bestScore = score;
      best = [dx, dy];
    }
  }
  if (!best) return; // boxed in: wait a beat
  w.trail[idx(w, a.x, a.y)] = Math.max(w.trail[idx(w, a.x, a.y)], 0.3);
  a.x += best[0];
  a.y += best[1];
  a.dx = best[0];
  a.dy = best[1];
  const here = idx(w, a.x, a.y);
  if (w.cells[here] === RESOURCE) {
    w.cells[here] = EMPTY;
    w.trail[here] = 1;
    a.collected++;
    a.target = -1;
    a.rest = 2;
    a.state = "resting";
  }
}

function decayTrail(w: World) {
  let live = false;
  for (let i = 0; i < w.trail.length; i++) {
    const t = w.trail[i];
    if (t > 0) {
      const n = t * TRAIL_DECAY;
      w.trail[i] = n < 0.02 ? 0 : n;
      live = true;
    }
  }
  return live;
}

export function hasTrail(w: World) {
  for (let i = 0; i < w.trail.length; i++) if (w.trail[i] > 0) return true;
  return false;
}

function hashCells(w: World) {
  let h = 2166136261;
  for (let i = 0; i < w.cells.length; i++) {
    h ^= w.cells[i];
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function lifeStep(w: World) {
  const { cols, rows, cells } = w;
  const next = new Uint8Array(cells.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (cells[i] === ROCK) {
        next[i] = ROCK;
        continue;
      }
      let n = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          // Wraps around the edges, so gliders keep travelling.
          const nx = (x + ox + cols) % cols;
          const ny = (y + oy + rows) % rows;
          if (cells[ny * cols + nx] === LIVE) n++;
        }
      }
      const alive = cells[i] === LIVE;
      if (alive && (n === 2 || n === 3)) next[i] = LIVE;
      else if (!alive && n === 3) next[i] = LIVE;
      else if (alive) w.trail[i] = Math.max(w.trail[i], 0.55); // a ghost as it dies
    }
  }
  w.cells = next;
  w.gen++;
  const h = hashCells(w);
  w.still = h === w.lastHash ? w.still + 1 : 0;
  w.lastHash = h;
  // Died out, or frozen into a still life for ~10s: drop in a glider.
  if (countCells(w, LIVE) === 0 || w.still > 40) {
    seedGlider(w);
    w.still = 0;
  }
}

export function seedGlider(w: World) {
  const ox = Math.floor(w.rand() * (w.cols - 3));
  const oy = Math.floor(w.rand() * (w.rows - 3));
  const shape = w.rand() < 0.5
    ? [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]
    : [[1, 0], [0, 1], [0, 2], [1, 2], [2, 2]];
  for (const [x, y] of shape) {
    const i = idx(w, ox + x, oy + y);
    if (w.cells[i] !== ROCK) w.cells[i] = LIVE;
  }
}

/** Moves the field into a mode, carrying the current pattern across. */
export function setMode(w: World, mode: Mode) {
  if (w.mode === mode) return;
  if (w.intro) dissolveIntro(w);
  const prev = w.mode;
  w.mode = mode;
  if (mode === "agents") {
    // Whatever was alive or painted becomes food.
    for (let i = 0; i < w.cells.length; i++) if (w.cells[i] === LIVE) w.cells[i] = RESOURCE;
    if (!w.agents.length) spawnAgents(w, agentCount(w.cols, w.rows));
    for (const a of w.agents) {
      a.target = -1;
      a.rest = 0;
      a.state = "wandering";
    }
    return;
  }
  // life / draw: agents and food become live cells.
  if (prev === "agents") {
    for (let i = 0; i < w.cells.length; i++) if (w.cells[i] === RESOURCE) w.cells[i] = LIVE;
    for (const a of w.agents) w.cells[idx(w, a.x, a.y)] = LIVE;
    w.agents = [];
  }
  if (mode === "life") {
    w.gen = 0;
    w.still = 0;
    w.lastHash = 0;
    // Too sparse to do anything interesting: add a little soup.
    if (countCells(w, LIVE) < 12) {
      for (let i = 0; i < w.cells.length; i++)
        if (w.cells[i] === EMPTY && w.rand() < 0.22) w.cells[i] = LIVE;
    }
  }
}

/** Advances one tick. Returns true if anything visible changed. */
export function step(w: World, { simulate = true }: { simulate?: boolean } = {}): boolean {
  let changed = decayTrail(w);
  if (!simulate) return changed;
  w.tick++;
  if (w.intro) {
    w.intro--;
    if (!w.intro) dissolveIntro(w);
    return true;
  }
  if (w.mode === "agents") {
    for (const a of w.agents) {
      if ((w.tick + a.phase) % AGENT_MOVE_EVERY === 0) {
        stepAgent(w, a);
        changed = true;
      }
    }
    if (w.tick % RESPAWN_EVERY === 0 && countCells(w, RESOURCE) < resourceGoal(w)) {
      spawnResource(w);
      changed = true;
    }
  } else if (w.mode === "life") {
    if (w.tick % LIFE_EVERY === 0) {
      lifeStep(w);
      changed = true;
    }
  }
  return changed;
}

export function agentAt(w: World, x: number, y: number): Agent | undefined {
  return w.agents.find((a) => a.x === x && a.y === y);
}

/** A short label for the hover tooltip, or null. */
export function describeCell(w: World, x: number, y: number): string | null {
  if (!inBounds(w, x, y)) return null;
  if (w.intro && w.letters[idx(w, x, y)]) return "hello · rowan bithal";
  const a = agentAt(w, x, y);
  if (a) {
    const fed = a.collected === 1 ? "1 eaten" : `${a.collected} eaten`;
    return `agent ${a.id} · ${a.state} · ${fed}`;
  }
  const c = w.cells[idx(w, x, y)];
  if (c === RESOURCE) {
    const hunter = w.agents.find((o) => o.target === idx(w, x, y));
    return hunter ? `resource · agent ${hunter.id} inbound` : "resource";
  }
  if (c === ROCK) return "rock";
  if (c === LIVE) return w.mode === "life" ? `alive · gen ${w.gen}` : "painted";
  return null;
}
