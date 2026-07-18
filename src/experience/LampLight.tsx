'use client';

import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LAMP_LIGHT } from '@/config/scene.config';
import { sceneAnim } from '@/state/sceneAnim';

const SPOT_INTENSITY = 4.5;

/**
 * The warm desk lamp — the primary and near-only light source. It lives inside
 * the DeskSetup group so it rotates with the lamp model and always throws from
 * the bulb onto the desk. The spot target is an in-group object (so it rotates
 * too). Intensity scales with `sceneAnim.roomLight`, dimming with the rest of
 * the room as the portal takes over.
 */
export function LampLight() {
  const spot = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);

  useLayoutEffect(() => {
    if (spot.current && target.current) spot.current.target = target.current;
  }, []);

  useFrame(() => {
    if (spot.current) spot.current.intensity = SPOT_INTENSITY * sceneAnim.roomLight;
  });

  return (
    <>
      <spotLight
        ref={spot}
        position={LAMP_LIGHT.position}
        color={LAMP_LIGHT.color}
        intensity={SPOT_INTENSITY}
        angle={0.8}
        penumbra={1}
        decay={2}
        distance={5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-radius={5}
        shadow-camera-near={0.1}
        shadow-camera-far={5}
      />
      <object3D ref={target} position={LAMP_LIGHT.target} />

      {/*
        The bulb itself stays hidden inside the lamp shade — only its light
        (the spotlight rays landing on the desk) should read on screen. A
        point light sitting right at the bulb position, this close to the
        shade, lit the shade's own interior/rim unevenly and read as a bright
        reflection on one side of the head rather than light escaping from
        inside it — so there's no housing-glow point light here anymore. The
        room's ambient/hemisphere fill (see Lighting) covers the housing.
      */}
    </>
  );
}
