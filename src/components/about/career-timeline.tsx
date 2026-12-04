"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui";

export type CareerEntry = {
  period: string;
  title: string;
  org?: string;
  body: string;
  /** Short facts lifted from the body, always visible as tags. */
  tags?: string[];
  /** An optional internal link shown under the body. */
  link?: { href: string; label: string };
  /** The entry happening now. */
  current?: boolean;
};

export type NextEntry = {
  label: string;
  title: string;
  body: string;
  href: string;
  cta: string;
};

/*
  A vertical career timeline, oldest first, ending in a dashed "next" node.

  The rail is a column of pixel cells. As the page scrolls, cells fill with
  the accent up to a reading line in the viewport, and each node lights up
  once the line passes it. The reading line sits a little below the middle
  of the viewport, and over the last stretch of the page it slides down to
  the bottom edge, so the rail always completes without any spacer below.
  Everything is written straight to the DOM in a rAF: scrolling never
  re-renders React, and as the fill is tied to the scroll position there is
  no animation to switch off for reduced motion.

  Each entry is an accordion (button + region). Only the current entry
  starts open; "Expand all" opens the rest.
*/
export function CareerTimeline({
  entries,
  next,
}: {
  entries: CareerEntry[];
  next: NextEntry;
}) {
  const baseId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<boolean[]>(() => entries.map((e) => !!e.current));
  const allOpen = open.every(Boolean);

  useEffect(() => {
    const list = listRef.current;
    const rail = railRef.current;
    const fill = fillRef.current;
    if (!list || !rail || !fill) return;
    let frame = 0;

    function update() {
      frame = 0;
      if (!list || !rail || !fill) return;
      const nodes = Array.from(list.querySelectorAll<HTMLElement>("[data-node]"));
      if (nodes.length < 2) return;
      const listTop = list.getBoundingClientRect().top;
      const centre = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      const first = centre(nodes[0]);
      const last = centre(nodes[nodes.length - 1]);
      rail.style.top = `${first - listTop}px`;
      rail.style.height = `${last - first}px`;

      const vh = window.innerHeight;
      const { scrollTop, scrollHeight } = document.documentElement;
      const maxScroll = scrollHeight - vh;
      const tail = vh * 0.6;
      const t = Math.min(1, Math.max(0, (scrollTop - (maxScroll - tail)) / tail));
      const line = vh * 0.6 + t * vh * 0.4;

      const filled = Math.min(last - first, Math.max(0, line - first));
      fill.style.height = `${filled}px`;
      for (const n of nodes) {
        n.toggleAttribute("data-reached", centre(n) <= line + 1);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Opening an entry moves every node below it, and the page end.
    const ro = new ResizeObserver(schedule);
    ro.observe(list);
    ro.observe(document.body);
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const toggle = (i: number) =>
    setOpen((prev) => prev.map((v, j) => (j === i ? !v : v)));

  return (
    <div>
      <div className="mb-4 flex max-w-4xl justify-end">
        <button
          type="button"
          onClick={() => setOpen(entries.map(() => !allOpen))}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 font-mono text-xs text-(--color-muted) transition-colors hover:text-(--color-accent) motion-reduce:transition-none"
        >
          {allOpen ? "Collapse all" : "Expand all"}
          <span aria-hidden>{allOpen ? "−" : "+"}</span>
        </button>
      </div>

      {/* isolate: node and rail stacking stays inside the timeline, under the sticky header. */}
      <ol ref={listRef} className="relative isolate flex max-w-4xl flex-col gap-4">
        {/* The pixel rail: faint cells, with accent cells clipped to the fill height. */}
        <div
          ref={railRef}
          aria-hidden
          className="absolute left-[9px] w-1.5 md:left-[calc(10rem+1rem+9px)]"
          style={{ top: 0, height: 0 }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "repeating-linear-gradient(to bottom, var(--color-line) 0 6px, transparent 6px 10px)",
            }}
          />
          <div
            ref={fillRef}
            className="absolute inset-x-0 top-0"
            style={{
              height: 0,
              background:
                "repeating-linear-gradient(to bottom, var(--color-accent) 0 6px, transparent 6px 10px)",
            }}
          />
        </div>

        {entries.map((entry, i) => {
          const btnId = `${baseId}-b${i}`;
          const panelId = `${baseId}-p${i}`;
          const isOpen = open[i];
          return (
            <li
              key={entry.period}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[10rem_1.5rem_minmax(0,1fr)]"
            >
              <p className="hidden pt-[1.15rem] text-right font-mono text-xs tracking-wider text-(--color-accent) uppercase md:block">
                {entry.period}
              </p>

              <div className="relative flex justify-center pt-[1.1rem]">
                <span
                  data-node
                  aria-hidden
                  className={`group/node relative z-10 flex h-6 w-6 items-center justify-center rounded-full border border-(--color-line) bg-(--color-bg) transition-colors duration-300 data-[reached]:border-(--color-accent) motion-reduce:transition-none`}
                >
                  <span className="h-2 w-2 rounded-[1px] bg-(--color-line) transition-colors duration-300 group-data-[reached]/node:bg-(--color-accent) motion-reduce:transition-none" />
                </span>
              </div>

              <div
                className={`rounded-lg border bg-(--color-surface) transition-colors motion-reduce:transition-none ${
                  isOpen ? "border-(--color-accent)" : "border-(--color-line) hover:border-(--color-muted)"
                }`}
              >
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(i)}
                    className="group flex w-full items-start justify-between gap-4 rounded-lg px-5 pt-4 pb-2 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-xs tracking-wider text-(--color-accent) uppercase md:hidden">
                        {entry.period}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 md:mt-0">
                        <span className="font-serif text-lg font-semibold group-hover:text-(--color-accent)">
                          {entry.title}
                        </span>
                        {entry.current && (
                          <span className="rounded-md bg-(--color-accent-soft) px-2 py-0.5 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
                            Now
                          </span>
                        )}
                      </span>
                      {entry.org && (
                        <span className="block text-sm text-(--color-muted)">{entry.org}</span>
                      )}
                    </span>
                    <span
                      aria-hidden
                      className={`mt-1 flex h-7 w-7 flex-none items-center justify-center rounded-md border font-mono text-sm transition-colors group-hover:border-(--color-accent) group-hover:text-(--color-accent) motion-reduce:transition-none ${
                        isOpen
                          ? "border-(--color-accent) text-(--color-accent)"
                          : "border-(--color-line) text-(--color-muted)"
                      }`}
                    >
                      <span
                        className={`transition-transform duration-300 motion-reduce:transition-none ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      >
                        +
                      </span>
                    </span>
                  </button>
                </h3>

                {entry.tags && entry.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5 px-5 pb-4" aria-label="Highlights">
                    {entry.tags.map((t) => (
                      <li
                        key={t}
                        className="rounded-md bg-(--color-accent-soft) px-2 py-0.5 font-mono text-xs text-(--color-accent)"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                )}

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-(--color-line) px-5 pt-3 pb-5">
                      <p className="max-w-prose text-sm leading-relaxed text-(--color-muted)">
                        {entry.body}
                      </p>
                      {entry.link && (
                        <Link
                          href={entry.link.href}
                          className="group/link mt-3 inline-flex items-center gap-1 font-mono text-xs text-(--color-accent)"
                        >
                          {entry.link.label}
                          <Icon
                            name="arrow-right"
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
                          />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}

        {/* The future node: dashed, and the whole card links to the essay. */}
        <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[10rem_1.5rem_minmax(0,1fr)]">
          <p className="hidden pt-[1.15rem] text-right font-mono text-xs tracking-wider text-(--color-accent) uppercase md:block">
            {next.label}
          </p>
          <div className="relative flex justify-center pt-[1.1rem]">
            <span
              data-node
              aria-hidden
              className="group/node relative z-10 flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-(--color-muted) bg-(--color-bg) transition-colors duration-300 data-[reached]:border-(--color-accent) motion-reduce:transition-none"
            >
              <span className="h-2 w-2 rounded-[1px] border border-dashed border-(--color-muted) transition-colors duration-300 group-data-[reached]/node:border-(--color-accent) motion-reduce:transition-none" />
            </span>
          </div>
          <Link
            href={next.href}
            className="group relative overflow-hidden rounded-lg border border-dashed border-(--color-muted) px-5 py-4 transition-colors hover:border-(--color-accent) hover:bg-(--color-surface) motion-reduce:transition-none"
          >
            <span className="block font-mono text-xs tracking-wider text-(--color-accent) uppercase md:hidden">
              {next.label}
            </span>
            <span className="mt-1 block font-serif text-lg font-semibold group-hover:text-(--color-accent) md:mt-0">
              {next.title}
            </span>
            <span className="mt-1 block max-w-prose text-sm leading-relaxed text-(--color-muted)">
              {next.body}
            </span>
            <span className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-(--color-accent)">
              {next.cta}
              <Icon
                name="arrow-right"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </span>
          </Link>
        </li>
      </ol>
    </div>
  );
}
