// Run with:
//   node --experimental-strip-types --test src/app/projects/firewall/lib/firewall.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MESSAGES as M,
  emptyState,
  execute,
  executeAll,
  formatIp,
  parseIp,
  parsePort,
  parseQuery,
  parseRule,
  simulateClients,
  Mutex,
} from "./firewall.ts";

const run = (...lines) => executeAll(lines).outputs;
const instantSleep = () => Promise.resolve();
// Yield to the macrotask queue so interleavings actually happen.
const tickSleep = () => new Promise((r) => setImmediate(r));

test("parseIp accepts valid addresses and rejects malformed ones", () => {
  assert.equal(parseIp("0.0.0.0"), 0);
  assert.equal(parseIp("255.255.255.255"), 0xffffffff);
  assert.equal(formatIp(parseIp("147.188.192.41")), "147.188.192.41");
  for (const bad of [
    "",
    "1.2.3",
    "1.2.3.4.5",
    "256.0.0.1",
    "1.2.3.-1",
    "01.2.3.4",
    "a.b.c.d",
    "1..2.3",
    "1.2.3.4 ",
  ]) {
    assert.equal(parseIp(bad), null, bad);
  }
});

test("parsePort bounds", () => {
  assert.equal(parsePort("0"), 0);
  assert.equal(parsePort("65535"), 65535);
  for (const bad of ["65536", "-1", "", "80a", "007", "1e3"]) {
    assert.equal(parsePort(bad), null, bad);
  }
});

test("parseRule: single values and ranges", () => {
  assert.equal(parseRule("147.188.192.41 443").text, "147.188.192.41 443");
  const r = parseRule("147.188.192.0-147.188.255.255   0-1023");
  assert.equal(r.text, "147.188.192.0-147.188.255.255 0-1023");
  assert.equal(r.ports.end, 1023);
});

test("parseRule rejects reversed/equal ranges and junk", () => {
  for (const bad of [
    "10.0.0.5-10.0.0.1 80",
    "10.0.0.1-10.0.0.1 80",
    "10.0.0.1 90-80",
    "10.0.0.1 80-80",
    "10.0.0.1",
    "10.0.0.1 80 90",
    "10.0.0.1-  80",
    "10.0.0.1 -80",
    "10.0.0.1 80-",
    "10.0.0.1-10.0.0.2-10.0.0.3 80",
  ]) {
    assert.equal(parseRule(bad), null, bad);
  }
});

test("parseQuery rejects ranges", () => {
  assert.ok(parseQuery("1.2.3.4 80"));
  assert.equal(parseQuery("1.2.3.4-1.2.3.5 80"), null);
  assert.equal(parseQuery("1.2.3.4 80-81"), null);
});

test("A: add valid and invalid rules", () => {
  assert.deepEqual(run("A 147.188.192.41 443", "A 1.2.3 80", "A 1.2.3.4 70000"), [
    M.ruleAdded,
    M.invalidRule,
    M.invalidRule,
  ]);
});

test("C: accept / reject / illegal", () => {
  assert.deepEqual(
    run(
      "C 10.0.0.1 80",
      "A 147.188.192.0-147.188.255.255 0-1023",
      "C 147.188.200.7 443",
      "C 147.188.200.7 1024",
      "C 147.189.0.0 80",
      "C 147.188.192.0 0",
      "C 147.188.255.255 1023",
      "C 300.1.1.1 80",
      "C 1.1.1.1",
    ),
    [
      M.rejected,
      M.ruleAdded,
      M.accepted,
      M.rejected,
      M.rejected,
      M.accepted,
      M.accepted,
      M.illegalQuery,
      M.illegalQuery,
    ],
  );
});

test("L lists rules with the queries each one accepted (first match wins)", () => {
  const out = run(
    "A 10.0.0.0-10.0.0.255 80",
    "A 10.0.0.7 80",
    "A 192.168.1.1 22",
    "C 10.0.0.7 80",
    "C 192.168.1.1 22",
    "C 10.0.0.9 80",
    "C 8.8.8.8 53",
    "L",
  );
  assert.equal(
    out.at(-1),
    [
      "Rule: 10.0.0.0-10.0.0.255 80",
      "Query: 10.0.0.7 80",
      "Query: 10.0.0.9 80",
      "Rule: 10.0.0.7 80",
      "Rule: 192.168.1.1 22",
      "Query: 192.168.1.1 22",
    ].join("\n"),
  );
});

