/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
      },
      colors: {
        canvas: 'var(--pt-bg-canvas)',
        surface: 'var(--pt-bg-surface)',
        elevated: 'var(--pt-bg-elevated)',
        subtle: 'var(--pt-border-subtle)',
        strong: 'var(--pt-border-strong)',
        brand: {
          DEFAULT: 'var(--pt-brand-primary)',
          hover: 'var(--pt-brand-hover)',
          soft: 'var(--pt-brand-soft)'
        },
        status: {
          healthy: '#10B981',
          warning: '#F59E0B',
          critical: '#EF4444',
          drift: '#8B5CF6',
          maintenance: '#06B6D4',
          offline: '#64748B'
        }
      }
    }
  },
  plugins: []
};
