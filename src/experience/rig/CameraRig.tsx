'use client';

import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useExperience } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';
import { breathingOffset, tunnelShakeOffset } from '@/hooks/useBreathing';
import { CAMERA_POSES, SCENE1_CAMERA, TUNNEL_CAMERA } from '@/config/scene.config';

/**
 * Every pose's `fov` is vertical and was framed on a landscape desktop window.
 * On a narrower window (a phone held upright) the same vertical fov would crop
 * the laptop and tunnel off the sides, so widen it to keep the *horizontal*
 * field of view at what it is at REF_ASPECT. Landscape and desktop are untouched.
 */
const REF_ASPECT = 1.6;
const MAX_FOV = 100;
/**
 * Held upright, "the whole laptop fits" leaves its screen about 60% of the
 * display width — too small to read or tap. Portrait screens get a tighter
 * horizontal field of view (cropping the laptop's side margins, never its screen).
 */
const PORTRAIT_ZOOM = 0.72;
function fitFovToAspect(fovDeg: number, aspect: number): number {
  if (aspect >= REF_ASPECT) return fovDeg;
  const half = THREE.MathUtils.degToRad(fovDeg) / 2;
  const zoom = aspect < 0.9 ? PORTRAIT_ZOOM : 1;
  const widened = 2 * Math.atan(Math.tan(half) * (REF_ASPECT / aspect) * zoom);
  return Math.min(MAX_FOV, THREE.MathUtils.radToDeg(widened));
}

const TUNNEL_POS = new THREE.Vector3(...TUNNEL_CAMERA.position);
const TUNNEL_TARGET = new THREE.Vector3(...TUNNEL_CAMERA.target);

/**
 * Drives the camera through the whole cinematic. On every phase change, GSAP
 * eases a persistent base pose (position/target/fov) toward `CAMERA_POSES[phase]`
 * (phases without an entry — S9/S10 — simply hold the last tweened pose). Every
 * frame then layers two things on top of that base pose:
 *  - a handheld breathing jitter, scaled by `sceneAnim.breathing`;
 *  - the screen dive: `sceneAnim.camDive` (tweened 0->1 during S8_PORTAL_FORM,
 *    held at 1 through S9/S10) lerps the base pose toward `TUNNEL_CAMERA`, so
 *    the camera pushes through the screen and parks at the tunnel's mouth. From
 *    there, all sense of forward motion comes from PortalTunnel's own streaming
 *    glyphs/sparks/shards, not from moving the camera through space.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const phase = useExperience((s) => s.phase);

  const base = useRef<{ position: THREE.Vector3; target: THREE.Vector3; fov: number }>({
    position: new THREE.Vector3(...SCENE1_CAMERA.position),
    target: new THREE.Vector3(...SCENE1_CAMERA.target),
    fov: SCENE1_CAMERA.fov,
  });
  const breathe = useRef({ pos: new THREE.Vector3(), rot: new THREE.Euler() });
  const shake = useRef({ pos: new THREE.Vector3(), rot: new THREE.Euler() });
  const tmpPos = useRef(new THREE.Vector3());
  const tmpTarget = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    camera.position.copy(base.current.position);
    camera.fov = base.current.fov;
    camera.lookAt(base.current.target);
    camera.updateProjectionMatrix();
  }, [camera]);

  useLayoutEffect(() => {
    const pose = CAMERA_POSES[phase];
    if (!pose) return;
    const ease = pose.ease ?? 'power2.inOut';
    const tl = gsap.timeline();
    tl.to(
      base.current.position,
      { x: pose.position[0], y: pose.position[1], z: pose.position[2], duration: pose.duration, ease },
      0,
    );
    tl.to(
      base.current.target,
      { x: pose.target[0], y: pose.target[1], z: pose.target[2], duration: pose.duration, ease },
      0,
    );
    if (pose.fov !== undefined) {
      tl.to(base.current, { fov: pose.fov, duration: pose.duration, ease }, 0);
    }
    return () => {
      tl.kill();
    };
  }, [phase]);

  useFrame((state) => {
    const dive = sceneAnim.camDive;

    tmpPos.current.copy(base.current.position);
    tmpTarget.current.copy(base.current.target);
    let fov = base.current.fov;

    if (dive > 0) {
      tmpPos.current.lerpVectors(base.current.position, TUNNEL_POS, dive);
      tmpTarget.current.lerpVectors(base.current.target, TUNNEL_TARGET, dive);
      fov = THREE.MathUtils.lerp(base.current.fov, TUNNEL_CAMERA.fov, dive);
    }

    breathingOffset(state.clock.elapsedTime, sceneAnim.breathing, breathe.current);
    tmpPos.current.add(breathe.current.pos);

    // Tunnel flight sway — a lateral translation (added to both position and
    // target so it reads as veering left/right, not just wobbling in place),
    // driven by `tunnel` so it's only present once inside the portal.
    tunnelShakeOffset(state.clock.elapsedTime, sceneAnim.tunnel, shake.current);
    tmpPos.current.add(shake.current.pos);
    tmpTarget.current.add(shake.current.pos);

    camera.position.copy(tmpPos.current);
    camera.fov = fitFovToAspect(fov, state.size.width / state.size.height);
    camera.updateProjectionMatrix();
    camera.lookAt(tmpTarget.current);
    camera.rotateX(breathe.current.rot.x + shake.current.rot.x);
    camera.rotateY(breathe.current.rot.y + shake.current.rot.y);
    camera.rotateZ(breathe.current.rot.z + shake.current.rot.z);
  });

  return null;
}
