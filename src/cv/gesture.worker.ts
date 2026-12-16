/**
 * Runs hand detection (MediaPipe) and the OpenCV analysis off the main thread, so the
 * 3D room keeps its frame rate. The page sends camera frames; this replies with the
 * landmarks plus the OpenCV results for each one.
 */
import { CvLab, loadOpenCV, type CvFrame } from './cvLab';
import type { Hand } from './gestureInterpreter';

/* eslint-disable @typescript-eslint/no-explicit-any */
const ctx = self as any;
const MAX_COAST_FRAMES = 6;

let landmarker: any = null;
let lab: CvLab | null = null;
let lastHand: Hand | null = null;
let coast = 0;
let step = 'init';

const post = (msg: unknown, transfer: Transferable[] = []) => ctx.postMessage(msg, transfer);

async function init() {
  step = 'load mediapipe';
  const vision = await import('@mediapipe/tasks-vision');
  const fileset = await vision.FilesetResolver.forVisionTasks('/vendor/mediapipe');
  const make = (delegate: 'GPU' | 'CPU') =>
    vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: '/models/cv/hand_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  try {
    landmarker = await make('CPU'); // CPU: the GPU belongs to the 3D scene
  } catch {
    landmarker = await make('GPU');
  }
  step = 'load opencv';
  lab = new CvLab(await loadOpenCV());
  post({ type: 'ready' });
}

function frame(bitmap: ImageBitmap, ts: number, wantMask: boolean) {
  if (!landmarker || !lab) return bitmap.close();
  let all: Hand[] = [];
  try {
    all = landmarker.detectForVideo(bitmap, ts).landmarks as Hand[];
  } catch (e) {
    console.warn('[worker] detect failed', e);
  }
  const cvf: CvFrame = lab.process(bitmap, all[0] ?? null, wantMask);
  bitmap.close();

  // Optical flow carries a lone hand through brief detector dropouts.
  let hands = all;
  if (all.length === 0 && cvf.tracked && lastHand && coast < MAX_COAST_FRAMES) {
    hands = [cvf.tracked];
    coast++;
  } else if (all.length > 0) coast = 0;
  lastHand = hands[0] ?? null;
  lab.seed(lastHand);
  post({ type: 'result', ts, hands, cv: cvf });
}

ctx.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  try {
    if (m.type === 'init') await init();
    else if (m.type === 'frame') frame(m.bitmap, m.ts, m.wantMask);
    else if (m.type === 'close') {
      try {
        landmarker?.close();
      } catch {
        /* ignore */
      }
      lab?.dispose();
      landmarker = lab = null;
    }
  } catch (err) {
    const er = err as Error;
    post({ type: 'error', step, name: er?.name, message: er?.message ?? String(err) });
  }
};
