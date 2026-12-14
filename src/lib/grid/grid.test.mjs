// Run with:
//   node --experimental-strip-types --test src/lib/grid/grid.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY,
  RESOURCE,
  ROCK,
  LIVE,
  INTRO_TICKS,
  createWorld,
  countCells,
  dropResource,
  letterMask,
  paintCell,
  setMode,
  step,
  describeCell,
} from "./sim.ts";
import { createGame, join, move, tick } from "./game.ts";

const snapshot = (w) => w.agents.map((a) => `${a.x},${a.y}`).join(" ") + "|" + [...w.cells].join("");

test("the RB mask fits a 16×16 and an 18×9 field", () => {
  for (const [c, r] of [[16, 16], [18, 9]]) {
    const m = letterMask(c, r);
    assert.ok(m.reduce((s, v) => s + v, 0) > 30);
  }
  assert.equal(letterMask(8, 8).reduce((s, v) => s + v, 0), 0);
});

test("the intro dissolves into food and agents", () => {
  const w = createWorld(16, 16, { seed: 1 });
  assert.equal(w.agents.length, 0);
  assert.ok(w.intro > 0);
  for (let i = 0; i < INTRO_TICKS; i++) step(w);
  assert.equal(w.intro, 0);
  assert.ok(w.agents.length >= 3);
  assert.ok(countCells(w, RESOURCE) > 20);
});

test("agents move, eat and never overlap or walk through rocks", () => {
  const w = createWorld(16, 16, { seed: 2, intro: false });
  const before = snapshot(w);
  const food = countCells(w, RESOURCE);
  let eaten = 0;
  for (let t = 0; t < 400; t++) {
    step(w);
    const seen = new Set();
    for (const a of w.agents) {
      const k = `${a.x},${a.y}`;
      assert.ok(!seen.has(k), "two agents on one cell");
      seen.add(k);
      assert.notEqual(w.cells[a.y * 16 + a.x], ROCK);
    }
  }
  eaten = w.agents.reduce((s, a) => s + a.collected, 0);
  assert.notEqual(snapshot(w), before);
  assert.ok(eaten > 0, `ate ${eaten} of ${food}`);
});

test("a dropped resource gets eaten", () => {
  const w = createWorld(12, 12, { seed: 3, intro: false });
  w.cells.fill(EMPTY);
  assert.ok(dropResource(w, 6, 6));
  assert.equal(w.cells[6 * 12 + 6], RESOURCE);
  for (let t = 0; t < 200 && w.cells[6 * 12 + 6] === RESOURCE; t++) step(w);
  assert.notEqual(w.cells[6 * 12 + 6], RESOURCE);
});

test("life runs a blinker and modes carry the pattern across", () => {
  const w = createWorld(10, 10, { seed: 4, intro: false });
  setMode(w, "draw");
  w.cells.fill(EMPTY);
  paintCell(w, 4, 5, true);
  paintCell(w, 5, 5, true);
  paintCell(w, 6, 5, true);
  // 3 cells is below the soup threshold, so fill the rest manually.
  setMode(w, "life");
  w.cells.fill(EMPTY);
  for (const x of [4, 5, 6]) w.cells[5 * 10 + x] = LIVE;
  for (let t = 0; t < 3; t++) step(w); // one generation
  assert.equal(w.cells[4 * 10 + 5], LIVE);
  assert.equal(w.cells[6 * 10 + 5], LIVE);
  assert.equal(w.cells[5 * 10 + 4], EMPTY);
  setMode(w, "agents");
  assert.equal(countCells(w, LIVE), 0);
  assert.ok(countCells(w, RESOURCE) >= 3);
  assert.ok(w.agents.length > 0);
  assert.match(describeCell(w, w.agents[0].x, w.agents[0].y), /^agent 1 · /);
});

test("survive: collecting food scores, bots catch you", () => {
  const g = createGame(5);
  const [fx, fy] = [g.food[0] % g.size, Math.floor(g.food[0] / g.size)];
  // Teleport next to the food, then step onto it.
  g.px = fx === 0 ? 1 : fx - 1;
  g.py = fy;
  g.bots = [];
  move(g, fx === 0 ? -1 : 1, 0);
  assert.equal(g.score, 1);
  assert.equal(g.phase, "playing");
  g.bots.push({ id: 9, x: g.px + (g.px < g.size - 1 ? 1 : -1), y: g.py, dx: 0, dy: 0, chasing: true });
  for (let i = 0; i < 50 && g.phase === "playing"; i++) tick(g);
  assert.equal(g.phase, "over");
  assert.equal(g.caughtBy, 9);
});

test("the demo has no player, bots eat the food, and join brings the player in", () => {
  const g = createGame(7, 15, true);
  assert.equal(g.phase, "demo");
  assert.equal(move(g, 1, 0), false);
  const before = g.food.join(",");
  for (let i = 0; i < 400; i++) tick(g);
  assert.equal(g.phase, "demo");
  assert.equal(g.food.length, 3);
  assert.notEqual(g.food.join(","), before);
  join(g);
  assert.equal(g.phase, "ready");
  assert.ok(g.px >= 0 && g.px < 15 && g.py >= 0 && g.py < 15);
  assert.ok(!g.bots.some((b) => b.x === g.px && b.y === g.py));
  assert.equal(g.score, 0);
  move(g, 0, -1);
  assert.equal(g.phase, "playing");
});
