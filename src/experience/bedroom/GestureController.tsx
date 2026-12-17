'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { gestureLive } from '@/state/gestureStore';
import { useBedroom } from '@/state/bedroomStore';
import { useSeason } from '@/state/seasonStore';
import { homePosition, ROOM_TARGET, roomHomeZoom } from './BedroomCamera';

const AZ_GAIN = 0.85; // radians of orbit per full-screen hand sweep (the allowed range is only +-0.5)
const POLAR_GAIN = 0.45;
const ORBIT_DEADZONE = 0.0025; // ignore tiny per-frame hand jitter
const ORBIT_SMOOTH = 0.3; // 0..1, lower = heavier, calmer motion
const DWELL_MS = 700; // hold the cursor on something clickable this long to click it

const sph = new THREE.Spherical();
const off = new THREE.Vector3();

/* ---------------------------------------------------------------------------------------
 * Picking happens entirely in the 3D scene: the hand cursor's normalised screen position is
 * turned straight into a ray through the camera, so what you point at is exactly what is drawn
 * under the ring - no dependence on browser pixel coordinates, page zoom or display scaling.
 * R3F stores each object's handlers on `__r3f`; we call the very same onPointerOver /
 * onPointerOut / onClick that the mouse would trigger.
 * ------------------------------------------------------------------------------------ */

type R3FHandlers = Partial<Record<'onPointerOver' | 'onPointerOut' | 'onClick', (e: unknown) => void>>;
interface Pick {
  obj: THREE.Object3D;
  handlers: R3FHandlers;
  point: THREE.Vector3;
}

const handlersOn = (o: THREE.Object3D): R3FHandlers | undefined => (o as unknown as { __r3f?: { handlers?: R3FHandlers } }).__r3f?.handlers;

const handlersOf = (o: THREE.Object3D | null): { obj: THREE.Object3D; handlers: R3FHandlers } | null => {
  for (let n: THREE.Object3D | null = o; n; n = n.parent) {
    const h = handlersOn(n);
    if (h && (h.onClick || h.onPointerOver)) return { obj: n, handlers: h };
  }
  return null;
};

const fakeEvent = (p: Pick) => ({ object: p.obj, eventObject: p.obj, point: p.point, stopPropagation() {}, nativeEvent: null, delta: 0 });

/** Identity of whatever a click at this DOM point would hit (a button, a pointer-cursor element), or null. */
function domTargetAt(x: number, y: number, canvas: HTMLCanvasElement): Element | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!el || el === canvas || el.contains(canvas) || el.closest('[data-gesture-ui]')) return null;
  return el.closest('button, a, [role=button]') ?? (getComputedStyle(el).cursor === 'pointer' ? el : null);
}

/** Nearest scrollable ancestor of whatever is under (x, y) - used to scroll the portfolio screen. */
function scrollableAt(x: number, y: number): HTMLElement | null {
  for (let n = document.elementFromPoint(x, y) as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n;
  }
  return null;
}

/**
 * Bridges hand gestures into the 3D scene: orbit and zoom drive the existing orthographic camera
 * inside the same clamps the mouse uses; the cursor picks objects by raycasting; holding the
 * cursor still on something clickable clicks it; an open-palm swipe changes the season.
 */
