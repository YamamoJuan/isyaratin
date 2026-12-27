import type { Config } from "tailwindcss";

/** Roles and rules: docs/DESIGN_DIRECTION.md */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBF8F2",
        card: "#FFFFFF",
        mist: "#F2EEE4",
        line: "#E3DDCF",
        ink: { DEFAULT: "#17211D", soft: "#56605A" },
        stage: "#FFC83D",
        primary: { DEFAULT: "#0B6B4F", dark: "#07493A", soft: "#DFF1E8" },
        accent: { DEFAULT: "#2B4BE0", soft: "#E6EBFF" },
        tangerine: { DEFAULT: "#FF8A3D", soft: "#FFE9D9" },
        lime: { DEFAULT: "#C6E94F", soft: "#F0F8D2" },
        lavender: { DEFAULT: "#B7A4F5", soft: "#EDE8FE" },
        good: { DEFAULT: "#17764A", soft: "#E3F5EB" },
        bad: { DEFAULT: "#B9301A", soft: "#FDEBE7" },
      },
      boxShadow: { card: "0 1px 2px rgb(23 33 29 / 0.06), 0 10px 24px -16px rgb(23 33 29 / 0.28)" },
      keyframes: {
        beat: { "50%": { transform: "scale(1.08)" } },
        shake: { "25%, 75%": { transform: "translateX(-4px)" }, "50%": { transform: "translateX(4px)" } },
        pop: {
          "0%": { transform: "scale(0.6)", opacity: "0" },
          "70%": { transform: "scale(1.06)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        rise: { from: { transform: "translateY(12px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
        fall: {
          from: { transform: "translateY(-10vh) rotate(0deg)" },
          to: { transform: "translateY(105vh) rotate(540deg)" },
        },
      },
      animation: {
        beat: "beat 1.8s ease-in-out infinite",
        shake: "shake 0.35s ease-in-out",
        pop: "pop 0.4s ease-out both",
        rise: "rise 0.3s ease-out both",
        fall: "fall 2.4s ease-in both",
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
