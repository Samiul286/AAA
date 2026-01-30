/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ios: {
          blue: '#007AFF',
          lightBlue: '#5AC8FA',
          background: '#F2F2F7',
          secondaryBackground: '#FFFFFF',
          tertiaryBackground: '#FFFFFF',
          label: '#000000',
          secondaryLabel: '#3C3C43',
          tertiaryLabel: '#3C3C4399',
          separator: '#3C3C4349',
        }
      },
      fontFamily: {
        'sf': ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        'ios': '10px',
        'ios-lg': '14px',
        'ios-xl': '20px',
      },
      boxShadow: {
        'ios': '0 0 0 0.5px rgba(0, 0, 0, 0.04), 0 2px 4px rgba(0, 0, 0, 0.08)',
        'ios-lg': '0 0 0 0.5px rgba(0, 0, 0, 0.04), 0 8px 16px rgba(0, 0, 0, 0.12)',
      },
      animation: {
        'ios-bounce': 'ios-bounce 0.3s ease-in-out',
        'ios-fade-in': 'ios-fade-in 0.3s ease-out',
        'ios-slide-up': 'ios-slide-up 0.4s cubic-bezier(0.36, 0.66, 0.04, 1)',
      },
      keyframes: {
        'ios-bounce': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(0.95)' },
        },
        'ios-fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'ios-slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}