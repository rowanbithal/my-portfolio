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
slot, one gets a 201 and the other a 409. Check constraints also enforce the
booking rules below at the database level: `ends_at > starts_at`, a length of
30 minutes to 3 hours, start and end within 09:00–18:00 Europe/London on the
same day, and both on `:00` or `:30` with no seconds.

Upgrading a database created before the 09:00–18:00 / 30-minute rules: the
`DO $$ … $$` block at the end of `schema.sql` runs once (when the
`notespace_bookings_hours` constraint is missing). It deletes the old seed
rows (the app regenerates them) and adds the new constraints as `NOT VALID`,
so old visitor bookings are kept but every new row is checked.

## Booking rules (server-side, `service.ts`)

- Opening hours are 09:00 to 18:00 Europe/London, in 30-minute slots
  (18 per day; the last is 17:30–18:00)
- Bookings start and end on `:00` or `:30`, and are 30 minutes to 3 hours long
- `POST /api/notespace/bookings` takes
  `{ roomId, date: "YYYY-MM-DD", start: "HH:MM", end: "HH:MM", purpose? }`
  (UK wall-clock times). Booking DTOs carry `startMin` / `endMin` (minutes
  since midnight, UK time)
- No bookings in the past, and none more than 14 days ahead
- The room must exist, and the purpose can be at most 60 characters
- Per demo user: at most 6 upcoming bookings and 10 created per hour. Per IP:
  30 per hour (best effort, in-memory)

## Booking UI (week grid)

The grid shows 09:00–18:00 in 30-minute cells. To book:

- **Mouse / pen**: press on a free cell and drag up or down the same day; a
  highlighted preview shows the range and length (e.g. `10:00–11:30 · 1h 30m`).
  The selection stops at the first booked or past cell and at 3 hours.
  Releasing opens the booking dialog pre-filled with that range; releasing
  outside the grid, or pressing Esc, cancels. A plain click books 30 minutes.
- **Touch**: the grid keeps normal scrolling (`touch-action: manipulation`),
  so swiping anywhere scrolls the page or the grid sideways. A quick tap
  books 30 minutes. To drag-select, press and hold a free cell for about
  350 ms (a short vibration on Android); from then on a non-passive
  `touchmove` listener stops the page scrolling and the drag extends the
  selection. Moving before the long press completes is treated as a scroll.
- **Keyboard**: the grid has one tab stop; arrow keys move between free
  cells, Shift+↑/↓ extends or shrinks the selection, Enter or Space opens the
  dialog, Esc clears the selection.

The dialog lets you change the start time and pick a length from 30 minutes
to 3 hours in 30-minute steps (lengths that would hit another booking or
closing time are disabled). `availability.ts` holds the slot maths shared by
the grid and the dialog.

## Stats

Utilisation is booked time within opening hours divided by
`9 hours × 14 days` per room. "Busiest times" has one bar per 30-minute slot
(09:00 … 17:30): the share of room-days booked in that half hour.

## Demo identity

Each visitor gets a random id in the httpOnly `notespace_uid` cookie. Their
display name (e.g. "Cellist 42") is derived from that id. APIs never return
user ids, only a `mine` flag, and users can cancel only their own bookings.

## Seed and reset

`seed.ts` generates bookings deterministically from today forward 14 days,
all inside 09:00–18:00 on 30-minute boundaries, with a mix of lengths from
30 minutes to 3 hours (mostly 1 hour) and roughly 35% utilisation.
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
