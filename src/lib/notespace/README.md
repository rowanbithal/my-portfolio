# NoteSpace (Music Room Booking demo)

Live rebuild of the Music Room Booking System at `/projects/notespace`.

- UI: `src/app/projects/notespace/`
- API: `src/app/api/notespace/` (`me`, `rooms`, `bookings`, `bookings/[id]`, `stats`, `reset`)
- Data layer: this folder

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | No (recommended in production) | Postgres connection string, e.g. a Neon URL with `?sslmode=require`. If unset, the app uses an in-memory store and the page shows a "Demo mode" badge. |
| `NOTESPACE_RESET_TOKEN` | No | Enables `POST /api/notespace/reset`. If unset, the endpoint returns 404. Use a long random string. |

Without `DATABASE_URL`, data lives in each server instance's memory: it resets
on restart, and on Vercel separate instances won't share bookings. That is fine
for local dev and builds, but set `DATABASE_URL` for the live demo.

## Database

Uses the `postgres` driver with `prepare: false`, so pooled (PgBouncer /
Neon pooler) URLs work. Needs the `btree_gist` extension (available on Neon,
Supabase and stock Postgres).

There is no separate migration step. On the first request each server instance
runs `schema.sql` (idempotent `IF NOT EXISTS`), upserts the rooms, and seeds
demo bookings if none reach a week ahead. To apply the schema by hand:

```sh
psql "$DATABASE_URL" -f src/lib/notespace/schema.sql
```

`schema.ts` embeds a verbatim copy of `schema.sql` so it ships in the
serverless bundle. If you edit one, update the other.

Overlaps are rejected by the database itself, via an exclusion constraint on
`(room_id, tstzrange(starts_at, ends_at))`. If two requests race for the same
slot, one gets a 201 and the other a 409. Check constraints also enforce
`ends_at > starts_at` and a length of at most 3 hours.

## Booking rules (server-side, `service.ts`)

- Opening hours are 08:00 to 22:00 Europe/London, in whole-hour slots
- Bookings are 1 to 3 hours long
- No bookings in the past, and none more than 14 days ahead
- The room must exist, and the purpose can be at most 60 characters
- Per demo user: at most 6 upcoming bookings and 10 created per hour. Per IP:
  30 per hour (best effort, in-memory)

## Demo identity

Each visitor gets a random id in the httpOnly `notespace_uid` cookie. Their
display name (e.g. "Cellist 42") is derived from that id. APIs never return
user ids, only a `mine` flag, and users can cancel only their own bookings.

## Seed and reset

`seed.ts` generates bookings deterministically from today forward 14 days.
Each (date, room) pair always produces the same ids, and inserts use
`ON CONFLICT DO NOTHING`, so re-seeding is idempotent and never displaces
visitor bookings.

```sh
# prune: drop finished seed bookings and visitor bookings that ended over a day ago, then top up seed data
curl -X POST -H "Authorization: Bearer $NOTESPACE_RESET_TOKEN" https://<site>/api/notespace/reset
# full: wipe all bookings and reseed
curl -X POST -H "Authorization: Bearer $NOTESPACE_RESET_TOKEN" "https://<site>/api/notespace/reset?mode=full"
```

You can point a daily cron (e.g. a Vercel Cron or GitHub Action) at the prune
call. The app also tops up seed data on its own about once an hour per
instance.
