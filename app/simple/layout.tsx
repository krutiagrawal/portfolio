import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { Rajdhani, Source_Serif_4 } from 'next/font/google';
import { SCROLL_ROOT_ID } from '@/simple/scrollAnim';

// Override the root layout's zoom-disabled viewport (needed for the fixed 3D
// experience) — a scrolling, text-heavy page should allow normal pinch-zoom.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

const rajdhani = Rajdhani({
  subsets: ['latin', 'devanagari'],
  weight: ['500', '600', '700'],
  variable: '--font-rajdhani',
  display: 'swap',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

// Applies the persisted (or OS-default) theme to <html> before first paint,
// so light/dark never flashes the wrong way on load.
const THEME_INIT_SCRIPT = `(function(){try{var k='simple-portfolio-theme';var stored=localStorage.getItem(k);var dark=stored?stored==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',dark);}catch(e){}})();`;

export default function SimpleLayout({ children }: { children: ReactNode }) {
  // The root layout's <body> is `overflow: hidden` (the immersive experience
  // owns its own camera, not page scroll). This wrapper becomes its own
  // fixed, independently-scrolling surface so the Simple Portfolio scrolls
  // normally regardless, and also covers the void-black body background with
  // the light/dark beige<->brown surface.
  return (
    <div
      id={SCROLL_ROOT_ID}
      className={`${rajdhani.variable} ${sourceSerif.variable} fixed inset-0 overflow-y-auto overscroll-y-contain bg-beige font-serif text-brown transition-colors duration-500 dark:bg-brown dark:text-beige`}
    >
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      {children}
    </div>
  );
}
