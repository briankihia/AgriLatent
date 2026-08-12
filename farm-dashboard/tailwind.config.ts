import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Base "field survey" palette — cool lichen paper, not warm cream.
        paper: {
          DEFAULT: "#ECEFE6",
          soft: "#F5F7F0",
          line: "#DCE0D2",
        },
        ink: {
          DEFAULT: "#161F19",
          soft: "#3A453D",
          faint: "#6B766C",
        },
        moss: {
          50: "#EAF3EC",
          100: "#CFE6D6",
          300: "#7FB894",
          500: "#2F6D4F",
          600: "#245640",
          700: "#1B4230",
          900: "#0F2419",
        },
        ochre: {
          100: "#F5E6C8",
          300: "#E4BC72",
          500: "#D98E2B",
          600: "#B5721E",
        },
        clay: {
          300: "#B98868",
          500: "#7A4B2A",
          700: "#4E2F19",
        },
        signal: {
          red: "#B23A2E",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
      backgroundImage: {
        contour:
          "radial-gradient(circle at 30% 20%, rgba(47,109,79,0.06) 0, transparent 45%), radial-gradient(circle at 80% 70%, rgba(217,142,43,0.05) 0, transparent 40%)",
      },
      keyframes: {
        "ring-fill": {
          from: { strokeDashoffset: "var(--ring-empty)" },
          to: { strokeDashoffset: "var(--ring-offset)" },
        },
        "step-pulse": {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "1" },
        },
        "slide-up": {
          from: { transform: "translateY(12px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        "ring-fill": "ring-fill 1.1s cubic-bezier(0.22,1,0.36,1) forwards",
        "step-pulse": "step-pulse 1.4s ease-in-out infinite",
        "slide-up": "slide-up 0.4s cubic-bezier(0.22,1,0.36,1) forwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
