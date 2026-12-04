/*
 * Intent parser for the Agent Lab.
 *
 * Deterministic and rule-based: no language model. It turns a free-text goal
 * into a typed intent the planner can act on, and records what it assumed
 * or ignored so the trace can say so out loud.
 *
 * Kept free of imports and non-erasable TS syntax so the unit tests can run
 * it with `node --experimental-strip-types`.
 */

// ── Types ─────────────────────────────────────────────────────────────

export type DaySpec =
  | { type: "today" }
  | { type: "tomorrow" }
  | { type: "weekday"; index: number } // 0 = Monday … 6 = Sunday
  | { type: "offset"; days: number }
  | { type: "date"; date: string } // YYYY-MM-DD
  | { type: "any" };

export type BookIntent = {
  kind: "book";
  /** Lower-case search terms matched against room names and equipment. */
  equipment: string[];
  /** Human label for the equipment, e.g. "piano". */
  equipmentLabel: string | null;
  capacity: number | null;
  day: DaySpec;
  /** Search window in minutes since midnight (UK time). */
  window: { from: number; to: number; label: string };
  /** A fixed start time was asked for ("at 2pm"). */
  exactStart: number | null;
  durationMin: number;
  /** true if the goal says to book; false = only find a slot. */
  book: boolean;
  notes: string[];
};

export type EstimateIntent = {
  kind: "estimate";
  borough: string | null;
  district: string | null;
  propertyType: "F" | "T" | "S" | "D";
  tenure: "L" | "F";
  newBuild: "N" | "Y";
  month: number;
  /** Things the goal mentioned that the model cannot use. */
  ignored: string[];
  /** Defaults filled in because the goal didn't say. */
  assumed: string[];
};

export type FirewallIntent = {
  kind: "firewall";
  /** Protocol lines for the firewall engine, in order: "A …", "C …", "D …", "L". */
  commands: string[];
};

export type SearchIntent = { kind: "search"; query: string };

export type UnknownIntent = { kind: "unknown"; text: string };

export type Intent = BookIntent | EstimateIntent | FirewallIntent | SearchIntent | UnknownIntent;

// ── Shared vocab ─────────────────────────────────────────────────────

/** Borough names exactly as the house-price model spells them (Land Registry). */
export const BOROUGHS = [
  "Barking And Dagenham", "Barnet", "Bexley", "Brent", "Bromley", "Camden",
  "City Of London", "City Of Westminster", "Croydon", "Ealing", "Enfield",
  "Greenwich", "Hackney", "Hammersmith And Fulham", "Haringey", "Harrow",
  "Havering", "Hillingdon", "Hounslow", "Islington", "Kensington And Chelsea",
  "Kingston Upon Thames", "Lambeth", "Lewisham", "Merton", "Newham",
  "Redbridge", "Richmond Upon Thames", "Southwark", "Sutton", "Tower Hamlets",
  "Waltham Forest", "Wandsworth",
];

const BOROUGH_ALIASES: [RegExp, string][] = [
  [/\bbarking\b|\bdagenham\b/, "Barking And Dagenham"],
  [/\bcity of london\b|\bthe city\b/, "City Of London"],
  [/\bwestminster\b/, "City Of Westminster"],
  [/\bhammersmith\b|\bfulham\b/, "Hammersmith And Fulham"],
  [/\bkensington\b|\bchelsea\b/, "Kensington And Chelsea"],
  [/\bkingston\b/, "Kingston Upon Thames"],
  [/\brichmond\b/, "Richmond Upon Thames"],
  [/\btower hamlets\b/, "Tower Hamlets"],
  [/\bwaltham forest\b|\bwalthamstow\b/, "Waltham Forest"],
];

const WEEKDAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const MONTH_NAMES = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, a: 1, an: 1, half: 0.5,
};

/** Room-equipment keywords -> terms matched against room names and equipment. */
const EQUIPMENT: { re: RegExp; label: string; terms: string[] }[] = [
  { re: /\bpiano|\bgrand\b|\bsteinway\b|\bkeyboard\b/, label: "piano", terms: ["piano", "grand", "steinway"] },
  { re: /\bdrum|\bpercussion\b|\bkit\b/, label: "drum kit", terms: ["drum"] },
  { re: /\brecord|\bstudio\b|\bmics?\b|\bmicrophone|\bvocal booth\b/, label: "recording kit", terms: ["recording", "mic", "studio"] },
  { re: /\bband\b|\bamps?\b|\bguitar\b|\bbass\b/, label: "band kit", terms: ["amp", "band"] },
  { re: /\bstage\b|\brecital\b|\bpa\b|\bconcert\b/, label: "stage", terms: ["stage", "pa system", "recital"] },
  { re: /\bensemble\b|\bchoir\b|\bchamber\b/, label: "ensemble space", terms: ["ensemble", "music stands"] },
];

