'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { OPENBOOK } from '@/config/scene.config';
import { cloneScene, extractTopFacingPatches, normalizeObject, prepareMaterials } from '@/lib/gltf';
import {
  drawDebugCanvas,
  drawNotebookPageCanvas,
  useHandwritingTexture,
  type NotebookPageSpec,
} from '../textures/handwritingTexture';

/**
 * TEMPORARY debug switch (see CorkboardNotes.tsx for the matching one). While
 * true, every page renders a red-border/blue-cross/green-corner UV test
 * pattern instead of the handwriting, so the geometry itself can be checked
 * against the physical page with nothing else (font, clipping, content) in
 * the way. Flip back to false only once the debug border has been confirmed
 * to line up exactly with the visible page.
 */
const DEBUG_MAPPING = false;

/**
 * Every constant-tuning pass this session (`PAGE_Y`, `PAGE_WIDTH`, `PAGE_DEPTH`,
 * `PAGE_TILT_Z`, all hand-derived by reimplementing `normalizeObject`'s math in
 * a standalone script) kept missing: any hand-placed `PlaneGeometry` is only
 * ever an approximation, and this book's page isn't even perfectly flat (a
 * face-normal slope fit at different strictness thresholds gave different
 * answers per page — the signature of real curvature, not noise). So instead
 * of inventing a plane, this pulls the REAL top-facing triangles straight out
 * of the normalized GLB via `extractTopFacingPatches` (src/lib/gltf.ts):
 * every triangle whose face normal is close to world +Y (i.e. actually flat/
 * top-facing, not the fanned page-stack edges or the raised spine hump fused
 * into the same primitives), split left/right by which side of the spine
 * (local x=0) it falls on.
 *
 * Critically this reuses the *actual* `normalizeObject`/`cloneScene`/
 * `prepareMaterials` functions `Prop.tsx` calls for the real rendered book —
 * not a reimplementation — so there is no way for this geometry to end up in
 * a different frame than the book it's meant to sit on. The extracted patches
 * are rendered directly (no extra position offset needed) inside the same
 * `<group position={OPENBOOK.position} rotation={OPENBOOK.rotationY}>`
 * wrapper `Prop.tsx` uses for OPENBOOK itself.
 */
const PAGE_SPECS: NotebookPageSpec[] = [
  {
    seed: 11,
    sections: [
      {
        lines: ['Data -> Insight -> Action', '- learn', '- explore', '- visualize', '- decide'],
      },
      {
        lines: ['Things to try:', '- anomaly detection', '- clustering', '- forecasting'],
      },
    ],
  },
  {
    seed: 12,
    sections: [
      {
        lines: ['Model idea:', '- input -> A1 -> output', '- features', '- loss', '- evaluate'],
        doodle: 'chart',
      },
    ],
  },
];

function NotebookPageMesh({ geometry, spec }: { geometry: THREE.BufferGeometry; spec: NotebookPageSpec }) {
  const contentTexture = useHandwritingTexture(drawNotebookPageCanvas, spec);
  const debugTexture = useHandwritingTexture(drawDebugCanvas, {
    width: spec.width ?? 460,
    height: spec.height ?? 620,
  });
  const texture = DEBUG_MAPPING ? debugTexture : contentTexture;
  if (!texture) return null;
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        map={texture}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        roughness={0.95}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function NotebookPages() {
  const { scene } = useGLTF(OPENBOOK.url);

  const { left, right } = useMemo(() => {
    const clone = cloneScene(scene);
    prepareMaterials(clone);
    const normalized = normalizeObject(clone, OPENBOOK.targetSize, OPENBOOK.ground ?? true);
    return extractTopFacingPatches(normalized);
  }, [scene]);

  return (
    <group position={OPENBOOK.position} rotation={[0, OPENBOOK.rotationY ?? 0, 0]}>
      {left && <NotebookPageMesh geometry={left} spec={PAGE_SPECS[0]} />}
      {right && <NotebookPageMesh geometry={right} spec={PAGE_SPECS[1]} />}
    </group>
  );
}
