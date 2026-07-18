import * as THREE from 'three';

/**
 * Deterministic layered-sine "handheld camera" noise. Cheap, allocation-free,
 * and gives position + rotation jitter that never repeats obviously.
 */
export function breathingOffset(
  time: number,
  intensity: number,
  out: { pos: THREE.Vector3; rot: THREE.Euler },
): void {
  const t = time;
  out.pos.set(
    (Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.9 + 1.3) * 0.4) * 0.012 * intensity,
    (Math.sin(t * 0.9 + 2.1) * 0.6 + Math.sin(t * 0.45) * 0.4) * 0.014 * intensity,
    Math.sin(t * 0.5 + 0.8) * 0.006 * intensity,
  );
  out.rot.set(
    Math.sin(t * 0.8 + 0.5) * 0.0025 * intensity,
    Math.sin(t * 0.6 + 1.7) * 0.003 * intensity,
    Math.sin(t * 1.1 + 0.2) * 0.0015 * intensity,
  );
}

/**
 * Rougher, higher-amplitude, multi-frequency jitter for the tunnel flight —
 * layered on top of `breathingOffset` and driven by `sceneAnim.tunnel` so it
 * only kicks in once the camera is actually inside the portal. `pos` is added
 * to both the camera position AND its lookAt target (a lateral translation,
 * not a rotation), which reads as the camera veering left/right through the
 * tunnel rather than just wobbling in place.
 */
export function tunnelShakeOffset(
  time: number,
  intensity: number,
  out: { pos: THREE.Vector3; rot: THREE.Euler },
): void {
  const t = time;
  out.pos.set(
    (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 4.3 + 1.1) * 0.4) * 0.09 * intensity,
    (Math.sin(t * 2.3 + 0.7) * 0.5 + Math.sin(t * 3.9) * 0.3) * 0.05 * intensity,
    0,
  );
  out.rot.set(
    Math.sin(t * 2.1 + 0.3) * 0.01 * intensity,
    Math.sin(t * 1.4 + 1.2) * 0.018 * intensity,
    Math.sin(t * 3.3 + 0.5) * 0.025 * intensity,
  );
}
