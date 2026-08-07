'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCROLL_ROOT_ID, PROJECTS_CAROUSEL, getActiveLenis } from './scrollAnim';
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
    const scroller = scrollerEl ?? undefined;

    const state = { locked: false, animating: false, wheelAccum: 0, touchLastY: 0 };

    function unlock() {
      state.locked = false;
      lockedRef.current = false;
      if (scrollerEl) scrollerEl.style.touchAction = '';
      getActiveLenis()?.start();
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
      if (next < 0 || next >= PROJECTS.length) {
        release(direction === 1 ? 'end' : 'start');
        return;
      }
      state.animating = true;
      goTo(next);
      gsap.delayedCall(PROJECTS_CAROUSEL.duration, () => {
        state.animating = false;
      });
    }

    function onWheel(e: WheelEvent) {
      if (!state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.animating) return;
      state.wheelAccum += e.deltaY;
      if (Math.abs(state.wheelAccum) < PROJECTS_CAROUSEL.wheelThreshold) return;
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
      if (Math.abs(delta) < PROJECTS_CAROUSEL.touchThreshold) return;
      state.touchLastY = y;
      step(delta > 0 ? 1 : -1);
    }

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });

    function lock() {
      state.locked = true;
      state.animating = false;
      lockedRef.current = true;
      state.wheelAccum = 0;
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
        scrollerEl.scrollTop = edge === 'end' ? trigger.start : trigger.end;
        ScrollTrigger.update();
      }
      lock();
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      scroller,
      pin: true,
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
    <section id="projects" className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      {reducedMotion ? (
        <>
          <SectionHeading kicker="Featured Work" title="Projects" />
          <ProjectsStaticList projects={PROJECTS} onOpen={openDialog} />
        </>
      ) : (
        <div ref={sectionRef} className="relative w-full">
          <div className="flex h-svh w-full flex-col justify-center">
            <SectionHeading kicker="Featured Work" title="Projects" />

            <div className="mb-8 flex flex-wrap gap-3" role="tablist" aria-label="Select a featured project">
              {PROJECTS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={i === activeIndex}
                  onClick={() => handlePillClick(i)}
                  className={`border px-4 py-2 font-rajdhani text-xs font-semibold uppercase tracking-[0.2em] transition-colors duration-300 ${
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
                    className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-8 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rust lg:flex-row lg:gap-16 lg:text-left"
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
