'use client';

import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { ACESFilmicToneMapping, PCFSoftShadowMap } from 'three';
import { Leva } from 'leva';
import { Stage } from './Stage';
import { PostFX } from './post/PostFX';
import { useAudioDirector } from '@/audio/useAudioDirector';
import { useSceneTimeline } from './rig/useSceneTimeline';
import { DESK_HEIGHT } from '@/config/scene.config';
import { FadeOverlay } from '@/ui/FadeOverlay';
import { BedroomHud } from '@/ui/BedroomHud';
import { MuteToggle } from '@/ui/MuteToggle';
import { GesturePanel } from '@/ui/GesturePanel';
import { SeasonVeil } from '@/ui/SeasonVeil';
import { IS_LOW_PERF } from '@/lib/perfTier';
import { useExperience } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';

const DEV = process.env.NODE_ENV !== 'production';

function SeasonVeilGate() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  return inRoom ? <SeasonVeil /> : null;
}

/** The whole experience: the WebGL canvas plus every DOM overlay. */
export function ExperienceRoot() {
  useSceneTimeline();
  // Dev shortcut: /immersive?room jumps straight to the bedroom.
  useEffect(() => {
    if (DEV && new URLSearchParams(window.location.search).has('room')) {
      sceneAnim.fade = 0;
      useExperience.getState().setPhase('S10_ROOM');
    }
  }, []);
  useAudioDirector();

  return (
    <div className="fixed inset-0 bg-void">
      <Canvas
        shadows={{ type: PCFSoftShadowMap }}
        dpr={IS_LOW_PERF ? 1 : [1, 1.75]}
        gl={{
          antialias: !IS_LOW_PERF,
          stencil: true, // the bedroom window is a stencil portal onto the backyard
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [0, DESK_HEIGHT + 0.4, 1.05], fov: 42, near: 0.01, far: 100 }}
      >
        <Stage />
        <PostFX />
      </Canvas>

      <FadeOverlay />
      <BedroomHud />
      <MuteToggle />
      <GesturePanel />
      <SeasonVeilGate />

      <Leva hidden={!DEV} collapsed />
    </div>
  );
}

// Warm the loaders immediately so entering the scene is instant.
useGLTF.preload('/models/electronics/laptop.glb');
useGLTF.preload('/models/room/Adjustable%20Desk.glb');
useGLTF.preload('/models/room/Chair.glb');
useGLTF.preload('/models/props/Desk%20Lamp.glb');
useGLTF.preload('/models/props/Book%20Stack.glb');
useGLTF.preload('/models/props/open%20book.glb');
useGLTF.preload('/models/props/Mug.glb');
useGLTF.preload('/models/props/Pencil.glb');
useGLTF.preload('/models/props/Plant%20Decor.glb');
useGLTF.preload('/models/props/Earbuds.glb');
useGLTF.preload('/models/props/Sticky%20notes.glb');
useGLTF.preload('/models/props/Wall%20Corkboard.glb');
