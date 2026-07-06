/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core dark palette
        'game-gold': '#FFD700',
        'game-gold-dim': '#B8960C',
        'game-dark': '#1a1a2e',
        'game-darker': '#0f0f1a',
        'game-panel': '#16213e',
        'game-accent': '#4f46e5',
        'game-correct': '#22c55e',
        'game-wrong': '#ef4444',
        'game-neutral': '#6b7280',
        'game-highlight': '#facc15',
        // Kahoot-inspired vibrant palette
        'game-purple': '#8b5cf6',
        'game-purple-dark': '#6d28d9',
        'game-blue': '#2563eb',
        'game-red': '#dc2626',
        'game-amber': '#d97706',
        'game-green': '#16a34a',
        // Answer button colors (A/B/C/D)
        'ans-a': '#dc2626',   // red
        'ans-b': '#2563eb',   // blue
        'ans-c': '#d97706',   // amber
        'ans-d': '#16a34a',   // green
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Cinzel', 'Georgia', 'serif'],
      },
      backgroundImage: {
        'game-gradient': 'linear-gradient(135deg, #1a0533 0%, #16213e 50%, #0d1b4f 100%)',
      },
      animation: {
        'pulse-gold': 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'countdown': 'countdown 1s linear forwards',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'float-up': 'floatUp 2s ease-out forwards',
        'pop-in': 'popIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'bounce-in': 'bounceIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        floatUp: {
          '0%': { transform: 'translateY(0) scale(1)', opacity: '1' },
          '75%': { opacity: '1' },
          '100%': { transform: 'translateY(-160px) scale(0.6)', opacity: '0' },
        },
        popIn: {
          '0%': { transform: 'scale(0.7)', opacity: '0' },
          '65%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.8) translateY(10px)', opacity: '0' },
          '60%': { transform: 'scale(1.05) translateY(-5px)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      screens: {
        xs: '390px',
      },
    },
  },
  plugins: [],
}
