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

  // Bilingual crossfade pauses (locked to English) once the hero actually
  // starts departing the viewport (the second gesture's retract/scroll, not
  // the first gesture's pop-up — the name is still front and center then,
  // with no reason to freeze) — so it doesn't visually fight the
  // parallax/fade-out on the way out. See `retract()` below for where
  // `departing` flips true.
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (departing) return;
    const id = setInterval(() => setShowHindi((v) => !v), LOOP_MS);
    return () => clearInterval(id);
  }, [departing]);

  useEffect(() => {
    if (departing) setShowHindi(false);
  }, [departing]);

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
      // Timestamp of the most recent qualifying wheel/touch input while
      // locked. Trackpad/mouse momentum from the SAME physical gesture that
      // triggered popUp() can easily keep firing events past the pop
      // animation's duration — without this, that leftover momentum gets
      // mistaken for a deliberate second gesture and immediately retracts
      // the photo (and jump-scrolls past the hero) in one continuous swipe,
      // which reads as a glitch rather than two intentional gestures.
      lastInputAt: 0,
      // True for one frame around unlock()'s own scrollTop jump. Jumping
      // straight from the pin's start to its end in a single synchronous
      // update makes ScrollTrigger spuriously re-fire onEnter (and re-lock)
      // before the onLeave that actually corresponds to this jump — an
      // artifact of the instantaneous crossing, not a real backward scroll.
      // Without this guard that phantom onEnter clobbers the `locked = false`
      // unlock() just set, so the very next real wheel event gets wrongly
      // captured and pinned right back to scrollTop 0.
      suppressPinCallbacks: false,
    };

    // Only allow arming for the retract once input has actually gone quiet
    // for a beat — not just once the pop animation's timer has elapsed —
    // so momentum still in flight from the gesture that triggered popUp()
    // can't immediately satisfy the "second gesture" check. Capped by
    // `deadline`: a real second gesture keeps producing qualifying wheel
    // events too, which would otherwise keep resetting `lastInputAt`
    // forever and never go quiet — trapping scroll input indefinitely
    // instead of just delaying the arm.
    const ARM_IDLE_MS = 200;
    const ARM_MAX_WAIT_MS = 500;
    function scheduleArm(deadline: number) {
      const now = performance.now();
      if (now - state.lastInputAt < ARM_IDLE_MS && now < deadline) {
        gsap.delayedCall(0.08, () => scheduleArm(deadline));
        return;
      }
      armForRetract();
    }

    // Stops trapping input and hands scroll back immediately — called the
    // instant the second gesture is recognized, not after the retract
    // animation finishes, so the page resumes scrolling in the same motion
    // as the photo sinking, not after a dead wait for it to finish.
    // Deliberately doesn't touch `pinned` — see retract() for why that
    // switch (position fixed → absolute) is deferred separately.
    function unlock() {
      state.locked = false;
      state.suppressPinCallbacks = true;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      const lenis = getActiveLenis();
      lenis?.start();
      if (trigger) {
        // Lenis tracks scroll position itself (targetScroll/animatedScroll),
        // independently of the DOM — writing scrollTop directly leaves Lenis
        // unaware of the jump, so its very next raf tick forces the real
        // scrollTop back to its own stale (pre-lock) target, undoing this
        // and freezing the page right back at the top. Routing the jump
        // through Lenis's own scrollTo (immediate, and forced since start()
        // above may not have taken effect within this same tick yet) keeps
        // its internal state in sync so it doesn't fight the jump.
        if (lenis) {
          lenis.scrollTo(trigger.end, { immediate: true, force: true });
        } else if (scrollerEl) {
          scrollerEl.scrollTop = trigger.end;
        }
        ScrollTrigger.update();
      }
      // See `suppressPinCallbacks` above — release the guard once the
      // spurious re-entry cascade from this jump has had a frame to settle.
      requestAnimationFrame(() => {
        state.suppressPinCallbacks = false;
      });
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
      // Holds the pin (page stays static) for at least as long as the photo
      // takes to finish rising, then arms for the second gesture instead of
      // releasing outright — the photo stays up until the user scrolls again.
      gsap.delayedCall(HERO_FACE_POP.duration + 0.05, () => scheduleArm(performance.now() + ARM_MAX_WAIT_MS));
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
      setDeparting(true);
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
      state.lastInputAt = performance.now();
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
      state.lastInputAt = performance.now();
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

    // Mobile browser chrome (the URL bar) hiding/showing as the page scrolls
    // resizes the *visible* viewport without necessarily firing a 'resize'
    // event on every browser — that alone can leave this pin's start/end
    // scroll offsets (captured at mount) stale, causing it to release too
    // early/late or never engage. Re-measuring on both 'resize' and
    // 'orientationchange', plus the Visual Viewport API where available,
    // keeps the pin's math matching what's actually on screen.
    function refresh() {
      ScrollTrigger.refresh();
    }
    window.addEventListener('resize', refresh);
    window.addEventListener('orientationchange', refresh);
    window.visualViewport?.addEventListener('resize', refresh);

    // Returning to this page via the back/forward cache (browser back/
    // forward, not a fresh navigation) resumes React with whatever gesture
    // state was frozen at the moment the user navigated away — if the face
    // had already been popped up, it'd stay popped on return with no new
    // gesture to justify it, covering the tagline the instant the page
    // reappears. `pageshow`'s `persisted` flag is exactly how the platform
    // tells these two cases apart; force the same "not yet interacted with"
    // reset a fresh mount gets whenever a restore is detected.
    function onPageShow(e: PageTransitionEvent) {
      if (!e.persisted) return;
      state.locked = false;
      state.popped = false;
      state.armed = false;
      state.wheelAccum = 0;
      state.suppressPinCallbacks = false;
      setLocked(false);
      setDeparting(false);
      setPinned(true);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
    }
    window.addEventListener('pageshow', onPageShow);

    function lock() {
      state.locked = true;
      state.popped = false;
      state.armed = false;
      state.wheelAccum = 0;
      setPinned(true);
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
    }

    // Re-entering from below (scrolling back up into the hero) re-arms the
    // pop/retract pair so it can replay, but must NOT call Lenis's own
    // `.stop()` the way the initial `lock()` does: Lenis ignores *all*
    // further wheel input while stopped, not just the downward direction
    // this is meant to capture — that previously froze upward scrolling
    // dead the instant this fired mid-glide, leaving the hero pinned at
    // whatever half-scrolled position Lenis happened to be at (the name
    // rendered cropped off the top). Re-targeting Lenis at its own current
    // position instead just kills the in-flight momentum without touching
    // its running state, so continuing to scroll up stays live.
    function rearmOnReentry() {
      state.locked = true;
      state.popped = false;
      state.armed = false;
      state.wheelAccum = 0;
      setPinned(true);
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      const lenis = getActiveLenis();
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    // Safety net for leaving the hero's pin zone by any means OTHER than
    // our own wheel/touch-driven retract() — a TopNav anchor link
    // (`<a href="#projects">`), a keyboard PageDown/End/Space, or a
    // scrollbar drag all move scrollTop without ever firing a 'wheel' or
    // 'touchmove' event, so retract()/unlock() (only ever called from
    // those handlers) never runs. `state.locked` would then stay stuck
    // true with the wheel/touch capture still globally registered, ready
    // to hijack the very next real wheel tick anywhere on the page —
    // snapping scrollTop back to 0 (pinScrollStill()) and popping the
    // photo over the tagline despite the user never having scrolled the
    // hero at all. onLeave is GSAP's own scroll-*position*-based callback
    // (unlike onWheel/onTouchMove, it fires no matter what moved
    // scrollTop), so it's the one place that can always catch this and
    // resync — including the normal case, where it's a harmless no-op
    // since retract() already set state.locked false itself.
    function syncUnlockedFromExternalScroll() {
      if (!state.locked) return;
      state.locked = false;
      state.popped = false;
      state.armed = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
      setLocked(false);
      setDeparting(false);
      setPinned(false);
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
      start: 'top top',
      end: '+=' + HERO_FACE_POP.pinDistance,
      onEnter: () => {
        if (state.suppressPinCallbacks) return;
        lock();
      },
      onEnterBack: () => {
        if (state.suppressPinCallbacks) return;
        setLocked(false);
        setDeparting(false);
        rearmOnReentry();
      },
      onLeave: syncUnlockedFromExternalScroll,
    });

    // The hero sits at the very top of the page, so its "start" condition is
    // already satisfied the instant this trigger is created — there's no
    // scroll crossing for GSAP to detect, so `onEnter` above never actually
    // fires for this initial state (it only fires on future transitions
    // into the zone, e.g. via onEnterBack later). Lock immediately instead
    // of waiting for a callback that was never going to come — but only if
    // the scroller is actually still at the top. This effect can also
    // re-run on a remount (e.g. a dev Fast Refresh of this or a shared
    // module) while the user has already scrolled well past the hero;
    // blindly locking then would start capturing wheel/touch input and
    // forcing scrollTop back to 0 the moment the user's next scroll tick
    // arrives (see pinScrollStill()), yanking them back up to a hero that
    // then pops the photo on the following gesture — from the outside that
    // looks exactly like "the photo is already covering the tagline and I
    // haven't even scrolled." If we're not at the top, sync to the resting
    // state a natural scroll-past would have left instead.
    if ((scrollerEl?.scrollTop ?? 0) < 1) {
      lock();
    } else {
      state.locked = false;
      state.popped = true;
      state.armed = false;
      setPinned(false);
    }

    return () => {
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
    };
  }, []);

  return (
    <header
      ref={heroRef}
      data-reveal-hero
      className="relative flex min-h-[100svh] w-full flex-col overflow-hidden border-b border-rust/25"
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
        // Below sm: width-driven (w-full, h-auto) so the photo spans the
        // entire mobile viewport edge to edge, its height simply following
        // the source image's own aspect ratio — bigger and, since there's no
        // height constraint to letterbox against, no leftover empty space
        // above/below it either. At sm and up there's room to keep the
        // original height-driven sizing instead, since a full-viewport-width
        // image would render disproportionately tall/zoomed on a wide screen.
        className="pointer-events-none bottom-0 inset-x-0 mx-auto w-full h-auto max-w-none sm:w-fit sm:h-[64svh] sm:max-w-[92vw] lg:h-[72svh]"
        style={{
          position: !reducedMotion && pinned ? 'fixed' : 'absolute',
          transform: `translateY(${reducedMotion || locked ? '0%' : '100%'})`,
          transition: reducedMotion ? undefined : `transform ${HERO_FACE_POP.duration}s ${HERO_FACE_POP.ease}`,
        }}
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
