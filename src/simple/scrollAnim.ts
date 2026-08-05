/** Shared timing/easing for every scroll-triggered reveal on the Simple Portfolio. */
export const REVEAL = {
  duration: 0.9,
  underlineDuration: 0.6,
  ease: 'power2.out',
  stagger: 0.12,
  /** Fire once an element is this far into the scroll container's viewport. */
  start: 'top 85%',
} as const;

/** id of the fixed, independently-scrolling wrapper set up in app/simple/layout.tsx. */
export const SCROLL_ROOT_ID = 'simple-scroll-root';
