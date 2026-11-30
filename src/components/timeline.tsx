"use client";
import { useEffect, useRef, useState } from "react";

export type TimelineEntry = {
  period: string;
  title: string;
  org?: string;
  body: string;
  /** Drop an image in /public/about/ and set the path here, e.g. "/about/internship.jpg" */
  img?: string;
};

function ImageSlot({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-(--color-line)">
      {/* Replace this placeholder with:
          <img src={src} alt={alt} className="w-full object-cover" />
          once you've added the image file to /public/about/ */}
      <div
        aria-label={alt}
        className="flex aspect-video w-full items-center justify-center bg-(--color-surface)"
      >
        <span className="font-mono text-xs text-(--color-muted)">{src}</span>
      </div>
    </div>
  );
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const containerHeightRef = useRef(0);
  const [ballY, setBallY] = useState(0);

  useEffect(() => {
    function update() {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      containerHeightRef.current = rect.height;
      const vh = window.innerHeight;
      const fraction = (vh * 0.5 - rect.top) / rect.height;
      // Clamp ball between the two cap lines rather than the raw container edges.
      // Cap sentinels are h-8 (32px); their lines are at the 50% mark (16px).
      // Ball is h-3 (12px); top-property positions its top edge, so subtract 6px
      // to keep the ball center on the cap line.
      const BALL_H = 12;
      const maxY = rect.height - BALL_H / 2; // rect.height - 22px — bottom cap line
      const clamped = Math.max(0, Math.min(1, fraction));
      setBallY(clamped * maxY);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, []);


  return (
    <>
    {/* isolate: the ball's z-50 stays inside the timeline, under the sticky header. */}
    <div className="relative isolate" ref={containerRef}>
      {/* Accent gradient above ball — fades from transparent to the accent at ball center */}
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: "5px",
          width: "2px",
          top: `${Math.max(0, ballY - 94)}px`,
          height: `${Math.min(100, ballY + 6)}px`,
          background: "linear-gradient(to bottom, transparent, var(--color-accent))",
        }}
      />
      {/* Accent gradient below ball — fades from the accent at ball center to transparent */}
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: "5px",
          width: "2px",
          top: `${ballY + 6}px`,
          height: `${Math.max(0, Math.min(100, containerHeightRef.current - ballY - 6))}px`,
          background: "linear-gradient(to bottom, var(--color-accent), transparent)",
        }}
      />

      {/* Moving ball — rides along the line as you scroll */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 z-50 h-3 w-3 rounded-full bg-(--color-accent) shadow-md ring-4 ring-(--color-bg)"
        style={{ top: `${ballY}px` }}
      />

      <ol className="space-y-12">


        {entries.map((entry, i) => (
          <li key={entry.period} className="grid grid-cols-[12px_1fr] gap-x-6">
            {/* Left column: dot centered vertically, lines extending through the gap */}
            <div className="relative flex items-center justify-center">
              {/* Line from top of row up to dot center */}
              <div
                className="absolute left-1/2 w-px -translate-x-1/2 bg-(--color-line)"
                style={{ top: 0, bottom: "50%" }}
              />
              {/* Line from dot center down — extends into the gap on all entries
                  except the last, which stops flush at the bottom of the row */}
              <div
                className="absolute left-1/2 w-px -translate-x-1/2 bg-(--color-line)"
                style={{
                  top: "50%",
                  height: i === entries.length - 1 ? "50%" : "calc(50% + 3rem)",
                }}
              />
              <div className="relative z-10 h-2 w-2 rounded-full bg-(--color-line)" />
            </div>

            {/* Right column: content */}
            <div>
              <time className="font-mono text-xs uppercase tracking-wider text-(--color-accent)">
                {entry.period}
              </time>
              <h3 className="mt-1 font-serif text-lg font-semibold">
                {entry.title}
              </h3>
              {entry.org && (
                <p className="text-sm text-(--color-muted)">{entry.org}</p>
              )}
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">
                {entry.body}
              </p>
              {entry.img && <ImageSlot src={entry.img} alt={entry.title} />}
            </div>
          </li>
        ))}

      </ol>
    </div>

    {/* Spacer outside containerRef — keeps rect.height clean so the ball
        clamp calculation isn't inflated by this extra scroll room.
        50dvh ensures the bottom snap-center point is always reachable. */}
    <div aria-hidden style={{ height: "40dvh" }} />
    </>
  );
}
