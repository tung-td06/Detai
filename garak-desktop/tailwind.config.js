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
        cyber: {
          bg: '#0a0b10',
          card: 'rgba(16, 18, 27, 0.65)',
          border: 'rgba(255, 255, 255, 0.08)',
          neonCyan: '#00f3ff',
          neonGreen: '#39ff14',
          neonRed: '#ff0055',
          neonPurple: '#d600ff',
          neonYellow: '#ffea00',
        }
      },
      fontFamily: {
        mono: ['Fira Code', 'Courier New', 'Courier', 'monospace'],
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-cyan': '0 0 10px rgba(0, 243, 255, 0.25), 0 0 2px rgba(0, 243, 255, 0.4)',
        'neon-green': '0 0 10px rgba(57, 255, 20, 0.25), 0 0 2px rgba(57, 255, 20, 0.4)',
        'neon-red': '0 0 10px rgba(255, 0, 85, 0.25), 0 0 2px rgba(255, 0, 85, 0.4)',
        'neon-purple': '0 0 10px rgba(214, 0, 255, 0.25), 0 0 2px rgba(214, 0, 255, 0.4)',
      }
    },
  },
  plugins: [],
}
