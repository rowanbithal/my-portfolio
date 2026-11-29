import type { Room } from "./types";

export type BookingRow = {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  purpose: string;
  startsAt: Date;
  endsAt: Date;
  isSeed: boolean;
  createdAt: Date;
};

export type NewBooking = Omit<BookingRow, "createdAt">;

export type ResetMode = "prune" | "full";

/** Thrown when a booking overlaps an existing one in the same room. */
export class BookingConflictError extends Error {
  constructor() {
    super("That slot has just been booked by someone else.");
  }
}

export interface NoteSpaceStore {
  readonly mode: "postgres" | "memory";
  listRooms(): Promise<Room[]>;
  /** Bookings overlapping [from, to). */
  listBookings(from: Date, to: Date): Promise<BookingRow[]>;
  /** A user's bookings that end after `after`, soonest first. */
  listUserBookings(userId: string, after: Date): Promise<BookingRow[]>;
  /** Inserts atomically; throws BookingConflictError on overlap. */
  createBooking(b: NewBooking): Promise<BookingRow>;
  /** Deletes a booking only if it belongs to userId and has not ended. */
  cancelBooking(id: string, userId: string, now: Date): Promise<"ok" | "not_found" | "forbidden">;
  countCreatedSince(userId: string, since: Date): Promise<number>;
  countUpcoming(userId: string, now: Date): Promise<number>;
  /**
   * prune: delete visitor bookings that ended over a day ago and all past seed
   * bookings, then top up seed data. full: delete every booking and reseed.
   */
  reset(mode: ResetMode): Promise<{ deleted: number; seeded: number }>;
}

let storePromise: Promise<NoteSpaceStore> | undefined;

export function getStore(): Promise<NoteSpaceStore> {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.DATABASE_URL) {
        const { createPgStore } = await import("./pg-store");
        return createPgStore(process.env.DATABASE_URL);
      }
      const { getMemoryStore } = await import("./memory-store");
      return getMemoryStore();
    })();
    storePromise.catch(() => {
      storePromise = undefined;
    });
  }
  return storePromise;
}
