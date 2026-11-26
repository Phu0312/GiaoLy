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
        canvas: '#FFF9EE',
        surface: '#FFFCF7',
        border: '#E5D5BE',
        storybook: {
          cream: '#FFF9EE',
          paper: '#F5E9D5',
          surface: '#FFFCF7',
          brown: '#5B4636',
          brownHover: '#463528',
          ink: '#3D2C1E',
          muted: '#7A6352',
          border: '#E5D5BE',
          gold: '#C7A46A',
          goldDark: '#9A7438',
          blue: '#B9DDEB',
          sage: '#C7D9B7',
          pink: '#EFCBD1',
          butter: '#F5DE9B',
          success: '#3B6E45',
          warning: '#9A631A',
          error: '#A63434',
        },
        brand: {
          primary: '#5B4636',
          hover: '#463528',
          subtle: '#F5E9D5',
          secondary: '#3D2C1E',
        },
        pastel: {
          blue: '#B9DDEB',
          pink: '#EFCBD1',
          yellow: '#F5DE9B',
          green: '#C7D9B7',
          purple: '#EAE2F6',
          cream: '#FFF9EE',
        },
        faith: {
          primary: '#5B4636',
          secondary: '#C7A46A',
          accent: '#9A7438',
          success: '#3B6E45',
          purple: '#6B5288',
          text: '#3D2C1E',
        }
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Lora"', 'Georgia', '"Times New Roman"', 'serif'],
        display: ['"Lora"', 'Georgia', 'serif'],
      },
      boxShadow: {
        'storybook': '0 2px 10px -2px rgba(91, 70, 54, 0.08), 0 1px 3px -1px rgba(91, 70, 54, 0.05)',
        'storybook-lg': '0 14px 30px -8px rgba(91, 70, 54, 0.14), 0 4px 10px -4px rgba(91, 70, 54, 0.06)',
        'cute': '0 2px 8px -2px rgba(91, 70, 54, 0.08)',
        'cute-lg': '0 12px 26px -6px rgba(91, 70, 54, 0.12)',
      },
      borderRadius: {
        '3xl': '1.25rem',
        '4xl': '1.5rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-1.2deg)' },
          '50%': { transform: 'rotate(1.2deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-5px)' },
          '40%, 80%': { transform: 'translateX(5px)' },
        }
      },
      animation: {
        float: 'float 4.5s ease-in-out infinite',
        'float-slow': 'float 6.5s ease-in-out infinite',
        wiggle: 'wiggle 2.8s ease-in-out infinite',
        shake: 'shake 0.45s ease-in-out',
      }
    },
  },
  plugins: [],
}