test("L on empty table is empty", () => {
  assert.deepEqual(run("L"), [""]);
});

test("D: delete, not found, invalid; queries go with the rule", () => {
  const { outputs } = executeAll([
    "A 10.0.0.1 80",
    "C 10.0.0.1 80",
    "D 10.0.0.2 80",
    "D 10.0.0.1-10.0.0.0 80",
    "D 10.0.0.1   80",
    "D 10.0.0.1 80",
    "L",
    "C 10.0.0.1 80",
  ]);
  assert.deepEqual(outputs, [
    M.ruleAdded,
    M.accepted,
    M.ruleNotFound,
    M.ruleInvalid,
    M.ruleDeleted,
    M.ruleNotFound,
    "",
    M.rejected,
  ]);
});

test("D removes only one of two duplicate rules", () => {
  const out = run("A 1.1.1.1 1", "A 1.1.1.1 1", "D 1.1.1.1 1", "L");
  assert.equal(out.at(-1), "Rule: 1.1.1.1 1");
});

test("R lists every request in order, including bad ones and itself", () => {
  const out = run("A 1.1.1.1 1", "garbage", "C 1.1.1.1 1", "R");
  assert.equal(out.at(-1), ["A 1.1.1.1 1", "garbage", "C 1.1.1.1 1", "R"].join("\n"));
});

test("Illegal request for unknown or malformed commands", () => {
  assert.deepEqual(run("X", "", "a 1.1.1.1 1", "AB 1.1.1.1 1", "L extra", "R 1", "A1.1.1.1 1"), [
    M.illegalRequest,
    M.illegalRequest,
    M.illegalRequest,
    M.illegalRequest,
    M.illegalRequest,
    M.illegalRequest,
    M.illegalRequest,
  ]);
});

test("execute never mutates the input state", () => {
  const s0 = emptyState();
  const s1 = execute(s0, "A 1.1.1.1 1").state;
  execute(s1, "C 1.1.1.1 1");
  execute(s1, "D 1.1.1.1 1");
  assert.equal(s0.rules.length, 0);
  assert.equal(s0.requests.length, 0);
  assert.equal(s1.rules.length, 1);
  assert.equal(s1.rules[0].queries.length, 0);
  assert.equal(s1.requests.length, 1);
});

test("Mutex grants the lock in FIFO order", async () => {
  const m = new Mutex();
  const order = [];
  await m.lock();
  const waiters = [1, 2, 3].map(async (i) => {
    await m.lock();
    order.push(i);
    m.unlock();
  });
  assert.equal(m.queueLength, 3);
  m.unlock();
  await Promise.all(waiters);
  assert.deepEqual(order, [1, 2, 3]);
  assert.equal(m.isLocked, false);
});

test("simulation with mutex: no lost updates", async () => {
  const r = await simulateClients({
    clients: 8,
    requestsPerClient: 12,
    useMutex: true,
    seed: 42,
    sleep: tickSleep,
  });
  assert.equal(r.events.length, r.sent);
  assert.equal(r.requestsLogged, r.sent);
  assert.equal(r.rulesInTable, r.addsAcknowledged);
  // Responses are serialised: seq strictly increasing in completion order.
  r.events.forEach((e, i) => assert.equal(e.seq, i + 1));
});

test("simulation without mutex: lost updates occur", async () => {
  const r = await simulateClients({
    clients: 8,
    requestsPerClient: 12,
    useMutex: false,
    seed: 42,
    sleep: tickSleep,
  });
  assert.equal(r.events.length, r.sent);
  assert.ok(r.requestsLogged < r.sent, "some request-log writes were lost");
  assert.ok(r.rulesInTable < r.addsAcknowledged, "some acknowledged rules were lost");
});

test("simulation is deterministic for a seed", async () => {
  const opts = { clients: 4, requestsPerClient: 6, useMutex: true, seed: 7, sleep: instantSleep };
  const a = await simulateClients(opts);
  const b = await simulateClients(opts);
  assert.deepEqual(
    a.events.map((e) => [e.client, e.request, e.output]),
    b.events.map((e) => [e.client, e.request, e.output]),
  );
});
