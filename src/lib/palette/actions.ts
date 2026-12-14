// Client-side side effects for the palette. Theme goes through the shared
// helper in src/lib/theme.ts, the accent through the accent picker's own
// applyAccent (same attribute, storage key and "accentchange" event), so the
// picker and the palette always agree.

import { applyAccent } from "@/components/accent-picker";
import { DEFAULT_ACCENT, isAccent, type AccentId } from "@/lib/accent";
import { applyTheme, type ThemePreference } from "@/lib/theme";
import { GRID_GAME_EVENT } from "@/lib/grid/game";

export function setTheme(pref: ThemePreference) {
  applyTheme(pref);
}

export function setAccent(id: string) {
  if (isAccent(id)) applyAccent(id);
}

export function currentAccent(): AccentId {
  const v = document.documentElement.dataset.accent;
  return isAccent(v) ? v : DEFAULT_ACCENT;
}

// ── The Survive grid game (in the home hero) ────────────────────────

/** Brings the hero game into view and focus. False when it isn't on this page. */
export function openGridGame(): boolean {
  if (!document.getElementById("play")) return false;
  window.dispatchEvent(new Event(GRID_GAME_EVENT));
  return true;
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
