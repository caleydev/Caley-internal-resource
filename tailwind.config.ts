import type { Config } from "tailwindcss";

/**
 * Caley Insurance brand palette, derived from the logo:
 *  - navy   (#15244C): primary text, header, nav, shield outline
 *  - blue   (#3389CE): accent — buttons, links, active states, the "C" mark
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        caley: {
          navy: "#15244C",
          "navy-light": "#22356B",
          blue: "#3389CE",
          "blue-light": "#5BA3DC",
          "blue-dark": "#2A6FA8",
          bg: "#F7F8FA",
          surface: "#FFFFFF",
          ink: "#0F1B38",
          muted: "#5B6677",
          border: "#E2E6EC",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
