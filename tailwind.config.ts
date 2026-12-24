import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cobalt: {
          DEFAULT: "#3155E7",
          deep: "#2441BF",
          electric: "#5277FF",
          soft: "#EBF0FF",
        },
        ivory: {
          DEFAULT: "#F8F7F2",
          deep: "#EFECE2",
          border: "#E2DFD3",
        },
        ink: {
          DEFAULT: "#141726",
          secondary: "#4A5068",
          muted: "#757C94",
        },
        tangerine: {
          DEFAULT: "#FF8759",
          soft: "#FFF0E9",
        },
        lime: {
          DEFAULT: "#C8E86B",
          soft: "#F2F9DC",
        },
        lavender: {
          DEFAULT: "#C7B8F5",
          soft: "#F3F0FD",
        },
        sky: {
          soft: "#BBD9FF",
          tint: "#EEF5FF",
        },
      },
      fontFamily: {
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        editorial: "1.25rem",
        sharp: "0.5rem",
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(20, 23, 38, 0.04), 0 8px 24px -12px rgba(20, 23, 38, 0.08)",
        tactile: "0 2px 0 0 #141726",
        "tactile-cobalt": "0 3px 0 0 #2441BF",
      },
    },
  },
  plugins: [],
};

export default config;
