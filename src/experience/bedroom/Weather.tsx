'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '@/experience/textures/textureUtils';
import { IS_LOW_PERF } from '@/lib/perfTier';
import type { Weather as WeatherKind } from '@/config/seasons';
import { makeGlowTexture, makeMapleLeafTexture } from './extraTextures';
import { makePetalTexture, makeRainTexture, makeSnowTexture } from './seasonTextures';
import { maskMaterial } from './Prop';
import { WINDOW } from './Shell';
import { place } from './outdoorSpace';

interface DriftCfg {
  count: number;
  map: () => THREE.Texture;
  palette: string[];
  /** window-heights fallen per second (negative = rises) */
  speed: [number, number];
  size: [number, number];
  sway: [number, number];
  spin: number;
  depth: [number, number];
  /** tumble = free 3D flutter (leaves/petals); billboard = always faces the camera */
  mode: 'tumble' | 'billboard';
  stretch?: [number, number];
  wind?: number;
  opacity?: number;
  additive?: boolean;
  alphaTest?: number;
}

const CONFIGS: Record<WeatherKind, DriftCfg> = {
  leaves: { count: 70, map: makeMapleLeafTexture, palette: ['#e8431f', '#ff8a1f', '#ffc233', '#c2301a', '#f4a62a', '#d9601a'], speed: [0.3, 0.58], size: [0.22, 0.38], sway: [0.25, 0.75], spin: 3, depth: [1.2, 14], mode: 'tumble', alphaTest: 0.4 },
  snow: { count: 340, map: makeSnowTexture, palette: ['#ffffff', '#f2f8ff', '#e4efff'], speed: [0.07, 0.19], size: [0.08, 0.26], sway: [0.12, 0.5], spin: 0, depth: [1.2, 16], mode: 'billboard', wind: 0.1, opacity: 0.95 },
  petals: { count: 110, map: makePetalTexture, palette: ['#ffffff', '#ffffff', '#ffe6ef', '#ffd3e4'], speed: [0.1, 0.24], size: [0.12, 0.24], sway: [0.4, 1.0], spin: 2.4, depth: [1.2, 14], mode: 'tumble', alphaTest: 0.2 },
  pollen: { count: 70, map: makeGlowTexture, palette: ['#fff3a0', '#ffe066', '#ffffff'], speed: [-0.05, -0.015], size: [0.07, 0.17], sway: [0.3, 0.8], spin: 0, depth: [1.2, 16], mode: 'billboard', additive: true, opacity: 0.85 },
  rain: { count: 300, map: makeRainTexture, palette: ['#ffffff'], speed: [1.7, 2.7], size: [0.4, 0.75], sway: [0, 0], spin: 0, depth: [1.2, 15], mode: 'billboard', stretch: [0.028, 1], wind: 0.22, opacity: 0.6 },
};

const dummy = new THREE.Object3D();

/** Anything that drifts through the prism of space the window can see: leaves, snow, petals, pollen, rain. */
export function Drifters({ kind }: { kind: WeatherKind }) {
  const cfg = CONFIGS[kind];
  const count = IS_LOW_PERF ? Math.round(cfg.count * 0.5) : cfg.count;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const map = useMemo(() => cfg.map(), [cfg]);
  const data = useMemo(() => {
    const rng = makeRng(77 + kind.length);
    const r = (a: [number, number]) => a[0] + rng() * (a[1] - a[0]);
    return Array.from({ length: count }, () => ({
      xw: WINDOW.x0 - 1.4 + rng() * (WINDOW.x1 - WINDOW.x0 + 2.8),
      phase: rng(),
      speed: r(cfg.speed),
      s: r(cfg.depth),
      sway: r(cfg.sway),
      swayF: 0.6 + rng() * 0.9,
      spin: (rng() - 0.5) * cfg.spin,
      tilt: rng() * 6,
      size: r(cfg.size),
    }));
  }, [cfg, count, kind]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const rng = makeRng(5);
    data.forEach((_, i) => m.setColorAt(i, new THREE.Color(cfg.palette[Math.floor(rng() * cfg.palette.length)])));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [data, cfg]);

  useFrame(({ clock, camera }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const top = WINDOW.y1 + 1.4;
    const span = top - (WINDOW.y0 - 1.2);
    const [sx, sy] = cfg.stretch ?? [1, 1];
    const wind = cfg.wind ?? 0;
    data.forEach((l, i) => {
      let fall = (t * l.speed + l.phase * span) / span;
      fall = fall - Math.floor(fall); // 0 top -> 1 bottom (wraps; works for rising too)
      const yw = top - fall * span;
      const xw = l.xw + Math.sin(t * l.swayF + l.phase * 20) * l.sway + wind * fall * span;
      const [x, y, z] = place(xw, yw, l.s);
      dummy.position.set(x, y, z);
      if (cfg.mode === 'tumble') {
        dummy.rotation.set(Math.sin(t * 1.1 + l.tilt) * 1.1 + 0.6, t * l.spin + l.tilt, Math.cos(t * 0.9 + l.tilt) * 0.9);
      } else {
        dummy.quaternion.copy(camera.quaternion);
        dummy.rotateZ(kind === 'rain' ? Math.atan(wind) : t * l.spin);
      }
      const twinkle = kind === 'pollen' ? 0.7 + 0.3 * Math.sin(t * 2 + l.tilt * 3) : 1;
      dummy.scale.set(l.size * sx * twinkle, l.size * sy * twinkle, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={map}
        alphaTest={cfg.alphaTest ?? 0}
        transparent={!cfg.alphaTest}
        opacity={cfg.opacity ?? 1}
        depthWrite={false}
        blending={cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        side={THREE.DoubleSide}
        toneMapped={false}
        ref={(m) => {
          if (m) maskMaterial(m);
        }}
      />
    </instancedMesh>
  );
}
