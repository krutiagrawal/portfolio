'use client';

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
import { AudioGate } from '@/ui/AudioGate';
import { ComingSoon } from '@/ui/ComingSoon';
import { MuteToggle } from '@/ui/MuteToggle';
import { IS_LOW_PERF } from '@/lib/perfTier';

const DEV = process.env.NODE_ENV !== 'production';

/** The whole experience: the WebGL canvas plus every DOM overlay. */
export function ExperienceRoot() {
  useSceneTimeline();
  useAudioDirector();

  return (
    <div className="fixed inset-0 bg-void">
      <Canvas
        shadows={{ type: PCFSoftShadowMap }}
        dpr={IS_LOW_PERF ? 1 : [1, 1.75]}
        gl={{
          antialias: !IS_LOW_PERF,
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
      <ComingSoon />
      <MuteToggle />
      <AudioGate />

      <Leva hidden={!DEV} collapsed />
    </div>
  );
}

// Warm the loaders while the gate splash is up so entering the scene is instant.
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
