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
      className="sticky top-0 z-50 flex w-full items-center gap-x-3 border-b border-rust/25 bg-beige px-4 py-3 font-rajdhani text-[0.7rem] uppercase tracking-[0.2em] text-brown/70 dark:bg-brown dark:text-beige/70 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-x-4 sm:gap-y-2 sm:px-8 sm:py-4 sm:text-[0.9rem] sm:tracking-[0.3em] lg:px-12"
    >
      {/* Below sm: a plain flex row — the nav scrolls horizontally in
          whatever space is left next to the always-visible theme toggle, and
          the bar stays a single fixed-height line (no wrapping) so --nav-h
          never shifts as sections that read it re-measure. At sm and up:
          grid (not flex) so the nav links land dead-center on the whole bar —
          a flex layout centers them only within the leftover space next to
          its neighbors, which visibly skews off-center since the dateline is
          much wider than the theme toggle. Two equal 1fr side columns
          guarantee the same width on both sides regardless of what (or
          whether anything) renders in them. */}
      <span className="hidden justify-self-start sm:block">{dateline}</span>

      {/* mask-image fades the last ~28px of the scrollable row to hint more
          links sit off-screen — without it a hard-clipped edge reads as "the
          nav ends here", not "swipe for more". no-scrollbar (globals.css)
          hides the OS scrollbar track/thumb that would otherwise draw as a
          stray line directly under the links. */}
      <nav className="no-scrollbar flex min-w-0 flex-1 items-center gap-x-4 overflow-x-auto whitespace-nowrap pr-7 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] sm:flex-none sm:flex-wrap sm:justify-center sm:justify-self-center sm:gap-x-6 sm:overflow-visible sm:whitespace-normal sm:pr-0 sm:[mask-image:none]">
        {NAV.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={active === item.id ? 'true' : undefined}
            className={`flex-shrink-0 rounded-full px-2.5 py-1 font-semibold transition-colors duration-300 hover:text-rust sm:rounded-none sm:px-0 sm:py-0 ${
              active === item.id ? 'bg-rust/10 text-rust sm:bg-transparent' : ''
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <span className="flex-shrink-0 sm:justify-self-end">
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
