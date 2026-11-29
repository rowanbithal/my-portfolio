// Colours for props that can't take a className (icon colours, chart strokes,
// placeholder text, ActivityIndicator). Keep in step with the tokens in
// tailwind.config.js.
import { useColorScheme } from "nativewind";

export const palette = {
  light: {
    background: "#ffffff",
    surface: "#f5f5f5",
    surfaceStrong: "#efefef",
    border: "#d9d9d9",
    text: "#353535",
    muted: "#6b6b6b",
    placeholder: "#8a8a8a",
    icon: "#353535",
    // Icon on a bg-primary fill (dark pill in light mode).
    onPrimary: "#ffffff",
    inactiveIcon: "#8a8a8a",
    gridLine: "#e5e7eb",
    positive: "#16a34a",
    negative: "#dc2626",
  },
  dark: {
    background: "#141414",
    surface: "#1f1f1f",
    surfaceStrong: "#2a2a2a",
    border: "#3a3a3a",
    text: "#f2f2f2",
    muted: "#a3a3a3",
    placeholder: "#8f8f8f",
    icon: "#f2f2f2",
    // Icon on a bg-primary-dark fill (light pill in dark mode).
    onPrimary: "#1a1a1a",
    inactiveIcon: "#9a9a9a",
    gridLine: "#333333",
    positive: "#4ade80",
    negative: "#f87171",
  },
} as const;

export type Palette = (typeof palette)["light"] | (typeof palette)["dark"];

export function useThemeColors(): Palette & { isDark: boolean } {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  return { ...(isDark ? palette.dark : palette.light), isDark };
}
