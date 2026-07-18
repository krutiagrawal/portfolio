'use client';

import { useEffect, useRef } from 'react';
import { sceneAnim } from '@/state/sceneAnim';

/**
 * Full-screen black veil whose opacity tracks `sceneAnim.fade`. Driven by rAF so
 * it stays perfectly in step with the GSAP timeline without React re-renders.
 */
export function FadeOverlay() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
      (window as unknown as { __anim: unknown }).__anim = sceneAnim;
    }
    let raf = 0;
    const tick = () => {
      if (ref.current) ref.current.style.opacity = String(sceneAnim.fade);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed inset-0 z-40 bg-void"
      style={{ opacity: 1 }}
    />
  );
}
