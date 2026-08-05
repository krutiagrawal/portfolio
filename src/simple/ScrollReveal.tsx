'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { REVEAL, SCROLL_ROOT_ID } from './scrollAnim';

/**
 * Wires every `.reveal-item` / `.reveal-underline` on the page to GSAP
 * ScrollTrigger. Renders nothing — mount once at the root of the Simple
 * Portfolio tree, after the sections below it exist in the DOM.
 *
 * The page's actual scroll container is the fixed, independently-scrolling
 * wrapper from app/simple/layout.tsx (the root <body> stays overflow:hidden
 * for the immersive route) — every trigger has to be pointed at it via
 * `scroller`, since ScrollTrigger assumes window scroll by default.
 */
export function ScrollReveal() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const scroller = document.getElementById(SCROLL_ROOT_ID) ?? undefined;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal-item').forEach((el, i) => {
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: REVEAL.duration,
          delay: (i % 4) * REVEAL.stagger * 0.4,
          ease: REVEAL.ease,
          scrollTrigger: {
            trigger: el,
            scroller,
            start: REVEAL.start,
            toggleActions: 'play none none none',
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('.reveal-underline').forEach((el) => {
        gsap.to(el, {
          scaleX: 1,
          duration: REVEAL.underlineDuration,
          ease: REVEAL.ease,
          scrollTrigger: {
            trigger: el,
            scroller,
            start: REVEAL.start,
            toggleActions: 'play none none none',
          },
        });
      });

      ScrollTrigger.refresh();
    });

    return () => ctx.revert();
  }, []);

  return null;
}
