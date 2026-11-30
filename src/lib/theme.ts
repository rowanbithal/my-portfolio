// Light / dark mode. The nav's toggle forces a theme by setting
// data-theme="light" | "dark" on <html>; no attribute means "follow the
// system" (prefers-color-scheme). The dark tokens in globals.css apply for
// data-theme="dark", or for a dark system when data-theme isn't "light".

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

// Same-origin pages read this key too: the MarketRoom demo (an iframe on
// /projects/marketroom) follows it while its own setting is "System".
export const THEME_STORAGE_KEY = "theme";
export const THEME_CHANGE_EVENT = "themechange";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function isTheme(v: unknown): v is Theme {
  return v === "light" || v === "dark";
}

/** The forced theme, or "system" when there is none. */
export function readThemePreference(): ThemePreference {
  const v = document.documentElement.dataset.theme;
  return isTheme(v) ? v : "system";
}

export function systemTheme(): Theme {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** The theme actually showing: the forced one, else the system's. */
export function readResolvedTheme(): Theme {
  const p = readThemePreference();
  return p === "system" ? systemTheme() : p;
}

export function applyTheme(pref: ThemePreference, persist = true) {
  const root = document.documentElement;
  if (pref === "system") delete root.dataset.theme;
  else root.dataset.theme = pref;
  if (persist) {
    try {
      if (pref === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // Storage blocked: the choice still applies for this page view.
    }
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/**
 * Subscribe to anything that can change the resolved theme: the toggle, the
 * system scheme, or another tab. For useSyncExternalStore.
 */
export function subscribeTheme(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY) return;
    applyTheme(isTheme(e.newValue) ? e.newValue : "system", false);
  };
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  mq.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    mq.removeEventListener("change", onChange);
  };
}

/**
 * Runs inline in <head> before first paint (with the accent script), so a
 * saved theme never flashes the system one. Storage may be blocked.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
