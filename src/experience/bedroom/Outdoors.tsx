'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { makeRng } from '@/experience/textures/textureUtils';
import { makeGlowTexture, makeMapleLeafTexture } from './extraTextures';
import { Prop, maskMaterial } from './Prop';
import { WINDOW, ROOM } from './Shell';

/**
 * The backyard seen through the window. Everything here is stencil-masked to the
 * window pane, so it is a real 3D scene behind the wall: orbiting the room gives
 * honest parallax on the trees and the falling leaves.
 *
 * Objects are authored in "window coordinates" (xw, yw, dz): the spot on the
 * window plane an object appears at for the home camera, and how far behind the
 * wall it stands. `place` converts that to world space along the view ray.
 */
const WALL_Z = -ROOM.half;
const RAY = new THREE.Vector3(0.581, 0.573, 0.581); // from scene towards the home camera
const GROUND = -5.4;

function place(xw: number, yw: number, dz: number): [number, number, number] {
  const k = dz / RAY.z;
  return [xw - RAY.x * k, yw - RAY.y * k, WALL_Z - dz];
}

/** Stand on the lawn: base sits at GROUND, appearing at window x `xw`, `dz` behind the wall. */
function stand(xw: number, dz: number): [number, number, number] {
  const k = dz / RAY.z;
  return [xw - RAY.x * k, GROUND, WALL_Z - dz];
}

const LEAF_TINTS = {
  crimson: { a: '#6e0f0a', b: '#d93a1a', c: '#ff9a2e' },
  orange: { a: '#8f3510', b: '#f2701c', c: '#ffc23a' },
  gold: { a: '#b2640f', b: '#f7a91f', c: '#fff06a' },
} as const;
type Tint = keyof typeof LEAF_TINTS;

