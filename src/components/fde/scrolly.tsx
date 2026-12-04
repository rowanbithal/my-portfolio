"use client";

/*
  Scrollytelling: chapters scroll past a sticky pixel-grid diagram, and the
  diagram morphs to the chapter nearest the middle of the viewport.

  - lg and up: two columns, the diagram sticks beside the text.
  - Below lg: the diagram is a compact sticky strip under the header.
  - The step buttons under the diagram jump to a chapter (keyboard users
    don't have to scroll). The diagram is decorative; the caption is a
    polite live region, so the change is announced.
  - Reduced motion: the cells swap instantly (see SceneGrid) and the jump
    uses an instant scroll.
*/
import { useEffect, useRef, useState } from "react";
import { CHAPTERS, SOURCES, cite } from "./copy";
import { SCENE_LABEL, SceneGrid } from "./scene-grid";

export function Scrolly() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const els = stepRefs.current.filter(Boolean) as HTMLElement[];
    if (!("IntersectionObserver" in window)) return;
    // A thin band across the middle of the viewport: whichever chapter
    // crosses it is the active one.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function jump(i: number) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stepRefs.current[i]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    setActive(i);
  }

  const chapter = CHAPTERS[active];

  const visual = (
    <div className="rounded-lg border border-line bg-(--color-surface) p-3 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
          {SCENE_LABEL[chapter.scene]}
        </p>
        <p className="font-mono text-[11px] text-(--color-muted)">
          {String(active + 1).padStart(2, "0")} / {String(CHAPTERS.length).padStart(2, "0")}
        </p>
      </div>
      {/* Phones: grid and caption side by side, so the sticky strip stays
          short. lg: the grid takes the full card width. */}
      <div className="mt-3 flex items-center gap-4 sm:mt-4 lg:block">
        <SceneGrid scene={chapter.scene} className="w-40 flex-none gap-[2px] sm:w-56 sm:gap-1 lg:w-auto" />
        <p aria-live="polite" className="min-h-[2.5em] text-xs leading-relaxed text-(--color-muted) sm:text-sm lg:mt-4">
          {chapter.caption}
        </p>
      </div>
      {/* Legend: colour never carries the meaning alone. */}
      <ul className="mt-3 hidden flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-(--color-muted) sm:flex">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[1px] bg-(--color-muted)/55" /> client
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[1px] bg-(--color-accent)" /> engineer / product
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[1px] bg-(--color-accent)/35" /> flow
        </li>
      </ul>
      <div className="mt-2 flex gap-1.5 sm:mt-3" role="group" aria-label="Jump to chapter">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.scene}
            type="button"
            onClick={() => jump(i)}
            aria-label={`Chapter ${i + 1}: ${c.title}`}
            aria-current={i === active ? "step" : undefined}
            className="group flex h-8 flex-1 items-center"
          >
            <span
              className={`h-1 w-full rounded-sm transition-colors motion-reduce:transition-none ${
                i === active ? "bg-(--color-accent)" : "bg-(--color-line) group-hover:bg-(--color-muted)"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      {/* Sticky visual: first in the DOM so it sits on top on phones. */}
      <div className="sticky top-(--header-h) z-10 -mx-(--container-pad) bg-(--color-bg) px-(--container-pad) pt-2 pb-3 lg:order-2 lg:mx-0 lg:self-start lg:bg-transparent lg:px-0 lg:pt-0 lg:pb-0 lg:top-[calc(var(--header-h)+2rem)]">
        <div className="mx-auto max-w-md lg:max-w-none">{visual}</div>
        {/* Phones: a short fade so text slides under the strip instead of being cut off. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-4 bg-gradient-to-b from-(--color-bg) to-transparent lg:hidden" />
      </div>

      <div className="lg:order-1">
        {CHAPTERS.map((c, i) => (
          <section
            key={c.scene}
            ref={(el) => {
              stepRefs.current[i] = el;
            }}
            data-step={i}
            aria-labelledby={`chapter-${i}`}
            className={`flex min-h-[70vh] flex-col justify-center py-10 transition-opacity duration-500 motion-reduce:transition-none lg:min-h-[75vh] ${
              i === active ? "" : "lg:opacity-55"
            }`}
          >
            <p className="font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">{c.kicker}</p>
            <h2 id={`chapter-${i}`} className="mt-2 font-serif text-2xl font-semibold text-balance">
              {c.title}
            </h2>
            {c.paragraphs.map((p, j) => (
              <p key={j} className="mt-4 max-w-prose leading-relaxed text-(--color-muted)">
                {p}
              </p>
            ))}
            {c.cites && (
              <p className="mt-4 font-mono text-xs text-(--color-muted)">
                Sources:{" "}
                {c.cites.map((id, k) => (
                  <span key={id}>
                    {k > 0 && ", "}
                    <a
                      href={`#source-${cite(id)}`}
                      className="text-(--color-accent) hover:underline"
                      title={SOURCES[cite(id) - 1].label}
                    >
                      [{cite(id)}]
                    </a>
                  </span>
                ))}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
