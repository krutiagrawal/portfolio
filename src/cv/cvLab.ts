import type { Hand } from './gestureInterpreter';

/* eslint-disable @typescript-eslint/no-explicit-any */
type CV = any; // opencv.js is loaded as a global script; its typings are not worth the weight.

declare function importScripts(...urls: string[]): void;
const G = globalThis as any; // `window` in the page, `self` in the worker

let cvPromise: Promise<CV> | null = null;

/** Lazy-load the 13 MB opencv.js build only once the visitor opts in to hand control. */
export function loadOpenCV(): Promise<CV> {
  if (cvPromise) return cvPromise;
  cvPromise = new Promise<CV>((resolve, reject) => {
    const ready = async () => {
      let c: any = G.cv;
      if (c && typeof c.then === 'function') c = await new Promise((r) => c.then((m: any) => r(m)));
      const t0 = performance.now();
      while (!c?.Mat) {
        if (performance.now() - t0 > 30000) return reject(new Error('OpenCV runtime did not initialise'));
        await new Promise((r) => setTimeout(r, 50));
        c = G.cv && typeof G.cv.then !== 'function' ? G.cv : c;
      }
      G.cv = c;
      resolve(c);
    };
    if (G.cv) return void ready();
    if (typeof document === 'undefined') {
      // Inside the gesture worker: classic importScripts.
      try {
        importScripts('/vendor/opencv.js');
      } catch {
        return reject(new Error('Could not load opencv.js'));
      }
      return void ready();
    }
    const s = document.createElement('script');
    s.src = '/vendor/opencv.js';
    s.async = true;
    s.onload = () => void ready();
    s.onerror = () => reject(new Error('Could not load opencv.js'));
    document.head.appendChild(s);
  });
  cvPromise.catch(() => (cvPromise = null));
  return cvPromise;
}

export const CV_W = 256;
export const CV_H = 192;

export interface CvFrame {
  /** Largest skin-coloured blob inside the hand ROI, simplified, in 0..1 camera space. */
  contour: [number, number][];
  /** Its convex hull. */
  hull: [number, number][];
  /** Fingers counted from convexity defects (deep, sharp valleys between fingers). */
  fingers: number | null;
  /** Hand ROI that seeded the segmentation, 0..1 camera space. */
  roi: { x0: number; y0: number; x1: number; y1: number } | null;
  /** Skin mask as an RGBA image, only when requested. */
  mask: ImageData | null;
  /** Landmarks carried forward from the previous frame by Lucas-Kanade optical flow. */
  tracked: Hand | null;
  /** Mean pixel distance between that prediction and the detector's answer. */
  lkError: number | null;
}

/**
 * The classic computer-vision half of the pipeline, running in OpenCV on every frame:
 *
 *  1. Skin segmentation - BGR -> YCrCb, `inRange` on the chroma channels (which are
 *     fairly lighting-invariant), then morphological open/close to clean the mask.
 *  2. Contour analysis  - `findContours`, largest blob, `approxPolyDP`, `convexHull`
 *     and `convexityDefects` to count fingers geometrically.
 *  3. Optical flow      - pyramidal Lucas-Kanade follows the 21 landmarks from frame
 *     to frame. It cross-checks the neural detector and carries the hand through
 *     the short dropouts a detector has when fingers overlap or motion blurs.
 *
 * MediaPipe finds the hand; OpenCV does the signal processing around it.
 */
export class CvLab {
  private cv: CV;
  private canvas: HTMLCanvasElement | OffscreenCanvas;
  private ctx: any;
  private prevGray: any = null;
  private prevPts: Hand | null = null;
  private kernel: any;
  private lkWin: any;
  private lkCrit: any;
  private frameNo = 0;
  /** Smoothed cost (ms) of one process() call; drives how often the heavy skin pass runs. */
  private costMs = 0;
  private lastShape: Pick<CvFrame, 'contour' | 'hull' | 'fingers' | 'mask'> = { contour: [], hull: [], fingers: null, mask: null };

