'use client';

import { useEffect, useState } from 'react';
import { useSimpleTheme } from './theme/ThemeProvider';
import { SCROLL_ROOT_ID } from './scrollAnim';

const NAV = [
  { id: 'about', href: '#about', label: 'About' },
  { id: 'projects', href: '#projects', label: 'Featured Work' },
  { id: 'experience', href: '#experience', label: 'Experience' },
  { id: 'contact', href: '#contact', label: 'Contact' },
];

/**
 * Persistent top bar — replaces the hero's old static "Vol. I · No. 01 ·
 * Pune Edition" utility row with the section nav, and lives as its own
 * sibling ahead of <Masthead/> rather than inside it: the hero header is
 * `overflow-hidden` (needed for its own clipping/pin tricks), which would
 * clip a sticky descendant the moment the hero scrolls past, killing the
 * "stays visible the whole page" point of putting it here at all.
 */
export function TopNav() {
  const [active, setActive] = useState<string | null>(null);
  const [dateline, setDateline] = useState('');

  // Client-only for the same reason as Masthead's own dateline: server and
  // browser clocks can disagree on the calendar date across timezones.
  useEffect(() => {
    setDateline(
      new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    );
  }, []);

  // Scroll-spy: whichever nav section currently occupies the viewport's
  // center band is "active". Watches the real scroll container (Lenis's
  // wrapper), not the window, since the page doesn't use window scroll.
  useEffect(() => {
    const root = document.getElementById(SCROLL_ROOT_ID);
    const sections = NAV.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { root, rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rust/25 bg-beige px-4 py-4 font-rajdhani text-[0.6rem] uppercase tracking-[0.3em] text-brown/50 dark:bg-brown dark:text-beige/50 sm:px-8 sm:text-[0.65rem] lg:px-12">
      <span className="order-1 hidden sm:block">{dateline}</span>

      <nav className="order-2 flex flex-1 flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:gap-x-6">
        {NAV.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={active === item.id ? 'true' : undefined}
            className={`transition-colors duration-300 hover:text-rust ${
              active === item.id ? 'text-rust' : ''
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <span className="order-3">
        <ThemeToggle />
      </span>
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useSimpleTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-rust/30 text-rust transition-colors duration-300 hover:border-rust hover:bg-rust/10"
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
