/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#080F1B",
          secondary: "#13283D",
          card: "rgba(19, 40, 61, 0.45)",
          cardHover: "rgba(25, 52, 79, 0.65)"
        },
        accent: {
          cyan: "#38D6E8",
          purple: "#8B5CF6"
        },
        status: {
          normal: "#61E7AD",
          warning: "#F5B95E",
          critical: "#FB7A82"
        },
        text: {
          primary: "#F1F5F9",
          secondary: "#94A3B8",
          muted: "#64748B"
        }
      },
      fontFamily: {
        heading: ["'Space Grotesk'", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"]
      },
      boxShadow: {
        glow: "0 0 20px -3px rgba(56, 214, 232, 0.25)",
        warningGlow: "0 0 25px -3px rgba(245, 185, 94, 0.35)",
        criticalGlow: "0 0 25px -3px rgba(251, 122, 130, 0.45)"
      }
    },
  },
  plugins: [],
}
