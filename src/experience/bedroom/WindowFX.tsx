'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSeason } from '@/state/seasonStore';
import { makeDropsTexture, makeFrostTexture } from './seasonTextures';

/** Weather on the glass itself: frost creeping in from the corners, or rain running down the pane. */
export function WindowGlassFX({ position, size }: { position: [number, number, number]; size: [number, number] }) {
  const season = useSeason((s) => s.applied);
  const frost = useMemo(() => makeFrostTexture(), []);
  const drops = useMemo(() => {
    const t = makeDropsTexture();
    t.repeat.set(1.5, 1.2);
    return t;
  }, []);
  const drops2 = useMemo(() => {
    const t = makeDropsTexture();
    t.repeat.set(2.2, 1.9);
    t.offset.set(0.4, 0.2);
    return t;
  }, []);

  useFrame((_, dt) => {
    if (season !== 'rain') return;
    drops.offset.y -= dt * 0.045;
    drops2.offset.y -= dt * 0.075;
  });

  if (season === 'winter') {
    return (
      <mesh position={position} renderOrder={7}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={frost} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
      </mesh>
    );
  }
  if (season === 'rain') {
    return (
      <group position={position}>
        {[drops, drops2].map((m, i) => (
          <mesh key={i} position={[0, 0, i * 0.002]} renderOrder={7 + i}>
            <planeGeometry args={size} />
            <meshBasicMaterial map={m} transparent opacity={i ? 0.55 : 0.8} depthWrite={false} toneMapped={false} blending={THREE.NormalBlending} />
          </mesh>
        ))}
      </group>
    );
  }
  return null;
}
