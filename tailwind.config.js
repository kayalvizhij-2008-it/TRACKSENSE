/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080D0A',
        'bg-2': '#0D1711',
        forest: '#14271C',
        panel: '#193526',
        emerald: '#20C982',
        'emerald-bright': '#42E6A0',
        'green-soft': '#91D9B2',
        champagne: '#C6AD78',
        ivory: '#F3F3EA',
        muted: '#A0AAA1',
        amber: '#EBA43B',
        critical: '#EA514A',
      },
      fontFamily: {
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        panel: '0 18px 50px rgba(0, 0, 0, 0.45)',
        glow: '0 0 24px rgba(32, 201, 130, 0.25)',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '0.35', transform: 'scale(0.85)' },
          '50%': { opacity: '1', transform: 'scale(1.15)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'drift-up': {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'pulse-dot': 'pulse-dot 1.8s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        'drift-up': 'drift-up 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};
