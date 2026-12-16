import { GestureInterpreter, type Hand } from './gestureInterpreter';
import { CV_H, CV_W, type CvFrame } from './cvLab';
import { gestureLive, resetLive, useGesture } from '@/state/gestureStore';

// MediaPipe's hand skeleton, for the preview overlay.
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const MAX_COAST_FRAMES = 6;

function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(msg)), ms);
    p.then(
      (v) => (clearTimeout(t), res(v)),
      (e) => (clearTimeout(t), rej(e)),
    );
  });
}

/**
 * Webcam -> hand landmarks (MediaPipe) -> OpenCV analysis -> gestures -> `gestureLive`.
 * Everything runs on-device; no video leaves the browser.
 */
export class GestureEngine {
  private stream: MediaStream | null = null;
  private worker: Worker | null = null;
  private interp = new GestureInterpreter();
  private raf = 0;
  private running = false;
  private inFlight = false;
  private lastVideoTime = -1;
  private lastMask: ImageData | null = null;
  private maskCanvas = document.createElement('canvas');
  private frames = 0;
  private fpsT = performance.now();
  private lastUi = 0;
  private lastTs = 0;
  /** Bumped by stop(); an in-flight start() that sees a newer value abandons and cleans up. */
  private gen = 0;
  private step = 'init';

  constructor(
    private video: HTMLVideoElement,
    private overlay: HTMLCanvasElement,
  ) {
    this.overlay.width = CV_W;
    this.overlay.height = CV_H;
    this.maskCanvas.width = CV_W;
    this.maskCanvas.height = CV_H;
  }

  async start() {
    const my = ++this.gen;
    const stale = () => my !== this.gen;
    const { setStatus } = useGesture.getState();
    setStatus('loading', 'Asking for camera access…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access needs a secure (https / localhost) page.');
      this.step = 'getUserMedia';
      // Strict hints first, then progressively plainer ones: some webcams refuse a specific size / frame rate.
      const attempts: MediaStreamConstraints[] = [
        { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user', frameRate: { ideal: 30 } }, audio: false },
        { video: { facingMode: 'user' }, audio: false },
        { video: true, audio: false },
      ];
      let lastErr: unknown;
      for (const c of attempts) {
        try {
          const st = await navigator.mediaDevices.getUserMedia(c);
          if (stale()) {
            st.getTracks().forEach((t) => t.stop());
            return;
          }
          this.stream = st;
          break;
        } catch (e) {
          lastErr = e;
          const n = (e as Error)?.name;
          if (n === 'NotAllowedError' || n === 'PermissionDeniedError') break;
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      if (!this.stream) throw lastErr;
      this.step = 'video.play';
      this.video.srcObject = this.stream;
      this.video.muted = true;
      this.video.playsInline = true;
      await withTimeout(this.video.play(), 8000, 'The camera opened but sent no video.');
      if (stale()) return;

      // Hand model + OpenCV load and run in a worker so the 3D scene keeps its frame rate.
      setStatus('loading', 'Loading hand model + OpenCV…');
      this.step = 'worker';
      const worker = new Worker(new URL('./gesture.worker.ts', import.meta.url));
      this.worker = worker;
      await withTimeout(
        new Promise<void>((resolve, reject) => {
          worker.onmessage = (ev) => {
            const m = ev.data;
            if (m.type === 'ready') resolve();
            else if (m.type === 'error') {
              this.step = m.step;
              reject(Object.assign(new Error(m.message), { name: m.name || 'Error' }));
            }
          };
          worker.onerror = (ev) => reject(new Error(ev.message || 'Worker failed to start'));
          worker.postMessage({ type: 'init' });
        }),
        60000,
        'Hand model took too long to load.',
      );
      if (stale()) return;
      worker.onmessage = this.onResult;
      worker.onerror = (ev) => console.error('[gesture worker]', ev.message);

      this.running = true;
      gestureLive.active = true;
      setStatus('ready');
      this.raf = requestAnimationFrame(this.tick);
    } catch (e) {
      if (stale()) return;
      const err = e as Error;
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      this.stop();
      const msg = denied
        ? 'Camera permission was denied. Allow it in the address bar, then try again.'
        : err?.name === 'NotReadableError'
          ? 'The camera is busy or blocked. Close other apps or tabs using it, then try again.'
          : err?.name === 'NotFoundError'
            ? 'No camera was found.'
            : err?.message || 'Could not start hand control.';
      let devices = '';
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        devices = ` · cameras seen: ${list.filter((d) => d.kind === 'videoinput').length}`;
      } catch {
        /* ignore */
      }
      console.error('[gesture] start failed at step:', this.step, e);
      setStatus('error', `${msg}\n[${err?.name ?? 'Error'} at "${this.step}"${devices}]`);
    }
  }

  stop() {
    this.gen++;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.worker?.postMessage({ type: 'close' });
    this.worker?.terminate();
    this.worker = null;
    this.inFlight = false;
    this.overlay.getContext('2d')?.clearRect(0, 0, CV_W, CV_H);
    resetLive();
    useGesture.getState().patch({ pose: 'none', hands: 0, fps: 0, cvFingers: null, lkError: null, resetProgress: 0 });
  }

  /** Send the newest camera frame to the worker (one in flight at a time, so we never queue up lag). */
  private tick = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const v = this.video;
    if (this.inFlight || v.readyState < 2 || v.currentTime === this.lastVideoTime || !this.worker) return;
    this.lastVideoTime = v.currentTime;
    this.inFlight = true;
    const ts = Math.max(performance.now(), this.lastTs + 1);
    this.lastTs = ts;
    const wantMask = useGesture.getState().showMask;
    createImageBitmap(v, { resizeWidth: 320, resizeHeight: 240, resizeQuality: 'low' })
      .then((bmp) => {
        if (!this.worker) return bmp.close();
        this.worker.postMessage({ type: 'frame', bitmap: bmp, ts, wantMask }, [bmp]);
      })
      .catch(() => (this.inFlight = false));
  };

