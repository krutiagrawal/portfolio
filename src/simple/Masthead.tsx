'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DoubleRule } from './DoubleRule';
import { HERO_FACE_POP, PARALLAX, SCROLL_ROOT_ID, STEP_COOLDOWN_MS, getActiveLenis } from './scrollAnim';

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
  // starts departing the viewport — i.e. from the sink step onward, not
  // while the photo is rising: the name is still front and center during
  // the rise, with no reason to freeze. Past that point it would only be
  // fighting the parallax/fade-out on the way out. Set directly by the
  // pop/sink steps in the effect below.
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (departing) return;
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, [departing]);

  useEffect(() => {
    if (departing) setShowHindi(false);
  }, [departing]);

  // The face-peek's pop-and-sink: pins the hero (like CertificateStack/
  // SkillsWheel/ProjectsCarousel) and traps wheel/touch input while pinned,
  // moving the photo between exactly two resting positions — fully hidden
  // below the bottom edge (yPercent 100) and fully risen flush against it
  // (yPercent 0). One gesture pops it all the way up and *holds* it there;
  // the next sinks it back down and releases scroll in the same tick, so the
  // page starts moving while the photo is still on its way down.
  //
  // Two earlier versions failed in instructive ways, which is why it looks
  // like this:
  //
  //   1. GSAP `scrub` tied straight to real scroll position. On real mobile
  //      browsers it got stuck partway: the address bar collapsing/expanding
  //      fires viewport-resize events continuously mid-scroll, and a scrub
  //      whose pin is still resolving real scrollTop changes underneath it
  //      doesn't tolerate that nearly as well as trapping input does.
  //   2. Trap-and-drive (which fixed that), but driving a continuous 0..1
  //      progress value off the raw accumulated delta. That made how far the
  //      photo rose a direct function of how hard the user flicked: one
  //      mouse-wheel notch left it stalled ~77% of the way up and simply
  //      sitting there, while one trackpad/touch swipe ran the whole rise
  //      *and* sink inside ~200ms. Both read as "the head never pops up".
  //
  // So: trap-and-drive, but with discrete threshold-triggered steps instead
  // of a scrubber — exactly what the other three pinned sections already do.
  // The travel distance is now fixed by the animation, not by the input.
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
    gsap.set(face, { yPercent: 100, opacity: 1, force3D: true });

    const state = {
      locked: false,
      /** The photo's only two positions: false = hidden below the edge, true = flush against it. */
      risen: false,
      /** 1 = the pin engaged on the way down (onEnter), -1 = on the way back up (onEnterBack). */
      entryDir: 1 as 1 | -1,
      animating: false,
      wheelAccum: 0,
      touchAccum: 0,
      touchLastY: 0,
      /** One finger contact fires at most one step — see onTouchMove. */
      touchStepped: false,
      touchCoasting: false,
      cooldownUntil: 0,
    };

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

    // Hands scroll back to the page. Two parts, both load-bearing:
    //   - land exactly on the pin's own edge. A pinned element sits in the
    //     same visual place across its entire pin range, so this jump through
    //     the spacer is invisible; it just skips the dead zone of empty
    //     scroll distance the pin reserved, same as the other three sections.
    //   - then actually depart. Without the second scrollTo the page would
    //     sit perfectly still after a mouse-wheel notch — that notch's delta
    //     was already consumed by the step that triggered this release, so
    //     there is no leftover momentum to carry the page — and the photo
    //     would sink in a motionless page instead of the two reading as one
    //     motion. Lenis abandons a timed scrollTo as soon as real input
    //     arrives, so a still-moving wheel or finger just takes over.
    function release(edge: 'start' | 'end') {
      unlock();
      if (!scrollerEl || !trigger) return;
      const target = edge === 'end' ? trigger.end : trigger.start;
      const lenis = getActiveLenis();
      if (!lenis) {
        scrollerEl.scrollTop = target;
        ScrollTrigger.update();
        return;
      }
      lenis.scrollTo(target, { immediate: true, force: true });
      ScrollTrigger.update();
      const handoff = Math.round(window.innerHeight * HERO_FACE_POP.handoffViewportFraction);
      lenis.scrollTo(edge === 'end' ? target + handoff : target - handoff, {
        duration: HERO_FACE_POP.sinkDuration,
      });
    }

    function lock(entryDir: 1 | -1) {
      state.locked = true;
      state.entryDir = entryDir;
      // Whichever direction the pin engaged from, the cycle always restarts
      // fully hidden — the pop *is* the reveal, in both directions. Resetting
      // explicitly (rather than inheriting whatever the last release left
      // behind) is what stopped the hair-trigger "already half done" lock
      // that was the biggest source of the stuck feel reported on mobile.
      state.risen = false;
      state.animating = false;
      state.wheelAccum = 0;
      state.touchAccum = 0;
      state.touchStepped = false;
      state.cooldownUntil = 0;
      setDeparting(false);
      // An earlier pop tween can still be in flight if the hero was left by a
      // TopNav anchor or keyboard mid-rise (onLeave unlocks but doesn't stop
      // the tween); without killing it, gsap.set below would be immediately
      // overwritten and the photo would finish popping with no gesture.
      gsap.killTweensOf(face);
      gsap.set(face, { yPercent: 100 });
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      const lenis = getActiveLenis();
      lenis?.stop();
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    function pop() {
      state.risen = true;
      state.animating = true;
      // Re-arms roughly 0.75s after the gesture: the rise itself, plus the
      // shared quiet buffer that keeps trackpad/OS momentum from the same
      // physical flick from reading as a second, distinct gesture.
      state.cooldownUntil = performance.now() + HERO_FACE_POP.duration * 1000 + STEP_COOLDOWN_MS;
      setDeparting(false);
      gsap.to(face, {
        yPercent: 0,
        duration: HERO_FACE_POP.duration,
        ease: HERO_FACE_POP.ease,
        overwrite: true,
        onComplete: () => {
          state.animating = false;
        },
      });
    }

    function sinkAndRelease(direction: 1 | -1) {
      state.risen = false;
      // Freezes the EN/HI name crossfade to English for the way out, so it
      // isn't visually fighting the hero's parallax/fade as it departs.
      setDeparting(true);
      gsap.to(face, {
        yPercent: 100,
        duration: HERO_FACE_POP.sinkDuration,
        ease: HERO_FACE_POP.sinkEase,
        overwrite: true,
      });
      // Deliberately the same tick as the sink: the photo going back down and
      // the page starting to scroll are meant to read as one continuous move.
      release(direction === 1 ? 'end' : 'start');
    }

    /** Returns false if the gesture couldn't be spent yet (a step is still animating). */
    function step(direction: 1 | -1) {
      if (state.animating) return false;
      if (state.risen) {
        sinkAndRelease(direction);
        return true;
      }
      // Continuing in the direction the pin was entered from means "show me
      // the reveal". Reversing straight back out before it has played means
      // the user is already heading the other way — hand scroll back rather
      // than popping the photo up in their face on the way out.
      if (direction === state.entryDir) pop();
      else release(direction === 1 ? 'end' : 'start');
      return true;
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      // Unlike a touch delta, wheel deltaY carries synthetic trackpad/OS
      // momentum from the same physical gesture that already fired a step, so
      // it waits the cooldown out rather than accumulating through it.
      if (performance.now() < state.cooldownUntil) return;
      state.wheelAccum += e.deltaY;
      if (Math.abs(state.wheelAccum) < HERO_FACE_POP.wheelThreshold) return;
      const direction = state.wheelAccum > 0 ? 1 : -1;
      state.wheelAccum = 0;
      step(direction);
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
      state.touchAccum = 0;
      state.touchStepped = false;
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
      e.stopPropagation();

      // One finger contact spends at most one step. The other pinned sections
      // deliberately queue a long swipe's leftover distance so it can advance
      // several cards, but this cycle only has two states — letting one swipe
      // spend its leftover on a second step would pop the photo up and sink
      // it again inside that single swipe, which is precisely the "it never
      // popped up" behaviour being fixed here.
      if (state.touchStepped) return;

      // Unlike wheel deltaY this is the finger's own real movement, with no
      // synthetic momentum to filter, so it accumulates through the cooldown.
      state.touchAccum += delta;
      if (Math.abs(state.touchAccum) < HERO_FACE_POP.touchThreshold) return;
      const direction = state.touchAccum > 0 ? 1 : -1;
      // A step still animating from the *previous* contact leaves the
      // accumulated distance banked rather than discarding it, so a quick
      // second swipe lands the moment the rise finishes instead of being
      // silently eaten.
      if (!step(direction)) return;
      state.touchAccum = 0;
      state.touchStepped = true;
      if (!state.locked) state.touchCoasting = true;
    }

    function onTouchEnd() {
      state.touchCoasting = false;
      state.touchStepped = false;
      state.touchAccum = 0;
    }

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    // Mobile browser chrome (the URL bar) hiding/showing resizes the visible
    // viewport without always firing a 'resize' event, which alone can leave
    // this pin's start/end scroll offsets (captured at mount) stale. Same
    // safety net the other three pinned sections already carry; the Visual
    // Viewport listener catches what plain 'resize' misses on iOS Safari.
    function refreshTrigger() {
      ScrollTrigger.refresh();
    }
    window.addEventListener('resize', refreshTrigger);
    window.addEventListener('orientationchange', refreshTrigger);
    window.visualViewport?.addEventListener('resize', refreshTrigger);

    // Safety net for leaving the hero's pin zone by any means OTHER than our
    // own wheel/touch-driven release() — a TopNav anchor link, a keyboard
    // PageDown/End, or a scrollbar drag all move scrollTop without ever
    // firing 'wheel'/'touchmove'. onLeave/onLeaveBack are GSAP's own
    // scroll-position-based callbacks (they fire regardless of what moved
    // scrollTop), so they're the one place that can always catch this and
    // resync — in both directions, since an anchor link out of a pinned hero
    // is just as likely to exit upward as downward.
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
      onEnter: () => lock(1),
      onEnterBack: () => lock(-1),
      onLeave: syncUnlockedFromExternalScroll,
      onLeaveBack: syncUnlockedFromExternalScroll,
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
      state.risen = false;
      state.animating = false;
      state.wheelAccum = 0;
      state.touchAccum = 0;
      state.touchStepped = false;
      state.touchCoasting = false;
      state.cooldownUntil = 0;
      setDeparting(false);
      // Same in-flight-tween guard as lock().
      gsap.killTweensOf(face);
      gsap.set(face, { yPercent: 100 });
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
      window.removeEventListener('resize', refreshTrigger);
      window.removeEventListener('orientationchange', refreshTrigger);
      window.visualViewport?.removeEventListener('resize', refreshTrigger);
      window.removeEventListener('pageshow', onPageShow);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
    };
  }, [reducedMotion]);

  return (
    <header
      ref={heroRef}
      data-reveal-hero
      // No `border-b` here, deliberately — the hero/About divider lives on
      // About's own `border-t` instead (src/simple/About.tsx). A border on
      // THIS element paints outside its padding box, but `overflow-hidden`
      // clips descendants AT the padding box, so the face-peek photo could
      // never cover it: at full rise the border showed as a 1px rust/25
      // hairline (rgb(227,193,169) over beige) between the photo and the
      // bottom of the screen, and no amount of pushing the photo down could
      // reach it. Moving the same line onto the next section puts it below
      // the hero's bottom edge, where it is off-screen while the hero is
      // pinned and looks identical once scrolled past.
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden"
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
        // `bottom` is a negative 1svh, not 0. Two reasons, and the unit is
        // deliberate: `bottom: 0` resolves against the header's *padding*
        // box, so the header's own 1px `border-b` sat underneath this box —
        // leaving a measured hairline of border between the photo and the
        // viewport bottom on every single breakpoint at full rise (plus up
        // to another ~0.4px of sub-pixel rounding on fractional-height
        // viewports). Overhanging the edge instead means the photo is
        // cropped by the header's overflow-hidden rather than floated above
        // the edge, which is what "sitting on the bottom of the screen" is
        // supposed to look like. svh (not px) keeps that overhang the same
        // *proportion* of the screen everywhere, matching how the box's own
        // height is sized (64/72svh below), so it reads identically on a
        // phone and a desktop instead of vanishing on one and gaping on the
        // other.
        className="pointer-events-none absolute will-change-transform bottom-[-1svh] inset-x-0 mx-auto w-full aspect-[1536/1464] max-w-none sm:aspect-auto sm:w-fit sm:h-[64svh] sm:max-w-[92vw] lg:h-[72svh]"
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
          decoding="sync"
          loading="eager"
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
