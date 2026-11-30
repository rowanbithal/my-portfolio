import type { Metadata } from "next";
import Link from "next/link";
import { NoteSpaceApp } from "./notespace-app";

export const metadata: Metadata = {
  title: "NoteSpace",
  description:
    "A live rebuild of the Music Room Booking System: book practice rooms, manage your bookings and see usage stats.",
};

const TECH = ["Next.js", "TypeScript", "PostgreSQL", "Route Handlers"];

export default function NoteSpacePage() {
  return (
    <div>
      <Link
        href="/projects"
        className="font-mono text-sm text-(--color-muted) transition-colors hover:text-(--color-accent)"
      >
        ← Projects
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">NoteSpace</h1>
      <p className="mt-3 max-w-prose text-(--color-muted)">
        A working rebuild of the room booking system my team built for the University of
        Birmingham&apos;s Music Department. Pick a room, click a free half-hour slot or drag down the day to choose a longer booking, and
        check the stats tab to see how busy the rooms are. Overlapping bookings are
        rejected by the database itself.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {TECH.map((t) => (
          <span
            key={t}
            className="rounded-full bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent)"
          >
            {t}
          </span>
        ))}
      </div>
      <NoteSpaceApp />
    </div>
  );
}
