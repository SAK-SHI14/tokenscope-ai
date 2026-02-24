/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
    theme: {
        extend: {
            colors: {
                // ── TokenScope Dark Pastel Palette ──────────────────────────
                bg: '#0B0F14',
                card: '#111827',
                border: '#1F2937',
                accent: '#7DD3FC',   // pastel blue
                purple: '#C4B5FD',   // pastel purple
                success: '#6EE7B7',   // pastel green
                warning: '#FCD34D',   // pastel yellow
                danger: '#FCA5A5',   // pastel red
                txprimary: '#E5E7EB',
                txmuted: '#9CA3AF',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
            boxShadow: {
                glow: '0 0 20px rgba(125, 211, 252, 0.15)',
                purple: '0 0 20px rgba(196, 181, 253, 0.15)',
                green: '0 0 20px rgba(110, 231, 183, 0.15)',
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'fade-in': 'fadeIn 0.4s ease-out',
                'slide-up': 'slideUp 0.4s ease-out',
            },
            keyframes: {
                fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
                slideUp: { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
            },
        },
    },
    plugins: [],
}
