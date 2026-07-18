/**
 * Laptop tuning. The GLB has no hinge node, but geometry analysis shows the lid
 * (screen) meshes cluster near the hinge plane (local |z| small) while the base
 * meshes extend away from it (local z large). We split on that at load time and
 * reparent the lid under a pivot so it can rotate open/closed.
 */
export const LAPTOP = {
  /** Target real-world width of the laptop (meters), used to normalize scale. */
  targetSize: 0.38,

  /**
   * A mesh is treated as part of the LID (screen) when the centre of its geometry
   * sits PAST this threshold on local Z. In this GLB the screen meshes cluster at
   * high Z (~2.2) and the keyboard/base at low Z (~0.1); a loader Z-up→Y-up
   * rotation is what makes the screen render as the tall vertical panel. The hinge
   * is derived at load from the screen cluster's back-bottom edge.
   */
  lidZThreshold: 1.0,

  /** Lid rotation about the hinge X axis, radians. 0 = fully open (as modelled). */
  openAngle: 0,
  /**
   * Folded-shut angle. The screen swings forward and down onto the keyboard;
   * ~1.85 rad seats it flush closed. Calibrated visually against the reference.
   */
  closedAngle: 1.85,

  /**
   * Placement on the desk, in DeskSetup-local space. `rotationY = +90°` cancels
   * the group's -90° so the closed laptop faces the seated user (hinge at back).
   * `position[0] = -0.15` sets it slightly toward the back of the desk (world
   * z ≈ -0.15), matching aim.png's back-center placement instead of dead-center.
   */
  position: [-0.15, 0.0, 0] as [number, number, number],
  rotationY: Math.PI / 2,

  /** Screen emissive colour (cool monitor light). */
  screenColor: '#bcd6ff',
} as const;
