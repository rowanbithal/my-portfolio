// Run with: node --experimental-strip-types --test src/lib/agents/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseIntent } from "./intent.ts";
import { AgentRun, findSlot, plan, rankRooms, resolveDay } from "./planner.ts";
import { emptyState, execute } from "../../app/projects/firewall/lib/firewall.ts";

const ROOMS = [
  { id: "recital-hall", name: "Recital Hall", capacity: 40, equipment: ["Steinway Model D", "Stage lighting", "PA system"] },
  { id: "piano-1", name: "Piano Room 1", capacity: 3, equipment: ["Yamaha C3 grand", "Mirror"] },
  { id: "piano-2", name: "Piano Room 2", capacity: 2, equipment: ["Upright piano", "Metronome"] },
  { id: "drum-room", name: "Drum Room", capacity: 4, equipment: ["Drum kit"] },
  { id: "ensemble-room", name: "Ensemble Room", capacity: 12, equipment: ["Grand piano", "Music stands"] },
];
const ME = { today: "2026-11-30", nowMin: 10 * 60 + 5, openMin: 540, closeMin: 1080, horizonDays: 14 };

/** Fake NoteSpace tools that record calls. */
function fakeNoteSpace({ bookings = [], createStatus = [201] } = {}) {
  const calls = [];
  const statuses = [...createStatus];
  const t = (name, effect, fn) => ({
    name,
    description: "",
    endpoint: "",
    effect,
    run: async (args) => {
      calls.push({ name, args });
      return fn(args);
    },
  });
  const tools = {
    "notespace.get_context": t("notespace.get_context", "read", () => ({ ok: true, status: 200, data: ME, summary: "" })),
    "notespace.list_rooms": t("notespace.list_rooms", "read", () => ({ ok: true, status: 200, data: { rooms: ROOMS }, summary: "" })),
    "notespace.list_bookings": t("notespace.list_bookings", "read", (a) => ({
      ok: true,
      status: 200,
      data: { bookings: bookings.filter((b) => b.date >= a.from && b.date <= a.to) },
      summary: "",
    })),
    "notespace.create_booking": t("notespace.create_booking", "write", (a) => {
      const status = statuses.length > 1 ? statuses.shift() : statuses[0];
      if (status === 201) {
        bookings.push({ roomId: a.roomId, date: a.date, startMin: 0, endMin: 0 });
        return { ok: true, status, data: { booking: a }, summary: "Booking created" };
      }
      if (status === 409) {
        // Someone else grabbed it: make it visible to the next read.
        const [sh, sm] = a.start.split(":").map(Number);
        const [eh, em] = a.end.split(":").map(Number);
        bookings.push({ roomId: a.roomId, date: a.date, startMin: sh * 60 + sm, endMin: eh * 60 + em });
        return { ok: false, status, data: { error: "That room is already booked for part of that time." }, summary: "" };
      }
      return { ok: false, status, data: { error: "Demo users can hold up to 6 upcoming bookings. Cancel one to book another." }, summary: "" };
    }),
  };
  return { tools, calls, bookings };
}

async function runUntilBlocked(run) {
  const out = [];
  for (let i = 0; i < 50; i++) {
    const ev = await run.next();
    if (!ev) break;
    out.push(ev);
  }
  return out;
}

const GOAL = "Find a free piano room tomorrow afternoon for 1 hour and book it";

test("resolveDay handles tomorrow and weekdays", () => {
  assert.equal(resolveDay({ type: "tomorrow" }, "2026-11-30"), "2026-12-01");
  assert.equal(resolveDay({ type: "weekday", index: 4 }, "2026-11-30"), "2026-12-04"); // Mon -> Fri
  assert.equal(resolveDay({ type: "weekday", index: 0 }, "2026-11-30"), "2026-11-30");
});

test("rankRooms puts the named, smallest room first", () => {
  const ranked = rankRooms(ROOMS, { equipment: ["piano", "grand", "steinway"], capacity: null }).map((r) => r.id);
  assert.deepEqual(ranked, ["piano-2", "piano-1", "ensemble-room", "recital-hall"]);
  assert.deepEqual(rankRooms(ROOMS, { equipment: ["piano"], capacity: 3 }).map((r) => r.id), ["piano-1", "ensemble-room"]);
});

