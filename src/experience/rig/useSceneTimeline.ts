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
        // One continuous push: the camera pushes in AND the screen starts
        // fading to black midway through that same push (not only once the
        // zoom lands) — `blackoutStart` is deliberately earlier than
        // `zoomDur` so the darkening reads as part of the zoom, not a
        // separate beat that waits for it to finish. `camDive` still starts
        // at `zoomDur` (once the zoom pose lands) and keeps pushing/diving
        // straight through the blackout with no gap. All the tween durations
        // below are scaled to `zoomDur` itself (not fixed seconds) — when the
        // zoom-in pose got faster, these were left at their old, slower fixed
        // durations, so the camera kept moving quickly for the first
        // `zoomDur` seconds and then visibly coasted through a much slower,
        // now out-of-proportion blackout+dive — read as a pause right where
        // the portal should have been taking over instead.
        const zoomDur = CAMERA_POSES.S8_PORTAL_FORM?.duration ?? 1.6;
        const blackoutStart = zoomDur * 0.5;
        // Objects start flying right away — from the very start of the
        // zoom-in, not gated behind the screen going black (`portalForm`).
        // Experiment: PortalTunnel's glyphs/sparks should already be visible
        // and moving while the camera is still visibly approaching the
        // laptop screen, so the "portal opening" and "zooming in" read as
        // one overlapping event instead of a strict fade-to-black-then-fly-in
        // sequence.
        tl.to(sceneAnim, { objectsReveal: 1, duration: zoomDur * 0.4, ease: 'power1.out' }, 0);
        // Objects start out confined to roughly the screen's own footprint
        // (see PortalTunnel's CONFINE_SHRINK) for the ENTIRE initial zoom-in,
        // and only start opening up once `camDive` itself begins (at
        // `zoomDur`, below) — finishing exactly as `camDive` lands. This used
        // to release over `t=[0,zoomDur]`, i.e. it was already at full tunnel
        // width (~1.5-1.9 units, far past the screen's real ~0.15x0.095
        // half-extents) at the exact moment `camDive` was just starting —
        // and the room/laptop group doesn't hide until `portalForm` crosses
        // 0.85, which happens slightly AFTER that (~zoomDur+0.22s). That gap
        // rendered a fully-spread particle field over still-visible room
        // geometry — read as "objects flying in the room, behind the
        // laptop" instead of confined to the screen. Starting the release at
        // `zoomDur` (in lockstep with `camDive`) keeps it fully confined
        // through the whole zoom-in and only opens up once the camera is
        // actually diving through the screen, well after the room is hidden.
        tl.set(sceneAnim, { screenConfine: 1 }, 0);
        tl.to(sceneAnim, { screenConfine: 0, duration: zoomDur, ease: 'power2.in' }, zoomDur);
        tl.to(sceneAnim, { portalForm: 1, duration: zoomDur * 0.875, ease: 'power2.inOut' }, blackoutStart);
        tl.to(sceneAnim, { roomLight: 0.05, duration: zoomDur * 0.8, ease: 'power2.in' }, blackoutStart);
        tl.to(sceneAnim, { monitorLight: 1.6, duration: zoomDur * 0.75 }, blackoutStart);
        tl.to(sceneAnim, { chroma: 0.3, duration: zoomDur * 0.875 }, blackoutStart + 0.2);
        // `ease: 'none'` on the CameraRig pose tween (see
        // CAMERA_POSES.S8_PORTAL_FORM) means it doesn't ease up from rest at
        // the start of this handoff (see that file's matching note).
        // `camDive` itself now eases OUT (decelerating into full immersion)
        // instead of holding constant velocity and then hard-stopping the
        // instant it hits 1 — a dead stop in camera motion landing at the
        // exact same frame `tunnel` used to jump straight to full particle
        // speed read as two disconnected beats, not one continuous push.
        // `tunnel` now ramps up starting partway through camDive's OWN
        // deceleration (below) so the particle-driven "world flowing past"
        // cue rises to replace the camera's own forward push as it fades
        // out, instead of handing off between them with a gap.
        tl.to(sceneAnim, { camDive: 1, duration: zoomDur, ease: 'power2.out' }, zoomDur);
        tl.to(sceneAnim, { tunnel: 1, duration: zoomDur * 0.625, ease: 'power1.in' }, zoomDur * 1.5);
        tl.to(sceneAnim, { breathing: 1.1, duration: zoomDur * 0.625 }, zoomDur);
        next('S9_TUNNEL', zoomDur * 2.25);
        break;
      }

      case 'S9_TUNNEL':
        // `tunnel` (and full flight speed with it) should already be at or
        // very near 1 by now — it started rising during the tail of S8's
        // camDive (see that case) so the speed-up crossfades with the
        // camera's own deceleration instead of jumping the instant this
        // phase begins. This is just a safety net in case that tween got cut
        // short by the phase change landing a frame early.
        tl.set(sceneAnim, { tunnel: 1 }, 0);
        tl.to(sceneAnim, { chroma: 1, duration: 2.5, ease: 'power2.in' }, 0);
        tl.to(sceneAnim, { chroma: 0.15, duration: 1.6, ease: 'power2.out' }, 3.4);
        tl.to(sceneAnim, { fade: 0.0, duration: 0.5 }, 0);
        next('S10_COMING_SOON');
        break;

      case 'S10_COMING_SOON': {
        // Settle into darkness with a few slow, faint drifting particles.
        // `objectsReveal` fades down alongside `tunnel` — otherwise it'd sit
        // at 1 forever (nothing else ever resets it) and PortalTunnel's
        // `active = max(objectsReveal, tunnel)` would keep everything at
        // full opacity instead of settling to the intended faint drift.
        //
        // This fade-to-darkness is held off until AFTER the "COMING SOON"
        // DOM overlay has fully arrived (ComingSoon.tsx's 400ms trigger delay
        // + globals.css's `.coming-soon-arrival` 3200ms animation = 3600ms
        // total) — it used to start immediately at t=0, dimming the backdrop
        // WHILE the text was still flying in, which read as the scene going
        // dark before the arrival had actually finished. Text lands first,
        // fully lit; only then does everything else fade out around it.
        const textSettled = 3.6;
        tl.to(sceneAnim, { chroma: 0, breathing: 0.6, duration: 2.0 }, textSettled);
        tl.to(sceneAnim, { portalForm: 0, duration: 1.5 }, textSettled);
        tl.to(sceneAnim, { objectsReveal: 0.12, duration: 2.5, ease: 'power2.out' }, textSettled);
        tl.to(sceneAnim, { tunnel: 0.12, duration: 2.5, ease: 'power2.out' }, textSettled);
        break;
      }

      default:
        break;
    }

    return () => {
      tl.kill();
      if (timer) clearTimeout(timer);
    };
  }, [phase, setPhase]);
}
