'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Box, Cyl } from './parts';
import { makeGlowTexture } from './extraTextures';

const STEAM_N = 9;
const CARAFE_R = 0.05;
const CARAFE_H = 0.13;

/**
 * A drip coffee maker that is always mid-brew: coffee streams into the glass
 * carafe (the level slowly rises and resets), the warming light glows and steam
 * curls up from the carafe and the brew head. Faces local +x.
 */
export function CoffeeMaker({ pos = [0, 0, 0], rotY = 0, scale = 1 }: { pos?: [number, number, number]; rotY?: number; scale?: number }) {
  const glow = useMemo(() => makeGlowTexture(), []);
  const liquid = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const drop = useRef<THREE.Mesh>(null);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const steam = useRef<(THREE.Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // brewing cycle: 40 s fill, a 2 s hold, then the carafe is poured out over 4 s
    // before the next brew starts. (It used to snap from full to near-empty in one
    // frame, which read as a glitch.)
    const c = t % 46;
    const fill = Math.min(1, c / 40);
    const d = Math.min(1, Math.max(0, (c - 42) / 4));
    const level = 0.12 + fill * 0.78 - d * d * (3 - 2 * d) * 0.78;
    const brewing = c < 40;
    if (liquid.current) {
      const h = CARAFE_H * 0.86 * level;
      liquid.current.scale.y = Math.max(0.001, h);
      liquid.current.position.y = 0.022 + h / 2;
    }
    if (stream.current) {
      const top = 0.27;
      const bottom = 0.058 + CARAFE_H * 0.86 * level;
      stream.current.visible = brewing;
      stream.current.scale.y = Math.max(0.001, top - bottom);
      stream.current.position.y = (top + bottom) / 2;
      stream.current.scale.x = stream.current.scale.z = 0.8 + Math.sin(t * 28) * 0.25;
    }
    if (drop.current) {
      const p = (t * 3.2) % 1;
      drop.current.visible = brewing;
      drop.current.position.y = 0.285 - p * 0.05;
      drop.current.scale.setScalar(1 - p * 0.3);
    }
    if (led.current) led.current.emissiveIntensity = 1.4 + Math.sin(t * 3) * 0.5;
    steam.current.forEach((s, i) => {
      if (!s) return;
      const ph = (t * 0.32 + i / STEAM_N) % 1;
      const fromHead = i % 3 === 0;
      const ox = fromHead ? -0.03 : 0.025;
      const oy = fromHead ? 0.3 : 0.2;
      s.position.set(ox + Math.sin(ph * 7 + i * 1.7) * 0.025, oy + ph * 0.34, Math.cos(ph * 5 + i) * 0.02);
      const k = 0.07 + ph * 0.16;
      s.scale.set(k, k, 1);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(Math.PI * ph) * 0.55;
    });
  });

  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      {/* base + warming plate */}
      <Box size={[0.2, 0.03, 0.16]} pos={[0.0, 0.015, 0]} color="#1f1d1b" rough={0.4} radius={0.008} />
      <Box size={[0.16, 0.006, 0.14]} pos={[0.015, 0.033, 0]} color="#3a3633" metal={0.5} rough={0.35} />
      {/* back column */}
      <Box size={[0.07, 0.3, 0.14]} pos={[-0.065, 0.18, 0]} color="#27231f" rough={0.45} radius={0.01} />
      {/* brew head overhanging the carafe */}
      <Box size={[0.19, 0.06, 0.15]} pos={[-0.0, 0.305, 0]} color="#2f2a26" rough={0.45} radius={0.012} />
      <Box size={[0.19, 0.012, 0.15]} pos={[-0.0, 0.34, 0]} color="#c8a15a" metal={0.6} rough={0.35} radius={0.005} />
      <Cyl r={0.018} h={0.02} pos={[0.025, 0.268, 0]} color="#171513" />
      {/* control strip + warm light */}
      <Box size={[0.006, 0.04, 0.09]} pos={[-0.028, 0.2, 0]} color="#171513" />
      <mesh position={[-0.026, 0.235, 0.05]}>
        <sphereGeometry args={[0.007, 10, 8]} />
        <meshStandardMaterial ref={led} color="#ff4d2e" emissive="#ff3a1c" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>

      {/* carafe: glass shell, coffee, handle */}
      <group position={[0.025, 0.036, 0]}>
        <mesh position={[0, 0.0, 0]} ref={liquid} scale={[1, 0.01, 1]}>
          <cylinderGeometry args={[CARAFE_R * 0.9, CARAFE_R * 0.86, 1, 20]} />
          <meshStandardMaterial color="#3a1c0c" roughness={0.25} emissive="#3a1c0c" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.022 + CARAFE_H / 2 - 0.022, 0]}>
          <cylinderGeometry args={[CARAFE_R, CARAFE_R * 0.92, CARAFE_H, 20, 1, true]} />
          <meshStandardMaterial color="#f4fbff" transparent opacity={0.22} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <Cyl r={CARAFE_R * 0.92} h={0.008} pos={[0, 0.004, 0]} color="#171513" />
        <Cyl r={CARAFE_R + 0.004} h={0.01} pos={[0, CARAFE_H - 0.008, 0]} color="#171513" />
        <mesh position={[0, CARAFE_H * 0.5, CARAFE_R + 0.012]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.032, 0.006, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#171513" roughness={0.5} />
        </mesh>
      </group>

      {/* coffee stream + drip */}
      <mesh ref={stream} position={[0.025, 0.2, 0]} scale={[1, 1, 1]}>
        <cylinderGeometry args={[0.0035, 0.0035, 1, 6]} />
        <meshStandardMaterial color="#4a2410" roughness={0.3} emissive="#4a2410" emissiveIntensity={0.3} />
      </mesh>
      <mesh ref={drop} position={[0.025, 0.28, 0]}>
        <sphereGeometry args={[0.0065, 8, 6]} />
        <meshStandardMaterial color="#4a2410" roughness={0.3} />
      </mesh>

      {/* steam */}
      {Array.from({ length: STEAM_N }, (_, i) => (
        <sprite
          key={i}
          ref={(s) => {
            steam.current[i] = s;
          }}
          position={[0.02, 0.3, 0]}
          renderOrder={20}
        >
          <spriteMaterial map={glow} color="#fffaf0" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}
