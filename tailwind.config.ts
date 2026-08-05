import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        rajdhani: ['var(--font-rajdhani)', 'sans-serif'],
        serif: ['var(--font-serif)', 'ui-serif', 'Georgia', 'serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
        futuristic: ['var(--font-futuristic)', 'sans-serif'],
        'hindi-display': ['var(--font-hindi-display)', 'cursive'],
      },
      colors: {
        void: '#050506',
        signal: '#e8f0ff',
        portal: '#7db9ff',
        beige: '#F3E7D3',
        brown: '#241A12',
        rust: '#B3502C',
        'rust-light': '#C96A3E',
      },
      letterSpacing: {
        widest2: '0.4em',
      },
    },
  },
  plugins: [],
};

export default config;
