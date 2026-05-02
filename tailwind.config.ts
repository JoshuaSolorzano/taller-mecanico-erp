import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#007F92",
          hover: "#006274",
          light: "#0099B0",
          dark: "#005560",
        },
        secondary: {
          DEFAULT: "#EE8600",
          hover: "#D47700",
          light: "#FF9B1A",
          dark: "#C47000",
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      boxShadow: {
        'focus-primary': '0 0 0 3px rgba(0, 127, 146, 0.1)',
      },
    },
  },
  plugins: [],
};
export default config;
