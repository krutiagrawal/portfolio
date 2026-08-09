'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, PROJECTS_CAROUSEL, STEP_COOLDOWN_MS, getActiveLenis } from './scrollAnim';
import { SectionHeading } from './SectionHeading';
import { ProjectMedia } from './ProjectMedia';
import { ProjectDialog } from './ProjectDialog';

export type Project = {
  id: string;
  /** Short label shown on the nav pill — usually the same as `name`. */
  pill: string;
  name: string;
  role: string;
  year: string;
  description: string;
  tech: string[];
  /** Screenshot/photo paths for the dialog's Images tab. Dummy wireframe mockups until real screenshots exist. */
  images: string[];
  /** Public path to a walkthrough video for the dialog's Walkthrough tab. Undefined until real media exists. */
  video?: string;
  /** Which device chrome the dialog frames this project's images/video in. */
  frame: 'browser' | 'phone';
};

const PROJECTS: Project[] = [
  {
    id: 'arth-website',
    pill: 'ARTH — Website',
    name: 'ARTH — Website',
    role: 'Founder',
    year: '2025',
    description:
      'ARTH is a platform I founded to make tree-planting simple, personal, and trackable. Users can pledge to plant trees, log their plantings, and build a visible record of their environmental impact over time — turning a one-off good deed into an ongoing habit.',
    tech: ['Tech stack — add yours'],
    images: [
      '/projects/arth-website-1.svg',
      '/projects/arth-website-2.svg',
      '/projects/arth-website-3.svg',
      '/projects/arth-website-4.svg',
    ],
    frame: 'browser',
  },
  {
    id: 'arth-mobile',
    pill: 'ARTH — Mobile App',
    name: 'ARTH — Mobile App',
    role: 'Founder',
    year: '2025',
    description:
      'The native mobile companion to ARTH, bringing the same tree-pledging and tracking experience to phones — built so logging a new tree takes seconds, not a sit-down session.',
    tech: ['Tech stack — add yours'],
    images: [
      '/projects/arth-mobile-1.svg',
      '/projects/arth-mobile-2.svg',
      '/projects/arth-mobile-3.svg',
      '/projects/arth-mobile-4.svg',
    ],
    video: '/projects/arth-mobile-walkthrough.mp4',
    frame: 'phone',
  },
  {
    id: 'factoryshield',
    pill: 'FactoryShield',
    name: 'FactoryShield',
    role: 'Role — add yours',
    year: '2025',
    description:
      'An ERP dashboard built for a company performing third-party inspections of construction machinery — cranes and similar heavy equipment — and issuing the government-mandated certificates that keep them legally operational. The system manages inspection scheduling, records, and certificate issuance in one place.',
    tech: ['Tech stack — add yours'],
    images: [
      '/projects/factoryshield-1.svg',
      '/projects/factoryshield-2.svg',
      '/projects/factoryshield-3.svg',
      '/projects/factoryshield-4.svg',
    ],
    frame: 'browser',
  },
];

/** Depth = itemIndex - activeIndex. 0 is centered and visible; anything else is off-screen and invisible — no partial "peek" at rest. Mirrored (negated xPercent) for the left vs. right side. */
function slotFor(depth: number) {
  if (depth === 0) return PROJECTS_CAROUSEL.center;
  const sign = depth > 0 ? 1 : -1;
  return { ...PROJECTS_CAROUSEL.off, xPercent: PROJECTS_CAROUSEL.off.xPercent * sign };
}

function slotTransform(slot: ReturnType<typeof slotFor>) {
  return `translateX(${slot.xPercent}%) scale(${slot.scale})`;
}