  private onResult = (ev: MessageEvent) => {
    const m = ev.data;
    if (m.type !== 'result') return;
    this.inFlight = false;
    if (!this.running) return;
    const hands = m.hands as Hand[];
    const cvf = m.cv as CvFrame;
    const out = this.interp.update(hands, m.ts);
    const now = performance.now();

    // Publish to the 3D scene.
    gestureLive.cursor = out.cursor;
    gestureLive.pinching = out.pinching;
    gestureLive.grabbing = out.pose === 'fist' || !!out.orbit;
    if (out.orbit) {
      gestureLive.dx += out.orbit.dx;
      gestureLive.dy += out.orbit.dy;
    }
    gestureLive.zoom = out.zoom;
    gestureLive.zoomStep += out.zoomStep;
    if (out.click) gestureLive.click = out.click;
    if (out.swipe) gestureLive.swipe = out.swipe;
    if (out.reset) gestureLive.reset = true;

    this.draw(hands, cvf);

    // Throttle React updates.
    this.frames++;
    if (now - this.lastUi > 200) {
      const fps = Math.round((this.frames * 1000) / (now - this.fpsT));
      this.frames = 0;
      this.fpsT = now;
      this.lastUi = now;
      const s = useGesture.getState();
      s.patch({
        pose: out.pose,
        hands: out.hands,
        fps,
        resetProgress: out.resetProgress,
        cvFingers: cvf.fingers ?? s.cvFingers,
        lkError: cvf.lkError ?? s.lkError,
      });
    }
  };

  /** Preview overlay. Drawn mirrored so it lines up with the CSS-mirrored <video>. */
  private draw(hands: Hand[], f: CvFrame) {
    const ctx = this.overlay.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CV_W, CV_H);
    ctx.setTransform(-1, 0, 0, 1, CV_W, 0);
    const showMask = useGesture.getState().showMask;
    if (f.mask) {
      this.lastMask = f.mask;
      this.maskCanvas.getContext('2d')!.putImageData(f.mask, 0, 0);
    }
    if (showMask && this.lastMask) {
      ctx.fillStyle = '#05080c';
      ctx.fillRect(0, 0, CV_W, CV_H);
      ctx.drawImage(this.maskCanvas, 0, 0);
    }
    const poly = (pts: [number, number][], color: string, w: number) => {
      if (pts.length < 2) return;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * CV_W, y * CV_H) : ctx.moveTo(x * CV_W, y * CV_H)));
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    if (f.roi) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(f.roi.x0 * CV_W, f.roi.y0 * CV_H, (f.roi.x1 - f.roi.x0) * CV_W, (f.roi.y1 - f.roi.y0) * CV_H);
      ctx.setLineDash([]);
    }
    poly(f.contour, '#7CFF6B', 1.5); // skin contour
    poly(f.hull, '#FFB547', 1.5); // convex hull
    for (const h of hands) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const [a, b] of BONES) {
        ctx.moveTo(h[a].x * CV_W, h[a].y * CV_H);
        ctx.lineTo(h[b].x * CV_W, h[b].y * CV_H);
      }
      ctx.stroke();
      ctx.fillStyle = '#ff6fa8';
      for (const i of [4, 8, 12, 16, 20]) {
        ctx.beginPath();
        ctx.arc(h[i].x * CV_W, h[i].y * CV_H, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Optical-flow prediction (cyan) vs. detector (above): the gap is the tracking error.
    if (f.tracked) {
      ctx.fillStyle = '#4fd8ff';
      for (const i of [4, 8, 12, 16, 20]) {
        ctx.beginPath();
        ctx.arc(f.tracked[i].x * CV_W, f.tracked[i].y * CV_H, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
