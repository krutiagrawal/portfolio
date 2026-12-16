import * as THREE from 'three';
import { makeRng } from '@/experience/textures/textureUtils';
import type { SeasonDef } from '@/config/seasons';

function tex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, opts: { repeat?: boolean } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Page backdrop behind the diorama. */
export function makeSeasonBackdrop(s: SeasonDef) {
  return tex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 230, 20, 256, 256, 400);
    g.addColorStop(0, s.backdrop[0]);
    g.addColorStop(0.55, s.backdrop[1]);
    g.addColorStop(1, s.backdrop[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });
}

/** Window sky gradient. */
export function makeSkyTexture(s: SeasonDef) {
  return tex(4, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, s.sky[0]);
    g.addColorStop(0.4, s.sky[1]);
    g.addColorStop(0.7, s.sky[2]);
    g.addColorStop(1, s.sky[3]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  });
}

/** The lawn: speckled with fallen leaves, flowers, snow glitter... whatever the season scatters. */
export function makeGroundTexture(s: SeasonDef, rx = 4, ry = 0.5) {
  const t = tex(256, 256, (ctx) => {
    ctx.fillStyle = s.ground.base;
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(9);
    for (let i = 0; i < s.ground.density; i++) {
      ctx.fillStyle = s.ground.specks[Math.floor(rng() * s.ground.specks.length)];
      ctx.globalAlpha = 0.5 + rng() * 0.5;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 1.5 + rng() * 3, 1 + rng() * 2, rng() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: true });
  t.repeat.set(rx, ry);
  return t;
}

/** Soft round snowflake with a faint cool rim so it reads against pale sky too. */
export function makeSnowTexture() {
  return tex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.7, 'rgba(235,244,255,0.5)');
    g.addColorStop(1, 'rgba(220,235,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

export function makePetalTexture() {
  return tex(64, 64, (ctx) => {
    ctx.translate(32, 32);
    ctx.rotate(-0.5);
    const g = ctx.createLinearGradient(-20, 0, 20, 0);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#ffd3e4');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.bezierCurveTo(22, -20, 22, 12, 0, 26);
    ctx.bezierCurveTo(-22, 12, -22, -20, 0, -26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,120,160,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 22);
    ctx.stroke();
  });
}

/** One long rain streak: transparent head fading to a bright tail. */
export function makeRainTexture() {
  return tex(8, 96, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, 'rgba(210,228,245,0)');
    g.addColorStop(0.7, 'rgba(210,228,245,0.55)');
    g.addColorStop(1, 'rgba(240,248,255,0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(2, 0, 4, 96);
  });
}

export function makeDiscTexture() {
  return tex(64, 64, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(32, 32, 20, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0.0)');
  });
}

