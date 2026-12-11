import type { Config } from "tailwindcss";

// Theme-aware colors are CSS variables (RGB channels) defined in globals.css for :root and .dark,
// so existing classes like bg-cream / text-ink / bg-surface flip automatically in dark mode.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: v("ink"), soft: v("ink-soft"), muted: v("ink-muted") },
        cream: { DEFAULT: v("cream"), dark: v("cream-dark"), side: v("cream-side") },
        mint: { DEFAULT: "#8ee6b0", dark: "#5fcf8d", light: v("mint-light") },
        surface: v("surface"), // cards, inputs, panels (white in light mode)
        paper: v("paper"), // text on ink-colored buttons
        coral: "#ff8a5c",
        sky: "#bfe9f7",
        // fixed colors that never flip
        forest: "#1d2b22",
        night: "#141a16",
        snow: "#ffffff",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
