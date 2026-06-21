/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        },
        board: {
          dark: '#0d3320',
          medium: '#1a4028',
          light: '#2d5a3d',
        },
        team: {
          red: '#c41e3a',
          blue: '#1e40af',
        }
      },
      fontFamily: {
        display: ['"ZCOOL KuaiLe"', 'sans-serif'],
        body: ['"Noto Sans SC"', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'confetti': 'confetti-fall 3s ease-out forwards',
      },
      boxShadow: {
        'gold': '0 0 20px rgba(212, 175, 55, 0.5)',
        'piece': '0 4px 6px rgba(0,0,0,0.4), inset 0 2px 4px rgba(255,255,255,0.1)',
      }
    },
  },
  plugins: [],
};
