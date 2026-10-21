/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0A0E14',
          900: '#0E141C',
          850: '#121925',
          800: '#161E2A',
          750: '#1B2330',
          700: '#212B3A',
          600: '#2A3647',
          500: '#3A4858',
        },
        jade: {
          50: '#E6FAF1',
          100: '#C7F2E0',
          200: '#92E6C4',
          300: '#5BD6A6',
          400: '#34C98D',
          500: '#18B978',
          600: '#0E9A64',
          700: '#0B7B52',
          800: '#0A5C3E',
          900: '#084A33',
        },
        ember: {
          400: '#FF9D6E',
          500: '#FF7A45',
          600: '#E85F2A',
        },
        sky2: {
          400: '#7FC4FF',
          500: '#4FA3F7',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        display: ['"Clash Display"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px -6px rgba(52,201,141,0.45)',
        'glow-sky': '0 0 24px -6px rgba(79,163,247,0.4)',
        card: '0 10px 30px -12px rgba(0,0,0,0.6)',
        'inner-line': 'inset 0 1px 0 0 rgba(255,255,255,0.04)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out both',
        'slide-up': 'slideUp 0.45s cubic-bezier(0.22,1,0.36,1) both',
        'pulse-ring': 'pulseRing 2s ease-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(52,201,141,0.5)' },
          '70%': { boxShadow: '0 0 0 10px rgba(52,201,141,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(52,201,141,0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