/** A sunflower seen face-on. */
export function makeSunflowerTexture() {
  return tex(128, 128, (ctx) => {
    ctx.translate(64, 64);
    for (let ring = 0; ring < 2; ring++) {
      const n = 18;
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate((i / n) * Math.PI * 2 + ring * 0.17);
        ctx.fillStyle = ring ? '#ffb800' : '#ffd21f';
        ctx.beginPath();
        ctx.ellipse(0, -44 + ring * 4, 8, 20 - ring * 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    g.addColorStop(0, '#6b3a12');
    g.addColorStop(0.7, '#4a250a');
    g.addColorStop(1, '#2e1505');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Radiating sun rays, additive. */
export function makeRaysTexture() {
  return tex(256, 256, (ctx) => {
    ctx.translate(128, 128);
    const n = 16;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i / n) * Math.PI * 2);
      const g = ctx.createLinearGradient(0, 0, 0, -128);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(0, -128);
      ctx.lineTo(5, 0);
      ctx.fill();
      ctx.restore();
    }
  });
}

/** A fluffy cloud puff: several overlapping soft circles. */
export function makeCloudTexture() {
  return tex(256, 128, (ctx) => {
    const rng = makeRng(4);
    for (let i = 0; i < 16; i++) {
      const x = 40 + rng() * 176;
      const y = 50 + rng() * 40;
      const r = 22 + rng() * 26;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
    }
  });
}

/** Frost creeping in from the window edges, with fern-like crystals. */
export function makeFrostTexture() {
  return tex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 256, 120, 256, 256, 360);
    g.addColorStop(0, 'rgba(235,245,255,0)');
    g.addColorStop(0.6, 'rgba(235,245,255,0.28)');
    g.addColorStop(1, 'rgba(245,250,255,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    const rng = makeRng(31);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineCap = 'round';
    const fern = (x: number, y: number, a: number, len: number, d: number) => {
      if (d > 3 || len < 6) return;
      const x2 = x + Math.cos(a) * len;
      const y2 = y + Math.sin(a) * len;
      ctx.lineWidth = Math.max(0.6, 2.2 - d * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      fern(x2, y2, a + 0.6, len * 0.55, d + 1);
      fern(x2, y2, a - 0.6, len * 0.55, d + 1);
      fern(x + (x2 - x) * 0.5, y + (y2 - y) * 0.5, a + 0.9, len * 0.4, d + 1);
      fern(x + (x2 - x) * 0.5, y + (y2 - y) * 0.5, a - 0.9, len * 0.4, d + 1);
    };
    const corners: [number, number, number][] = [[0, 0, 0.8], [512, 0, 2.3], [0, 512, -0.8], [512, 512, -2.3]];
    for (const [cx, cy, a] of corners) for (let i = 0; i < 6; i++) fern(cx, cy, a + (rng() - 0.5) * 1.3, 60 + rng() * 90, 0);
    for (let i = 0; i < 4; i++) {
      fern(rng() * 512, 512, -Math.PI / 2 + (rng() - 0.5) * 0.8, 40 + rng() * 50, 1);
      fern(rng() * 512, 0, Math.PI / 2 + (rng() - 0.5) * 0.8, 40 + rng() * 50, 1);
    }
  });
}

/** Raindrops and runnels on glass. Tileable vertically. */
export function makeDropsTexture() {
  const t = tex(256, 512, (ctx) => {
    const rng = makeRng(12);
    for (let i = 0; i < 70; i++) {
      const x = rng() * 256;
      const y = rng() * 512;
      const r = 1.5 + rng() * 4.2;
      if (rng() < 0.4) {
        const g = ctx.createLinearGradient(x, y - 60 - rng() * 60, x, y);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(255,255,255,0.35)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y - 90);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.5, 'rgba(180,205,230,0.35)');
      g.addColorStop(1, 'rgba(60,80,100,0.45)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: true });
  return t;
}

/** A butterfly, wings spread, drawn white so it can be tinted. */
export function makeButterflyTexture() {
  return tex(128, 96, (ctx) => {
    ctx.translate(64, 48);
    const wing = (sx: number) => {
      ctx.save();
      ctx.scale(sx, 1);
      // upper wing
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.bezierCurveTo(14, -46, 56, -50, 60, -22);
      ctx.bezierCurveTo(62, -4, 30, 6, 2, 2);
      ctx.fill();
      // lower wing
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.bezierCurveTo(34, 4, 52, 16, 42, 34);
      ctx.bezierCurveTo(30, 44, 8, 30, 2, 8);
      ctx.fill();
      // darker rim + spots
      ctx.strokeStyle = 'rgba(40,24,20,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, -34);
      ctx.bezierCurveTo(36, -48, 58, -34, 58, -20);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,24,20,0.55)';
      for (const [x, y, r] of [[36, -26, 5], [28, 20, 4], [44, 12, 3.2]]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    wing(1);
    wing(-1);
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath();
    ctx.ellipse(0, 2, 2.6, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(-8, -34, -14, -36);
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(8, -34, 14, -36);
    ctx.stroke();
  });
}
