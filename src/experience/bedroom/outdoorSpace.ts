import * as THREE from 'three';
import { ROOM } from './Shell';

/**
 * Backyard coordinates. Objects are authored in "window coordinates" (xw, yw, dz): the
 * spot on the window plane they appear at for the home camera, and how far behind the
 * wall they stand. `place` converts that to world space along the view ray.
 */
export const WALL_Z = -ROOM.half;
export const RAY = new THREE.Vector3(0.581, 0.573, 0.581); // from scene towards the home camera
/** Ground floor: the garden is at (just under) room-floor level, right below the window sill. */
export const GROUND = -0.1;

export function place(xw: number, yw: number, dz: number): [number, number, number] {
  const k = dz / RAY.z;
  return [xw - RAY.x * k, yw - RAY.y * k, WALL_Z - dz];
}

/** Stand on the lawn: base sits at GROUND, appearing at window x `xw`, `dz` behind the wall. */
export function stand(xw: number, dz: number): [number, number, number] {
  const k = dz / RAY.z;
  return [xw - RAY.x * k, GROUND, WALL_Z - dz];
}
