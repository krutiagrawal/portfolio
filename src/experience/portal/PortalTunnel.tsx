'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneAnim } from '@/state/sceneAnim';
import { TUNNEL_AXIS_Y as AXIS_Y, TUNNEL_NEAR as NEAR, TUNNEL_DEPTH as DEPTH } from '@/config/scene.config';
import { buildGlyphAtlas, createGlyphMaterial, GLYPH_TOKEN_COUNT } from './portalMaterial';
import { IS_LOW_PERF } from '@/lib/perfTier';

// Halved on low-spec hardware — this loop (per-instance trig + matrix
// updates) runs entirely on the CPU every frame for as long as the portal is
// visible, stacking on top of the GPU cost of the S8 zoom/dive itself.
const GLYPHS = IS_LOW_PERF ? 75 : 150;
const SPARKS = IS_LOW_PERF ? 310 : 620;

// Ring extents shared between each field's initial seed AND its recycle
// reseed (when a particle passes the camera and wraps to the far end) — they
// used to differ (recycle reseeding into a different-shaped, center-filling
// square area for glyphs instead of the same ring), so every glyph's spatial
// pattern visibly changed the first time it looped, partway into the flight
// — reading as two different tunnels stitched together at the seam. Reusing
// the same constants for both keeps the field's shape identical for the
// whole flight, not just the first lap.
const GLYPH_R: [number, number] = [0.25, 1.5];
const SPARK_R: [number, number] = [0.1, 1.9];

// While `sceneAnim.screenConfine` is high (see useSceneTimeline.ts — set to 1
// at the start of the zoom-in, eased down to 0 by the time it lands), each
// particle's lateral (x, y-from-axis) offset is scaled down by this factor,
// shrinking the whole field toward a single point at the screen's center
// instead of the full tunnel radius. This needs to be small enough that even
// glyphs at shallow depth (close to the still-distant early-zoom camera,
// where the same lateral offset subtends a much LARGER angle than it would
// at the screen's own depth) stay inside the screen's silhouette — 0.1
// (max radius ~0.15-0.19) was still bigger than the screen's own half-height
// (0.095) and, worse, the room itself is still fully visible/un-occluded
// this early, so anything not tightly clustered reads as floating loose in
// the room rather than confined to the screen. 0.02 (max radius ~0.03-0.04)
// keeps every particle, at any depth, comfortably inside the screen's real
// footprint — reading as a single small point (a "distant abyss") rather
// than a spread.
const CONFINE_SHRINK = 0.02;

type Field = { z: Float32Array; x: Float32Array; y: Float32Array; spd: Float32Array };

/** A point on the polar ring used for glyphs/sparks — hollow center, r in [rMin, rMax]. */
function polarPoint(rMin: number, rMax: number): { x: number; y: number } {
  const a = Math.random() * Math.PI * 2;
  const r = rMin + Math.random() * (rMax - rMin);
  return { x: Math.cos(a) * r, y: AXIS_Y + Math.sin(a) * r };
}

function seedField(n: number, rMin: number, rMax: number): Field {
  const z = new Float32Array(n);
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const spd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = polarPoint(rMin, rMax);
    x[i] = p.x;
    y[i] = p.y;
    z[i] = -Math.random() * DEPTH;
    spd[i] = 0.6 + Math.random() * 0.9;
  }
  return { z, x, y, spd };
}

/**
 * The abstract flight: streaming code glyphs and spark/light-trails rushing
 * past the camera. Clean and minimal — no planets, no galaxies. Opacity
 * ramps with `objectsReveal`/`tunnel` (see `useSceneTimeline.ts` — objects
 * start flying during the zoom-in itself, not gated behind the screen going
 * black); speed is constant (see `FLIGHT_SPEED` below).
 */
