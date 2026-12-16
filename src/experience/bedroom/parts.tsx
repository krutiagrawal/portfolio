'use client';

import type { ReactNode } from 'react';
import { RoundedBox } from '@react-three/drei';
import { makeRng } from '@/experience/textures/textureUtils';

export const C = {
  wall: '#f8e2b2',
  slate: '#d49a52',
  trim: '#fff3d8',
  wood: '#b9753c',
  woodDark: '#8c5229',
  woodLight: '#d8975a',
  steel: '#2a241f',
  sheet: '#fff4e0',
  duvet: '#3f9d96',
  duvetDark: '#2f817b',
  pillow: '#fff1d6',
  rug: '#e39a5f',
  pot: '#f3e4cb',
  leaf: '#6bb043',
  leafDark: '#4a8f35',
  warm: '#ffc77a',
};

type BoxProps = {
  size: [number, number, number];
  pos?: [number, number, number];
  rot?: [number, number, number];
  color: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  cast?: boolean;
  receive?: boolean;
  /** Bevel radius — rounds the edges for soft furnishings. */
  radius?: number;
  children?: ReactNode;
};

/** Shadow-casting box mesh — the room's basic building block. */
export function Box({
  size,
  pos = [0, 0, 0],
  rot,
  color,
  rough = 0.78,
  metal = 0,
  emissive,
  emissiveIntensity = 1,
  cast = true,
  receive = true,
  radius,
  children,
}: BoxProps) {
  if (radius) {
    return (
      <RoundedBox args={size} radius={Math.min(radius, Math.min(...size) / 2 - 0.001)} smoothness={4} position={pos} rotation={rot} castShadow={cast} receiveShadow={receive}>
        <meshStandardMaterial
          color={color}
          roughness={rough}
          metalness={metal}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissive ? emissiveIntensity : 0}
          toneMapped={!emissive}
        />
        {children}
      </RoundedBox>
    );
  }
  return (
    <mesh position={pos} rotation={rot} castShadow={cast} receiveShadow={receive}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={rough}
        metalness={metal}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        toneMapped={!emissive}
      />
      {children}
    </mesh>
  );
}

type CylProps = {
  r: number;
  h: number;
  pos?: [number, number, number];
  rot?: [number, number, number];
  color: string;
  rough?: number;
  rTop?: number;
  seg?: number;
};

export function Cyl({ r, rTop, h, pos = [0, 0, 0], rot, color, rough = 0.7, seg = 24 }: CylProps) {
  return (
    <mesh position={pos} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}

export function Ball({
  r,
  pos = [0, 0, 0],
  scale,
  color,
  rough = 0.8,
  metal = 0,
  emissive,
  emissiveIntensity = 2,
}: {
  r: number;
  pos?: [number, number, number];
  scale?: [number, number, number];
  color: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  return (
    <mesh position={pos} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 16]} />
      <meshStandardMaterial
        color={color}
        roughness={rough}
        metalness={metal}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        toneMapped={!emissive}
      />
    </mesh>
  );
}

/** Potted plant: cream pot + a fan of flattened-ellipsoid leaves. */
export function Plant({
  pos = [0, 0, 0],
  scale = 1,
  leaves = 9,
  seed = 1,
  potColor = C.pot,
  leafSize = 1,
  vine = false,
}: {
  pos?: [number, number, number];
  scale?: number;
  leaves?: number;
  seed?: number;
  potColor?: string;
  leafSize?: number;
  /** Trailing vine hanging down one side (shelf plants). */
  vine?: boolean;
}) {
  const rng = makeRng(seed);
  const items = Array.from({ length: leaves }, (_, i) => {
    const a = (i / leaves) * Math.PI * 2 + rng() * 0.5;
    const tilt = 0.35 + rng() * 0.6;
    const reach = 0.07 + rng() * 0.07;
    const h = 0.2 + rng() * 0.17;
    return { a, tilt, reach, h, dark: rng() > 0.5 };
  });
  return (
    <group position={pos} scale={scale}>
      <Cyl r={0.085} rTop={0.11} h={0.16} pos={[0, 0.08, 0]} color={potColor} rough={0.9} />
      <Cyl r={0.1} h={0.01} pos={[0, 0.16, 0]} color="#3b2a1d" />
      {items.map((l, i) => (
        <group key={i} position={[Math.cos(l.a) * 0.02, 0.17, Math.sin(l.a) * 0.02]} rotation={[0, l.a, 0]}>
          <group rotation={[0, 0, l.tilt]}>
            <Ball
              r={1}
              pos={[l.h * 0.55, 0, 0]}
              scale={[l.h * leafSize * 0.6, 0.012, 0.062 * leafSize]}
              color={l.dark ? C.leafDark : C.leaf}
              rough={0.6}
            />
          </group>
        </group>
      ))}
      {vine &&
        Array.from({ length: 9 }, (_, i) => (
          <Ball
            key={`v${i}`}
            r={1}
            pos={[0.1 + Math.sin(i * 1.4) * 0.025, 0.12 - i * 0.075, 0.03 * Math.cos(i)]}
            scale={[0.022, 0.034, 0.012]}
            color={i % 2 ? C.leaf : C.leafDark}
            rough={0.6}
          />
        ))}
    </group>
  );
}

const BOOK_COLORS = ['#f3e3bd', '#c8553d', '#e8a33d', '#3f7f85', '#8a5a3c', '#e9d3a0', '#6b8f4e', '#d97a52'];

/** A row of book spines standing on y=0, running along local +x, spines facing +z. */
export function Books({
  count,
  seed = 1,
  maxH = 0.3,
  depth = 0.2,
  pos = [0, 0, 0],
}: {
  count: number;
  seed?: number;
  maxH?: number;
  depth?: number;
  pos?: [number, number, number];
}) {
  const rng = makeRng(seed);
  let x = 0;
  const books = Array.from({ length: count }, () => {
    const w = 0.03 + rng() * 0.03;
    const h = maxH * (0.72 + rng() * 0.28);
    const b = { x: x + w / 2, w, h, color: BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)] };
    x += w + 0.004;
    return b;
  });
  return (
    <group position={pos}>
      {books.map((b, i) => (
        <Box key={i} size={[b.w, b.h, depth]} pos={[b.x, b.h / 2, 0]} color={b.color} rough={0.85} />
      ))}
    </group>
  );
}
