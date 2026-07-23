/**
 * Laptop tuning. This GLB's export pipeline merged geometry by material, so
 * the meshes touching the lid/screen region also carry fused base/hinge
 * triangles — there is no whole-mesh name that isolates "only the lid" (see
 * `splitMeshByZ` in `src/lib/gltf.ts`). Instead, every mesh is split by
 * per-triangle centroid Z against `lidZThreshold` at load time, and the
 * lid-side pieces are reparented under a hinge pivot so they can rotate
 * open/closed.
 */
export const LAPTOP = {
  /** Target real-world width of the laptop (meters), used to normalize scale. */
  targetSize: 0.38,

  /**
   * A triangle is treated as part of the LID (screen) when its centroid sits
   * PAST this threshold on local Z. In this GLB the screen cluster sits at
   * high Z (~2.2) and the keyboard/base at low Z (~0.1); a loader Z-up→Y-up
   * rotation is what makes the screen render as the tall vertical panel. The
   * hinge is derived at load from the lid cluster's back-bottom edge.
   */
  lidZThreshold: 1.0,

  /** Lid rotation about the hinge X axis, radians. 0 = fully open (as modelled). */
  openAngle: 0,
  /**
   * Folded-shut angle — kept equal to `openAngle` (no rotation ever happens).
   * This GLB's outer shell (the mesh spanning the full base->screen depth,
   * fused as one piece with the keyboard deck) has no seam at the hinge line:
   * `splitMeshByZ` can bucket its triangles into a lid-side and base-side
   * piece, but rotating the lid-side piece away from its authored rest angle
   * visibly tears it off the base-side piece it was modelled flush against
   * (verified by rendering at intermediate lidOpen values — a large chunk of
   * the visible shell floats free of the keyboard deck at any angle other
   * than 0). There is no way to animate this hinge with this asset without
   * that visible defect, so the lid is kept permanently open instead; the
   * `lidOpen` tween in `useSceneTimeline.ts` still runs but is now a no-op on
   * rotation (S2_LID_OPEN's keyboard/screen glow ramps still fire on schedule).
   */
  closedAngle: 0,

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