/**
 * The Projects section centerpiece: 3 nav pills above a pinned, one-at-a-time
 * carousel. A single scroll gesture (one wheel notch / touch swipe, trapped
 * and threshold-debounced like CertificateStack) steps the active project by
 * one. Unlike CertificateStack, the per-card slide/fade is driven entirely by
 * React state (`activeIndex`) through a plain CSS `transition` — GSAP is only
 * used for the scroll-jacking mechanics (the pin, wheel/touch capture). Every
 * card's `style` is a pure function of `i - activeIndex` recomputed on every
 * render, so there's exactly one owner of the DOM (React); nothing can drift
 * out of sync with an imperative GSAP tween mutating the same nodes behind
 * React's back. Clicking the centered card opens a tabbed detail dialog.
 */
export function ProjectsCarousel() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const lockedRef = useRef(false);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const dialogTriggerRef = useRef<HTMLElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  // True for exactly one paint right after an instant (non-animated) jump —
  // suppresses the CSS transition so onEnter/onEnterBack can snap straight to
  // the resting position instead of visibly sliding in from the wrong side.
  const [suppressTransition, setSuppressTransition] = useState(false);
  const [openProject, setOpenProject] = useState<Project | null>(null);
  // Lazy-initialized for the same reason as CertificateStack/SkillsWheel: GSAP's
  // pin re-parents this section's DOM outside React's bookkeeping, so reduced
  // motion has to be known before the pin is ever created, not discovered
  // after in an effect.
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  function goTo(index: number, opts: { instant?: boolean } = {}) {
    activeIndexRef.current = index;
    if (opts.instant) {
      setSuppressTransition(true);
      setActiveIndex(index);
      // Two rAFs: the first lets the "no transition" style actually paint at
      // the new position, the second re-enables transitions only after that
      // paint has committed — one rAF alone can still land before paint.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setSuppressTransition(false));
      });
    } else {
      setActiveIndex(index);
    }
  }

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
      lockedRef.current = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      const lenis = getActiveLenis();
      lenis?.start();
      // Lenis tracks scroll position itself, independently of the DOM, and
      // keeps doing so *only* while its own raf loop is actually running —
      // while stopped (lock() below calls .stop()), a non-wheel scroll (a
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
      if (next < 0 || next >= PROJECTS.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      state.animating = true;
      state.cooldownUntil = performance.now() + PROJECTS_CAROUSEL.duration * 1000 + STEP_COOLDOWN_MS;
      goTo(next);
      gsap.delayedCall(PROJECTS_CAROUSEL.duration, () => {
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
    // Previously, input that arrived mid-animation was silently discarded
    // rather than queued, so continuous scrolling — completely normal
    // behavior — had most of its events dropped, reading as the page having
    // stopped responding.
    function tryConsumeQueuedInput() {
      if (state.animating) return;
      if (Math.abs(state.wheelAccum) >= PROJECTS_CAROUSEL.wheelThreshold) {
        const direction = state.wheelAccum > 0 ? 1 : -1;
        state.wheelAccum = 0;
        step(direction);
        return;
      }
      if (Math.abs(state.touchAccum) >= PROJECTS_CAROUSEL.touchThreshold) {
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
      state.animating = false;
      lockedRef.current = true;
      state.wheelAccum = 0;
      state.touchAccum = 0;
      state.cooldownUntil = 0;
      if (scrollerEl) scrollerEl.style.touchAction = 'none';
      getActiveLenis()?.stop();
    }

    // onLeave/onLeaveBack are GSAP's own scroll-position-based release,
    // independent of our synthetic activeIndex — they're only supposed to
    // fire once step()/release() has intentionally moved scrollTop there. If
    // a stray frame of scroll ever pushes past the boundary on its own, snap
    // back and re-lock instead of silently releasing before every card has
    // been shown.
    function guardedLeave(edge: 'start' | 'end') {
      const atBoundary =
        edge === 'end' ? activeIndexRef.current === PROJECTS.length - 1 : activeIndexRef.current === 0;
      if (atBoundary) {
        unlock();
        return;
      }
      if (scrollerEl && trigger) {
        // Snap back to the SAME edge that was just crossed (staying just
        // inside the pin range) — not the opposite one. Jumping all the way
        // across the range here previously overshot past the *other*
        // boundary in the same tick, so the immediately-following
        // ScrollTrigger.update() saw scrollTop already past it too, fired
        // the opposite onLeave/onLeaveBack, which snapped back across again,
        // and so on — an infinite reentrant loop that crashed with "Maximum
        // call stack size exceeded".
        scrollerEl.scrollTop = edge === 'end' ? trigger.end : trigger.start;
        ScrollTrigger.update();
      }
      lock();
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
      end: '+=' + PROJECTS_CAROUSEL.pinDistance,
      onEnter: () => {
        lock();
        goTo(0, { instant: true });
      },
      onEnterBack: () => {
        lock();
        goTo(PROJECTS.length - 1, { instant: true });
      },
      onLeave: () => guardedLeave('end'),
      onLeaveBack: () => guardedLeave('start'),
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
    };
    // goTo only closes over stable setState functions and a ref, so it's
    // effectively stable across renders — safe to omit from deps here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  function handlePillClick(index: number) {
    goTo(index);
    // If the carousel isn't pinned/locked yet (user clicked a pill before
    // scrolling this far), bring it into view so the switch is visible.
    if (!lockedRef.current) {
      const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
      const trigger = triggerRef.current;
      if (scrollerEl && trigger) {
        scrollerEl.scrollTo({ top: trigger.start, behavior: 'smooth' });
      }
    }
  }

  function openDialog(project: Project, trigger: HTMLElement) {
    dialogTriggerRef.current = trigger;
    setOpenProject(project);
  }

  function closeDialog() {
    setOpenProject(null);
  }

  return (
    <section id="projects" className="w-full px-4 pt-4 pb-3 sm:px-8 sm:pt-6 sm:pb-4 lg:px-12 lg:pt-8 lg:pb-5">
      {reducedMotion ? (
        <>
          <SectionHeading kicker="Featured Work" title="Projects" />
          <ProjectsStaticList projects={PROJECTS} onOpen={openDialog} />
        </>
      ) : (
        <div ref={sectionRef} className="relative w-full">
          <div
            className="flex h-svh w-full flex-col justify-center"
            style={{ paddingTop: 'var(--nav-h, 64px)' }}
          >
            <SectionHeading kicker="Featured Work" title="Projects" />

            {/* Below sm: a single scrollable row (no-scrollbar + a right-edge
                fade, same treatment as TopNav) instead of flex-wrap — three
                pills at comfortable tap-target padding don't fit a narrow
                phone's width on one line, and wrapping FactoryShield onto its
                own second row read as broken/misaligned. At sm and up, back
                to the original wrapping row since there's room for it. */}
            <div
              className="no-scrollbar mb-8 flex flex-nowrap gap-2 overflow-x-auto whitespace-nowrap pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:flex-wrap sm:gap-3 sm:overflow-visible sm:whitespace-normal sm:pr-0 sm:[mask-image:none]"
              role="tablist"
              aria-label="Select a featured project"
            >
              {PROJECTS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={i === activeIndex}
                  onClick={() => handlePillClick(i)}
                  className={`flex-shrink-0 border px-3 py-1.5 font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.2em] ${
                    i === activeIndex
                      ? 'border-rust bg-rust text-beige'
                      : 'border-rust/30 text-brown/60 hover:border-rust/60 dark:text-beige/60'
                  }`}
                >
                  {p.pill}
                </button>
              ))}
            </div>

            <div className="relative flex-1 overflow-hidden">
              {PROJECTS.map((p, i) => {
                const depth = i - activeIndex;
                const slot = slotFor(depth);
                const isActive = i === activeIndex;
                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={isActive ? 0 : -1}
                    aria-hidden={!isActive}
                    aria-label={`View details for ${p.name}`}
                    onClick={(e) => {
                      if (isActive) openDialog(p, e.currentTarget);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && isActive) {
                        e.preventDefault();
                        openDialog(p, e.currentTarget);
                      }
                    }}
                    // Below sm: justify-start (not center) — the three
                    // projects' descriptions run to very different lengths
                    // (FactoryShield's is roughly double ARTH Mobile's), and
                    // centering the whole text+media block as one unit meant
                    // the longer ones overflowed this fixed-height, overflow-
                    // hidden box symmetrically top AND bottom, clipping the
                    // heading itself off the top. Anchoring to the top
                    // instead means any overflow on a long card only ever
                    // crops the decorative media mockup at the bottom,
                    // never the heading/description. At sm and up there's
                    // enough height that this never mattered.
                    className="absolute inset-0 flex cursor-pointer flex-col items-center justify-start gap-4 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rust sm:justify-center sm:gap-8 lg:flex-row lg:gap-16 lg:text-left"
                    style={{
                      transformOrigin: '50% 50%',
                      transform: slotTransform(slot),
                      opacity: slot.opacity,
                      zIndex: 30 - Math.abs(depth) * 10,
                      pointerEvents: isActive ? 'auto' : 'none',
                      transition: suppressTransition
                        ? 'none'
                        : `transform ${PROJECTS_CAROUSEL.duration}s cubic-bezier(0.65,0,0.35,1), opacity ${PROJECTS_CAROUSEL.duration}s ease-out`,
                    }}
                  >
                    <div className="w-full lg:w-1/2">
                      <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-rust">
                        Exhibit No. {String(i + 1).padStart(2, '0')} &middot; {p.role} &middot; {p.year}
                      </p>
                      <h3 className="mt-2 font-display text-3xl font-black leading-tight text-brown dark:text-beige sm:text-4xl">
                        {p.name}
                      </h3>
                      <p className="mt-4 font-serif text-base leading-relaxed text-brown/85 dark:text-beige/85 sm:text-lg">
                        {p.description}
                      </p>
                      <p className="mt-3 font-rajdhani text-xs italic tracking-wide text-brown/50 dark:text-beige/50">
                        {p.tech.join(' · ')}
                      </p>
                    </div>
                    <ProjectMedia label={p.name} src={p.images[0]} frame={p.frame} className="w-full lg:w-1/2" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {openProject && (
        <ProjectDialog project={openProject} onClose={closeDialog} returnFocusTo={dialogTriggerRef.current} />
      )}
    </section>
  );
}

function ProjectsStaticList({
  projects,
  onOpen,
}: {
  projects: Project[];
  onOpen: (project: Project, trigger: HTMLElement) => void;
}) {
  return (
    <div className="flex flex-col divide-y divide-rust/15 border-t border-rust/15">
      {projects.map((p, i) => (
        <div
          key={p.id}
          role="button"
          tabIndex={0}
          aria-label={`View details for ${p.name}`}
          onClick={(e) => onOpen(p, e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen(p, e.currentTarget);
            }
          }}
          className="reveal-item grid cursor-pointer grid-cols-1 items-center gap-8 py-14 first:pt-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-rust lg:grid-cols-2 lg:gap-16 lg:py-20"
        >
          <div>
            <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-rust">
              Exhibit No. {String(i + 1).padStart(2, '0')} &middot; {p.role} &middot; {p.year}
            </p>
            <h3 className="mt-2 font-display text-3xl font-black leading-tight text-brown dark:text-beige sm:text-4xl">
              {p.name}
            </h3>
            <p className="mt-4 font-serif text-lg leading-relaxed text-brown/85 dark:text-beige/85">
              {p.description}
            </p>
            <p className="mt-3 font-rajdhani text-xs italic tracking-wide text-brown/50 dark:text-beige/50">
              {p.tech.join(' · ')}
            </p>
          </div>
          <ProjectMedia label={p.name} src={p.images[0]} frame={p.frame} />
        </div>
      ))}
    </div>
  );
}
