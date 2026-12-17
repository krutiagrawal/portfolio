import { create } from 'zustand';
import { GFX } from '@/lib/perfTier';

/**
 * How much the live 3D room is allowed to cost, and whether to show it at all.
 *
 *   level 0  full: shadows on both lights, bloom + vignette + anti-aliasing, all particles
 *   level 1  reduced: shadows frozen between changes, plain bloom, no MSAA, no dust
 *   level 2  minimal: no post-processing, no sun shadow, no light shafts
 *   lite     the pre-rendered room (a still image with clickable hotspots): costs nothing to run
 *
 * The level only ever goes UP while the visitor is here (a device that struggled once will
 * again), via `escalate()` when the frame rate sags. Past level 2 the next step is lite mode.
 */
export type QualityLevel = 0 | 1 | 2;
export type LiteReason = 'user' | 'auto' | 'device';

const PREF_KEY = 'room-mode'; // 'lite' | 'full': the visitor's own choice, remembered
const AUTO_KEY = 'room-auto-lite'; // set for this tab once we switched on its behalf

function readLocal(): string | null {
  try {
    return localStorage.getItem(PREF_KEY);
  } catch {
    return null;
  }
}

function weakDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  return cores <= 2 || mem <= 2 || Boolean(nav.connection?.saveData);
}

function initialLite(): { lite: boolean; reason: LiteReason | null } {
  if (typeof window === 'undefined') return { lite: false, reason: null };
  // ?lite=1 / ?lite=0 forces one room for this visit (handy for testing, or for sharing a link to either)
  const forced = new URLSearchParams(window.location.search).get('lite');
  if (forced === '1') return { lite: true, reason: 'user' };
  if (forced === '0') return { lite: false, reason: null };
  const pref = readLocal();
  if (pref === 'full') return { lite: false, reason: null };
  if (pref === 'lite') return { lite: true, reason: 'user' };
  try {
    if (sessionStorage.getItem(AUTO_KEY) === '1') return { lite: true, reason: 'auto' };
  } catch {
    /* private mode: fine */
  }
  return weakDevice() ? { lite: true, reason: 'device' } : { lite: false, reason: null };
}

interface QualityState {
  level: QualityLevel;
  lite: boolean;
  liteReason: LiteReason | null;
  /** False when the browser has no WebGL: the lite room is then the only room. */
  can3d: boolean;
  setCan3d: (v: boolean) => void;
  /** After the visitor returns to 3D from an auto switch, don't switch away again this visit. */
  autoBlocked: boolean;
  escalate: () => void;
  setLite: (on: boolean, reason?: LiteReason) => void;
}

const start = initialLite();

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  // dev only: poke the quality levels from the console
  setTimeout(() => ((window as unknown as { __quality: unknown }).__quality = useQuality), 0);
}

export const useQuality = create<QualityState>((set, get) => ({
  level: GFX.tier === 'low' ? 1 : 0,
  lite: start.lite,
  liteReason: start.reason,
  autoBlocked: false,
  can3d: true,
  setCan3d: (can3d) => set({ can3d }),

  escalate: () => {
    const { level, autoBlocked } = get();
    if (level < 2) {
      set({ level: (level + 1) as QualityLevel });
    } else if (!autoBlocked) {
      get().setLite(true, 'auto');
    }
  },

  setLite: (on, reason = 'user') => {
    if (reason === 'user') {
      try {
        localStorage.setItem(PREF_KEY, on ? 'lite' : 'full');
      } catch {
        /* private mode: the choice just lasts this visit */
      }
    }
    try {
      if (on && reason === 'auto') sessionStorage.setItem(AUTO_KEY, '1');
      if (!on) sessionStorage.removeItem(AUTO_KEY);
    } catch {
      /* ignore */
    }
    set(
      on
        ? { lite: true, liteReason: reason }
        : // coming back from lite: run the lightest 3D and never bounce back on its own
          { lite: false, liteReason: null, level: 2, autoBlocked: true },
    );
  },
}));
