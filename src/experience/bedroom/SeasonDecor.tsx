'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSeason } from '@/state/seasonStore';
import { makeGlowTexture } from './extraTextures';
import { makeSunflowerTexture } from './seasonTextures';
import { FairyString } from './Atmosphere';
import { ROOM, WINDOW } from './Shell';

const hz = -ROOM.half + 0.04;
const SILL_Y = WINDOW.y0 - 0.03; // top of the sill
const SILL_Z = hz + 0.1;

function Candle({ x, h = 0.14, seed = 0 }: { x: number; h?: number; seed?: number }) {
  const flame = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const glow = useMemo(() => makeGlowTexture(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 7 + seed * 5;
    const f = 1 + Math.sin(t) * 0.12 + Math.sin(t * 2.7) * 0.08;
    if (flame.current) flame.current.scale.set(1 / f, f, 1 / f);
    if (halo.current) halo.current.material.opacity = 0.55 + Math.sin(t * 0.8) * 0.12 + Math.sin(t * 2.3) * 0.06;
  });
  return (
    <group position={[x, SILL_Y, SILL_Z]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.037, h, 14]} />
        <meshStandardMaterial color="#fbf0dc" roughness={0.7} emissive="#ffcf8a" emissiveIntensity={0.15} />
      </mesh>
      <mesh ref={flame} position={[0, h + 0.035, 0]}>
        <sphereGeometry args={[0.016, 10, 10]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
      <sprite ref={halo} position={[0, h + 0.04, 0]} scale={[0.34, 0.34, 1]}>
        <spriteMaterial map={glow} color="#ffb454" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
}

function Wreath() {
  const berries = useMemo(() => Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2), []);
  return (
    <group position={[WINDOW.x0 + 0.62, WINDOW.y1 - 0.66, hz + 0.1]}>
      <mesh>
        <torusGeometry args={[0.26, 0.065, 12, 40]} />
        <meshStandardMaterial color="#1f5a34" roughness={0.95} />
      </mesh>
      {berries.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.05]}>
          <sphereGeometry args={[i % 2 ? 0.018 : 0.026, 8, 8]} />
          <meshStandardMaterial color={i % 2 ? '#ffd27a' : '#c8202f'} roughness={0.5} emissive={i % 2 ? '#ffb347' : '#000000'} emissiveIntensity={i % 2 ? 1.4 : 0} toneMapped={false} />
        </mesh>
      ))}
      {/* bow */}
      <group position={[0, -0.26, 0.07]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.06, 0, 0]} rotation={[0, 0, s * 0.5]} scale={[1, 0.6, 0.4]}>
            <sphereGeometry args={[0.07, 12, 10]} />
            <meshStandardMaterial color="#b3202f" roughness={0.8} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.03, 10, 10]} />
          <meshStandardMaterial color="#8f1824" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function Garland() {
  const { tube, berries } = useMemo(() => {
    const z = hz + 0.22;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.1, 3.96, z), new THREE.Vector3(1.0, 3.5, z), new THREE.Vector3(3.1, 3.96, z));
    return { tube: new THREE.TubeGeometry(curve, 48, 0.06, 8, false), berries: Array.from({ length: 16 }, (_, i) => curve.getPoint((i + 0.5) / 16)) };
  }, []);
  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color="#1f5a34" roughness={0.95} />
      </mesh>
      {berries.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.03, p.z + 0.05]}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshStandardMaterial color="#c8202f" roughness={0.5} />
        </mesh>
      ))}
      <FairyString from={[-1.1, 3.98, hz + 0.3]} to={[3.1, 3.98, hz + 0.3]} sag={0.22} count={22} seed={7} />
    </group>
  );
}

