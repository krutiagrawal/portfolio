'use client';

import * as THREE from 'three';
import { CORKBOARD } from '@/config/scene.config';
import {
  drawDebugCanvas,
  drawStickyNoteCanvas,
  useHandwritingTexture,
  type StickyNoteSpec,
} from '../textures/handwritingTexture';

/**
 * TEMPORARY debug switch (see NotebookPages.tsx for the matching one). While
 * true, every sticky note renders a red-border/blue-cross/green-corner UV
 * test pattern instead of the handwriting, so each plane's real position/
 * size/rotation can be checked against the baked note underneath with
 * nothing else in the way. Flip back to false only once every debug border
 * has been confirmed to land exactly on its own note, edge to edge.
 */
const DEBUG_MAPPING = false;

/**
 * `Wall Corkboard.glb` is a single fused mesh whose "post-it notes" are baked
 * into one shared 128x128 atlas (generic asset-pack swatches, no text, no
 * per-note UVs recoverable from code) — so instead of editing the GLB, this
 * overlays thin ink-only planes (fully transparent canvas texture, see
 * handwritingTexture.ts) just in front of the board. No background fill on
 * these planes — only the handwritten strokes are opaque — so the board's
 * own baked note color/shape still does all the visual work underneath;
 * this only adds the ink. Positions are derived from the corkboard GLB's own
 * measured local bounding box (width ~0.95m, height ~0.66m, depth ~0.0375m).
 *
 * IMPORTANT: `CORKBOARD` sets `ground: false`, so `normalizeObject` CENTERS
 * the Y axis instead of grounding it at 0 (see src/lib/gltf.ts) — local y=0
 * is the board's vertical MIDPOINT, range ~[-0.33, +0.33], not [0, 0.66].
 * A first pass wrongly assumed grounded coordinates (fixed), and a second
 * pass still used guessed sizes/positions that didn't match the real baked
 * notes underneath.
 *
 * These positions/sizes were re-measured against a debug UV-test-pattern pass
 * (drawDebugCanvas in handwritingTexture.ts, red border/corners rendered in
 * place of the handwriting) cropped per-note from a live screenshot
 * (references/Screenshot 2026-07-24 002518.png): each note's baked swatch
 * was slightly smaller than, and offset/rotated from, the rectangle, so
 * size/position/rotationZ were tightened per note. z is nudged past the
 * board's measured front face (~0.019) to avoid z-fighting.
 */
interface NoteConfig {
  spec: StickyNoteSpec;
  position: [number, number, number];
  size: [number, number];
  rotationZ: number;
}

const NOTES: NoteConfig[] = [
  {
    spec: {
      seed: 101,
      lines: ['How does attention', 'actually work?'],
      doodle: 'flow',
      aspect: 1.05,
    },
    position: [-0.33, 0.158, 0.024],
    size: [0.088, 0.093],
    rotationZ: -0.08,
  },
  {
    spec: {
      seed: 202,
      lines: ['Dataset ideas:', '- financial reports', '- customer feedback', '- supply chain'],
      aspect: 1.0,
    },
    position: [-0.104, 0.083, 0.024],
    size: [0.097, 0.084],
    rotationZ: 0.05,
  },
  {
    spec: {
      seed: 303,
      lines: ['Paper to read:', '- Attention is All', 'You Need'],
      aspect: 1.1,
    },
    position: [0.281, -0.036, 0.024],
    size: [0.1, 0.102],
    rotationZ: 0.07,
  },
  {
    spec: {
      seed: 404,
      lines: ['Project', 'Dashboard v1'],
      doodle: 'chart',
      aspect: 1.0,
    },
    position: [-0.248, -0.098, 0.024],
    size: [0.089, 0.091],
    rotationZ: 0.07,
  },
  {
    spec: {
      seed: 505,
      lines: ["Try this", ".groupby(['region'])", ".agg({'sales':'sum'})", '.sort_values()', 'visualize'],
      aspect: 1.05,
    },
    position: [0.072, -0.147, 0.024],
    size: [0.095, 0.098],
    rotationZ: -0.07,
  },
];

function StickyNotePlane({ spec, position, size, rotationZ }: NoteConfig) {
  const contentTexture = useHandwritingTexture(drawStickyNoteCanvas, spec);
  const debugTexture = useHandwritingTexture(drawDebugCanvas, {
    width: 512,
    height: Math.round(512 * (spec.aspect ?? 0.95)),
  });
  const texture = DEBUG_MAPPING ? debugTexture : contentTexture;
  if (!texture) return null;
  return (
    <mesh position={position} rotation={[0, 0, rotationZ]}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        map={texture}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        roughness={0.92}
        metalness={0}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}

export function CorkboardNotes() {
  return (
    <group position={CORKBOARD.position}>
      {NOTES.map((note, i) => (
        <StickyNotePlane key={i} {...note} />
      ))}
    </group>
  );
}
