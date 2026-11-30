/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        soc: {
          bg: '#0a0d14',
          card: '#111726',
          cardHover: '#161f33',
          border: '#1f2a40',
          borderLight: '#2a3a59',
          accent: '#06b6d4',      // cyan
          accentHover: '#0891b2',
          danger: '#ef4444',      // red
          warning: '#f59e0b',     // amber
          success: '#10b981',     // emerald
          info: '#3b82f6',        // blue
          muted: '#8899b5',
          text: '#f1f5f9'
        }
      }
    },
  },
  plugins: [],
}