test("findSlot skips clashes and respects the window", () => {
  const b = [{ roomId: "piano-2", date: "2026-12-01", startMin: 720, endMin: 780 }];
  const slot = findSlot(ROOMS.slice(1, 3).reverse(), b, "2026-12-01", 60, 720, 1080, 0);
  assert.equal(slot.room.id, "piano-1");
  assert.equal(slot.start, 720);
  assert.equal(findSlot(ROOMS.slice(2, 3), [{ roomId: "piano-2", date: "d", startMin: 540, endMin: 1080 }], "d", 60, 540, 1080, 0), null);
  // Today: never before now, rounded up to the next half hour.
  assert.equal(findSlot(ROOMS.slice(2, 3), [], "d", 60, 540, 1080, 605).start, 630);
});

test("booking flow: reads, then waits for approval before the POST", async () => {
  const ns = fakeNoteSpace({ bookings: [{ roomId: "piano-2", date: "2026-12-01", startMin: 720, endMin: 780 }] });
  const run = new AgentRun(GOAL, parseIntent(GOAL), ns.tools, plan);
  const evs = await runUntilBlocked(run);
  assert.equal(evs[0].kind, "goal");
  assert.ok(run.waitingForApproval);
  assert.deepEqual(ns.calls.map((c) => c.name), ["notespace.get_context", "notespace.list_rooms", "notespace.list_bookings"]);
  assert.deepEqual(ns.calls[2].args, { from: "2026-12-01", to: "2026-12-01" });
  const approval = evs.at(-1);
  assert.equal(approval.kind, "approval");
  assert.deepEqual(approval.args, { roomId: "piano-1", date: "2026-12-01", start: "12:00", end: "13:00", purpose: "Agent Lab demo" });
  // Nothing written yet, and next() stays blocked.
  assert.equal(await run.next(), null);
  assert.ok(!ns.calls.some((c) => c.name === "notespace.create_booking"));

  run.decide(true);
  const rest = await runUntilBlocked(run);
  assert.deepEqual(rest.map((e) => e.kind), ["call", "observation", "thought", "answer"]);
  assert.equal(rest[1].status, 201);
  assert.equal(rest.at(-1).outcome, "done");
  assert.ok(rest.at(-1).links.some((l) => l.href === "/projects/notespace"));
  assert.equal(run.events.find((e) => e.kind === "approval").decision, "approved");
});

test("booking flow: rejecting the approval writes nothing", async () => {
  const ns = fakeNoteSpace();
  const run = new AgentRun(GOAL, parseIntent(GOAL), ns.tools, plan);
  await runUntilBlocked(run);
  run.decide(false);
  const rest = await runUntilBlocked(run);
  assert.equal(rest.at(-1).kind, "answer");
  assert.equal(rest.at(-1).outcome, "stopped");
  assert.ok(!ns.calls.some((c) => c.name === "notespace.create_booking"));
});

test("booking flow: a 409 re-reads and asks again; a 429 surfaces the API error", async () => {
  const ns = fakeNoteSpace({ createStatus: [409, 201] });
  const run = new AgentRun(GOAL, parseIntent(GOAL), ns.tools, plan);
  await runUntilBlocked(run);
  run.decide(true);
  await runUntilBlocked(run);
  assert.ok(run.waitingForApproval, "asks again for the new slot");
  const second = run.events.filter((e) => e.kind === "approval").at(-1);
  assert.deepEqual([second.args.roomId, second.args.start], ["piano-1", "12:00"]);
  run.decide(true);
  const end = await runUntilBlocked(run);
  assert.equal(end.at(-1).outcome, "done");

  const limited = fakeNoteSpace({ createStatus: [429] });
  const run2 = new AgentRun(GOAL, parseIntent(GOAL), limited.tools, plan);
  await runUntilBlocked(run2);
  run2.decide(true);
  const out = await runUntilBlocked(run2);
  const obs = out.find((e) => e.kind === "observation");
  assert.equal(obs.status, 429);
  assert.equal(out.at(-1).outcome, "failed");
  assert.match(out.at(-1).text, /up to 6 upcoming bookings/);
});

test("booking: 'find' without 'book' proposes and stops", async () => {
  const goal = "Find a free drum room tomorrow morning";
  const ns = fakeNoteSpace();
  const run = new AgentRun(goal, parseIntent(goal), ns.tools, plan);
  const evs = await runUntilBlocked(run);
  assert.equal(evs.at(-1).kind, "answer");
  assert.match(evs.at(-1).text, /Drum Room, Tuesday 1 December, 09:00–10:00/);
  assert.ok(!evs.some((e) => e.kind === "approval"));
});

