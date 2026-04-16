import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        "panel-strong": "rgb(var(--color-panel-strong) / <alpha-value>)",
        "panel-muted": "rgb(var(--color-panel-muted) / <alpha-value>)",
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        border: {
          DEFAULT: "rgb(var(--color-border) / <alpha-value>)",
          strong: "rgb(var(--color-border-strong) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--color-accent) / <alpha-value>)",
          soft: "rgb(var(--color-accent-soft) / <alpha-value>)",
          foreground: "rgb(var(--color-accent-foreground) / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(var(--color-success) / <alpha-value>)",
          foreground:
            "rgb(var(--color-success-foreground) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--color-danger) / <alpha-value>)",
          foreground:
            "rgb(var(--color-danger-foreground) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "rgb(var(--color-warning) / <alpha-value>)",
          foreground:
            "rgb(var(--color-warning-foreground) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "var(--shadow-soft)",
        panel: "var(--shadow-panel)",
        glow: "var(--shadow-glow)",
      },
      borderRadius: {
        "2xl": "1.5rem",
        "3xl": "1.75rem",
        "4xl": "2rem",
      },
      backgroundImage: {
        "hero-grid":
          "linear-gradient(135deg, rgba(123,255,91,0.14), transparent 32%), radial-gradient(circle at top right, rgba(59,255,170,0.12), transparent 28%)",
        "cyber-grid":
          "linear-gradient(rgba(123,255,91,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(123,255,91,0.08) 1px, transparent 1px)",
        "noise-glow":
          "radial-gradient(circle at 10% 10%, rgba(123,255,91,0.22), transparent 32%), radial-gradient(circle at 82% 4%, rgba(59,255,170,0.16), transparent 26%), radial-gradient(circle at 50% 100%, rgba(123,255,91,0.1), transparent 34%)",
      },
      fontFamily: {
        sans: ["var(--font-body)", "sans-serif"],
        display: ["var(--font-display)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
