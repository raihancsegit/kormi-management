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
        // Deep green-tinted dark surfaces derived from the official Awami League emblem
        obsidian: {
          950: '#03140f',
          900: '#061d16',
          800: '#0a271e',
          700: '#12392c',
          600: '#1d4d3d'
        },
        // Dark slate shades re-tinted toward emblem green (text shades 50-600 unchanged)
        slate: {
          700: '#24433a',
          800: '#12392c',
          900: '#0a271e',
          950: '#03140f'
        },
        // Emerald re-centred on official flag green #006A4E
        emerald: {
          50: '#e8f5ef',
          100: '#c6e8d8',
          200: '#93d3b6',
          300: '#5bbd93',
          400: '#22a577',
          500: '#0b8a63',
          600: '#006a4e',
          700: '#005a42',
          800: '#004a37',
          900: '#003d2d',
          950: '#00261c'
        },
        // Rose re-centred on official flag red #F42A41
        rose: {
          50: '#fff1f2',
          100: '#ffe0e3',
          200: '#ffc5cb',
          300: '#ff9aa5',
          400: '#fb5b6d',
          500: '#f42a41',
          600: '#da1b32',
          700: '#b81429',
          800: '#981426',
          900: '#7f1525',
          950: '#47050f'
        },
        // Official logo palette tokens
        al: {
          green: '#006A4E',
          'green-dark': '#004D38',
          'green-light': '#0B8A63',
          red: '#F42A41',
          'red-dark': '#C8102E',
          cream: '#F4FBF7'
        },
        brand: {
          emerald: '#0B8A63',
          cyan: '#06b6d4',
          rose: '#F42A41',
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
