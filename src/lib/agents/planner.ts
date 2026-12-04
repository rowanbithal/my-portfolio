/*
 * The Agent Lab's planner and run loop.
 *
 * There is no language model here. `plan()` is a deterministic function of
 * (intent, memory): it looks at what the agent has already observed and
 * picks the next step, either a tool call or a final answer, with a
 * one-paragraph "thought" explaining why. `AgentRun` is the loop around it:
 *
 *   goal -> [thought -> (approval) -> tool call -> observation]* -> answer
 *
 * It advances one event at a time, so a UI can play, pause and step it.
 * Tools are injected, so the tests use fakes and the page uses real ones.
 * Write tools never run until a human approves the exact arguments.
 *
 * Only `import type` here, so `node --experimental-strip-types` can run it.
 */

import type { BookIntent, DaySpec, EstimateIntent, FirewallIntent, Intent } from "./intent";

// ── Types ─────────────────────────────────────────────────────────────

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type Args = Record<string, Json>;

export type ToolResult = {
  ok: boolean;
  /** HTTP status for network tools, null for in-browser tools. */
  status: number | null;
  data: Json;
  /** One line for the collapsed observation, e.g. "8 rooms". */
  summary: string;
};

export type ToolSpec = {
  name: string;
  description: string;
  /** e.g. "GET /api/notespace/rooms" or "in-browser · firewall.ts" */
  endpoint: string;
  /** Write tools need human approval before they run. */
  effect: "read" | "write";
  run: (args: Args) => Promise<ToolResult>;
};

export type Tools = Record<string, ToolSpec>;

export type MemoryEntry =
  | { type: "obs"; tool: string; args: Args; result: ToolResult }
  | { type: "approval"; tool: string; args: Args; approved: boolean };

export type Link = { href: string; label: string };

export type Outcome = "done" | "stopped" | "failed" | "info";

export type Decision =
  | { thought: string; call: { tool: string; args: Args; approval?: string } }
  | { thought: string; answer: { text: string; links?: Link[]; outcome: Outcome } };

type EventBody =
  | { kind: "goal"; text: string; intent: Intent }
  | { kind: "thought"; text: string }
  | {
      kind: "approval";
      tool: string;
      args: Args;
      summary: string;
      decision: "pending" | "approved" | "rejected";
    }
  | { kind: "call"; tool: string; args: Args }
  | {
      kind: "observation";
      tool: string;
      ok: boolean;
      status: number | null;
      data: Json;
      summary: string;
      ms: number;
    }
  | { kind: "answer"; text: string; links: Link[]; outcome: Outcome };

/** `t` is ms since the run started. */
export type TraceEvent = EventBody & { id: number; t: number };

// ── Small helpers ────────────────────────────────────────────────────

function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

