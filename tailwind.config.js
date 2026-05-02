/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        steam: {
          950: '#0a0603',
          900: '#150c05',
          800: '#1f1208',
          700: '#2e1b0c',
          600: '#4a2c14',
          500: '#6b4020',
        },
        brass: {
          950: '#2a1e04',
          900: '#3d2c06',
          800: '#5c4008',
          700: '#7a560a',
          600: '#956c0c',
          500: '#b8860b',
          400: '#d4a017',
          300: '#e8c040',
          200: '#f0d070',
          100: '#f8e8a0',
        },
        copper: {
          DEFAULT: '#b87333',
          dark: '#8b5a2b',
          light: '#cd9a52',
        },
        cream: '#e8d5b0',
        parchment: '#c4a870',
        muted: '#7a6040',
      },
    },
  },
  plugins: [],
};
