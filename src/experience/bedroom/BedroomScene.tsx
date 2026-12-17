'use client';

import { Suspense, useMemo } from 'react';
import { useBedroom } from '@/state/bedroomStore';
import { BedroomCamera } from './BedroomCamera';
import { GestureController } from './GestureController';
import { BedroomLights } from './BedroomLights';
import { Shell } from './Shell';
import { Furniture } from './Furniture';
import { Computer } from './Computer';
import { Certificates } from './Certificates';
import { Outdoors } from './Outdoors';
import { LightShafts, DustMotes, ParallaxRig, FairyLights } from './Atmosphere';
import { makeSeasonBackdrop } from './seasonTextures';
import { SeasonDecor } from './SeasonDecor';
import { SEASONS } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';
import { useQuality } from '@/state/qualityStore';
import { ShadowScheduler } from './ShadowScheduler';

/** The final scene: a golden-hour, isometric, orbitable developer bedroom. */
export function BedroomScene() {
  const view = useBedroom((s) => s.view);
  const level = useQuality((s) => s.level);
  const season = useSeason((s) => s.applied);
  const def = SEASONS[season];
  const backdrop = useMemo(() => makeSeasonBackdrop(def), [def]);
  return (
    <>
      <primitive object={backdrop} attach="background" />
      <BedroomCamera />
      <GestureController />
      <BedroomLights />
      <ShadowScheduler />
      <Suspense fallback={null}>
        <ParallaxRig active={view === 'room'}>
          <Shell />
          <Furniture />
          <Computer />
          <Certificates />
          <Outdoors />
          <SeasonDecor />
          {def.interior.fairy && <FairyLights />}
          {level < 2 && <LightShafts />}
          {level < 1 && <DustMotes />}
        </ParallaxRig>
      </Suspense>
    </>
  );
}
