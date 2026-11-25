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
        canvas: '#F8F7F4',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        brand: {
          primary: '#2563EB',
          hover: '#1D4ED8',
          subtle: '#EFF6FF',
          secondary: '#0F172A',
        },
        pastel: {
          blue: '#E0F2FE',
          pink: '#FCE7F3',
          yellow: '#FEF3C7',
          green: '#D1FAE5',
          purple: '#EDE9FE',
          cream: '#F8F7F4',
        },
        faith: {
          primary: '#2563EB',
          secondary: '#EC4899',
          accent: '#D97706',
          success: '#059669',
          purple: '#7C3AED',
          text: '#0F172A',
        }
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Nunito"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Be Vietnam Pro"', '"Nunito"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'cute': '0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px -1px rgba(15, 23, 42, 0.05)',
        'cute-lg': '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -6px rgba(15, 23, 42, 0.04)',
        'card-blue': '0 2px 6px 0 rgba(37, 99, 235, 0.12)',
        'card-pink': '0 2px 6px 0 rgba(219, 39, 119, 0.12)',
        'card-yellow': '0 2px 6px 0 rgba(217, 119, 6, 0.12)',
        'card-purple': '0 2px 6px 0 rgba(124, 58, 237, 0.12)',
        'card-green': '0 2px 6px 0 rgba(5, 150, 105, 0.14)',
      },
      borderRadius: {
        '3xl': '1.25rem',
        '4xl': '1.5rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-1.5deg)' },
          '50%': { transform: 'rotate(1.5deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-5px)' },
          '40%, 80%': { transform: 'translateX(5px)' },
        }
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        'float-slow': 'float 6s ease-in-out infinite',
        wiggle: 'wiggle 2.5s ease-in-out infinite',
        shake: 'shake 0.45s ease-in-out',
      }
    },
  },
  plugins: [],
}
