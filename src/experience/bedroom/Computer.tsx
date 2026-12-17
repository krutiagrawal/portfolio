'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useBedroom } from '@/state/bedroomStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';
import { Box, C } from './parts';
import { makeProjectsThumbTexture } from './textures';
import { bedroomRefs } from './refs';
import { ProjectsScreen, SCREEN_PX_W, SCREEN_PX_H } from './ProjectsScreen';
import { SkillsTerminal } from './SkillsTerminal';

const SCREEN_W = 0.9;
// drei's <Html transform> shrinks its content by 1/40 (its default distanceFactor of 10).
const HTML_UNIT = 40;
const SCREEN_H = SCREEN_W * (SCREEN_PX_H / SCREEN_PX_W);

/**
 * The clickable desktop computer (monitor on the desk). Local +x is the screen's
 * facing direction. In the room view the screen is a cheap emissive texture; once
 * the camera flies in, the real interactive projects UI is mounted over it.
 */
export function Computer() {
  const view = useBedroom((s) => s.view);
  const setView = useBedroom((s) => s.setView);
  const setHover = useBedroom((s) => s.setHover);
  const thumb = useMemo(() => makeProjectsThumbTexture(), []);
  const screenRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const markerRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [showUi, setShowUi] = useState(false);
  // On small screens the 1280x800 monitor UI would be unreadable, so BedroomHud
  // shows a full-screen phone layout over the canvas instead (ProjectsScreenMobile).
  const { compact } = useScreenInfo();

  useEffect(() => {
    bedroomRefs.screen = screenRef.current;
    return () => {
      bedroomRefs.screen = null;
    };
  }, []);

  // The monitor serves two pages: projects ('laptop') and a skills terminal ('skills').
  const onMonitor = view === 'laptop' || view === 'skills';

  useEffect(() => {
    if (onMonitor) {
      const t = setTimeout(() => setShowUi(true), 900);
      return () => clearTimeout(t);
    }
    setShowUi(false);
  }, [onMonitor]);

  useEffect(() => {
    if (view !== 'room' && hovered) {
      setHovered(false);
      setHover(null);
      document.body.style.cursor = '';
    }
  }, [view, hovered, setHover]);

  useFrame((state) => {
    if (matRef.current) {
      const target = showUi ? 0 : hovered ? 1.5 : 0.95;
      matRef.current.emissiveIntensity += (target - matRef.current.emissiveIntensity) * 0.15;
    }
    if (markerRef.current) {
      markerRef.current.position.y = 1.85 + Math.sin(state.clock.elapsedTime * 2.2) * 0.04;
      markerRef.current.rotation.y = state.clock.elapsedTime * 1.2;
      markerRef.current.visible = view === 'room';
    }
  });

  const cy = 1.22; // screen centre height

  return (
    <group
      position={[-3.04, 0, -0.95]}
      onPointerOver={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHovered(true);
        setHover('Turn on the computer to see my projects');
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
        setHover(null);
        document.body.style.cursor = '';
        setView('laptop');
      }}
    >
      {/* stand */}
      <Box size={[0.24, 0.02, 0.3]} pos={[0.0, 0.79, 0]} color="#1a1b1e" />
      <Box size={[0.04, 0.26, 0.06]} pos={[-0.03, 0.92, 0]} color="#1a1b1e" />
      {/* monitor body */}
      <Box size={[0.04, SCREEN_H + 0.1, SCREEN_W + 0.1]} pos={[0, cy, 0]} color="#16171a" radius={0.012} />
      <Box size={[0.012, 0.03, 0.12]} pos={[0.024, cy - SCREEN_H / 2 - 0.035, 0]} color="#2a2b30" cast={false} />
      <mesh ref={screenRef} position={[0.0215, cy, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshStandardMaterial
          ref={matRef}
          map={thumb}
          emissiveMap={thumb}
          emissive="#ffffff"
          emissiveIntensity={0.95}
          toneMapped={false}
        />
      </mesh>
      {showUi && !compact && (
        <group position={[0.0225, cy, 0]} rotation={[0, Math.PI / 2, 0]} scale={(SCREEN_W / SCREEN_PX_W) * HTML_UNIT}>
          <Html transform zIndexRange={[20, 10]}>
            {view === 'skills' ? <SkillsTerminal variant="monitor" onSwitch={() => setView('laptop')} /> : <ProjectsScreen />}
          </Html>
        </group>
      )}

      {/* "click me" marker */}
      <mesh ref={markerRef} position={[0.1, 1.85, 0]}>
        <octahedronGeometry args={[0.06, 0]} />
        <meshStandardMaterial color={C.warm} emissive="#ffb14a" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
    </group>
  );
}
