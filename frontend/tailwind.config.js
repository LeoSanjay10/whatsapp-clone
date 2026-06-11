/** @type {import('tailwindcss').Config} */
// Colors use CSS custom properties so dark/light themes work without rebuilding.
// Defined as space-separated RGB triplets so Tailwind opacity modifiers
// (bg-wa-green/20) keep working: rgb(var(--c-wa-green) / 0.2)
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wa: {
          green:            'rgb(var(--c-wa-green) / <alpha-value>)',
          'green-dark':     'rgb(var(--c-wa-green-dark) / <alpha-value>)',
          panel:            'rgb(var(--c-wa-panel) / <alpha-value>)',
          'panel-header':   'rgb(var(--c-wa-panel-header) / <alpha-value>)',
          'panel-input':    'rgb(var(--c-wa-panel-input) / <alpha-value>)',
          incoming:         'rgb(var(--c-wa-incoming) / <alpha-value>)',
          outgoing:         'rgb(var(--c-wa-outgoing) / <alpha-value>)',
          text:             'rgb(var(--c-wa-text) / <alpha-value>)',
          'text-secondary': 'rgb(var(--c-wa-text-secondary) / <alpha-value>)',
          divider:          'rgb(var(--c-wa-divider) / <alpha-value>)',
          hover:            'rgb(var(--c-wa-hover) / <alpha-value>)',
          active:           'rgb(var(--c-wa-active) / <alpha-value>)',
          tick:             'rgb(var(--c-wa-tick) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Segoe UI', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      keyframes: {
        'message-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'typing-dot': {
          '0%, 60%, 100%': { transform: 'translateY(0)', opacity: '0.4' },
          '30%': { transform: 'translateY(-4px)', opacity: '1' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(1.4)', opacity: '0' },
        },
      },
      animation: {
        'message-in': 'message-in 0.18s ease-out',
        'typing-dot': 'typing-dot 1.2s infinite',
        'pulse-ring': 'pulse-ring 1.5s ease-out infinite',
      },
    },
  },
  plugins: [],
}
