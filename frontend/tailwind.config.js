/** @type {import('tailwindcss').Config} */
// [COMPLETE] WhatsApp Web color palette as Tailwind tokens.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wa: {
          green: '#00a884',        // primary accent / send button
          'green-dark': '#008069', // headers (light theme)
          teal: '#005c4b',         // outgoing bubble (dark)
          panel: '#111b21',        // app background (dark)
          'panel-header': '#202c33',
          'panel-input': '#2a3942',
          incoming: '#202c33',     // incoming bubble (dark)
          outgoing: '#005c4b',     // outgoing bubble (dark)
          text: '#e9edef',
          'text-secondary': '#8696a0',
          divider: '#222d34',
          hover: '#202c33',
          active: '#2a3942',
          tick: '#53bdeb',         // blue read tick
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
      },
      animation: {
        'message-in': 'message-in 0.18s ease-out',
        'typing-dot': 'typing-dot 1.2s infinite',
      },
    },
  },
  plugins: [],
}
