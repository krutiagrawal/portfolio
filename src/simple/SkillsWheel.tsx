'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, SKILLS_WHEEL, STEP_COOLDOWN_MS, getActiveLenis } from './scrollAnim';
import { SectionHeading } from './SectionHeading';
import { SKILL_LOGOS, type IconType } from './skillLogos';

export type SkillCluster = {
  label: string;
  items: string[];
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

// Cluster labels read as "X & Y" ("Deployment & Cloud") or "X, Y & Z" ("Deep
// Learning, NLP & Vision"). Splitting on the comma and ampersand and
// stacking each piece on its own line — the ampersand kept as its own line,
// the comma just a break point — lets each line be short enough to render
// at a normal, legible size — a single un-split line has to fit the *whole*
// label's width, which for the longer labels meant shrinking the font far
// enough to hurt legibility (see the fit-to-width scale in measure()).
// Labels with neither ("Machine Learning") are left as a single line.
function splitClusterLabel(label: string): string[] {
  const lines: string[] = [];
  for (const part of label.split(',')) {
    const piece = part.trim();
    const i = piece.indexOf(' & ');
    if (i === -1) {
      lines.push(piece);
    } else {
      lines.push(piece.slice(0, i), '&', piece.slice(i + 3));
    }
  }
  return lines;
}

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
  const headingWrapRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const illustrationRefs = useRef<Array<HTMLDivElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const labelTextRefs = useRef<Array<HTMLSpanElement | null>>([]);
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

  // Exposes the heading's own rendered height as a CSS var so the icon
  // illustration column (which now spans the section's full height instead
  // of sitting in the leftover space below the heading) can pad itself
  // clear of it exactly, rather than guessing a fixed offset that's wrong
  // the moment the heading's height changes across breakpoints or content.
  useEffect(() => {
    if (reducedMotion) return;
    const el = headingWrapRef.current;
    const section = sectionRef.current;
    if (!el || !section) return;
    const setVar = () => section.style.setProperty('--skills-heading-h', `${el.offsetHeight}px`);
    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    return () => ro.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const windowEl = windowRef.current;
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!section || !windowEl) return;

    gsap.registerPlugin(ScrollTrigger);
    // See Masthead's identical comment: teaches GSAP's own internal
    // resize-triggered refresh to ignore the mobile address-bar-collapsing
    // resize signature instead of blindly refreshing on it.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const scroller = scrollerEl ?? undefined;

    // Narrowing this for mobile once let the ring (and the decorative circle
    // riding on its radius) grow bigger within mobile's limited section
    // height, but it also pushed items 3 slots from center into the fade-out
    // band that used to keep them fully visible — the wheel looked like it
    // was missing pills at the top/bottom of the arc. Full visibility of
    // every item matters more than a slightly bigger circle, so this stays
    // matched to the desktop value.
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
    // Constant vertical px between adjacent pills' centers — see positionAll
    // for why this is linear rather than sine-based. Recomputed in measure()
    // alongside ringR, which it's a fixed multiple of.
    let verticalStep = 100;
    let lastActiveCluster = -1;
    let currentRotationDeg = 0;
    // Slightly tighter than pills' natural center-of-the-arc spacing
    // (ringR * anglePerItemRad, i.e. what the old sine-based layout gave
    // them right at front-center) — a deliberate, requested trim, not a
    // collision-avoidance number.
    const GAP_FACTOR = 0.8;

    function measure() {
      const rect = windowEl!.getBoundingClientRect();
      pivotX = rect.width;
      pivotY = rect.height / 2;
      // Width alone isn't enough to size the ring — if the available height
      // (now whatever's left below the in-flow heading) is tighter than what
      // the width-derived radius needs, pills at maxAngle land outside
      // [0, rect.height] and get clipped by this box's overflow-hidden.
      // Shrinking *only* the ring radius to compensate (an earlier version of
      // this fix) broke two other things at once: the decorative circle
      // stayed full-size while the ring shrank inside it (pills crossing
      // through the circle instead of orbiting outside it), and a smaller
      // radius at the same fixed angular spacing put adjacent pills closer
      // together in absolute terms (overlap). The fix is a single uniform
      // `wheelScale` applied to the ring, the circle, and the pills alike —
      // everything shrinks together, so the ring-outside-circle relationship
      // (RING_RATIO) and the pill-to-pill spacing both stay proportionally
      // identical to the full-size design, just smaller.
      // Chip size is read back from CSS (--chip-w/-h, set responsively in the
      // JSX below) rather than the CHIP_WIDTH/CHIP_HEIGHT constants directly —
      // mobile uses smaller pills than desktop so verticalStep (below) clears
      // each pill's own height by a comfortable margin even when the ring
      // window itself is narrow; using the constants here would size the ring
      // for desktop-sized pills while actually rendering the smaller mobile
      // ones, wasting the exact slack this is meant to create.
      const computedStyle = getComputedStyle(windowEl!);
      const chipW = parseFloat(computedStyle.getPropertyValue('--chip-w')) || CHIP_WIDTH;
      const chipH = parseFloat(computedStyle.getPropertyValue('--chip-h')) || CHIP_HEIGHT;
      const idealRingR = rect.width - chipW / 2 - EDGE_MARGIN;
      const neededHalfHeight = idealRingR * Math.sin(maxAngleRad) + chipH / 2 + EDGE_MARGIN;
      const availableHalfHeight = rect.height / 2;
      const wheelScale = Math.max(0.55, Math.min(1, availableHalfHeight / neededHalfHeight));
      ringR = idealRingR * wheelScale;
      verticalStep = ringR * anglePerItemRad * GAP_FACTOR;
      windowEl!.style.setProperty('--wheel-scale', String(wheelScale));

      // The decorative circle's own box, derived from this window's ACTUAL
      // measured size rather than a fixed svh fraction of the viewport.
      // `rounded-l-full` only reads as a true right-docked semicircle when
      // width === height / 2 (radius === width); anything else renders as a
      // stadium/curved-rectangle shape instead, with flat vertical walls
      // before the rounding starts. `ringR / RING_RATIO` mirrors the same
      // circle-to-ring relationship the ring's own CSS width formula
      // encodes (just computed off the real rendered radius instead of
      // re-deriving it) and gives the *widest* the circle could be; capping
      // that against half of this window's own rendered height (its other
      // hard limit) and then deriving height as exactly double whichever won
      // guarantees the semicircle ratio always holds, at the largest size
      // that fits both budgets — which, now that mobile no longer shares
      // this window's width with an icon column beside it, is usually the
      // width budget, occupying most of the window's own width.
      const circleW = Math.min(ringR / RING_RATIO, rect.height / 2);
      windowEl!.style.setProperty('--wheel-circle-w', `${circleW}px`);
      windowEl!.style.setProperty('--wheel-circle-h', `${circleW * 2}px`);

      // Cluster labels vary a lot in length ("Design & CMS" vs "Deep
      // Learning, NLP & Vision") but all share one fixed-width slot inside
      // the circle. At a shared font size, longer labels wrapped onto a
      // second line (or, per the hyphen points already in the label text,
      // hyphenated mid-word) instead of staying on one line inside the
      // circle. Measuring each label's natural (nowrap) width against its
      // slot and scaling it down (never up) keeps every label on one line
      // regardless of how long it is — the same fit-to-width approach the
      // Masthead name uses.
      labelTextRefs.current.forEach((textNode, i) => {
        const outerNode = labelRefs.current[i];
        if (!textNode || !outerNode) return;
        const available = outerNode.clientWidth;
        const natural = textNode.scrollWidth;
        if (!available || !natural) return;
        const fit = Math.min(1, (available / natural) * 0.96);
        // translate(-50%, -50%) re-centers on the label's own natural
        // (unscaled) box — see the JSX comment above for why text-align
        // alone can't do this once the label is wider than its slot.
        textNode.style.transform = `translate(-50%, -50%) scale(${fit})`;
      });
    }
    measure();
    document.fonts?.ready.then(measure).catch(() => {});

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
    // what keeps every pill a plain, level, uniformly-sized rectangle while
    // it visibly travels from the bottom of the arc, through front-center,
    // and out the top.
    function positionAll() {
      itemRefs.current.forEach((node, i) => {
        if (!node) return;
        // `offset` is this item's distance from front-center in *item*
        // units (continuous/fractional mid-tween, not just whole steps).
        // rad — still angle-based — drives X, for the same curved,
        // receding-into-depth look the arc always had.
        const offset = i - currentRotationDeg / SKILLS_WHEEL.anglePerItem;
        const rad = offset * anglePerItemRad;
        const absRad = Math.abs(rad);
        if (absRad > maxAngleRad + fadeBandRad) {
          node.style.opacity = '0';
          return;
        }
        const x = pivotX - ringR * Math.cos(rad);
        // Y is linear in `offset`, NOT ringR * sin(rad). Equal angular
        // spacing does not mean equal *vertical* spacing on a circular arc
        // — vertical distance between adjacent items is
        // ringR * (sin θ₂ - sin θ₁), which shrinks the closer θ gets to
        // ±90° (sine flattening out near its peak). That used to compress
        // pills together (even overlapping) near the edges of the arc
        // despite their angles being evenly spaced, which a per-pill scale
        // taper "fixed" by shrinking edge pills — but that just traded
        // overlap for pills of visibly different sizes. A constant,
        // linear step keeps every pill's gap identical (and every pill the
        // same size) regardless of how far out it's traveled.
        const y = pivotY + offset * verticalStep;
        const fade = Math.max(0, Math.min(1, (maxAngleRad + fadeBandRad - absRad) / fadeBandRad));
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
        node.style.opacity = String(fade);
        node.style.transform = 'translate(-50%, -50%)';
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
      touchAccum: 0,
      touchLastY: 0,
      touchCoasting: false,
      // Wheel input is ignored (not accumulated) until this timestamp — see
      // STEP_COOLDOWN_MS. Touch doesn't use this: see onTouchMove.
      cooldownUntil: 0,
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
      const duration = Math.max(0.35, distanceDeg / SKILLS_WHEEL.degPerSecond);
      state.animating = true;
      state.cooldownUntil = performance.now() + duration * 1000 + STEP_COOLDOWN_MS;
      gsap.to(rotationState, {
        deg: target,
        duration,
        ease: SKILLS_WHEEL.ease,
        onUpdate: () => {
          currentRotationDeg = rotationState.deg;
          positionAll();
        },
        onComplete: () => {
          state.animating = false;
          // A swipe that queued up enough touchAccum for another step while
          // this one was still animating otherwise sits stranded here if the
          // finger already lifted before this fired — nothing else would
          // ever re-check it, since tryConsumeQueuedInput() is normally only
          // called from a live wheel/touch event.
          tryConsumeQueuedInput();
        },
      });
    }

    function unlock() {
      state.locked = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      const lenis = getActiveLenis();
      lenis?.start();
      // Lenis tracks scroll position itself, independently of the DOM, and
      // keeps doing so *only* while it's actively running its own raf loop
      // — while stopped (lock() above calls .stop()), a non-wheel scroll
      // (a keyboard PageDown, another section's own release() jump) can
      // move the real scrollTop without Lenis ever finding out. Restarting
      // it with a stale target then had it visibly snap the page back to
      // wherever it *thought* it was before being stopped. Re-targeting it
      // at the current real scrollTop the moment it resumes keeps it
      // honest regardless of how long it was stopped or what moved the
      // page in the meantime.
      if (lenis && scrollerEl) lenis.scrollTo(scrollerEl.scrollTop, { immediate: true, force: true });
    }

    // Releasing forward/backward jumps straight through the pin's spacer
    // instead of leaving a dead zone of empty scroll distance the user
    // would otherwise have to scroll through by hand once the wheel lets go.
    function release(edge: 'start' | 'end') {
      unlock();
      if (scrollerEl && trigger) {
        const target = edge === 'end' ? trigger.end : trigger.start;
        // Same reasoning as unlock() above: a raw scrollTop write here is
        // invisible to Lenis, which would otherwise undo this exact jump on
        // its very next tick. Routing it through Lenis's own scrollTo keeps
        // its internal target in sync with the jump instead of fighting it.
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
      const next = state.activeCluster + direction;
      if (next < 0 || next >= clusters.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      goTo(next);
    }

    // Fires the next queued step the instant one is due — called after every
    // new wheel/touch input *and* again once a step's animation finishes.
    // Previously, input that arrived mid-animation (a multi-item cluster jump
    // can take over a second at SKILLS_WHEEL.degPerSecond) was silently
    // discarded rather than queued, so continuous scrolling — completely
    // normal behavior — had most of its events dropped. That read as the
    // page having stopped responding well before reaching the next section.
    function tryConsumeQueuedInput() {
      if (state.animating) return;
      if (Math.abs(state.wheelAccum) >= SKILLS_WHEEL.wheelThreshold) {
        const direction = state.wheelAccum > 0 ? 1 : -1;
        state.wheelAccum = 0;
        step(direction);
        return;
      }
      if (Math.abs(state.touchAccum) >= SKILLS_WHEEL.touchThreshold) {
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
      // The scroller is a custom div, not window/body, so GSAP would
      // otherwise default to pinning via a CSS transform (to play nice with
      // transformed ancestors) instead of position:fixed. That transform
      // itself becomes a new containing block for any position:fixed
      // descendant and stacks awkwardly with the transforms this section
      // already applies to its own pills/cards, which is a likely source of
      // the "screen shakes" jank during pinned scroll. Forcing 'fixed' here
      // is safe since no ancestor between this section and the real
      // viewport has its own transform.
      pinType: 'fixed',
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
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', refreshTrigger);
      window.removeEventListener('orientationchange', refreshTrigger);
      window.visualViewport?.removeEventListener('resize', refreshTrigger);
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
        className="flex h-svh w-full flex-col lg:relative lg:block"
        style={{ paddingTop: 'var(--nav-h, 64px)' }}
      >
        {/* Constrained to (at most) half the section width at sm and up and
            layered on top of the wheel row below instead of sitting above it
            in its own full-width flex row — a full-width heading pushed the
            whole wheel row down by its own height there, leaving the
            top-right quarter of the section empty and forcing the circle+
            pills into only what was left below. Freeing that space lets the
            circle grow tall enough for its cluster label to actually read at
            a normal size instead of being shrunk down to fit (see the
            fit-to-width scale in measure() below) and, on narrow windows,
            overflowing the circle's own right edge. Below sm the wheel row
            sits BELOW this in normal flow instead (see the row's own
            comment), so full width here doesn't cost it anything. */}
        <div ref={headingWrapRef} // the heading is dropped on a very short screen (landscape phone): the wheel needs that height more
        className="relative z-10 w-full flex-shrink-0 lg:w-1/2 [@media(max-height:520px)]:hidden">
          <SectionHeading kicker={kicker} title={title} />
        </div>
        {/* Below lg: a normal-flow flex column, in order — ring/circle first
            (grows to fill whatever's left after the icon row's fixed
            height), icon logos in row-grids second — instead of the side-by-
            side absolute overlap sm and up uses. Icons no longer need to
            share width with the ring, so the ring can grow across nearly the
            full viewport width. At sm and up: back to the original absolute
            box spanning the section's full height, overlapping the heading
            (top-* clears the sticky nav bar for the topmost pill — this row
            used to start at the very top of the section, and a pill riding
            near the top of the arc rides right up against that line with no
            breathing room). */}
        <div
          // Pill-chip size and the ring window's own width cap/baseline, as
          // CSS custom properties rather than plain constants — measure()
          // (above) reads --chip-w/-h back via getComputedStyle so the ring
          // geometry always matches whichever breakpoint is actually
          // rendering. Mobile gets smaller pills, a much wider cap (94% —
          // there's no icon column beside it to clear anymore), and a bigger
          // --ring-svh-base (the width formula's baseline term) so that cap
          // is reliably what ends up binding. Desktop's --ring-cap is 100%
          // (a no-op) since the original svh-based formula never needed
          // capping there.
          className="relative mt-2 flex min-h-0 flex-1 flex-row gap-1 [--chip-w:104px] [--chip-h:42px] [--chip-font:12px] [--ring-svh-base:46svh] [--ring-cap:94%] md:[--chip-w:124px] md:[--chip-h:54px] md:[--chip-font:14px] lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-8 lg:mx-auto lg:mt-0 lg:block lg:w-[calc(100%+3rem)] lg:-mr-12 lg:[--chip-w:130px] lg:[--chip-h:64px] lg:[--chip-font:16px] lg:[--ring-svh-base:30svh] lg:[--ring-cap:100%]"
        >
          <div
            ref={windowRef}
            // Below lg: in flow, order-1 (drawn first/on top), flex-1 so it
            // takes whatever height is left after the icon row below it,
            // ml-auto to keep the same "docked to the right edge" look even
            // though it's now nearly full width. At sm and up: back to the
            // original absolute right-docked box spanning the row's full
            // height.
            className="relative order-2 h-full min-h-0 min-w-0 flex-1 overflow-hidden lg:absolute lg:right-0 lg:top-1/2 lg:order-none lg:ml-0 lg:block lg:flex-none lg:-translate-y-1/2"
            style={{
              // Capped against --ring-cap (a share of the row's own width,
              // set responsively above) rather than just a bare svh value —
              // on a narrow-but-tall phone, svh (a height unit) can easily
              // exceed the space actually available, running past the
              // row's own edge. --chip-w (also set above) keeps the
              // "+ pill half-width" term matching whichever pill size is
              // actually rendering. measure() reads this element's real
              // rendered width back out afterward, so the ring/pill geometry
              // always follows whichever branch of this min() won.
              width: `min(calc(var(--ring-svh-base, 30svh) * ${RING_RATIO} + (var(--chip-w) / 2 + ${EDGE_MARGIN + 20}px)), var(--ring-cap, 36%))`,
              // Below sm this is inert — flex-basis:0% from flex-1 wins the
              // main-axis (height, in a column flex container) size instead,
              // so the window just grows to fill whatever's left after the
              // icon row. At sm and up (position:absolute, no longer a flex
              // item) this is what actually gives it a height at all, same
              // as the original design: 100% of the row's own full height.
              height: '100%',
            }}
          >
            {/* Small, static, purely decorative — the wheel of pills orbits outside it.
                Sized off --wheel-circle-w/-h (set in measure() from this box's
                own real measured size, not a fixed svh fraction) so it always
                nests inside the window above without overflowing past its
                edge or, on a short window under the sticky nav, past its
                bottom. */}
            <div
              className="absolute right-0 top-1/2 -translate-y-1/2 rounded-l-full border-l-2 border-y-2 border-rust/40 bg-beige/40 shadow-[inset_8px_0_24px_-12px_rgba(179,80,44,0.35)] dark:bg-brown/40"
              style={{ width: 'var(--wheel-circle-w, 30svh)', height: 'var(--wheel-circle-h, 60svh)' }}
            >
              {clusters.map((cluster, i) => (
                <span
                  key={cluster.label}
                  ref={(node) => {
                    labelRefs.current[i] = node;
                  }}
                  className="absolute left-1/2 top-1/2 w-[70%] min-w-0 -translate-x-1/2 -translate-y-1/2 px-1 font-display font-black uppercase leading-tight tracking-tight text-brown dark:text-beige"
                  style={{ opacity: i === activeIndex ? 1 : 0, fontSize: 'calc(var(--wheel-scale, 1) * 20px)' }}
                >
                  {/* `text-align: center` doesn't help once the natural
                      (unscaled) text is wider than this box — a browser
                      centering an over-wide inline box falls back to
                      start-alignment instead of overflowing symmetrically,
                      so the label rendered flush against this box's own
                      left edge and spilled out past the circle (and even
                      past the viewport) on the right. `left-1/2` +
                      `translate(-50%, -50%)` (paired with `scale()` in
                      measure() below) centers on the label's own natural
                      dimensions instead, which stays correct regardless of
                      how much wider than its box the text naturally is.
                      Sized off its widest LINE (not the whole un-split
                      label — see splitClusterLabel) since the lines stack
                      instead of running together. */}
                  <span
                    ref={(node) => {
                      labelTextRefs.current[i] = node;
                    }}
                    className="absolute left-1/2 top-1/2 flex flex-col items-center"
                  >
                    {splitClusterLabel(cluster.label).map((line, li) => (
                      <span key={li} lang="en" className="whitespace-nowrap">
                        {line}
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </div>

            {flatItems.map((flatItem, i) => (
              <div
                key={`${flatItem.clusterIndex}-${flatItem.text}`}
                ref={(node) => {
                  itemRefs.current[i] = node;
                }}
                className="absolute flex items-center justify-center rounded-md border border-rust/50 bg-beige px-1 text-center dark:bg-brown"
                style={{
                  width: 'calc(var(--wheel-scale, 1) * var(--chip-w))',
                  height: 'calc(var(--wheel-scale, 1) * var(--chip-h))',
                  left: 0,
                  top: 0,
                  opacity: 0,
                }}
              >
                <span
                  lang="en"
                  className="w-full min-w-0 hyphens-auto break-words font-rajdhani font-semibold uppercase leading-[1.15] tracking-wide text-brown dark:text-beige"
                  style={{ fontSize: 'calc(var(--wheel-scale, 1) * var(--chip-font))' }}
                >
                  {flatItem.text}
                </span>
              </div>
            ))}
          </div>

          {/* Below lg: order-1 (a column on the left, beside the ring), a
              icon-grids instead of sharing height/width with the ring via
              absolute overlap. At sm and up: back to the original absolute
              box on the row's left, overlapping the heading (paddingTop
              clears it there — see --icon-heading-pad below — but is zeroed
              out below sm since there's no overlap to clear). */}
          <div
            className="relative order-1 h-full w-12 flex-shrink-0 overflow-hidden [--icon-heading-pad:0px] [--icon-max:2.25rem] [container-type:size] md:w-20 md:[--icon-max:3.25rem] lg:absolute lg:inset-y-0 lg:left-0 lg:order-none lg:h-auto lg:w-[46%] lg:[container-type:normal] xl:w-2/3 lg:[--icon-heading-pad:var(--skills-heading-h,0px)]"
            style={{ paddingTop: 'var(--icon-heading-pad)' }}
          >
            {clusters.map((cluster, i) => {
              const logos = cluster.items
                .map((item) => ({ item, Icon: SKILL_LOGOS[item] }))
                .filter((entry): entry is { item: string; Icon: IconType } => Boolean(entry.Icon));
              return (
                <div
                  key={cluster.label}
                  ref={(node) => {
                    illustrationRefs.current[i] = node;
                  }}
                  // content-center packs a short grid's rows at the vertical
                  // center of this box instead of stretching them across its
                  // full height.
                  className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 lg:grid lg:grid-cols-3 lg:content-center lg:place-items-center lg:gap-x-6 lg:gap-y-10 lg:px-8 xl:grid-cols-4 xl:gap-x-8 xl:gap-y-14 xl:px-12"
                  style={{ opacity: i === activeIndex ? 1 : 0 }}
                  aria-hidden={i !== activeIndex}
                >
                  {logos.map(({ item, Icon }) => (
                    <Icon
                      key={item}
                      aria-label={item}
                      className="size-[var(--icon-px)] flex-shrink-0 text-rust dark:text-rust-light lg:h-16 lg:w-16 xl:h-20 xl:w-20"
                      style={{ ['--icon-px' as string]: `min(var(--icon-max), calc((100cqh - ${(logos.length - 1) * 6}px) / ${logos.length}))` }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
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
