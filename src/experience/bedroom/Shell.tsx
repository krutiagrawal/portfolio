'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { createWoodFloorTexture } from '@/experience/textures/woodFloorTexture';
import { Box, Cyl, C } from './parts';
import { WINDOW_STENCIL } from './Prop';
import { SEASONS } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { WindowGlassFX } from './WindowFX';

export const ROOM = { half: 3.2, height: 4.2 } as const;
/** The big back-wall window (world coordinates; the pane lies in the z = -half plane). */
export const WINDOW = { x0: -0.8, x1: 2.95, y0: 1.15, y1: 3.8 } as const;
const H = ROOM.half;
const WIN_W = WINDOW.x1 - WINDOW.x0;
const WIN_H = WINDOW.y1 - WINDOW.y0;
const WIN_CX = (WINDOW.x0 + WINDOW.x1) / 2;
const WIN_CY = (WINDOW.y0 + WINDOW.y1) / 2;

const FRAME = '#fff4de';
const FLOOR_TINT = new THREE.Color(1.6, 1.38, 1.1); // lifts the dark oak map to honey

/** A wall layer on the back wall with the window opening cut out of it. */
function BackWallLayer({ z, depth, height, y0 = 0, color, rough, cast = true }: { z: number; depth: number; height: number; y0?: number; color: string; rough: number; cast?: boolean }) {
  const top = y0 + height;
  const left = WINDOW.x0 - (-H - 0.15);
  const right = H - WINDOW.x1 + 0.15;
  const pieces: { size: [number, number, number]; pos: [number, number, number] }[] = [
    { size: [left, height, depth], pos: [-H - 0.15 + left / 2, y0 + height / 2, z] },
    { size: [right, height, depth], pos: [WINDOW.x1 + right / 2, y0 + height / 2, z] },
    { size: [WIN_W, WINDOW.y0 - y0, depth], pos: [WIN_CX, y0 + (WINDOW.y0 - y0) / 2, z] },
    { size: [WIN_W, top - WINDOW.y1, depth], pos: [WIN_CX, WINDOW.y1 + (top - WINDOW.y1) / 2, z] },
  ];
  return (
    <>
      {pieces.map((p, i) => (
        <Box key={i} size={p.size} pos={p.pos} color={color} rough={rough} cast={cast} />
      ))}
    </>
  );
}

/** Folded curtain panel: alternating strips give believable pleats. */
function Curtain({ x, w, y0, y1, z, color }: { x: number; w: number; y0: number; y1: number; z: number; color: string }) {
  const n = Math.max(4, Math.round(w / 0.07));
  const sw = w / n;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <Box
          key={i}
          size={[sw * 1.05, y1 - y0, 0.05]}
          pos={[x - w / 2 + sw * (i + 0.5), (y0 + y1) / 2, z + (i % 2 ? 0.035 : -0.01)]}
          color={color}
          rough={0.95}
          radius={0.02}
        />
      ))}
    </group>
  );
}

/**
 * The cutaway diorama shell: a honey slab, wood floor, and two walls (left =
 * x = -H, back/right = z = -H) with a big window cut into the back wall.
 * Everything inside is authored against these two inner faces.
 */
