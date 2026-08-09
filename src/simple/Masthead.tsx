'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DoubleRule } from './DoubleRule';
import { HERO_FACE_POP, PARALLAX, SCROLL_ROOT_ID, getActiveLenis } from './scrollAnim';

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
  // starts departing the viewport (past the midpoint of the reveal cycle,
  // photo on its way back down, not still rising — the name is still front
  // and center during the rise, with no reason to freeze) — so it doesn't
  // visually fight the parallax/fade-out on the way out. Driven directly off
  // the cycle's own progress in the effect below.
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (departing) return;
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, [departing]);

  useEffect(() => {
    if (departing) setShowHindi(false);
  }, [departing]);

  // The face-peek's rise-and-sink: pins the hero (like CertificateStack/
  // SkillsWheel/ProjectsCarousel) and traps wheel/touch input while pinned,
  // driving `progress` (0..1) directly off the raw accumulated delta rather
  // than in discrete steps — 0→0.5 rises the photo, 0.5→1 sinks it back
  // down, continuously and reversibly in one motion (scrolling back up
  // unwinds it exactly). Once progress reaches either end, release() hands
  // scroll back and jumps through the pin's spacer so the page continues
  // normally, same as the other three sections' own release().
  //
  // An earlier version drove this off GSAP's `scrub` tied directly to real
  // scroll position instead of trapping input — simpler in principle, but on
  // real mobile browsers it could get stuck partway: the address bar
  // collapsing/expanding fires viewport-resize events continuously mid-
  // scroll, and a scrub whose pin is still resolving real scrollTop changes
  // underneath it doesn't tolerate that nearly as well as the trap-and-drive
  // pattern the other three sections already use successfully. Falling back
  // to that same proven architecture here instead of continuing to patch the
  // scrub approach blind.
  useEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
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

    const state = { locked: false, progress: 0, touchLastY: 0, touchCoasting: false };

    // Maps progress (0..1) to yPercent: rises over the first half, sinks
    // back over the second. A short tween (not gsap.set) so a burst of
    // wheel/touch events lands as one smooth motion instead of visibly
    // ticking between exact positions; `overwrite: true` keeps rapid
    // successive calls from queuing up a backlog of tweens.
    function applyProgress() {
      const yPercent =
        state.progress <= 0.5 ? 100 - (state.progress / 0.5) * 100 : ((state.progress - 0.5) / 0.5) * 100;
      gsap.to(face, { yPercent, duration: 0.15, ease: 'power1.out', overwrite: true });
      setDeparting(state.progress > 0.5);
    }

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      const lenis = getActiveLenis();
      lenis?.start();
      // Same reasoning as the other pinned sections: Lenis needs
      // re-targeting at the real current scrollTop the moment it resumes, or
      // it can visibly snap back to a stale pre-stop target.
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    // Releasing jumps straight through the pin's spacer instead of leaving a
    // dead zone of empty scroll distance to scroll through by hand.
    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        const target = edge === 'end' ? trigger.end : trigger.start;
        const lenis = getActiveLenis();
        if (lenis) {
          lenis.scrollTo(target, { immediate: true, force: true });
        } else {
          scrollerEl.scrollTop = target;
        }
        ScrollTrigger.update();
      }
    }

    function lock() {
      state.locked = true;
      // onEnter always represents arriving from above (scrolling down into
      // a fresh hero), so the cycle should always restart fully hidden here
      // — mirroring rearmOnReentry's explicit progress=1 for the opposite
      // (onEnterBack) direction. Without this, a leftover progress value
      // from a previous release() (which doesn't clamp progress back to an
      // edge, only leaves it just shy of the boundary it bailed at) meant
      // the very next lock could start mid-cycle, a hair-trigger release
      // and the biggest source of the "stuck" feel reported on mobile.
      state.progress = 0;
      applyProgress();
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
    }

    // How many px of wheel deltaY / touch drag it takes to go from fully
    // hidden to fully risen (or risen to sunk) — half of this for each leg.
    const CYCLE_PX = HERO_FACE_POP.cyclePx;

    function step(delta: number) {
      const prev = state.progress;
      const next = prev + delta / CYCLE_PX;
      if (next > 1) {
        release('end');
        return;
      }
      if (next < 0) {
        release('start');
        return;
      }
      // A single chunky wheel notch (or a fast touch drag) can easily jump
      // clean over 0.5 — the exact, single-point peak where the photo is
      // fully risen — landing on either side of it without ever rendering
      // it. Since applyProgress()'s rise/sink mapping is symmetric around
      // 0.5, two points equidistant from it look identical (which is what
      // made the reveal look small/"bouncy": both this step's target and
      // the previous one could be, say, 0.43 and 0.57 — nowhere near as
      // tall as the true peak at 0.5 both sit close to). Clamping to 0.5
      // whenever a step would cross it guarantees the fully-risen frame
      // always actually renders before continuing on, regardless of how
      // coarse the input is.
      if ((prev < 0.5 && next > 0.5) || (prev > 0.5 && next < 0.5)) {
        state.progress = 0.5;
      } else {
        state.progress = next;
      }
      applyProgress();
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      step(e.deltaY);
    }

    // Tracked unconditionally (not gated on state.locked) so it always
    // mirrors the finger's real last position. The pin can engage
    // (onEnter -> lock()) mid-gesture, between one touchmove and the next —
    // gating this on `locked` left it stuck at its stale previous value
    // (or the initial 0) for the first touchmove after locking, producing a
    // huge bogus delta on the very next step() and a phantom scroll-stuck/
    // wrong-direction jump.
    function onTouchStart(e: TouchEvent) {
      state.touchLastY = e.touches[0].clientY;
      state.touchCoasting = false;
    }

    function onTouchMove(e: TouchEvent) {
      const y = e.touches[0].clientY;
      const delta = state.touchLastY - y;
      state.touchLastY = y;

      // release() just fired mid-gesture: once a touchmove in this same
      // finger contact has been preventDefault-ed, Chrome will NOT resume
      // native scrolling for the rest of that contact even after we unlock
      // and hand back to Lenis — the browser only re-evaluates scrollability
      // on the next touchstart. Keep driving real scroll by hand off the
      // same finger movement until it lifts, so the rest of the swipe isn't
      // silently swallowed.
      if (state.touchCoasting) {
        e.preventDefault();
        const lenis = getActiveLenis();
        if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop + delta, { immediate: true, force: true });
        return;
      }

      if (!state.locked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      step(delta);
      if (!state.locked) state.touchCoasting = true;
    }

    function onTouchEnd() {
      state.touchCoasting = false;
    }

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    // Re-entering from below (scrolling back up into the hero) re-arms the
    // cycle from its fully-sunk resting state, so continuing to scroll up
    // rises the photo again on the way out, mirroring how it first appeared.
    function rearmOnReentry() {
      state.locked = true;
      state.progress = 1;
      applyProgress();
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      const lenis = getActiveLenis();
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    // Safety net for leaving the hero's pin zone by any means OTHER than our
    // own wheel/touch-driven release() — a TopNav anchor link, a keyboard
    // PageDown/End, or a scrollbar drag all move scrollTop without ever
    // firing 'wheel'/'touchmove'. onLeave is GSAP's own scroll-position-based
    // callback (fires regardless of what moved scrollTop), so it's the one
    // place that can always catch this and resync.
    function syncUnlockedFromExternalScroll() {
      if (!state.locked) return;
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
      // The scroller is a custom div, so GSAP would otherwise default to
      // transform-based pinning — which would also make this pinned header a
      // new containing block for the face-peek's absolutely-positioned box,
      // on top of general scroll jank. Forcing 'fixed' avoids both.
      pinType: 'fixed',
      start: 'top top',
      end: '+=' + HERO_FACE_POP.pinDistance,
      onEnter: lock,
      onEnterBack: rearmOnReentry,
      onLeave: syncUnlockedFromExternalScroll,
    });

    // Deliberately NOT locking immediately just because scrollTop is 0: the
    // sticky TopNav sits above the hero in normal flow, so the hero's own
    // top edge does NOT start flush with the real viewport top — it's offset
    // by the nav's height. ScrollTrigger's 'top top' condition (and thus
    // onEnter/the pin actually engaging, moving the header to true
    // position:fixed top:0) is only satisfied once the user scrolls past
    // that offset, same as any other section on the page. Force-locking
    // before that point (an assumption left over from before TopNav
    // existed) trapped scroll input before the pin ever truly engaged — the
    // header stayed in its offset resting position for the whole
    // interaction, and the face-peek (anchored to ITS bottom edge) was
    // clipped by exactly that offset even at full "rise", which is why it
    // looked small and seemed to bounce back early. Letting onEnter fire
    // naturally is correct here exactly like it already is for every other
    // pinned section on the page.

    function onPageShow(e: PageTransitionEvent) {
      if (!e.persisted) return;
      state.locked = false;
      state.progress = 0;
      applyProgress();
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
      ScrollTrigger.refresh();
    }
    window.addEventListener('pageshow', onPageShow);

    return () => {
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('pageshow', onPageShow);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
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
        // Below sm: full viewport width, but the box's own height is set
        // taller than the photo's natural width-fit height (aspect-ratio
        // 1536:1464 — 1464 is 1.6x the source image's real 915px height at
        // the same 1536px width) instead of following the image's own
        // aspect ratio 1:1. Paired with the image itself using object-cover
        // below, this is a precise zoom: covering a box N times as tall (at
        // the same width) forces the image to scale up exactly Nx to fill
        // it, cropping only the left/right edges symmetrically — a plain
        // "make the box bigger" without object-cover would just add empty
        // letterboxed space instead of actually enlarging the photo. 1.6x
        // (not 2x) is 80% of a prior 2x pass, dialed back down a notch. At
        // sm and up there's room to keep the original height-driven sizing
        // instead (aspect-auto turns the ratio back off, since h-* there is
        // an explicit height, not something to derive from width).
        className="pointer-events-none absolute bottom-0 inset-x-0 mx-auto w-full aspect-[1536/1464] max-w-none sm:aspect-auto sm:w-fit sm:h-[64svh] sm:max-w-[92vw] lg:h-[72svh]"
        style={reducedMotion ? undefined : { opacity: 0 }}
      >
        {/* object-cover (not contain) below sm — see the box's own comment
            above: this is what turns "a taller box" into "the photo rendered
            2x bigger," at the cost of cropping its left/right edges (the
            source photo is close enough to centered that this keeps the
            face in frame). object-bottom (not the object-contain default of
            centered) — at sm and up the box is portrait (tall, narrow, sized
            for a "rise from the bottom edge" reveal) but the source photo is
            landscape, so contain-fit has real headroom to place vertically;
            centering it split that headroom evenly above AND below, leaving
            the face floating with a gap under it instead of flush against
            the box's (viewport's) bottom edge. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/profile-peek.png"
          alt=""
          className="h-full w-full object-cover object-center sm:h-full sm:w-auto sm:max-w-full sm:object-contain sm:object-bottom"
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
