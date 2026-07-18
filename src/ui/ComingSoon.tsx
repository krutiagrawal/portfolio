'use client';

import { useEffect, useState } from 'react';
import { useExperience } from '@/state/experienceStore';

/** The arrival. Text over darkness with a tiny blinking cursor. Stays forever. */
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
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
      <div
        className="flex flex-col items-center transition-all duration-[1600ms] ease-out"
        style={{ opacity: show ? 1 : 0, transform: show ? 'translateY(0)' : 'translateY(10px)' }}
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
