import { useEffect, useState } from 'react';

export interface DeviceCapability {
  ready: boolean;
  /** True when the full 3D experience should run. */
  capable: boolean;
  reason: 'ok' | 'mobile' | 'tiny';
}

/**
 * Desktop/laptop is the target. We only fall back for *genuine* phones/tablets —
 * a device whose primary pointer is coarse (touch) AND that has no fine pointer
 * (mouse/trackpad). Touchscreen laptops keep the full experience because they
 * still expose a fine pointer. A tiny viewport is the last-resort guard.
 *
 * Note: we deliberately do NOT block on `innerHeight < N` (a 768px laptop reports
 * ~640px after browser chrome), on `deviceMemory`, or on `prefers-reduced-motion`
 * — those wrongly locked real laptops out.
 */
export function useDeviceCapability(): DeviceCapability {
  const [state, setState] = useState<DeviceCapability>({
    ready: false,
    capable: false,
    reason: 'ok',
  });

  useEffect(() => {
    const evaluate = (): DeviceCapability => {
      const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
      const hasFinePointer = window.matchMedia('(any-pointer: fine)').matches;
      const isMobile = coarsePrimary && !hasFinePointer;

      // Only genuinely tiny viewports (phones) are excluded on size alone.
      const tiny = Math.min(window.innerWidth, window.innerHeight) < 480;

      if (isMobile) return { ready: true, capable: false, reason: 'mobile' };
      if (tiny) return { ready: true, capable: false, reason: 'tiny' };
      return { ready: true, capable: true, reason: 'ok' };
    };

    setState(evaluate());
  }, []);

  return state;
}
