'use client';

import { useEffect, useState } from 'react';
import { useSimpleTheme } from './theme/ThemeProvider';

const NAME_EN = 'KRUTI AGRAWAL';
const NAME_HI = 'कृति अग्रवाल';
const LOOP_MS = 2000;

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#projects', label: 'Featured Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#contact', label: 'Contact' },
];

export function Masthead() {
  const [showHindi, setShowHindi] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="flex min-h-screen w-full flex-col border-b border-rust/25">
      <div className="flex w-full items-center justify-between px-4 py-5 font-rajdhani text-[0.6rem] uppercase tracking-[0.3em] text-brown/50 dark:text-beige/50 sm:px-8 sm:text-[0.65rem] lg:px-12">
        <span>Pune, India — Portfolio Edition</span>
        <ThemeToggle />
      </div>

      {/* Name fills the top half of the hero, full viewport width. */}
      <div className="flex h-[38vh] w-full items-center justify-center px-3 sm:h-[48vh] sm:px-6">
        <h1 className="relative h-full w-full" aria-label="Kruti Agrawal">
          <span
            className="absolute inset-0 flex items-center justify-center text-center font-rajdhani text-[clamp(3.75rem,19vw,13rem)] font-bold leading-[0.85] tracking-[0.01em] text-rust transition-all duration-500"
            style={{
              opacity: showHindi ? 0 : 1,
              transform: showHindi ? 'translateY(-10px)' : 'translateY(0)',
            }}
            aria-hidden={showHindi}
          >
            {NAME_EN}
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center text-center font-rajdhani text-[clamp(3.75rem,19vw,13rem)] font-bold leading-[1] text-rust transition-all duration-500"
            style={{
              opacity: showHindi ? 1 : 0,
              transform: showHindi ? 'translateY(0)' : 'translateY(10px)',
            }}
            aria-hidden={!showHindi}
          >
            {NAME_HI}
          </span>
        </h1>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-10 text-center sm:px-8 lg:px-12">
        <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.4em] text-brown/60 dark:text-beige/60 sm:text-sm">
          AI Developer
        </p>

        <div className="flex w-full max-w-xs flex-col items-center gap-1">
          <div className="h-[3px] w-full bg-rust" />
          <div className="h-px w-full bg-rust/50" />
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-x-10">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative font-rajdhani text-xs font-semibold uppercase tracking-[0.25em] text-brown/70 transition-colors duration-300 hover:text-rust dark:text-beige/70 dark:hover:text-rust"
            >
              {item.label}
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-rust transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useSimpleTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-rust/30 text-rust transition-colors duration-300 hover:border-rust hover:bg-rust/10"
    >
      {isDark ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path
            d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
