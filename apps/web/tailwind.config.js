/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Surfaces */
        dark:     'var(--dark)',
        charcoal: 'var(--charcoal)',
        mid:      'var(--mid)',
        surface:  'var(--surface)',
        /* Borders / Text */
        border:   'var(--border)',
        muted:    'var(--muted)',
        pale:     'var(--pale)',
        white:    'var(--white)',
        /* Branding */
        coral:    'var(--coral)',
        accent:   'var(--coral)',   /* alias */
        /* Risk */
        blood:    'var(--risk-red)',
        warn:     'var(--risk-yellow)',
        teal:     'var(--risk-green)',
        /* Legacy */
        rust:     'var(--rust)',
      },
      fontFamily: {
        bebas:     ['"Bebas Neue"', 'sans-serif'],
        syne:      ['"Syne"', 'sans-serif'],
        mono:      ['"IBM Plex Mono"', 'monospace'],
        jetbrains: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'fade-up':    'fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in':   'slideIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        'shimmer':    'shimmer 1.5s infinite',
        'live-pulse': 'livePulse 2s ease-in-out infinite',
        'spin-slow':  'spin 3s linear infinite',
      },
      borderRadius: {
        DEFAULT: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        '3xl': '0px',
        full: '9999px',   /* keep full for dots/avatars */
      },
      boxShadow: {
        'coral':   '0 4px 20px rgba(255,107,74,0.25)',
        'red':     '0 4px 20px rgba(239,68,68,0.25)',
        'green':   '0 4px 20px rgba(52,211,153,0.2)',
        'glow-sm': '0 0 12px rgba(255,255,255,0.04)',
      },
    },
  },
  plugins: [],
}
