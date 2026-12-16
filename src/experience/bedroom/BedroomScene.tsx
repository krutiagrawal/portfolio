'use client';

import { Suspense, useMemo } from 'react';
import { useBedroom } from '@/state/bedroomStore';
import { BedroomCamera } from './BedroomCamera';
import { BedroomLights } from './BedroomLights';
import { Shell } from './Shell';
import { Furniture } from './Furniture';
import { Computer } from './Computer';
import { Certificates } from './Certificates';
import { Outdoors } from './Outdoors';
import { LightShafts, DustMotes, ParallaxRig } from './Atmosphere';
import { makeBackdropTexture } from './extraTextures';

/** The final scene: a golden-hour, isometric, orbitable developer bedroom. */
export function BedroomScene() {
  const view = useBedroom((s) => s.view);
  const backdrop = useMemo(() => makeBackdropTexture(), []);
  return (
    <>
      <primitive object={backdrop} attach="background" />
      <BedroomCamera />
      <BedroomLights />
      <Suspense fallback={null}>
        <ParallaxRig active={view === 'room'}>
          <Shell />
          <Furniture />
          <Computer />
          <Certificates />
          <Outdoors />
          <LightShafts />
          <DustMotes />
        </ParallaxRig>
      </Suspense>
    </>
  );
}