function toMin(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

function dur(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h}h` : "", m ? `${m}m` : ""].filter(Boolean).join(" ") || "0m";
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function weekdayIndex(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function dayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const month = dt.toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
  return `${WEEKDAYS[weekdayIndex(date)]} ${d} ${month}`;
}

export function resolveDay(day: DaySpec, today: string): string {
  switch (day.type) {
    case "today":
    case "any":
      return today;
    case "tomorrow":
      return addDays(today, 1);
    case "offset":
      return addDays(today, day.days);
    case "date":
      return day.date;
    case "weekday":
      return addDays(today, (day.index - weekdayIndex(today) + 7) % 7);
  }
}

function sameArgs(a: Args, b: Args): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function obsOf(mem: MemoryEntry[], tool: string) {
  return mem.filter((e): e is Extract<MemoryEntry, { type: "obs" }> => e.type === "obs" && e.tool === tool);
}

function lastIndex(mem: MemoryEntry[], pred: (e: MemoryEntry) => boolean): number {
  for (let i = mem.length - 1; i >= 0; i--) if (pred(mem[i])) return i;
  return -1;
}

function errorText(r: ToolResult): string {
  const d = r.data as { error?: string } | null;
  return d && typeof d === "object" && typeof d.error === "string" ? d.error : r.summary;
}

const call = (thought: string, tool: string, args: Args = {}, approval?: string): Decision => ({
  thought,
  call: approval ? { tool, args, approval } : { tool, args },
});
const answer = (thought: string, text: string, outcome: Outcome, links: Link[] = []): Decision => ({
  thought,
  answer: { text, outcome, links },
});

// ── NoteSpace booking ────────────────────────────────────────────────

type Room = { id: string; name: string; capacity: number; equipment: string[] };
type Booking = { roomId: string; date: string; startMin: number; endMin: number };
type Me = { today: string; nowMin: number; openMin: number; closeMin: number; horizonDays: number };

const NOTESPACE_LINK: Link = { href: "/projects/notespace", label: "Open NoteSpace" };
const PURPOSE = "Agent Lab demo";

/** Rooms that match the equipment and capacity, best fit first. */
export function rankRooms(rooms: Room[], intent: Pick<BookIntent, "equipment" | "capacity">): Room[] {
  const has = (r: Room, term: string) =>
    r.name.toLowerCase().includes(term) || r.equipment.some((e) => e.toLowerCase().includes(term));
  return rooms
    .filter((r) => intent.equipment.length === 0 || intent.equipment.some((t) => has(r, t)))
    .filter((r) => intent.capacity === null || r.capacity >= intent.capacity)
    .sort((a, b) => {
      // A room named for the thing ("Piano Room 1") beats one that just has it.
      const named = (r: Room) => (intent.equipment.some((t) => r.name.toLowerCase().includes(t)) ? 0 : 1);
      return named(a) - named(b) || a.capacity - b.capacity || a.name.localeCompare(b.name);
    });
}

/**
 * Earliest free slot of `length` minutes across `rooms` (in rank order),
 * inside [from, to), on 30-minute boundaries, after `earliest`.
 */
export function findSlot(
  rooms: Room[],
  bookings: Booking[],
  date: string,
  length: number,
  from: number,
  to: number,
  earliest: number,
): { room: Room; start: number; end: number } | null {
  const first = Math.max(from, Math.ceil(earliest / 30) * 30);
  for (let start = first; start + length <= to; start += 30) {
    for (const room of rooms) {
      const clash = bookings.some(
        (b) => b.roomId === room.id && b.date === date && b.startMin < start + length && b.endMin > start,
      );
      if (!clash) return { room, start, end: start + length };
    }
  }
  return null;
}

function planBook(intent: BookIntent, mem: MemoryEntry[]): Decision {
  const ctxObs = obsOf(mem, "notespace.get_context").at(-1);
  if (!ctxObs) {
    return call(
      "To pin down a date I need NoteSpace's own clock: today's date in London, the time now and the booking rules. I'll read them from the API rather than trusting the browser's clock.",
      "notespace.get_context",
    );
  }
  if (!ctxObs.result.ok) return answer("The context call failed, so I'll stop here.", `NoteSpace didn't answer: ${errorText(ctxObs.result)}`, "failed");
  const me = ctxObs.result.data as unknown as Me;

  const roomsObs = obsOf(mem, "notespace.list_rooms").at(-1);
  if (!roomsObs) {
    return call(
      `Today is ${dayLabel(me.today)}, ${hhmm(me.nowMin)} in London. Rooms open ${hhmm(me.openMin)}–${hhmm(me.closeMin)} in 30-minute slots. Next I need the room catalogue to match ${intent.equipmentLabel ? `"${intent.equipmentLabel}"` : "your request"} against.`,
      "notespace.list_rooms",
    );
  }
  if (!roomsObs.result.ok) return answer("Listing rooms failed.", `NoteSpace didn't answer: ${errorText(roomsObs.result)}`, "failed");
  const rooms = (roomsObs.result.data as { rooms: Room[] }).rooms;

  const candidates = rankRooms(rooms, intent);
  if (candidates.length === 0) {
    const all = [...new Set(rooms.flatMap((r) => r.equipment))].slice(0, 12).join(", ");
    return answer(
      "No room matches those requirements, so there's nothing safe to book.",
      `None of the ${rooms.length} rooms has ${intent.equipmentLabel ?? "that"}${intent.capacity ? ` for ${intent.capacity} people` : ""}. Equipment on offer: ${all}.`,
      "info",
      [NOTESPACE_LINK],
    );
  }

  // Which day? For "any day" the agent moves on a day at a time (up to 3).
  const listObs = obsOf(mem, "notespace.list_bookings");
  const baseDate = resolveDay(intent.day, me.today);
  const last = me.horizonDays ? addDays(me.today, me.horizonDays - 1) : addDays(me.today, 13);
  if (baseDate < me.today) {
    return answer("That date has already gone.", `${dayLabel(baseDate)} is in the past. Try a day from today to ${dayLabel(last)}.`, "info", [NOTESPACE_LINK]);
  }
  if (baseDate > last) {
    return answer(
      "That's past the booking horizon, so the API would refuse it anyway.",
      `NoteSpace takes bookings up to ${me.horizonDays} days ahead (until ${dayLabel(last)}), and ${dayLabel(baseDate)} is further out.`,
      "info",
      [NOTESPACE_LINK],
    );
  }

  const createObs = obsOf(mem, "notespace.create_booking");
  const lastCreate = lastIndex(mem, (e) => e.type === "obs" && e.tool === "notespace.create_booking");
  const lastList = lastIndex(mem, (e) => e.type === "obs" && e.tool === "notespace.list_bookings");
  const conflictSinceList = lastCreate > lastList && createObs.at(-1)?.result.status === 409;

  const names = candidates.map((r) => r.name).join(", ");
  const ranked = `${candidates.length} room${candidates.length === 1 ? "" : "s"} fit: ${names}. I'll try them in that order, smallest suitable room first, so a solo session doesn't tie up a big space.`;

  if (listObs.length === 0 || conflictSinceList) {
    return call(
      conflictSinceList
        ? "The API returned 409: someone took that slot between my check and my write. That's exactly why the database enforces it. I'll re-read the day's bookings and propose again."
        : `${ranked} Now I need ${dayLabel(baseDate)}'s bookings to find a gap.`,
      "notespace.list_bookings",
      { from: baseDate, to: baseDate },
    );
  }
  const latest = listObs.at(-1)!;
  if (!latest.result.ok) return answer("Reading bookings failed.", `NoteSpace didn't answer: ${errorText(latest.result)}`, "failed");
  const date = String(latest.args.from);
  const bookings = (latest.result.data as { bookings: Booking[] }).bookings;

  const earliest = date === me.today ? me.nowMin + 1 : 0;
  const open = me.openMin;
  const close = me.closeMin;
  const from = Math.max(intent.window.from, open);
  const to = Math.min(intent.window.to, close);
  let slot = findSlot(candidates, bookings, date, intent.durationMin, from, to, earliest);
  let widened = false;
  if (!slot && intent.exactStart !== null) {
    slot = findSlot(candidates, bookings, date, intent.durationMin, open, close, Math.max(earliest, intent.exactStart));
    widened = slot !== null;
  }

  if (!slot) {
    const tried = obsOf(mem, "notespace.list_bookings").length;
    if (intent.day.type === "any" && tried < 3 && addDays(date, 1) <= last) {
      return call(
        `Nothing free ${intent.window.label} on ${dayLabel(date)}. You didn't fix a day, so I'll check the next one.`,
        "notespace.list_bookings",
        { from: addDays(date, 1), to: addDays(date, 1) },
      );
    }
    const anyTime = findSlot(candidates, bookings, date, intent.durationMin, open, close, earliest);
    return answer(
      "No gap fits the window, so I won't propose anything I'd have to fudge.",
      `There's no free ${dur(intent.durationMin)} slot ${intent.window.label} on ${dayLabel(date)} in ${names}.` +
        (anyTime
          ? ` The nearest one that day is ${anyTime.room.name}, ${hhmm(anyTime.start)}–${hhmm(anyTime.end)}. Ask for that and I'll book it.`
          : " The rest of that day is full too."),
      "info",
      [NOTESPACE_LINK],
    );
  }

  const args: Args = {
    roomId: slot.room.id,
    date,
    start: hhmm(slot.start),
    end: hhmm(slot.end),
    purpose: PURPOSE,
  };
  const pretty = `${slot.room.name}, ${dayLabel(date)}, ${hhmm(slot.start)}–${hhmm(slot.end)}`;
  const busy = bookings.filter((b) => candidates.some((r) => r.id === b.roomId)).length;

  if (!intent.book) {
    return answer(
      `${busy} existing booking${busy === 1 ? "" : "s"} in those rooms that day. The earliest gap that fits is ${pretty}. You asked me to find, not book, so I'll stop before writing anything.`,
      `Free: ${pretty} (${dur(intent.durationMin)}). Say "book it" and I'll ask for your approval before creating it.`,
      "done",
      [NOTESPACE_LINK],
    );
  }

  const created = createObs.filter((o) => sameArgs(o.args, args)).at(-1);
  if (created) {
    if (created.result.ok) {
      return answer(
        "201 Created. The booking is in the database under your demo identity, so it will show on NoteSpace as yours.",
        `Booked ${pretty} (${dur(intent.durationMin)}) as "${PURPOSE}". It's under "My bookings" on NoteSpace, where you can cancel it.`,
        "done",
        [NOTESPACE_LINK],
      );
    }
    if (created.result.status === 409 && createObs.filter((o) => o.result.status === 409).length >= 2) {
      return answer("Two conflicts in a row. I'll stop rather than keep racing other people.", `That slot keeps getting taken: ${errorText(created.result)}`, "failed", [NOTESPACE_LINK]);
    }
    return answer(
      `The API refused the write (HTTP ${created.result.status ?? "?"}). I'll report its message as-is rather than retry around a guardrail.`,
      `Not booked. NoteSpace said: "${errorText(created.result)}"`,
      "failed",
      [NOTESPACE_LINK],
    );
  }

  const decision = mem
    .filter((e): e is Extract<MemoryEntry, { type: "approval" }> => e.type === "approval" && sameArgs(e.args, args))
    .at(-1);
  if (decision && !decision.approved) {
    return answer(
      "You rejected the write, so nothing was sent. Reads are free; writes need a yes.",
      `Stopped before booking. ${pretty} is still free if you change your mind.`,
      "stopped",
      [NOTESPACE_LINK],
    );
  }

  const notes = [...intent.notes];
  if (widened) notes.push(`${hhmm(intent.exactStart!)} wasn't free, so this is the nearest slot after it.`);
  return call(
    `${busy} existing booking${busy === 1 ? "" : "s"} in those rooms that day. The earliest gap is ${pretty}.${notes.length ? " " + notes.join(" ") : ""} Creating a booking changes real data, so I'll ask you first.`,
    "notespace.create_booking",
    args,
    `Book ${pretty} (${dur(intent.durationMin)}) for "${PURPOSE}"`,
  );
}

