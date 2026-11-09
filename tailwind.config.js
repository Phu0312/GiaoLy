/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pastel: {
          blue: '#BDE7FF',
          pink: '#FFD6E7',
          yellow: '#FFF1B8',
          green: '#CFF5D2',
          purple: '#E5D5FF',
          cream: '#FFFDF7',
        },
        faith: {
          primary: '#3B82F6',
          secondary: '#EC4899',
          accent: '#F59E0B',
          success: '#10B981',
          purple: '#8B5CF6',
          text: '#1E293B',
        }
      },
      fontFamily: {
        sans: ['"Nunito"', '"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Nunito"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'cute': '0 6px 0 0 rgba(0, 0, 0, 0.08)',
        'cute-lg': '0 10px 25px -5px rgba(59, 130, 246, 0.15), 0 8px 10px -6px rgba(59, 130, 246, 0.1)',
        'card-blue': '0 6px 0 0 #7CC4FA',
        'card-pink': '0 6px 0 0 #F9A8D4',
        'card-yellow': '0 6px 0 0 #FCD34D',
        'card-purple': '0 6px 0 0 #C4B5FD',
        'card-green': '0 6px 0 0 #6EE7B7',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        }
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        'float-slow': 'float 6s ease-in-out infinite',
        wiggle: 'wiggle 2.5s ease-in-out infinite',
        shake: 'shake 0.5s ease-in-out',
      }
    },
  },
  plugins: [],
}