export function Shell() {
  const season = useSeason((st) => st.applied);
  const WALL = SEASONS[season].interior.wall;
  const CURTAIN = SEASONS[season].interior.curtain;
  const floor = useMemo(() => {
    const { map, normalMap } = createWoodFloorTexture();
    for (const t of [map, normalMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2.4, 7);
    }
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { map, normalMap };
  }, []);

  const len = H * 2 + 0.15;
  const hz = -H + 0.04; // window plane (inner face of the back wall)
  return (
    <group>
      {/* slab */}
      <Box size={[H * 2 + 0.3, 0.4, H * 2 + 0.3]} pos={[-0.075, -0.2, -0.075]} color={C.slate} rough={0.8} radius={0.05} />
      {/* wood floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[H * 2, H * 2]} />
        <meshStandardMaterial
          map={floor.map}
          normalMap={floor.normalMap}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          color={FLOOR_TINT}
          roughness={0.5}
        />
      </mesh>

      {/* left wall (x = -H) */}
      <Box size={[0.15, ROOM.height, len]} pos={[-H - 0.075, ROOM.height / 2, -0.075]} color={C.slate} rough={0.8} />
      <Box
        size={[0.04, ROOM.height - 0.12, H * 2]}
        pos={[-H + 0.02, (ROOM.height - 0.12) / 2, 0]}
        color={WALL}
        rough={0.95}
        cast={false}
      />
      <Box size={[0.05, 0.13, H * 2]} pos={[-H + 0.045, 0.065, 0]} color={C.trim} cast={false} />
      <Box size={[0.04, 0.05, H * 2]} pos={[-H + 0.04, ROOM.height - 0.15, 0]} color={C.trim} cast={false} />

      {/* back/right wall (z = -H), with the window opening */}
      <BackWallLayer z={-H - 0.075} depth={0.15} height={ROOM.height} color={C.slate} rough={0.8} />
      <BackWallLayer z={-H + 0.02} depth={0.04} y0={0} height={ROOM.height - 0.12} color={WALL} rough={0.95} cast={false} />
      <Box size={[H * 2, 0.13, 0.05]} pos={[0, 0.065, -H + 0.045]} color={C.trim} cast={false} />
      <Box size={[H * 2, 0.05, 0.04]} pos={[0, ROOM.height - 0.15, -H + 0.04]} color={C.trim} cast={false} />

      {/* ---- the big window ---- */}
      <group>
        {/* stencil mask: the outdoor scene only renders inside this pane */}
        <mesh position={[WIN_CX, WIN_CY, -H - 0.03]} renderOrder={-10}>
          <planeGeometry args={[WIN_W, WIN_H]} />
          <meshBasicMaterial
            colorWrite={false}
            depthWrite={false}
            stencilWrite
            stencilRef={WINDOW_STENCIL}
            stencilFunc={THREE.AlwaysStencilFunc}
            stencilZPass={THREE.ReplaceStencilOp}
          />
        </mesh>
        {/* faint glass + a diagonal glare streak */}
        <mesh position={[WIN_CX, WIN_CY, hz - 0.02]} renderOrder={5}>
          <planeGeometry args={[WIN_W, WIN_H]} />
          <meshBasicMaterial color="#fff6dc" transparent opacity={0.07} depthWrite={false} />
        </mesh>
        {SEASONS[season].light.shafts > 0 && [0.35, 0.8].map((o, i) => (
          <mesh key={i} position={[WINDOW.x0 + 0.55 + o * 0.9, WIN_CY + 0.1, hz - 0.015]} rotation={[0, 0, -0.55]} renderOrder={6}>
            <planeGeometry args={[i ? 0.05 : 0.14, WIN_H * 1.2]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={i ? 0.09 : 0.06} depthWrite={false} />
          </mesh>
        ))}

        <WindowGlassFX position={[WIN_CX, WIN_CY, hz - 0.03]} size={[WIN_W, WIN_H]} />

        {/* frame: outer, mullions, reveals */}
        <Box size={[WIN_W + 0.16, 0.09, 0.2]} pos={[WIN_CX, WINDOW.y1 + 0.02, hz]} color={FRAME} cast={false} radius={0.02} />
        <Box size={[WIN_W + 0.16, 0.09, 0.2]} pos={[WIN_CX, WINDOW.y0 - 0.0, hz]} color={FRAME} cast={false} radius={0.02} />
        <Box size={[0.09, WIN_H + 0.1, 0.2]} pos={[WINDOW.x0 - 0.02, WIN_CY, hz]} color={FRAME} cast={false} radius={0.02} />
        <Box size={[0.09, WIN_H + 0.1, 0.2]} pos={[WINDOW.x1 + 0.02, WIN_CY, hz]} color={FRAME} cast={false} radius={0.02} />
        {[1 / 3, 2 / 3].map((f) => (
          <Box key={f} size={[0.06, WIN_H, 0.12]} pos={[WINDOW.x0 + WIN_W * f, WIN_CY, hz - 0.02]} color={FRAME} cast={false} radius={0.015} />
        ))}
        <Box size={[WIN_W, 0.06, 0.12]} pos={[WIN_CX, WINDOW.y0 + WIN_H * 0.7, hz - 0.02]} color={FRAME} cast={false} radius={0.015} />
        {/* sill */}
        <Box size={[WIN_W + 0.4, 0.06, 0.32]} pos={[WIN_CX, WINDOW.y0 - 0.06, hz + 0.1]} color={C.woodLight} rough={0.5} radius={0.02} />

        {/* curtain rod + curtains tied back */}
        <Cyl r={0.018} h={4.5} pos={[1.0, 4.0, hz + 0.16]} rot={[0, 0, Math.PI / 2]} color="#b8863a" />
        {[-1.25, 3.25].map((x) => (
          <mesh key={x} position={[x, 4.0, hz + 0.16]} castShadow>
            <sphereGeometry args={[0.04, 12, 10]} />
            <meshStandardMaterial color="#b8863a" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <Curtain x={WINDOW.x0 - 0.2} w={0.34} y0={0.55} y1={3.96} z={hz + 0.16} color={CURTAIN} />
        <Curtain x={WINDOW.x1 + 0.16} w={0.3} y0={0.55} y1={3.96} z={hz + 0.16} color={CURTAIN} />
        <Box size={[0.4, 0.04, 0.09]} pos={[WINDOW.x0 - 0.2, 1.9, hz + 0.22]} color="#c98a2c" radius={0.015} />
        <Box size={[0.36, 0.04, 0.09]} pos={[WINDOW.x1 + 0.16, 1.9, hz + 0.22]} color="#c98a2c" radius={0.015} />
      </group>
    </group>
  );
}
