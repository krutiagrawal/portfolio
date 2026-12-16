import * as THREE from 'three';

/** Canvas textures for the golden-hour pass: backdrop, maple leaf, vinyl, glow, rug. */

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Golden-beige page backdrop: a warm radial glow fading to honey at the edges. */
export function makeBackdropTexture() {
  return canvasTex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 230, 20, 256, 256, 400);
    g.addColorStop(0, '#fbeccb');
    g.addColorStop(0.55, '#f0d195');
    g.addColorStop(1, '#d9a95c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });
}

/** Five-lobed maple leaf, white on transparent (tinted per-instance). */
export function makeMapleLeafTexture() {
  return canvasTex(128, 128, (ctx) => {
    ctx.translate(64, 70);
    const pts: [number, number][] = [
      [0, -58], [9, -36], [24, -42], [20, -20], [44, -26], [34, -6], [52, 2], [26, 14],
      [30, 34], [8, 26], [3, 44], [3, 60], [-3, 60], [-3, 44], [-8, 26], [-30, 34],
      [-26, 14], [-52, 2], [-34, -6], [-44, -26], [-20, -20], [-24, -42], [-9, -36],
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,60,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [x, y] of [[0, 58], [0, -50], [0, 10], [-40, 0], [0, 10], [40, 0], [0, 12], [-22, 28], [0, 12], [22, 28], [0, -10], [-18, -34], [0, -10], [18, -34]]) {
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
}

/** Black vinyl with fine grooves and a sheen band, for a top-down circle. */
export function makeVinylTexture() {
  return canvasTex(512, 512, (ctx) => {
    ctx.fillStyle = '#121012';
    ctx.fillRect(0, 0, 512, 512);
    for (let r = 66; r < 250; r += 1.6) {
      ctx.strokeStyle = `rgba(255,255,255,${0.03 + ((r * 7) % 5) * 0.012})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // track gaps
    for (const r of [105, 150, 195, 232]) {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // sheen wedges
    for (const a of [0.6, 0.6 + Math.PI]) {
      const g = ctx.createConicGradient(a, 256, 256);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.07, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(256, 256, 250, 0, Math.PI * 2);
      ctx.fill();
    }
    // small red label, like an old 78
    ctx.fillStyle = '#c4271f';
    ctx.beginPath();
    ctx.arc(256, 256, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,190,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#121012';
    ctx.beginPath();
    ctx.arc(256, 256, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Soft round glow for light sprites, dust and bulbs. */
export function makeGlowTexture() {
  return canvasTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/** Vertical sunbeam streak: bright core fading to nothing on every side. */
export function makeBeamTexture() {
  return canvasTex(64, 256, (ctx) => {
    const h = ctx.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.5, 'rgba(255,255,255,1)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, 64, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 64, 256);
  });
}

/** Warm woven rug: terracotta field, cream stripes, soft fibre noise. */
export function makeRugTexture() {
  const t = canvasTex(512, 384, (ctx) => {
    ctx.fillStyle = '#e39a5f';
    ctx.fillRect(0, 0, 512, 384);
    const bands: [number, number, string][] = [
      [26, 14, '#fbe6bd'], [54, 6, '#c9683a'], [330, 6, '#c9683a'], [352, 14, '#fbe6bd'],
    ];
    for (const [y, h, c] of bands) {
      ctx.fillStyle = c;
      ctx.fillRect(0, y, 512, h);
    }
    ctx.fillStyle = '#f7c46a';
    for (let x = 24; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 192 - 38);
      ctx.lineTo(x + 20, 192);
      ctx.lineTo(x, 192 + 38);
      ctx.lineTo(x - 20, 192);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fbe6bd';
    for (let x = 24; x < 512; x += 48) {
      ctx.beginPath();
      ctx.arc(x, 192, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '255,235,200' : '120,60,30'},${Math.random() * 0.08})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 384, 2, 1);
    }
  });
  return t;
}

/** Shell-fur strand map: each dot's brightness is its strand height (used as an alphaMap). */
export function makeFurTexture() {
  const t = canvasTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const v = Math.floor(70 + Math.random() * 185);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(Math.random() * 256, Math.random() * 256, 1.1 + Math.random() * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 8);
  return t;
}
