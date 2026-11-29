-- NoteSpace schema. Idempotent: safe to run repeatedly.
-- The app also runs this automatically on first connection (see schema.ts,
-- which must be kept in sync with this file).

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS notespace_rooms (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  capacity    integer NOT NULL CHECK (capacity > 0),
  equipment   text[] NOT NULL DEFAULT '{}',
  description text NOT NULL DEFAULT '',
  sort_order  integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS notespace_bookings (
  id         text PRIMARY KEY,
  room_id    text NOT NULL REFERENCES notespace_rooms(id) ON DELETE CASCADE,
  user_id    text NOT NULL,
  user_name  text NOT NULL,
  purpose    text NOT NULL DEFAULT '',
  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz NOT NULL,
  is_seed    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notespace_bookings_order CHECK (ends_at > starts_at),
  CONSTRAINT notespace_bookings_max_length CHECK (ends_at - starts_at <= interval '3 hours'),
  -- The core rule: no two bookings in the same room may overlap.
  -- Half-open ranges '[)' let 14:00-15:00 and 15:00-16:00 coexist.
  CONSTRAINT notespace_bookings_no_overlap EXCLUDE USING gist (
    room_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
);

CREATE INDEX IF NOT EXISTS notespace_bookings_user_idx
  ON notespace_bookings (user_id, created_at);
CREATE INDEX IF NOT EXISTS notespace_bookings_time_idx
  ON notespace_bookings (starts_at);
