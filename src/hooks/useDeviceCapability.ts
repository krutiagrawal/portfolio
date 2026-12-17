import { useEffect, useState } from 'react';

export interface DeviceCapability {
  ready: boolean;
  /** True when the full 3D experience should run. */
  capable: boolean;
  /** Primary input is a finger (phone/tablet) — no hover, no keyboard shortcuts. */
  touch: boolean;
  reason: 'ok' | 'no-webgl';
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    // Hand the context back so this probe doesn't eat one of the browser's few WebGL slots.
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * Phones and tablets run the same experience as desktop (the renderer already
 * scales cost via IS_LOW_PERF, and the UI adapts to touch and narrow screens),
 * so the only hard requirement left is WebGL itself. `touch` is reported so
 * overlays can swap keyboard hints for touch ones.
 */
export function useDeviceCapability(): DeviceCapability {
  const [state, setState] = useState<DeviceCapability>({
    ready: false,
    capable: false,
    touch: false,
    reason: 'ok',
  });

  useEffect(() => {
    const touch =
      window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
    setState(
      hasWebGL()
        ? { ready: true, capable: true, touch, reason: 'ok' }
        : { ready: true, capable: false, touch, reason: 'no-webgl' },
    );
  }, []);

  return state;
}
