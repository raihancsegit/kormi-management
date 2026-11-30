/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#080d1a',
          900: '#0b1122',
          800: '#0f172a',
          700: '#1e293b',
          600: '#334155'
        },
        brand: {
          emerald: '#10b981',
          cyan: '#06b6d4',
          rose: '#f43f5e',
          amber: '#f59e0b'
        }
      },
      fontFamily: {
        bangla: ['Anek Bangla', '-apple-system', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'Anek Bangla', '-apple-system', 'sans-serif']
      }
    },
  },
  plugins: [],
};
