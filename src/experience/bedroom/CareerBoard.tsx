'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { EXPERIENCE } from '@/data/profile';
import { useBedroom } from '@/state/bedroomStore';
import { Box, C } from './parts';
import { ROOM } from './Shell';
import { SPOTS } from './spots';
import { TapHint } from './TapHint';

const W = 1.45;
const H_ = 0.98;
const TEX_W = 1160;
const TEX_H = 784;
const NOTE_W = 330;
const NOTE_H = 470;
const NOTE_COLORS = ['#fff3a8', '#ffd1dc', '#c9e7ff', '#d6f5c9'];

const noteGap = () => (TEX_W - EXPERIENCE.length * NOTE_W) / (EXPERIENCE.length + 1);
const noteCenterX = (i: number) => noteGap() + i * (NOTE_W + noteGap()) + NOTE_W / 2;

/** Draws centred, word-wrapped text and returns the y of the line after the last one. */
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): number {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = t;
  }
  g.fillText(line, x, yy);
  return yy + lh;
}

/**
 * The corkboard face, drawn once: a header plaque, then one large pinned note per
 * job (newest first) joined by a red string so it reads as a timeline.
 */
function makeBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext('2d')!;

  g.fillStyle = '#c99a62';
  g.fillRect(0, 0, TEX_W, TEX_H);
  // cork speckle (deterministic, so it doesn't differ between mounts)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(120,76,36,0.35)' : 'rgba(240,205,150,0.4)';
    g.fillRect(rnd() * TEX_W, rnd() * TEX_H, 2 + rnd() * 4, 2 + rnd() * 4);
  }

  // header plaque + hint
  g.fillStyle = '#4a2f1a';
  g.beginPath();
  g.roundRect(40, 30, 430, 82, 14);
  g.fill();
  g.fillStyle = '#f7e6c8';
  g.textAlign = 'left';
  g.font = '700 44px Georgia, serif';
  (g as unknown as { letterSpacing: string }).letterSpacing = '6px';
  g.fillText('EXPERIENCE', 66, 86);
  (g as unknown as { letterSpacing: string }).letterSpacing = '0px';
  g.textAlign = 'right';
  g.fillStyle = '#4a2f1a';
  g.font = 'italic 28px Georgia, serif';
  g.fillText(`${EXPERIENCE.length} roles · tap a note`, TEX_W - 44, 84);

  const pins = EXPERIENCE.map((_, i) => ({ x: noteCenterX(i), y: 160 + [0, 26, 8][i % 3] + 16 }));

  // red string linking the pins, sagging a little, drawn under the notes
  g.strokeStyle = '#b3261e';
  g.lineWidth = 4;
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  g.beginPath();
  g.moveTo(pins[0].x, pins[0].y);
  for (let i = 1; i < pins.length; i++) {
    const a = pins[i - 1];
    const b = pins[i];
    g.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 70, b.x, b.y);
  }
  g.stroke();
  g.shadowColor = 'transparent';

  EXPERIENCE.forEach((job, i) => {
    const top = 160 + [0, 26, 8][i % 3];
    g.save();
    g.translate(noteCenterX(i), top + NOTE_H / 2);
    g.rotate([-0.03, 0.025, -0.015][i % 3]);

    g.shadowColor = 'rgba(0,0,0,0.4)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 7;
    g.fillStyle = NOTE_COLORS[i % NOTE_COLORS.length];
    g.fillRect(-NOTE_W / 2, -NOTE_H / 2, NOTE_W, NOTE_H);
    g.shadowColor = 'transparent';

    g.textAlign = 'center';
    // dates
    g.fillStyle = '#8a4a22';
    g.font = '700 24px monospace';
    wrap(g, job.dates.toUpperCase(), 0, -NOTE_H / 2 + 76, NOTE_W - 30, 28);
    g.fillStyle = 'rgba(60,40,24,0.25)';
    g.fillRect(-NOTE_W / 2 + 36, -NOTE_H / 2 + 118, NOTE_W - 72, 2);
    // role + company
    g.fillStyle = '#3b2a1c';
    g.font = '700 44px Georgia, serif';
    const y2 = wrap(g, job.title, 0, -NOTE_H / 2 + 178, NOTE_W - 40, 50);
    g.fillStyle = '#5a4332';
    g.font = 'italic 31px Georgia, serif';
    wrap(g, job.org.split(',')[0], 0, y2 + 8, NOTE_W - 40, 38);

    if (/present/i.test(job.dates)) {
      g.save();
      g.translate(0, NOTE_H / 2 - 108);
      g.rotate(-0.05);
      g.strokeStyle = '#2f7d3b';
      g.fillStyle = '#2f7d3b';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-82, -20, 164, 40, 8);
      g.stroke();
      g.font = '700 24px monospace';
      g.fillText('CURRENT', 0, 8);
      g.restore();
    }

    // how much there is to read inside
    g.fillStyle = '#8a4a22';
    g.font = '600 22px monospace';
    g.fillText(`${job.bullets.length} highlights ›`, 0, NOTE_H / 2 - 36);

    // pin
    g.fillStyle = '#d6322b';
    g.beginPath();
    g.arc(0, -NOTE_H / 2 + 16, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath();
    g.arc(-4, -NOTE_H / 2 + 12, 4.5, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * A corkboard on the left wall with a pinned note per job. Click a note and the
 * camera flies in and the experience card opens on that job.
 */
export function CareerBoard() {
  const view = useBedroom((s) => s.view);
  const setHover = useBedroom((s) => s.setHover);
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);
  const tex = useMemo(() => makeBoardTexture(), []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const s = hovered && view === 'room' ? 1.04 : 1;
    g.scale.x += (s - g.scale.x) * 0.2;
    g.scale.y = g.scale.x;
  });

  // Faces into the room (+x). Local x runs against world z.
  return (
    <group position={[-ROOM.half + 0.045, SPOTS.experience.center.y, SPOTS.experience.center.z]} rotation={[0, Math.PI / 2, 0]}>
      <group
        ref={group}
        onPointerOver={(e) => {
          if (view !== 'room') return;
          e.stopPropagation();
          setHovered(true);
          setHover('See my experience');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          setHover(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          if (view !== 'room') return;
          e.stopPropagation();
          setHovered(false);
          setHover(null);
          document.body.style.cursor = '';
          const st = useBedroom.getState();
          st.markSeen('board');
          // open on the note that was tapped (nearest note to the click)
          const x = (e.uv?.x ?? 0.5) * TEX_W;
          let job = 0;
          EXPERIENCE.forEach((_, i) => {
            if (Math.abs(x - noteCenterX(i)) < Math.abs(x - noteCenterX(job))) job = i;
          });
          st.openJob(job);
        }}
      >
        <TapHint id="board" position={[0, -0.05, 0.12]} px={36} />
        <Box size={[W + 0.1, H_ + 0.1, 0.04]} color={C.woodDark} rough={0.55} />
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[W, H_]} />
          <meshStandardMaterial map={tex} roughness={0.95} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={hovered ? 0.3 : 0.1} />
        </mesh>
      </group>
    </group>
  );
}
