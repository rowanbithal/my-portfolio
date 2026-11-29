/*
 * Firewall rule engine — a TypeScript port of the C coursework server.
 *
 * Pure and framework-free: no DOM, no networking, no Node APIs. The same
 * file is used by the web demo and by the `node --test` unit tests, so it
 * only uses erasable TypeScript syntax (no enums / parameter properties)
 * and has no imports.
 *
 * Protocol (one request per line, one response per request):
 *   A <rule>        add a rule                -> "Rule added" | "Invalid rule"
 *   C <ip> <port>   check a connection        -> "Connection accepted" |
 *                                                "Connection rejected" |
 *                                                "Illegal IP address or port specified"
 *   D <rule>        delete a rule             -> "Rule deleted" | "Rule not found" |
 *                                                "Rule invalid"
 *   L               list rules + the queries each one accepted
 *   R               list every request received, in order
 *   anything else                             -> "Illegal request"
 *
 * A rule is "<ips> <ports>", where <ips> is an IPv4 address or a range
 * "a.b.c.d-e.f.g.h" (start < end) and <ports> is a port or a range "p-q"
 * (start < end), ports in 0..65535.
 */

// ── Types ─────────────────────────────────────────────────────────────

export type Range = { start: number; end: number };

export type Rule = {
  ips: Range;
  ports: Range;
  /** Canonical text form, e.g. "147.188.192.0-147.188.255.255 0-1023". */
  text: string;
};

export type Query = { ip: number; port: number; text: string };

export type RuleEntry = { rule: Rule; queries: Query[] };

/** Immutable snapshot of the server's shared state. */
export type FirewallState = {
  readonly rules: readonly RuleEntry[];
  readonly requests: readonly string[];
};

export type ExecResult = { state: FirewallState; output: string };

export const MESSAGES = {
  ruleAdded: "Rule added",
  invalidRule: "Invalid rule",
  accepted: "Connection accepted",
  rejected: "Connection rejected",
  illegalQuery: "Illegal IP address or port specified",
  ruleDeleted: "Rule deleted",
  ruleNotFound: "Rule not found",
  ruleInvalid: "Rule invalid",
  illegalRequest: "Illegal request",
} as const;

export const emptyState = (): FirewallState => ({ rules: [], requests: [] });

// ── Parsing / validation ─────────────────────────────────────────────

const OCTET = /^(0|[1-9][0-9]{0,2})$/;
const PORT = /^(0|[1-9][0-9]{0,4})$/;

/** Parse a dotted-quad IPv4 address to an unsigned 32-bit number, or null. */
export function parseIp(s: string): number | null {
  const parts = s.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const p of parts) {
    if (!OCTET.test(p)) return null;
    const n = Number(p);
    if (n > 255) return null;
    value = value * 256 + n;
  }
  return value;
}

