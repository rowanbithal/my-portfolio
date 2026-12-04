// Client-side side effects for the palette. Theme goes through the shared
// helper in src/lib/theme.ts. The accent picker keeps its applyAccent
// private, so setAccent mirrors it exactly: the same data-accent attribute,
// the same localStorage key (via src/lib/accent.ts) and the same
// "accentchange" event the picker subscribes to, so the two stay in sync.

import { ACCENT_STORAGE_KEY, DEFAULT_ACCENT, isAccent, type AccentId } from "@/lib/accent";
import { applyTheme, type ThemePreference } from "@/lib/theme";

const ACCENT_CHANGE_EVENT = "accentchange";

export function setTheme(pref: ThemePreference) {
  applyTheme(pref);
}

export function setAccent(id: string) {
  if (!isAccent(id)) return;
  const root = document.documentElement;
  if (id === DEFAULT_ACCENT) delete root.dataset.accent;
  else root.dataset.accent = id;
  try {
    if (id === DEFAULT_ACCENT) localStorage.removeItem(ACCENT_STORAGE_KEY);
    else localStorage.setItem(ACCENT_STORAGE_KEY, id);
  } catch {
    // Storage blocked: the choice still applies for this page view.
  }
  window.dispatchEvent(new Event(ACCENT_CHANGE_EVENT));
}

export function currentAccent(): AccentId {
  const v = document.documentElement.dataset.accent;
  return isAccent(v) ? v : DEFAULT_ACCENT;
}

// ── Recent items ────────────────────────────────────────────────────

const RECENT_KEY = "palette:recent";
const RECENT_MAX = 5;

export function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}

export function pushRecent(id: string) {
  try {
    const next = [id, ...readRecent().filter((x) => x !== id)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: no recents this time.
  }
}

// ── Terminal history (this tab's session) ───────────────────────────

const HISTORY_KEY = "palette:history";

export function readHistory(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(-100) : [];
  } catch {
    return [];
  }
}

export function writeHistory(h: string[]) {
  try {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(-100)));
  } catch {
    // ignore
  }
}

// ── Opening the palette from anywhere (the nav button) ──────────────

export const PALETTE_OPEN_EVENT = "palette:open";

export function openPalette(mode: "search" | "terminal" = "search") {
  window.dispatchEvent(new CustomEvent(PALETTE_OPEN_EVENT, { detail: { mode } }));
}
