import type { BookingRow } from "./store";
import {
  addDays,
  CLOSE_MIN,
  durationLabel,
  HORIZON_DAYS,
  isDateString,
  londonParts,
  londonToday,
  londonToUtc,
  MAX_BOOKING_MIN,
  MIN_BOOKING_MIN,
  OPEN_MIN,
  parseTime,
  SLOT_MIN,
  timeLabel,
  weekdayIndex,
  WEEKDAYS,
} from "./time";
import type { BookingDTO, Room, StatsResponse } from "./types";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function error(message: string, status: number) {
  return json({ error: message }, status);
}

export function toDTO(b: BookingRow, userId: string): BookingDTO {
  const s = londonParts(b.startsAt);
  const e = londonParts(b.endsAt);
  // A booking ending at midnight would read as 00:00; clamp to 24:00.
  const endMin = e.date !== s.date ? 24 * 60 : e.hour * 60 + e.minute;
  return {
    id: b.id,
    roomId: b.roomId,
    userName: b.userName,
    purpose: b.purpose,
    start: b.startsAt.toISOString(),
    end: b.endsAt.toISOString(),
    date: s.date,
    startMin: s.hour * 60 + s.minute,
    endMin,
    mine: b.userId === userId,
  };
}

export type BookingInput = {
  roomId: string;
  date: string;
  /** Minutes since midnight, Europe/London. */
  startMin: number;
  endMin: number;
  purpose: string;
};

export type Validated =
  | { ok: true; value: BookingInput & { startsAt: Date; endsAt: Date } }
  | { ok: false; error: string };

/**
 * Server-side rules for POST { roomId, date, start: "HH:MM", end: "HH:MM", purpose? }:
 * real room; 09:00-18:00 UK time; starts and ends on :00 or :30; 30 min to 3 h;
 * not in the past; within the booking horizon.
 */
export function validateBooking(body: unknown, rooms: Room[], now = new Date()): Validated {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request body." };
  const b = body as Record<string, unknown>;

  if (typeof b.roomId !== "string" || !rooms.some((r) => r.id === b.roomId)) {
    return { ok: false, error: "Unknown room." };
  }
  if (!isDateString(b.date)) return { ok: false, error: "Date must be YYYY-MM-DD." };

  const startMin = parseTime(b.start);
  const endMin = parseTime(b.end);
  if (startMin === null || endMin === null) {
    return { ok: false, error: "Start and end must be HH:MM times, e.g. 10:00 and 11:30." };
  }
  if (startMin % SLOT_MIN !== 0 || endMin % SLOT_MIN !== 0) {
    return {
      ok: false,
      error: "Bookings must start and end on the hour or half hour (e.g. 10:00 or 10:30).",
    };
  }
  if (endMin <= startMin) return { ok: false, error: "End time must be after the start time." };
  if (startMin < OPEN_MIN || endMin > CLOSE_MIN) {
    return {
      ok: false,
      error: `Rooms are open ${timeLabel(OPEN_MIN)} to ${timeLabel(CLOSE_MIN)} (UK time): start at ${timeLabel(OPEN_MIN)} or later and finish by ${timeLabel(CLOSE_MIN)}.`,
    };
  }
  const length = endMin - startMin;
  if (length < MIN_BOOKING_MIN || length > MAX_BOOKING_MIN) {
    return {
      ok: false,
      error: `Bookings must be ${MIN_BOOKING_MIN} minutes to ${MAX_BOOKING_MIN / 60} hours long (that one is ${durationLabel(length)}).`,
    };
  }

  const today = londonToday(now);
  const lastDay = addDays(today, HORIZON_DAYS - 1);
  if (b.date > lastDay) {
    return { ok: false, error: `You can book up to ${HORIZON_DAYS} days ahead.` };
  }
  const startsAt = londonToUtc(b.date, startMin);
  const endsAt = londonToUtc(b.date, endMin);
  if (startsAt <= now) return { ok: false, error: "That slot is in the past." };

  let purpose = "";
  if (b.purpose !== undefined && b.purpose !== null) {
    if (typeof b.purpose !== "string") return { ok: false, error: "Purpose must be text." };
    // eslint-disable-next-line no-control-regex
    purpose = b.purpose.replace(/[\u0000-\u001f\u007f]/g, " ").trim().replace(/\s+/g, " ");
    if (purpose.length > 60) return { ok: false, error: "Purpose must be 60 characters or fewer." };
  }

  return {
    ok: true,
    value: { roomId: b.roomId, date: b.date, startMin, endMin, purpose, startsAt, endsAt },
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Stats over the bookable window (today plus the next HORIZON_DAYS - 1 days),
 * measured against opening hours (09:00-18:00) in 30-minute slots.
 */
export function computeStats(
  rooms: Room[],
  bookings: BookingRow[],
  userId: string,
  now = new Date(),
): StatsResponse {
  const from = londonToday(now);
  const to = addDays(from, HORIZON_DAYS - 1);
  const openMinPerRoom = (CLOSE_MIN - OPEN_MIN) * HORIZON_DAYS;

  const perRoom = new Map(rooms.map((r) => [r.id, { bookings: 0, minutes: 0 }]));
  const slots = new Map<number, number>();
  for (let m = OPEN_MIN; m < CLOSE_MIN; m += SLOT_MIN) slots.set(m, 0);
  const weekdays = WEEKDAYS.map(() => 0);
  const bookers = new Set<string>();
  let totalMin = 0;
  let mine = 0;

  for (const b of bookings) {
    const dto = toDTO(b, userId);
    if (dto.date < from || dto.date > to) continue;
    // Only time inside opening hours counts towards utilisation.
    const start = Math.max(dto.startMin, OPEN_MIN);
    const end = Math.min(dto.endMin, CLOSE_MIN);
    const len = Math.max(0, end - start);
    const room = perRoom.get(b.roomId);
    if (room) {
      room.bookings++;
      room.minutes += len;
    }
    for (let m = start - (start % SLOT_MIN); m < end; m += SLOT_MIN) {
      if (slots.has(m)) slots.set(m, slots.get(m)! + 1);
    }
    weekdays[weekdayIndex(dto.date)] += len;
    bookers.add(b.userId);
    totalMin += len;
    if (dto.mine) mine++;
  }

  const pct = (n: number, d: number) => (d === 0 ? 0 : round1((n / d) * 100));
  const roomSlotsPerTime = rooms.length * HORIZON_DAYS;

  return {
    from,
    to,
    totalBookings: [...perRoom.values()].reduce((s, r) => s + r.bookings, 0),
    totalHours: round1(totalMin / 60),
    utilisation: pct(totalMin, openMinPerRoom * rooms.length),
    uniqueBookers: bookers.size,
    myBookings: mine,
    rooms: rooms.map((r) => {
      const s = perRoom.get(r.id)!;
      return {
        roomId: r.id,
        name: r.name,
        bookings: s.bookings,
        hours: round1(s.minutes / 60),
        utilisation: pct(s.minutes, openMinPerRoom),
      };
    }),
    slots: [...slots.entries()].map(([startMin, count]) => ({
      startMin,
      count,
      utilisation: pct(count, roomSlotsPerTime),
    })),
    weekdays: WEEKDAYS.map((day, i) => ({ day, count: round1(weekdays[i] / 60) })),
  };
}

/** Window helpers for the API: London dates -> UTC instants. */
export function rangeFor(fromDate: string, toDateInclusive: string) {
  return { from: londonToUtc(fromDate, 0), to: londonToUtc(addDays(toDateInclusive, 1), 0) };
}
