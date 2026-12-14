/*
  "Survive": the easter-egg game behind the Konami code.

  You are one pixel on a small grid. Collect the pale resources; avoid the
  bots. Bots wander until you come within sight, then close in greedily
  (a nod to the reinforcement-learning bots in Survive.io). Every few
  points another bot joins and they all get a little quicker.
  Pure logic: the component owns the loop, the keys and the drawing.
*/

// Kept local (not imported from ./sim) so node's test runner can load this
// file on its own with --experimental-strip-types.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Window event that opens the game from elsewhere (the command palette). */
export const GRID_GAME_EVENT = "grid:play";

/**
 * "demo": no player yet; the bots forage the food on their own (the home
 * hero, until someone clicks). join() drops the player in.
 */
export type Phase = "demo" | "ready" | "playing" | "over";

export interface Bot {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  chasing: boolean;
}

export interface Game {
  size: number;
  px: number;
  py: number;
  pdx: number;
  pdy: number;
  bots: Bot[];
  /** Resource cell indices. */
  food: number[];
  score: number;
  ticks: number;
  phase: Phase;
  caughtBy: number;
  rand: () => number;
  /** Cells to flash briefly (index → 0..1). */
  flash: Map<number, number>;
}

export const GAME_HZ = 12;
export const GAME_SIZE = 15;
const FOOD_ON_BOARD = 3;
const SIGHT = 5;
const MAX_BOTS = 7;

/** Where the player sits while there's no player (demo): off the board. */
const NOWHERE = -100;

export function createGame(seed = Date.now(), size = GAME_SIZE, demo = false): Game {
  const g: Game = {
    size,
    px: Math.floor(size / 2),
    py: Math.floor(size / 2),
    pdx: 0,
    pdy: -1,
    bots: [],
    food: [],
    score: 0,
    ticks: 0,
    phase: "ready",
    caughtBy: 0,
    rand: mulberry32(seed),
    flash: new Map(),
  };
  if (demo) {
    g.phase = "demo";
    g.px = g.py = NOWHERE;
  }
  addBot(g, 0, 0);
  addBot(g, size - 1, size - 1);
  while (g.food.length < FOOD_ON_BOARD) addFood(g);
  return g;
}

/**
 * Ends the demo: puts the player on the board, on the free cell furthest
 * from every bot (the centre when it's clear), ready for the first move.
 */
export function join(g: Game) {
  if (g.phase !== "demo") return;
  const c = Math.floor(g.size / 2);
  const near = (x: number, y: number) =>
    Math.min(...g.bots.map((b) => Math.abs(b.x - x) + Math.abs(b.y - y)));
  let best: [number, number] = [c, c];
  if (near(c, c) < SIGHT) {
    let far = -1;
    for (let y = 0; y < g.size; y++)
      for (let x = 0; x < g.size; x++) {
        if (g.food.includes(y * g.size + x)) continue;
        const d = near(x, y);
        if (d > far) [far, best] = [d, [x, y]];
      }
  }
  [g.px, g.py] = best;
  g.pdx = 0;
  g.pdy = -1;
  g.score = 0;
  g.ticks = 0;
  for (const b of g.bots) b.chasing = false;
  g.phase = "ready";
}

const occupied = (g: Game, x: number, y: number) =>
  (g.px === x && g.py === y) || g.bots.some((b) => b.x === x && b.y === y);

function addBot(g: Game, x?: number, y?: number) {
  if (x === undefined || y === undefined) {
    // Join from the edge furthest from the player.
    const corners: [number, number][] = [
      [0, 0],
      [g.size - 1, 0],
      [0, g.size - 1],
      [g.size - 1, g.size - 1],
    ];
    corners.sort(
      (a, b) =>
        Math.abs(b[0] - g.px) + Math.abs(b[1] - g.py) - (Math.abs(a[0] - g.px) + Math.abs(a[1] - g.py)),
    );
    [x, y] = corners.find(([cx, cy]) => !occupied(g, cx, cy)) ?? corners[0];
  }
  g.bots.push({ id: g.bots.length + 1, x, y, dx: 1, dy: 0, chasing: false });
}

function addFood(g: Game) {
  for (let guard = 0; guard < 400; guard++) {
    const x = Math.floor(g.rand() * g.size);
    const y = Math.floor(g.rand() * g.size);
    const i = y * g.size + x;
    // Not under anyone, and not right next to the player.
    if (occupied(g, x, y) || g.food.includes(i)) continue;
    if (Math.abs(x - g.px) + Math.abs(y - g.py) < 3) continue;
    g.food.push(i);
    return;
  }
}

/** Ticks between bot moves: starts calm, speeds up with the score. */
export function botEvery(g: Game) {
  return Math.max(2, 5 - Math.floor(g.score / 6));
}

export function start(g: Game) {
  if (g.phase === "ready") g.phase = "playing";
}

