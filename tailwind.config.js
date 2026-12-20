/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        titanium: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#243045',
          800: '#131823',
          900: '#0B0E14',
          950: '#07090D',
        },
        ice: {
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7',
          700: '#0369A1',
        },
        brand: {
          50: '#F8FAFC',
          100: '#E2E8F0',
          200: '#CBD5E1',
          300: '#94A3B8',
          400: '#64748B',
          500: '#38BDF8',
          600: '#0EA5E9',
          700: '#243045',
          800: '#131823',
          900: '#0B0E14',
          950: '#07090D',
        },
        traffic: {
          free: '#34D399',
          moderate: '#38BDF8',
          heavy: '#FBBF24',
          severe: '#FB7185',
        },
        surface: {
          bg: '#0B0E14',
          card: '#131823',
          sidebar: '#0F141E',
          border: '#1E293B',
          subtle: '#0F141E',
        }
      },
      fontFamily: {
        serif: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(0, 0, 0, 0.35)',
        'premium': '0 12px 32px -8px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(148, 163, 184, 0.12)',
        'float': '0 22px 48px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(56, 189, 248, 0.18)',
        'glow-ice': '0 0 24px rgba(56, 189, 248, 0.18)',
        'glow-emerald': '0 0 20px rgba(52, 211, 153, 0.16)',
        'glow-red': '0 0 20px rgba(251, 113, 133, 0.18)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow': 'ping 2.5s cubic-bezier(0, 0, 0.2, 1) infinite',
      }
    },
  },
  plugins: [],
}
