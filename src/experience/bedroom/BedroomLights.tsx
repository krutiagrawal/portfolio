'use client';

import { IS_LOW_PERF } from '@/lib/perfTier';

/** Direction the window sun travels once it is inside the room (shared with the light shafts). */
export const SUN_POS: [number, number, number] = [4.2, 7.5, -13.5];

/**
 * Golden-hour lighting: a low warm sun pouring through the big window (casting
 * dappled maple shadows), a soft fill from the open corner, and the lamp glows.
 */
export function BedroomLights() {
  return (
    <>
      <hemisphereLight args={['#fff6e8', '#cfa57a', 0.85]} />
      <ambientLight color="#fff1dc" intensity={0.4} />

      {/* fill from the open corner (shadow-casting, soft) */}
      <directionalLight
        position={[6, 9, 7]}
        intensity={0.85}
        color="#fff0d8"
        castShadow
        shadow-mapSize={IS_LOW_PERF ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* the sun, from behind the back wall through the window */}
      <directionalLight
        position={SUN_POS}
        intensity={2.3}
        color="#ffe3b0"
        castShadow={!IS_LOW_PERF}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={3}
        shadow-camera-far={34}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />

      {/* the one lamp: the mushroom lamp on the nightstand */}
      <pointLight position={[-0.35, 1.0, -2.75]} color="#ffd9a0" intensity={1.3} distance={3.8} decay={1.6} />
    </>
  );
}
