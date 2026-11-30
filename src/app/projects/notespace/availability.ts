// Client-side slot maths shared by the week grid and the booking dialog.
// A "slot" is an index into the day's 30-minute cells: 0 = 09:00-09:30,
// 17 = 17:30-18:00. The server re-checks everything (see service.ts).

import { addDays } from "@/lib/notespace/time";
import type { BookingDTO, MeResponse } from "@/lib/notespace/types";

export type SlotState = { kind: "free" } | { kind: "off" } | { kind: "booked"; booking: BookingDTO };

export const slotCount = (me: MeResponse) => (me.closeMin - me.openMin) / me.slotMin;
export const slotStart = (me: MeResponse, slot: number) => me.openMin + slot * me.slotMin;
export const maxSlots = (me: MeResponse) => me.maxBookingMin / me.slotMin;

/** Past, before today or beyond the booking horizon. */
export function isOff(me: MeResponse, date: string, slot: number): boolean {
  const lastDay = addDays(me.today, me.horizonDays - 1);
  return (
    date < me.today ||
    date > lastDay ||
    (date === me.today && slotStart(me, slot) <= me.nowMin)
  );
}

/** State of every 30-minute slot on one day, for one room's bookings. */
export function dayStates(me: MeResponse, bookings: BookingDTO[], date: string): SlotState[] {
  const n = slotCount(me);
  const out: SlotState[] = [];
  for (let i = 0; i < n; i++) {
    const s = slotStart(me, i);
    const e = s + me.slotMin;
    const booking = bookings.find((b) => b.date === date && b.startMin < e && b.endMin > s);
    if (booking) out.push({ kind: "booked", booking });
    else if (isOff(me, date, i)) out.push({ kind: "off" });
    else out.push({ kind: "free" });
  }
  return out;
}

/**
 * Inclusive slot range from `anchor` towards `focus` (either direction),
 * stopping before the first non-free slot and at the maximum booking length.
 */
export function clampRange(
  states: SlotState[],
  anchor: number,
  focus: number,
  limit: number,
): [number, number] {
  const dir = focus >= anchor ? 1 : -1;
  let end = anchor;
  while (
    end !== focus &&
    Math.abs(end + dir - anchor) + 1 <= limit &&
    states[end + dir]?.kind === "free"
  ) {
    end += dir;
  }
  return dir === 1 ? [anchor, end] : [end, anchor];
}

/** Number of consecutive free slots starting at `slot`, capped at `limit`. */
export function freeRun(states: SlotState[], slot: number, limit: number): number {
  let n = 0;
  while (n < limit && states[slot + n]?.kind === "free") n++;
  return n;
}