export function formatIp(n: number): string {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

export function parsePort(s: string): number | null {
  if (!PORT.test(s)) return null;
  const n = Number(s);
  return n <= 65535 ? n : null;
}

function parseRange(
  s: string,
  parseOne: (x: string) => number | null,
): Range | null {
  const dash = s.indexOf("-");
  if (dash === -1) {
    const v = parseOne(s);
    return v === null ? null : { start: v, end: v };
  }
  const start = parseOne(s.slice(0, dash));
  const end = parseOne(s.slice(dash + 1));
  if (start === null || end === null || start >= end) return null;
  return { start, end };
}

function formatRange(r: Range, fmt: (n: number) => string): string {
  return r.start === r.end ? fmt(r.start) : `${fmt(r.start)}-${fmt(r.end)}`;
}

/** Split on runs of spaces/tabs, ignoring leading/trailing whitespace. */
function tokens(s: string): string[] {
  const t = s.trim();
  return t === "" ? [] : t.split(/[ \t]+/);
}

/** Parse "<ips> <ports>" into a Rule, or null if it is not a valid rule. */
export function parseRule(s: string): Rule | null {
  const parts = tokens(s);
  if (parts.length !== 2) return null;
  const ips = parseRange(parts[0], parseIp);
  const ports = parseRange(parts[1], parsePort);
  if (!ips || !ports) return null;
  return {
    ips,
    ports,
    text: `${formatRange(ips, formatIp)} ${formatRange(ports, String)}`,
  };
}

/** Parse "<ip> <port>" (single values only) into a Query, or null. */
export function parseQuery(s: string): Query | null {
  const parts = tokens(s);
  if (parts.length !== 2) return null;
  const ip = parseIp(parts[0]);
  const port = parsePort(parts[1]);
  if (ip === null || port === null) return null;
  return { ip, port, text: `${formatIp(ip)} ${port}` };
}

export function ruleMatches(rule: Rule, ip: number, port: number): boolean {
  return (
    ip >= rule.ips.start &&
    ip <= rule.ips.end &&
    port >= rule.ports.start &&
    port <= rule.ports.end
  );
}

function sameRule(a: Rule, b: Rule): boolean {
  return (
    a.ips.start === b.ips.start &&
    a.ips.end === b.ips.end &&
    a.ports.start === b.ports.start &&
    a.ports.end === b.ports.end
  );
}

// ── Request handling ─────────────────────────────────────────────────

/**
 * Execute one request line against a state snapshot. Pure: returns the new
 * state and the response text; the input state is never mutated.
 *
 * Every request (valid or not) is recorded, before it is processed, so `R`
 * includes itself — matching the C server, which logged each line on receipt.
 */
export function execute(state: FirewallState, line: string): ExecResult {
  const request = line.trim();
  const requests = [...state.requests, request];
  const s: FirewallState = { rules: state.rules, requests };

  // Command is a single letter followed by either nothing or whitespace.
  const m = /^([A-Za-z])(?:[ \t]+(.*))?$/.exec(request);
  if (!m) return { state: s, output: MESSAGES.illegalRequest };
  const cmd = m[1];
  const arg = m[2] ?? "";

  switch (cmd) {
    case "A": {
      const rule = parseRule(arg);
      if (!rule) return { state: s, output: MESSAGES.invalidRule };
      return {
        state: { ...s, rules: [...s.rules, { rule, queries: [] }] },
        output: MESSAGES.ruleAdded,
      };
    }
    case "C": {
      const q = parseQuery(arg);
      if (!q) return { state: s, output: MESSAGES.illegalQuery };
      const idx = s.rules.findIndex((e) => ruleMatches(e.rule, q.ip, q.port));
      if (idx === -1) return { state: s, output: MESSAGES.rejected };
      const rules = s.rules.map((e, i) =>
        i === idx ? { rule: e.rule, queries: [...e.queries, q] } : e,
      );
      return { state: { ...s, rules }, output: MESSAGES.accepted };
    }
    case "D": {
      const rule = parseRule(arg);
      if (!rule) return { state: s, output: MESSAGES.ruleInvalid };
      const idx = s.rules.findIndex((e) => sameRule(e.rule, rule));
      if (idx === -1) return { state: s, output: MESSAGES.ruleNotFound };
      return {
        state: { ...s, rules: s.rules.filter((_, i) => i !== idx) },
        output: MESSAGES.ruleDeleted,
      };
    }
    case "L": {
      if (arg !== "") return { state: s, output: MESSAGES.illegalRequest };
      const lines: string[] = [];
      for (const e of s.rules) {
        lines.push(`Rule: ${e.rule.text}`);
        for (const q of e.queries) lines.push(`Query: ${q.text}`);
      }
      return { state: s, output: lines.join("\n") };
    }
    case "R": {
      if (arg !== "") return { state: s, output: MESSAGES.illegalRequest };
      return { state: s, output: s.requests.join("\n") };
    }
    default:
      return { state: s, output: MESSAGES.illegalRequest };
  }
}

/** Convenience: run several lines in order, returning final state + outputs. */
export function executeAll(
  lines: string[],
  state: FirewallState = emptyState(),
): { state: FirewallState; outputs: string[] } {
  const outputs: string[] = [];
  for (const line of lines) {
    const r = execute(state, line);
    state = r.state;
    outputs.push(r.output);
  }
  return { state, outputs };
}

// ── Concurrency simulation ───────────────────────────────────────────

/**
 * A FIFO async mutex — the JS stand-in for pthread_mutex_t. Waiters are
 * granted the lock strictly in arrival order.
 */
export class Mutex {
  private locked = false;
  private waiters: Array<() => void> = [];

  async lock(): Promise<void> {
    if (!this.locked) {
      this.locked = true;
      return;
    }
    await new Promise<void>((resolve) => this.waiters.push(resolve));
  }

  unlock(): void {
    const next = this.waiters.shift();
    if (next) next();
    else this.locked = false;
  }

  get isLocked(): boolean {
    return this.locked;
  }

  get queueLength(): number {
    return this.waiters.length;
  }
}

/** Small deterministic PRNG (mulberry32) so simulations are reproducible. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SimEvent = {
  client: number;
  /** Global order in which the response was produced. */
  seq: number;
  request: string;
  output: string;
  /** How many other clients were queued on the mutex when this one got it. */
  waited: number;
};

