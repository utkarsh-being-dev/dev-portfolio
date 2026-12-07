import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0F0D",
        panel: "#131813",
        ink: "#F3F5F1",
        "ink-dim": "#9AA69E",
        rule: "#242B25",
        pine: "#4C9174",
        "pine-bright": "#63B591",
        amber: "#DDA83F",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        grid: "linear-gradient(#242B25 1px, transparent 1px), linear-gradient(90deg, #242B25 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
export default config;
