/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          50: '#FAFAFC',
          100: '#F5F5F7',
          200: '#E6E6EA',
          300: '#D4D4DC',
          400: '#A1A1AA',
          500: '#71717A',
          600: '#52525B',
          700: '#27272A',
          800: '#181B22',
          900: '#111318',
          950: '#090A0D',
        },
        brass: {
          300: '#E2C078',
          400: '#C9A45C',
          500: '#B08A3E',
          600: '#8A651D',
          700: '#705014',
        },
        brand: {
          50: '#FAFAFB',
          100: '#F5F5F7',
          200: '#E6E6EA',
          300: '#D4D4DC',
          400: '#A1A1AA',
          500: '#71717A',
          600: '#52525B',
          700: '#27272A',
          800: '#181B22',
          900: '#111318',
          950: '#090A0D',
        },
        traffic: {
          free: '#15803D',
          moderate: '#B08A3E',
          heavy: '#C2410C',
          severe: '#BE123C',
        },
        surface: {
          bg: '#F5F5F7',
          card: '#FFFFFF',
          sidebar: '#FFFFFF',
          border: '#E6E6EA',
          subtle: '#FAFAFB',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(17, 19, 24, 0.04)',
        'premium': '0 8px 24px -4px rgba(17, 19, 24, 0.07), 0 2px 6px -2px rgba(17, 19, 24, 0.03)',
        'float': '0 18px 36px -10px rgba(17, 19, 24, 0.16), 0 2px 6px rgba(196, 160, 90, 0.08)',
        'glow-noir': '0 0 20px rgba(17, 19, 24, 0.16)',
        'glow-brass': '0 0 20px rgba(196, 160, 90, 0.18)',
        'glow-blue': '0 0 20px rgba(39, 39, 42, 0.12)',
        'glow-red': '0 0 20px rgba(190, 18, 60, 0.15)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow': 'ping 2.5s cubic-bezier(0, 0, 0.2, 1) infinite',
      }
    },
  },
  plugins: [],
}