/** Gradient-map the leaf texture's luminance onto an autumn ramp (keeps its alpha + veining). */
function autumnify(mesh: THREE.Mesh, tint: Tint) {
  const t = LEAF_TINTS[tint];
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats as THREE.MeshStandardMaterial[]) {
    if (!/leaf|leaves/i.test(m.name)) continue;
    m.alphaTest = 0.45;
    m.transparent = false;
    m.side = THREE.DoubleSide;
    m.roughness = 0.8;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uA = { value: new THREE.Color(t.a) };
      shader.uniforms.uB = { value: new THREE.Color(t.b) };
      shader.uniforms.uC = { value: new THREE.Color(t.c) };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uA;\nuniform vec3 uB;\nuniform vec3 uC;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float k = smoothstep(0.04, 0.5, lum);
          diffuseColor.rgb = k < 0.5 ? mix(uA, uB, k * 2.0) : mix(uB, uC, (k - 0.5) * 2.0);`,
        )
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb * 0.32;');
    };
    m.customProgramCacheKey = () => `autumn-${tint}`;
    m.needsUpdate = true;
  }
}

function MapleTree({ file, tint, at, height, rotY = 0, swaySeed = 0 }: { file: string; tint: Tint; at: [number, number, number]; height: number; rotY?: number; swaySeed?: number }) {
  const sway = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!sway.current) return;
    const t = clock.elapsedTime + swaySeed;
    sway.current.rotation.z = Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.006;
    sway.current.rotation.x = Math.sin(t * 0.55 + 1) * 0.008;
  });
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      <group ref={sway}>
        <Prop url={file} height={height} masked onMesh={(m) => autumnify(m, tint)} />
      </group>
    </group>
  );
}

function Sky() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffc977');
    g.addColorStop(0.4, '#ffdc9b');
    g.addColorStop(0.62, '#fff0cc');
    g.addColorStop(1, '#fff7e4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const glow = useMemo(() => makeGlowTexture(), []);
  const sunAt = useMemo(() => place(0.35, 3.4, 28), []);
  return (
    <group>
      <mesh renderOrder={-5}>
        <sphereGeometry args={[55, 24, 16]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} depthWrite={false} ref={(m) => {
          if (m) maskMaterial(m);
        }} />
      </mesh>
      {/* low sun glow */}
      <sprite position={sunAt} scale={[22, 22, 1]} renderOrder={-4}>
        <spriteMaterial
          map={glow}
          color="#fff0b8"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          toneMapped={false}
          ref={(m) => {
          if (m) maskMaterial(m);
        }}
        />
      </sprite>
    </group>
  );
}

function Ground() {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#b9b04a';
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(9);
    const specks = ['#d9a23a', '#c2641f', '#e8c04e', '#8f9a3c', '#d4782b', '#a8472a'];
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = specks[Math.floor(rng() * specks.length)];
      ctx.globalAlpha = 0.5 + rng() * 0.5;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 2 + rng() * 3, 1.2 + rng() * 2, rng() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4, GROUND, -16]}>
      <planeGeometry args={[70, 70]} />
      <meshStandardMaterial map={map} roughness={1} ref={(m) => {
          if (m) maskMaterial(m);
        }} />
    </mesh>
  );
}

/** Soft rolling hills + bushes so the horizon isn't a flat line. */
function Hills() {
  const items = useMemo(
    () => [
      { at: place(0.6, 1.0, 12), s: [12, 1.3, 5], c: '#e2a03f' },
      { at: place(3.6, 1.5, 17), s: [14, 1.5, 6], c: '#d98a3a' },
      { at: place(0.2, 1.9, 26), s: [22, 2.2, 8], c: '#f0bb5c' },
    ],
    [],
  );
  return (
    <group>
      {items.map((h, i) => (
        <mesh key={i} position={h.at} scale={h.s as [number, number, number]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color={h.c} roughness={1} emissive={h.c} emissiveIntensity={0.25} ref={(m) => {
          if (m) maskMaterial(m);
        }} />
        </mesh>
      ))}
    </group>
  );
}

const LEAF_COUNT = 70;

/** Maple leaves drifting down through the prism of space the window can see. */
function FallingLeaves() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const map = useMemo(() => makeMapleLeafTexture(), []);
  const data = useMemo(() => {
    const rng = makeRng(77);
    return Array.from({ length: LEAF_COUNT }, () => ({
      xw: WINDOW.x0 - 1.4 + rng() * (WINDOW.x1 - WINDOW.x0 + 2.8),
      phase: rng(),
      speed: 0.3 + rng() * 0.28,
      s: 1.2 + rng() * 13,
      sway: 0.25 + rng() * 0.5,
      swayF: 0.6 + rng() * 0.9,
      spin: (rng() - 0.5) * 3,
      tilt: rng() * 6,
      size: 0.22 + rng() * 0.16,
    }));
  }, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const palette = ['#e8431f', '#ff8a1f', '#ffc233', '#c2301a', '#f4a62a', '#d9601a'];
    const rng = makeRng(5);
    data.forEach((_, i) => m.setColorAt(i, new THREE.Color(palette[Math.floor(rng() * palette.length)])));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const top = WINDOW.y1 + 1.4;
    const span = top - (WINDOW.y0 - 1.2);
    data.forEach((l, i) => {
      const fall = ((t * l.speed + l.phase * span) % span) / span; // 0 top -> 1 bottom
      const yw = top - fall * span;
      const xw = l.xw + Math.sin(t * l.swayF + l.phase * 20) * l.sway;
      const [x, y, z] = place(xw, yw, l.s);
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.sin(t * 1.1 + l.tilt) * 1.1 + 0.6, t * l.spin + l.tilt, Math.cos(t * 0.9 + l.tilt) * 0.9);
      dummy.scale.setScalar(l.size);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, LEAF_COUNT]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={map}
        alphaTest={0.4}
        side={THREE.DoubleSide}
        toneMapped={false}
        ref={(m) => {
          if (m) maskMaterial(m);
        }}
      />
    </instancedMesh>
  );
}

export function Outdoors() {
  // Warm the trees so the first orbit doesn't hitch.
  useEffect(() => {
    useGLTF.preload('/models/bedroom/maple_a.glb');
    useGLTF.preload('/models/bedroom/maple_b.glb');
  }, []);
  return (
    <group>
      <Sky />
      <Ground />
      <Hills />
      {/* far trees first, then the hero maple so its whole trunk + crown read in the window */}
      <MapleTree file="/models/bedroom/maple_a.glb" tint="orange" at={stand(-0.15, 8.0)} height={2.2} rotY={2.2} swaySeed={4} />
      <MapleTree file="/models/bedroom/maple_b.glb" tint="gold" at={stand(2.75, 8.4)} height={2.4} rotY={0.6} swaySeed={2} />
      <MapleTree file="/models/bedroom/maple_a.glb" tint="crimson" at={stand(0.95, 6.5)} height={2.9} rotY={0.3} swaySeed={0} />
      <FallingLeaves />
    </group>
  );
}
