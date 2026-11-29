import { ROOMS } from "./rooms";
import {
  addDays,
  CLOSE_HOUR,
  HORIZON_DAYS,
  londonToday,
  londonToUtc,
  OPEN_HOUR,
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

/** Relative demand by hour: quiet mornings, busy lunch and evenings. */
function demand(hour: number, weekend: boolean): number {
  const base =
    hour < 10 ? 0.12 : hour < 12 ? 0.22 : hour < 14 ? 0.32 : hour < 17 ? 0.26 : hour < 20 ? 0.45 : 0.25;
  return weekend ? base * 0.6 : base;
}

export function generateSeedBookings(now = new Date()): NewBooking[] {
  const today = londonToday(now);
  const out: NewBooking[] = [];
  for (let day = 0; day < HORIZON_DAYS; day++) {
    const date = addDays(today, day);
    const weekend = weekdayIndex(date) >= 5;
    for (const room of ROOMS) {
      const rand = mulberry32(hash(`${date}:${room.id}`));
      const purposes = PURPOSES[room.id] ?? ["Practice"];
      let hour = OPEN_HOUR;
      while (hour < CLOSE_HOUR) {
        if (rand() < demand(hour, weekend)) {
          const length = Math.min(rand() < 0.55 ? 1 : 2, CLOSE_HOUR - hour);
          const start = londonToUtc(date, hour);
          const person = SEED_PEOPLE[Math.floor(rand() * SEED_PEOPLE.length)];
          const purpose = purposes[Math.floor(rand() * purposes.length)];
          if (start > now) {
            out.push({
              id: `seed-${date}-${room.id}-${hour}`,
              roomId: room.id,
              userId: `seed:${person}`,
              userName: person,
              purpose,
              startsAt: start,
              endsAt: londonToUtc(date, hour + length),
              isSeed: true,
            });
          }
          hour += length;
        } else {
          hour += 1;
        }
      }
    }
  }
  return out;
}
