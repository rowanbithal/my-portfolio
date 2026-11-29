// One source of truth for light / dark mode.
//
// NativeWind runs with `darkMode: "class"`, so the settings screen can force a
// scheme. The user's preference is "system" (the default), "light" or "dark".
//
// - Native: NativeWind's colorScheme.set() goes through Appearance, and
//   "system" follows the OS.
// - Web: NativeWind's `dark:` classes only apply when <html> has the `dark`
//   class, and its "system" value leaves the class off (so the page stays
//   light while hooks report dark). So on web the preference is always resolved
//   to an explicit "light" or "dark" here, from prefers-color-scheme when the
//   preference is "system", and kept in sync when the browser's scheme changes.
//
// Components read the result with NativeWind's useColorScheme() (or the
// helpers in ./colors), never React Native's, so classes and hard-coded colours
// (icons, charts) always agree.
import { Platform } from "react-native";
import { colorScheme } from "nativewind";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";

// Also read by the inline script in public/index.html (before the bundle
// loads) to set the class early, so keep the two in sync.
const STORAGE_KEY = "marketroom.theme";
const isWeb = Platform.OS === "web";

let preference: ThemePreference = "system";
const listeners = new Set<() => void>();

function isPreference(v: unknown): v is ThemePreference {
  return v === "system" || v === "light" || v === "dark";
}

function systemIsDark(): boolean {
  try {
    return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

function apply() {
  try {
    if (isWeb) {
      colorScheme.set(preference === "system" ? (systemIsDark() ? "dark" : "light") : preference);
    } else {
      colorScheme.set(preference);
    }
  } catch (e) {
    console.warn("Could not apply colour scheme:", e);
  }
}

let started = false;

/** Apply the saved preference and start following the system scheme. */
export function initColorScheme() {
  if (started) return;
  started = true;

  if (isWeb && typeof window !== "undefined") {
    // AsyncStorage is localStorage on web; read it synchronously so the first
    // render already has the right scheme.
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isPreference(saved)) preference = saved;
    } catch {}
    apply();
    try {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => {
        if (preference === "system") apply();
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else mq.addListener(onChange);
    } catch {}
    return;
  }

  // Native: NativeWind already follows the OS until told otherwise.
  AsyncStorage.getItem(STORAGE_KEY)
    .then((saved) => {
      if (isPreference(saved) && saved !== "system") {
        preference = saved;
        apply();
        listeners.forEach((l) => l());
      }
    })
    .catch(() => {});
}

export function getThemePreference(): ThemePreference {
  return preference;
}

export function setThemePreference(next: ThemePreference) {
  preference = next;
  apply();
  listeners.forEach((l) => l());
  AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** The user's saved choice: "system", "light" or "dark". */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getThemePreference, getThemePreference);
}