// ── Small helpers ────────────────────────────────────────────────────

const IP = String.raw`(?:\d{1,3}\.){3}\d{1,3}`;
const IP_RANGE = String.raw`${IP}(?:\s*-\s*${IP})?`;
const PORT_RANGE = String.raw`\d{1,5}(?:\s*-\s*\d{1,5})?`;

function num(word: string): number | null {
  if (/^\d+(\.\d+)?$/.test(word)) return Number(word);
  return word in NUMBER_WORDS ? NUMBER_WORDS[word] : null;
}

function squash(s: string): string {
  return s.replace(/\s+/g, "");
}

export function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

// ── Classifier ───────────────────────────────────────────────────────

export function classify(text: string): Intent["kind"] {
  const t = text.toLowerCase();
  if (new RegExp(IP).test(t) || /\bfirewall\b|\bport\s+\d/.test(t)) return "firewall";
  if (
    /\b(book|reserve)\b/.test(t) ||
    /\b(room|studio|notespace|practi[cs]e)\b/.test(t) ||
    (/\b(free|available)\b/.test(t) && EQUIPMENT.some((e) => e.re.test(t)))
  ) {
    return "book";
  }
  const hasPlace =
    BOROUGHS.some((b) => t.includes(b.toLowerCase())) ||
    BOROUGH_ALIASES.some(([re]) => re.test(t));
  if (
    /\b(price|prices|estimate|worth|value|valuation|cost)\b/.test(t) ||
    (hasPlace && /\b(flat|house|home|terrace|terraced|semi|detached|maisonette|apartment|bed)\b/.test(t))
  ) {
    return "estimate";
  }
  if (
    /\browan\b|\b(he|his|you|your)\b|\bbuilt\b|\bbuild\b|\bprojects?\b|\bblog\b|\bposts?\b|\bexperience\b|\bskills?\b|\bstack\b|\bwork(ed)?\b|\buniversity\b|\bsearch\b|\bwho\b|\bwhat\b/.test(
      t,
    )
  ) {
    return "search";
  }
  return "unknown";
}

// ── Booking ──────────────────────────────────────────────────────────

const OPEN = 9 * 60;
const CLOSE = 18 * 60;

