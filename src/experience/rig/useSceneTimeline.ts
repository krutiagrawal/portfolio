'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { useExperience, type Phase } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';
import { PHASE_DURATION, CAMERA_POSES } from '@/config/scene.config';

// Phase advances run on plain `setTimeout` (real wall-clock time), independent
// of GSAP's own ticker. GSAP's default lag smoothing clamps how much elapsed
// time a tween counts per tick to avoid visual jumps after a stall — but that
// makes tweens creep far behind wall-clock time whenever rAF is throttled (a
// backgrounded/occluded tab, e.g. the visitor alt-tabbing mid-intro). Since the
// timer-driven phase advance doesn't wait for tweens to finish, a lagging tween
// gets killed mid-flight by the next phase's cleanup. Disabling lag smoothing
// keeps every tween tracking real elapsed time exactly, so it always catches up.
gsap.ticker.lagSmoothing(0);

/**
 * The cinematic's conductor. On every phase change it tweens the shared
 * `sceneAnim` values and, for time-driven phases, schedules the next phase.
 * Interactive phases (OS ready / typing) do not auto-advance — they wait for the
 * visitor. Enter (-> S6) is triggered from the OS UI.
 */
export function useSceneTimeline(): void {
  const phase = useExperience((s) => s.phase);
  const setPhase = useExperience((s) => s.setPhase);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
      (window as unknown as { __phase: string }).__phase = phase;
    }
    const tl = gsap.timeline();
    // Phase advance is a plain timer (decoupled from the animation ticker); the
    // GSAP timeline only drives the value tweens. `at` is seconds from phase start.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = (to: Phase, at?: number) => {
      const delay = (at ?? PHASE_DURATION[phase] ?? 2) * 1000;
      timer = setTimeout(() => setPhase(to), delay);
    };

    switch (phase) {
      case 'S1_FADEIN':
        tl.to(sceneAnim, { fade: 0, duration: 2.6, ease: 'power2.inOut' }, 0);
        tl.to(sceneAnim, { breathing: 1, duration: 0.1 }, 0);
        next('S2_LID_OPEN');
        break;

      case 'S2_LID_OPEN':
        tl.to(sceneAnim, { lidOpen: 1, duration: 1.8, ease: 'power3.inOut' }, 0.9);
        tl.to(sceneAnim, { keyboardGlow: 1, duration: 1.2 }, 1.6);
        tl.to(sceneAnim, { screenGlow: 0.15, duration: 1.0 }, 2.0);
        next('S3_BOOT');
        break;

      case 'S3_BOOT':
        tl.to(sceneAnim, { screenGlow: 1, duration: 1.4, ease: 'power2.out' }, 0.4);
        tl.to(sceneAnim, { monitorLight: 0.5, duration: 1.6 }, 0.4);
        // Damp breathing for the reading/typing stretch.
        tl.to(sceneAnim, { breathing: 0.35, duration: 1.2 }, 0.6);
        next('S4_OS_READY');
        break;

      case 'S4_OS_READY':
        tl.to(sceneAnim, { breathing: 0.3, duration: 1.0 }, 0);
        // No auto-advance: wait for the visitor to type. (OS UI drives S5/S6.)
        break;

      case 'S5_TYPING':
        // Hold. Enter (from the OS UI) advances to S6.
        break;

      case 'S6_SEARCHING':
        next('S7_IDENTITY');
        break;

      case 'S7_IDENTITY':
        tl.to(sceneAnim, { breathing: 0.5, duration: 1.0 }, 0);
        next('S8_PORTAL_FORM');
        break;

      case 'S8_PORTAL_FORM': {
        // Two clean beats, back to back: (1) the camera pushes in until the
        // screen fills the frame — nothing portal-related happens yet — then
        // (2) once that zoom lands, the portal actually starts forming and
        // the camera dives through. `zoomDur` matches the CameraRig pose tween
        // above so beat 2 doesn't start until beat 1 visually finishes.
        const zoomDur = CAMERA_POSES.S8_PORTAL_FORM?.duration ?? 2.6;
        tl.to(sceneAnim, { portalForm: 1, duration: 2.2, ease: 'power2.inOut' }, zoomDur);
        tl.to(sceneAnim, { roomLight: 0.05, duration: 2.0, ease: 'power2.in' }, zoomDur);
        tl.to(sceneAnim, { monitorLight: 1.6, duration: 1.8 }, zoomDur);
        tl.to(sceneAnim, { chroma: 0.3, duration: 2.2 }, zoomDur + 0.2);
        tl.to(sceneAnim, { camDive: 1, duration: 2.0, ease: 'power3.in' }, zoomDur + 0.7);
        tl.to(sceneAnim, { breathing: 1.1, duration: 1.4 }, zoomDur + 0.7);
        next('S9_TUNNEL', zoomDur + 2.6);
        break;
      }

      case 'S9_TUNNEL':
        tl.to(sceneAnim, { tunnel: 1, duration: 5.0, ease: 'power1.in' }, 0);
        tl.to(sceneAnim, { chroma: 1, duration: 2.5, ease: 'power2.in' }, 0);
        tl.to(sceneAnim, { chroma: 0.15, duration: 1.6, ease: 'power2.out' }, 3.4);
        tl.to(sceneAnim, { fade: 0.0, duration: 0.5 }, 0);
        next('S10_COMING_SOON');
        break;

      case 'S10_COMING_SOON':
        // Settle into darkness with a few slow, faint drifting particles.
        tl.to(sceneAnim, { chroma: 0, breathing: 0.6, duration: 2.0 }, 0);
        tl.to(sceneAnim, { portalForm: 0, duration: 1.5 }, 0);
        tl.to(sceneAnim, { tunnel: 0.12, duration: 2.5, ease: 'power2.out' }, 0);
        break;

      default:
        break;
    }

    return () => {
      tl.kill();
      if (timer) clearTimeout(timer);
    };
  }, [phase, setPhase]);
}
