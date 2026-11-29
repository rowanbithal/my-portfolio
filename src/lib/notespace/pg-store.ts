import postgres from "postgres";
import { ROOMS } from "./rooms";
import { SCHEMA_SQL } from "./schema";
import { generateSeedBookings } from "./seed";
import {
  BookingConflictError,
  type BookingRow,
  type NewBooking,
  type NoteSpaceStore,
  type ResetMode,
} from "./store";
import type { Room } from "./types";

// Postgres-backed store (works with Neon, Vercel Postgres, Supabase or a
// local container). Overlaps are rejected by the EXCLUDE constraint in
// schema.sql, so two simultaneous requests for one slot cannot both win.

type Sql = ReturnType<typeof postgres>;

type DbBooking = {
  id: string;
  room_id: string;
  user_id: string;
  user_name: string;
  purpose: string;
  starts_at: Date;
  ends_at: Date;
  is_seed: boolean;
  created_at: Date;
};

const toRow = (r: DbBooking): BookingRow => ({
  id: r.id,
  roomId: r.room_id,
  userId: r.user_id,
  userName: r.user_name,
  purpose: r.purpose,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  isSeed: r.is_seed,
  createdAt: r.created_at,
});

const EXCLUSION_VIOLATION = "23P01";
const TOP_UP_INTERVAL_MS = 60 * 60 * 1000;

async function insertSeed(sql: Sql): Promise<number> {
  const rows = generateSeedBookings().map((b) => ({
    id: b.id,
    room_id: b.roomId,
    user_id: b.userId,
    user_name: b.userName,
    purpose: b.purpose,
    starts_at: b.startsAt,
    ends_at: b.endsAt,
    is_seed: true,
  }));
  if (rows.length === 0) return 0;
  // ON CONFLICT DO NOTHING (no target) also covers the exclusion
  // constraint, so seed rows never displace visitor bookings.
  const res = await sql`
    insert into notespace_bookings ${sql(rows)}
    on conflict do nothing
  `;
  return res.count;
}

async function upsertRooms(sql: Sql) {
  for (const [i, r] of ROOMS.entries()) {
    await sql`
      insert into notespace_rooms (id, name, capacity, equipment, description, sort_order)
      values (${r.id}, ${r.name}, ${r.capacity}, ${sql.array(r.equipment)}, ${r.description}, ${i})
      on conflict (id) do update set
        name = excluded.name,
        capacity = excluded.capacity,
        equipment = excluded.equipment,
        description = excluded.description,
        sort_order = excluded.sort_order
    `;
  }
}

class PgStore implements NoteSpaceStore {
  readonly mode = "postgres" as const;
  private lastTopUp = 0;

  constructor(private sql: Sql) {}

  async init() {
    try {
      await this.sql.unsafe(SCHEMA_SQL);
    } catch {
      // Concurrent cold starts can race on CREATE EXTENSION / TABLE; retry once.
      await this.sql.unsafe(SCHEMA_SQL);
    }
    await upsertRooms(this.sql);
    await this.topUp();
  }

  /** Re-seeds when the demo data no longer reaches a week ahead. */
  private async topUp() {
    this.lastTopUp = Date.now();
    const [{ n }] = await this.sql<{ n: number }[]>`
      select count(*)::int as n from notespace_bookings
      where is_seed and starts_at > now() + interval '7 days'
    `;
    if (n === 0) await insertSeed(this.sql);
  }

  private async maybeTopUp() {
    if (Date.now() - this.lastTopUp > TOP_UP_INTERVAL_MS) await this.topUp();
  }

  async listRooms(): Promise<Room[]> {
    const rows = await this.sql<Room[]>`
      select id, name, capacity, equipment, description
      from notespace_rooms order by sort_order, name
    `;
    return rows.map((r) => ({ ...r }));
  }

  async listBookings(from: Date, to: Date) {
    await this.maybeTopUp();
    const rows = await this.sql<DbBooking[]>`
      select * from notespace_bookings
      where starts_at < ${to} and ends_at > ${from}
      order by starts_at
    `;
    return rows.map(toRow);
  }

  async listUserBookings(userId: string, after: Date) {
    const rows = await this.sql<DbBooking[]>`
      select * from notespace_bookings
      where user_id = ${userId} and ends_at > ${after}
      order by starts_at
    `;
    return rows.map(toRow);
  }

  async createBooking(b: NewBooking) {
    try {
      const [row] = await this.sql<DbBooking[]>`
        insert into notespace_bookings
          (id, room_id, user_id, user_name, purpose, starts_at, ends_at, is_seed)
        values
          (${b.id}, ${b.roomId}, ${b.userId}, ${b.userName}, ${b.purpose},
           ${b.startsAt}, ${b.endsAt}, ${b.isSeed})
        returning *
      `;
      return toRow(row);
    } catch (err) {
      if ((err as { code?: string }).code === EXCLUSION_VIOLATION) {
        throw new BookingConflictError();
      }
      throw err;
    }
  }

  async cancelBooking(id: string, userId: string, now: Date) {
    const [row] = await this.sql<{ user_id: string }[]>`
      select user_id from notespace_bookings where id = ${id} and ends_at > ${now}
    `;
    if (!row) return "not_found" as const;
    if (row.user_id !== userId) return "forbidden" as const;
    await this.sql`delete from notespace_bookings where id = ${id} and user_id = ${userId}`;
    return "ok" as const;
  }

  async countCreatedSince(userId: string, since: Date) {
    const [{ n }] = await this.sql<{ n: number }[]>`
      select count(*)::int as n from notespace_bookings
      where user_id = ${userId} and created_at >= ${since}
    `;
    return n;
  }

  async countUpcoming(userId: string, now: Date) {
    const [{ n }] = await this.sql<{ n: number }[]>`
      select count(*)::int as n from notespace_bookings
      where user_id = ${userId} and ends_at > ${now}
    `;
    return n;
  }

  async reset(mode: ResetMode) {
    const del =
      mode === "full"
        ? await this.sql`delete from notespace_bookings`
        : await this.sql`
            delete from notespace_bookings
            where (is_seed and ends_at <= now())
               or (not is_seed and ends_at < now() - interval '1 day')
          `;
    const seeded = await insertSeed(this.sql);
    this.lastTopUp = Date.now();
    return { deleted: del.count, seeded };
  }
}

const g = globalThis as unknown as { __notespaceSql?: Sql };

export async function createPgStore(url: string): Promise<NoteSpaceStore> {
  // prepare: false keeps it compatible with transaction-mode poolers
  // (Neon/Supabase pooled URLs). One small pool per serverless instance.
  g.__notespaceSql ??= postgres(url, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });
  const store = new PgStore(g.__notespaceSql);
  await store.init();
  return store;
}
