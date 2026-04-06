/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body:    ['DM Sans', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      keyframes: {
        scan: {
          '0%':   { top: '-10%' },
          '100%': { top: '110%' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%':     { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        scan:       'scan 2s linear infinite',
        float:      'float 6s ease-in-out infinite',
        'pulse-slow':'pulse 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
