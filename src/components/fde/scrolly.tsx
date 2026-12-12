"use client";

/*
  Scrollytelling for /fde: five chapters and a morphing pixel-grid diagram.

  Wide, tall-enough screens (the `stage:` variant, see globals.css): one
  viewport-tall stage pins under the header while the page scrolls through
  five invisible "beats" (--fde-beat, about half a screen), one per
  chapter. Each beat is a scroll-snap point. The chapter text rides the
  scroll (drifts up and fades out as the next one rises in), the step bars
  fill as you go, and a "Keep scrolling · next: …" cue names what's next,
  so it's clear there is more. The step buttons jump to a chapter, so keyboard and
  screen-reader users never have to scroll-drive it. Inactive chapters are
  `inert`: only the one on screen is read or focusable.

  Everywhere else (phones, tablets, short laptop screens): the chapters
  stack, each with its own compact diagram, and each is a snap point.

  Snapping is `proximity`, and only while this component is on the page
  (globals.css), so the rest of the essay scrolls freely. Reduced motion:
  no cross-fade, and jumps scroll instantly.
*/
import { useCallback, useEffect, useRef, useState } from "react";
import { CHAPTERS, SOURCES, cite, type Chapter } from "./copy";
import { SCENE_LABEL, SceneGrid } from "./scene-grid";

const N = CHAPTERS.length;
const pad = (n: number) => String(n).padStart(2, "0");

function ChapterText({ c, id }: { c: Chapter; id: string }) {
  return (
    <>
      <p className="font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">{c.kicker}</p>
      <h2 id={id} className="mt-2 font-serif text-2xl font-semibold text-balance stage:text-3xl">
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
          {c.cites.map((sid, k) => (
            <span key={sid}>
              {k > 0 && ", "}
              <a href={`#source-${cite(sid)}`} className="text-(--color-accent) hover:underline" title={SOURCES[cite(sid) - 1].label}>
                [{cite(sid)}]
              </a>
            </span>
          ))}
        </p>
      )}
    </>
  );
}

function Legend({ className = "" }: { className?: string }) {
  // Colour never carries the meaning alone.
  return (
    <ul className={`flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-(--color-muted) ${className}`}>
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
  );
}

