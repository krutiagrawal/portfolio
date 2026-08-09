'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DoubleRule } from './DoubleRule';
import { HERO_FACE_POP, PARALLAX, SCROLL_ROOT_ID } from './scrollAnim';

const NAME_EN = 'KRUTI AGRAWAL';
const NAME_HI = 'कृति अग्रवाल';
const LOOP_MS = 2000;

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

  const heroRef = useRef<HTMLElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const nameEnRef = useRef<HTMLSpanElement>(null);
  const nameHiRef = useRef<HTMLSpanElement>(null);
  const enScale = useFitToWidth(titleRef, nameEnRef);
  const hiScale = useFitToWidth(titleRef, nameHiRef);

  // Lazy-initialized (not discovered later in an effect) so the face-peek
  // effect below can decide up front whether to run at all — reduced-motion
  // users get the photo settled in place with no scroll-driven motion, since
  // the scroll-triggered reveal that would otherwise show it never runs for
  // them and content should never be stuck invisible instead.
  const [reducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // Bilingual crossfade pauses (locked to English) once the hero actually
  // starts departing the viewport (the scrub has passed its midpoint and the
  // photo is on its way back down, not still rising — the name is still
  // front and center during the rise, with no reason to freeze) — so it
  // doesn't visually fight the parallax/fade-out on the way out. Driven
  // directly off the scrub's own progress in the effect below.
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (departing) return;
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, [departing]);

  useEffect(() => {
    if (departing) setShowHindi(false);
  }, [departing]);

  // The face-peek's rise-and-sink is a single scrub-linked animation: as the
  // hero pins and the user keeps scrolling, the photo's yPercent tracks
  // scroll progress directly across the pin's whole distance — up for the
  // first half, back down for the second — exactly like CertificateStack/
  // SkillsWheel/ProjectsCarousel's own pins, just scrubbed instead of
  // stepped. That makes it inherently reversible (scrolling back up unwinds
  // it) and keeps the page "scrolling" the whole time in the sense that
  // matters to the user: there's no separate gesture to wait for and no
  // manual scrollTop jump on release, since GSAP's own pin naturally lets
  // scrolling continue into the next section the moment scroll passes the
  // pin's end.
  useEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    // Mobile browsers resize the *visible* viewport (address bar collapsing/
    // expanding) continuously WHILE the user is mid-scroll-gesture — GSAP's
    // own default reflex is to refresh (recompute) every ScrollTrigger on
    // any window resize, which for a currently-scrubbing pin resets its
    // reference frame mid-gesture and can leave it stuck rather than merely
    // jittery. This tells GSAP to recognize and ignore that specific mobile-
    // chrome-driven resize signature (small height change, same width)
    // instead of blindly refreshing on it.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const section = heroRef.current;
    const face = faceRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section || !face) return;
    const scroller = scrollerEl ?? undefined;

    // Establishes GSAP's own parsed transform cache on this node from
    // scratch, via gsap.set rather than a pre-existing inline/CSS percentage
    // transform — GSAP re-parsing a percentage-based transform it didn't set
    // itself from computed style silently loses the percentage intent and
    // the tween no-ops, which is exactly what happened the last time this
    // element's transform came from anywhere but GSAP.
    gsap.set(face, { yPercent: 100, opacity: 1 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        scroller,
        pin: true,
        // See SkillsWheel's identical comment: the scroller is a custom div,
        // so GSAP would otherwise default to transform-based pinning — which
        // would also make this pinned header a new containing block for the
        // face-peek's absolutely-positioned box, on top of general scroll
        // jank. Forcing 'fixed' avoids both.
        pinType: 'fixed',
        start: 'top top',
        end: '+=' + HERO_FACE_POP.pinDistance,
        scrub: true,
        onUpdate: (self) => setDeparting(self.progress > 0.5),
        onLeaveBack: () => setDeparting(false),
      },
    });
    tl.to(face, { yPercent: 0, ease: 'none', duration: 0.5 }).to(face, {
      yPercent: 100,
      ease: 'none',
      duration: 0.5,
    });

    // Deliberately NOT refreshing on 'resize'/'orientationchange'/visualViewport
    // resize here, unlike the other pinned sections: those hold scroll
    // completely still while pinned (Lenis stopped), so a refresh mid-pin is
    // harmless. This hero's pin is a continuous SCRUB with real scrolling
    // happening underneath it the whole time — refreshing (recomputing the
    // trigger's start/end) while scrollTop is actively changing resets its
    // reference frame mid-gesture, which on mobile (where the address bar
    // collapsing fires resize events constantly WHILE scrolling) could freeze
    // the scrub partway and never let it complete. ignoreMobileResize (set
    // above) already teaches GSAP's own internal refresh to ignore the
    // address-bar case; a stale width-driven measurement from an actual
    // orientation change is a rare, low-stakes cosmetic mismatch by
    // comparison, not worth reintroducing that risk to correct for.

    // Returning to this page via the back/forward cache can leave the
    // pin/scrub's cached start/end measurements stale relative to whatever
    // scroll position the browser restored — refreshing resyncs them. This
    // is a one-time event, not a continuous-scroll hazard like the above.
    function onPageShow(e: PageTransitionEvent) {
      if (!e.persisted) return;
      ScrollTrigger.refresh();
    }
    window.addEventListener('pageshow', onPageShow);

    return () => {
      window.removeEventListener('pageshow', onPageShow);
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, [reducedMotion]);

  return (
    <header
      ref={heroRef}
      data-reveal-hero
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden border-b border-rust/25"
    >
      {/* A quick "peek" — sits earlier in the DOM than the rest of the hero's
          (static-positioned) content so those layers paint above it if they
          ever overlap. Always `position: absolute` within the header: while
          the header itself is pinned (position:fixed, via pinType above),
          that keeps this box flush with the *actual* viewport bottom same as
          before; once the pin releases the header returns to normal flow and
          this scrolls away with it. Reduced-motion users just see it settled
          in place, since the scroll effect that would otherwise animate it
          never runs for them. */}
      <div
        ref={faceRef}
        aria-hidden="true"
        // Below sm: width-driven (w-full, h-auto) so the photo spans the
        // entire mobile viewport edge to edge, its height simply following
        // the source image's own aspect ratio — bigger and, since there's no
        // height constraint to letterbox against, no leftover empty space
        // above/below it either. At sm and up there's room to keep the
        // original height-driven sizing instead, since a full-viewport-width
        // image would render disproportionately tall/zoomed on a wide screen.
        className="pointer-events-none absolute bottom-0 inset-x-0 mx-auto w-full h-auto max-w-none sm:w-fit sm:h-[64svh] sm:max-w-[92vw] lg:h-[72svh]"
        style={reducedMotion ? undefined : { opacity: 0 }}
      >
        {/* object-bottom (not the object-contain default of centered) — at
            sm and up the box is portrait (tall, narrow, sized for a "rise
            from the bottom edge" reveal) but the source photo is landscape,
            so contain-fit has real headroom to place vertically; centering it
            split that headroom evenly above AND below, leaving the face
            floating with a gap under it instead of flush against the box's
            (viewport's) bottom edge. Below sm the box is width-driven
            (h-auto) so there's no such headroom to begin with — object-fit is
            inert there, harmless to leave on. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/profile-peek.png"
          alt=""
          className="h-auto w-full object-contain object-bottom sm:h-full sm:w-auto sm:max-w-full"
          draggable={false}
        />
      </div>

      <div data-hero-layer={PARALLAX.heroLayers[0]} className="px-4 pt-4 sm:px-8 lg:px-12">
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
        <p className="font-rajdhani text-sm font-semibold uppercase tracking-[0.4em] text-brown/60 dark:text-beige/60 sm:text-base">
          AI Developer &middot; Machine Learning &amp; Applied Systems
        </p>
      </div>
    </header>
  );
}