// ── House prices ─────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = { F: "flat", T: "terraced house", S: "semi-detached house", D: "detached house" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type ModelInfo = {
  features: string[];
  trained_rows: number;
  data_period: string;
  n_estimators: number;
  metrics: { median_ae: number; mape_median: number; within_20pct: number };
  boroughs: string[];
  districts?: string[];
  district_boroughs?: string[];
};

function displayBorough(b: string): string {
  return b.replace(/ (Of|And|Upon) /g, (m) => m.toLowerCase());
}

function planEstimate(intent: EstimateIntent, mem: MemoryEntry[]): Decision {
  const infoObs = obsOf(mem, "house_prices.describe_model").at(-1);
  if (!infoObs) {
    const args: Args = {};
    if (intent.borough) args.borough = intent.borough;
    if (intent.district) args.district = intent.district;
    return call(
      "Before estimating I want to know what the model can actually see. I'll load the exported Random Forest and read its feature list.",
      "house_prices.describe_model",
      args,
    );
  }
  if (!infoObs.result.ok) return answer("Couldn't load the model.", `The model file didn't load: ${errorText(infoObs.result)}`, "failed");
  const info = infoObs.result.data as unknown as ModelInfo;

  let borough = intent.borough;
  let district = intent.district;
  const notes: string[] = [];
  if (!borough && district && info.district_boroughs?.length) {
    borough = info.district_boroughs[0];
    notes.push(`${district} is in ${displayBorough(borough)} in the training data.`);
  }
  if (!borough) {
    return answer(
      "The model needs a borough at minimum, and I couldn't find one in the goal.",
      `Which London borough? The model knows all ${info.boroughs.length}, e.g. Hackney, Camden, Croydon or Wandsworth. Try "Estimate a flat in Camden".`,
      "info",
      [{ href: "/projects/house-prices", label: "Open the estimator" }],
    );
  }
  if (district && info.districts && !info.districts.includes(district)) {
    notes.push(`${district} isn't one of ${displayBorough(borough)}'s districts in the data, so I'll leave the district blank.`);
    district = null;
  }

  const predObs = obsOf(mem, "house_prices.predict").at(-1);
  const ignored = intent.ignored;
  if (!predObs) {
    const lim = ignored.length
      ? ` Honest limitation: the features are ${info.features.join(", ")}. There's no bedroom count, size or condition, so I'll ignore ${ignored.join("; ")}.`
      : "";
    return call(
      `It was trained on ${info.trained_rows.toLocaleString("en-GB")} London sales (${info.data_period}).${lim}${intent.assumed.length ? " " + intent.assumed.join(" ") : ""}${notes.length ? " " + notes.join(" ") : ""}`,
      "house_prices.predict",
      {
        borough,
        postcode_district: district,
        property_type: intent.propertyType,
        tenure: intent.tenure,
        new_build: intent.newBuild,
        month: intent.month,
      },
    );
  }
  if (!predObs.result.ok) return answer("Prediction failed.", `The model errored: ${errorText(predObs.result)}`, "failed");
  const p = predObs.result.data as { display: string; low_display: string; high_display: string };
  const what = `${intent.newBuild === "Y" ? "new-build " : ""}${intent.tenure === "F" ? "freehold" : "leasehold"} ${TYPE_LABEL[intent.propertyType]} in ${displayBorough(borough)}${district ? ` (${district})` : ""}, sold in ${MONTHS[intent.month - 1]} 2024`;
  const mape = Math.round(info.metrics.mape_median * 100);
  return answer(
    `The ${info.n_estimators} trees disagree a fair bit, so I'll give the spread as well as the mean, and the model's typical error.`,
    `About ${p.display} for a ${what}. Most trees say ${p.low_display} – ${p.high_display}.` +
      (ignored.length ? ` This ignores ${ignored.map((s) => s.replace(/ \(.*\)$/, "")).join(", ")}: it's the typical price of any such property there, not yours specifically.` : "") +
      ` Its median error in cross-validation is about ${mape}%, so treat it as a ballpark.`,
    "done",
    [{ href: "/projects/house-prices", label: "Compare in the estimator" }],
  );
}

