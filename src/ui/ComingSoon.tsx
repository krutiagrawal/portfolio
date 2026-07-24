'use client';

import { useEffect, useState } from 'react';
import { useExperience } from '@/state/experienceStore';
import { IS_LOW_PERF } from '@/lib/perfTier';

/**
 * The arrival. Text over darkness with a tiny blinking cursor. Stays forever.
 *
 * Reads as one of PortalTunnel's own flying glyphs/sparks: it emerges tiny
 * and distant from the same screen-center vanishing point those converge
 * from, rushes toward the camera, then decelerates hard and locks into place
 * exactly where it already ends up (see `.coming-soon-arrival` in
 * globals.css) — instead of flying past like the rest of them. On
 * low-perf/reduced-motion hardware (`IS_LOW_PERF` already folds in
 * `prefers-reduced-motion`) that 3D perspective + blur is dropped in favor of
 * the original plain fade-up, since `filter: blur()` is the most GPU-costly
 * piece of it.
 */
export function ComingSoon() {
  const phase = useExperience((s) => s.phase);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (phase === 'S10_COMING_SOON') {
      const t = setTimeout(() => setShow(true), 400);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase !== 'S10_COMING_SOON') return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center"
      style={IS_LOW_PERF ? undefined : { perspective: '1000px' }}
    >
      <div
        className={
          IS_LOW_PERF
            ? 'flex flex-col items-center transition-all duration-[1600ms] ease-out'
            : `flex flex-col items-center ${show ? 'coming-soon-arrival' : 'opacity-0'}`
        }
        style={
          IS_LOW_PERF
            ? { opacity: show ? 1 : 0, transform: show ? 'translateY(0)' : 'translateY(10px)' }
            : undefined
        }
      >
        <h1 className="font-sans text-[2.4rem] font-extralight tracking-[0.5em] text-signal md:text-[3.2rem]">
          COMING SOON
        </h1>
        <p className="mt-6 font-mono text-[0.72rem] tracking-[0.25em] text-signal/45">
          The world is still under construction.
        </p>
        <div className="mt-5 font-mono text-signal/60">
          <span className="caret">▍</span>
        </div>
      </div>
    </div>
  );
}
