'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor, useGLTF, useProgress } from '@react-three/drei';
import { ACESFilmicToneMapping, PCFSoftShadowMap } from 'three';
import { Leva } from 'leva';
import { Stage } from './Stage';
import { PostFX } from './post/PostFX';
import { useAudioDirector } from '@/audio/useAudioDirector';
import { useSceneTimeline } from './rig/useSceneTimeline';
import { DESK_HEIGHT } from '@/config/scene.config';
import { FadeOverlay } from '@/ui/FadeOverlay';
import { LoadingVeil } from '@/ui/LoadingVeil';
import { BedroomHud } from '@/ui/BedroomHud';
import { MuteToggle } from '@/ui/MuteToggle';
import { GesturePanel } from '@/ui/GesturePanel';
import { SeasonVeil } from '@/ui/SeasonVeil';
import { GFX, IS_MOBILE } from '@/lib/perfTier';
import { useExperience } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';
import { useQuality } from '@/state/qualityStore';

const DEV = process.env.NODE_ENV !== 'production';

function SeasonVeilGate() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  return inRoom ? <SeasonVeil /> : null;
}

/**
 * The whole experience: the WebGL canvas plus every DOM overlay.
 * `skipIntro` (phones) drops the laptop / name-entry / portal cinematic and
 * lands straight in the isometric room.
 */
export function ExperienceRoot({ skipIntro = false }: { skipIntro?: boolean }) {
  useSceneTimeline();
  // Dev shortcut: /immersive?room jumps straight to the bedroom.
  useEffect(() => {
    // INTRO DISABLED: everyone (desktop included) lands directly in the room.
    // const devJump = DEV && new URLSearchParams(window.location.search).has('room');
    // if (skipIntro || devJump) {
    //   sceneAnim.fade = 0;
    //   useExperience.getState().setPhase('S10_ROOM');
    // }
    sceneAnim.fade = 0;
    useExperience.getState().setPhase('S10_ROOM');
  }, [skipIntro]);
  useAudioDirector();

  // The render scale steps down if the frame rate sags (a static scale that
  // suits one device is too heavy for the next). Now applies to desktop too,
  // since low-spec PCs land straight in the room without the intro.
  const [mobileDpr, setMobileDpr] = useState(() => Math.min(GFX.dprMax, window.devicePixelRatio || 1));

  // Frame-rate watcher. A sag first costs resolution (down to 1x), then each further sag steps the
  // quality level down (see qualityStore), and past the lowest level the room switches to the
  // pre-rendered lite version. Declines are ignored while the models are loading (shader compiles and
  // decoding always stutter), in a background tab, and for the first seconds after mount; and it acts at
  // most once every few seconds so one bad moment can't cascade through all the levels.
  const loading = useProgress((p) => p.active);
  const loadingRef = useRef(loading);
  loadingRef.current = loading;
  const dprRef = useRef(mobileDpr);
  dprRef.current = mobileDpr;
  const mountedAt = useRef(0);
  const lastStep = useRef(0);
  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);
  const onDecline = () => {
    const now = performance.now();
    if (now - mountedAt.current < 12000 || now - lastStep.current < 5000 || document.hidden || loadingRef.current) return;
    lastStep.current = now;
    if (dprRef.current > 1) setMobileDpr(Math.max(1, +(dprRef.current - 0.5).toFixed(2)));
    else useQuality.getState().escalate();
  };

  return (
    <div className="fixed inset-0 bg-void">
      <Canvas
        shadows={{ type: PCFSoftShadowMap }}
        dpr={mobileDpr}
        gl={{
          // The composer's MSAA does the anti-aliasing; the canvas's own only matters without it.
          antialias: GFX.tier === 'high',
          stencil: true, // the bedroom window is a stencil portal onto the backyard
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [0, DESK_HEIGHT + 0.4, 1.05], fov: 42, near: 0.01, far: 100 }}
      >
        <PerformanceMonitor flipflops={3} bounds={(rate) => [rate > 90 ? 50 : 40, 100]} onDecline={onDecline} />
        <Stage />
        <PostFX />
      </Canvas>

      <LoadingVeil />
      <FadeOverlay />
      <BedroomHud />
      <MuteToggle />
      <GesturePanel />
      <SeasonVeilGate />

      <Leva hidden={!DEV} collapsed />
    </div>
  );
}

// INTRO DISABLED: these preloaded the intro's laptop/desk models, which the room never uses.
// // Warm the loaders immediately so entering the scene is instant. These are the
// // intro's laptop/desk models; the room doesn't use them, so phones (which skip
// // the intro) don't spend ~4 MB of mobile data on them.
// if (!IS_MOBILE) {
//   useGLTF.preload('/models/electronics/laptop.glb');
//   useGLTF.preload('/models/room/Adjustable%20Desk.glb');
//   useGLTF.preload('/models/room/Chair.glb');
//   useGLTF.preload('/models/props/Desk%20Lamp.glb');
//   useGLTF.preload('/models/props/Book%20Stack.glb');
//   useGLTF.preload('/models/props/open%20book.glb');
//   useGLTF.preload('/models/props/Mug.glb');
//   useGLTF.preload('/models/props/Pencil.glb');
//   useGLTF.preload('/models/props/Plant%20Decor.glb');
//   useGLTF.preload('/models/props/Earbuds.glb');
//   useGLTF.preload('/models/props/Sticky%20notes.glb');
//   useGLTF.preload('/models/props/Wall%20Corkboard.glb');
// }
