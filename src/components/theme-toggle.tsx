"use client";

import { useSyncExternalStore } from "react";
import {
  applyTheme,
  readResolvedTheme,
  readThemePreference,
  subscribeTheme,
  type Theme,
  type ThemePreference,
} from "@/lib/theme";

/** The theme showing now ("light" | "dark"), following toggle and system. */
export function useResolvedTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, readResolvedTheme, () => "light");
}

/** The saved choice: "light", "dark" or "system" (nothing saved). */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribeTheme, readThemePreference, () => "system");
}

/**
 * Two-state light / dark switch beside the accent picker. The page starts
 * on the system setting; a click forces the other theme and saves it. The
 * way back to "follow the system" is in the accent picker's popover, shown
 * only while a theme is forced.
 *
 * The icon shows the theme a click switches to (moon in light mode, sun in
 * dark), and the label says so.
 */
export function ThemeToggle() {
  const theme = useResolvedTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  return (
    <button
      type="button"
      data-theme-toggle
      aria-label={label}
      title={label}
      onClick={() => applyTheme(next)}
      className="flex h-6 w-6 items-center justify-center rounded-full border border-(--color-line) text-(--color-muted) transition-colors hover:border-(--color-accent) hover:text-(--color-accent) sm:h-7 sm:w-7"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5 sm:h-4 sm:w-4"
      >
        {next === "dark" ? (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  );
}
