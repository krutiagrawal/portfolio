'use client';

import { useEffect, useRef, useState, type ComponentType, type SVGProps } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, SKILLS_WHEEL, getActiveLenis } from './scrollAnim';

export type SkillCluster = {
  label: string;
  items: string[];
  Illustration: ComponentType<SVGProps<SVGSVGElement>>;
};

/**
 * The Skills section centerpiece: a right-docked semicircle "window" onto a
 * six-sided drum (one panel per cluster) that spins around a horizontal axis
 * via CSS 3D transforms. Scrolling the section traps the page scroll (via a
 * capture-phase wheel/touch listener that pre-empts Lenis) and instead turns
 * the drum one cluster per notch/swipe; scrolling past the first or last
 * cluster releases the trap and lets the page continue normally.
 */
export function SkillsWheel({ clusters }: { clusters: SkillCluster[] }) {
  const count = clusters.length;
  const stepAngle = 360 / count;

  const sectionRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const drumRef = useRef<HTMLDivElement>(null);
  const illustrationRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [radius, setRadius] = useState(160);
  const [activeIndex, setActiveIndex] = useState(0);
  // Lazy-initialized (not discovered later in an effect): GSAP's pin
  // physically re-parents this section's DOM (wraps it in a spacer) once
  // created, outside React's bookkeeping. If the wheel mounted first and
  // reduced-motion only "arrived" afterward, swapping to the static grid
  // means React tries to remove nodes GSAP already restructured — a real
  // `removeChild` crash, not just a cosmetic glitch. Knowing the answer up
  // front means the pin is simply never created for these users.
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const triggerRef = useRef<ScrollTrigger | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      // Belt-and-braces for the rare case of the OS preference flipping
      // mid-session while the wheel is already pinned: tear the pin down
      // ourselves before the resulting re-render tries to swap the DOM out
      // from under it.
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
    const el = windowRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setRadius(width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const drum = drumRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section || !drum) return;

    gsap.registerPlugin(ScrollTrigger);
    const scroller = scrollerEl ?? undefined;

    const state = {
      activeIndex: 0,
      locked: false,
      animating: false,
      wheelAccum: 0,
      touchLastY: 0,
    };

    function activateCluster(index: number, opts: { instant?: boolean } = {}) {
      state.activeIndex = index;
      setActiveIndex(index);

      // Panel i's own local transform is rotateX(i * -stepAngle); the drum's
      // rotation has to cancel that out (index * +stepAngle) for panel
      // `index` to land at front — the two rotations are on the same axis
      // and simply add, so a matching sign here is what brings the *right*
      // panel forward instead of stepping through the cluster order backward.
      if (opts.instant) {
        gsap.set(drum, { rotationX: index * stepAngle });
      } else {
        state.animating = true;
        gsap.to(drum, {
          rotationX: index * stepAngle,
          duration: SKILLS_WHEEL.stepDuration,
          ease: SKILLS_WHEEL.ease,
          onComplete: () => {
            state.animating = false;
          },
        });
      }

      illustrationRefs.current.forEach((node, i) => {
        if (!node) return;
        if (i === index) {
          gsap.to(node, { opacity: 1, duration: SKILLS_WHEEL.illustrationDuration, ease: 'power2.inOut' });
          const lines = node.querySelectorAll('.illustration-line');
          gsap.fromTo(
            lines,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: SKILLS_WHEEL.illustrationDuration,
              ease: 'power2.out',
              stagger: 0.015,
            },
          );
        } else {
          gsap.to(node, { opacity: 0, duration: SKILLS_WHEEL.illustrationDuration * 0.6, ease: 'power2.inOut' });
        }
      });
    }

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
    }

    // Releasing forward/backward jumps straight through the pin's spacer
    // (SKILLS_WHEEL.pinDistance, consumed below) instead of leaving a dead
    // zone of empty scroll distance the user would otherwise have to scroll
    // through by hand once the wheel lets go.
    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        scrollerEl.scrollTop = edge === 'end' ? trigger.end : trigger.start;
        ScrollTrigger.update();
      }
    }

    function step(direction: 1 | -1) {
      if (state.animating) return;
      const next = state.activeIndex + direction;
      if (next < 0 || next > count - 1) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      activateCluster(next);
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.animating) return;
      state.wheelAccum += e.deltaY;
      if (Math.abs(state.wheelAccum) < SKILLS_WHEEL.wheelThreshold) return;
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
      if (Math.abs(delta) < SKILLS_WHEEL.touchThreshold) return;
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
      // Intercepting future wheel/touch events isn't enough — Lenis's own
      // inertial glide from momentum already in flight keeps animating
      // scrollTop for a while after the last input, so it has to be halted
      // directly or the section keeps sailing past while "locked".
      getActiveLenis()?.stop();
    }

    // A page can end shortly after Skills (short Certifications/Footer
    // content below it), leaving too little natural scroll distance for the
    // section to ever dock cleanly at the top of the viewport. `pin: true`
    // has GSAP insert its own spacer to guarantee that room regardless of
    // what follows; `release()` above jumps straight through it so it never
    // becomes a dead zone the user has to scroll through by hand.
    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
      start: 'top top',
      end: '+=' + SKILLS_WHEEL.pinDistance,
      onEnter: () => {
        lock();
        activateCluster(0, { instant: true });
      },
      onEnterBack: () => {
        lock();
        activateCluster(count - 1, { instant: true });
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
    };
  }, [count, stepAngle, reducedMotion]);

  if (reducedMotion) {
    return <SkillsStaticGrid clusters={clusters} />;
  }

  return (
    <div ref={sectionRef} className="relative w-full">
      <div className="relative mx-auto h-[70vh] max-h-[820px] min-h-[460px] w-full">
        <div className="absolute inset-y-0 left-0 flex w-2/3 items-center justify-center overflow-hidden">
          {clusters.map((cluster, i) => (
            <div
              key={cluster.label}
              ref={(node) => {
                illustrationRefs.current[i] = node;
              }}
              className="absolute inset-0 flex items-center justify-center px-6"
              style={{ opacity: i === activeIndex ? 1 : 0 }}
              aria-hidden={i !== activeIndex}
            >
              <cluster.Illustration className="h-2/3 w-2/3 max-w-[360px] text-rust dark:text-rust-light" />
            </div>
          ))}
        </div>

        <div
          ref={windowRef}
          className="absolute inset-y-0 right-0 rounded-l-full border-l-2 border-y-2 border-rust/40 bg-beige/40 shadow-[inset_8px_0_24px_-12px_rgba(179,80,44,0.35)] dark:bg-brown/40"
          style={{ width: 'min(33.333vw, 40vh)', aspectRatio: '1 / 2', margin: 'auto 0' }}
        >
          <div className="h-full w-full" style={{ perspective: radius * 1.5 }}>
            <div
              ref={drumRef}
              className="relative h-full w-full"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {clusters.map((cluster, i) => (
                <div
                  key={cluster.label}
                  className="absolute inset-0"
                  style={{
                    transform: `rotateX(${i * -stepAngle}deg) translateZ(${radius}px)`,
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                >
                  <ClusterPanel cluster={cluster} radius={radius} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Rounds to 2dp so server/client trig (V8 build differences can differ in the last float bit) always agree. */
function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function ClusterPanel({ cluster, radius }: { cluster: SkillCluster; radius: number }) {
  const cx = radius;
  const cy = radius;
  const arcR = radius * 0.72;
  const n = cluster.items.length;
  const spreadDeg = 140;
  const circleSize = round2(Math.max(26, Math.min(60, radius * 0.22)));

  return (
    <div className="relative h-full w-full">
      <div
        className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center px-1 text-center"
        style={{ left: round2(cx - radius * 0.52), top: round2(cy), width: round2(radius * 0.48) }}
      >
        <span
          className="min-w-0 break-words font-display font-black uppercase leading-tight tracking-tight text-brown dark:text-beige"
          style={{ fontSize: `clamp(10px, ${radius * 0.075}px, 17px)` }}
        >
          {cluster.label}
        </span>
      </div>
      {cluster.items.map((item, i) => {
        const angle = n === 1 ? 0 : -spreadDeg / 2 + (i * spreadDeg) / (n - 1);
        const rad = (angle * Math.PI) / 180;
        const x = round2(cx - arcR * Math.cos(rad));
        const y = round2(cy + arcR * Math.sin(rad));
        return (
          <div
            key={item}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-rust/50 bg-beige px-1 text-center dark:bg-brown"
            style={{ left: x, top: y, width: circleSize, height: circleSize }}
          >
            <span
              className="font-rajdhani font-semibold uppercase leading-[1.05] tracking-wide text-brown dark:text-beige"
              style={{ fontSize: `clamp(7px, ${circleSize * 0.22}px, 11px)` }}
            >
              {item}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function SkillsStaticGrid({ clusters }: { clusters: SkillCluster[] }) {
  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-10 border-t border-rust/15 pt-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-16 xl:grid-cols-4">
      {clusters.map((g) => (
        <div key={g.label}>
          <h3 className="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brown/60 dark:text-beige/60">
            {g.label}
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {g.items.map((item) => (
              <span
                key={item}
                className="border border-rust/30 px-2.5 py-1 font-rajdhani text-xs font-semibold uppercase tracking-wide text-brown dark:text-beige"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
