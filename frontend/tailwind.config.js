/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        darkBg: '#070B14',
        darkCard: '#111827',
        darkBorder: '#1E293B',
        brandGreen: '#10B981',
        brandRed: '#EF4444',
        brandBlue: '#3B82F6',
        brandIndigo: '#6366F1',
        brandCyan: '#06B6D4',
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}

