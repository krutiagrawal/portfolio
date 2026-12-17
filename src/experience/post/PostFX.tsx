'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, ChromaticAberration, Vignette } from '@react-three/postprocessing';
import type { ChromaticAberrationEffect } from 'postprocessing';
import { sceneAnim } from '@/state/sceneAnim';
import { useExperience } from '@/state/experienceStore';
import { GFX } from '@/lib/perfTier';
import { SEASONS } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { useQuality } from '@/state/qualityStore';

/**
 * Base grade is a whisper of high-threshold bloom so the lamp bulb (and later
 * the screen/portal glow) has a gentle believable glow — tone mapping (ACES)
 * lives on the renderer. Chromatic aberration is mounted permanently but is a
 * no-op at rest; it's driven up by `sceneAnim.chroma` for the screen dive and
 * tunnel flight, then back down as the cinematic settles on "Coming Soon".
 */
export function PostFX() {
  const chromaRef = useRef<ChromaticAberrationEffect | null>(null);
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  const bloom = SEASONS[useSeason((s) => s.applied)].light.bloom;
  const level = useQuality((s) => s.level);

  useFrame(() => {
    // Small bright additive sprites (the portal's sparks/glyphs) fringe very
    // easily — the previous 0.006 amount split every one of them into visible
    // red/green/blue ghost copies. This is a much subtler "lens" amount.
    const amount = sceneAnim.chroma * 0.0015;
    chromaRef.current?.offset.set(amount, amount * 0.6);
  });

  // minimal quality: skip the composer entirely (the renderer still tone-maps, so the look stays close)
  if (level >= 2) return null;

  return (
    <EffectComposer multisampling={level === 0 ? GFX.msaa : 0} stencilBuffer>
      <Bloom
        intensity={inRoom ? bloom : 0.15}
        luminanceThreshold={inRoom ? 0.9 : 0.95}
        luminanceSmoothing={0.2}
        mipmapBlur={level === 0 && GFX.bloomMip}
      />
      {/* @react-three/postprocessing types this ref as `typeof ChromaticAberrationEffect`
          (the class) instead of an instance — a callback ref sidesteps the mismatch. */}
      <ChromaticAberration
        ref={(instance) => {
          chromaRef.current = instance as unknown as ChromaticAberrationEffect | null;
        }}
        radialModulation={false}
        modulationOffset={0}
      />
      <Vignette eskil={false} offset={0.25} darkness={inRoom ? 0.28 : 0} />
    </EffectComposer>
  );
}
