/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        sidebar: 'var(--color-sidebar)',
        'sidebar-border': '#1e2130',
        'bank-bg':        'var(--color-bank-bg)',
        'bank-surface':   'var(--color-bank-surface)',
        'bank-surface-2': 'var(--color-bank-surface-2)',
        'bank-border':    'var(--color-bank-border)',
        'bank-text':      'var(--color-bank-text)',
        'bank-muted':     'var(--color-bank-muted)',
        surface: 'var(--color-surface)',
        'surface-2': 'var(--color-surface-2)',
        'surface-3': 'var(--color-surface-3)',
        border: 'var(--color-border)',
        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        'text-muted': 'var(--color-text-muted)',
        accent: '#6366f1',
        'accent-hover': '#818cf8',
        success: '#10b981',
        danger: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6',
      },
    },
  },
  plugins: [],
}
