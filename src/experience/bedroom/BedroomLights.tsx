'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { GFX } from '@/lib/perfTier';
import { SEASONS } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { useQuality } from '@/state/qualityStore';
import { seasonLive } from './seasonLive';

/** Direction the window sun travels once it is inside the room (shared with the light shafts). */
export const SUN_POS: [number, number, number] = [4.2, 7.5, -13.5];

/**
 * The room's lighting, driven by the current season: golden-hour sun and warm fill in
 * autumn, a dim blue dusk with a roaring lamp in winter, bright noon in summer, flat grey
 * light and lamplight in the rain. Every value eases toward its target, so a season change
 * glides in rather than snapping. Lightning briefly overexposes everything.
 */
export function BedroomLights() {
  const season = useSeason((s) => s.applied);
  const level = useQuality((s) => s.level);
  const gl = useThree((s) => s.gl);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.PointLight>(null);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const L = SEASONS[season].light;
    const k = 1 - Math.exp(-dt * 2.4);
    const f = seasonLive.flash;
    const ease = (v: number, to: number) => v + (to - v) * k;
    if (hemi.current) {
      hemi.current.color.lerp(tmp.set(L.hemiSky), k);
      hemi.current.groundColor.lerp(tmp.set(L.hemiGround), k);
      hemi.current.intensity = ease(hemi.current.intensity, L.hemi + f * 2.2);
    }
    if (amb.current) {
      amb.current.color.lerp(tmp.set(L.ambient), k);
      amb.current.intensity = ease(amb.current.intensity, L.ambientI + f * 0.6);
    }
    if (fill.current) {
      fill.current.color.lerp(tmp.set(L.fill), k);
      fill.current.intensity = ease(fill.current.intensity, L.fillI);
    }
    if (sun.current) {
      sun.current.color.lerp(tmp.set(L.sun), k);
      sun.current.intensity = ease(sun.current.intensity, L.sunI + f * 3.5);
    }
    if (lamp.current) {
      lamp.current.color.lerp(tmp.set(L.lamp), k);
      lamp.current.intensity = ease(lamp.current.intensity, L.lampI);
    }
    if (glow.current) glow.current.intensity = ease(glow.current.intensity, L.glow);
    gl.toneMappingExposure = ease(gl.toneMappingExposure, L.exposure);
    seasonLive.shafts = ease(seasonLive.shafts, L.shafts);
  });

  const A = SEASONS.autumn.light;
  return (
    <>
      <hemisphereLight ref={hemi} args={[A.hemiSky, A.hemiGround, A.hemi]} />
      <ambientLight ref={amb} color={A.ambient} intensity={A.ambientI} />

      {/* fill from the open corner (shadow-casting, soft) */}
      <directionalLight
        ref={fill}
        position={[6, 9, 7]}
        intensity={A.fillI}
        color={A.fill}
        castShadow
        shadow-mapSize={[GFX.shadowMap, GFX.shadowMap]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* the sun (or the moon), from behind the back wall through the window */}
      <directionalLight
        ref={sun}
        position={SUN_POS}
        intensity={A.sunI}
        color={A.sun}
        castShadow={GFX.sunShadow && level === 0}
        shadow-mapSize={[GFX.shadowMap, GFX.shadowMap]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={3}
        shadow-camera-far={34}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />

      {/* the mushroom lamp on the nightstand */}
      <pointLight ref={lamp} position={[-0.35, 1.0, -2.75]} color={A.lamp} intensity={A.lampI} distance={4.6} decay={1.6} />
      {/* a warm glow filling the room when it is dark outside */}
      <pointLight ref={glow} position={[-0.6, 3.1, 0.2]} color="#ffb36b" intensity={0} distance={9} decay={1.7} />
    </>
  );
}
