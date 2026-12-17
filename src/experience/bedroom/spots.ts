import * as THREE from 'three';

/**
 * Where the camera goes for the info panels, like the monitor but for the bookshelf
 * and the corkboard: it ends up square-on to the object (looking along `-normal`).
 * Shared by the scene objects and BedroomCamera so the two can't drift apart.
 *
 * `w` / `h` are the extent to frame, in world units. `dist` is how far the camera
 * sits from the object along `normal`: the camera's near plane cuts away anything
 * closer than it, so the bookshelf keeps the camera just in front of it, which
 * hides the desk, monitor and wall shelf that would otherwise stand in the way.
 */
export const SPOTS = {
  /** The bookshelf on the back wall (education), seen from the room side (+z). */
  education: { center: new THREE.Vector3(-2.625, 1.5, -2.915), normal: new THREE.Vector3(0, 0, 1), dist: 0.46, w: 1.0, h: 3.0 },
  /** The corkboard on the left wall (experience), seen from the room side (+x). */
  experience: { center: new THREE.Vector3(-3.16, 2.5, 0.25), normal: new THREE.Vector3(1, 0, 0), dist: 10, w: 1.55, h: 1.08 },
} as const;