export function Scrolly() {
  // Scroll position through the chapters as a float: 0 = chapter 1 square
  // in the stage, 1.5 = halfway from chapter 2 to 3. Drives the motion.
  const [progress, setProgress] = useState(0);
  const [reduce, setReduce] = useState(false);
  const active = Math.min(N - 1, Math.max(0, Math.round(progress)));
  const rootRef = useRef<HTMLDivElement>(null);
  const beatRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Active chapter = whichever beat is nearest the top of the stage.
  const update = useCallback(() => {
    const root = rootRef.current;
    const beat = beatRefs.current[0];
    if (!root || !beat || !beat.offsetHeight) return; // stacked layout: nothing to track
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
    const p = (header - root.getBoundingClientRect().top) / beat.offsetHeight;
    setProgress(Math.min(N - 1, Math.max(0, p)));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [update]);

  function jump(i: number) {
    beatRefs.current[i]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  const chapter = CHAPTERS[active];

  return (
    <div data-fde-snap>
      {/* ── Stacked: phones, tablets, short screens ─────────────── */}
      <div className="flex flex-col stage:hidden">
        <Legend className="mb-6 flex" />
        {CHAPTERS.map((c, i) => (
          <section
            key={c.scene}
            aria-labelledby={`chapter-s-${i}`}
            className="snap-start border-t border-line py-8 [&:nth-child(2)]:border-t-0 [&:nth-child(2)]:pt-0 sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-start sm:gap-8"
          >
            <figure className="mb-5 flex items-center gap-4 rounded-lg border border-line bg-(--color-surface) p-3 sm:order-2 sm:mb-0 sm:block sm:p-4">
              <SceneGrid scene={c.scene} className="w-32 flex-none gap-[2px] sm:w-full" />
              <figcaption className="text-xs leading-relaxed text-(--color-muted) sm:mt-3">
                <span className="mb-1 block font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
                  {SCENE_LABEL[c.scene]}
                </span>
                {c.caption}
              </figcaption>
            </figure>
            <div className="sm:order-1">
              <ChapterText c={c} id={`chapter-s-${i}`} />
            </div>
          </section>
        ))}
      </div>

      {/* ── Pinned stage: wide, tall-enough screens ───────────────
          Each chapter takes BEAT of scroll (about half a screen), so the
          whole run is one stage height plus four beats. */}
      <div ref={rootRef} className="relative hidden h-[calc(100svh-var(--header-h)+4*var(--fde-beat))] stage:block">
        <div className="sticky top-(--header-h) h-[calc(100svh-var(--header-h))]">
          <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,28rem)] items-center gap-16 py-8">
            {/* Chapter text: all five share one grid cell. Each one rides
                the scroll: it drifts up and fades as you scroll past it,
                and the next one rises in from below. */}
            <div className="grid">
              {CHAPTERS.map((c, i) => {
                const d = progress - i; // 0 = square on screen, ±1 = one beat away
                const on = i === active;
                const style = reduce
                  ? { opacity: on ? 1 : 0 }
                  : {
                      opacity: Math.max(0, 1 - Math.abs(d) * 1.8),
                      transform: `translateY(${(-d * 72).toFixed(1)}px)`,
                    };
                return (
                  <section
                    key={c.scene}
                    aria-labelledby={`chapter-${i}`}
                    inert={!on}
                    style={style}
                    className={`col-start-1 row-start-1 self-center will-change-transform ${on ? "" : "pointer-events-none"}`}
                  >
                    <ChapterText c={c} id={`chapter-${i}`} />
                  </section>
                );
              })}
            </div>

            <div
              className="rounded-lg border border-line bg-(--color-surface) p-5"
              style={reduce ? undefined : { transform: `translateY(${((progress - active) * -24).toFixed(1)}px)` }}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
                  {SCENE_LABEL[chapter.scene]}
                </p>
                <p className="font-mono text-[11px] text-(--color-muted) tabular-nums">
                  {pad(active + 1)} / {pad(N)}
                </p>
              </div>
              <SceneGrid scene={chapter.scene} className="mt-4 gap-1" />
              <p aria-live="polite" className="mt-4 min-h-[2.5em] text-sm leading-relaxed text-(--color-muted)">
                {chapter.caption}
              </p>
              <Legend className="mt-3 flex" />
              {/* Step buttons double as a progress bar: each fills as you
                  scroll through its chapter. */}
              <div className="mt-3 flex gap-1.5" role="group" aria-label="Jump to chapter">
                {CHAPTERS.map((c, i) => {
                  const fill = Math.min(1, Math.max(0, progress - i + 1));
                  return (
                    <button
                      key={c.scene}
                      type="button"
                      onClick={() => jump(i)}
                      aria-label={`Chapter ${i + 1}: ${c.title}`}
                      aria-current={i === active ? "step" : undefined}
                      className="group flex h-8 flex-1 items-center"
                    >
                      <span className="relative h-1 w-full overflow-hidden rounded-sm bg-(--color-line) group-hover:bg-(--color-muted)">
                        <span
                          className="absolute inset-y-0 left-0 bg-(--color-accent)"
                          style={{ width: `${(i === 0 ? 1 : fill) * 100}%` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scroll cue: names the next chapter, so it's clear there's more.
              Clicking it jumps there. Gone on the last chapter. */}
          {active < N - 1 && (
            <button
              type="button"
              onClick={() => jump(active + 1)}
              className="absolute bottom-4 left-0 flex items-center gap-2 font-mono text-xs text-(--color-muted) transition-colors hover:text-(--color-accent) motion-reduce:transition-none"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-4 w-4 text-(--color-accent) motion-safe:animate-bounce"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
              Keep scrolling · next: {CHAPTERS[active + 1].title}
            </button>
          )}
        </div>

        {/* The beats: invisible, one per chapter, each a snap point. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
          {CHAPTERS.map((c, i) => (
            <div
              key={c.scene}
              ref={(el) => {
                beatRefs.current[i] = el;
              }}
              className="h-(--fde-beat) snap-start"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
