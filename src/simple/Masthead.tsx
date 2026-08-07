'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSimpleTheme } from './theme/ThemeProvider';
import { DoubleRule } from './DoubleRule';
import { HERO_FACE_POP, PARALLAX, SCROLL_ROOT_ID, getActiveLenis } from './scrollAnim';

const NAME_EN = 'KRUTI AGRAWAL';
const NAME_HI = 'कृति अग्रवाल';
const LOOP_MS = 2000;

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#projects', label: 'Featured Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#contact', label: 'Contact' },
];

// Small safety margin so rounding never lets a glyph graze the edge.
const FIT_SAFETY = 0.98;

// The clamp()-based font-size gets the name *close* to one line, but at
// narrow widths — or for the wider Hindi glyphs — it can still overflow.
// This measures the text's natural (nowrap) width against its container
// on mount, on resize, and once web fonts finish swapping in, and scales
// it down (never up) so it always renders on a single line.
function useFitToWidth(containerRef: RefObject<HTMLElement>, textRef: RefObject<HTMLElement>) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const fit = () => {
      const available = container.clientWidth;
      const natural = text.scrollWidth;
      if (!available || !natural) return;
      const next = Math.min(1, (available / natural) * FIT_SAFETY);
      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(container);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [containerRef, textRef]);

  return scale;
}

