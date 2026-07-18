'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { createBrickTexture, BRICK_TILE_SIZE } from '../textures/brickTexture';
import { createWoodFloorTexture, WOOD_TILE_SIZE } from '../textures/woodFloorTexture';

/** Clones a diffuse+normal texture pair with repeat matched to a plane's real size. */
function useTiledMaps(
  base: { map: THREE.Texture; normalMap: THREE.Texture },
  tileSize: { width: number; height: number },
  planeWidth: number,
  planeHeight: number,
) {
  return useMemo(() => {
    const repeatX = planeWidth / tileSize.width;
    const repeatY = planeHeight / tileSize.height;
    const map = base.map.clone();
    const normalMap = base.normalMap.clone();
    [map, normalMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
      t.needsUpdate = true;
    });
    return { map, normalMap };
  }, [base, tileSize, planeWidth, planeHeight]);
}

/**
 * There is no room GLB, so the enclosure is a few large planes: a wood-plank
 * floor, a brick back wall (that the corkboard + sticky notes hang on) and
 * two brick side walls pushed out. Both materials are procedural canvas
 * textures — a diffuse map plus a real normal map baked from a height pass
 * (mortar/plank seams recessed, bevelled edges) — so the desk lamp's raking
 * light actually shades the grooves as relief instead of the surfaces
 * reading as flat printed decals. Same canvas-texture approach as the
 * portal's glyph atlas; no external image assets.
 */
export function Room() {
  const brick = useMemo(() => createBrickTexture(), []);
  const wood = useMemo(() => createWoodFloorTexture(), []);

  const floorTex = useTiledMaps(wood, WOOD_TILE_SIZE, 16, 16);
  const backWallTex = useTiledMaps(brick, BRICK_TILE_SIZE, 16, 6);
  const sideWallTex = useTiledMaps(brick, BRICK_TILE_SIZE, 10, 6);

  return (
    <group>
      {/* floor (wood plank) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial
          map={floorTex.map}
          normalMap={floorTex.normalMap}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          roughness={0.75}
          metalness={0}
        />
      </mesh>

      {/* back wall (brick) */}
      <mesh position={[0, 2.2, -1.1]} receiveShadow>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial
          map={backWallTex.map}
          normalMap={backWallTex.normalMap}
          normalScale={new THREE.Vector2(1, 1)}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* left wall (brick) */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-2.9, 2.2, 0]} receiveShadow>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial
          map={sideWallTex.map}
          normalMap={sideWallTex.normalMap}
          normalScale={new THREE.Vector2(1, 1)}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* right wall (brick) */}
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[2.9, 2.2, 0]} receiveShadow>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial
          map={sideWallTex.map}
          normalMap={sideWallTex.normalMap}
          normalScale={new THREE.Vector2(1, 1)}
          roughness={0.95}
          metalness={0}
        />
      </mesh>
    </group>
  );
}