export function GestureController() {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const pointerState = useThree((s) => s.pointer);

  const lastClick = useRef<{ x: number; y: number } | null>(null);
  const orbitV = useRef({ x: 0, y: 0 });
  const dwell = useRef<{ key: string | Element | THREE.Object3D; t: number; lost: number } | null>(null);
  const resetTween = useRef<gsap.core.Tween | null>(null);
  const hovered = useRef<Pick | null>(null);
  const interactives = useRef<{ list: THREE.Object3D[]; t: number }>({ list: [], t: 0 });
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => () => void resetTween.current?.kill(), []);

  const pickAt = (nx: number, ny: number): Pick | null => {
    const cache = interactives.current;
    const now = performance.now();
    if (now - cache.t > 400) {
      const list: THREE.Object3D[] = [];
      scene.traverse((o) => {
        const h = handlersOn(o);
        if (h && (h.onClick || h.onPointerOver)) list.push(o);
      });
      cache.list = list;
      cache.t = now;
    }
    ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    for (const hit of raycaster.intersectObjects(cache.list, true)) {
      if (!hit.object.visible) continue;
      const found = handlersOf(hit.object);
      if (found) return { ...found, point: hit.point };
    }
    return null;
  };

  const setHovered = (next: Pick | null) => {
    const cur = hovered.current;
    if (cur?.obj === next?.obj) return;
    cur?.handlers.onPointerOut?.(fakeEvent(cur));
    next?.handlers.onPointerOver?.(fakeEvent(next));
    hovered.current = next;
  };

  useFrame((_, dt) => {
    if (!gestureLive.active || !controls) {
      if (hovered.current) setHovered(null);
      return;
    }
    const view = useBedroom.getState().view;
    const canvas = gl.domElement;
    const free = controls.enabled && view === 'room' && !resetTween.current?.isActive();

    // ---- portfolio screen: a fist drag or the peace sign scrolls the content under the cursor ----
    if (view !== 'room' && view !== 'certificate') {
      const sc = gestureLive.shown ?? gestureLive.cursor;
      const el = sc ? scrollableAt(sc.x * window.innerWidth, sc.y * window.innerHeight) : null;
      const fistDy = Math.abs(gestureLive.dy) < ORBIT_DEADZONE ? 0 : gestureLive.dy;
      const px = -fistDy * window.innerHeight * 2.2 - gestureLive.zoomStep * window.innerHeight * 3;
      // grab-style: content follows the hand (hand down -> content down); peace raised -> scroll up
      if (el && px) el.scrollTop += px;
      gestureLive.dx = gestureLive.dy = 0;
      gestureLive.zoomStep = 0;
    }

    // ---- zoom (peace sign, raise / lower) ----------------------------------------------
    if (gestureLive.zoomStep !== 0) {
      if (free) {
        camera.zoom = THREE.MathUtils.clamp(camera.zoom * Math.exp(gestureLive.zoomStep), controls.minZoom, controls.maxZoom);
        camera.updateProjectionMatrix();
      }
      gestureLive.zoomStep = 0;
    }

    // ---- orbit (deadzone + easing so the room glides instead of twitching) -------------
    const ox = Math.abs(gestureLive.dx) < ORBIT_DEADZONE ? 0 : gestureLive.dx;
    const oy = Math.abs(gestureLive.dy) < ORBIT_DEADZONE ? 0 : gestureLive.dy;
    gestureLive.dx = gestureLive.dy = 0;
    const v = orbitV.current;
    v.x += (ox - v.x) * ORBIT_SMOOTH;
    v.y += (oy - v.y) * ORBIT_SMOOTH;
    if (Math.abs(v.x) < 1e-4) v.x = 0;
    if (Math.abs(v.y) < 1e-4) v.y = 0;
    if ((v.x !== 0 || v.y !== 0) && free) {
      off.copy(camera.position).sub(controls.target);
      sph.setFromVector3(off);
      // Grab-style: the room follows the hand.
      sph.theta = THREE.MathUtils.clamp(sph.theta - v.x * AZ_GAIN, controls.minAzimuthAngle, controls.maxAzimuthAngle);
      sph.phi = THREE.MathUtils.clamp(sph.phi - v.y * POLAR_GAIN, controls.minPolarAngle, controls.maxPolarAngle);
      off.setFromSpherical(sph);
      camera.position.copy(controls.target).add(off);
      camera.lookAt(controls.target);
    }

    // ---- palm swipe: change the season ---------------------------------------------------
    if (gestureLive.swipe) {
      const dir = gestureLive.swipe;
      gestureLive.swipe = 0;
      if (view === 'room') useSeason.getState().step(dir);
    }

    // ---- reset ---------------------------------------------------------------------------
    if (gestureLive.reset) {
      gestureLive.reset = false;
      if (view !== 'room') useBedroom.getState().setView('room');
      else if (controls.enabled) {
        const toPos = homePosition();
        const toZoom = roomHomeZoom(size.width, size.height);
        const fromPos = camera.position.clone();
        const fromZoom = camera.zoom;
        const s = { t: 0 };
        resetTween.current?.kill();
        resetTween.current = gsap.to(s, {
          t: 1,
          duration: 0.9,
          ease: 'power2.inOut',
          onUpdate: () => {
            camera.position.lerpVectors(fromPos, toPos, s.t);
            camera.zoom = THREE.MathUtils.lerp(fromZoom, toZoom, s.t);
            camera.updateProjectionMatrix();
            camera.lookAt(ROOM_TARGET);
          },
        });
      }
    }

    // ---- cursor: hover, picked in the scene ------------------------------------------------
    const c = gestureLive.shown ?? gestureLive.cursor;
    const dragging = gestureLive.grabbing || !!gestureLive.zoom;
    if (c && !dragging && view === 'room' && free) {
      setHovered(pickAt(c.x, c.y));
      pointerState.set(c.x * 2 - 1, -(c.y * 2 - 1)); // lets the room's parallax follow the hand
    } else if (hovered.current) setHovered(null);

    // ---- dwell click: hold the cursor on something clickable --------------------------------
    // The timer follows the *target*, not the exact pixel, so normal hand tremor never restarts
    // it; it only gives up if you leave the target for a moment.
    gestureLive.dwell = 0;
    const now = performance.now();
    const px = c ? c.x * window.innerWidth : 0;
    const py = c ? c.y * window.innerHeight : 0;
    if (lastClick.current && c && Math.hypot(px - lastClick.current.x, py - lastClick.current.y) > 70) lastClick.current = null;

    let key: string | Element | THREE.Object3D | null = null;
    if (c && !dragging && !lastClick.current) key = hovered.current?.obj ?? domTargetAt(px, py, canvas);

    let fire = false;
    if (key) {
      const d = dwell.current;
      if (!d || d.key !== key) dwell.current = { key, t: now, lost: 0 };
      else {
        d.lost = 0;
        const p = (now - d.t) / DWELL_MS;
        gestureLive.dwell = Math.min(1, p);
        if (p >= 1) {
          fire = true;
          dwell.current = null;
          gestureLive.dwell = 0;
        }
      }
    } else if (dwell.current) {
      // grace period: a brief slip off the target keeps the progress
      dwell.current.lost += dt;
      if (dwell.current.lost > 0.25) dwell.current = null;
      else gestureLive.dwell = Math.min(1, (now - dwell.current.t) / DWELL_MS);
    }

    // ---- click (from the dwell timer; the interpreter itself never emits clicks any more) ----
    if (fire && c) {
      lastClick.current = { x: px, y: py };
      const target = hovered.current ?? (view === 'room' ? pickAt(c.x, c.y) : null);
      if (target) {
        setHovered(null);
        target.handlers.onClick?.(fakeEvent(target));
      } else {
        const el = domTargetAt(px, py, canvas);
        (el as HTMLElement | null)?.click(); // DOM buttons: back, lightbox, season pills, laptop UI
      }
    }
  });

  return null;
}