/** The player's move. Returns true if it changed anything. */
export function move(g: Game, dx: number, dy: number): boolean {
  if (g.phase === "over" || g.phase === "demo") return false;
  start(g);
  g.pdx = dx;
  g.pdy = dy;
  const x = Math.max(0, Math.min(g.size - 1, g.px + dx));
  const y = Math.max(0, Math.min(g.size - 1, g.py + dy));
  if (x === g.px && y === g.py) return true; // bumped the wall: just turn
  g.px = x;
  g.py = y;
  const caught = g.bots.find((b) => b.x === x && b.y === y);
  if (caught) {
    lose(g, caught);
    return true;
  }
  const i = y * g.size + x;
  const f = g.food.indexOf(i);
  if (f >= 0) {
    g.food.splice(f, 1);
    g.score++;
    g.flash.set(i, 1);
    if (g.score % 5 === 0 && g.bots.length < MAX_BOTS) addBot(g);
    addFood(g);
  }
  return true;
}

function lose(g: Game, bot: Bot) {
  g.phase = "over";
  g.caughtBy = bot.id;
  g.flash.set(g.py * g.size + g.px, 1);
}

/** Demo: head for the nearest food, eat it, and a new one appears. */
function forage(g: Game, b: Bot) {
  let tx = b.x;
  let ty = b.y;
  let best = Infinity;
  for (const i of g.food) {
    const fx = i % g.size;
    const fy = Math.floor(i / g.size);
    const d = Math.abs(fx - b.x) + Math.abs(fy - b.y);
    if (d < best) [best, tx, ty] = [d, fx, fy];
  }
  const options: [number, number, number][] = [];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const x = b.x + dx;
    const y = b.y + dy;
    if (x < 0 || y < 0 || x >= g.size || y >= g.size) continue;
    if (g.bots.some((o) => o !== b && o.x === x && o.y === y)) continue;
    options.push([dx, dy, Math.abs(x - tx) + Math.abs(y - ty) + g.rand() * 1.2]);
  }
  if (!options.length) return;
  options.sort((a, z) => a[2] - z[2]);
  const [dx, dy] = options[0];
  b.x += dx;
  b.y += dy;
  b.dx = dx;
  b.dy = dy;
  const i = b.y * g.size + b.x;
  const f = g.food.indexOf(i);
  if (f >= 0) {
    g.food.splice(f, 1);
    g.flash.set(i, 1);
    addFood(g);
  }
}

function stepBot(g: Game, b: Bot) {
  if (g.phase === "demo") return forage(g, b);
  const dist = Math.abs(b.x - g.px) + Math.abs(b.y - g.py);
  b.chasing = dist <= SIGHT;
  const options: [number, number, number][] = [];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const x = b.x + dx;
    const y = b.y + dy;
    if (x < 0 || y < 0 || x >= g.size || y >= g.size) continue;
    if (g.bots.some((o) => o !== b && o.x === x && o.y === y)) continue;
    let score: number;
    if (b.chasing) {
      score = Math.abs(x - g.px) + Math.abs(y - g.py);
      // Not perfect hunters: a bit of noise gives the player a chance.
      score += g.rand() * 1.4;
    } else {
      score = dx === b.dx && dy === b.dy ? 0 : dx === -b.dx && dy === -b.dy ? 2 : 0.8;
      score += g.rand() * 0.9;
    }
    options.push([dx, dy, score]);
  }
  if (!options.length) return;
  options.sort((a, z) => a[2] - z[2]);
  const [dx, dy] = options[0];
  b.x += dx;
  b.y += dy;
  b.dx = dx;
  b.dy = dy;
  if (b.x === g.px && b.y === g.py) lose(g, b);
}

/** One loop tick. Returns true if anything visible changed. */
export function tick(g: Game): boolean {
  let changed = false;
  for (const [k, v] of g.flash) {
    const n = v * 0.8;
    if (n < 0.05) g.flash.delete(k);
    else g.flash.set(k, n);
    changed = true;
  }
  if (g.phase !== "playing" && g.phase !== "demo") return changed;
  g.ticks++;
  const every = botEvery(g);
  g.bots.forEach((b, k) => {
    if (g.phase === "over") return;
    if ((g.ticks + k) % every === 0) {
      stepBot(g, b);
      changed = true;
    }
  });
  return changed;
}

export function survivedSeconds(g: Game) {
  return Math.floor(g.ticks / GAME_HZ);
}

export const KEY_DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  W: [0, -1],
  S: [0, 1],
  A: [-1, 0],
  D: [1, 0],
};

export const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

/**
 * Feeds one key into the easter-egg detector. Returns the new buffer and
 * whether the Konami code or the word "play" was just completed.
 */
export function feedSecret(buffer: string[], key: string): { buffer: string[]; hit: boolean } {
  const k = key.length === 1 ? key.toLowerCase() : key;
  const next = [...buffer, k].slice(-KONAMI.length);
  const konami = next.length === KONAMI.length && next.every((v, i) => v === KONAMI[i]);
  const play = next.slice(-4).join("") === "play";
  return { buffer: konami || play ? [] : next, hit: konami || play };
}
