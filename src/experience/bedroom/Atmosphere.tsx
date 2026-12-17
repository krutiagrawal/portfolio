'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '@/experience/textures/textureUtils';
import { makeBeamTexture, makeGlowTexture } from './extraTextures';
import { ROOM, WINDOW } from './Shell';
import { SUN_POS } from './BedroomLights';
import { seasonLive } from './seasonLive';
import { SEASONS } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { markShadowsDirty } from './ShadowScheduler';

const H = ROOM.half;

/** Sunbeams: soft additive shafts running from the window down to the bed and floor. */
export function LightShafts() {
  const tex = useMemo(() => makeBeamTexture(), []);
  const refs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const dir = useMemo(() => new THREE.Vector3(...SUN_POS).multiplyScalar(-1).normalize(), []);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate()), [dir]);

  const beams = useMemo(() => {
    const rng = makeRng(3);
    return Array.from({ length: 5 }, (_, i) => ({
      x: WINDOW.x0 + 0.25 + (i / 4) * (WINDOW.x1 - WINDOW.x0 - 0.5),
      y: WINDOW.y0 + 0.25 + rng() * (WINDOW.y1 - WINDOW.y0 - 0.5),
      w: 0.35 + rng() * 0.45,
      len: 2.6 + rng() * 1.6,
      o: 0.1 + rng() * 0.08,
      f: 0.3 + rng() * 0.4,
      p: rng() * 6,
    }));
  }, []);

  const season = useSeason((s) => s.applied);
  const groupRef = useRef<THREE.Group>(null);
  const beamColor = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    beamColor.set(SEASONS[season].light.sun);
    if (groupRef.current) groupRef.current.visible = seasonLive.shafts > 0.02;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.opacity = beams[i].o * seasonLive.shafts * (0.75 + 0.25 * Math.sin(t * beams[i].f + beams[i].p));
      m.color.lerp(beamColor, 0.05);
    });
  });

  return (
    <group ref={groupRef}>
      {beams.map((b, i) => (
        <group key={i} position={[b.x, b.y, -H + 0.12]} quaternion={quat}>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} position={[0, -b.len / 2, 0]} rotation={[0, r, 0]} renderOrder={4}>
              <planeGeometry args={[b.w, b.len]} />
              <meshBasicMaterial
                ref={(m) => {
                  if (r === 0) refs.current[i] = m;
                }}
                map={tex}
                color="#ffd78c"
                transparent
                opacity={b.o}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const MOTES = 70;

/** Dust motes hanging in the sunlight. */
export function DustMotes() {
  const geo = useRef<THREE.BufferGeometry>(null);
  const tex = useMemo(() => makeGlowTexture(), []);
  const base = useMemo(() => {
    const rng = makeRng(21);
    return Array.from({ length: MOTES }, () => ({
      x: -0.5 + rng() * 3.4,
      y: 0.4 + rng() * 2.4,
      z: -3 + rng() * 3.6,
      p: rng() * 10,
      s: 0.15 + rng() * 0.3,
    }));
  }, []);
  const positions = useMemo(() => new Float32Array(MOTES * 3), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    base.forEach((m, i) => {
      positions[i * 3] = m.x + Math.sin(t * m.s + m.p) * 0.25;
      positions[i * 3 + 1] = m.y + Math.sin(t * m.s * 0.7 + m.p * 2) * 0.2 - ((t * 0.02 * m.s * 10) % 0.4);
      positions[i * 3 + 2] = m.z + Math.cos(t * m.s * 0.8 + m.p) * 0.25;
    });
    if (geo.current) {
      geo.current.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" count={MOTES} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        size={0.07}
        color="#fff0c0"
        transparent
        opacity={0.8}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        sizeAttenuation
      />
    </points>
  );
}

export function FairyString({ from, to, sag = 0.28, count = 12, seed = 1 }: { from: [number, number, number]; to: [number, number, number]; sag?: number; count?: number; seed?: number }) {
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const { wire, bulbs } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= sag * 1.6;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    return {
      wire: new THREE.TubeGeometry(curve, 40, 0.008, 5, false),
      bulbs: Array.from({ length: count }, (_, i) => curve.getPoint((i + 0.5) / count)),
    };
  }, [from, to, sag, count]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (m) m.emissiveIntensity = 2.1 + Math.sin(t * 1.6 + i * 1.7 + seed) * 0.7;
    });
  });

  return (
    <group>
      <mesh geometry={wire}>
        <meshStandardMaterial color="#5a4630" roughness={0.8} />
      </mesh>
      {bulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <meshStandardMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color="#fff2cf"
            emissive={i % 3 === 0 ? '#ffb347' : '#ffd27a'}
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Warm string lights draped along the walls. */
export function FairyLights() {
  const y = ROOM.height - 0.3;
  return (
    <group>
      {/* left wall, in three scallops */}
      <FairyString from={[-H + 0.07, y, -3.0]} to={[-H + 0.07, y, -0.9]} seed={1} />
      <FairyString from={[-H + 0.07, y, -0.9]} to={[-H + 0.07, y, 1.2]} seed={2} />
      <FairyString from={[-H + 0.07, y, 1.2]} to={[-H + 0.07, y, 3.1]} seed={3} />
      {/* back wall, left of the window */}
      <FairyString from={[-2.9, y + 0.05, -H + 0.07]} to={[-1.15, y + 0.05, -H + 0.07]} seed={4} />
    </group>
  );
}

/** Eases the whole diorama a few degrees toward the pointer, plus a slow breathing sway. */
export function ParallaxRig({ active, children }: { active: boolean; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const shadowed = useRef({ x: 0, y: 0 }); // the rotation the shadow maps were last drawn at
  useFrame(({ pointer, clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const k = Math.min(1, dt * 2.5);
    const ty = active ? pointer.x * 0.05 + Math.sin(clock.elapsedTime * 0.25) * 0.012 : 0;
    const tx = active ? -pointer.y * 0.025 + Math.sin(clock.elapsedTime * 0.31) * 0.006 : 0;
    g.rotation.y += (ty - g.rotation.y) * k;
    g.rotation.x += (tx - g.rotation.x) * k;
    // shadow maps are frozen between changes: redraw once the room has turned enough to show
    if (Math.abs(g.rotation.y - shadowed.current.y) > 0.0025 || Math.abs(g.rotation.x - shadowed.current.x) > 0.0015) {
      shadowed.current = { x: g.rotation.x, y: g.rotation.y };
      markShadowsDirty();
    }
  });
  return <group ref={group}>{children}</group>;
}