// ── Firewall ─────────────────────────────────────────────────────────

function describeCommand(cmd: string): string {
  const [op, a, b] = cmd.split(" ");
  if (op === "A") return `Add a rule allowing ${a} on port ${b}.`;
  if (op === "D") return `Delete the rule ${a} ${b}.`;
  if (op === "C") return `Check whether ${a}:${b} gets through. The first matching rule wins; no match means rejected.`;
  return "List the rule table to confirm the end state.";
}

function planFirewall(intent: FirewallIntent, mem: MemoryEntry[]): Decision {
  const done = obsOf(mem, "firewall.execute");
  const cmds = intent.commands.at(-1) === "L" ? intent.commands : [...intent.commands, "L"];
  if (done.length < cmds.length) {
    const cmd = cmds[done.length];
    const prefix =
      done.length === 0
        ? `I turned that into ${intent.commands.length} protocol line${intent.commands.length === 1 ? "" : "s"} for the firewall engine (a TypeScript port of Rowan's C server). It starts with an empty table, and its default is reject. `
        : "";
    return call(prefix + describeCommand(cmd), "firewall.execute", { request: cmd });
  }
  const checks = done.filter((o) => String(o.args.request).startsWith("C "));
  const lines = checks.map((o) => {
    const [, ip, port] = String(o.args.request).split(" ");
    return `${ip}:${port} → ${(o.result.data as { response: string }).response}`;
  });
  const table = done.at(-1)!.result.data as { rules: string[] };
  return answer(
    "Every command has a response from the engine, so I can report straight from the observations.",
    (lines.length ? lines.join(". ") + ". " : "") +
      `The table now holds ${table.rules.length} rule${table.rules.length === 1 ? "" : "s"}${table.rules.length ? `: ${table.rules.join("; ")}` : ""}.`,
    "done",
    [{ href: "/projects/firewall", label: "Open the firewall demo" }],
  );
}

