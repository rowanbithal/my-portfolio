"use client";

import { useEffect, useRef } from "react";

/**
 * Thin accent line along the sticky header's bottom edge showing how far
 * down the page the reader is. It lives in the shared nav (positioned
 * against the sticky band), so there is one per page and it is never
 * covered by the header.
 * The width is set straight on the element in a rAF, so scrolling never
 * re-renders React. It follows the scroll position exactly, so there is
 * no animation to switch off for reduced motion.
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      const max = scrollHeight - clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollTop / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Page height changes (route change, accordion, images) move the end.
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden
      data-scroll-progress
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-(--color-accent)"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
