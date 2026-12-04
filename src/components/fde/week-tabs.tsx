"use client";

/*
  "A week in the life of an FDE", as ARIA tabs (same behaviour as the home
  page's Selected work): arrow keys, Home and End move between tabs; only
  the selected tab is in the tab order; inactive panels are inert and share
  one grid cell, so the box never resizes. Cross-fade is motion-safe only.
*/
import { useId, useRef, useState } from "react";
import { WEEK } from "./copy";

export function WeekTabs() {
  const base = useId();
  const [sel, setSel] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: React.KeyboardEvent) {
    const n = WEEK.length;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (sel + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (sel - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    setSel(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="rounded-lg border border-line bg-(--color-surface)">
      <div
        role="tablist"
        aria-label="Days of the week"
        onKeyDown={onKey}
        className="grid grid-cols-5 border-b border-line"
      >
        {WEEK.map((d, i) => {
          const on = i === sel;
          return (
            <button
              key={d.day}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`${base}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${base}-panel-${i}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setSel(i)}
              className={`relative flex min-h-12 flex-col items-center justify-center gap-1 px-1 py-3 font-mono text-xs transition-colors motion-reduce:transition-none ${
                on ? "text-(--color-accent)" : "text-(--color-muted) hover:text-(--color-ink)"
              }`}
            >
              <span className="uppercase tracking-[0.14em]">{d.day}</span>
              {/* Progress pips: days up to the selected one are filled. */}
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-[1px] ${i <= sel ? "bg-(--color-accent)" : "bg-(--color-line)"}`}
              />
              {on && <span aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-sm bg-(--color-accent)" />}
            </button>
          );
        })}
      </div>

      <div className="grid p-5 sm:p-6">
        {WEEK.map((d, i) => {
          const on = i === sel;
          return (
            <div
              key={d.day}
              role="tabpanel"
              id={`${base}-panel-${i}`}
              aria-labelledby={`${base}-tab-${i}`}
              inert={!on}
              className={`col-start-1 row-start-1 ${
                on ? "opacity-100 transition-opacity duration-300 motion-reduce:transition-none" : "pointer-events-none opacity-0"
              }`}
            >
              <p className="font-mono text-xs text-(--color-muted)">
                Day {i + 1} · {d.where}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold">{d.title}</h3>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">{d.body}</p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="What I'd use">
                {d.tools.map((t) => (
                  <li
                    key={t}
                    className="rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent)"
                  >
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  tabIndex={on ? 0 : -1}
                  disabled={i === WEEK.length - 1}
                  onClick={() => {
                    setSel(i + 1);
                    tabs.current[i + 1]?.focus();
                  }}
                  className="rounded-md border border-line px-3 py-1.5 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent) disabled:opacity-40 disabled:hover:border-line disabled:hover:text-inherit motion-reduce:transition-none"
                >
                  {i === WEEK.length - 1 ? "End of the week" : `Next: ${WEEK[i + 1].day} →`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
