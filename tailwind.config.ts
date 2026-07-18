import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        void: '#050506',
        signal: '#e8f0ff',
        portal: '#7db9ff',
      },
      letterSpacing: {
        widest2: '0.4em',
      },
    },
  },
  plugins: [],
};

export default config;
