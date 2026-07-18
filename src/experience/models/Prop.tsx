'use client';

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { cloneScene, normalizeObject, prepareMaterials } from '@/lib/gltf';
import type { PropDef } from '@/config/scene.config';

/**
 * Loads a GLB, normalizes it to a real-world size (robust to the assets' mixed
 * unit scales), grounds + centers it, then places it. Memoized so re-renders
 * never rebuild the object graph.
 */
export function Prop({ def }: { def: PropDef }) {
  const { scene } = useGLTF(def.url);

  const object = useMemo(() => {
    const clone = cloneScene(scene);
    prepareMaterials(clone);
    return normalizeObject(clone, def.targetSize, def.ground ?? true);
  }, [scene, def.targetSize, def.ground]);

  return (
    <group position={def.position} rotation={[0, def.rotationY ?? 0, 0]}>
      <primitive object={object} />
    </group>
  );
}
