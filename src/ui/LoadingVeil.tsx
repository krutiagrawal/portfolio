'use client';

import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { useExperience } from '@/state/experienceStore';

/**
 * Covers the room while its models and textures stream in. The room is ~11 MB of
 * 3D assets, so on mobile data the canvas used to sit black for several seconds
 * with no sign anything was happening. Shows the loader's real progress and
 * fades out once it settles. The loader's own idle state can't be trusted in
 * the first moments (nothing has been requested yet), so an idle loader only
 * counts as "done" after it has either been seen working or waited a beat.
 */
export function LoadingVeil() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  const { active, progress, total } = useProgress();
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const sawActive = useRef(false);
  const shownProgress = useRef(0);

  if (active) sawActive.current = true;
  shownProgress.current = Math.max(shownProgress.current, progress);

  useEffect(() => {
    if (!inRoom || done) return;
    const settled = !active && (progress >= 100 || total === 0);
    if (!settled) return;
    const t = setTimeout(() => setDone(true), sawActive.current ? 350 : 1500);
    return () => clearTimeout(t);
  }, [inRoom, active, progress, total, done]);

  // never trap a visitor behind a stalled request
  useEffect(() => {
    if (!inRoom) return;
    const t = setTimeout(() => setDone(true), 25000);
    return () => clearTimeout(t);
  }, [inRoom]);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 800);
    return () => clearTimeout(t);
  }, [done]);

  if (!inRoom || gone) return null;

  const pct = Math.min(100, Math.round(shownProgress.current));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0b0907] transition-opacity duration-700"
      style={{ opacity: done ? 0 : 1, pointerEvents: done ? 'none' : 'auto' }}
    >
      <p className="mb-6 font-mono text-[0.62rem] uppercase tracking-[0.35em] text-[#f2c27a]/60">Kruti Agrawal</p>
      <div className="h-px w-44 overflow-hidden bg-white/10">
        <div className="h-full bg-[#f2c27a] transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-4 font-mono text-[0.68rem] tracking-[0.25em] text-white/45">BUILDING THE ROOM · {pct}%</p>
    </div>
  );
}
