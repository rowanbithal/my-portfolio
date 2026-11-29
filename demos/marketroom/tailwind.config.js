/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        trispace: ["Trispace_400Regular"],
        trispaceSemi: ["Trispace_600SemiBold"],
        trispaceBold: ["Trispace_700Bold"],
      },
      colors: {
        // Design tokens – use these instead of raw hex in components
        background: "#ffffff",
        "background-dark": "#232323",

        border: "#D9D9D9",
        "border-dark": "#666666",

        text: "#353535",
        "text-secondary": "#ffffff",
        "text-dark": "#ffffff",
        "text-secondary-dark": "#353535",

        primary: "#353535",
        "primary-dark": "#eeeeee", 
      },
    },
  },
  plugins: [],
};
