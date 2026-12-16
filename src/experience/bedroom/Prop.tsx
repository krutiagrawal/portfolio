'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

/** Stencil reference shared by the window "portal": outdoor things only draw inside the pane. */
export const WINDOW_STENCIL = 1;

/** Make a material draw only where the window mask wrote the stencil buffer. */
export function maskMaterial<T extends THREE.Material>(m: T): T {
  // three only runs the stencil *test* when stencilWrite is on; the ops below are all Keep, so nothing is written.
  m.stencilWrite = true;
  m.stencilRef = WINDOW_STENCIL;
  m.stencilFunc = THREE.EqualStencilFunc;
  m.stencilFail = THREE.KeepStencilOp;
  m.stencilZFail = THREE.KeepStencilOp;
  m.stencilZPass = THREE.KeepStencilOp;
  return m;
}

type Recolor = Record<string, string | { color?: string; emissive?: string; emissiveIntensity?: number; rough?: number; metal?: number }>;

interface PropProps {
  url: string;
  /** Uniform scale applied after the model is centred on its footprint and dropped to y = 0. */
  scale?: number;
  /** Or fit to a target height in scene units (wins over `scale`). */
  height?: number;
  pos?: [number, number, number];
  rot?: [number, number, number];
  /** Override materials by name (colour string or a partial material patch). */
  recolor?: Recolor;
  cast?: boolean;
  receive?: boolean;
  /** Only render inside the window pane (stencil). */
  masked?: boolean;
  /** Called for every mesh once cloned — hook for extra material tweaks. */
  onMesh?: (mesh: THREE.Mesh) => void;
}

/**
 * A cloned glTF placed with its bottom-centre at the origin. Materials are
 * cloned so recolouring one instance never leaks into another.
 */
export function Prop({ url, scale = 1, height, pos, rot, recolor, cast = true, receive = true, masked = false, onMesh }: PropProps) {
  const { scene } = useGLTF(url);
  const { object, offset, fit } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((src) => {
        const m = src.clone() as THREE.MeshStandardMaterial;
        const patch = recolor?.[src.name];
        if (patch) {
          const p = typeof patch === 'string' ? { color: patch } : patch;
          if (p.color) m.color.set(p.color);
          if (p.emissive) {
            m.emissive.set(p.emissive);
            m.emissiveIntensity = p.emissiveIntensity ?? 1;
            m.toneMapped = false;
          }
          if (p.rough !== undefined) m.roughness = p.rough;
          if (p.metal !== undefined) m.metalness = p.metal;
        }
        if (masked) maskMaterial(m);
        return m;
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
      onMesh?.(mesh);
    });
    clone.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const offset = new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    return { object: clone, offset, fit: height ? height / size.y : scale };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  return (
    <group position={pos} rotation={rot} scale={fit}>
      <primitive object={object} position={offset} />
    </group>
  );
}
