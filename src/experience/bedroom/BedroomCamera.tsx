'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SCREEN_PX_W, SCREEN_PX_H } from './ProjectsScreen';
import gsap from 'gsap';
import { OrthographicCamera, OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useBedroom } from '@/state/bedroomStore';
import { bedroomRefs } from './refs';
import { SPOTS } from './spots';
import { panelLayout } from '@/hooks/useScreenInfo';

export const ROOM_TARGET = new THREE.Vector3(0, 1.5, 0);
const TARGET = ROOM_TARGET;
const AZIMUTH = Math.PI / 4;
const POLAR = 0.96;
const DIST = 16;

/** Zoom that frames the whole room for a viewport of this size. */
// On a short screen (landscape phone, small window) the bottom dock would sit over the room's front corner, so leave it room.
export const roomHomeZoom = (w: number, h: number) => Math.min(w / 9.4, (h < 600 ? h - 64 : h) / 9.1);

export function homePosition() {
  return new THREE.Vector3(
    TARGET.x + DIST * Math.sin(POLAR) * Math.sin(AZIMUTH),
    TARGET.y + DIST * Math.cos(POLAR),
    TARGET.z + DIST * Math.sin(POLAR) * Math.cos(AZIMUTH),
  );
}

/**
 * Orthographic isometric camera + clamped orbit controls, and the GSAP-driven
 * fly-in to the laptop screen (and back out). The orbit controls are only
 * enabled while the visitor is looking at the room.
 */
