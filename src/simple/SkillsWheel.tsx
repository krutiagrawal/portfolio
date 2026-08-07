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

type FlatItem = { text: string; clusterIndex: number };

// Pill size in plain screen px. Bigger than the wheel needs room for, on
// purpose — pills now orbit *outside* the small decorative circle instead of
// being squeezed onto its curve, so their size is set by legibility, not by
// how much of the circle's own edge they have to fit along.
const CHIP_WIDTH = 130;
const CHIP_HEIGHT = 64;
const CHIP_FONT = 16;
// How much further out than the decorative circle's own radius the pill
// ring sits — the gap between the circle's edge and the pills.
const RING_RATIO = 1.35;
// Small safety buffer subtracted from the computed ring radius so a pill
// right at the edge of the visible arc never renders a sliver past the
// window's own right edge.
const EDGE_MARGIN = 6;

/**
 * The Skills section centerpiece: a small, static, right-docked semicircle
 * (purely decorative — it doesn't move) beside a wheel of every item across
 * every cluster. A single scroll gesture (one wheel notch / touch swipe,
 * trapped and threshold-debounced like a carousel) turns the wheel by
 * exactly one cluster's worth of items — all of the current cluster's pills
 * stream out and the next cluster's stream in, each individually traveling
 * the ring (entering the bottom of the visible arc, sweeping through
 * front-center, exiting the top) rather than a rigid panel swing. The
 * cluster label and illustration crossfade the moment the front-center item
 * belongs to a different cluster.
 */
