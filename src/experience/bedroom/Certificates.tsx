'use client';

import { useRef, useState } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CERTS } from '@/data/certificates';
import { useBedroom } from '@/state/bedroomStore';
import { Box } from './parts';
import { ROOM } from './Shell';
import { TapHint } from './TapHint';

const W = 0.64;
const H_ = 0.49;

const SLOTS: [number, number][] = [
  [-1.7, 2.55],
  [-1.7, 1.9],
  [-1.7, 1.25],
];

function Frame({ index, x, y }: { index: number; x: number; y: number }) {
  const cert = CERTS[index];
  const tex = useTexture(cert.src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const view = useBedroom((s) => s.view);
  const openCert = useBedroom((s) => s.openCert);
  const setHover = useBedroom((s) => s.setHover);
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!group.current) return;
    const s = hovered && view === 'room' ? 1.06 : 1;
    group.current.scale.x += (s - group.current.scale.x) * 0.2;
    group.current.scale.y = group.current.scale.x;
  });

  return (
    <group
      ref={group}
      position={[x, y, -ROOM.half + 0.045]}
      onPointerOver={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHovered(true);
        setHover(`View certificate: ${cert.name}`);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        setHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHover(null);
        document.body.style.cursor = '';
        useBedroom.getState().markSeen('certs');
        openCert(index);
      }}
    >
      {/* one marker on the middle frame is enough to say "these are tappable" */}
      {index === 1 && <TapHint id="certs" position={[0, 0, 0.12]} px={36} />}
      <Box size={[W + 0.08, H_ + 0.08, 0.035]} color="#2a2420" rough={0.5} />
      <Box size={[W + 0.03, H_ + 0.03, 0.036]} color="#efe9df" cast={false} />
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[W - 0.04, H_ - 0.04]} />
        <meshStandardMaterial map={tex} roughness={0.8} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={hovered ? 0.35 : 0.12} />
      </mesh>
    </group>
  );
}

/** Three framed certificates on the back wall in a column beside the bookshelf. */
export function Certificates() {
  return (
    <group>
      {SLOTS.map(([x, y], i) => (
        <Frame key={i} index={i} x={x} y={y} />
      ))}
    </group>
  );
}
