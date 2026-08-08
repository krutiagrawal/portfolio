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
} as const;

/** "Rubber stamp" entrance used on Exhibit numerals and Certification numbers. */
export const STAMP = {
  rotateFrom: -8,
  scaleFrom: 0.7,
  duration: 0.5,
  ease: 'back.out(2)',
} as const;

/**
 * SkillsWheel — the item wheel in the Skills section. Every item across
 * every cluster sits at a fixed angular spacing around one ring, and a
 * single scroll gesture (one wheel notch / touch swipe, trapped and
 * threshold-debounced the same way a carousel would be) turns the wheel by
 * exactly one cluster's worth of items — all of the current cluster's items
 * stream out and the next cluster's stream in, in one continuous motion
 * (items still individually travel the ring, entering bottom/exiting top;
 * only *how much* rotates per gesture changed, not that motion itself).
 */
export const SKILLS_WHEEL = {
  /** Degrees between adjacent items on the ring — spacing, not motion. */
  anglePerItem: 23,
  /** Half-angle (degrees) of the visible arc items travel through, front-center = 0deg. */
  maxAngle: 74,
  /** Constant angular speed (deg/s) a cluster-to-cluster jump animates at — bigger clusters take proportionally longer, not faster. */
  degPerSecond: 220,
  ease: 'power3.inOut',
  /** Illustration/label cross-fade duration when the front-center item's cluster changes. */
  crossfadeDuration: 0.35,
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

/**
 * CertificateStack — the pinned "physical folder" stack in the Certifications
 * section. Every certificate sits at a fixed depth slot (depth = its index
 * minus the active index): depth 0 is front-and-center, depth 1/2 peek out
 * behind it at a growing offset/rotation/shadow, and negative depth means
 * it has already been stepped past and sits off-screen above, waiting to
 * slide back down if the user reverses. One scroll gesture (or an index
 * click) moves the active index and every certificate retweens to its new
 * depth slot in one pass — no per-direction branching needed.
 */
export const CERTIFICATE_STACK = {
  /** Depth-slot transforms behind the front card — index 0 is depth 1, index 1 is depth 2, etc. `yPercent` is explicit (not just 0-by-default) so a card returning from the exited slot always has its leftover yPercent cleared. */
  depths: [
    { x: 26, y: 20, yPercent: 0, rotate: 5, scale: 0.95, opacity: 0.88 },
    { x: 48, y: 36, yPercent: 0, rotate: -6, scale: 0.9, opacity: 0.7 },
  ] as const,
  /** Front-and-center slot (depth 0). */
  front: { x: 0, y: 0, yPercent: 0, rotate: 0, scale: 1, opacity: 1 } as const,
  /** Where a card goes once stepped past (depth < 0) — off-screen above (yPercent, so it clears the card's own height regardless of breakpoint), as if flipped over the top edge. */
  exited: { x: 0, y: 0, yPercent: -130, rotate: -12, scale: 0.92, opacity: 0 } as const,
  duration: 0.55,
  ease: 'power3.inOut',
  /** Minimum wheel deltaY (px) before a step fires; keeps a single trackpad gesture from firing many steps. */
  wheelThreshold: 45,
  /** Minimum vertical touch drag (px) before a step fires. */
  touchThreshold: 60,
  /** Artificial scroll distance GSAP's pin spacer reserves for the section — release() jumps straight through it once the user is done. */
  pinDistance: 500,
} as const;

/**
 * ProjectsCarousel — the pinned "3 pills at the top" carousel in the Projects
 * section. Cards behave like a deck, not a crossfade: only the active card
 * (depth 0) is ever visible — every other card sits fully off-screen and
 * fully transparent at rest, regardless of how close its index is to the
 * active one, so a step never leaves a lingering translucent hint of the
 * card it replaced. One scroll gesture (or a pill click) moves the active
 * index and every card retweens to its new slot in one pass, mirroring
 * CERTIFICATE_STACK's depth-slot approach but horizontal instead of a
 * receding stack.
 */
export const PROJECTS_CAROUSEL = {
  /** Depth 0 — centered, full size, fully opaque. */
  center: { xPercent: 0, opacity: 1, scale: 1 } as const,
  /** Any other depth — fully off-screen and invisible. Mirrored (negated xPercent) for the left/right side. */
  off: { xPercent: 105, opacity: 0, scale: 0.94 } as const,
  duration: 0.55,
  ease: 'power3.inOut',
  /** Minimum wheel deltaY (px) before a step fires; keeps a single trackpad gesture from firing many steps. */
  wheelThreshold: 45,
  /** Minimum vertical touch drag (px) before a step fires. */
  touchThreshold: 60,
  /** Artificial scroll distance GSAP's pin spacer reserves for the section — release() jumps straight through it once the user is done, so this only has to be enough for the pin to engage, matching CERTIFICATE_STACK/SKILLS_WHEEL. */
  pinDistance: 500,
} as const;

/**
 * Masthead's face-peek — the hero pins on the very first scroll gesture,
 * that one gesture triggers the photo's rise (a fixed animation, not
 * scroll-linked — the page doesn't move while it plays). The pin then holds
 * until a SECOND gesture, which sinks the photo back down (the same
 * transition, played in reverse), and only once that's finished does the
 * pin release so scrolling resumes normally. Re-arms every time the hero is
 * re-entered from below, matching CERTIFICATE_STACK/SKILLS_WHEEL/
 * PROJECTS_CAROUSEL's pin/lock/step/release pattern, just with two
 * fire-once steps instead of cycling items.
 */
export const HERO_FACE_POP = {
  /** Slow, deliberate rise/sink — this drives a plain CSS `transition`, not a GSAP tween, so `ease` has to be a real CSS timing function (a GSAP token like 'power2.out' is silently invalid CSS, which is exactly what made this snap instantly with zero animation before). */
  duration: 1.6,
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Minimum wheel deltaY (px) before the pop-up (or the retract, once armed) fires. */
  wheelThreshold: 30,
  /** Minimum vertical touch drag (px) before the pop-up (or the retract, once armed) fires. */
  touchThreshold: 40,
  /** Artificial scroll distance GSAP's pin spacer reserves for the hero — release() jumps straight through it once the photo has sunk back down. */
  pinDistance: 400,
} as const;

/** Reduced version of REVEAL used when the user has prefers-reduced-motion or JS never registers. */
export const REDUCED_REVEAL = {
  duration: 0.5,
  underlineDuration: 0.4,
  ease: 'power1.out',
  itemStagger: 0.02,
  start: REVEAL.start,
} as const;

/**
 * After a scroll-jacked step (SkillsWheel cluster jump, CertificateStack/
 * ProjectsCarousel card step) finishes animating, ignore wheel/touch input
 * for this long before arming for the next step. Trackpad/mouse-wheel
 * "momentum" from the SAME physical gesture that triggered the step easily
 * keeps delivering deltaY events well past the step's own animation
 * duration; without a quiet buffer, that leftover momentum reads as a
 * second, distinct gesture and fires an unwanted second step the instant
 * the first one's animation completes.
 */
export const STEP_COOLDOWN_MS = 300;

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
type ActiveLenis = {
  stop: () => void;
  start: () => void;
  scrollTo: (target: number, options?: { immediate?: boolean; force?: boolean }) => void;
};

let activeLenis: ActiveLenis | undefined;

export function setActiveLenis(lenis: ActiveLenis | undefined) {
  activeLenis = lenis;
}

export function getActiveLenis() {
  return activeLenis;
}