  constructor(cv: CV) {
    this.cv = cv;
    if (typeof document === 'undefined') this.canvas = new OffscreenCanvas(CV_W, CV_H);
    else {
      this.canvas = document.createElement('canvas');
      this.canvas.width = CV_W;
      this.canvas.height = CV_H;
    }
    this.ctx = (this.canvas as any).getContext('2d', { willReadFrequently: true })!;
    this.kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(5, 5));
    this.lkWin = new cv.Size(21, 21);
    this.lkCrit = new cv.TermCriteria(cv.TermCriteria_EPS | cv.TermCriteria_COUNT, 20, 0.03);
  }

  /** Remember the landmarks the interpreter finally used, to seed next frame's optical flow. */
  seed(hand: Hand | null) {
    this.prevPts = hand;
  }

  process(video: CanvasImageSource, detected: Hand | null, wantMask: boolean): CvFrame {
    const cv = this.cv;
    const trash: any[] = [];
    const keep = <T extends { delete(): void }>(m: T): T => (trash.push(m), m);
    const t0 = performance.now();
    const frame: CvFrame = { ...this.lastShape, roi: null, tracked: null, lkError: null, mask: null };
    try {
      this.ctx.drawImage(video, 0, 0, CV_W, CV_H);
      const img = this.ctx.getImageData(0, 0, CV_W, CV_H);
      const rgba = keep(cv.matFromImageData(img));
      const gray = new cv.Mat();
      cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);

      // --- 3. Lucas-Kanade: propagate last frame's landmarks into this frame ---------
      if (this.prevGray && this.prevPts) {
        const n = this.prevPts.length;
        const p0 = keep(new cv.Mat(n, 1, cv.CV_32FC2));
        this.prevPts.forEach((p, i) => {
          p0.data32F[i * 2] = p.x * CV_W;
          p0.data32F[i * 2 + 1] = p.y * CV_H;
        });
        const p1 = keep(new cv.Mat());
        const st = keep(new cv.Mat());
        const err = keep(new cv.Mat());
        cv.calcOpticalFlowPyrLK(this.prevGray, gray, p0, p1, st, err, this.lkWin, 2, this.lkCrit);
        let good = 0;
        const tracked: Hand = [];
        for (let i = 0; i < n; i++) {
          if (st.data[i]) good++;
          tracked.push({ x: p1.data32F[i * 2] / CV_W, y: p1.data32F[i * 2 + 1] / CV_H });
        }
        if (good >= n - 4) {
          frame.tracked = tracked;
          if (detected) {
            let sum = 0;
            for (let i = 0; i < n; i++) sum += Math.hypot((tracked[i].x - detected[i].x) * CV_W, (tracked[i].y - detected[i].y) * CV_H);
            frame.lkError = sum / n;
          }
        }
      }
      this.prevGray?.delete();
      this.prevGray = gray;

      // --- 1 + 2. Skin mask, contours, hull, defects (every 2nd frame is plenty) ------
      // Heavy pass: every 3rd frame normally, every 8th if this machine is struggling.
      if (this.frameNo++ % (this.costMs > 9 ? 8 : 3) === 0 && detected) {
        let x0 = 1,
          y0 = 1,
          x1 = 0,
          y1 = 0;
        for (const p of detected) {
          x0 = Math.min(x0, p.x);
          y0 = Math.min(y0, p.y);
          x1 = Math.max(x1, p.x);
          y1 = Math.max(y1, p.y);
        }
        const padX = (x1 - x0) * 0.25;
        const padY = (y1 - y0) * 0.25;
        const roi = {
          x0: Math.max(0, x0 - padX),
          y0: Math.max(0, y0 - padY),
          x1: Math.min(1, x1 + padX),
          y1: Math.min(1, y1 + padY),
        };
        frame.roi = roi;
        const rx = Math.floor(roi.x0 * CV_W);
        const ry = Math.floor(roi.y0 * CV_H);
        const rw = Math.max(8, Math.floor((roi.x1 - roi.x0) * CV_W));
        const rh = Math.max(8, Math.floor((roi.y1 - roi.y0) * CV_H));

        const rgb = keep(new cv.Mat());
        cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
        const ycc = keep(new cv.Mat());
        cv.cvtColor(rgb, ycc, cv.COLOR_RGB2YCrCb);
        const lo = keep(new cv.Mat(ycc.rows, ycc.cols, ycc.type(), [0, 133, 77, 0]));
        const hi = keep(new cv.Mat(ycc.rows, ycc.cols, ycc.type(), [255, 173, 127, 255]));
        const mask = keep(new cv.Mat());
        cv.inRange(ycc, lo, hi, mask);
        // Only trust skin pixels inside the hand ROI (the face and arm are skin too).
        const box = keep(cv.Mat.zeros(mask.rows, mask.cols, cv.CV_8UC1));
        cv.rectangle(box, new cv.Point(rx, ry), new cv.Point(rx + rw, ry + rh), new cv.Scalar(255), -1);
        cv.bitwise_and(mask, box, mask);
        cv.morphologyEx(mask, mask, cv.MORPH_OPEN, this.kernel);
        cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, this.kernel);

        if (wantMask) {
          const rgbaMask = keep(new cv.Mat());
          cv.cvtColor(mask, rgbaMask, cv.COLOR_GRAY2RGBA);
          frame.mask = new ImageData(new Uint8ClampedArray(rgbaMask.data), CV_W, CV_H);
        }

        const contours = keep(new cv.MatVector());
        const hier = keep(new cv.Mat());
        cv.findContours(keep(mask.clone()), contours, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        let best = -1;
        let bestArea = rw * rh * 0.04; // ignore specks
        for (let i = 0; i < contours.size(); i++) {
          const ci = contours.get(i);
          const a = cv.contourArea(ci);
          ci.delete();
          if (a > bestArea) {
            bestArea = a;
            best = i;
          }
        }
        if (best >= 0) {
          const cnt = contours.get(best);
          const approx = keep(new cv.Mat());
          cv.approxPolyDP(cnt, approx, 0.008 * cv.arcLength(cnt, true), true);
          const toPts = (m: any): [number, number][] => {
            const out: [number, number][] = [];
            for (let i = 0; i < m.rows; i++) out.push([m.data32S[i * 2] / CV_W, m.data32S[i * 2 + 1] / CV_H]);
            return out;
          };
          frame.contour = toPts(approx);

          const hullIdx = keep(new cv.Mat());
          cv.convexHull(cnt, hullIdx, false, false);
          const hullPts = keep(new cv.Mat());
          cv.convexHull(cnt, hullPts, false, true);
          frame.hull = toPts(hullPts);

          let fingers = 0;
          if (hullIdx.rows > 3 && cnt.rows > 3) {
            const defects = keep(new cv.Mat());
            try {
              cv.convexityDefects(cnt, hullIdx, defects);
              const rect = cv.boundingRect(cnt);
              const minDepth = rect.height * 0.14;
              for (let i = 0; i < defects.rows; i++) {
                const [s, e, f, depth] = [0, 1, 2, 3].map((k) => defects.data32S[i * 4 + k]);
                const S = [cnt.data32S[s * 2], cnt.data32S[s * 2 + 1]];
                const E = [cnt.data32S[e * 2], cnt.data32S[e * 2 + 1]];
                const F = [cnt.data32S[f * 2], cnt.data32S[f * 2 + 1]];
                const a = Math.hypot(S[0] - F[0], S[1] - F[1]);
                const b = Math.hypot(E[0] - F[0], E[1] - F[1]);
                const c = Math.hypot(S[0] - E[0], S[1] - E[1]);
                const ang = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b + 1e-6))));
                if (depth / 256 > minDepth && ang < Math.PI / 2) fingers++;
              }
            } catch {
              /* degenerate contour */
            }
          }
          frame.fingers = fingers > 0 ? Math.min(5, fingers + 1) : 0;
          cnt.delete();
        } else {
          frame.contour = [];
          frame.hull = [];
          frame.fingers = null;
        }
        this.lastShape = { contour: frame.contour, hull: frame.hull, fingers: frame.fingers, mask: null };
      }
    } catch (err) {
      console.warn('[cvLab]', err);
    } finally {
      trash.forEach((m) => {
        try {
          m.delete();
        } catch {
          /* already freed */
        }
      });
    }
    this.costMs = this.costMs * 0.9 + (performance.now() - t0) * 0.1;
    return frame;
  }

  dispose() {
    this.prevGray?.delete();
    this.kernel?.delete();
    this.lkCrit?.delete?.();
    this.prevGray = null;
  }
}
