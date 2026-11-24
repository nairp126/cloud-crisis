import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: {
          50: "#1A202C",
          100: "#141A24",
          200: "#0F141D",
          300: "#0B0F17",
          border: "#2D3748",
        },
        brand: {
          mint: "#10B981",
          amber: "#F59E0B",
          purple: "#8B5CF6",
          blue: "#3B82F6",
          magenta: "#EC4899",
        },
      },
      fontFamily: {
        sans: ["var(--font-ember)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-ember-mono)", "JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
