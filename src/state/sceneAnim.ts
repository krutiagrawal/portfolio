/**
 * Shared, mutable animation values. GSAP tweens these fields directly; R3F
 * components read them every frame in useFrame. Keeping them out of React state
 * means the cinematic runs at 60fps with zero re-renders while it plays.
 */
export interface SceneAnim {
  /** Full-screen black overlay alpha (1 = black, 0 = clear). */
  fade: number;
  /** Laptop lid open amount (0 = shut, 1 = fully open). */
  lidOpen: number;
  /** Laptop screen emissive strength during boot. */
  screenGlow: number;
  /** Keyboard backlight strength. */
  keyboardGlow: number;
  /** Warm room/lamp light multiplier (dims to 0 as the portal takes over). */
  roomLight: number;
  /** Cool monitor light multiplier (rises as the portal takes over). */
  monitorLight: number;
  /** Screen liquefy / portal formation (0 = flat screen, 1 = full portal). */
  portalForm: number;
  /** Camera dive-into-screen progress (0..1). */
  camDive: number;
  /** Tunnel flight progress (0..1). */
  tunnel: number;
  /** Chromatic aberration amount (portal only). */
  chroma: number;
  /** Handheld breathing intensity multiplier. */
  breathing: number;
}

export const sceneAnim: SceneAnim = {
  fade: 1,
  lidOpen: 0,
  screenGlow: 0,
  keyboardGlow: 0,
  roomLight: 1,
  monitorLight: 0,
  portalForm: 0,
  camDive: 0,
  tunnel: 0,
  chroma: 0,
  breathing: 1,
};

export function resetSceneAnim(): void {
  Object.assign(sceneAnim, {
    fade: 1,
    lidOpen: 0,
    screenGlow: 0,
    keyboardGlow: 0,
    roomLight: 1,
    monitorLight: 0,
    portalForm: 0,
    camDive: 0,
    tunnel: 0,
    chroma: 0,
    breathing: 1,
  });
}
