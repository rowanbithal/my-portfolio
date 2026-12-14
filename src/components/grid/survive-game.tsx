"use client";

// The easter-egg game (src/lib/grid/game.ts) in a modal <dialog>. Loaded
// lazily, only once someone finds it. The board itself is shared with the
// home hero (survive-board.tsx).

import { useEffect, useRef } from "react";
import { SurviveBoard } from "./survive-board";

export default function SurviveGame({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open as a modal; Esc / the close button close it.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const d = dialogRef.current!;
    if (!d.open) d.showModal();
    const onCloseEvt = () => closeRef.current();
    d.addEventListener("close", onCloseEvt);
    return () => d.removeEventListener("close", onCloseEvt);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="survive-title"
      className="m-auto w-[min(calc(100vw-2rem),24rem)] rounded-md border border-line bg-(--color-surface) p-0 text-(--color-ink) shadow-xl backdrop:bg-black/50"
    >
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
              You found it
            </p>
            <h2 id="survive-title" className="mt-1 font-serif text-xl font-semibold">
              Survive
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md border border-line px-2.5 py-1.5 font-mono text-xs text-(--color-muted) hover:border-(--color-accent) hover:text-(--color-accent)"
          >
            esc ✕
          </button>
        </div>
        <SurviveBoard />
      </div>
    </dialog>
  );
}
