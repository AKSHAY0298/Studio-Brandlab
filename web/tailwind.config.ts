import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#FAFAFA',
        surface: '#FFFFFF',
        'surface-low': '#F4F4F5',
        primary: '#0B0B0F',
        'on-primary': '#FFFFFF',
        muted: '#6B6B76',
        subtle: '#9B9BA3',
        accent: '#4F46E5',
        'accent-soft': 'rgba(79,70,229,0.10)',
        success: '#10B981',
        danger: '#DC2626',
        line: 'rgba(15,15,20,0.07)',
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '8px',
        xl: '10px',
        '2xl': '14px',
        full: '9999px',
      },
      spacing: {
        xs: '4px',
        base: '8px',
        sm: '12px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        xxl: '48px',
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'monospace'],
      },
      fontSize: {
        micro: ['12px', { lineHeight: '1', letterSpacing: '0.05em', fontWeight: '500' }],
        small: ['13px', { lineHeight: '1.5', fontWeight: '450' }],
        body: ['15px', { lineHeight: '1.6', fontWeight: '450' }],
        mono: ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        h2: ['18px', { lineHeight: '1.4', letterSpacing: '-0.01em', fontWeight: '600' }],
        h1: ['24px', { lineHeight: '1.3', letterSpacing: '-0.02em', fontWeight: '600' }],
        display: ['34px', { lineHeight: '1.15', letterSpacing: '-0.025em', fontWeight: '600' }],
        hero: ['62px', { lineHeight: '1.04', letterSpacing: '-0.035em', fontWeight: '600' }],
      },
    },
  },
  plugins: [],
} satisfies Config
