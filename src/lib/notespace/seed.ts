import { ROOMS } from "./rooms";
import {
  addDays,
  CLOSE_MIN,
  HORIZON_DAYS,
  londonToday,
  londonToUtc,
  MAX_BOOKING_MIN,
  OPEN_MIN,
  SLOT_MIN,
  weekdayIndex,
} from "./time";
import type { NewBooking } from "./store";

// Deterministic demo data: the same (date, room) always produces the same
// bookings with the same ids, so re-running the seed is idempotent
// (Postgres uses ON CONFLICT DO NOTHING, which also skips anything that
// would overlap a real visitor's booking).

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED_PEOPLE = [
  "Pianist 7", "Cellist 12", "Drummer 3", "Violinist 21", "Vocalist 9",
  "Bassist 15", "Trumpeter 4", "Guitarist 30", "Flautist 18", "Saxophonist 6",
];

const PURPOSES: Record<string, string[]> = {
  "recital-hall": ["Recital run-through", "Masterclass", "Orchestra sectional", "Exam rehearsal"],
  "piano-1": ["Chopin études", "Accompanist rehearsal", "Grade 8 prep", "Bach partita"],
  "piano-2": ["Scales and arpeggios", "Sight-reading", "Jazz voicings"],
  "drum-room": ["Kit practice", "Groove workshop", "Percussion ensemble"],
  "studio-a": ["Vocal tracking", "Podcast recording", "Mixing session", "EP recording"],
  "band-room": ["Band rehearsal", "Function band set", "Jam session"],
  "ensemble-room": ["String quartet", "Choir sectional", "Wind quintet"],
  "practice-pod": ["Quiet practice", "Composition", "Theory homework"],
};

/**
 * Chance that a booking starts in a given free 30-minute slot: quiet first
 * thing, busy late morning and after lunch, tailing off before closing.
 */
function demand(min: number, weekend: boolean): number {
  const h = min / 60;
  const base = h < 10 ? 0.1 : h < 12 ? 0.2 : h < 13 ? 0.14 : h < 16 ? 0.24 : h < 17 ? 0.2 : 0.12;
  return weekend ? base * 0.6 : base;
}

/** Booking lengths in minutes with rough weights: mostly 1h, some 30m to 3h. */
const LENGTHS: [number, number][] = [
  [30, 0.18],
  [60, 0.32],
  [90, 0.2],
  [120, 0.16],
  [150, 0.06],
  [180, 0.08],
];

function pickLength(r: number): number {
  for (const [len, w] of LENGTHS) {
    if (r < w) return len;
    r -= w;
  }
  return 60;
}

const hhmm = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}${String(min % 60).padStart(2, "0")}`;

/**
 * Every generated booking lies within opening hours (09:00-18:00 UK), starts
 * and ends on :00 or :30, and is 30 minutes to 3 hours long, matching the
 * rules in service.ts and the CHECK constraints in schema.sql.
 */
export function generateSeedBookings(now = new Date()): NewBooking[] {
  const today = londonToday(now);
  const out: NewBooking[] = [];
  for (let day = 0; day < HORIZON_DAYS; day++) {
    const date = addDays(today, day);
    const weekend = weekdayIndex(date) >= 5;
    for (const room of ROOMS) {
      const rand = mulberry32(hash(`${date}:${room.id}`));
      const purposes = PURPOSES[room.id] ?? ["Practice"];
      let min = OPEN_MIN;
      while (min < CLOSE_MIN) {
        if (rand() < demand(min, weekend)) {
          const length = Math.min(pickLength(rand()), CLOSE_MIN - min, MAX_BOOKING_MIN);
          const start = londonToUtc(date, min);
          const person = SEED_PEOPLE[Math.floor(rand() * SEED_PEOPLE.length)];
          const purpose = purposes[Math.floor(rand() * purposes.length)];
          if (start > now) {
            out.push({
              id: `seed-${date}-${room.id}-${hhmm(min)}`,
              roomId: room.id,
              userId: `seed:${person}`,
              userName: person,
              purpose,
              startsAt: start,
              endsAt: londonToUtc(date, min + length),
              isSeed: true,
            });
          }
          min += length;
        } else {
          min += SLOT_MIN;
        }
      }
    }
  }
  return out;
}
