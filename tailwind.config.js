/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#0b1726',
        surface: '#112036',
        raised: '#172a44',
        line: 'rgba(255,255,255,0.08)',
        sky: { DEFAULT: '#4fb3e8', soft: 'rgba(79,179,232,0.14)' },
        flame: { DEFAULT: '#ff7a1a', soft: 'rgba(255,122,26,0.14)' },
        gain: { DEFAULT: '#34d399', soft: 'rgba(52,211,153,0.14)' },
        loss: { DEFAULT: '#f87171', soft: 'rgba(248,113,113,0.14)' },
        warn: { DEFAULT: '#fbbf24', soft: 'rgba(251,191,36,0.14)' },
        mute: '#8ea3bd',
      },
      fontFamily: {
        display: ['Outfit', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        rise: { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'none' } },
        sheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        pop: { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        fadeIn: 'fadeIn .2s ease-out',
        rise: 'rise .35s cubic-bezier(.2,.8,.2,1) both',
        sheet: 'sheet .3s cubic-bezier(.2,.8,.2,1)',
        pop: 'pop .2s ease-out',
        shimmer: 'shimmer 1.4s infinite',
      },
    },
  },
  plugins: [],
}
