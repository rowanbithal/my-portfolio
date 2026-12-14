"use client";

/*
  The three kinds of writing planned for this site, as a small tablist:
  arrow keys, Home and End move between kinds, only the selected tab is in
  the tab order, and the panel says what that kind is and links to an
  example when one exists yet.
*/
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";

export type KindExample = { title: string; href: string; kind: string } | null;

export type Kind = {
  id: string;
  label: string;
  blurb: string;
  detail: string;
  example: KindExample;
  /** Shown when there's no example yet. */
  empty?: string;
};

export function KindsPicker({ kinds }: { kinds: Kind[] }) {
  const base = useId();
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = kinds[index];

  function select(i: number) {
    const n = (i + kinds.length) % kinds.length;
    setIndex(n);
    tabs.current[n]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, () => void> = {
      ArrowRight: () => select(index + 1),
      ArrowDown: () => select(index + 1),
      ArrowLeft: () => select(index - 1),
      ArrowUp: () => select(index - 1),
      Home: () => select(0),
      End: () => select(kinds.length - 1),
    };
    const fn = keys[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div role="tablist" aria-label="Kinds of writing" aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-col gap-2">
        {kinds.map((k, i) => {
          const selected = i === index;
          return (
            <button
              key={k.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${base}-tab-${k.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${base}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setIndex(i)}
              className={`relative rounded-lg border px-5 py-4 text-left transition-colors motion-reduce:transition-none ${
                selected
                  ? "border-(--color-accent) bg-(--color-bg) shadow-sm"
                  : "border-line hover:border-(--color-muted)"
              }`}
            >
              {selected && <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r-sm bg-(--color-accent)" />}
              <span
                className={`block font-mono text-xs ${selected ? "text-(--color-accent)" : "text-(--color-muted)"}`}
              >
                0{i + 1}
              </span>
              <span className="mt-1 block font-serif text-lg font-semibold">{k.label}</span>
              <span className="mt-1 block text-sm leading-relaxed text-(--color-muted)">{k.blurb}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${current.id}`}
        className="flex flex-col rounded-lg border border-line bg-(--color-bg) p-5 sm:p-6"
      >
        <p className="inline-block self-start rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
          {current.label}
        </p>
        <p className="mt-3 max-w-prose text-sm leading-relaxed">{current.detail}</p>
        <div className="mt-auto pt-5">
          {current.example ? (
            <Link
              href={current.example.href}
              className="group block rounded-md border border-line px-4 py-3 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
            >
              <span className="block font-mono text-xs text-(--color-muted)">For example · {current.example.kind}</span>
              <span className="mt-1 block font-semibold">{current.example.title}</span>
              <span className="mt-1 block font-mono text-xs text-(--color-accent)">
                Read it <span aria-hidden>→</span>
              </span>
            </Link>
          ) : (
            <p className="font-mono text-xs text-(--color-muted)">{current.empty ?? "Nothing here yet."}</p>
          )}
        </div>
      </div>
    </div>
  );
}
