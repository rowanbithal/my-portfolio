import { ROOMS } from "./rooms";
import { generateSeedBookings } from "./seed";
import {
  BookingConflictError,
  type BookingRow,
  type NewBooking,
  type NoteSpaceStore,
  type ResetMode,
} from "./store";

// In-memory fallback used when DATABASE_URL is unset (local dev, builds,
// previews). Data lives per server instance and resets on restart.
// Check-and-insert is synchronous, so it is atomic within one Node process.

const overlaps = (a: { startsAt: Date; endsAt: Date }, b: { startsAt: Date; endsAt: Date }) =>
  a.startsAt < b.endsAt && b.startsAt < a.endsAt;

class MemoryStore implements NoteSpaceStore {
  readonly mode = "memory" as const;
  private bookings = new Map<string, BookingRow>();
  private lastTopUp = 0;

  constructor() {
    this.seed();
  }

  private seed(): number {
    const now = new Date();
    let n = 0;
    for (const b of generateSeedBookings(now)) {
      if (this.bookings.has(b.id)) continue;
      if (this.findConflict(b)) continue;
      this.bookings.set(b.id, { ...b, createdAt: now });
      n++;
    }
    this.lastTopUp = now.getTime();
    return n;
  }

  /** Keeps seed data rolling forward on long-lived dev servers. */
  private maybeTopUp() {
    if (Date.now() - this.lastTopUp > 60 * 60 * 1000) this.seed();
  }

  private findConflict(b: NewBooking): BookingRow | undefined {
    for (const existing of this.bookings.values()) {
      if (existing.roomId === b.roomId && overlaps(existing, b)) return existing;
    }
    return undefined;
  }

  async listRooms() {
    return ROOMS;
  }

  async listBookings(from: Date, to: Date) {
    this.maybeTopUp();
    return [...this.bookings.values()]
      .filter((b) => b.startsAt < to && b.endsAt > from)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async listUserBookings(userId: string, after: Date) {
    return [...this.bookings.values()]
      .filter((b) => b.userId === userId && b.endsAt > after)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async createBooking(b: NewBooking) {
    if (this.findConflict(b)) throw new BookingConflictError();
    const row = { ...b, createdAt: new Date() };
    this.bookings.set(row.id, row);
    return row;
  }

  async cancelBooking(id: string, userId: string, now: Date) {
    const b = this.bookings.get(id);
    if (!b || b.endsAt <= now) return "not_found" as const;
    if (b.userId !== userId) return "forbidden" as const;
    this.bookings.delete(id);
    return "ok" as const;
  }

  async countCreatedSince(userId: string, since: Date) {
    let n = 0;
    for (const b of this.bookings.values()) if (b.userId === userId && b.createdAt >= since) n++;
    return n;
  }

  async countUpcoming(userId: string, now: Date) {
    let n = 0;
    for (const b of this.bookings.values()) if (b.userId === userId && b.endsAt > now) n++;
    return n;
  }

  async reset(mode: ResetMode) {
    const now = Date.now();
    let deleted = 0;
    for (const [id, b] of this.bookings) {
      const stale = b.isSeed ? b.endsAt.getTime() <= now : b.endsAt.getTime() < now - 86_400_000;
      if (mode === "full" || stale) {
        this.bookings.delete(id);
        deleted++;
      }
    }
    return { deleted, seeded: this.seed() };
  }
}

const g = globalThis as unknown as { __notespaceMemoryStore?: MemoryStore };

export function getMemoryStore(): NoteSpaceStore {
  // Stash on globalThis so dev-mode hot reloads keep the data.
  g.__notespaceMemoryStore ??= new MemoryStore();
  return g.__notespaceMemoryStore;
}
