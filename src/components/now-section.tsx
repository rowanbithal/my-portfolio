import Link from "next/link";
import { NOW, NOW_UPDATED } from "@/data/about";

/*
  "Now" block: what I'm doing at the moment. Server component, no JS.
  The status dot pulses (motion-safe only) to say "current". Mount it on
  the home page; it takes the column's width. The copy lives in
  src/data/about.ts (the palette's `now` command prints the same lines).
*/

export function NowSection({ updated = NOW_UPDATED }: { updated?: string }) {
  return (
    <section aria-labelledby="now-heading" className="rounded-lg border border-line bg-(--color-surface) p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="now-heading" className="flex items-center gap-3 font-serif text-xl font-semibold">
          <span aria-hidden className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-(--color-accent) opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-(--color-accent)" />
          </span>
          Now
        </h2>
        <p className="font-mono text-xs text-(--color-muted)">Updated {updated}</p>
      </div>
      <ul className="mt-4 space-y-3">
        {NOW.map((n) => (
          <li key={n.label} className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
            <span className="font-mono text-xs leading-6 tracking-[0.14em] text-(--color-accent) uppercase">
              {n.label}
            </span>
            <span className="text-sm leading-6 text-(--color-muted)">{n.text}</span>
          </li>
        ))}
      </ul>
      <Link
        href="/fde"
        className="mt-5 inline-flex items-center gap-1 font-mono text-xs text-(--color-accent) hover:underline"
      >
        Why forward-deployed engineering →
      </Link>
    </section>
  );
}