export function PortalTunnel() {
  const glyphMesh = useRef<THREE.InstancedMesh>(null);
  const sparkGeo = useRef<THREE.BufferGeometry>(null);
  const sparkMat = useRef<THREE.PointsMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const glyphField = useMemo(() => seedField(GLYPHS, ...GLYPH_R), []);
  const sparkField = useMemo(() => seedField(SPARKS, ...SPARK_R), []);

  const { material, sparkPositions } = useMemo(() => {
    const { texture, cols } = buildGlyphAtlas();
    const material = createGlyphMaterial(texture, cols);
    const sparkPositions = new Float32Array(SPARKS * 3);
    return { material, sparkPositions };
  }, []);

  // Per-instance atlas cell + brightness.
  const instanceAttribs = useMemo(() => {
    const cell = new Float32Array(GLYPHS);
    const fade = new Float32Array(GLYPHS);
    for (let i = 0; i < GLYPHS; i++) {
      cell[i] = Math.floor(Math.random() * GLYPH_TOKEN_COUNT);
      fade[i] = 0.4 + Math.random() * 0.6;
    }
    return { cell, fade };
  }, []);

  useFrame((_, delta) => {
    const active = Math.max(sceneAnim.objectsReveal, sceneAnim.tunnel);
    const opacity = THREE.MathUtils.clamp(active * 1.1, 0, 1);
    material.uniforms.uOpacity.value = opacity;
    if (sparkMat.current) sparkMat.current.opacity = opacity * 0.9;

    if (opacity < 0.001) return; // nothing to draw yet

    // A single constant speed for as long as anything is visible — no ramp
    // tied to `portalForm`/`tunnel`'s own magnitudes. That older formula
    // blended both, so objects revealed late in S8 (while `portalForm` was
    // still climbing but `tunnel` was still 0) drifted slowly, then jumped
    // to a much faster speed the instant S9 added `tunnel`'s contribution —
    // read as "slow for ~2s, then suddenly too fast" instead of one
    // consistent flight speed from the moment objects appear. While objects
    // are still confined to the screen's tiny footprint (`screenConfine`
    // high), the same depth-speed subtends a much larger visual angle in
    // that small cluster and reads as frantic — so speed itself eases down
    // during confinement, then back up to the full tunnel speed as
    // `screenConfine` releases (already synced with `camDive`).
    const FLIGHT_SPEED = THREE.MathUtils.lerp(20, 8, sceneAnim.screenConfine);
    const dz = FLIGHT_SPEED * delta;

    // Lateral shrink toward the screen's own footprint during the zoom-in
    // (see CONFINE_SHRINK above) — only x/y are affected, so depth motion
    // (and therefore flight speed/feel) never changes; the field just
    // visually widens from screen-sized to full-tunnel-sized as the zoom
    // completes, instead of the two states cutting between each other.
    const lateralScale = THREE.MathUtils.lerp(1, CONFINE_SHRINK, sceneAnim.screenConfine);

    // Glyphs
    const gm = glyphMesh.current;
    if (gm) {
      for (let i = 0; i < GLYPHS; i++) {
        let z = glyphField.z[i] + dz * glyphField.spd[i];
        if (z > NEAR) {
          z -= DEPTH;
          const p = polarPoint(...GLYPH_R);
          glyphField.x[i] = p.x;
          glyphField.y[i] = p.y;
        }
        glyphField.z[i] = z;
        const gx = glyphField.x[i] * lateralScale;
        const gy = AXIS_Y + (glyphField.y[i] - AXIS_Y) * lateralScale;
        dummy.position.set(gx, gy, z);
        dummy.lookAt(gx, gy, z + 1);
        const s = 0.09 + (1 - Math.min(1, -z / DEPTH)) * 0.05;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        gm.setMatrixAt(i, dummy.matrix);
      }
      gm.instanceMatrix.needsUpdate = true;
    }

    // Sparks / light trails
    const geo = sparkGeo.current;
    if (geo) {
      for (let i = 0; i < SPARKS; i++) {
        let z = sparkField.z[i] + dz * sparkField.spd[i] * 1.15;
        if (z > NEAR) {
          z -= DEPTH;
          const p = polarPoint(...SPARK_R);
          sparkField.x[i] = p.x;
          sparkField.y[i] = p.y;
        }
        sparkField.z[i] = z;
        sparkPositions[i * 3] = sparkField.x[i] * lateralScale;
        sparkPositions[i * 3 + 1] = AXIS_Y + (sparkField.y[i] - AXIS_Y) * lateralScale;
        sparkPositions[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={glyphMesh} args={[undefined, undefined, GLYPHS]} material={material} frustumCulled={false}>
        <planeGeometry args={[1, 1]}>
          <instancedBufferAttribute attach="attributes-aCell" args={[instanceAttribs.cell, 1]} />
          <instancedBufferAttribute attach="attributes-aFade" args={[instanceAttribs.fade, 1]} />
        </planeGeometry>
      </instancedMesh>

      {/* Sparks use a built-in material, which respects the scene's `fog`
          (Stage.tsx: near=9/far=22, sized for the room, not this 34-unit-deep
          tunnel) unless told not to — past 22 units they'd fog out to the
          room's fog color entirely while glyphs (a custom shader, never
          fog-aware) stayed perfectly sharp all the way to DEPTH. That split
          the tunnel into a dense near zone and a glyphs-only far zone,
          reading as two different tunnels stitched together. */}
      <points frustumCulled={false}>
        <bufferGeometry ref={sparkGeo}>
          <bufferAttribute attach="attributes-position" args={[sparkPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={sparkMat}
          size={0.02}
          sizeAttenuation
          color="#cfe2ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </points>
    </group>
  );
}
