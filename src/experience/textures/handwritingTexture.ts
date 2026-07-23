'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { makeRng, toTexture } from './textureUtils';

/**
 * A plain OS-installed cursive stack instead of a bundled webfont: Segoe
 * Print/Comic Sans MS ship with Windows, Bradley Hand/Comic Sans MS ship with
 * macOS, `cursive` is the last-resort generic everywhere else. `ctx.font`
 * resolves this synchronously — no async webfont fetch, no load-order bug
 * where the very first paint (or every paint, if the fetch never resolves)
 * silently draws nothing.
 */
const HAND_FONT = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = toTexture(canvas);
  // One-shot painted images, not tiling patterns — repeat wrapping
  // (textureUtils' default) would bleed the opposite edge in at the seams.
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  // toTexture's mipmap chain is right for tiling surfaces but wrong here: this
  // canvas is ~95% transparent with only thin dark ink strokes, and at these
  // props' small on-screen footprint the GPU samples a minified mip level
  // where each stroke gets averaged against a huge transparent neighborhood —
  // the ink reads as almost fully faded out (confirmed live: notes/pages that
  // measured out fine on paper rendered as blank). Mipmapping off keeps every
  // frame sampling the full-resolution canvas so the strokes stay legible
  // regardless of viewing distance.
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Hard clip everything drawn after this call to an inset safe-zone. Paired
 * with a matching `ctx.restore()` once the page/note is fully drawn — this is
 * the "ink must never cross the paper's edge" guarantee: no anchor-math bug
 * in any doodle/text call below can ever paint outside this rect, because the
 * canvas itself refuses to composite pixels beyond it.
 */
function clipToMargin(ctx: CanvasRenderingContext2D, w: number, h: number, marginX: number, marginY: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(marginX, marginY, w - marginX * 2, h - marginY * 2);
  ctx.clip();
}

/**
 * Per-character baseline/spacing jitter so a line reads as handwritten, not
 * typeset, plus line-level size jitter (pen size drifts a little line to
 * line) and per-character alpha jitter (pressure isn't perfectly even).
 * `alpha` scales the whole line down for a half-legible/trailed-off word.
 */
