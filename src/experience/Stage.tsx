'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import type * as THREE from 'three';
import { sceneAnim } from '@/state/sceneAnim';
import { useExperience } from '@/state/experienceStore';
import { Lighting } from './Lighting';
import { Room } from './models/Room';
import { DeskSetup } from './models/DeskSetup';
import { Prop } from './models/Prop';
import { CorkboardNotes } from './models/CorkboardNotes';
import { PortalTunnel } from './portal/PortalTunnel';
import { CameraRig } from './rig/CameraRig';
import { CORKBOARD } from '@/config/scene.config';
import { BedroomScene } from './bedroom/BedroomScene';

/**
 * The full cinematic stage: the static room/desk from Scene 1, plus the actors
 * for the rest of the cinematic (the portal tunnel). It self-gates on
 * `sceneAnim` (portalForm / tunnel), so mounting it up front is safe — it
 * simply stays invisible until the timeline drives it.
 */
export function Stage() {
  const physicalRef = useRef<THREE.Group>(null);

  useEffect(() => {
    // One-shot reveal from black; the FadeOverlay reads sceneAnim.fade.
    const tween = gsap.to(sceneAnim, {
      fade: 0,
      duration: 1.4,
      ease: 'power2.inOut',
      delay: 0.3,
    });
    return () => {
      tween.kill();
    };
  }, []);

  useFrame(() => {
    // The camera dives through the laptop screen and past it as the portal
    // forms (see CameraRig's `camDive`). The room/desk/laptop are solid opaque
    // geometry sitting right in that flight path — left visible, they'd occlude
    // PortalTunnel's streaming glyphs once the camera passes their depth. Hide
    // them once the portal has essentially finished forming (by then the
    // screen's own glow + bloom + chromatic aberration cover the cut) — and
    // keep them hidden from S9 on regardless, since `portalForm` itself eases
    // back down once S10 settles and would otherwise bring the room back.
    const pastPortal = useExperience.getState().atOrAfter('S9_TUNNEL');
    if (physicalRef.current) physicalRef.current.visible = !pastPortal && sceneAnim.portalForm < 0.85;
  });

  // INTRO DISABLED: always the isometric bedroom. The original cinematic stage is kept below, commented out.
  return <BedroomScene />;

  // --- original cinematic stage (laptop / tunnel intro), commented out ---
  // const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  // if (inRoom) return <BedroomScene />;

  // return (
  //   <>
  //     <color attach="background" args={['#050505']} />
  //     {/* Pulled back well past the room's actual walls (back wall z=-1.1,
  //         side walls x=±2.9) — the previous near=2.6 range was fading those
  //         walls to pure black regardless of how they were lit. */}
  //     <fog attach="fog" args={['#0a0805', 9, 22]} />
  //     <CameraRig />

  //     <Suspense fallback={null}>
  //       <Lighting />
  //       <group ref={physicalRef}>
  //         <Room />
  //         <Prop def={CORKBOARD} />
  //         <CorkboardNotes />
  //         <DeskSetup />
  //       </group>
  //       <PortalTunnel />
  //     </Suspense>
  //   </>
  // );
}
