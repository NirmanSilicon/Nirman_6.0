/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#166534',
          secondary: '#22C55E',
          accent: '#FACC15',
          bg: '#F8FAF7',
          text: '#1F2937',
          darkBg: '#0E1511',
          darkCard: '#17221B',
          darkBorder: '#26382D'
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans',
          'Noto Sans Devanagari',
          'Noto Sans Oriya',
          'Nirmala UI',
          'Kalinga',
          'system-ui',
          '-apple-system',
          'sans-serif'
        ]
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        bounceDot: {
          '0%, 80%, 100%': { transform: 'translateY(0)', opacity: '0.45' },
          '40%': { transform: 'translateY(-4px)', opacity: '1' }
        }
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fadeIn 0.28s ease-out both',
        'bounce-dot': 'bounceDot 1.2s infinite ease-in-out'
      }
    }
  },
  plugins: []
};
