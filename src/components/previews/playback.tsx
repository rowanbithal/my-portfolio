"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";

/*
  Shared plumbing for the live project previews.

  A preview only animates while it is (a) marked active by its parent (the
  selected tab, the open accordion item), (b) on screen, (c) in a visible
  browser tab, and (d) the visitor hasn't asked for reduced motion. Under
  reduced motion every preview draws one representative, static frame.
*/

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCE_QUERY).matches,
    () => false,
  );
}

function subscribePageVisible(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setOn(entry.isIntersecting && entry.intersectionRatio > 0),
      { threshold: [0, 0.15] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

export type Playback = {
  /** True while the animation should run. */
  playing: boolean;
  /** True under prefers-reduced-motion: draw the static frame. */
  reduced: boolean;
};

export function usePlayback(ref: RefObject<Element | null>, active: boolean): Playback {
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(ref);
  const pageVisible = useSyncExternalStore(
    subscribePageVisible,
    () => document.visibilityState === "visible",
    () => true,
  );
  return { playing: active && onScreen && pageVisible && !reduced, reduced };
}

/** Calls `step` every `ms` while `playing`. */
export function useTicker(playing: boolean, ms: number, step: () => void) {
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => stepRef.current(), ms);
    return () => window.clearInterval(id);
  }, [playing, ms]);
}

/** Seeded PRNG, so the first frame is identical on the server and client. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KEYFRAMES = `
@keyframes preview-pop { from { opacity: 0; transform: translateY(4px) scale(.97) } to { opacity: 1; transform: none } }
@keyframes preview-blink { 50% { opacity: 0 } }
@keyframes preview-drop { from { opacity: 0; transform: translateY(-6px) } to { opacity: 1; transform: none } }
`;

/**
  The preview's chrome: a hairline box on the page background with a small
  mono title bar and a status light (live / paused / still).
*/
export function PreviewFrame({
  frameRef,
  name,
  label,
  playback,
  frame,
  children,
  className = "",
  bodyClassName = "h-36",
}: {
  frameRef: RefObject<HTMLDivElement | null>;
  name: string;
  /** Read out by screen readers in place of the drawing. */
  label: string;
  playback: Playback;
  frame: number;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const status = playback.reduced ? "still" : playback.playing ? "live" : "paused";
  return (
    <div
      ref={frameRef}
      role="img"
      aria-label={label}
      data-preview={name}
      data-playing={playback.playing}
      data-frame={frame}
      className={`overflow-hidden rounded-lg border border-line bg-(--color-bg) ${className}`}
    >
      <div
        aria-hidden
        className="flex items-center justify-between gap-3 border-b border-line px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-(--color-muted) uppercase"
      >
        <span className="flex items-center gap-1.5">
          <span className="flex gap-[3px]">
            <span className="h-1.5 w-1.5 rounded-[1px] bg-(--color-line)" />
            <span className="h-1.5 w-1.5 rounded-[1px] bg-(--color-line)" />
            <span className="h-1.5 w-1.5 rounded-[1px] bg-(--color-line)" />
          </span>
          <span className="ml-1 truncate">{name}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-[1px] ${
              status === "live"
                ? "animate-pulse bg-(--color-accent)"
                : status === "paused"
                  ? "bg-(--color-muted)/60"
                  : "bg-(--color-line)"
            }`}
          />
          {status}
        </span>
      </div>
      <style href="preview-keyframes" precedence="default">{KEYFRAMES}</style>
      <div aria-hidden className={`relative ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
}
