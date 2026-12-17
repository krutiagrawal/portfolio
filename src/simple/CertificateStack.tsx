'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, CERTIFICATE_STACK, STEP_COOLDOWN_MS, getActiveLenis } from './scrollAnim';
import { SectionHeading } from './SectionHeading';

export type Certificate = { name: string; org: string; src: string; alt: string };

/** Depth = itemIndex - activeIndex. 0 is front-and-center, 1/2 peek out behind it, negative is stepped-past (off-screen above). */
function slotFor(depth: number) {
  if (depth === 0) return CERTIFICATE_STACK.front;
  if (depth < 0) return CERTIFICATE_STACK.exited;
  return CERTIFICATE_STACK.depths[depth - 1] ?? CERTIFICATE_STACK.depths[CERTIFICATE_STACK.depths.length - 1];
}

/** CSS transform string for a slot, used for the initial (pre-hydration/pre-GSAP) inline style so the resting stack never flashes fully overlapped before JS takes over. */
function slotTransform(slot: ReturnType<typeof slotFor>) {
  return `translate(${slot.x}px, calc(${slot.yPercent}% + ${slot.y}px)) rotate(${slot.rotate}deg) scale(${slot.scale})`;
}

/**
 * The Certifications section centerpiece: certificates rendered as a
 * physical stack, front card at full size, the rest peeking out behind it
 * at a growing offset/rotation. A single scroll gesture (one wheel notch /
 * touch swipe, trapped and threshold-debounced like SkillsWheel) steps the
 * active certificate by one — the front card flips up and off, the next
 * slides forward into its place. Every card's transform is a pure function
 * of `itemIndex - activeIndex`, so the same step also plays correctly in
 * reverse and the vertical index list can jump straight to any card.
 */
