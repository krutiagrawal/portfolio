'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, CERTIFICATE_STACK, getActiveLenis } from './scrollAnim';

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
  const pinnedHeadingRef = useRef<HTMLDivElement>(null);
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

    const state = { locked: false, animating: false, wheelAccum: 0, touchLastY: 0 };

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
      if (pinnedHeadingRef.current) {
        gsap.to(pinnedHeadingRef.current, { opacity: 0, duration: 0.25, ease: 'power1.out' });
      }
    }

    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        scrollerEl.scrollTop = edge === 'end' ? trigger.end : trigger.start;
        ScrollTrigger.update();
      }
    }

    function step(direction: 1 | -1) {
      if (state.animating) return;
      const next = activeIndexRef.current + direction;
      if (next < 0 || next >= certs.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      state.animating = true;
      goTo(next);
      gsap.delayedCall(CERTIFICATE_STACK.duration, () => {
        state.animating = false;
      });
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.animating) return;
      state.wheelAccum += e.deltaY;
      if (Math.abs(state.wheelAccum) < CERTIFICATE_STACK.wheelThreshold) return;
      const direction = state.wheelAccum > 0 ? 1 : -1;
      state.wheelAccum = 0;
      step(direction);
    }

    function onTouchStart(e: TouchEvent) {
      if (!state.locked) return;
      state.touchLastY = e.touches[0].clientY;
    }

    function onTouchMove(e: TouchEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.animating) return;
      const y = e.touches[0].clientY;
      const delta = state.touchLastY - y;
      if (Math.abs(delta) < CERTIFICATE_STACK.touchThreshold) return;
      state.touchLastY = y;
      step(delta > 0 ? 1 : -1);
    }

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });

    function lock() {
      state.locked = true;
      state.wheelAccum = 0;
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
      if (pinnedHeadingRef.current) {
        gsap.to(pinnedHeadingRef.current, { opacity: 1, duration: 0.35, ease: 'power1.out' });
      }
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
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
        ref={pinnedHeadingRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col items-start opacity-0 sm:left-8 sm:top-8 lg:left-12 lg:top-10"
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-rust/50" />
          <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">{kicker}</p>
        </div>
        <h3 className="font-display text-4xl font-black uppercase tracking-tight text-brown dark:text-beige sm:text-5xl lg:text-6xl">
          {title}
        </h3>
        <div className="mt-4 flex w-20 flex-col gap-[3px] sm:w-24">
          <span className="h-[3px] w-full bg-rust" />
          <span className="h-px w-full bg-rust/50" />
        </div>
      </div>

      <div className="flex h-svh w-full items-center gap-6 sm:gap-10 lg:gap-16">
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
                  className={`font-display text-base font-bold leading-tight transition-colors duration-300 sm:text-lg ${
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

        {/* The stack itself — front card centered, the rest peeking out behind it. */}
        <div className="relative flex-1" style={{ perspective: 1200 }}>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-xl">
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
  );
}

function CertificateStaticList({ certs }: { certs: Certificate[] }) {
  return (
    <ol className="flex flex-col gap-10 border-t border-rust/15 pt-8">
      {certs.map((c, i) => (
        <li key={c.name} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
          <div className="flex flex-shrink-0 flex-col gap-1 sm:w-56">
            <span className="font-mono text-xs text-rust/70">{String(i + 1).padStart(2, '0')}</span>
            <span className="font-display text-lg font-bold text-brown dark:text-beige">{c.name}</span>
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
