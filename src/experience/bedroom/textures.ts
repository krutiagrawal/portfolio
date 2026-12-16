import * as THREE from 'three';
import { makeRng } from '@/experience/textures/textureUtils';

/** Small canvas-drawn textures for the bedroom (posters, screens, window view). */

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const CODE_COLORS = ['#7dd3fc', '#f9a8d4', '#fde68a', '#a7f3d0', '#c4b5fd', '#9ca3af', '#fca5a5'];

/** Dark IDE-looking screen with coloured "code" lines. */
export function makeCodeTexture(seed = 1, w = 512, h = 320): THREE.CanvasTexture {
  return canvasTex(w, h, (ctx) => {
    const rng = makeRng(seed);
    ctx.fillStyle = '#0f1722';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16202e';
    ctx.fillRect(0, 0, 70, h); // sidebar
    ctx.fillStyle = '#1b2738';
    ctx.fillRect(70, 0, w - 70, 22); // tab bar
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(80, 18, 60, 3);
    const lineH = 11;
    for (let y = 34, i = 0; y < h - 8; y += lineH, i++) {
      let x = 84 + Math.floor(rng() * 3) * 14;
      const segs = 2 + Math.floor(rng() * 4);
      for (let s = 0; s < segs; s++) {
        const len = 14 + rng() * 60;
        ctx.fillStyle = CODE_COLORS[Math.floor(rng() * CODE_COLORS.length)];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, len, 4);
        x += len + 8;
        if (x > w - 40) break;
      }
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#6b7a90';
      ctx.fillRect(76 - 14, y, 6, 4); // line number
    }
    ctx.globalAlpha = 1;
  });
}

/** Neutral desktop shown on the laptop while it is not zoomed in. */
export function makeProjectsThumbTexture(): THREE.CanvasTexture {
  return canvasTex(512, 320, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 512, 320);
    g.addColorStop(0, '#0c1723');
    g.addColorStop(1, '#14233a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillStyle = '#57B8FF';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('projects/', 256, 130);
    const cols = ['#57B8FF', '#FFB14A', '#9be7b0'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(60 + i * 140, 160, 120, 90);
      ctx.fillStyle = cols[i];
      ctx.fillRect(70 + i * 140, 170, 60, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(70 + i * 140, 190, 98, 4);
      ctx.fillRect(70 + i * 140, 202, 80, 4);
    }
  });
}

export type PosterKind = 'grow' | 'code';

/** Wall posters from the reference ("Build Learn Grow" and the </> print). */
export function makePosterTexture(kind: PosterKind): THREE.CanvasTexture {
  return canvasTex(384, 512, (ctx) => {
    if (kind === 'grow') {
      ctx.fillStyle = '#2d3b35';
      ctx.fillRect(0, 0, 384, 512);
      const g = ctx.createLinearGradient(0, 300, 0, 512);
      g.addColorStop(0, 'rgba(120,150,130,0)');
      g.addColorStop(1, 'rgba(18,28,24,0.95)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 300, 384, 212);
      ctx.fillStyle = '#16211c';
      for (let i = 0; i < 14; i++) {
        const x = 20 + i * 26;
        const h = 60 + ((i * 37) % 70);
        ctx.beginPath();
        ctx.moveTo(x, 512);
        ctx.lineTo(x + 14, 512 - h);
        ctx.lineTo(x + 28, 512);
        ctx.fill();
      }
      ctx.fillStyle = '#e8efe9';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'left';
      ['Build', 'Learn', 'Grow'].forEach((t, i) => ctx.fillText(t, 38, 110 + i * 70));
    } else {
      ctx.fillStyle = '#34353d';
      ctx.fillRect(0, 0, 384, 512);
      ctx.strokeStyle = '#9aa0ad';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath(); // <
      ctx.moveTo(150, 190); ctx.lineTo(95, 256); ctx.lineTo(150, 322);
      ctx.stroke();
      ctx.beginPath(); // >
      ctx.moveTo(234, 190); ctx.lineTo(289, 256); ctx.lineTo(234, 322);
      ctx.stroke();
      ctx.beginPath(); // /
      ctx.moveTo(210, 175); ctx.lineTo(174, 337);
      ctx.stroke();
    }
  });
}

/** Blurry sunlit forest seen through the window. */
export function makeWindowViewTexture(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#dfe9e6');
    g.addColorStop(1, '#b9cdb4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(7);
    for (let i = 0; i < 26; i++) {
      const x = rng() * 256;
      const h = 80 + rng() * 150;
      const w = 22 + rng() * 34;
      ctx.fillStyle = `rgba(${40 + rng() * 30},${80 + rng() * 40},${55 + rng() * 25},0.85)`;
      ctx.beginPath();
      ctx.moveTo(x, 256 - h);
      ctx.lineTo(x + w, 256);
      ctx.lineTo(x - w, 256);
      ctx.fill();
    }
  });
}
