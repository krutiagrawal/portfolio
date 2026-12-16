'use client';

import { useEffect, useState } from 'react';
import { useSeason } from '@/state/seasonStore';
import { SERIF, themeVars, useSeasonDef } from './seasonTheme';

/**
 * The season change: a soft wash sweeps across the screen in the direction of the swipe,
 * the new season's name is written across it, and the room is redressed underneath while
 * nothing is visible. Then the wash lifts to reveal the new world.
 */
export function SeasonVeil() {
  const def = useSeasonDef();
  const stamp = useSeason((s) => s.stamp);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!stamp) return;
    setShown(stamp);
    const t = setTimeout(() => setShown(0), 1600);
    return () => clearTimeout(t);
  }, [stamp]);

  if (!shown) return null;

  return (
    <div key={shown} style={{ ...themeVars(def), position: 'fixed', inset: 0, zIndex: 55, pointerEvents: 'none' }}>
      <style>{`
        @keyframes sv-dip { 0% { opacity: 0; } 32%, 56% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes sv-name { 0%, 14% { opacity: 0; transform: translateY(8px); letter-spacing: 0.3em; } 36%, 56% { opacity: 1; transform: none; letter-spacing: 0.1em; } 90%, 100% { opacity: 0; transform: translateY(-6px); letter-spacing: 0.06em; } }
      `}</style>
      {/* the same scene, softly blurred for a beat, while the room is redressed underneath */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'color-mix(in srgb, var(--s-wash-a) 10%, transparent)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          animation: 'sv-dip 1.5s ease-in-out both',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 'clamp(40px, 5.5vw, 72px)', color: 'var(--s-ink)', textShadow: '0 2px 30px rgba(255,255,255,0.35)', animation: 'sv-name 1.5s ease both' }}>{def.label}</div>
      </div>
    </div>
  );
}
