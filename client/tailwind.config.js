/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        board: {
          bg: "#0f0f13",
          column: "#16161d",
          card: "#1e1e28",
          border: "#2a2a3a",
          hover: "#25253a",
        },
        priority: {
          low: "#6b7280",
          medium: "#3b82f6",
          high: "#f59e0b",
          urgent: "#ef4444",
        },
      },
    },
  },
  plugins: [],
};
