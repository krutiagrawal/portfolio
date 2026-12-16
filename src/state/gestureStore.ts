import { create } from 'zustand';
import type { Pose } from '@/cv/gestureInterpreter';

export type GestureStatus = 'off' | 'loading' | 'ready' | 'error';

interface GestureState {
  status: GestureStatus;
  message: string;
  pose: Pose;
  hands: number;
  fps: number;
  /** Finger count from the OpenCV convexity-defect analysis. */
  cvFingers: number | null;
  /** Mean px error between optical-flow prediction and the detector (lower = steadier). */
  lkError: number | null;
  /** Show the OpenCV skin mask in the preview instead of the plain camera image. */
  showMask: boolean;
  resetProgress: number;
  setStatus: (status: GestureStatus, message?: string) => void;
  patch: (p: Partial<Omit<GestureState, 'setStatus' | 'patch'>>) => void;
}

export const useGesture = create<GestureState>((set) => ({
  status: 'off',
  message: '',
  pose: 'none',
  hands: 0,
  fps: 0,
  cvFingers: null,
  lkError: null,
  showMask: false,
  resetProgress: 0,
  setStatus: (status, message = '') => set({ status, message }),
  patch: (p) => set(p),
}));

/**
 * Per-frame values that must not go through React: the engine writes them, the
 * R3F frame loop and the cursor element read them. Event-like fields (`dx`, `dy`,
 * `click`, `reset`) accumulate until the consumer drains them.
 */
export const gestureLive = {
  active: false,
  cursor: null as { x: number; y: number } | null,
  /** `cursor` eased at display rate (detector runs at ~10-20 fps; this is what the ring and picking use). */
  shown: null as { x: number; y: number } | null,
  pinching: false,
  grabbing: false,
  dx: 0,
  dy: 0,
  zoom: null as { ratio: number; start: boolean } | null,
  zoomStep: 0,
  click: null as { x: number; y: number } | null,
  /** Pending open-palm swipe (+1 next / -1 previous), drained by the consumer. */
  swipe: 0 as 0 | 1 | -1,
  reset: false,
  /** 0..1 progress of a hover-to-click dwell. */
  dwell: 0,
};

export function resetLive() {
  gestureLive.active = false;
  gestureLive.cursor = null;
  gestureLive.shown = null;
  gestureLive.pinching = false;
  gestureLive.grabbing = false;
  gestureLive.dx = gestureLive.dy = 0;
  gestureLive.zoom = null;
  gestureLive.zoomStep = 0;
  gestureLive.click = null;
  gestureLive.swipe = 0;
  gestureLive.reset = false;
  gestureLive.dwell = 0;
}

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __gestureLive: typeof gestureLive }).__gestureLive = gestureLive;
}

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __gesture: typeof useGesture }).__gesture = useGesture;
}
