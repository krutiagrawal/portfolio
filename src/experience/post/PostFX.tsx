'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import type { ChromaticAberrationEffect } from 'postprocessing';
import { sceneAnim } from '@/state/sceneAnim';
import { IS_LOW_PERF } from '@/lib/perfTier';

/**
 * Base grade is a whisper of high-threshold bloom so the lamp bulb (and later
 * the screen/portal glow) has a gentle believable glow — tone mapping (ACES)
 * lives on the renderer. Chromatic aberration is mounted permanently but is a
 * no-op at rest; it's driven up by `sceneAnim.chroma` for the screen dive and
 * tunnel flight, then back down as the cinematic settles on "Coming Soon".
 */
export function PostFX() {
  const chromaRef = useRef<ChromaticAberrationEffect | null>(null);

  useFrame(() => {
    // Small bright additive sprites (the portal's sparks/glyphs) fringe very
    // easily — the previous 0.006 amount split every one of them into visible
    // red/green/blue ghost copies. This is a much subtler "lens" amount.
    const amount = sceneAnim.chroma * 0.0015;
    chromaRef.current?.offset.set(amount, amount * 0.6);
  });

  return (
    <EffectComposer multisampling={IS_LOW_PERF ? 0 : 4}>
      <Bloom
        intensity={0.15}
        luminanceThreshold={0.95}
        luminanceSmoothing={0.2}
        mipmapBlur={!IS_LOW_PERF}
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
    </EffectComposer>
  );
}
