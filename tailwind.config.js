/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        emeraldLuxe: {
          50: '#EEF5F2',
          100: '#D8E8E1',
          200: '#B5D3C7',
          300: '#84B4A2',
          400: '#4F8B75',
          500: '#2E6A54',
          600: '#1C503E',
          700: '#143A2F',
          800: '#102820',
          900: '#0B1D17',
          950: '#07130F',
        },
        ivory: {
          50: '#FFFFFF',
          100: '#FCFBF8',
          200: '#F8F6F1',
          300: '#F4F1EA',
          400: '#E2DDD2',
          500: '#CFC7B6',
          600: '#B0A58F',
        },
        brass: {
          300: '#D9C08B',
          400: '#C4A05A',
          500: '#A47E3B',
          600: '#8E6B2D',
          700: '#7C5C22',
        },
        bordeaux: {
          50: '#F9ECEE',
          200: '#E6C2C8',
          600: '#8B1E2E',
          700: '#701624',
        },
        brand: {
          50: '#F4F1EA',
          100: '#ECE7DC',
          200: '#E2DDD2',
          300: '#CFC7B6',
          400: '#8A9690',
          500: '#5D6E67',
          600: '#4A5A53',
          700: '#35443E',
          800: '#143A2F',
          900: '#102820',
          950: '#0B1612',
        },
        traffic: {
          free: '#1C5E44',      // Royal Emerald
          moderate: '#8E6B2D',  // Antique Brass
          heavy: '#A8522E',     // Burnished Terracotta
          severe: '#8B1E2E',    // Bordeaux Crimson
        },
        surface: {
          bg: '#F8F6F1',
          card: '#FFFFFF',
          sidebar: '#FFFFFF',
          border: '#E2DDD2',
          subtle: '#F4F1EA',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(16, 40, 32, 0.05)',
        'premium': '0 8px 24px -4px rgba(16, 40, 32, 0.07), 0 2px 6px -2px rgba(16, 40, 32, 0.04)',
        'float': '0 16px 34px -8px rgba(16, 40, 32, 0.12), 0 2px 6px rgba(164, 126, 59, 0.08)',
        'glow-emerald': '0 0 20px rgba(16, 40, 32, 0.14)',
        'glow-brass': '0 0 20px rgba(164, 126, 59, 0.18)',
        'glow-blue': '0 0 20px rgba(20, 58, 47, 0.12)',
        'glow-red': '0 0 20px rgba(139, 30, 46, 0.15)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow': 'ping 2.5s cubic-bezier(0, 0, 0.2, 1) infinite',
      }
    },
  },
  plugins: [],
}