// ── Site knowledge ───────────────────────────────────────────────────

type Hit = { title: string; href: string; snippet: string; links?: Link[]; source: string };

function planSearch(query: string, mem: MemoryEntry[]): Decision {
  const obs = obsOf(mem, "site.search").at(-1);
  if (!obs) {
    return call(
      "This is a question about Rowan's work, so I'll search the site itself (projects, the About page and blog posts) rather than answer from memory. Every claim in the answer should cite a page.",
      "site.search",
      { query, limit: 3 },
    );
  }
  if (!obs.result.ok) return answer("Search failed.", `The search index didn't load: ${errorText(obs.result)}`, "failed");
  const hits = (obs.result.data as { hits: Hit[] }).hits;
  if (hits.length === 0) {
    return answer(
      "Nothing in the index matches, and I won't invent an answer.",
      "I couldn't find that on the site. Try asking about a project, a technology (e.g. Spring Boot, PyTorch, Azure) or his background.",
      "info",
      [{ href: "/projects", label: "All projects" }],
    );
  }
  const text = hits.map((h, i) => `[${i + 1}] ${h.title}: ${h.snippet}`).join("\n");
  const links: Link[] = [];
  hits.forEach((h, i) => {
    links.push({ href: h.href, label: `[${i + 1}] ${h.title}` });
    for (const l of h.links ?? []) if (l.href !== h.href) links.push({ href: l.href, label: `${h.title}: ${l.label}` });
  });
  return answer(
    `${hits.length} source${hits.length === 1 ? "" : "s"} matched. I'll quote the best sentence from each and cite it, and leave the ranking visible in the observation.`,
    text,
    "done",
    links,
  );
}

