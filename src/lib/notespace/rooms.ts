import type { Room } from "./types";

// The practice-room catalogue. Seeded into Postgres (upserted) and used
// directly by the in-memory store.
export const ROOMS: Room[] = [
  {
    id: "recital-hall",
    name: "Recital Hall",
    capacity: 40,
    equipment: ["Steinway Model D", "Stage lighting", "PA system"],
    description: "Concert space for recitals, masterclasses and ensemble run-throughs.",
  },
  {
    id: "piano-1",
    name: "Piano Room 1",
    capacity: 3,
    equipment: ["Yamaha C3 grand", "Mirror", "Music stand"],
    description: "Treated practice room with a grand piano.",
  },
  {
    id: "piano-2",
    name: "Piano Room 2",
    capacity: 2,
    equipment: ["Upright piano", "Metronome"],
    description: "Small upright room for solo practice.",
  },
  {
    id: "drum-room",
    name: "Drum Room",
    capacity: 4,
    equipment: ["Drum kit", "Electronic kit", "Acoustic panels"],
    description: "Isolated room for kit and percussion practice.",
  },
  {
    id: "studio-a",
    name: "Studio A",
    capacity: 5,
    equipment: ["Recording booth", "Audio interface", "Condenser mics", "Monitors"],
    description: "Recording studio with a vocal booth and control desk.",
  },
  {
    id: "band-room",
    name: "Band Room",
    capacity: 8,
    equipment: ["Guitar amps", "Bass amp", "Drum kit", "PA system"],
    description: "Rehearsal room for bands and small ensembles.",
  },
  {
    id: "ensemble-room",
    name: "Ensemble Room",
    capacity: 12,
    equipment: ["Grand piano", "Music stands", "Chairs"],
    description: "Space for chamber groups, choirs and sectionals.",
  },
  {
    id: "practice-pod",
    name: "Practice Pod",
    capacity: 1,
    equipment: ["Digital piano", "Headphones"],
    description: "Single-person pod for quiet practice.",
  },
];
