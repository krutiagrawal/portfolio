'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { makeRng } from '@/experience/textures/textureUtils';
import { IS_LOW_PERF } from '@/lib/perfTier';
import { SEASONS, type Ramp, type SeasonDef } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { makeGlowTexture } from './extraTextures';
import { makeButterflyTexture, makeCloudTexture, makeGroundTexture, makeRaysTexture, makeSkyTexture, makeSunflowerTexture } from './seasonTextures';
import { Prop, maskMaterial } from './Prop';
import { WINDOW } from './Shell';
import { GROUND, WALL_Z, place, stand } from './outdoorSpace';
import { Drifters } from './Weather';
import { seasonLive } from './seasonLive';

const mask = (m: THREE.Material | null) => {
  if (m) maskMaterial(m);
};

/* ----------------------------------------------------------------------------------- */
/* Trees: one maple model, recoloured per season (and stripped bare in winter)          */
/* ----------------------------------------------------------------------------------- */

interface LeafState {
  a: THREE.Color;
  b: THREE.Color;
  c: THREE.Color;
  show: number;
}

function setLeafState(m: THREE.Material, ramp: Ramp, show: boolean) {
  const ud = m.userData as { leaf?: LeafState };
  const st = (ud.leaf ??= { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color(), show: 1 });
  st.a.set(ramp[0]);
  st.b.set(ramp[1]);
  st.c.set(ramp[2]);
  st.show = show ? 1 : 0;
}