// ── Entry ────────────────────────────────────────────────────────────

export const CAPABILITIES = [
  "Book a NoteSpace practice room (with your approval before anything is written)",
  "Estimate a London sale price with the house-price model",
  "Add firewall rules and check connections against them",
  "Search Rowan's projects, About page and blog, with citations",
];

export function plan(intent: Intent, mem: MemoryEntry[]): Decision {
  switch (intent.kind) {
    case "book":
      return planBook(intent, mem);
    case "estimate":
      return planEstimate(intent, mem);
    case "firewall":
      return planFirewall(intent, mem);
    case "search":
      return planSearch(intent.query, mem);
    case "unknown":
      return answer(
        "That doesn't match any tool I have. I'd rather say so than guess, so here's what I can actually do.",
        `I can't help with that one. I can:\n${CAPABILITIES.map((c) => `• ${c}`).join("\n")}\nTry one of the suggested goals.`,
        "info",
      );
  }
}

// ── The loop ─────────────────────────────────────────────────────────

export type Planner = (intent: Intent, mem: MemoryEntry[]) => Decision;

export type RunOptions = {
  /** Hard cap on tool calls per run (a guardrail against loops). */
  maxCalls?: number;
  now?: () => number;
};

export class AgentRun {
  events: TraceEvent[] = [];
  readonly memory: MemoryEntry[] = [];
  done = false;

  private queue: EventBody[] = [];
  private pendingCall: { tool: string; args: Args } | null = null;
  private awaiting: { tool: string; args: Args; id: number } | null = null;
  private calls = 0;
  private nextId = 1;
  private t0: number;
  private now: () => number;
  private maxCalls: number;
  private goal: string;
  private intent: Intent;
  private tools: Tools;
  private planner: Planner;