export function BedroomCamera() {
  const size = useThree((s) => s.size);
  const view = useBedroom((s) => s.view);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const camRef = useRef<THREE.OrthographicCamera>(null);
  const saved = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; zoom: number } | null>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  /** What the camera is currently flown to, so hopping between panels of the same object doesn't re-fly. */
  const focusKind = useRef<string | null>(null);

  const homeZoom = useMemo(() => roomHomeZoom(size.width, size.height), [size.width, size.height]);
  const home = useMemo(() => homePosition(), []);

  // Keep the framing responsive while the visitor is browsing the room.
  useEffect(() => {
    const cam = camRef.current;
    if (cam && view === 'room' && !tween.current?.isActive()) {
      cam.zoom = homeZoom;
      cam.updateProjectionMatrix();
    }
  }, [homeZoom, view]);

  useEffect(() => {
    const cam = camRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;

    // Orbit limits only make sense for the room view; lift them for the close-up
    // so controls.update() doesn't clamp the camera away from the screen.
    const setLimits = (on: boolean) => {
      controls.minPolarAngle = on ? 0.8 : 0;
      controls.maxPolarAngle = on ? 1.2 : Math.PI;
      controls.minAzimuthAngle = on ? AZIMUTH - 0.5 : -Infinity;
      controls.maxAzimuthAngle = on ? AZIMUTH + 0.5 : Infinity;
      controls.minZoom = on ? homeZoom * 0.85 : 0;
      controls.maxZoom = on ? homeZoom * 1.9 : Infinity;
    };

    const run = (toPos: THREE.Vector3, toTarget: THREE.Vector3, toZoom: number, duration: number) => {
      tween.current?.kill();
      const fromPos = cam.position.clone();
      const fromTarget = controls.target.clone();
      const fromZoom = cam.zoom;
      const state = { t: 0 };
      controls.enabled = false;
      tween.current = gsap.to(state, {
        t: 1,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          cam.position.lerpVectors(fromPos, toPos, state.t);
          controls.target.lerpVectors(fromTarget, toTarget, state.t);
          cam.zoom = Math.exp(THREE.MathUtils.lerp(Math.log(fromZoom), Math.log(toZoom), state.t));
          cam.updateProjectionMatrix();
          cam.lookAt(controls.target);
        },
        onComplete: () => {
          if (useBedroom.getState().view === 'room') {
            setLimits(true);
            controls.enabled = true;
          }
          controls.update();
        },
      });
    };

    const onScreen = view === 'laptop' || view === 'skills';
    const spot = view === 'education' ? SPOTS.education : view === 'experience' ? SPOTS.experience : null;
    const lay = panelLayout(size.width, size.height);
    const narrow = lay.sheet;

    if (onScreen) {
      const screen = bedroomRefs.screen;
      if (!screen) return;
      if (focusKind.current === 'screen') return; // already at the monitor (projects <-> skills)
      if (!saved.current) {
        setLimits(false);
        saved.current = { pos: cam.position.clone(), target: controls.target.clone(), zoom: cam.zoom };
      }
      focusKind.current = 'screen';
      const center = new THREE.Vector3();
      const normal = new THREE.Vector3(0, 0, 1);
      screen.getWorldPosition(center);
      normal.applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const screenH = (screen as THREE.Mesh).geometry instanceof THREE.PlaneGeometry
        ? ((screen as THREE.Mesh).geometry as THREE.PlaneGeometry).parameters.height * screen.getWorldScale(new THREE.Vector3()).y
        : 0.3;
      const screenW = screenH * (SCREEN_PX_W / SCREEN_PX_H);
      const zoom = Math.min((size.height * 0.8) / screenH, (size.width * 0.84) / screenW);
      run(center.clone().addScaledVector(normal, 10), center, zoom, 1.7);
    } else if (spot) {
      if (focusKind.current === view) return;
      if (!saved.current) {
        setLimits(false);
        saved.current = { pos: cam.position.clone(), target: controls.target.clone(), zoom: cam.zoom };
      }
      focusKind.current = view;
      // Square-on to the object, like the monitor. The info card takes the right of
      // the screen (a bottom sheet on a phone), so fit the object into what's left
      // and aim the camera a little past it to land it in the middle of that space.
      let h: number = spot.h;
      let cy = spot.center.y;
      if (view === 'education' && narrow) {
        // a phone's free area is short: frame the sign and the upper shelves, not the whole bookcase
        h = 1.9;
        cy = 1.95;
      }
      let availW: number;
      let availH: number;
      let dx = 0; // px the free area's centre sits left of the screen centre
      let dy = 0; // px it sits above it
      if (narrow) {
        const sheet = 0.46 * size.height + 10;
        availW = size.width - 128;
        availH = size.height - sheet - 120;
        dy = size.height / 2 - (110 + size.height - sheet - 8) / 2;
      } else {
        const panel = lay.panelW + lay.side;
        availW = size.width - panel - 40;
        availH = size.height - lay.top - lay.bottom - 10;
        dx = panel / 2;
      }
      let zoom = Math.min(availW / (spot.w * 1.12), availH / (h * 1.1));
      // The bookshelf is wedged in the back-left corner, so centring it would show
      // empty space beside it. Frame the back wall instead: the wall's left edge sits
      // at the screen edge, with the shelf first and the certificates and window after it.
      if (view === 'education' && !narrow) {
        // fill the height, but never so little that the wall's right-hand end shows beside the card
        const panelLeft = size.width - lay.side - lay.panelW;
        zoom = Math.max((size.height - 70) / (h * 1.05), (panelLeft - 16) / 6.6);
      }
      const back = spot.normal.clone();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), back).normalize();
      const up = new THREE.Vector3().crossVectors(back, right).normalize();
      const target = new THREE.Vector3(spot.center.x, cy, spot.center.z);
      if (view === 'education') {
        const wallLeft = -3.3; // world x of the room's left edge
        const margin = narrow ? 12 : 16; // px of screen left of it
        target.x = wallLeft + (size.width / 2 - margin) / zoom;
        target.addScaledVector(up, -dy / zoom);
      } else {
        target.addScaledVector(right, dx / zoom).addScaledVector(up, -dy / zoom);
      }
      run(target.clone().addScaledVector(back, spot.dist), target, zoom, 1.4);
    } else if (view === 'room' && saved.current) {
      focusKind.current = null;
      run(saved.current.pos, saved.current.target, saved.current.zoom, 1.4);
      saved.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => () => void tween.current?.kill(), []);

  return (
    <>
      <OrthographicCamera
        ref={camRef}
        makeDefault
        position={home.toArray()}
        zoom={homeZoom}
        near={0.1}
        far={80}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={TARGET.toArray()}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.6}
        minPolarAngle={0.8}
        maxPolarAngle={1.2}
        minAzimuthAngle={AZIMUTH - 0.5}
        maxAzimuthAngle={AZIMUTH + 0.5}
        minZoom={homeZoom * 0.85}
        maxZoom={homeZoom * 1.9}
      />
    </>
  );
}
