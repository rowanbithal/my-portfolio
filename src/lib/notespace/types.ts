// Shared NoteSpace types. Pure types only, safe to import from client components.

export type Room = {
  id: string;
  name: string;
  capacity: number;
  equipment: string[];
  description: string;
};

/** A booking as sent to the browser. Never includes the owner's user id. */
export type BookingDTO = {
  id: string;
  roomId: string;
  userName: string;
  purpose: string;
  /** ISO timestamps (UTC). */
  start: string;
  end: string;
  /** Europe/London calendar date, YYYY-MM-DD. */
  date: string;
  /** Europe/London wall-clock minutes since midnight, e.g. 600 (10:00) -> 690 (11:30). */
  startMin: number;
  endMin: number;
  mine: boolean;
};

export type DemoUser = { id: string; name: string };

export type MeResponse = {
  user: { name: string };
  mode: "postgres" | "memory";
  /** Today in Europe/London, YYYY-MM-DD. */
  today: string;
  /** Current Europe/London time, minutes since midnight. */
  nowMin: number;
  /** Opening hours, minutes since midnight (540 = 09:00, 1080 = 18:00). */
  openMin: number;
  closeMin: number;
  /** Grid granularity and booking boundary, in minutes (30). */
  slotMin: number;
  minBookingMin: number;
  maxBookingMin: number;
  horizonDays: number;
};

export type RoomStats = {
  roomId: string;
  name: string;
  bookings: number;
  /** Booked hours (may be fractional, e.g. 1.5). */
  hours: number;
  /** 0-100 */
  utilisation: number;
};

export type StatsResponse = {
  from: string;
  to: string;
  totalBookings: number;
  /** Booked room-hours (may be fractional). */
  totalHours: number;
  utilisation: number;
  uniqueBookers: number;
  myBookings: number;
  rooms: RoomStats[];
  /**
   * Busiest times: one entry per 30-minute slot from opening to closing
   * (09:00, 09:30 ... 17:30). `count` is how many room-slots are booked there
   * across the window; `utilisation` is that as a % of rooms x days.
   */
  slots: { startMin: number; count: number; utilisation: number }[];
  /** Booked room-hours per weekday, Mon..Sun (may be fractional). */
  weekdays: { day: string; count: number }[];
};

export type ApiError = { error: string };
