
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./contexts/**/*.{js,ts,jsx,tsx}",
    "./data/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  safelist: [
    'bg-purple-500',
    'bg-rose-500',
    'bg-emerald-500',
    'bg-blue-500',
    'bg-amber-500',
    'bg-yellow-500',
    'border-t-purple-900',
    'border-t-rose-500',
    'border-t-emerald-600',
    'border-t-blue-800',
    'border-t-amber-700',
    'border-t-yellow-500'
  ],
  theme: {
    extend: {
      fontFamily: {
        // Updated font stack to use system fonts for better performance in China
        serif: ['"Noto Serif SC"', '"Songti SC"', '"SimSun"', '"Times New Roman"', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', '"Heiti SC"', 'sans-serif'],
      },
      colors: {
        mystic: {
          dark: '#1c1917', // stone-900
          purple: '#581c87', // purple-900
          gold: '#ca8a04', // yellow-600
        }
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 3s infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.8s ease-out forwards',
        'spin-slow': 'spin 12s linear infinite',
        'confetti-fall': 'confettiFall var(--confetti-duration, 2.8s) cubic-bezier(0.21, 0.61, 0.35, 1) forwards',
        'pop-in': 'popIn 520ms cubic-bezier(0.16, 1, 0.3, 1) both',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        confettiFall: {
          '0%': { transform: 'translate3d(0, -40px, 0) rotate(0deg)', opacity: '0' },
          '8%': { opacity: '1' },
          '100%': { transform: 'translate3d(0, 110vh, 0) rotate(720deg)', opacity: '0' },
        },
        popIn: {
          '0%': { transform: 'scale(0.82)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      }
    }
  },
  plugins: [],
}
