/*
  A copy of the colour tokens in src/app/globals.css, for the token
  playground only. The playground previews a theme and accent inside one
  card without touching <html>, and the :root selectors in globals.css
  can't be scoped to a div, so it sets these as inline CSS variables on
  its wrapper instead. Keep in step with globals.css.
*/
import type { AccentId } from "@/lib/accent";
import type { Theme } from "@/lib/theme";

export const TOKEN_NAMES = [
  "--color-bg",
  "--color-surface",
  "--color-panel",
  "--color-ink",
  "--color-muted",
  "--color-line",
  "--color-faint",
  "--color-accent",
  "--color-accent-soft",
  "--color-on-accent",
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

type Base = Omit<Record<TokenName, string>, "--color-accent" | "--color-accent-soft">;

const BASE: Record<Theme, Base> = {
  light: {
    "--color-bg": "#faf5f6",
    "--color-surface": "#ffffff",
    "--color-panel": "#f3eef0",
    "--color-ink": "#252525",
    "--color-muted": "#6b6b6b",
    "--color-line": "#e5e0e1",
    "--color-faint": "#ebe4e6",
    "--color-on-accent": "#ffffff",
  },
  dark: {
    "--color-bg": "#131313",
    "--color-surface": "#1b1b1b",
    "--color-panel": "#171717",
    "--color-ink": "#faf5f6",
    "--color-muted": "#9a9a9a",
    "--color-line": "#3a3636",
    "--color-faint": "#262323",
    "--color-on-accent": "#131313",
  },
};

/** [accent, accent-soft] per accent and theme. */
const ACCENT_VALUES: Record<AccentId, Record<Theme, [string, string]>> = {
  teal: { light: ["#197664", "#e0f4ef"], dark: ["#3db19a", "#0d2621"] },
  pink: { light: ["#d71763", "#e5ffc3"], dark: ["#eb4888", "#020202"] },
  blue: { light: ["#2459c9", "#e4ecfc"], dark: ["#6f9fff", "#0f1a33"] },
  amber: { light: ["#a84f06", "#fdf0dc"], dark: ["#f0a03a", "#2a1a06"] },
  purple: { light: ["#7440d6", "#efe7fd"], dark: ["#b490ff", "#1f1533"] },
};

/** Every colour token for one theme and accent, as the page would resolve them. */
export function tokensFor(theme: Theme, accent: AccentId): Record<TokenName, string> {
  const [a, soft] = ACCENT_VALUES[accent][theme];
  return { ...BASE[theme], "--color-accent": a, "--color-accent-soft": soft };
}

/** The swatch dot for an accent in a theme (the --swatch-* tokens). */
export function swatchFor(theme: Theme, accent: AccentId): string {
  return ACCENT_VALUES[accent][theme][0];
}
