import type { Config } from "tailwindcss";

/** Roles and rules: docs/DESIGN_DIRECTION.md */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FFFFFF",
        mist: "#F3F4F8",
        line: "#DEE1EA",
        ink: { DEFAULT: "#15182B", soft: "#565C74" },
        stage: "#FFC83D",
        primary: { DEFAULT: "#2B4BE0", dark: "#1F38B0", soft: "#EBEFFE" },
        good: { DEFAULT: "#17764A", soft: "#E3F5EB" },
        bad: { DEFAULT: "#B9301A", soft: "#FDEBE7" },
      },
      fontFamily: { sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
      fontSize: {
        display: ["2.5rem", { lineHeight: "2.75rem", letterSpacing: "-0.025em", fontWeight: "800" }],
        title: ["1.75rem", { lineHeight: "2.125rem", letterSpacing: "-0.02em", fontWeight: "800" }],
        heading: ["1.25rem", { lineHeight: "1.75rem", letterSpacing: "-0.01em", fontWeight: "700" }],
      },
    },
  },
  plugins: [],
};

export default config;
