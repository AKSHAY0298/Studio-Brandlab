import type { Config } from 'tailwindcss'

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#6A4DFF',
        primaryDark: '#4B2BEE',
        accent: '#CDFF00',
        bgDark: '#0A0812',
        surfaceDark: '#18142A',
        surfaceDark2: '#221C3A',
        textPrimary: '#FFFFFF',
        textSecondary: '#A09CB9',
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.4)',
        glow: '0 0 20px rgba(106,77,255,0.3)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #6A4DFF, #4B2BEE)',
        'gradient-surface': 'linear-gradient(180deg, #18142A, #221C3A)',
      },
    },
  },
  plugins: [],
} satisfies Config