export type SimOptions = {
  clients: number;
  requestsPerClient: number;
  /** true = guard the read-modify-write with the mutex (the C design). */
  useMutex: boolean;
  seed?: number;
  /** Max simulated "work" per request inside the critical section, in ms. */
  maxWorkMs?: number;
  /** Starting table (defaults to empty). */
  initial?: FirewallState;
  /** Called for every response, in completion order (for live UIs). */
  onEvent?: (e: SimEvent) => void;
  /** Injectable sleep, so tests can run without real timers. */
  sleep?: (ms: number) => Promise<void>;
};

export type SimResult = {
  state: FirewallState;
  events: SimEvent[];
  /** Requests sent by all clients. */
  sent: number;
  /** "A" requests that each client was told succeeded. */
  addsAcknowledged: number;
  /** Rules actually present in the final table. */
  rulesInTable: number;
  /** Requests present in the final request log. */
  requestsLogged: number;
};

const defaultSleep = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, ms));

/** Build the request script for one simulated client. */
export function clientScript(
  client: number,
  count: number,
  rand: () => number,
): string[] {
  const out: string[] = [];
  // Each client owns a /24 so its rules never collide with other clients'.
  const subnet = `10.0.${client}`;
  for (let i = 0; i < count; i++) {
    const r = rand();
    const host = 1 + Math.floor(rand() * 254);
    const port = 1 + Math.floor(rand() * 1023);
    if (i % 3 === 0 || r < 0.35) {
      out.push(`A ${subnet}.${host} ${port}`);
    } else if (r < 0.8) {
      out.push(`C ${subnet}.${host} ${port}`);
    } else if (r < 0.9) {
      out.push("L");
    } else {
      out.push(`C 999.${client}.0.1 80`); // deliberately illegal
    }
  }
  return out;
}

/**
 * Fire N simulated clients at one shared rule table, concurrently.
 *
 * Each request is handled as a read-modify-write of the shared state with an
 * `await` (simulated work / I/O) in the middle — exactly where a thread could
 * be pre-empted in C. With `useMutex` the whole section is serialised; without
 * it, two clients can read the same snapshot and the later write silently
 * discards the earlier one (a lost update).
 */
export async function simulateClients(opts: SimOptions): Promise<SimResult> {
  const rand = rng(opts.seed ?? 1);
  const sleep = opts.sleep ?? defaultSleep;
  const maxWork = opts.maxWorkMs ?? 20;
  const mutex = new Mutex();
  let shared: FirewallState = opts.initial ?? emptyState();
  const events: SimEvent[] = [];
  let seq = 0;
  let addsAcknowledged = 0;

  const scripts = Array.from({ length: opts.clients }, (_, c) =>
    clientScript(c + 1, opts.requestsPerClient, rand),
  );
  // Pre-compute delays so results are deterministic for a given seed.
  const delays = scripts.map((s) =>
    s.map(() => ({
      think: Math.floor(rand() * maxWork),
      work: 1 + Math.floor(rand() * maxWork),
    })),
  );

  async function runClient(c: number): Promise<void> {
    const script = scripts[c];
    for (let i = 0; i < script.length; i++) {
      const request = script[i];
      const { think, work } = delays[c][i];
      await sleep(think); // client "thinking" — outside the critical section

      let waited = 0;
      if (opts.useMutex) {
        waited = mutex.queueLength + (mutex.isLocked ? 1 : 0);
        await mutex.lock();
      }
      try {
        const snapshot = shared; // read
        await sleep(work); // pre-emption point
        const r = execute(snapshot, request); // modify
        shared = r.state; // write
        if (request.startsWith("A ") && r.output === MESSAGES.ruleAdded) {
          addsAcknowledged++;
        }
        const e: SimEvent = {
          client: c + 1,
          seq: ++seq,
          request,
          output: r.output,
          waited,
        };
        events.push(e);
        opts.onEvent?.(e);
      } finally {
        if (opts.useMutex) mutex.unlock();
      }
    }
  }

  await Promise.all(scripts.map((_, c) => runClient(c)));

  return {
    state: shared,
    events,
    sent: scripts.reduce((n, s) => n + s.length, 0),
    addsAcknowledged,
    rulesInTable: shared.rules.length,
    requestsLogged: shared.requests.length,
  };
}
