import type { BookingRow } from "./store";
import {
  addDays,
  CLOSE_HOUR,
  HORIZON_DAYS,
  isDateString,
  londonParts,
  londonToday,
  londonToUtc,
  MAX_HOURS,
  OPEN_HOUR,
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
  // A booking ending at midnight would read as hour 0; clamp to 24.
  const endHour = e.date !== s.date ? 24 : e.hour;
  return {
    id: b.id,
    roomId: b.roomId,
    userName: b.userName,
    purpose: b.purpose,
    start: b.startsAt.toISOString(),
    end: b.endsAt.toISOString(),
    date: s.date,
    startHour: s.hour,
    endHour,
    mine: b.userId === userId,
  };
}

export type BookingInput = {
  roomId: string;
  date: string;
  startHour: number;
  hours: number;
  purpose: string;
};

export type Validated =
  | { ok: true; value: BookingInput & { startsAt: Date; endsAt: Date } }
  | { ok: false; error: string };

/** Server-side rules: real room, opening hours, max length, not in the past, within horizon. */
export function validateBooking(body: unknown, rooms: Room[], now = new Date()): Validated {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request body." };
  const b = body as Record<string, unknown>;

  if (typeof b.roomId !== "string" || !rooms.some((r) => r.id === b.roomId)) {
    return { ok: false, error: "Unknown room." };
  }
  if (!isDateString(b.date)) return { ok: false, error: "Date must be YYYY-MM-DD." };
  if (!Number.isInteger(b.startHour) || !Number.isInteger(b.hours)) {
    return { ok: false, error: "Start hour and length must be whole hours." };
  }
  const startHour = b.startHour as number;
  const hours = b.hours as number;
  if (hours < 1 || hours > MAX_HOURS) {
    return { ok: false, error: `Bookings must be 1 to ${MAX_HOURS} hours long.` };
  }
  if (startHour < OPEN_HOUR || startHour + hours > CLOSE_HOUR) {
    return {
      ok: false,
      error: `Rooms are open ${OPEN_HOUR}:00 to ${CLOSE_HOUR}:00.`,
    };
  }

  const today = londonToday(now);
  const lastDay = addDays(today, HORIZON_DAYS - 1);
  if (b.date > lastDay) {
    return { ok: false, error: `You can book up to ${HORIZON_DAYS} days ahead.` };
  }
  const startsAt = londonToUtc(b.date, startHour);
  const endsAt = londonToUtc(b.date, startHour + hours);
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
    value: { roomId: b.roomId, date: b.date, startHour, hours, purpose, startsAt, endsAt },
  };
}

/** Stats over the bookable window: today plus the next HORIZON_DAYS - 1 days. */
export function computeStats(
  rooms: Room[],
  bookings: BookingRow[],
  userId: string,
  now = new Date(),
): StatsResponse {
  const from = londonToday(now);
  const to = addDays(from, HORIZON_DAYS - 1);
  const openHoursPerRoom = (CLOSE_HOUR - OPEN_HOUR) * HORIZON_DAYS;

  const perRoom = new Map(rooms.map((r) => [r.id, { bookings: 0, hours: 0 }]));
  const hours = new Map<number, number>();
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) hours.set(h, 0);
  const weekdays = WEEKDAYS.map(() => 0);
  const bookers = new Set<string>();
  let totalHours = 0;
  let mine = 0;

  for (const b of bookings) {
    const dto = toDTO(b, userId);
    if (dto.date < from || dto.date > to) continue;
    const len = dto.endHour - dto.startHour;
    const room = perRoom.get(b.roomId);
    if (room) {
      room.bookings++;
      room.hours += len;
    }
    for (let h = dto.startHour; h < dto.endHour; h++) {
      if (hours.has(h)) hours.set(h, hours.get(h)! + 1);
    }
    weekdays[weekdayIndex(dto.date)] += len;
    bookers.add(b.userId);
    totalHours += len;
    if (dto.mine) mine++;
  }

  const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 1000) / 10);

  return {
    from,
    to,
    totalBookings: [...perRoom.values()].reduce((s, r) => s + r.bookings, 0),
    totalHours,
    utilisation: pct(totalHours, openHoursPerRoom * rooms.length),
    uniqueBookers: bookers.size,
    myBookings: mine,
    rooms: rooms.map((r) => {
      const s = perRoom.get(r.id)!;
      return {
        roomId: r.id,
        name: r.name,
        bookings: s.bookings,
        hours: s.hours,
        utilisation: pct(s.hours, openHoursPerRoom),
      };
    }),
    hours: [...hours.entries()].map(([hour, count]) => ({ hour, count })),
    weekdays: WEEKDAYS.map((day, i) => ({ day, count: weekdays[i] })),
  };
}

/** Window helpers for the API: London dates -> UTC instants. */
export function rangeFor(fromDate: string, toDateInclusive: string) {
  return { from: londonToUtc(fromDate, 0), to: londonToUtc(addDays(toDateInclusive, 1), 0) };
}
