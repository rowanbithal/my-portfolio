/** @type {import('tailwindcss').Config} */
module.exports = {
  // "class" so the settings screen can override the system scheme; the
  // class is managed by theme/colorScheme.ts.
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./web/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        trispace: ["Trispace_400Regular"],
        trispaceSemi: ["Trispace_600SemiBold"],
        trispaceBold: ["Trispace_700Bold"],
      },
      colors: {
        // Design tokens – use these instead of raw hex in components.
        // Keep in step with theme/colors.ts (for icon and chart colours).
        background: "#ffffff",
        "background-dark": "#141414",

        // Cards, inputs and sheets that sit on the background.
        surface: "#f5f5f5",
        "surface-dark": "#1f1f1f",
        "surface-strong": "#efefef",
        "surface-strong-dark": "#2a2a2a",

        border: "#D9D9D9",
        "border-dark": "#3a3a3a",

        text: "#353535",
        "text-secondary": "#ffffff",
        "text-dark": "#f2f2f2",
        "text-secondary-dark": "#353535",
        muted: "#6b6b6b",
        "muted-dark": "#a3a3a3",

        primary: "#353535",
        "primary-dark": "#ececec",
      },
    },
  },
  plugins: [],
};
