"use client";

/*
  "A feed" vs "a corner of the web I control": one two-way switch, and the
  same four questions answered for whichever side is selected. The rows
  never move, so it's easy to compare by flicking back and forth.
*/
import { useId, useState } from "react";

type Side = "feed" | "corner";

const SIDES: { id: Side; label: string }[] = [
  { id: "feed", label: "A feed" },
  { id: "corner", label: "My corner of the web" },
];

const ROWS: { q: string; feed: string; corner: string }[] = [
  {
    q: "Who owns it?",
    feed: "The platform. I just have an account on it.",
    corner: "Me. The code, the words and the address.",
  },
  {
    q: "Whose rules?",
    feed: "Theirs, and they change every six months or so.",
    corner: "Mine, and they change when I decide to change them.",
  },
  {
    q: "What shape is a post?",
    feed: "Whatever the template allows.",
    corner: "Whatever the idea needs, including a widget like this one.",
  },
  {
    q: "Where does it go?",
    feed: "Down the timeline, then out of sight.",
    corner: "It stays put, at a link that keeps working.",
  },
];

export function FeedVsCorner() {
  const id = useId();
  const [side, setSide] = useState<Side>("feed");

  return (
    <div>
      <div
        role="group"
        aria-label="Compare a feed with a site of my own"
        className="inline-flex flex-wrap gap-1 rounded-md border border-line p-1"
      >
        {SIDES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={side === s.id}
            aria-controls={id}
            onClick={() => setSide(s.id)}
            className="min-h-8 rounded-md px-3 py-1 font-mono text-xs text-(--color-muted) transition-colors hover:text-(--color-accent) aria-pressed:bg-(--color-accent-soft) aria-pressed:text-(--color-accent) motion-reduce:transition-none"
          >
            {s.label}
          </button>
        ))}
      </div>

      <dl id={id} aria-live="polite" className="mt-5 divide-y divide-(--color-line) border-y border-line">
        {ROWS.map((r) => (
          <div key={r.q} className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="font-mono text-xs text-(--color-muted) sm:pt-0.5">{r.q}</dt>
            <dd className={`text-sm leading-relaxed ${side === "corner" ? "text-(--color-ink)" : "text-(--color-muted)"}`}>
              {r[side]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
