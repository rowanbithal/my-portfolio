"use client";

import { useSyncExternalStore } from "react";
import { openPalette } from "@/lib/palette/actions";

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/**
 * The nav's way into the command palette: a kbd-style chip beside the theme
 * toggle and accent picker, 28px tall with the 4px radius, from sm up.
 *
 * Phones: the header row has no room left at 390px (it already fills the
 * width exactly), so the chip is hidden there and MobilePaletteButton, a
 * small floating ">_" button, opens the palette instead.
 */
export function PaletteButton() {
  const mac = useSyncExternalStore(noop, isMac, () => true);
  const shortcut = mac ? "⌘K" : "Ctrl K";

  return (
    <button
      type="button"
      data-palette-button
      aria-label="Open command palette"
      aria-keyshortcuts={mac ? "Meta+K /" : "Control+K /"}
      title={`Command palette (${shortcut} or /)`}
      onClick={() => openPalette()}
      className="hidden h-7 min-w-7 items-center justify-center rounded-md border border-(--color-line) px-1.5 font-mono text-xs leading-none whitespace-nowrap text-(--color-muted) transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none sm:flex"
    >
      <span aria-hidden>{shortcut}</span>
    </button>
  );
}

/**
 * Phones only: a floating ">_" button in the bottom-right corner, 40px
 * square (a comfortable touch target), styled like the nav chip. The
 * palette hides it while it is open.
 */
export function MobilePaletteButton({ hidden }: { hidden?: boolean }) {
  return (
    <button
      type="button"
      data-palette-button-mobile
      aria-label="Open command palette"
      onClick={() => openPalette()}
      className={`fixed right-4 bottom-4 z-40 h-10 w-10 items-center justify-center rounded-md border border-(--color-line) bg-(--color-surface) font-mono text-sm text-(--color-accent) shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)] sm:hidden ${
        hidden ? "hidden" : "flex"
      }`}
    >
      <span aria-hidden>&gt;_</span>
    </button>
  );
}
