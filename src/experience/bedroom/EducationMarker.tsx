'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { Box, Cyl } from './parts';

/** "EDUCATION" lettered on a wooden board, drawn once. */
function makeSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#7a4623';
  g.fillRect(0, 0, 640, 160);
  g.strokeStyle = '#e8c36a';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 616, 136);
  g.fillStyle = '#fbefd5';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 74px Georgia, serif';
  (g as unknown as { letterSpacing: string }).letterSpacing = '8px';
  g.fillText('EDUCATION', 320, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * A graduation cap and a lettered sign standing on top of the bookshelf, so it reads
 * as "education" at a glance. Authored in the bookshelf's frame (origin on the
 * floor, `top` = height of its top board, +z toward the room).
 */
export function EducationMarker({ top }: { top: number }) {
  const sign = useMemo(() => makeSignTexture(), []);
  const y0 = top + 0.02; // on the top board
  return (
    <group>
      {/* sign */}
      <group position={[0.17, y0 + 0.1, 0.12]} rotation={[-0.08, 0, 0]}>
        <Box size={[0.64, 0.16, 0.03]} color="#5a3216" rough={0.6} />
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.6, 0.15]} />
          <meshStandardMaterial map={sign} roughness={0.7} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.28} />
        </mesh>
      </group>

      {/* mortarboard */}
      <group position={[-0.3, y0, 0.0]}>
        <Cyl r={0.085} h={0.075} pos={[0, 0.0375, 0]} color="#1d1d24" rough={0.8} />
        <group rotation={[0, 0.5, 0]}>
          <Box size={[0.32, 0.02, 0.32]} pos={[0, 0.085, 0]} color="#1d1d24" rough={0.7} />
          <Cyl r={0.014} h={0.012} pos={[0, 0.101, 0]} color="#e8c36a" rough={0.35} />
        </group>
        {/* tassel hanging off one corner */}
        <Box size={[0.008, 0.1, 0.008]} pos={[0.2, 0.04, 0.06]} color="#e8c36a" rough={0.4} cast={false} />
        <Cyl r={0.016} h={0.04} pos={[0.2, -0.02, 0.06]} color="#e8c36a" rough={0.5} />
      </group>
    </group>
  );
}
