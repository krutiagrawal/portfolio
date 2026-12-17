'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useBedroom } from '@/state/bedroomStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';

const worldScale = new THREE.Vector3();
let ringTex: THREE.CanvasTexture | null = null;
/** A soft double ring, drawn once and shared. */
function getRingTexture() {
  if (ringTex) return ringTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const ring = (r: number, w: number, a: number) => {
    ctx.beginPath();
    ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.stroke();
  };
  ring(52, 6, 0.95);
  ring(36, 3, 0.55);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ringTex = new THREE.CanvasTexture(c);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  return ringTex;
}

/**
 * A pulsing ring that tells touch users "tap here". A phone has no hover label
 * and the text hints fade after a few seconds, so interactive things get a
 * persistent marker until they've been tapped once. Desktop never shows it
 * (it has hover labels), and it hides outside the room view.
 */
export function TapHint({ id, position, px = 34 }: { id: string; position: [number, number, number]; px?: number }) {
  const { touch } = useScreenInfo();
  const view = useBedroom((s) => s.view);
  const seen = useBedroom((s) => Boolean(s.seen[id]));
  const ref = useRef<THREE.Sprite>(null);
  const tex = useMemo(() => getRingTexture(), []);

  useFrame(({ clock, camera }) => {
    const s = ref.current;
    if (!s) return;
    const t = clock.elapsedTime * 2.4;
    const k = 1 + 0.22 * Math.sin(t);
    // The room camera is orthographic: on-screen size = world size x zoom, and the
    // parent object may itself be scaled. Size in screen pixels so the ring is
    // readable on a phone (zoom ~40) and doesn't balloon when the visitor pinch-zooms.
    const zoom = (camera as THREE.OrthographicCamera).zoom || 1;
    const parentScale = s.parent ? s.parent.getWorldScale(worldScale).x : 1;
    const size = px / zoom / parentScale;
    s.scale.set(size * k, size * k, 1);
    (s.material as THREE.SpriteMaterial).opacity = 0.55 + 0.35 * Math.sin(t + 1.2);
  });

  if (!touch || seen || view !== 'room') return null;

  return (
    <sprite ref={ref} position={position} renderOrder={30}>
      <spriteMaterial map={tex} color="#ffd98a" transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