function wobbleText(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  text: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  color: string,
  alpha = 1,
  maxWidth?: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rng() - 0.5) * 0.03);
  let lineSize = size * (0.94 + rng() * 0.12);
  // Auto-shrink (never enlarge) so a line that would otherwise run past the
  // hard clip margin scales down to fit instead of getting silently cut off
  // mid-word — only engages when the natural width actually overflows.
  if (maxWidth) {
    ctx.font = `${weight} ${lineSize}px ${HAND_FONT}`;
    const naturalWidth = ctx.measureText(text).width;
    if (naturalWidth > maxWidth) {
      lineSize *= maxWidth / naturalWidth;
    }
  }
  ctx.font = `${weight} ${lineSize}px ${HAND_FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  let cx = 0;
  for (const ch of text) {
    const dy = (rng() - 0.5) * lineSize * 0.06;
    ctx.globalAlpha = alpha * (0.72 + rng() * 0.28);
    ctx.fillText(ch, cx, dy);
    cx += ctx.measureText(ch).width * (0.97 + rng() * 0.05);
  }
  ctx.restore();
  return cx;
}

/** A single wavy stroke standing in for a word the pen rushed through — reads as ink, not as letters. */
function scribbleWord(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, w: number, size: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.55 + rng() * 0.25;
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const bumps = 3 + Math.floor(rng() * 3);
  ctx.moveTo(0, 0);
  for (let i = 1; i <= bumps; i++) {
    const px = (w * i) / bumps;
    const py = (rng() - 0.5) * size * 0.5;
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  return w;
}

/** Strikes a line through the last-drawn text — a thought crossed out mid-note. */
function strikeThrough(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, w: number, ink: string) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + (rng() - 0.5) * 3);
  ctx.lineTo(x + w, y + (rng() - 0.5) * 3);
  ctx.stroke();
  ctx.restore();
}

function drawFlowDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ink: string) {
  const h = w * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = w * 0.02;
  ctx.lineJoin = 'round';
  const boxW = w * 0.32;
  ctx.strokeRect(0, 0, boxW, h);
  ctx.strokeRect(w - boxW, 0, boxW, h);
  ctx.beginPath();
  ctx.moveTo(boxW + w * 0.03, h / 2);
  ctx.lineTo(w - boxW - w * 0.03, h / 2);
  ctx.moveTo(w - boxW - w * 0.08, h / 2 - w * 0.05);
  ctx.lineTo(w - boxW - w * 0.03, h / 2);
  ctx.lineTo(w - boxW - w * 0.08, h / 2 + w * 0.05);
  ctx.stroke();
  ctx.restore();
}

function drawChartDoodle(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, w: number, ink: string) {
  const h = w * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = w * 0.018;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, 0);
  ctx.moveTo(0, h);
  ctx.lineTo(w, h);
  ctx.stroke();
  ctx.beginPath();
  const pts = 6;
  for (let i = 0; i <= pts; i++) {
    const px = (w * 0.9 * i) / pts + w * 0.05;
    const py = h - (h * 0.75 * i) / pts - rng() * h * 0.1;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStarDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = r * 0.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** A short arrow, e.g. pointing at a fix or trailing off a thought. */
function drawArrowDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, angle: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = ink;
  ctx.lineWidth = w * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - w * 0.28, -w * 0.18);
  ctx.moveTo(w, 0);
  ctx.lineTo(w - w * 0.28, w * 0.18);
  ctx.stroke();
  ctx.restore();
}

/** Three tiny shapes chained by arrows — a stand-in pipeline sketch (box -> circle -> triangle). */
function drawShapeChainDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = r * 0.14;
  ctx.lineJoin = 'round';
  const gap = r * 2.6;
  ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
  ctx.beginPath();
  ctx.arc(gap, 0, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gap * 2, r * 0.7);
  ctx.lineTo(gap * 2 + r * 0.8, -r * 0.7);
  ctx.lineTo(gap * 2 - r * 0.8, -r * 0.7);
  ctx.closePath();
  ctx.stroke();
  drawArrowDoodle(ctx, -r * 0.6 + r * 0.7, 0, gap - r * 1.5, 0, ink);
  drawArrowDoodle(ctx, gap + r * 0.7, 0, gap - r * 1.5, 0, ink);
  ctx.restore();
}

/** A rough, jittery little graph line — quick trend sketch, not a real chart. */
function drawTinyGraphDoodle(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, w: number, ink: string) {
  const h = w * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = w * 0.025;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const pts = 5 + Math.floor(rng() * 3);
  ctx.moveTo(0, h * (0.6 + rng() * 0.3));
  for (let i = 1; i <= pts; i++) {
    const px = (w * i) / pts;
    const py = h - (h * 0.85 * i) / pts + (rng() - 0.5) * h * 0.25;
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export type NoteDoodle = 'flow' | 'chart' | 'star' | 'arrow' | 'shapes' | 'graph' | 'none';

function drawDoodleByName(
  d: NoteDoodle,
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  x: number,
  y: number,
  w: number,
  ink: string,
): number {
  if (d === 'flow') {
    drawFlowDoodle(ctx, x, y, w, ink);
    return w * 0.34;
  }
  if (d === 'chart') {
    drawChartDoodle(ctx, rng, x, y, w * 0.9, ink);
    return w * 0.9 * 0.42;
  }
  if (d === 'star') {
    const r = w * 0.16;
    drawStarDoodle(ctx, x + r, y + r, r, ink);
    return r * 2;
  }
  if (d === 'arrow') {
    drawArrowDoodle(ctx, x, y + w * 0.06, w * 0.8, (rng() - 0.5) * 0.3, ink);
    return w * 0.15;
  }
  if (d === 'shapes') {
    const r = w * 0.09;
    drawShapeChainDoodle(ctx, x + r, y + r, r, ink);
    return r * 2.2;
  }
  if (d === 'graph') {
    drawTinyGraphDoodle(ctx, rng, x, y, w * 0.85, ink);
    return w * 0.85 * 0.5;
  }
  return 0;
}

export interface StickyNoteSpec {
  seed: number;
  ink?: string;
  /** 2-5 short handwritten fragments — this is a personal scratch note, not a paragraph. */
  lines: string[];
  doodle?: NoteDoodle;
  aspect?: number; // height / width
}

/**
 * Ink-only texture: canvas starts fully transparent, only text/doodle strokes
 * are opaque, and everything is hard-clipped to an inset safe zone (~12% of
 * the note) so a stray anchor never paints past the sticky note's own edge.
 */
export function drawStickyNoteCanvas(spec: StickyNoteSpec): THREE.CanvasTexture {
  const { seed, ink = '#2a2a2a', lines, doodle = 'none', aspect = 0.95 } = spec;
  const rng = makeRng(seed);
  const W = 512;
  const H = Math.round(W * aspect);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const margin = W * 0.12;
  clipToMargin(ctx, W, H, margin, H * 0.12);

  const marginX = margin;
  let y = H * 0.24;
  const lineH = (H - y - H * 0.12) / Math.max(lines.length + (doodle !== 'none' ? 1.6 : 0), 1);

  const availableWidth = W - margin * 2;

  lines.forEach((line, i) => {
    const size = i === 0 ? W * 0.1 : W * 0.082;
    const weight = i === 0 ? 700 : 500;
    const drawnWidth = wobbleText(ctx, rng, line, marginX, y, size, weight, ink, 1, availableWidth);
    if (i === 0) {
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(marginX, y + size * 0.28);
      ctx.lineTo(marginX + drawnWidth + (rng() - 0.2) * 10, y + size * 0.28);
      ctx.stroke();
      ctx.restore();
    }
    y += lineH;
  });

  if (doodle !== 'none') drawDoodleByName(doodle, ctx, rng, marginX, y - lineH * 0.3, W - margin * 2, ink);

  ctx.restore(); // matches clipToMargin's ctx.save()
  return finalizeTexture(canvas);
}

export interface NotebookSection {
  /** 1-4 short fragments — quick scratch notes, not full sentences. */
  lines: string[];
  doodle?: NoteDoodle;
}

export interface NotebookPageSpec {
  seed: number;
  ink?: string;
  sections: NotebookSection[];
  width?: number;
  height?: number;
}

/**
 * Ink-only texture: canvas starts fully transparent, only text/doodle strokes
 * are opaque, hard-clipped to a fixed ~18px inset so nothing ever reaches the
 * page's real edge regardless of how the section list stacks up.
 */
export function drawNotebookPageCanvas(spec: NotebookPageSpec): THREE.CanvasTexture {
  const { seed, ink = '#2f3a4a', sections, width = 460, height = 620 } = spec;
  const rng = makeRng(seed);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const MARGIN_PX = 18;
  clipToMargin(ctx, width, height, MARGIN_PX, MARGIN_PX);

  const marginX = MARGIN_PX + width * 0.03;
  let y = height * 0.15;

  const rightLimit = width - MARGIN_PX;

  for (const section of sections) {
    section.lines.forEach((line, i) => {
      const size = i === 0 ? width * 0.09 : width * 0.072;
      const weight = i === 0 ? 700 : 500;
      const x = i === 0 ? marginX : marginX + width * 0.02;
      const drawnWidth = wobbleText(ctx, rng, line, x, y, size, weight, ink, 1, rightLimit - x);
      if (i === 0) {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y + height * 0.014);
        ctx.lineTo(x + drawnWidth + (rng() - 0.2) * 8, y + height * 0.014);
        ctx.stroke();
        ctx.restore();
        y += height * 0.075;
      } else {
        y += height * 0.062;
      }
    });

    if (section.doodle && section.doodle !== 'none') {
      const extent = drawDoodleByName(section.doodle, ctx, rng, marginX, y + height * 0.01, width * 0.5, ink);
      y += Math.max(extent, height * 0.06) + height * 0.03;
    } else {
      y += height * 0.025;
    }
  }

  ctx.restore(); // matches clipToMargin's ctx.save()
  return finalizeTexture(canvas);
}

export interface DebugMappingSpec {
  width: number;
  height: number;
}

/**
 * UV test pattern, not a guess: red border touching all four canvas edges, a
 * blue cross through dead-center, green dots pinned to each corner, and
 * TOP/BOTTOM/LEFT/RIGHT labels. No clip, no margin — every mark is drawn as
 * close to the canvas's literal 0..width / 0..height bounds as a stroke width
 * allows. A CanvasTexture's UV (0,0)-(1,1) always stretches to cover the full
 * plane regardless of the canvas's pixel size, so this border lines up with
 * the plane's real edges if and only if the plane's geometry size, position,
 * and rotation are correct — if any part of it sits off the physical page or
 * note, that's the mapping bug, independent of anything handwriting-related.
 */
export function drawDebugCanvas(spec: DebugMappingSpec): THREE.CanvasTexture {
  const { width, height } = spec;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(255, 0, 255, 0.18)';
  ctx.fillRect(0, 0, width, height);

  const borderWidth = Math.max(3, width * 0.025);
  ctx.strokeStyle = '#ff0000';
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(borderWidth / 2, borderWidth / 2, width - borderWidth, height - borderWidth);

  ctx.strokeStyle = '#0000ff';
  ctx.lineWidth = Math.max(2, width * 0.008);
  ctx.beginPath();
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2, height);
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  ctx.fillStyle = '#00ff00';
  const r = Math.max(5, width * 0.035);
  for (const [cx, cy] of [[0, 0], [width, 0], [0, height], [width, height]] as const) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#000000';
  ctx.font = `bold ${Math.round(width * 0.055)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('TOP', width / 2, height * 0.03);
  ctx.textBaseline = 'bottom';
  ctx.fillText('BOTTOM', width / 2, height * 0.97);

  ctx.save();
  ctx.translate(width * 0.05, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'top';
  ctx.fillText('LEFT', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(width * 0.95, height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'top';
  ctx.fillText('RIGHT', 0, 0);
  ctx.restore();

  return finalizeTexture(canvas);
}

/**
 * Builds the canvas texture once (client-only — canvas doesn't exist during
 * SSR) and memoizes it for the component's lifetime.
 */
export function useHandwritingTexture<T>(factory: (spec: T) => THREE.CanvasTexture, spec: T): THREE.CanvasTexture | null {
  return useMemo(() => {
    if (typeof document === 'undefined') return null;
    try {
      return factory(spec);
    } catch (err) {
      console.error('handwriting texture failed to draw', err);
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
