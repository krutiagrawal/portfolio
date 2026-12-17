'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { useBedroom } from '@/state/bedroomStore';
import { useSeason } from '@/state/seasonStore';
import { useQuality } from '@/state/qualityStore';

/**
 * Shadow maps are the single most expensive thing in this scene: three.js redraws every
 * shadow-casting light's depth map, from every shadow-casting object, on EVERY frame by
 * default, even though the room is almost entirely still.
 *
 * So the maps are frozen, and redrawn only when something that casts a shadow has moved:
 *   - `markShadowsDirty()`         one redraw soon (the pointer parallax nudged the room)
 *   - `markShadowsDirty(ms)`       redraw every frame for `ms` (the mug is falling, a season
 *                                  swap, the models are still arriving)
 * On a full-quality device it also redraws at ~15 Hz so the tree's dappled leaf shadows keep
 * drifting; on anything weaker they hold still, which is the "baked" look.
 */
export const shadowSync = { dirty: true, until: 0, redraws: 0, frames: 0 };

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  // dev only: lets the console confirm how many frames actually redrew the shadow maps
  (window as unknown as { __shadowSync: unknown }).__shadowSync = shadowSync;
}

export function markShadowsDirty(forMs = 0) {
  shadowSync.dirty = true;
  if (forMs > 0) shadowSync.until = Math.max(shadowSync.until, performance.now() + forMs);
}

export function ShadowScheduler() {
  const gl = useThree((s) => s.gl);
  const level = useQuality((s) => s.level);
  const view = useBedroom((s) => s.view);
  const season = useSeason((s) => s.applied);
  const loading = useProgress((s) => s.active);
  const last = useRef(0);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    markShadowsDirty(8000); // the first seconds: models and textures are still arriving
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  // things that move or appear without any per-frame signal of their own
  useEffect(() => {
    markShadowsDirty(2500);
  }, [season, view, level]);
  useEffect(() => {
    if (loading) markShadowsDirty(1500);
  }, [loading]);

  useFrame(() => {
    shadowSync.frames++;
    const now = performance.now();
    const animating = now < shadowSync.until;
    const periodic = level === 0 && now - last.current > 66;
    const nudged = shadowSync.dirty && now - last.current > 80;
    if (animating || periodic || nudged) {
      gl.shadowMap.needsUpdate = true;
      shadowSync.dirty = false;
      shadowSync.redraws++;
      last.current = now;
    }
  });

  return null;
}
