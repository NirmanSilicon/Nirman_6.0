/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080d17',
        panel: '#0f172a',
        card: '#131d33',
      },
    },
  },
  plugins: [],
}

