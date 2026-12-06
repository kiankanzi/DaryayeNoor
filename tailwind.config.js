/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Plum from the clinic logo (#7A238C is brand-700)
        brand: {
          50: '#fbf6fd', 100: '#f5eafa', 200: '#ead3f3', 300: '#d9b0e6', 400: '#c183d6',
          500: '#a24fbd', 600: '#8a2fa0', 700: '#7a238c', 800: '#621c71', 900: '#4d175a', 950: '#2f0a38',
        },
        // Gold from the clinic logo (#E0C189 is gold-300), used sparingly as an accent
        gold: {
          50: '#fdf9f1', 100: '#f9f0dd', 200: '#f1e0bd', 300: '#e0c189', 400: '#d4a965',
          500: '#c08f45', 600: '#a57336', 700: '#845a2e', 800: '#6c4a2a', 900: '#5a3e26',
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
        soft: '0 1px 2px rgb(47 10 56 / 0.04), 0 8px 24px -8px rgb(47 10 56 / 0.10)',
        glow: '0 10px 30px -10px rgb(122 35 140 / 0.55)',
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
