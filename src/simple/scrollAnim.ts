/** Shared timing/easing for every scroll-triggered reveal on the Simple Portfolio. */
export const REVEAL = {
  duration: 0.9,
  underlineDuration: 0.6,
  ease: 'power2.out',
  stagger: 0.12,
  /** Tight per-item cascade for grouped reveals (skill chips, cards, bullets). */
  itemStagger: 0.05,
  /** Fire once an element is this far into the scroll container's viewport. */
  start: 'top 85%',
} as const;

/** Scroll-linked (scrub, no pin) parallax tuning. */
export const PARALLAX = {
  /** yPercent drift for the three Masthead layers (utility bar, name, tagline+nav) as the hero scrolls away. */
  heroLayers: [-15, -35, -55] as const,
  /** px differential between a FeaturedProjects article's text column and its media column. */
  mediaShift: 30,
  /** Smoothing applied to scrub tweens — small value keeps them tracking scroll closely without feeling laggy. */
  scrub: 0.5,
} as const;

/** "Rubber stamp" entrance used on Exhibit numerals and Certification numbers. */
export const STAMP = {
  rotateFrom: -8,
  scaleFrom: 0.7,
  duration: 0.5,
  ease: 'back.out(2)',
} as const;

/** SkillsWheel — the scroll-jacked rotating drum in the Skills section. */
export const SKILLS_WHEEL = {
  /** Degrees the drum turns per cluster step (360 / cluster count). */
  stepDuration: 0.7,
  ease: 'power3.inOut',
  /** Illustration cross-fade/draw duration, kept inside stepDuration so both finish together. */
  illustrationDuration: 0.55,
  /** Minimum wheel deltaY (px) before a step fires; keeps a single trackpad gesture from firing many steps. */
  wheelThreshold: 45,
  /** Minimum vertical touch drag (px) before a step fires. */
  touchThreshold: 60,
  /**
   * Artificial scroll distance GSAP's pin spacer reserves for the section.
   * Doesn't need to cover the whole interaction — release() jumps straight
   * through it once the user is done, so this only has to be enough for the
   * pin to engage even when little/no real content follows on the page.
   */
  pinDistance: 600,
} as const;

/** Reduced version of REVEAL used when the user has prefers-reduced-motion or JS never registers. */
export const REDUCED_REVEAL = {
  duration: 0.5,
  underlineDuration: 0.4,
  ease: 'power1.out',
  itemStagger: 0.02,
  start: REVEAL.start,
} as const;

/** id of the fixed, independently-scrolling wrapper set up in app/simple/layout.tsx. */
export const SCROLL_ROOT_ID = 'simple-scroll-root';

/** id of the content wrapper inside the scroll root, passed to Lenis as its `content` element. */
export const SCROLL_CONTENT_ID = 'simple-scroll-content';

/**
 * The single Lenis instance ScrollReveal.tsx owns, shared here so components
 * like SkillsWheel can call `.stop()`/`.start()` on it directly. Merely
 * intercepting future wheel/touch events isn't enough to "lock" scroll —
 * Lenis's own inertial glide from momentum already in flight keeps animating
 * scrollTop for a while after the last input, so the glide itself has to be
 * halted too. Undefined until ScrollReveal mounts (or forever, under
 * prefers-reduced-motion, where Lenis is never created).
 */
let activeLenis: { stop: () => void; start: () => void } | undefined;

export function setActiveLenis(lenis: { stop: () => void; start: () => void } | undefined) {
  activeLenis = lenis;
}

export function getActiveLenis() {
  return activeLenis;
}
