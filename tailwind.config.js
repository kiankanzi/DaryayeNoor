/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f6f3ff', 100: '#ede8ff', 200: '#ddd4ff', 300: '#c4b2ff', 400: '#a585fd',
          500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95', 950: '#2e1065',
        },
        ink: {
          50: '#f8f7fb', 100: '#f0eef6', 200: '#e3e0ec', 300: '#c9c4d8', 400: '#9d97b0',
          500: '#736d88', 600: '#565069', 700: '#403b51', 800: '#2a2638', 900: '#1b1826', 950: '#110f19',
        },
      },
      fontFamily: {
        sans: ['Vazirmatn', '"Inter Variable"', 'system-ui', 'sans-serif'],
        en: ['"Inter Variable"', 'Vazirmatn', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(46 16 101 / 0.04), 0 8px 24px -8px rgb(46 16 101 / 0.10)',
        glow: '0 10px 30px -10px rgb(124 58 237 / 0.55)',
      },
      borderRadius: { '4xl': '2rem' },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        pulse2: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
      },
      animation: { 'fade-up': 'fade-up .35s ease both', pulse2: 'pulse2 1.4s ease-in-out infinite' },
    },
  },
  plugins: [],
};
