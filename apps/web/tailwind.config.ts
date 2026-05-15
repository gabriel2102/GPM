import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0f0f14",
        surface: "#15151c",
        "surface-strong": "#1a1a22",
        brand: {
          DEFAULT: "#ec5b13",
          soft: "#f47b3c",
        },
        success: {
          DEFAULT: "#2ecc71",
          soft: "#56d88c",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
