"use client";

/*
  Token playground: a small card that reads nothing but --color-* tokens,
  with its own light / dark switch and accent swatches. It never touches
  <html> or localStorage: the chosen values are set as inline CSS variables
  on the preview's wrapper (from tokens.ts, a copy of globals.css), so only
  that wrapper recolours. It opens on the theme the page is showing.
*/
import { useId, useState, type CSSProperties } from "react";
import { ACCENTS, DEFAULT_ACCENT, type AccentId } from "@/lib/accent";
import type { Theme } from "@/lib/theme";
import { useResolvedTheme } from "@/components/theme-toggle";
import { TOKEN_NAMES, swatchFor, tokensFor } from "./tokens";

const THEMES: { id: Theme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

// A native radio, visually hidden; its label draws the control and shows
// the focus ring, so arrow keys move through the group for free.
const radioLabel =
  "relative flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-1.5 font-mono text-xs transition-colors hover:border-(--color-accent) has-checked:border-(--color-accent) has-checked:bg-(--color-accent-soft) has-checked:text-(--color-accent) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-accent) motion-reduce:transition-none";

export function TokenPlayground() {
  const id = useId();
  const pageTheme = useResolvedTheme();
  const [picked, setPicked] = useState<Theme | null>(null);
  const [accent, setAccent] = useState<AccentId>(DEFAULT_ACCENT);
  const theme = picked ?? pageTheme;
  const tokens = tokensFor(theme, accent);
  const accentLabel = ACCENTS.find((a) => a.id === accent)?.label ?? "Teal";

  const scoped = { ...tokens, colorScheme: theme } as CSSProperties;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">Theme</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <label key={t.id} className={radioLabel}>
                <input
                  type="radio"
                  name={`${id}-theme`}
                  value={t.id}
                  checked={theme === t.id}
                  onChange={() => setPicked(t.id)}
                  className="sr-only"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">Accent</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <label key={a.id} className={radioLabel}>
                <input
                  type="radio"
                  name={`${id}-accent`}
                  value={a.id}
                  checked={accent === a.id}
                  onChange={() => setAccent(a.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className="h-3 w-3 shrink-0 rounded-full border border-line"
                  style={{ backgroundColor: swatchFor(theme, a.id) }}
                />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>

        <p className="text-sm leading-relaxed text-(--color-muted)">
          This only recolours the card. The real switches are in the nav, and they swap the same
          variables on <code className="font-mono text-[0.9em] text-(--color-ink)">&lt;html&gt;</code> instead.
        </p>
      </div>

      {/* Everything inside reads the tokens set on this wrapper. */}
      <div
        style={scoped}
        className="rounded-lg border border-line bg-(--color-bg) p-3 text-(--color-ink) transition-colors motion-reduce:transition-none sm:p-4"
        aria-label={`Preview: ${theme} theme, ${accentLabel} accent`}
        role="group"
      >
        <div className="rounded-lg border border-line bg-(--color-surface) p-5">
          <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
            Build log
          </p>
          <h3 className="mt-2 font-serif text-lg font-semibold text-balance">
            One file of <span className="text-(--color-accent)">tokens</span>
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
            Every colour here is a variable. Change the variable and the card follows.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
            {["Next.js", "Tailwind v4"].map((t) => (
              <li
                key={t}
                className="rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent)"
              >
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent)">
              Read more →
            </span>
            <span className="font-mono text-xs text-(--color-muted)">Preview only</span>
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 rounded-lg border border-line bg-(--color-surface) p-3 font-mono text-[11px] min-[420px]:grid-cols-2">
          {TOKEN_NAMES.map((name) => (
            <div key={name} className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-sm border border-line"
                style={{ backgroundColor: `var(${name})` }}
              />
              <dt className="truncate text-(--color-muted)">{name.replace("--color-", "")}</dt>
              <dd className="ml-auto tabular-nums">{tokens[name]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
