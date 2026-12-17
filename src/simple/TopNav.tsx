'use client';

import { useEffect, useRef, useState } from 'react';
import { useSimpleTheme } from './theme/ThemeProvider';
import { SCROLL_ROOT_ID } from './scrollAnim';

const NAV = [
  { id: 'about', href: '#about', label: 'About' },
  { id: 'projects', href: '#projects', label: 'Featured Work' },
  { id: 'experience', href: '#experience', label: 'Experience' },
  { id: 'education', href: '#education', label: 'Education' },
  { id: 'skills', href: '#skills', label: 'Skills' },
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
  const barRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [dateline, setDateline] = useState('');

  // Exposes the bar's real rendered height (which varies as nav links wrap
  // to a second line on narrow widths) as a CSS var, so pinned sections can
  // reserve exactly that much space instead of guessing a fixed number.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const setVar = () => document.documentElement.style.setProperty('--nav-h', `${el.offsetHeight}px`);
    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    <div
      ref={barRef}
      className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-rust/25 bg-beige px-4 py-2.5 pr-14 font-rajdhani text-[0.7rem] uppercase tracking-[0.2em] text-brown/70 dark:bg-brown dark:text-beige/70 sm:gap-y-2 sm:px-8 sm:pr-16 sm:py-3.5 sm:text-[0.8rem] sm:tracking-[0.22em] lg:px-12 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:flex-nowrap xl:py-4 xl:pr-8 xl:text-[0.9rem] xl:tracking-[0.3em]"
    >
      {/* Below sm: the bar wraps into as many centered rows as the 6 links
          need (flex-wrap, no horizontal scroll) — all links stay reachable
          without a swipe, at the cost of --nav-h growing by a row. The theme
          toggle is pulled out of flow (absolute, top-right corner) so it
          never competes with the nav for a slot in that wrapped row, and
          `pr-14` on the bar reserves room so the top wrapped line can't run
          under it. At sm and up: back to the original grid (dateline | nav |
          toggle) on a single fixed-height line — there's room there for
          everything on one row, so the toggle returns to a normal grid cell. */}
      <span className="hidden justify-self-start xl:block">{dateline}</span>

      <nav className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 sm:gap-x-5 xl:flex-none xl:flex-nowrap xl:justify-center xl:justify-self-center xl:gap-x-6">
        {NAV.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={active === item.id ? 'true' : undefined}
            className={`flex-shrink-0 rounded-full px-2 py-1 font-semibold transition-colors duration-300 hover:text-rust xl:rounded-none xl:px-0 xl:py-0 ${
              active === item.id ? 'bg-rust/10 text-rust xl:bg-transparent' : ''
            }`}
          >
            {item.label}
          </a>
        ))}
        {/* the other half of the portfolio: a plain link (full navigation) into the WebGL room */}
        <a
          href="/immersive"
          className="flex-shrink-0 rounded-full border border-rust/40 px-2.5 py-0.5 font-semibold text-rust transition-colors duration-300 hover:bg-rust hover:text-beige xl:py-1"
        >
          3D Room
        </a>
      </nav>

      <span className="absolute right-4 top-1/2 -translate-y-1/2 flex-shrink-0 xl:static xl:translate-y-0 xl:justify-self-end">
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
