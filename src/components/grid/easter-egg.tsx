"use client";

// The footer's hint, and the listener behind it: the Konami code
// (↑↑↓↓←→←→BA), or typing "play" anywhere outside a text field, opens the
// Survive game. The hint itself is a button too, for touch screens and
// anyone who'd rather not type it.

import { lazy, Suspense, useEffect, useState } from "react";
import { feedSecret } from "@/lib/grid/game";

const SurviveGame = lazy(() => import("./survive-game"));

function isTyping(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
}

export function EasterEgg() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) return;
    let buffer: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const r = feedSecret(buffer, e.key);
      buffer = r.buffer;
      if (r.hit) setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="self-start font-mono text-xs text-(--color-muted) transition-colors hover:text-(--color-accent) motion-reduce:transition-none"
      >
        psst — try ↑↑↓↓←→←→BA
        <span className="sr-only"> (or press this to play a tiny grid game)</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <SurviveGame onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
