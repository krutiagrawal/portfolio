'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useBedroom } from '@/state/bedroomStore';
import { Box } from './parts';
import { TapHint } from './TapHint';

const W = 0.42;
const D = 0.28;

/** The envelope's face: cream paper, the V of the flap, and a red wax seal. Drawn once. */
function makeEnvelopeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 450;
  c.height = 300;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f6ecd4';
  g.fillRect(0, 0, 450, 300);
  g.strokeStyle = '#c9b48a';
  g.lineWidth = 4;
  g.strokeRect(6, 6, 438, 288);
  g.beginPath();
  g.moveTo(6, 6);
  g.lineTo(225, 170);
  g.lineTo(444, 6);
  g.moveTo(6, 294);
  g.lineTo(170, 150);
  g.moveTo(444, 294);
  g.lineTo(280, 150);
  g.stroke();
  // wax seal
  g.fillStyle = '#b3261e';
  g.beginPath();
  g.arc(225, 170, 34, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(225, 170, 22, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = '700 30px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('K', 225, 172);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * A sealed letter on the desk. Click it and the contact card opens (email, LinkedIn,
 * GitHub and a message form). The camera stays in the room for this one.
 */
export function ContactLetter({ pos }: { pos: [number, number, number] }) {
  const view = useBedroom((s) => s.view);
  const setView = useBedroom((s) => s.setView);
  const setHover = useBedroom((s) => s.setHover);
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);
  const tex = useMemo(() => makeEnvelopeTexture(), []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const s = hovered && view === 'room' ? 1.18 : 1;
    g.scale.x += (s - g.scale.x) * 0.2;
    g.scale.y = g.scale.z = g.scale.x;
  });

  return (
    <group position={pos} rotation={[0, 0.5, 0]}>
      <group
        ref={group}
        onPointerOver={(e) => {
          if (view !== 'room') return;
          e.stopPropagation();
          setHovered(true);
          setHover('Get in touch');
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
          setHovered(false);
          setHover(null);
          document.body.style.cursor = '';
          useBedroom.getState().markSeen('letter');
          setView('contact');
        }}
      >
        <TapHint id="letter" position={[0, 0.16, 0]} px={36} />
        <Box size={[W, 0.012, D]} color="#f6ecd4" rough={0.9} />
        <mesh position={[0, 0.0066, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, D]} />
          <meshStandardMaterial map={tex} roughness={0.9} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={hovered ? 0.4 : 0.15} />
        </mesh>
        {/* generous invisible hit area: the letter is small and fingers are not */}
        <mesh visible={false} position={[0, 0.05, 0]}>
          <boxGeometry args={[0.6, 0.18, 0.46]} />
        </mesh>
      </group>
    </group>
  );
}
