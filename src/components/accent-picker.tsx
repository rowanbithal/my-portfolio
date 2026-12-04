"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  ACCENTS,
  ACCENT_STORAGE_KEY,
  DEFAULT_ACCENT,
  isAccent,
  type AccentId,
} from "@/lib/accent";
import { applyTheme } from "@/lib/theme";
import { useThemePreference } from "@/components/theme-toggle";

// The source of truth is the data-accent attribute on <html>, which the
// inline script in layout.tsx sets before paint. This store just reads it
// and tells subscribers when it changes.
const CHANGE_EVENT = "accentchange";

function readAccent(): AccentId {
  const v = document.documentElement.dataset.accent;
  return isAccent(v) ? v : DEFAULT_ACCENT;
}

function subscribe(onChange: () => void) {
  // Another tab changed it: apply it here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== ACCENT_STORAGE_KEY) return;
    applyAccent(isAccent(e.newValue) ? e.newValue : DEFAULT_ACCENT, false);
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Set the accent: the data-accent attribute, localStorage (unless persist is
 * false) and the "accentchange" event every subscriber listens for. Exported
 * for the command palette, so the two stay in sync.
 */
export function applyAccent(id: AccentId, persist = true) {
  const root = document.documentElement;
  if (id === DEFAULT_ACCENT) delete root.dataset.accent;
  else root.dataset.accent = id;
  if (persist) {
    try {
      if (id === DEFAULT_ACCENT) localStorage.removeItem(ACCENT_STORAGE_KEY);
      else localStorage.setItem(ACCENT_STORAGE_KEY, id);
    } catch {
      // Storage blocked: the choice still applies for this page view.
    }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function AccentPicker() {
  const accent = useSyncExternalStore(subscribe, readAccent, () => DEFAULT_ACCENT);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const popId = useId();
  const current = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0];
  const themePref = useThemePreference();

  // On open, move focus to the selected swatch.
  useEffect(() => {
    if (!open) return;
    const i = ACCENTS.findIndex((a) => a.id === readAccent());
    radioRefs.current[Math.max(0, i)]?.focus();
  }, [open]);

  // Click (or tap) outside closes, as does focus leaving the picker.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onFocus = (e: FocusEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onRadioKey(e: React.KeyboardEvent, i: number) {
    const n = ACCENTS.length;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next !== null) {
      e.preventDefault();
      // Radio-group pattern: arrows move focus and select.
      applyAccent(ACCENTS[next].id);
      radioRefs.current[next]?.focus();
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative flex"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-label={`Accent colour: ${current.label}`}
        title="Accent colour"
        onClick={() => setOpen((o) => !o)}
        className="flex h-6 w-6 items-center justify-center rounded-full border border-(--color-line) transition-colors sm:h-7 sm:w-7 hover:border-(--color-accent)"
      >
        <span aria-hidden className="block h-3 w-3 rounded-full bg-(--color-accent) sm:h-3.5 sm:w-3.5" />
      </button>

      {open && (
        <div
          id={popId}
          className="absolute top-full right-0 z-40 mt-2 rounded-md border border-(--color-line) bg-(--color-surface) p-3 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)]"
        >
          <p
            id={`${popId}-label`}
            className="mb-2 font-mono text-xs whitespace-nowrap text-(--color-muted)"
          >
            Accent: <span className="text-(--color-accent)">{current.label}</span>
            {current.id === DEFAULT_ACCENT && " (default)"}
          </p>
          <div
            role="radiogroup"
            aria-labelledby={`${popId}-label`}
            className="flex gap-1.5"
          >
            {ACCENTS.map((a, i) => {
              const checked = a.id === accent;
              const label = a.id === DEFAULT_ACCENT ? `${a.label} (default)` : a.label;
              return (
                <button
                  key={a.id}
                  ref={(el) => {
                    radioRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  aria-label={`${label} accent`}
                  title={label}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => {
                    applyAccent(a.id);
                    close();
                  }}
                  onKeyDown={(e) => onRadioKey(e, i)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                    checked
                      ? "border-(--color-ink)"
                      : "border-transparent hover:border-(--color-line)"
                  }`}
                >
                  <span
                    aria-hidden
                    className="flex h-5 w-5 items-center justify-center rounded-full"
                    style={{ background: `var(--swatch-${a.id})` }}
                  >
                    {checked && (
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                        <path
                          d="M2.5 6.2 5 8.5l4.5-5"
                          stroke="var(--color-on-accent)"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <p aria-hidden className="mt-2 font-mono text-[11px] whitespace-nowrap text-(--color-muted)">
            {ACCENTS[0].label} is the default
          </p>
          {/* The theme toggle only flips light / dark; this is the way back
              to following the system, shown while a theme is forced. */}
          {themePref !== "system" && (
            <p className="mt-2 border-t border-(--color-line) pt-2 font-mono text-[11px] whitespace-nowrap text-(--color-muted)">
              {themePref === "dark" ? "Dark" : "Light"} mode is on.{" "}
              <button
                type="button"
                data-theme-system
                onClick={() => {
                  applyTheme("system");
                  close();
                }}
                className="rounded-md text-(--color-accent) underline-offset-2 hover:underline"
              >
                Use system setting
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
