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

export const ROOM_TARGET = new THREE.Vector3(0, 1.5, 0);
const TARGET = ROOM_TARGET;
const AZIMUTH = Math.PI / 4;
const POLAR = 0.96;
const DIST = 16;

/** Zoom that frames the whole room for a viewport of this size. */
export const roomHomeZoom = (w: number, h: number) => Math.min(w / 9.4, h / 9.1);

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

    if (view === 'laptop') {
      const screen = bedroomRefs.screen;
      if (!screen) return;
      setLimits(false);
      saved.current = { pos: cam.position.clone(), target: controls.target.clone(), zoom: cam.zoom };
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
    } else if (view === 'room' && saved.current) {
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
