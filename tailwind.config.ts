import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F8F7F4",
        surface: "#FFFFFF",
        hairline: "#E2E0D8",
        ink: "#18181B",
        muted: "#52525B",
        navy: "#1E3A5F",
        amberflag: "#D97706",
        okgreen: "#15803D",
        errred: "#B91C1C"
      },
      fontFamily: {
        sans: ["var(--font-be-vietnam)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"]
      }
    }
  },
  plugins: []
};
export default config;
