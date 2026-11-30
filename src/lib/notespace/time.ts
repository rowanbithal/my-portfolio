// Time helpers. All booking rules are expressed in Europe/London wall-clock
// time (the department's opening hours), stored as timestamptz in UTC.
// The date-string helpers (addDays, mondayOf, ...) are timezone-free and safe
// to use in the browser.

export const TZ = "Europe/London";
// Times of day are minutes since local midnight (e.g. 570 = 09:30).
export const OPEN_HOUR = 9; // 09:00
export const CLOSE_HOUR = 18; // 18:00, last slot starts 17:30
export const OPEN_MIN = OPEN_HOUR * 60;
export const CLOSE_MIN = CLOSE_HOUR * 60;
export const SLOT_MIN = 30; // grid granularity; bookings start/end on :00 or :30
export const MIN_BOOKING_MIN = 30; // shortest single booking
export const MAX_BOOKING_MIN = 180; // longest single booking (3 hours)
export const HORIZON_DAYS = 14; // bookable days, including today

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

function toUtcMidnight(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(date: string, n: number): string {
  const d = toUtcMidnight(date);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(date: string): number {
  return (toUtcMidnight(date).getUTCDay() + 6) % 7;
}

export function mondayOf(date: string): string {
  return addDays(date, -weekdayIndex(date));
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUtcMidnight(a).getTime() - toUtcMidnight(b).getTime()) / 86_400_000);
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function formatDayLabel(date: string): string {
  const d = toUtcMidnight(date);
  return `${WEEKDAYS[weekdayIndex(date)]} ${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;
}

export function hourLabel(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

/** Minutes since midnight -> "HH:MM". */
export function timeLabel(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

/** "HH:MM" -> minutes since midnight, or null if malformed. */
export function parseTime(s: unknown): number | null {
  if (typeof s !== "string") return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** 90 -> "1h 30m", 120 -> "2h", 30 -> "30m". */
export function durationLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h}h` : "", m ? `${m}m` : ""].filter(Boolean).join(" ") || "0m";
}

/** "10:00–11:30" */
export function rangeLabel(startMin: number, endMin: number): string {
  return `${timeLabel(startMin)}–${timeLabel(endMin)}`;
}

// ── Timezone-aware (server) helpers ────────────────────────────────

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function londonParts(d: Date): { date: string; hour: number; minute: number } {
  const p: Record<string, string> = {};
  for (const part of partsFmt.formatToParts(d)) p[part.type] = part.value;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    hour: Number(p.hour),
    minute: Number(p.minute),
  };
}

export function londonToday(now = new Date()): string {
  return londonParts(now).date;
}

/** Converts a Europe/London wall-clock date + minutes since midnight into a UTC instant. */
export function londonToUtc(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  const offsetAt = (t: number) => {
    const p = londonParts(new Date(t));
    const [py, pm, pd] = p.date.split("-").map(Number);
    return Date.UTC(py, pm - 1, pd, p.hour, p.minute) - t;
  };
  // Two passes handle the rare case where the offset differs between the
  // guess and the true instant (DST changeover days).
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t);
  return new Date(t);
}