test("booking: past the horizon is refused before any booking read", async () => {
  const goal = "book a piano room on 2027-03-01";
  const ns = fakeNoteSpace();
  const run = new AgentRun(goal, parseIntent(goal), ns.tools, plan);
  const evs = await runUntilBlocked(run);
  assert.equal(evs.at(-1).outcome, "info");
  assert.ok(!ns.calls.some((c) => c.name === "notespace.list_bookings"));
});

test("estimate: describes the model, predicts, and owns the bedroom limitation", async () => {
  const calls = [];
  const tools = {
    "house_prices.describe_model": {
      name: "house_prices.describe_model", description: "", endpoint: "", effect: "read",
      run: async (a) => {
        calls.push(a);
        return {
          ok: true, status: 200, summary: "",
          data: {
            features: ["borough", "property_type", "tenure", "new_build", "postcode_district", "month"],
            trained_rows: 5000, data_period: "2024", n_estimators: 60,
            metrics: { median_ae: 120540, mape_median: 0.227, within_20pct: 0.448 },
            boroughs: ["Hackney"], districts: ["E8"],
          },
        };
      },
    },
    "house_prices.predict": {
      name: "house_prices.predict", description: "", endpoint: "", effect: "read",
      run: async (a) => {
        calls.push(a);
        return { ok: true, status: null, summary: "", data: { display: "£500,000", low_display: "£400,000", high_display: "£600,000" } };
      },
    },
  };
  const goal = "Estimate a 2-bed flat in Hackney";
  const run = new AgentRun(goal, parseIntent(goal), tools, plan);
  const evs = await runUntilBlocked(run);
  assert.deepEqual(calls[1], {
    borough: "Hackney", postcode_district: null, property_type: "F", tenure: "L", new_build: "N", month: 6,
  });
  const thought = evs.filter((e) => e.kind === "thought")[1].text;
  assert.match(thought, /no bedroom count/i);
  const ans = evs.at(-1);
  assert.match(ans.text, /About £500,000/);
  assert.match(ans.text, /ignores 2-bed/);
});

test("firewall: runs the commands against the real engine, then lists", async () => {
  let fw = emptyState();
  const tools = {
    "firewall.execute": {
      name: "firewall.execute", description: "", endpoint: "", effect: "read",
      run: async (a) => {
        const r = execute(fw, a.request);
        fw = r.state;
        return { ok: true, status: null, summary: r.output, data: { request: a.request, response: r.output, rules: fw.rules.map((e) => e.rule.text) } };
      },
    },
  };
  const goal = "Allow 147.188.192.41 on port 443 and check 147.188.192.41:443";
  const run = new AgentRun(goal, parseIntent(goal), tools, plan);
  const evs = await runUntilBlocked(run);
  const obs = evs.filter((e) => e.kind === "observation").map((e) => e.data.response);
  assert.deepEqual(obs.slice(0, 2), ["Rule added", "Connection accepted"]);
  assert.match(evs.at(-1).text, /147\.188\.192\.41:443 → Connection accepted/);

  const goal2 = "check 147.188.192.41:80";
  fw = emptyState();
  const evs2 = await runUntilBlocked(new AgentRun(goal2, parseIntent(goal2), tools, plan));
  assert.match(evs2.at(-1).text, /Connection rejected/);
});

test("unknown goals get a capability list and no tool calls", async () => {
  const run = new AgentRun("bake a cake", parseIntent("bake a cake"), {}, plan);
  const evs = await runUntilBlocked(run);
  assert.deepEqual(evs.map((e) => e.kind), ["goal", "thought", "answer"]);
  assert.match(evs.at(-1).text, /Book a NoteSpace practice room/);
});

test("the step budget stops a runaway planner", async () => {
  const loop = () => ({ thought: "again", call: { tool: "x", args: {} } });
  const tools = { x: { name: "x", description: "", endpoint: "", effect: "read", run: async () => ({ ok: true, status: 200, data: {}, summary: "" }) } };
  const run = new AgentRun("loop", { kind: "unknown", text: "loop" }, tools, loop, { maxCalls: 3 });
  const evs = await runUntilBlocked(run);
  assert.equal(evs.filter((e) => e.kind === "call").length, 3);
  assert.equal(evs.at(-1).outcome, "failed");
});
