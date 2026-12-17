'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useDeviceCapability } from '@/hooks/useDeviceCapability';
import { useQuality } from '@/state/qualityStore';
import { LiteRoom } from '@/lite/LiteRoom';

// The experience is client-only WebGL; never server-render it. It is loaded only when the 3D room is
// actually shown, so a visitor on the lite room never downloads the 3D code or its models.
const ExperienceRoot = dynamic(
  () => import('@/experience/ExperienceRoot').then((m) => m.ExperienceRoot),
  { ssr: false },
);

export default function ImmersivePage() {
  const device = useDeviceCapability();
  const lite = useQuality((s) => s.lite);

  useEffect(() => {
    if (device.ready) useQuality.getState().setCan3d(device.capable);
  }, [device.ready, device.capable]);

  // Hold on a black screen until we know the device (avoids a flash of the wrong UI).
  if (!device.ready) return <div className="fixed inset-0 bg-void" />;
  // No WebGL, or the lite room was chosen / switched to: the pre-rendered room, which needs no 3D at all.
  if (!device.capable || lite) return <LiteRoom can3d={device.capable} />;
  return <ExperienceRoot skipIntro={device.touch} />;
}
