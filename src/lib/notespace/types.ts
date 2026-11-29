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
  /** Europe/London wall-clock hours, e.g. 14 -> 16. */
  startHour: number;
  endHour: number;
  mine: boolean;
};

export type DemoUser = { id: string; name: string };

export type MeResponse = {
  user: { name: string };
  mode: "postgres" | "memory";
  /** Today in Europe/London, YYYY-MM-DD. */
  today: string;
  /** Current Europe/London hour (0-23). */
  nowHour: number;
  openHour: number;
  closeHour: number;
  maxHours: number;
  horizonDays: number;
};

export type RoomStats = {
  roomId: string;
  name: string;
  bookings: number;
  hours: number;
  /** 0-100 */
  utilisation: number;
};

export type StatsResponse = {
  from: string;
  to: string;
  totalBookings: number;
  totalHours: number;
  utilisation: number;
  uniqueBookers: number;
  myBookings: number;
  rooms: RoomStats[];
  /** Booked room-hours per hour of day, openHour..closeHour-1. */
  hours: { hour: number; count: number }[];
  /** Booked room-hours per weekday, Mon..Sun. */
  weekdays: { day: string; count: number }[];
};

export type ApiError = { error: string };
