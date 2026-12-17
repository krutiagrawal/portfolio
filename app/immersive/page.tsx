'use client';

import dynamic from 'next/dynamic';
import { useDeviceCapability } from '@/hooks/useDeviceCapability';
import { DesktopOnlyFallback } from '@/ui/DesktopOnlyFallback';

// The experience is client-only WebGL; never server-render it.
const ExperienceRoot = dynamic(
  () => import('@/experience/ExperienceRoot').then((m) => m.ExperienceRoot),
  { ssr: false },
);

export default function ImmersivePage() {
  const device = useDeviceCapability();

  // Hold on a black screen until we know the device (avoids a flash of the wrong UI).
  if (!device.ready) return <div className="fixed inset-0 bg-void" />;
  if (!device.capable) return <DesktopOnlyFallback />;
  // Phones skip the laptop / name-entry / portal intro and open the room directly.
  return <ExperienceRoot skipIntro={device.touch} />;
}
