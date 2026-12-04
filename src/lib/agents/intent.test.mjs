// Run with: node --experimental-strip-types --test src/lib/agents/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, parseBooking, parseEstimate, parseFirewall, parseIntent } from "./intent.ts";

test("classifies the four suggested goals", () => {
  assert.equal(classify("Find a free piano room tomorrow afternoon for 1 hour and book it"), "book");
  assert.equal(classify("Estimate a 2-bed flat in Hackney"), "estimate");
  assert.equal(classify("Allow 147.188.192.41 on port 443 and check 147.188.192.41:443"), "firewall");
  assert.equal(classify("What has Rowan built with reinforcement learning?"), "search");
  assert.equal(classify("make me a sandwich"), "unknown");
  assert.equal(classify("How much is a terraced house in Camden?"), "estimate");
});

test("booking: piano, tomorrow afternoon, 1 hour, book", () => {
  const i = parseBooking("Find a free piano room tomorrow afternoon for 1 hour and book it");
  assert.equal(i.kind, "book");
  assert.deepEqual(i.day, { type: "tomorrow" });
  assert.equal(i.window.from, 12 * 60);
  assert.equal(i.window.to, 18 * 60);
  assert.equal(i.durationMin, 60);
  assert.equal(i.book, true);
  assert.equal(i.equipmentLabel, "piano");
  assert.ok(i.equipment.includes("piano"));
});

test("booking: durations, times, days and capacity", () => {
  assert.equal(parseBooking("drum room for 90 minutes").durationMin, 90);
  assert.equal(parseBooking("studio for 2 hours").durationMin, 120);
  assert.equal(parseBooking("piano for half an hour").durationMin, 30);
  assert.equal(parseBooking("piano for an hour and a half").durationMin, 90);
  // Clamped to the 30-minute / 3-hour rules, with a note saying so.
  const long = parseBooking("band room for 5 hours");
  assert.equal(long.durationMin, 180);
  assert.ok(long.notes.some((n) => n.includes("3 hours")));
  const odd = parseBooking("piano room for 45 minutes");
  assert.equal(odd.durationMin, 60);

  const at = parseBooking("book the studio on friday at 2pm for 1 hour");
  assert.equal(at.exactStart, 14 * 60);
  assert.deepEqual(at.day, { type: "weekday", index: 4 });
  assert.equal(parseBooking("book a room at 10:30").exactStart, 630);
  assert.deepEqual(parseBooking("book a room on 2026-12-03").day, { type: "date", date: "2026-12-03" });
  assert.deepEqual(parseBooking("book a room in 3 days").day, { type: "offset", days: 3 });
  assert.equal(parseBooking("rehearsal room for 6 people").capacity, 6);
  assert.equal(parseBooking("find a free drum room").book, false);
  assert.equal(parseBooking("morning piano").window.to, 12 * 60);
});

test("estimate: Hackney 2-bed flat flags bedrooms as ignored", () => {
  const i = parseEstimate("Estimate a 2-bed flat in Hackney");
  assert.equal(i.borough, "Hackney");
  assert.equal(i.propertyType, "F");
  assert.equal(i.tenure, "L");
  assert.equal(i.newBuild, "N");
  assert.equal(i.month, 6);
  assert.equal(i.district, null);
  assert.equal(i.ignored.length, 1);
  assert.match(i.ignored[0], /2-bed/);
});

test("estimate: aliases, districts, types, months", () => {
  assert.equal(parseEstimate("price of a flat in Westminster").borough, "City Of Westminster");
  assert.equal(parseEstimate("semi in richmond").borough, "Richmond Upon Thames");
  assert.equal(parseEstimate("semi in richmond").propertyType, "S");
  assert.equal(parseEstimate("detached freehold in Bromley").propertyType, "D");
  const e8 = parseEstimate("new build flat in E8 in March");
  assert.equal(e8.district, "E8");
  assert.equal(e8.borough, null);
  assert.equal(e8.newBuild, "Y");
  assert.equal(e8.month, 3);
  assert.equal(parseEstimate("terraced house in Tower Hamlets").borough, "Tower Hamlets");
});

test("firewall: allow + explicit check", () => {
  const i = parseFirewall("Allow 147.188.192.41 on port 443 and check 147.188.192.41:443");
  assert.deepEqual(i.commands, ["A 147.188.192.41 443", "C 147.188.192.41 443"]);
});

test("firewall: ranges, 'check it', delete and list", () => {
  assert.deepEqual(parseFirewall("allow 10.0.0.1-10.0.0.9 ports 80-90 then check it").commands, [
    "A 10.0.0.1-10.0.0.9 80-90",
    "C 10.0.0.1 80",
  ]);
  assert.deepEqual(parseFirewall("check 1.2.3.4 port 22").commands, ["C 1.2.3.4 22"]);
  assert.deepEqual(parseFirewall("remove 1.2.3.4 22 and list rules").commands, ["D 1.2.3.4 22", "L"]);
});

test("parseIntent falls back to unknown gracefully", () => {
  assert.equal(parseIntent("").kind, "unknown");
  assert.equal(parseIntent("tell me a joke about cats").kind, "unknown");
  // An IP with nothing to do is not a firewall plan.
  assert.equal(parseIntent("1.2.3.4").kind, "unknown");
  assert.equal(parseIntent("What has Rowan built with reinforcement learning?").kind, "search");
});
