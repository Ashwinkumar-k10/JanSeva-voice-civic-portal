/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Tamil"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        canvas: "#F8F7F4",
        ink: "#111827",
        cobalt: "#0041CA",
        emeraldDPI: "#047857",
        amberDPI: "#B45309",
        crimsonDPI: "#B42318",
      },
    },
  },
  plugins: [],
};