function TulipVase() {
  const tulips = [
    { x: -0.07, h: 0.34, c: '#ff6f9f', t: 0.1 },
    { x: 0.0, h: 0.4, c: '#ffd23f', t: -0.05 },
    { x: 0.07, h: 0.31, c: '#ff9ec4', t: -0.12 },
    { x: -0.03, h: 0.27, c: '#ffffff', t: 0.05 },
  ];
  return (
    <group position={[1.15, SILL_Y, SILL_Z]}>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.07, 0.05, 0.14, 16]} />
        <meshStandardMaterial color="#cfeff4" transparent opacity={0.55} roughness={0.1} />
      </mesh>
      {tulips.map((t, i) => (
        <group key={i} position={[t.x, 0.1, 0]} rotation={[0, 0, t.t]}>
          <mesh position={[0, t.h / 2, 0]}>
            <cylinderGeometry args={[0.006, 0.006, t.h, 5]} />
            <meshStandardMaterial color="#4f9a3a" />
          </mesh>
          <mesh position={[0, t.h + 0.02, 0]} scale={[1, 1.35, 1]}>
            <sphereGeometry args={[0.035, 12, 10]} />
            <meshStandardMaterial color={t.c} roughness={0.6} emissive={t.c} emissiveIntensity={0.15} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SunflowerPot() {
  const map = useMemo(() => makeSunflowerTexture(), []);
  const stems = [
    { x: -0.07, h: 0.38, s: 0.17 },
    { x: 0.05, h: 0.46, s: 0.2 },
  ];
  return (
    <group position={[1.15, SILL_Y, SILL_Z]} rotation={[0, Math.PI / 5, 0]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.075, 0.055, 0.12, 16]} />
        <meshStandardMaterial color="#f3e4cb" roughness={0.8} />
      </mesh>
      {stems.map((s, i) => (
        <group key={i} position={[s.x, 0.1, 0]}>
          <mesh position={[0, s.h / 2, 0]}>
            <cylinderGeometry args={[0.007, 0.008, s.h, 5]} />
            <meshStandardMaterial color="#4f9a3a" />
          </mesh>
          <mesh position={[0, s.h + 0.01, 0.015]} rotation={[-0.2, 0, 0]}>
            <planeGeometry args={[s.s * 1.7, s.s * 1.7]} />
            <meshBasicMaterial map={map} transparent alphaTest={0.3} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TeaMug() {
  const steam = useRef<THREE.Sprite[]>([]);
  const glow = useMemo(() => makeGlowTexture(), []);
  useFrame(({ clock }) => {
    steam.current.forEach((s, i) => {
      if (!s) return;
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1;
      s.position.set(Math.sin(t * 6 + i) * 0.015, 0.13 + t * 0.22, 0);
      s.scale.setScalar(0.05 + t * 0.12);
      s.material.opacity = (1 - t) * 0.32;
    });
  });
  return (
    <group position={[1.65, SILL_Y, SILL_Z]}>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.04, 0.034, 0.09, 16]} />
        <meshStandardMaterial color="#e8dcc4" roughness={0.6} />
      </mesh>
      <mesh position={[0.05, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.02, 0.006, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#e8dcc4" roughness={0.6} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <sprite key={i} ref={(s) => { if (s) steam.current[i] = s; }}>
          <spriteMaterial map={glow} color="#ffffff" transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/** Small seasonal touches in the room itself: wreath and garland, candles, tulips, sunflowers, a warm mug. */
export function SeasonDecor() {
  const season = useSeason((s) => s.applied);
  switch (season) {
    case 'winter':
      return (
        <group>
          <Wreath />
          <Garland />
          <Candle x={0.5} seed={1} />
          <Candle x={0.72} h={0.2} seed={2} />
          <Candle x={1.35} h={0.11} seed={3} />
        </group>
      );
    case 'rain':
      return (
        <group>
          <Candle x={0.55} seed={1} />
          <Candle x={0.78} h={0.19} seed={2} />
          <TeaMug />
        </group>
      );
    case 'spring':
      return <TulipVase />;
    case 'summer':
      return <SunflowerPot />;
    default:
      return null;
  }
}
