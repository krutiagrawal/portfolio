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

      const trigger = (start: string = timing.start) => ({ scroller, start, toggleActions: 'play none none none' as const });

      // --- 1. Simple one-shot block reveals -------------------------------
      gsap.utils.toArray<HTMLElement>('.reveal-item').forEach((el, i) => {
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: timing.duration,
          delay: (i % 4) * REVEAL.stagger * 0.4,
          ease: timing.ease,
          // A `data-reveal-start` override lets a specific block opt out of
          // the shared 'top 85%' threshold — e.g. the Footer's very last
          // block (the printed name), which sits inside the final ~100px of
          // the whole document. At maximum scroll that block's top can
          // never rise above 85% of the viewport (there just isn't enough
          // page left below it to scroll further), so the default trigger
          // condition is structurally unreachable and the block would stay
          // permanently at its hidden opacity:0 starting state no matter
          // how far the page is scrolled.
          scrollTrigger: { trigger: el, ...trigger(el.dataset.revealStart) },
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

      // --- 6. SectionHeading character-wise typing + kicker letter-spacing --
      gsap.utils.toArray<HTMLElement>('.reveal-title-strike').forEach((el) => {
        const kicker = el.closest('.reveal-item')?.querySelector<HTMLElement>('.reveal-kicker') ?? null;
        const chars = el.querySelectorAll<HTMLElement>('.reveal-char');
        const caret = el.querySelector<HTMLElement>('.reveal-caret');
        const typeStart = kicker ? 0.1 : 0;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, ...trigger() } });
        if (kicker) {
          tl.fromTo(
            kicker,
            { letterSpacing: '0.05em' },
            { letterSpacing: '0.35em', duration: timing.duration * 0.7, ease: timing.ease },
            0,
          );
        }
        if (caret) tl.set(caret, { opacity: 1 }, typeStart);
        tl.to(
          chars,
          { opacity: 1, duration: 0.01, ease: 'none', stagger: timing.itemStagger },
          typeStart,
        );
        if (caret) {
          tl.to(caret, { opacity: 0, duration: 0.4, repeat: 3, yoyo: true, ease: 'power1.inOut' }, '>-0.05');
          tl.to(caret, { opacity: 0, duration: 0.3 });
        }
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

      // --- 9. Scroll-linked (scrub, no pin) hero parallax ---------------------
      // Skipped entirely for reduced-motion: this is the "extra" cinematic
      // layer, not core content delivery.
      if (!reduced) {
        const hero = document.querySelector<HTMLElement>('[data-reveal-hero]');
        if (hero) {
          hero.querySelectorAll<HTMLElement>('[data-hero-layer]').forEach((layer) => {
            const rate = Number(layer.dataset.heroLayer ?? 0);
            gsap.to(layer, {
              yPercent: rate,
              ease: 'none',
              // scrub: 0.5, not `true`. The hero traps every wheel/touch event
              // for the whole time it is pinned, so scrollTop does not move at
              // all until its release() jumps it straight through the pin's
              // spacer in one go. A hard-linked scrub applies that entire jump
              // on a single frame — a visible jolt of the masthead text at the
              // exact moment scroll is handed back. Half a second of catch-up
              // smooths it into the same motion the photo's sink is making.
              scrollTrigger: { trigger: hero, scroller, start: 'top top', end: 'bottom top', scrub: 0.5 },
            });
          });
        }
      }

      ScrollTrigger.refresh();
    });

    // Every pin (the hero, projects, skills, certificates) is placed by a scroll offset measured when it was
    // created. If anything above it changes height afterwards (an image arriving late, a web font swapping in,
    // a section re-wrapping), those offsets go stale: the pin engages too early and a pinned section such as
    // Skills slides over the section above it (Education) instead of waiting for it to scroll away. 'resize'
    // alone never fires for that, so watch the page's own height and re-measure when it moves. Debounced, and
    // skipped when the height is unchanged, so the pins' own spacers (which also change the height, once) can't
    // set off a loop.
    let lastHeight = contentEl?.offsetHeight ?? 0;
    let resyncTimer: number | undefined;
    const resync = () => {
      window.clearTimeout(resyncTimer);
      resyncTimer = window.setTimeout(() => {
        const h = contentEl?.offsetHeight ?? 0;
        if (Math.abs(h - lastHeight) < 2) return;
        ScrollTrigger.refresh();
        lastHeight = contentEl?.offsetHeight ?? h;
      }, 150);
    };
    const resizeObserver = contentEl && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resync) : null;
    if (contentEl) resizeObserver?.observe(contentEl);
    document.addEventListener('load', resync, true); // images and other resources finishing, anywhere on the page
    window.addEventListener('load', resync);
    document.fonts?.ready.then(resync).catch(() => {});

    return () => {
      window.clearTimeout(resyncTimer);
      resizeObserver?.disconnect();
      document.removeEventListener('load', resync, true);
      window.removeEventListener('load', resync);
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      lenis?.destroy();
      setActiveLenis(undefined);
    };
  }, []);

  return null;
}
