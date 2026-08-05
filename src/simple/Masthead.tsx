'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSimpleTheme } from './theme/ThemeProvider';
import { DoubleRule } from './DoubleRule';
import { PARALLAX, SCROLL_ROOT_ID } from './scrollAnim';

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
  const [locked, setLocked] = useState(false);
  // Formatted client-side only — server and browser clocks can disagree on
  // the calendar date across timezones, so this starts blank to avoid a
  // hydration mismatch and fills in once mounted.
  const [dateline, setDateline] = useState('');

  const heroRef = useRef<HTMLElement>(null);
  const nameWrapRef = useRef<HTMLDivElement>(null);

  // Bilingual crossfade pauses (locked to English) once the hero starts
  // departing the viewport — see the ScrollTrigger below — so it doesn't
  // visually fight the parallax/fade-out on the way out.
  useEffect(() => {
    if (locked) return;
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, [locked]);

  useEffect(() => {
    if (locked) setShowHindi(false);
  }, [locked]);

  useEffect(() => {
    setDateline(
      new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    );
  }, []);

  // Local to Masthead (already a client component) because it needs to
  // mutate this component's own `locked` state — the layered parallax
  // *transform* itself is driven centrally by ScrollReveal.tsx via the
  // data-hero-layer attributes below, sharing PARALLAX's timing constants.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const scroller = document.getElementById(SCROLL_ROOT_ID) ?? undefined;

    const st = ScrollTrigger.create({
      trigger: heroRef.current,
      scroller,
      start: 'top top',
      end: '20% top',
      onLeave: () => {
        setLocked(true);
        if (nameWrapRef.current) {
          gsap.to(nameWrapRef.current, { opacity: 0.35, scale: 0.92, duration: 0.5, ease: 'power2.out' });
        }
      },
      onEnterBack: () => {
        setLocked(false);
        if (nameWrapRef.current) {
          gsap.to(nameWrapRef.current, { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' });
        }
      },
    });

    return () => st.kill();
  }, []);

  return (
    <header ref={heroRef} data-reveal-hero className="flex min-h-screen w-full flex-col border-b border-rust/25">
      {/* Utility bar — dateline left, edition mark center, theme toggle right. */}
      <div
        data-hero-layer={PARALLAX.heroLayers[0]}
        className="grid w-full grid-cols-2 items-center gap-2 px-4 py-4 font-rajdhani text-[0.6rem] uppercase tracking-[0.3em] text-brown/50 dark:text-beige/50 sm:grid-cols-3 sm:px-8 sm:text-[0.65rem] lg:px-12"
      >
        <span>{dateline}</span>
        <span className="hidden text-center sm:block">Vol. I &middot; No. 01 &middot; Pune Edition</span>
        <span className="flex justify-end">
          <ThemeToggle />
        </span>
      </div>

      <div data-hero-layer={PARALLAX.heroLayers[0]} className="px-4 sm:px-8 lg:px-12">
        <DoubleRule variant="instant" />
      </div>

      {/* Name fills the top half of the hero, full viewport width. */}
      <div
        ref={nameWrapRef}
        data-hero-layer={PARALLAX.heroLayers[1]}
        className="flex h-[36vh] w-full items-center justify-center px-3 sm:h-[46vh] sm:px-6"
      >
        <h1 className="relative h-full w-full" aria-label="Kruti Agrawal">
          <span
            className="absolute inset-0 flex items-center justify-center text-center font-futuristic text-[clamp(2.75rem,15vw,10.5rem)] font-black uppercase leading-[0.85] tracking-[0.02em] text-rust transition-all duration-500"
            style={{
              opacity: showHindi ? 0 : 1,
              transform: showHindi ? 'translateY(-10px)' : 'translateY(0)',
            }}
            aria-hidden={showHindi}
          >
            {NAME_EN}
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center text-center font-hindi-display text-[clamp(3.75rem,19vw,13rem)] font-normal leading-[1] text-rust transition-all duration-500"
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

      <div data-hero-layer={PARALLAX.heroLayers[2]} className="px-4 sm:px-8 lg:px-12">
        <DoubleRule variant="instant" />
      </div>

      <div
        data-hero-layer={PARALLAX.heroLayers[2]}
        className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center sm:px-8 lg:px-12"
      >
        <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.4em] text-brown/60 dark:text-beige/60 sm:text-sm">
          AI Developer &middot; Machine Learning &amp; Applied Systems
        </p>

        <nav className="flex flex-wrap items-center justify-center font-rajdhani text-xs font-semibold uppercase tracking-[0.25em] text-brown/70 dark:text-beige/70 sm:text-sm">
          {NAV.map((item, i) => (
            <span key={item.href} className="flex items-center">
              {i > 0 && <span className="mx-4 h-3 w-px bg-rust/30 sm:mx-6" aria-hidden />}
              <a
                href={item.href}
                className="group relative transition-colors duration-300 hover:text-rust"
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-rust transition-all duration-300 group-hover:w-full" />
              </a>
            </span>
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