export function SkillsWheel({ clusters, kicker, title }: { clusters: SkillCluster[]; kicker: string; title: string }) {
  const flatItems: FlatItem[] = clusters.flatMap((cluster, clusterIndex) =>
    cluster.items.map((text) => ({ text, clusterIndex })),
  );

  const sectionRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const pinnedHeadingRef = useRef<HTMLDivElement>(null);
  const illustrationRefs = useRef<Array<HTMLDivElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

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
    if (reducedMotion) return;
    const section = sectionRef.current;
    const windowEl = windowRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section || !windowEl) return;

    gsap.registerPlugin(ScrollTrigger);
    const scroller = scrollerEl ?? undefined;

    const maxAngleRad = (SKILLS_WHEEL.maxAngle * Math.PI) / 180;
    const anglePerItemRad = (SKILLS_WHEEL.anglePerItem * Math.PI) / 180;
    // How far past maxAngle an item fades out over, so it disappears
    // smoothly instead of popping out right at the visible edge.
    const fadeBandRad = anglePerItemRad * 0.6;

    // The window's own width is set in CSS from the decorative circle's
    // size (`calc(<circle width> * <ring ratio> + pill half-width + edge
    // margin)`), so measuring the window directly gives the ring radius
    // without a second element to track.
    let ringR = 400;
    let pivotX = 480;
    let pivotY = 425;
    let lastActiveCluster = -1;
    let currentRotationDeg = 0;

    function measure() {
      const rect = windowEl!.getBoundingClientRect();
      pivotX = rect.width;
      pivotY = rect.height / 2;
      ringR = rect.width - CHIP_WIDTH / 2 - EDGE_MARGIN;
    }
    measure();

    function crossfadeTo(clusterIndex: number) {
      if (clusterIndex === lastActiveCluster) return;
      lastActiveCluster = clusterIndex;
      setActiveIndex(clusterIndex);
      labelRefs.current.forEach((node, i) => {
        if (!node) return;
        gsap.to(node, {
          opacity: i === clusterIndex ? 1 : 0,
          duration: SKILLS_WHEEL.crossfadeDuration,
          ease: 'power1.out',
        });
      });
      illustrationRefs.current.forEach((node, i) => {
        if (!node) return;
        if (i === clusterIndex) {
          gsap.to(node, { opacity: 1, duration: SKILLS_WHEEL.crossfadeDuration, ease: 'power2.inOut' });
          const lines = node.querySelectorAll('.illustration-line');
          gsap.fromTo(
            lines,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: SKILLS_WHEEL.crossfadeDuration,
              ease: 'power2.out',
              stagger: 0.015,
            },
          );
        } else {
          gsap.to(node, { opacity: 0, duration: SKILLS_WHEEL.crossfadeDuration * 0.7, ease: 'power2.inOut' });
        }
      });
    }

    // Every item's angle is its fixed slot (i * anglePerItem) offset by the
    // wheel's current rotation — no per-item tween, no rotation transform on
    // the pill itself. Position is the *only* thing that changes, which is
    // what keeps every pill a plain, level rectangle while it visibly travels
    // from the bottom of the arc, through front-center, and out the top.
    function positionAll() {
      itemRefs.current.forEach((node, i) => {
        if (!node) return;
        const rad = i * anglePerItemRad - (currentRotationDeg * Math.PI) / 180;
        const absRad = Math.abs(rad);
        if (absRad > maxAngleRad + fadeBandRad) {
          node.style.opacity = '0';
          return;
        }
        const x = pivotX - ringR * Math.cos(rad);
        const y = pivotY + ringR * Math.sin(rad);
        const fade = Math.max(0, Math.min(1, (maxAngleRad + fadeBandRad - absRad) / fadeBandRad));
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
        node.style.opacity = String(fade);
      });

      const nearestIndex = Math.max(0, Math.min(flatItems.length - 1, Math.round(currentRotationDeg / SKILLS_WHEEL.anglePerItem)));
      crossfadeTo(flatItems[nearestIndex].clusterIndex);
    }

    const ro = new ResizeObserver(() => {
      measure();
      positionAll();
    });
    ro.observe(windowEl);

    // Each cluster's target rotation is the angle that puts its *first*
    // item at front-center — i.e. the flat index of that item times
    // anglePerItem. Jumping straight from one cluster's target to the
    // next's sweeps through every item in between (the rest of the current
    // cluster, then into the next one), which is what makes "one scroll"
    // read as the whole cluster streaming out and the next streaming in,
    // using the exact same per-item motion positionAll already drives.
    const clusterStartAngle: number[] = [];
    let flatIndex = 0;
    clusters.forEach((cluster, clusterIndex) => {
      // Every other cluster gets its "back" half of the arc filled by the
      // previous cluster's trailing items streaming past, so centering on
      // its own first item still reads as a full spread. The very first
      // cluster has no earlier items to do that, so centering on its first
      // item would leave half the arc empty — centering on its middle item
      // instead fills both sides from within the cluster itself.
      const centerOffset = clusterIndex === 0 ? Math.floor((cluster.items.length - 1) / 2) : 0;
      clusterStartAngle.push((flatIndex + centerOffset) * SKILLS_WHEEL.anglePerItem);
      flatIndex += cluster.items.length;
    });

    const rotationState = { deg: 0 };
    const state = {
      activeCluster: 0,
      locked: false,
      animating: false,
      wheelAccum: 0,
      touchLastY: 0,
    };

    function goTo(clusterIndex: number, opts: { instant?: boolean } = {}) {
      state.activeCluster = clusterIndex;
      const target = clusterStartAngle[clusterIndex];
      if (opts.instant) {
        rotationState.deg = target;
        currentRotationDeg = target;
        positionAll();
        return;
      }
      // Constant angular speed rather than a fixed duration, so a jump
      // across a 10-item cluster takes proportionally longer than a 6-item
      // one instead of the same items visibly moving faster to fit.
      const distanceDeg = Math.abs(target - rotationState.deg);
      state.animating = true;
      gsap.to(rotationState, {
        deg: target,
        duration: Math.max(0.35, distanceDeg / SKILLS_WHEEL.degPerSecond),
        ease: SKILLS_WHEEL.ease,
        onUpdate: () => {
          currentRotationDeg = rotationState.deg;
          positionAll();
        },
        onComplete: () => {
          state.animating = false;
        },
      });
    }

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
      if (pinnedHeadingRef.current) {
        gsap.to(pinnedHeadingRef.current, { opacity: 0, duration: 0.25, ease: 'power1.out' });
      }
    }

    // Releasing forward/backward jumps straight through the pin's spacer
    // instead of leaving a dead zone of empty scroll distance the user
    // would otherwise have to scroll through by hand once the wheel lets go.
    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        scrollerEl.scrollTop = edge === 'end' ? trigger.end : trigger.start;
        ScrollTrigger.update();
      }
    }

    function step(direction: 1 | -1) {
      if (state.animating) return;
      const next = state.activeCluster + direction;
      if (next < 0 || next >= clusters.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      goTo(next);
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
      if (pinnedHeadingRef.current) {
        gsap.to(pinnedHeadingRef.current, { opacity: 1, duration: 0.35, ease: 'power1.out' });
      }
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
        goTo(0, { instant: true });
      },
      onEnterBack: () => {
        lock();
        goTo(clusters.length - 1, { instant: true });
      },
      onLeave: unlock,
      onLeaveBack: unlock,
    });
    triggerRef.current = trigger;

    return () => {
      ro.disconnect();
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      if (scrollerEl) scrollerEl.style.touchAction = '';
      trigger.kill();
      triggerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, clusters]);

  if (reducedMotion) {
    return <SkillsStaticGrid clusters={clusters} />;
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
      <div className="relative mx-auto h-svh w-[calc(100%+1rem)] -mr-4 sm:w-[calc(100%+2rem)] sm:-mr-8 lg:w-[calc(100%+3rem)] lg:-mr-12">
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
          className="absolute right-0 top-1/2 -translate-y-1/2 overflow-hidden"
          style={{ width: `calc(30svh * ${RING_RATIO} + ${CHIP_WIDTH / 2 + EDGE_MARGIN + 20}px)`, height: '100svh' }}
        >
          {/* Small, static, purely decorative — the wheel of pills orbits outside it. */}
          <div
            className="absolute right-0 top-1/2 -translate-y-1/2 rounded-l-full border-l-2 border-y-2 border-rust/40 bg-beige/40 shadow-[inset_8px_0_24px_-12px_rgba(179,80,44,0.35)] dark:bg-brown/40"
            style={{ width: '30svh', height: '60svh' }}
          >
            {clusters.map((cluster, i) => (
              <span
                key={cluster.label}
                ref={(node) => {
                  labelRefs.current[i] = node;
                }}
                lang="en"
                className="absolute left-1/2 top-1/2 w-[70%] min-w-0 -translate-x-1/2 -translate-y-1/2 hyphens-auto break-words px-1 text-center font-display font-black uppercase leading-tight tracking-tight text-brown dark:text-beige"
                style={{ opacity: i === activeIndex ? 1 : 0, fontSize: 'clamp(15px, 3.2svh, 24px)' }}
              >
                {cluster.label}
              </span>
            ))}
          </div>

          {flatItems.map((flatItem, i) => (
            <div
              key={`${flatItem.clusterIndex}-${flatItem.text}`}
              ref={(node) => {
                itemRefs.current[i] = node;
              }}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-rust/50 bg-beige px-1 text-center dark:bg-brown"
              style={{ width: CHIP_WIDTH, height: CHIP_HEIGHT, left: 0, top: 0, opacity: 0 }}
            >
              <span
                lang="en"
                className="w-full min-w-0 hyphens-auto break-words font-rajdhani font-semibold uppercase leading-[1.15] tracking-wide text-brown dark:text-beige"
                style={{ fontSize: CHIP_FONT }}
              >
                {flatItem.text}
              </span>
            </div>
          ))}
        </div>
      </div>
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