  constructor(goal: string, intent: Intent, tools: Tools, planner: Planner, opts: RunOptions = {}) {
    this.goal = goal;
    this.intent = intent;
    this.tools = tools;
    this.planner = planner;
    this.now = opts.now ?? (() => Date.now());
    this.maxCalls = opts.maxCalls ?? 12;
    this.t0 = this.now();
    this.queue.push({ kind: "goal", text: goal, intent });
  }

  get waitingForApproval(): boolean {
    return this.awaiting !== null;
  }

  /** The tool the next `next()` will execute, if any (for "running…" UI). */
  get runningTool(): string | null {
    return this.pendingCall?.tool ?? null;
  }

  private push(body: EventBody): TraceEvent {
    const ev = { ...body, id: this.nextId++, t: Math.round(this.now() - this.t0) } as TraceEvent;
    this.events = [...this.events, ev];
    return ev;
  }

  /** Produce the next trace event. null = finished, or blocked on approval. */
  async next(): Promise<TraceEvent | null> {
    if (this.done || this.awaiting) return null;

    if (this.pendingCall) {
      const { tool, args } = this.pendingCall;
      this.pendingCall = null;
      const spec = this.tools[tool];
      const started = this.now();
      let result: ToolResult;
      try {
        result = await spec.run(args);
      } catch (e) {
        result = { ok: false, status: null, data: { error: e instanceof Error ? e.message : String(e) }, summary: "Tool threw an error" };
      }
      const ms = Math.round(this.now() - started);
      this.memory.push({ type: "obs", tool, args, result });
      return this.push({ kind: "observation", tool, ok: result.ok, status: result.status, data: result.data, summary: result.summary, ms });
    }

    if (this.queue.length === 0) this.think();
    const body = this.queue.shift()!;
    const ev = this.push(body);
    if (body.kind === "call") this.pendingCall = { tool: body.tool, args: body.args };
    if (body.kind === "approval") this.awaiting = { tool: body.tool, args: body.args, id: ev.id };
    if (body.kind === "answer") this.done = true;
    return ev;
  }

  /** Record the human's decision on a pending approval. */
  decide(approved: boolean): TraceEvent | null {
    const a = this.awaiting;
    if (!a) return null;
    this.awaiting = null;
    this.memory.push({ type: "approval", tool: a.tool, args: a.args, approved });
    let updated: TraceEvent | null = null;
    this.events = this.events.map((e) => {
      if (e.id !== a.id || e.kind !== "approval") return e;
      updated = { ...e, decision: approved ? "approved" : "rejected" };
      return updated;
    });
    if (approved) {
      this.calls++;
      this.queue.unshift({ kind: "call", tool: a.tool, args: a.args });
    }
    return updated;
  }

  private think(): void {
    if (this.calls >= this.maxCalls) {
      this.queue.push(
        { kind: "thought", text: `That's ${this.calls} tool calls, my budget for one goal. Stopping is safer than looping.` },
        { kind: "answer", text: "I hit my step budget without finishing. Try a narrower goal.", links: [], outcome: "failed" },
      );
      return;
    }
    const d = this.planner(this.intent, this.memory);
    this.queue.push({ kind: "thought", text: d.thought });
    if ("answer" in d) {
      this.queue.push({ kind: "answer", text: d.answer.text, links: d.answer.links ?? [], outcome: d.answer.outcome });
      return;
    }
    const spec = this.tools[d.call.tool];
    if (!spec) {
      this.queue.push({ kind: "answer", text: `I planned a tool I don't have (${d.call.tool}), so I stopped.`, links: [], outcome: "failed" });
      return;
    }
    if (spec.effect === "write" || d.call.approval) {
      this.queue.push({
        kind: "approval",
        tool: d.call.tool,
        args: d.call.args,
        summary: d.call.approval ?? `Run ${d.call.tool}`,
        decision: "pending",
      });
    } else {
      this.calls++;
      this.queue.push({ kind: "call", tool: d.call.tool, args: d.call.args });
    }
  }
}
