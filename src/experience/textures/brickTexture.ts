import * as THREE from 'three';
import { blurCanvas, heightToNormalMap, makeRng, toTexture } from './textureUtils';

const BRICK_W = 96;
const BRICK_H = 48;
const MORTAR = 7;
const COLS = 6;
const ROWS = 4;

function forEachBrick(
  fn: (x: number, y: number, w: number, h: number) => void,
) {
  for (let row = 0; row < ROWS; row++) {
    const offset = row % 2 === 0 ? 0 : -BRICK_W / 2;
    for (let col = -1; col <= COLS; col++) {
      const x = col * BRICK_W + offset + MORTAR / 2;
      const y = row * BRICK_H + MORTAR / 2;
      fn(x, y, BRICK_W - MORTAR, BRICK_H - MORTAR);
    }
  }
}

/**
 * Reddish-brown running-bond brick wall: a diffuse map plus a real normal
 * map (mortar recessed, bricks raised, edges beveled) so the desk lamp's
 * raking light actually shades the grooves instead of the wall reading as a
 * flat printed pattern. Same canvas-texture approach as the portal's glyph
 * atlas — no external image asset.
 */
export function createBrickTexture(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const rng = makeRng(1337);
  const width = COLS * BRICK_W;
  const height = ROWS * BRICK_H;

  // --- diffuse ---
  const diffuse = document.createElement('canvas');
  diffuse.width = width;
  diffuse.height = height;
  const dctx = diffuse.getContext('2d')!;
  dctx.fillStyle = '#93866f'; // mortar
  dctx.fillRect(0, 0, width, height);

  const brickColors = ['#8a4632', '#7c3e2c', '#96513a', '#823f2a', '#8f4a34', '#743a29'];
  forEachBrick((x, y, w, h) => {
    dctx.fillStyle = brickColors[Math.floor(rng() * brickColors.length)];
    dctx.fillRect(x, y, w, h);
    // soft top-to-bottom shade so each brick reads as fired clay, not a flat swatch
    const grad = dctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    dctx.fillStyle = grad;
    dctx.fillRect(x, y, w, h);
    for (let i = 0; i < 3; i++) {
      dctx.fillStyle = `rgba(0,0,0,${(0.05 + rng() * 0.06).toFixed(2)})`;
      dctx.fillRect(x + rng() * w, y + rng() * h, 2 + rng() * 4, 1 + rng() * 2);
    }
  });

  // --- height map: bricks raised, mortar recessed, blurred for a real bevel ---
  const heightC = document.createElement('canvas');
  heightC.width = width;
  heightC.height = height;
  const hctx = heightC.getContext('2d')!;
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, width, height);
  forEachBrick((x, y, w, h) => {
    const v = 195 + Math.floor(rng() * 20);
    hctx.fillStyle = `rgb(${v},${v},${v})`;
    hctx.fillRect(x, y, w, h);
  });

  return {
    map: toTexture(diffuse),
    normalMap: toTexture(heightToNormalMap(blurCanvas(heightC, 2.5)), false),
  };
}

/** One brick "tile" (COLS×ROWS above) in real-world meters. */
export const BRICK_TILE_SIZE = { width: 1.5, height: 0.32 } as const;