export function Masthead() {
  const [showHindi, setShowHindi] = useState(false);
  const [locked, setLocked] = useState(false);
  // True while the scroll-jack is actively holding the page still (from
  // mount until release() fires, and again from onEnterBack's re-lock until
  // the next release). Distinct from `locked`, which also stays true well
  // after release since the photo is meant to stay popped, not retreat —
  // this only tracks "is the pin currently engaged," and switches the face
  // between `position: fixed` (guaranteed flush with the real viewport
  // bottom while pinned, regardless of whether the header's own computed
  // height matches the viewport exactly) and `position: absolute` (once
  // released, so it scrolls away normally with the rest of the header
  // instead of staying stuck to the screen forever).
  const [pinned, setPinned] = useState(true);
  // Formatted client-side only — server and browser clocks can disagree on
  // the calendar date across timezones, so this starts blank to avoid a
  // hydration mismatch and fills in once mounted.
  const [dateline, setDateline] = useState('');

  const heroRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const nameEnRef = useRef<HTMLSpanElement>(null);
  const nameHiRef = useRef<HTMLSpanElement>(null);
  const enScale = useFitToWidth(titleRef, nameEnRef);
  const hiScale = useFitToWidth(titleRef, nameHiRef);

  // Lazy-initialized (not discovered later in an effect) so the face peek's
  // initial inline transform below can decide up front whether to start
  // hidden-below-the-fold (motion users, revealed by the scroll effect) or
  // just plainly visible (reduced-motion users) — content should never be
  // stuck invisible for someone the scroll-triggered reveal never runs for.
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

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

  // Pins the hero on the very first scroll gesture and captures wheel/touch
  // input while pinned — the page itself stays completely static during
  // this. That one gesture triggers the face-peek's rise (a fixed CSS
  // transition, not scroll-linked — scroll distance doesn't drive how far
  // it's risen); the pin then holds until a SECOND gesture, which sinks the
  // photo back down (the same transition, playing in reverse), and only
  // once that's finished does the pin release so scrolling resumes
  // normally. Re-arms every time the hero is re-entered from below,
  // mirroring CertificateStack/SkillsWheel/ProjectsCarousel's
  // pin/lock/step/release pattern — just two fire-once steps instead of
  // cycling items. `locked` (React state) also pauses the EN/HI name
  // crossfade while this plays out.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const section = heroRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section) return;
    const scroller = scrollerEl ?? undefined;

    const state = {
      locked: false,
      popped: false,
      // Once true, input capture is waiting on the SECOND gesture (which
      // retracts the photo) instead of the first (which pops it up) —
      // reuses the same wheelAccum/touchLastY threshold-accumulation below.
      armed: false,
      wheelAccum: 0,
      touchLastY: 0,
    };

    // Stops trapping input and hands scroll back immediately — called the
    // instant the second gesture is recognized, not after the retract
    // animation finishes, so the page resumes scrolling in the same motion
    // as the photo sinking, not after a dead wait for it to finish.
    // Deliberately doesn't touch `pinned` — see retract() for why that
    // switch (position fixed → absolute) is deferred separately.
    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
      if (scrollerEl && trigger) {
        scrollerEl.scrollTop = trigger.end;
        ScrollTrigger.update();
      }
    }

    // Ends the pop stage without freeing scroll — the photo stays risen and
    // input capture re-arms for the SECOND gesture instead, which sinks it
    // back down again.
    function armForRetract() {
      state.armed = true;
      state.wheelAccum = 0;
    }

    function popUp() {
      if (state.popped) return;
      state.popped = true;
      setLocked(true);
      // Holds the pin (page stays static) for exactly as long as the photo
      // takes to finish rising, then arms for the second gesture instead of
      // releasing outright — the photo stays up until the user scrolls again.
      gsap.delayedCall(HERO_FACE_POP.duration + 0.05, armForRetract);
    }

    // The second gesture: sinks the photo back down (same CSS transition as
    // the pop, just playing in reverse — `locked` flipping back to false
    // drives the transform back to translateY(100%)) WHILE simultaneously
    // handing scroll back via unlock(), so the page scrolls concurrently
    // with the sink instead of waiting for it to finish first. `pinned`
    // (position fixed → absolute) only flips once the sink has actually
    // finished — staying `fixed` (viewport-anchored) for the whole
    // transition keeps the motion clean even while the page is scrolling
    // underneath it at the same time; switching mid-flight would relocate
    // its anchor (viewport vs. the header's own box) right as the page is
    // also moving, causing a visible jump.
    function retract() {
      setLocked(false);
      unlock();
      gsap.delayedCall(HERO_FACE_POP.duration + 0.05, () => {
        // Guards against the hero being re-entered (onEnterBack re-locks,
        // pinned=true) before this fires — don't stomp that with a stale
        // pinned=false from a sink that's no longer the current one.
        if (!state.locked) setPinned(false);
      });
    }

    // `stopPropagation()` alone doesn't stop Lenis's own wheel listener —
    // Lenis binds to `window` too, and stopPropagation() only blocks OTHER
    // nodes further along the dispatch path, not sibling listeners on the
    // very same node. `stopImmediatePropagation()` is what actually keeps
    // Lenis (registered after this effect, since ScrollReveal mounts later
    // in the tree) from ever seeing the event. Forcing scrollTop back to 0
    // on top of that is a belt-and-braces guarantee the page truly never
    // drifts even a pixel while pinned, regardless of what else might move it.
    function pinScrollStill() {
      if (scrollerEl && scrollerEl.scrollTop !== 0) scrollerEl.scrollTop = 0;
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked || e.deltaY <= 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pinScrollStill();
      if (state.armed) {
        state.wheelAccum += e.deltaY;
        if (state.wheelAccum < HERO_FACE_POP.wheelThreshold) return;
        retract();
        return;
      }
      if (state.popped) return;
      state.wheelAccum += e.deltaY;
      if (state.wheelAccum < HERO_FACE_POP.wheelThreshold) return;
      popUp();
    }

    function onTouchStart(e: TouchEvent) {
      if (!state.locked) return;
      state.touchLastY = e.touches[0].clientY;
    }

    function onTouchMove(e: TouchEvent) {
      if (!state.locked) return;
      const y = e.touches[0].clientY;
      const delta = state.touchLastY - y;
      if (delta <= 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pinScrollStill();
      if (state.armed) {
        if (delta < HERO_FACE_POP.touchThreshold) return;
        retract();
        return;
      }
      if (state.popped) return;
      if (delta < HERO_FACE_POP.touchThreshold) return;
      popUp();
    }

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });

    function lock() {
      state.locked = true;
      state.popped = false;
      state.armed = false;
      state.wheelAccum = 0;
      setPinned(true);
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
      start: 'top top',
      end: '+=' + HERO_FACE_POP.pinDistance,
      onEnter: lock,
      onEnterBack: () => {
        setLocked(false);
        lock();
      },
    });

    // The hero sits at the very top of the page, so its "start" condition is
    // already satisfied the instant this trigger is created — there's no
    // scroll crossing for GSAP to detect, so `onEnter` above never actually
    // fires for this initial state (it only fires on future transitions
    // into the zone, e.g. via onEnterBack later). Lock immediately instead
    // of waiting for a callback that was never going to come.
    lock();

    return () => {
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
    };
  }, []);

  return (
    <header
      ref={heroRef}
      data-reveal-hero
      className="relative flex min-h-screen w-full flex-col overflow-hidden border-b border-rust/25"
    >
      {/* A quick "peek" — sits earlier in the DOM than the rest of the hero's
          (static-positioned) content so those layers paint above it if they
          ever overlap. `position: fixed` while pinned keeps it flush with
          the *actual* viewport bottom, not the header's own computed bottom
          edge (min-h-screen is only a minimum — content overflow or a vh vs.
          real-visible-area mismatch on some browsers could leave a gap
          between the two) — and stays `fixed` for the ENTIRE sink-back-down
          animation too, even though the page is scrolling underneath it at
          the same time (retract() hands scroll back immediately, well
          before the sink finishes), so its viewport-anchored position stays
          correct throughout. Only switches to `absolute` after the sink has
          fully finished, so it then scrolls away normally with the header
          from that point on instead of staying stuck to the screen forever.
          Reduced-motion users just see it settled in place (plain
          `absolute`), since the scroll effect that would otherwise reveal it
          never runs for them. Driven by plain `locked` state + a CSS
          transition rather than GSAP — a percentage-based transform GSAP has
          to re-parse from computed style (rather than one it set itself)
          silently loses its percentage intent and the tween no-ops, which is
          exactly what happened here. */}
      <div
        aria-hidden="true"
        className="pointer-events-none bottom-0 inset-x-0 mx-auto w-fit h-[54vh] max-w-[92vw] sm:h-[64vh] lg:h-[72vh]"
        style={{
          position: !reducedMotion && pinned ? 'fixed' : 'absolute',
          transform: `translateY(${reducedMotion || locked ? '0%' : '100%'})`,
          transition: reducedMotion ? undefined : `transform ${HERO_FACE_POP.duration}s ${HERO_FACE_POP.ease}`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/profile-peek.png" alt="" className="h-full w-auto max-w-full object-contain" draggable={false} />
      </div>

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
        data-hero-layer={PARALLAX.heroLayers[1]}
        className="flex h-[36vh] w-full items-center justify-center px-3 sm:h-[46vh] sm:px-6"
      >
        <h1 ref={titleRef} className="relative h-full w-full" aria-label="Kruti Agrawal">
          <span
            className="absolute inset-0 flex items-center justify-center overflow-hidden transition-all duration-500"
            style={{
              opacity: showHindi ? 0 : 1,
              transform: `translateY(${showHindi ? -10 : 0}px)`,
            }}
            aria-hidden={showHindi}
          >
            <span style={{ transform: `scale(${enScale})`, display: 'inline-block' }}>
              <span
                ref={nameEnRef}
                className="inline-block whitespace-nowrap text-center font-futuristic text-[clamp(2.75rem,15vw,10.5rem)] font-black uppercase leading-[0.85] tracking-[0.02em] text-rust"
              >
                {NAME_EN}
              </span>
            </span>
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center overflow-hidden transition-all duration-500"
            style={{
              opacity: showHindi ? 1 : 0,
              transform: `translateY(${showHindi ? 0 : 10}px)`,
            }}
            aria-hidden={!showHindi}
          >
            <span style={{ transform: `scale(${hiScale})`, display: 'inline-block' }}>
              <span
                ref={nameHiRef}
                className="inline-block whitespace-nowrap text-center font-hindi-display text-[clamp(3.75rem,19vw,13rem)] font-normal leading-[1] text-rust"
              >
                {NAME_HI}
              </span>
            </span>
          </span>
        </h1>
      </div>

      <div data-hero-layer={PARALLAX.heroLayers[2]} className="px-4 sm:px-8 lg:px-12">
        <DoubleRule variant="instant" />
      </div>

      <div
        data-hero-layer={PARALLAX.heroLayers[2]}
        className="flex flex-1 flex-col items-center justify-start gap-6 px-4 pb-8 pt-6 text-center sm:px-8 lg:px-12"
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
