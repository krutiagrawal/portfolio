'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneAnim } from '@/state/sceneAnim';

const AMBIENT_INTENSITY = 2.2;
const HEMI_INTENSITY = 3.2;

/**
 * Global fills — warm ambient + hemisphere only, no point lights. The previous
 * pass used two strong point lights for room fill, but a point light is
 * inherently directional from wherever it sits: aimed near the lamp, it lit
 * one side of the shade far more than the other and read as an external
 * reflection rather than the lamp glowing from within. ambientLight and
 * hemisphereLight add light uniformly per-surface-normal instead of from a
 * position, so they can't create that kind of one-sided hotspot on any
 * object — which is what "cozy ambient light in the entire room" actually
 * calls for. The desk lamp (see LampLight) is still the only positional/
 * shadow-casting light.
 *
 * Both fills scale with `sceneAnim.roomLight`, which the cinematic timeline
 * dims toward 0 as the portal takes over the room.
 */
export function Lighting() {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  useFrame(() => {
    const roomLight = sceneAnim.roomLight;
    if (ambientRef.current) ambientRef.current.intensity = AMBIENT_INTENSITY * roomLight;
    if (hemiRef.current) hemiRef.current.intensity = HEMI_INTENSITY * roomLight;
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={AMBIENT_INTENSITY} color="#4a3c2e" />
      <hemisphereLight ref={hemiRef} args={['#8a7358', '#241d16', HEMI_INTENSITY]} />
    </>
  );
}
