import * as THREE from 'three';
import { blurCanvas, heightToNormalMap, makeRng, toTexture } from './textureUtils';

const PLANK_H = 64;
const ROWS = 4;
const TILE_W = 512;

/**
 * Wood-plank flooring: staggered butt joints per row (like real strip
 * flooring), grain streaks, occasional knots, plus a real normal map (seams
 * recessed) so the desk lamp catches the plank grooves as actual relief.
 */
export function createWoodFloorTexture(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const rng = makeRng(42);
  const width = TILE_W;
  const height = ROWS * PLANK_H;

  const diffuse = document.createElement('canvas');
  diffuse.width = width;
  diffuse.height = height;
  const dctx = diffuse.getContext('2d')!;

  const plankColors = ['#8a5a34', '#7c4f2c', '#96633a', '#835228', '#8f5c34'];
  const rowSeamsX: number[][] = [];

  for (let row = 0; row < ROWS; row++) {
    const y = row * PLANK_H;
    dctx.fillStyle = plankColors[Math.floor(rng() * plankColors.length)];
    dctx.fillRect(0, y, width, PLANK_H);

    // grain streaks running the length of the plank
    for (let i = 0; i < 9; i++) {
      const gy = y + rng() * PLANK_H;
      const dark = rng() < 0.6;
      dctx.strokeStyle = dark
        ? `rgba(40,24,10,${(0.05 + rng() * 0.06).toFixed(2)})`
        : `rgba(255,235,200,${(0.03 + rng() * 0.05).toFixed(2)})`;
      dctx.lineWidth = 1 + rng() * 1.5;
      dctx.beginPath();
      dctx.moveTo(0, gy);
      for (let x = 32; x <= width; x += 32) {
        dctx.lineTo(x, gy + (rng() - 0.5) * 4);
      }
      dctx.stroke();
    }

    // occasional knot
    if (rng() < 0.6) {
      const kx = rng() * width;
      const ky = y + PLANK_H * (0.3 + rng() * 0.4);
      const grad = dctx.createRadialGradient(kx, ky, 1, kx, ky, 7);
      grad.addColorStop(0, 'rgba(30,16,6,0.55)');
      grad.addColorStop(1, 'rgba(30,16,6,0)');
      dctx.fillStyle = grad;
      dctx.fillRect(kx - 10, ky - 10, 20, 20);
    }

    // staggered butt joints, offset per row
    const jitter = (row % 2 === 0 ? 0 : width / 3) + rng() * 40;
    const seams: number[] = [];
    for (let x = jitter; x < width + 200; x += 150 + rng() * 70) {
      const sx = x % width;
      seams.push(sx);
      dctx.strokeStyle = 'rgba(20,10,4,0.35)';
      dctx.lineWidth = 2;
      dctx.beginPath();
      dctx.moveTo(sx, y + 2);
      dctx.lineTo(sx, y + PLANK_H - 2);
      dctx.stroke();
    }
    rowSeamsX.push(seams);

    // seam between rows
    dctx.strokeStyle = 'rgba(15,8,3,0.5)';
    dctx.lineWidth = 2;
    dctx.beginPath();
    dctx.moveTo(0, y);
    dctx.lineTo(width, y);
    dctx.stroke();
  }

  // --- height map: flat plank faces, seams recessed, blurred for a bevel ---
  const heightC = document.createElement('canvas');
  heightC.width = width;
  heightC.height = height;
  const hctx = heightC.getContext('2d')!;
  hctx.fillStyle = '#c8c8c8';
  hctx.fillRect(0, 0, width, height);
  for (let row = 0; row < ROWS; row++) {
    const y = row * PLANK_H;
    hctx.strokeStyle = '#5a5a5a';
    hctx.lineWidth = 3;
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(width, y);
    hctx.stroke();
    rowSeamsX[row].forEach((sx) => {
      hctx.strokeStyle = '#6e6e6e';
      hctx.lineWidth = 2;
      hctx.beginPath();
      hctx.moveTo(sx, y);
      hctx.lineTo(sx, y + PLANK_H);
      hctx.stroke();
    });
  }

  return {
    map: toTexture(diffuse),
    normalMap: toTexture(heightToNormalMap(blurCanvas(heightC, 1.5)), false),
  };
}

/** One floor tile (TILE_W×ROWS×PLANK_H above) in real-world meters. */
export const WOOD_TILE_SIZE = { width: 1.2, height: 0.6 } as const;
