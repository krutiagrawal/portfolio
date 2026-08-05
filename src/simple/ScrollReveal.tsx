'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { REVEAL, REDUCED_REVEAL, PARALLAX, STAMP, SCROLL_ROOT_ID, SCROLL_CONTENT_ID, setActiveLenis } from './scrollAnim';

/**
 * The Simple Portfolio's single scroll-animation engine. Renders nothing —
 * mount once at the root of the tree, after every section exists in the DOM.
 * Owns three jobs:
 *   1. Lenis inertial smooth-scroll, driven off GSAP's own ticker so both
 *      stay on the same clock (Lenis's autoRaf defaults to false).
 *   2. Every ScrollTrigger on the page — one-shot reveals, grouped/batched
 *      stagger, clip-path wipes, and scrub-linked (no-pin) parallax.
 *   3. A single prefers-reduced-motion / no-JS branch: reduced/no-JS users
 *      get simple opacity+small-y fades with Lenis and parallax skipped
 *      entirely, never permanently-hidden content.
 *
 * The page's actual scroll container is the fixed, independently-scrolling
 * wrapper from app/simple/layout.tsx (the root <body> stays overflow:hidden
 * for the immersive route) — every trigger has to be pointed at it via
 * `scroller`, since ScrollTrigger assumes window scroll by default.
 */
export function ScrollReveal() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    const contentEl = document.getElementById(SCROLL_CONTENT_ID);
    const scroller = scrollerEl ?? undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing = reduced ? REDUCED_REVEAL : REVEAL;

    let lenis: Lenis | undefined;
    let tickerFn: ((time: number) => void) | undefined;

    if (!reduced && scrollerEl) {
      lenis = new Lenis({ wrapper: scrollerEl, content: contentEl ?? undefined });
      tickerFn = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
      lenis.on('scroll', ScrollTrigger.update);
      setActiveLenis(lenis);
    }

    const ctx = gsap.context(() => {
      // Un-gates the CSS starting states for every reveal-* class (see
      // globals.css) — added only once GSAP has actually taken over, so a
      // JS failure never leaves content permanently invisible.
      scrollerEl?.classList.add('reveal-ready');

      const trigger = (start = timing.start) => ({ scroller, start, toggleActions: 'play none none none' as const });

      // --- 1. Simple one-shot block reveals -------------------------------
      gsap.utils.toArray<HTMLElement>('.reveal-item').forEach((el, i) => {
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: timing.duration,
          delay: (i % 4) * REVEAL.stagger * 0.4,
          ease: timing.ease,
          scrollTrigger: { trigger: el, ...trigger() },
        });
      });

      // --- 2. Underline grow ------------------------------------------------
      gsap.utils.toArray<HTMLElement>('.reveal-underline').forEach((el) => {
        gsap.to(el, {
          scaleX: 1,
          duration: timing.underlineDuration,
          ease: timing.ease,
          scrollTrigger: { trigger: el, ...trigger() },
        });
      });

      // --- 3. Real per-item stagger inside a data-reveal-group container ---
      gsap.utils.toArray<HTMLElement>('[data-reveal-group]').forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('.reveal-card, .reveal-cert, .reveal-bullet');
        if (!items.length) return;
        gsap.to(items, {
          opacity: 1,
          y: 0,
          scale: 1,
          rotate: 0,
          duration: timing.duration,
          stagger: timing.itemStagger,
          ease: timing.ease,
          scrollTrigger: { trigger: group, ...trigger() },
        });
      });

      // --- 4. Skills chips — batched, ~45 small elements --------------------
      const chips = gsap.utils.toArray<HTMLElement>('.reveal-chip');
      if (chips.length) {
        ScrollTrigger.batch(chips, {
          scroller,
          start: timing.start,
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              scale: 1,
              duration: timing.duration * 0.6,
              stagger: timing.itemStagger,
              ease: timing.ease,
            }),
        });
      }

      // --- 5. DoubleRule "drawing itself in" (scroll variant only) ----------
      gsap.utils.toArray<HTMLElement>('.reveal-rule').forEach((el) => {
        const bar = el.querySelector<HTMLElement>('.reveal-rule-bar');
        const hairline = el.querySelector<HTMLElement>('.reveal-rule-hairline');
        if (!bar) return;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, ...trigger() } });
        tl.to(bar, { scaleX: 1, duration: timing.underlineDuration, ease: timing.ease });
        if (hairline) {
          tl.to(hairline, { scaleX: 1, duration: timing.underlineDuration, ease: timing.ease }, '-=0.35');
        }
      });

      // --- 6. SectionHeading press-strike + kicker letter-spacing -----------
      gsap.utils.toArray<HTMLElement>('.reveal-title-strike').forEach((el) => {
        const kicker = el.closest('.reveal-item')?.querySelector<HTMLElement>('.reveal-kicker') ?? null;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, ...trigger() } });
        if (kicker) {
          tl.fromTo(
            kicker,
            { letterSpacing: '0.05em' },
            { letterSpacing: '0.35em', duration: timing.duration * 0.7, ease: timing.ease },
            0,
          );
        }
        tl.fromTo(
          el,
          { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: timing.duration * 0.8, ease: 'power3.inOut' },
          kicker ? 0.1 : 0,
        );
      });

      // --- 7. ProjectMedia curtain wipe --------------------------------------
      gsap.utils.toArray<HTMLElement>('.reveal-media').forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(0 0 0 100%)' },
          {
            clipPath: 'inset(0 0 0 0%)',
            duration: timing.duration,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: el, ...trigger() },
          },
        );
      });

      // --- 8. Rubber-stamp entrance (Exhibit numerals, cert numbers) --------
      gsap.utils.toArray<HTMLElement>('.reveal-stamp').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, rotate: STAMP.rotateFrom, scale: STAMP.scaleFrom },
          {
            opacity: 1,
            rotate: 0,
            scale: 1,
            duration: STAMP.duration,
            ease: STAMP.ease,
            scrollTrigger: { trigger: el, ...trigger() },
          },
        );
      });

      // --- 9 & 10. Scroll-linked (scrub, no pin) parallax --------------------
      // Skipped entirely for reduced-motion: this is the "extra" cinematic
      // layer, not core content delivery.
      if (!reduced) {
        gsap.utils.toArray<HTMLElement>('[data-reveal-group^="project-"]').forEach((article) => {
          const text = article.querySelector<HTMLElement>('.reveal-parallax-text');
          const media = article.querySelector<HTMLElement>('.reveal-parallax-media');
          const scrub = {
            trigger: article,
            scroller,
            start: 'top bottom',
            end: 'bottom top',
            scrub: PARALLAX.scrub,
          };
          if (text) {
            gsap.fromTo(
              text,
              { y: PARALLAX.mediaShift },
              { y: -PARALLAX.mediaShift, ease: 'none', scrollTrigger: scrub },
            );
          }
          if (media) {
            gsap.fromTo(
              media,
              { y: -PARALLAX.mediaShift * 1.4 },
              { y: PARALLAX.mediaShift * 1.4, ease: 'none', scrollTrigger: scrub },
            );
          }
        });

        const hero = document.querySelector<HTMLElement>('[data-reveal-hero]');
        if (hero) {
          hero.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
            const rate = Number(layer.dataset.heroLayer ?? 0);
            gsap.to(layer, {
              yPercent: rate,
              ease: 'none',
              scrollTrigger: { trigger: hero, scroller, start: 'top top', end: 'bottom top', scrub: true },
            });
          });
        }
      }

      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      lenis?.destroy();
      setActiveLenis(undefined);
    };
  }, []);

  return null;
}