/** Gradient-map the leaf texture's luminance onto a seasonal ramp (keeps its alpha + veining). */
function seasonify(mesh: THREE.Mesh, ramp: Ramp, show: boolean) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats as THREE.MeshStandardMaterial[]) {
    if (!/leaf|leaves/i.test(m.name)) continue;
    setLeafState(m, ramp, show);
    m.alphaTest = 0.45;
    m.transparent = false;
    m.side = THREE.DoubleSide;
    m.roughness = 0.8;
    m.onBeforeCompile = (shader) => {
      const st = (m.userData as { leaf: LeafState }).leaf;
      shader.uniforms.uA = { value: st.a };
      shader.uniforms.uB = { value: st.b };
      shader.uniforms.uC = { value: st.c };
      shader.uniforms.uShow = { get value() { return st.show; } } as THREE.IUniform;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uA;\nuniform vec3 uB;\nuniform vec3 uC;\nuniform float uShow;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          if (uShow < 0.5) discard;
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float k = smoothstep(0.04, 0.5, lum);
          diffuseColor.rgb = k < 0.5 ? mix(uA, uB, k * 2.0) : mix(uB, uC, (k - 0.5) * 2.0);`,
        )
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb * 0.32;');
    };
    m.customProgramCacheKey = () => 'season-leaf';
    m.needsUpdate = true;
  }
}

function applyToTree(root: THREE.Object3D, ramp: Ramp, show: boolean) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let isLeaf = false;
    for (const m of mats) {
      if (/leaf|leaves/i.test(m.name)) {
        setLeafState(m, ramp, show);
        isLeaf = true;
      }
    }
    if (isLeaf) mesh.castShadow = show; // no dappled leaf shadows on a bare tree
  });
}

function SeasonTree({ file, index, at, height, rotY = 0, swaySeed = 0, def }: { file: string; index: 0 | 1 | 2; at: [number, number, number]; height: number; rotY?: number; swaySeed?: number; def: SeasonDef }) {
  const sway = useRef<THREE.Group>(null);
  const ramp = def.trees.ramps[index];
  const show = def.trees.show;
  const latest = useRef({ ramp, show });
  latest.current = { ramp, show };

  useEffect(() => {
    if (sway.current) applyToTree(sway.current, ramp, show);
  }, [ramp, show]);

  useFrame(({ clock }) => {
    if (!sway.current) return;
    const t = clock.elapsedTime + swaySeed;
    // heavier sway in rain, gentler in snow
    const k = def.weather === 'rain' ? 2.2 : def.weather === 'snow' ? 0.5 : 1;
    sway.current.rotation.z = (Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.006) * k;
    sway.current.rotation.x = Math.sin(t * 0.55 + 1) * 0.008 * k;
  });
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      <group ref={sway}>
        <Prop url={file} height={height} masked onMesh={(m) => seasonify(m, latest.current.ramp, latest.current.show)} />
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Sky, sun, moon, stars, clouds                                                        */
/* ----------------------------------------------------------------------------------- */

function Sky({ def }: { def: SeasonDef }) {
  const tex = useMemo(() => makeSkyTexture(def), [def]);
  const glow = useMemo(() => makeGlowTexture(), []);
  const rays = useMemo(() => makeRaysTexture(), []);
  const skyMat = useRef<THREE.MeshBasicMaterial | null>(null);
  const raysRef = useRef<THREE.Sprite>(null);
  const sunAt = useMemo(() => place(def.id === 'winter' ? 1.9 : 0.35, def.id === 'winter' ? 3.35 : 3.4, 28), [def.id]);
  const stars = useMemo(() => {
    if (def.id !== 'winter') return null;
    const rng = makeRng(8);
    const p = new Float32Array(80 * 3);
    for (let i = 0; i < 80; i++) {
      const [x, y, z] = place(WINDOW.x0 - 1 + rng() * 5.5, 2.6 + rng() * 2.4, 40);
      p.set([x, y, z], i * 3);
    }
    return p;
  }, [def.id]);

  useFrame(({ clock }) => {
    skyMat.current?.color.setScalar(1 + seasonLive.flash * 1.1);
    if (raysRef.current) raysRef.current.material.rotation = clock.elapsedTime * 0.04;
  });

  return (
    <group>
      <mesh renderOrder={-5}>
        <sphereGeometry args={[55, 24, 16]} />
        <meshBasicMaterial ref={(m) => { skyMat.current = m; mask(m); }} map={tex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      {stars && (
        <points renderOrder={-4} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={80} array={stars} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial ref={mask} map={glow} size={3.2} sizeAttenuation={false} color="#fff6e0" transparent opacity={0.85} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
        </points>
      )}
      {/* sun (or moon) glow */}
      <sprite position={sunAt} scale={[def.sun.size, def.sun.size, 1]} renderOrder={-4}>
        <spriteMaterial ref={mask} map={glow} color={def.sun.color} opacity={def.sun.opacity} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
      </sprite>
      {def.id === 'winter' && (
        <sprite position={sunAt} scale={[1.5, 1.5, 1]} renderOrder={-3}>
          <spriteMaterial ref={mask} map={glow} color="#fffaf0" depthWrite={false} transparent toneMapped={false} />
        </sprite>
      )}
      {(def.id === 'summer' || def.id === 'spring') && (
        <sprite ref={raysRef} position={sunAt} scale={[def.id === 'summer' ? 46 : 30, def.id === 'summer' ? 46 : 30, 1]} renderOrder={-4}>
          <spriteMaterial ref={mask} map={rays} color="#fff6c0" opacity={def.id === 'summer' ? 0.5 : 0.22} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
        </sprite>
      )}
    </group>
  );
}

function Clouds({ def }: { def: SeasonDef }) {
  const map = useMemo(() => makeCloudTexture(), []);
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const items = useMemo(() => {
    const rng = makeRng(14);
    return Array.from({ length: def.clouds.count }, (_, i) => ({
      x: WINDOW.x0 - 2 + rng() * 7,
      y: 3.0 + rng() * 1.8,
      s: 5 + rng() * 5,
      speed: 0.012 + rng() * 0.03,
      dz: 30 + i * 0.5,
    }));
  }, [def.clouds.count]);
  useFrame(({ clock }) => {
    items.forEach((c, i) => {
      const sp = refs.current[i];
      if (!sp) return;
      const x = WINDOW.x0 - 2 + ((c.x + 2 + clock.elapsedTime * c.speed * (def.weather === 'rain' ? 3 : 1)) % 7.5);
      sp.position.set(...place(x, c.y, c.dz));
    });
  });
  if (!def.clouds.count) return null;
  return (
    <group>
      {items.map((c, i) => (
        <sprite key={i} ref={(s) => { refs.current[i] = s; }} scale={[c.s * 1.6, c.s * 0.8, 1]} renderOrder={-4}>
          <spriteMaterial ref={mask} map={map} color={def.clouds.color} opacity={def.clouds.opacity} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Ground + hills                                                                       */
/* ----------------------------------------------------------------------------------- */

function Ground({ def }: { def: SeasonDef }) {
  const map = useMemo(() => makeGroundTexture(def, 4, 0.45), [def]);
  const winter = def.id === 'winter';
  // A shallow garden strip: from just under the sill to a fence, with the horizon (hills + sky) beyond.
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.5, GROUND, WALL_Z - 2.2]}>
      <planeGeometry args={[24, 2.6]} />
      <meshStandardMaterial ref={mask} map={map} roughness={def.id === 'rain' ? 0.55 : 1} emissive={winter ? '#7f95d4' : '#000000'} emissiveIntensity={winter ? 0.12 : 0} />
    </mesh>
  );
}

function Hills({ def }: { def: SeasonDef }) {
  const items = useMemo(
    () => [
      { at: place(0.6, 3.45, 12), s: [11, 0.8, 5] },
      { at: place(3.4, 3.6, 17), s: [13, 1.0, 6] },
      { at: place(-0.6, 3.55, 24), s: [18, 1.3, 8] },
    ],
    [],
  );
  return (
    <group>
      {items.map((h, i) => (
        <mesh key={i} position={h.at} scale={h.s as [number, number, number]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial ref={mask} color={def.hills[i]} roughness={1} emissive={def.hills[i]} emissiveIntensity={def.id === 'winter' ? 0.32 : 0.25} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Winter: the snowman                                                                     */
/* ----------------------------------------------------------------------------------- */

function Snow({ color = '#ffffff', emissive = 0.14, ...rest }: { color?: string; emissive?: number } & React.ComponentProps<'meshStandardMaterial'>) {
  return <meshStandardMaterial ref={mask} color={color} roughness={0.9} emissive="#a9bdf0" emissiveIntensity={emissive} {...rest} />;
}

function Snowman() {
  const scarf = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (scarf.current) scarf.current.rotation.z = 0.25 + Math.sin(t * 1.6) * 0.12;
    if (group.current) group.current.scale.y = 0.52 * (1 + Math.sin(t * 0.9) * 0.004);
  });
  const dot = (x: number, y: number, z: number, r = 0.024) => (
    <mesh key={`${x}-${y}-${z}`} position={[x, y, z]}>
      <sphereGeometry args={[r, 8, 8]} />
      <meshStandardMaterial ref={mask} color="#14161c" roughness={0.6} />
    </mesh>
  );
  return (
    <group position={stand(1.95, 1.8)} rotation={[0, Math.PI / 4, 0]}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial ref={mask} color="#5568a8" transparent opacity={0.35} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={group} scale={0.52}>
        <mesh position={[0, 0.42, 0]}>
          <sphereGeometry args={[0.44, 28, 20]} />
          <Snow />
        </mesh>
        <mesh position={[0, 1.06, 0]}>
          <sphereGeometry args={[0.33, 28, 20]} />
          <Snow />
        </mesh>
        <mesh position={[0, 1.54, 0]}>
          <sphereGeometry args={[0.24, 28, 20]} />
          <Snow />
        </mesh>
        {/* face */}
        {dot(-0.085, 1.6, 0.21)}
        {dot(0.085, 1.6, 0.21)}
        <mesh position={[0, 1.54, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.03, 0.26, 10]} />
          <meshStandardMaterial ref={mask} color="#ff7a1a" roughness={0.6} emissive="#ff7a1a" emissiveIntensity={0.25} />
        </mesh>
        {[-2, -1, 0, 1, 2].map((i) => dot(i * 0.05, 1.45 - Math.abs(i) * 0.012, 0.225, 0.014))}
        {/* buttons */}
        {[1.18, 0.98, 0.78].map((y, i) => dot(0, y, 0.325 + i * 0.03, 0.028))}
        {/* scarf */}
        <mesh position={[0, 1.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.235, 0.06, 12, 28]} />
          <meshStandardMaterial ref={mask} color="#d8263a" roughness={0.9} />
        </mesh>
        <mesh ref={scarf} position={[0.14, 1.12, 0.2]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.1, 0.34, 0.04]} />
          <meshStandardMaterial ref={mask} color="#d8263a" roughness={0.9} />
        </mesh>
        {/* stick arms */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.3, 1.1, 0]} rotation={[0, 0, s * -0.95]}>
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.012, 0.02, 0.6, 6]} />
              <meshStandardMaterial ref={mask} color="#5a3a1c" roughness={1} />
            </mesh>
            <mesh position={[0.05, 0.45, 0]} rotation={[0, 0, -0.7]}>
              <cylinderGeometry args={[0.008, 0.012, 0.18, 5]} />
              <meshStandardMaterial ref={mask} color="#5a3a1c" roughness={1} />
            </mesh>
          </group>
        ))}
        {/* top hat */}
        <mesh position={[0, 1.76, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 20]} />
          <meshStandardMaterial ref={mask} color="#17181f" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.93, 0]}>
          <cylinderGeometry args={[0.13, 0.14, 0.3, 20]} />
          <meshStandardMaterial ref={mask} color="#17181f" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.81, 0]}>
          <cylinderGeometry args={[0.142, 0.145, 0.05, 20]} />
          <meshStandardMaterial ref={mask} color="#b3202f" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Spring + summer: flowers, sunflowers, butterflies                                    */
/* ----------------------------------------------------------------------------------- */

function Flowers({ palette, count }: { palette: string[]; count: number }) {
  const heads = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  const n = IS_LOW_PERF ? Math.round(count / 2) : count;
  useEffect(() => {
    const rng = makeRng(61);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x, , z] = stand(WINDOW.x0 - 0.3 + rng() * 4.1, 1.25 + rng() * 2.1);
      const h = 0.045 + rng() * 0.06;
      d.position.set(x, GROUND + h / 2, z);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, h / 0.2, 1);
      d.updateMatrix();
      stems.current?.setMatrixAt(i, d.matrix);
      const r = 0.016 + rng() * 0.016;
      d.position.set(x, GROUND + h, z);
      d.scale.setScalar(r / 0.06);
      d.updateMatrix();
      heads.current?.setMatrixAt(i, d.matrix);
      heads.current?.setColorAt(i, c.set(palette[Math.floor(rng() * palette.length)]));
    }
    [heads.current, stems.current].forEach((m) => {
      if (m) m.instanceMatrix.needsUpdate = true;
    });
    if (heads.current?.instanceColor) heads.current.instanceColor.needsUpdate = true;
  }, [n, palette]);
  return (
    <group>
      <instancedMesh ref={stems} args={[undefined, undefined, n]} frustumCulled={false}>
        <cylinderGeometry args={[0.006, 0.006, 0.2, 4]} />
        <meshStandardMaterial ref={mask} color="#4f9a3a" />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, n]} frustumCulled={false}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshStandardMaterial ref={mask} roughness={0.8} emissive="#ffffff" emissiveIntensity={0.12} />
      </instancedMesh>
    </group>
  );
}

function Sunflowers() {
  const map = useMemo(() => makeSunflowerTexture(), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const items = useMemo(() => {
    const rng = makeRng(23);
    return Array.from({ length: 6 }, (_, i) => ({ at: stand(-0.5 + i * 0.62 + rng() * 0.25, 1.35 + rng() * 0.6), h: 0.5 + rng() * 0.28, ph: rng() * 6 }));
  }, []);
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(clock.elapsedTime * 0.8 + items[i].ph) * 0.03;
    });
  });
  return (
    <group>
      {items.map((s, i) => (
        <group key={i} position={s.at} rotation={[0, Math.PI / 4, 0]}>
          <group ref={(g) => { refs.current[i] = g; }}>
            <mesh position={[0, s.h / 2, 0]}>
              <cylinderGeometry args={[0.011, 0.016, s.h, 6]} />
              <meshStandardMaterial ref={mask} color="#3f8f2a" roughness={0.9} />
            </mesh>
            {[0.35, 0.55].map((f, k) => (
              <mesh key={k} position={[(k ? 1 : -1) * 0.06, s.h * f, 0]} rotation={[0, 0, (k ? -1 : 1) * 0.9]} scale={[1, 0.25, 0.5]}>
                <sphereGeometry args={[0.08, 8, 6]} />
                <meshStandardMaterial ref={mask} color="#4faa30" roughness={0.9} />
              </mesh>
            ))}
            <mesh position={[0, s.h + 0.02, 0.02]} rotation={[-0.25, 0, 0]}>
              <planeGeometry args={[0.23, 0.23]} />
              <meshBasicMaterial ref={mask} map={map} transparent alphaTest={0.3} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function Butterfly({ seed, color, dz }: { seed: number; color: string; dz: number }) {
  const g = useRef<THREE.Group>(null);
  const wings = useRef<THREE.Mesh>(null);
  const map = useMemo(() => makeButterflyTexture(), []);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime + seed * 10;
    const xw = 1.1 + Math.sin(t * 0.37 + seed) * 1.6 + Math.sin(t * 0.9) * 0.25;
    const yw = 2.3 + Math.sin(t * 0.51 + seed * 2) * 0.7 + Math.sin(t * 2.2) * 0.07;
    if (g.current) {
      g.current.position.set(...place(xw, yw, dz));
      g.current.quaternion.copy(camera.quaternion);
      g.current.rotateZ(Math.cos(t * 0.37 + seed) * 0.5);
    }
    // wings open and close: squash the spread-wing sprite horizontally
    if (wings.current) wings.current.scale.set(0.05 + Math.abs(Math.sin(t * 9)) * 0.12, 0.16, 1);
  });
  return (
    <group ref={g}>
      <mesh ref={wings}>
        <planeGeometry args={[1, 0.75]} />
        <meshBasicMaterial ref={mask} map={map} color={color} transparent alphaTest={0.3} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Ground-floor garden furniture: a picket fence at the back, a low hedge by the sill   */
/* ----------------------------------------------------------------------------------- */

function Fence({ def }: { def: SeasonDef }) {
  const n = 34;
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, , z] = stand(-1.3 + (i / (n - 1)) * 4.7, 3.0);
      d.position.set(x, GROUND + 0.2, z);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  const snowy = def.id === 'winter';
  const col = snowy ? '#eef3ff' : def.id === 'rain' ? '#cfd6d8' : '#f6efe0';
  const [x0, , z0] = stand(-1.3, 3.0);
  const [x1, , z1] = stand(3.4, 3.0);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry args={[0.07, 0.4, 0.025]} />
        <meshStandardMaterial ref={mask} color={col} roughness={0.9} emissive={snowy ? '#9fb2e6' : '#000000'} emissiveIntensity={snowy ? 0.2 : 0} />
      </instancedMesh>
      {[0.12, 0.29].map((y) => (
        <mesh key={y} position={[(x0 + x1) / 2, GROUND + y, (z0 + z1) / 2 - 0.02]} scale={[Math.abs(x1 - x0), 0.04, 0.02]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial ref={mask} color={col} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const HEDGE_COLORS: Record<string, string> = { autumn: '#7d7a2c', winter: '#e8eefb', spring: '#5fae45', summer: '#3f9a35', rain: '#2f5f3a' };

function Hedge({ def }: { def: SeasonDef }) {
  const blobs = useMemo(() => {
    const rng = makeRng(33);
    return Array.from({ length: 11 }, (_, i) => ({ at: stand(-0.85 + i * 0.4 + rng() * 0.12, 1.2 + rng() * 0.12), r: 0.17 + rng() * 0.09 }));
  }, []);
  const col = HEDGE_COLORS[def.id];
  return (
    <group>
      {blobs.map((b, i) => (
        <mesh key={i} position={[b.at[0], GROUND + b.r * 0.6, b.at[2]]} scale={[1.15, 0.8, 1]}>
          <sphereGeometry args={[b.r, 12, 9]} />
          <meshStandardMaterial ref={mask} color={col} roughness={1} emissive={col} emissiveIntensity={def.id === 'winter' ? 0.25 : 0.1} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------------- */
/* Rain: puddles with ripples, and the occasional bolt of lightning                     */
/* ----------------------------------------------------------------------------------- */

function Puddles() {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const puddles = useMemo(
    () => [
      { at: stand(0.35, 1.6), s: [0.55, 0.3] },
      { at: stand(2.3, 1.9), s: [0.7, 0.38] },
      { at: stand(1.3, 2.7), s: [0.6, 0.34] },
      { at: stand(-0.3, 2.3), s: [0.5, 0.28] },
    ],
    [],
  );
  useFrame(({ clock }) => {
    rings.current.forEach((r, i) => {
      if (!r) return;
      const t = (clock.elapsedTime * 0.9 + i * 0.37) % 1;
      r.scale.setScalar(0.1 + t * 0.9);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55;
    });
  });
  return (
    <group>
      {puddles.map((p, i) => (
        <group key={i} position={[p.at[0], GROUND + 0.012, p.at[2]]} scale={[p.s[0], 1, p.s[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.5, 24]} />
            <meshBasicMaterial ref={mask} color="#4d6174" transparent opacity={0.6} depthWrite={false} toneMapped={false} />
          </mesh>
          {[0, 1].map((k) => (
            <mesh key={k} ref={(m) => { rings.current[i * 2 + k] = m; }} rotation={[-Math.PI / 2, 0, 0]} position={[(k ? 0.12 : -0.1), 0.004, (k ? -0.05 : 0.07)]}>
              <ringGeometry args={[0.45, 0.5, 24]} />
              <meshBasicMaterial ref={mask} color="#cfe0ee" transparent opacity={0.3} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Lightning() {
  const next = useRef(3.5);
  const bolt = useMemo(() => {
    const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#f4f8ff', toneMapped: false }));
    maskMaterial(l.material as THREE.Material);
    l.visible = false;
    l.frustumCulled = false;
    l.renderOrder = -3;
    return l;
  }, []);
  useFrame(({ clock }, dt) => {
    seasonLive.flash = Math.max(0, seasonLive.flash - dt * 4.5);
    const t = clock.elapsedTime;
    if (t > next.current) {
      next.current = t + 5 + Math.random() * 7;
      // build a jagged bolt somewhere in the window's sky
      const x0 = WINDOW.x0 + 0.4 + Math.random() * 3;
      const pts: number[] = [];
      let x = x0;
      for (let y = 4.3; y > 2.1; y -= 0.22) {
        x += (Math.random() - 0.5) * 0.35;
        pts.push(...place(x, y, 27));
      }
      bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      seasonLive.flash = 1;
      // double-strike flicker
      setTimeout(() => (seasonLive.flash = 0.85), 140);
    }
    bolt.visible = seasonLive.flash > 0.35 && bolt.geometry.getAttribute('position') !== undefined;
  });
  return <primitive object={bolt} />;
}

/* ----------------------------------------------------------------------------------- */

export function Outdoors() {
  const season = useSeason((s) => s.applied);
  const def = SEASONS[season];

  useEffect(() => {
    useGLTF.preload('/models/bedroom/maple_a.glb');
    useGLTF.preload('/models/bedroom/maple_b.glb');
  }, []);

  return (
    <group>
      <Sky key={`sky-${season}`} def={def} />
      <Clouds key={`cl-${season}`} def={def} />
      <Ground def={def} />
      <Hills def={def} />

      {/* far trees first, then the hero tree so its whole trunk + crown read in the window */}
      <SeasonTree def={def} file="/models/bedroom/maple_a.glb" index={0} at={stand(-0.15, 2.25)} height={2.7} rotY={2.2} swaySeed={4} />
      <SeasonTree def={def} file="/models/bedroom/maple_b.glb" index={1} at={stand(2.75, 2.5)} height={2.8} rotY={0.6} swaySeed={2} />
      <SeasonTree def={def} file="/models/bedroom/maple_a.glb" index={2} at={stand(0.95, 1.85)} height={3.1} rotY={0.3} swaySeed={0} />

      {season === 'winter' && <Snowman />}
      {season === 'spring' && <Flowers key="sp" count={130} palette={['#ffffff', '#ffe36b', '#c9a4ff', '#ffb3cf', '#ffffff', '#fff6a8']} />}
      {season === 'summer' && (
        <>
          <Flowers key="su" count={90} palette={['#ffd23f', '#ff9a2e', '#ffffff', '#ff6f91']} />
          <Sunflowers />
        </>
      )}
      {(season === 'spring' || season === 'summer') && (
        <>
          <Butterfly seed={1} color={season === 'spring' ? '#ffb347' : '#ff8a3d'} dz={5} />
          {season === 'spring' && <Butterfly seed={2} color="#8fd1ff" dz={6} />}
        </>
      )}
      <Fence def={def} />
      <Hedge def={def} />
      {season === 'rain' && (
        <>
          <Puddles />
          <Lightning />
        </>
      )}

      <Drifters key={`dr-${season}`} kind={def.weather} />
    </group>
  );
}