export function CertificateStack({ certs, kicker, title }: { certs: Certificate[]; kicker: string; title: string }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const activeIndexRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  // Lazy-initialized for the same reason as SkillsWheel: GSAP's pin
  // re-parents this section's DOM outside React's bookkeeping, so reduced
  // motion has to be known before the pin is ever created, not discovered
  // after in an effect.
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const goToRef = useRef<((index: number) => void) | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (mq.matches) {
        triggerRef.current?.kill();
        triggerRef.current = null;
      }
      setReducedMotion(mq.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section) return;

    gsap.registerPlugin(ScrollTrigger);
    // See Masthead's identical comment: teaches GSAP's own internal
    // resize-triggered refresh to ignore the mobile address-bar-collapsing
    // resize signature instead of blindly refreshing on it.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const scroller = scrollerEl ?? undefined;

    function goTo(index: number, opts: { instant?: boolean } = {}) {
      activeIndexRef.current = index;
      setActiveIndex(index);
      cardRefs.current.forEach((node, i) => {
        if (!node) return;
        const depth = i - index;
        const slot = slotFor(depth);
        const zIndex = depth < 0 ? 40 : 30 - depth * 10;
        const vars = {
          x: slot.x,
          y: slot.y,
          yPercent: slot.yPercent,
          rotate: slot.rotate,
          scale: slot.scale,
          opacity: slot.opacity,
          zIndex,
        };
        if (opts.instant) {
          gsap.set(node, vars);
        } else {
          gsap.to(node, { ...vars, duration: CERTIFICATE_STACK.duration, ease: CERTIFICATE_STACK.ease });
        }
      });
    }
    goToRef.current = goTo;

    // cooldownUntil: wheel input is ignored (not accumulated) until this
    // timestamp — see STEP_COOLDOWN_MS. Touch doesn't use this: see onTouchMove.
    const state = {
      locked: false,
      animating: false,
      wheelAccum: 0,
      touchAccum: 0,
      touchLastY: 0,
      touchCoasting: false,
      cooldownUntil: 0,
    };

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      const lenis = getActiveLenis();
      lenis?.start();
      // Lenis tracks scroll position itself, independently of the DOM, and
      // keeps doing so *only* while its own raf loop is actually running —
      // while stopped (lock() above calls .stop()), a non-wheel scroll (a
      // keyboard PageDown, another section's own release() jump) can move
      // the real scrollTop without Lenis ever finding out. Restarting it
      // with a stale target then had it visibly snap the page back to
      // wherever it *thought* it was before being stopped. Re-targeting it
      // at the current real scrollTop the moment it resumes keeps it
      // honest regardless of how long it was stopped or what moved the
      // page in the meantime.
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        const target = edge === 'end' ? trigger.end : trigger.start;
        // Same reasoning as unlock() above: a raw scrollTop write here is
        // invisible to Lenis, which would otherwise undo this exact jump on
        // its very next tick.
        const lenis = getActiveLenis();
        if (lenis) {
          lenis.scrollTo(target, { immediate: true, force: true });
        } else {
          scrollerEl.scrollTop = target;
        }
        ScrollTrigger.update();
      }
    }

    function step(direction: 1 | -1) {
      const next = activeIndexRef.current + direction;
      if (next < 0 || next >= certs.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      state.animating = true;
      state.cooldownUntil = performance.now() + CERTIFICATE_STACK.duration * 1000 + STEP_COOLDOWN_MS;
      goTo(next);
      gsap.delayedCall(CERTIFICATE_STACK.duration, () => {
        state.animating = false;
        // A swipe that queued up enough touchAccum for another step while
        // this one was still animating otherwise sits stranded here if the
        // finger already lifted before this fired — nothing else would ever
        // re-check it, since tryConsumeQueuedInput() is normally only
        // called from a live wheel/touch event.
        tryConsumeQueuedInput();
      });
    }

    // Fires the next queued step the instant one is due — called after every
    // new wheel/touch input *and* again once a step's animation finishes.
    // Previously, input that arrived while a step was still animating was
    // silently discarded (`if (state.animating) return` before accumulating
    // anything), so continuous scrolling — completely normal behavior — had
    // most of its events dropped on the floor. That read as the page having
    // stopped responding well before the next section, let alone this being
    // the last pinned section before the footer.
    function tryConsumeQueuedInput() {
      if (state.animating) return;
      if (Math.abs(state.wheelAccum) >= CERTIFICATE_STACK.wheelThreshold) {
        const direction = state.wheelAccum > 0 ? 1 : -1;
        state.wheelAccum = 0;
        step(direction);
        return;
      }
      if (Math.abs(state.touchAccum) >= CERTIFICATE_STACK.touchThreshold) {
        const direction = state.touchAccum > 0 ? 1 : -1;
        state.touchAccum = 0;
        step(direction);
      }
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (performance.now() < state.cooldownUntil) return;
      state.wheelAccum += e.deltaY;
      tryConsumeQueuedInput();
    }

    // Tracked unconditionally (not gated on state.locked) so it always
    // mirrors the finger's real last position — the pin can engage
    // (onEnter -> lock()) mid-gesture, between one touchmove and the next,
    // and gating this on `locked` left it stuck at a stale value for the
    // first touchmove after locking, producing a huge bogus delta.
    function onTouchStart(e: TouchEvent) {
      state.touchLastY = e.touches[0].clientY;
      state.touchCoasting = false;
    }

    function onTouchMove(e: TouchEvent) {
      const y = e.touches[0].clientY;
      const delta = state.touchLastY - y;
      state.touchLastY = y;

      // step()/release() just fired mid-gesture: once a touchmove in this
      // same finger contact has been preventDefault-ed, Chrome will NOT
      // resume native scrolling for the rest of that contact even after we
      // unlock and hand back to Lenis — it only re-evaluates scrollability
      // on the next touchstart. Keep driving real scroll by hand off the
      // same finger movement until it lifts.
      if (state.touchCoasting) {
        e.preventDefault();
        const lenis = getActiveLenis();
        if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop + delta, { immediate: true, force: true });
        return;
      }

      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      // Unlike wheel deltaY, a touchmove delta is the finger's own real,
      // instantaneous movement, not synthetic trackpad momentum — so unlike
      // onWheel below, this doesn't wait out state.cooldownUntil before
      // accumulating. tryConsumeQueuedInput() already won't act on it until
      // state.animating clears; withholding it here too on top of that just
      // threw away real swipe distance and made a continuous swipe stall.
      state.touchAccum += delta;
      tryConsumeQueuedInput();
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

    // Mobile browser chrome (the URL bar) hiding/showing resizes the
    // *visible* viewport without always firing a 'resize' event — that alone
    // can leave this pin's start/end scroll offsets (captured at mount)
    // stale. The Visual Viewport API listener catches what plain 'resize'
    // misses on iOS Safari.
    function refreshTrigger() {
      ScrollTrigger.refresh();
    }
    window.addEventListener('resize', refreshTrigger);
    window.addEventListener('orientationchange', refreshTrigger);
    window.visualViewport?.addEventListener('resize', refreshTrigger);

    function lock() {
      state.locked = true;
      state.wheelAccum = 0;
      state.touchAccum = 0;
      state.cooldownUntil = 0;
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
      // See SkillsWheel's identical comment: the scroller is a custom div,
      // so GSAP would otherwise default to transform-based pinning, which
      // stacks awkwardly with this section's own card transforms. Forcing
      // 'fixed' avoids that.
      pinType: 'fixed',
      start: 'top top',
      end: '+=' + CERTIFICATE_STACK.pinDistance,
      onEnter: () => {
        lock();
        goTo(0, { instant: true });
      },
      onEnterBack: () => {
        lock();
        goTo(certs.length - 1, { instant: true });
      },
      onLeave: unlock,
      onLeaveBack: unlock,
    });
    triggerRef.current = trigger;

    return () => {
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', refreshTrigger);
      window.removeEventListener('orientationchange', refreshTrigger);
      window.visualViewport?.removeEventListener('resize', refreshTrigger);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
      triggerRef.current = null;
      goToRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, certs]);

  if (reducedMotion) {
    return <CertificateStaticList certs={certs} />;
  }

  return (
    <div ref={sectionRef} className="relative w-full">
      <div
        // overflow-x-clip: the cards peeking out behind the front one are decorative and, on a narrow screen,
        // poke past the right edge, which would make the whole page swipe sideways
        className="flex h-svh w-full flex-col justify-center gap-8 overflow-x-clip"
        style={{ paddingTop: 'var(--nav-h, 64px)' }}
      >
        <SectionHeading kicker={kicker} title={title} />

        <div className="mx-auto flex w-full max-w-4xl items-center gap-6 sm:gap-16 lg:gap-28">
            {/* Vertical index — the folder's table of contents. Clicking a row jumps the stack straight to that card. */}
            <ol className="flex w-32 flex-shrink-0 flex-col gap-8 sm:w-48 lg:w-64">
              {certs.map((c, i) => (
                <li key={c.name}>
                  <button
                    type="button"
                    onClick={() => goToRef.current?.(i)}
                    className="group flex flex-col items-start gap-1 text-left"
                    aria-current={i === activeIndex}
                  >
                    <span
                      className={`font-mono text-xs transition-colors duration-300 ${
                        i === activeIndex ? 'text-rust' : 'text-rust/40 group-hover:text-rust/70'
                      }`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-display text-lg font-bold leading-tight transition-colors duration-300 sm:text-xl ${
                        i === activeIndex
                          ? 'text-brown dark:text-beige'
                          : 'text-brown/35 group-hover:text-brown/60 dark:text-beige/35 dark:group-hover:text-beige/60'
                      }`}
                    >
                      {c.name}
                    </span>
                    <span
                      className={`font-serif text-xs transition-colors duration-300 ${
                        i === activeIndex ? 'text-brown/60 dark:text-beige/60' : 'text-brown/25 dark:text-beige/25'
                      }`}
                    >
                      {c.org}
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            {/* The stack itself — front card centered, the rest peeking out behind it. Flush against the index column (no mx-auto) so the two don't drift apart on wide viewports. */}
            <div className="relative flex-1" style={{ perspective: 1200 }}>
              <div className="relative aspect-[4/3] w-full max-w-xl">
                {certs.map((c, i) => {
                  // Resting position (activeIndex 0) computed directly from `i`, not the
                  // `activeIndex` state — this only ever needs to be right for the very
                  // first paint, before GSAP takes over via direct DOM mutation. Deriving
                  // it from state instead would make every step() re-render these divs
                  // with a React-owned style object and stomp the in-flight GSAP tween.
                  const slot = slotFor(i);
                  return (
                    <div
                      key={c.name}
                      ref={(node) => {
                        cardRefs.current[i] = node;
                      }}
                      className="absolute inset-0 border border-rust/40 bg-beige p-2 shadow-[0_18px_40px_-12px_rgba(36,26,18,0.35)] dark:bg-brown sm:p-3"
                      style={{
                        transformOrigin: '50% 100%',
                        transform: slotTransform(slot),
                        opacity: slot.opacity,
                        zIndex: 30 - i * 10,
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.src} alt={c.alt} className="h-full w-full object-cover" draggable={false} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}

function CertificateStaticList({ certs }: { certs: Certificate[] }) {
  return (
    <ol className="flex flex-col gap-10 border-t border-rust/15 pt-8">
      {certs.map((c, i) => (
        <li key={c.name} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
          <div className="flex flex-shrink-0 flex-col gap-1 sm:w-56">
            <span className="font-mono text-xs text-rust/70">{String(i + 1).padStart(2, '0')}</span>
            <span className="font-display text-xl font-bold text-brown dark:text-beige">{c.name}</span>
            <span className="font-serif text-sm text-brown/60 dark:text-beige/60">{c.org}</span>
          </div>
          <div className="aspect-[4/3] w-full max-w-sm border border-rust/40 bg-beige p-2 dark:bg-brown">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.src} alt={c.alt} className="h-full w-full object-cover" />
          </div>
        </li>
      ))}
    </ol>
  );
}