/** "2pm", "2:30 pm", "14:00", "noon" -> minutes since midnight. */
function parseClock(t: string): number | null {
  if (/\bnoon\b|\bmidday\b/.test(t)) return 12 * 60;
  let m = /\b(?:at|from)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/.exec(t);
  if (!m) m = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(t);
  if (!m) m = /\b(\d{1,2}):(\d{2})\b()/.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ampm = m[3];
  if (ampm === "pm" && h < 12) h += 12;
  if (ampm === "am" && h === 12) h = 0;
  // "at 2" with no am/pm: inside opening hours that must mean the afternoon.
  if (!ampm && h >= 1 && h <= 6) h += 12;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function parseDuration(t: string): { min: number; said: boolean } {
  // "1 hour", "1.5 hours", "an hour", "90 minutes", "2h", "half an hour", "1h30"
  if (/\bhalf an hour\b|\bhalf-hour\b/.test(t)) return { min: 30, said: true };
  const hm = /\b(\d+)\s*h(?:ours?|rs?)?\s*(\d+)\s*m(?:in(?:ute)?s?)?\b/.exec(t);
  if (hm) return { min: Number(hm[1]) * 60 + Number(hm[2]), said: true };
  const h = /\b(\d+(?:\.\d+)?|an?|one|two|three|four|five|six)\s*(?:-\s*)?(?:hours?|hrs?|h)\b(?:\s+and\s+a\s+half)?/.exec(t);
  if (h) {
    const n = num(h[1]) ?? 1;
    const extra = /and a half/.test(h[0]) ? 0.5 : 0;
    return { min: Math.round((n + extra) * 60), said: true };
  }
  const m = /\b(\d+)\s*(?:minutes?|mins?|m)\b/.exec(t);
  if (m) return { min: Number(m[1]), said: true };
  return { min: 60, said: false };
}

function parseDay(t: string): DaySpec {
  if (/\btoday\b|\bthis (morning|afternoon|evening)\b|\btonight\b/.test(t)) return { type: "today" };
  if (/\btomorrow\b/.test(t)) return { type: "tomorrow" };
  const iso = /\b(\d{4}-\d{2}-\d{2})\b/.exec(t);
  if (iso) return { type: "date", date: iso[1] };
  const inDays = /\bin\s+(\d+|one|two|three|four|five|six|seven|ten)\s+days?\b/.exec(t);
  if (inDays) return { type: "offset", days: num(inDays[1]) ?? 1 };
  for (let i = 0; i < WEEKDAY_NAMES.length; i++) {
    if (new RegExp(`\\b${WEEKDAY_NAMES[i]}\\b`).test(t)) return { type: "weekday", index: i };
  }
  return { type: "any" };
}

export function parseBooking(text: string): BookIntent {
  const t = text.toLowerCase();
  const notes: string[] = [];

  const eq = EQUIPMENT.find((e) => e.re.test(t));
  const capM = /\bfor\s+(\d+|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:people|players|musicians|of us|persons)\b/.exec(t);
  const capacity = capM ? num(capM[1]) : null;

  const dur = parseDuration(t);
  let durationMin = dur.min;
  if (!dur.said) notes.push("No length given, so I'll look for 1 hour.");
  const rounded = Math.min(180, Math.max(30, Math.round(durationMin / 30) * 30));
  if (rounded !== durationMin) {
    notes.push(
      `NoteSpace books in 30-minute steps from 30 minutes to 3 hours, so ${durationMin} minutes becomes ${rounded}.`,
    );
    durationMin = rounded;
  }

  let window = { from: OPEN, to: CLOSE, label: "any time (09:00–18:00)" };
  let exactStart: number | null = null;
  if (/\bmorning\b/.test(t)) window = { from: OPEN, to: 12 * 60, label: "morning (09:00–12:00)" };
  else if (/\blunch(time)?\b/.test(t)) window = { from: 12 * 60, to: 14 * 60, label: "lunchtime (12:00–14:00)" };
  else if (/\bafternoon\b/.test(t)) window = { from: 12 * 60, to: CLOSE, label: "afternoon (12:00–18:00)" };
  else if (/\bevening\b|\btonight\b/.test(t)) {
    window = { from: 16 * 60, to: CLOSE, label: "late afternoon (16:00–18:00)" };
    notes.push("Rooms close at 18:00, so 'evening' means the last slots before closing.");
  }
  const clock = parseClock(t);
  if (clock !== null) {
    exactStart = clock;
    window = { from: clock, to: clock + durationMin, label: `starting ${hhmm(clock)}` };
  }

  return {
    kind: "book",
    equipment: eq ? eq.terms : [],
    equipmentLabel: eq ? eq.label : null,
    capacity,
    day: parseDay(t),
    window,
    exactStart,
    durationMin,
    book: /\b(book|reserve)\b/.test(t),
    notes,
  };
}

// ── House prices ─────────────────────────────────────────────────────

export function parseEstimate(text: string): EstimateIntent {
  const t = text.toLowerCase();
  const ignored: string[] = [];
  const assumed: string[] = [];

  let borough: string | null = null;
  // Longest names first so "City Of Westminster" beats a shorter partial.
  for (const b of [...BOROUGHS].sort((a, z) => z.length - a.length)) {
    if (t.includes(b.toLowerCase())) {
      borough = b;
      break;
    }
  }
  if (!borough) {
    const alias = BOROUGH_ALIASES.find(([re]) => re.test(t));
    if (alias) borough = alias[1];
  }

  // Postcode district, e.g. E8, N16, SW11, W1H. Matched on the original text.
  const pc = /\b([A-Z]{1,2}\d{1,2}[A-Z]?)\b/.exec(text.toUpperCase());
  const district = pc && /[A-Z]\d/.test(pc[1]) && !/^\d/.test(pc[1]) ? pc[1] : null;

  let propertyType: EstimateIntent["propertyType"] = "F";
  if (/\bsemi\b|\bsemi-detached\b/.test(t)) propertyType = "S";
  else if (/\bdetached\b/.test(t)) propertyType = "D";
  else if (/\bterrace(d)?\b/.test(t)) propertyType = "T";
  else if (/\bflat\b|\bapartment\b|\bmaisonette\b|\bstudio\b/.test(t)) propertyType = "F";
  else if (/\bhouse\b|\bhome\b/.test(t)) {
    propertyType = "T";
    assumed.push("'House' without a type: assuming terraced, the most common London house.");
  } else assumed.push("No property type given: assuming a flat.");

  let tenure: EstimateIntent["tenure"] = propertyType === "F" ? "L" : "F";
  if (/\bfreehold\b/.test(t)) tenure = "F";
  else if (/\bleasehold\b/.test(t)) tenure = "L";
  else assumed.push(`Tenure not given: ${tenure === "L" ? "leasehold, as most flats are" : "freehold, as most houses are"}.`);

  const newBuild: EstimateIntent["newBuild"] = /\bnew[- ]?build\b|\bnewly built\b|\bnew development\b/.test(t) ? "Y" : "N";

  let month = 6;
  const mi = MONTH_NAMES.findIndex((m) => new RegExp(`\\b${m}\\b`).test(t));
  if (mi >= 0) month = mi + 1;
  else assumed.push("No month given: June 2024, the estimator's default.");

  const beds = /\b(\d+|one|two|three|four|five|six)[- ]?(?:bed(?:room)?s?|br)\b/.exec(t);
  if (beds) ignored.push(`${beds[0]} (the model has no bedroom count)`);
  for (const [re, label] of [
    [/\bgarden\b/, "garden"],
    [/\bparking\b|\bgarage\b/, "parking"],
    [/\b\d+\s*(?:sq\.?\s*(?:ft|m)|square (?:feet|metres|meters))\b/, "floor area"],
    [/\bbathrooms?\b/, "bathrooms"],
  ] as [RegExp, string][]) {
    if (re.test(t)) ignored.push(`${label} (not a model feature)`);
  }

  return { kind: "estimate", borough, district, propertyType, tenure, newBuild, month, ignored, assumed };
}

// ── Firewall ─────────────────────────────────────────────────────────

export function parseFirewall(text: string): FirewallIntent {
  const t = text.toLowerCase();
  type Hit = { at: number; cmd: string };
  const hits: Hit[] = [];
  let lastRule: { ip: string; port: string } | null = null;

  // allow / add / permit <ips> (on|port|:) <ports>
  const allowRe = new RegExp(
    String.raw`\b(allow|add|permit|open|delete|remove|drop)\s+(?:rule\s+)?(?:for\s+)?(${IP_RANGE})\s*(?:(?:on|to|at)\s+)?(?:ports?\s+|:)?(${PORT_RANGE})?`,
    "g",
  );
  for (const m of t.matchAll(allowRe)) {
    const ips = squash(m[2]);
    const ports = m[3] ? squash(m[3]) : null;
    if (!ports) continue;
    const verb = m[1];
    const op = verb === "delete" || verb === "remove" || verb === "drop" ? "D" : "A";
    hits.push({ at: m.index ?? 0, cmd: `${op} ${ips} ${ports}` });
    if (op === "A") lastRule = { ip: ips.split("-")[0], port: ports.split("-")[0] };
  }

  // check / test / query <ip>(:| on port | port | ) <port>, or "check it"
  const checkRe = new RegExp(
    String.raw`\b(check|test|query|try|is)\s+(?:(?:whether|if|that)\s+)?(?:(${IP})\s*(?::|\s+on\s+port\s+|\s+port\s+|\s+)(\d{1,5})|(it|that))`,
    "g",
  );
  for (const m of t.matchAll(checkRe)) {
    if (m[2] && m[3]) hits.push({ at: m.index ?? 0, cmd: `C ${m[2]} ${m[3]}` });
    else if (m[4] && lastRule) hits.push({ at: m.index ?? 0, cmd: `C ${lastRule.ip} ${lastRule.port}` });
  }

  if (/\b(list|show)\b.*\brules?\b/.test(t)) hits.push({ at: t.length, cmd: "L" });

  hits.sort((a, b) => a.at - b.at);
  return { kind: "firewall", commands: hits.map((h) => h.cmd) };
}

// ── Entry point ──────────────────────────────────────────────────────

export function parseIntent(text: string): Intent {
  const clean = text.trim().slice(0, 300);
  switch (classify(clean)) {
    case "firewall": {
      const fw = parseFirewall(clean);
      return fw.commands.length ? fw : { kind: "unknown", text: clean };
    }
    case "book":
      return parseBooking(clean);
    case "estimate":
      return parseEstimate(clean);
    case "search":
      return { kind: "search", query: clean };
    default:
      return { kind: "unknown", text: clean };
  }
}
