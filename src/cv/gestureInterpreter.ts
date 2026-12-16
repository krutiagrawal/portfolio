import { OneEuro2 } from './oneEuro';

/** One landmark in normalised camera space (0..1, origin top-left, NOT mirrored). */
export interface Pt {
  x: number;
  y: number;
  /** Depth relative to the wrist (MediaPipe only); lets us tell a finger pointing AT the camera from a curled one. */
  z?: number;
}
/** MediaPipe's 21-point hand skeleton. */
export type Hand = Pt[];

export type Pose = 'none' | 'open' | 'point' | 'pinch' | 'fist' | 'palm' | 'peace';

export interface GestureOutput {
  pose: Pose;
  hands: number;
  /** Cursor in normalised SCREEN space (already mirrored + margin-stretched), or null. */
  cursor: { x: number; y: number } | null;
  pinching: boolean;
  /** Screen-space movement this frame while a grab/drag is active. */
  orbit: { dx: number; dy: number } | null;
  /** Two-hand pinch zoom: ratio of current hand distance to the distance when it began. */
  zoom: { ratio: number; start: boolean } | null;
  /** Single-hand zoom (peace sign, move up/down): change in log-zoom this frame. */
  zoomStep: number;
  /** A quick pinch-and-release: click at this screen position. */
  click: { x: number; y: number } | null;
  /** Open-palm swipe: +1 = hand moved right (next), -1 = left (previous), 0 = none. */
  swipe: 0 | 1 | -1;
  /** Open palm held long enough: reset the view. */
  reset: boolean;
  /** 0..1 progress of the palm hold, for UI feedback. */
  resetProgress: number;
}

const d2 = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const d3 = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The hand only needs to cover the middle of the camera frame to reach the whole screen. */
const MARGIN = 0.14;
export const toScreen = (p: Pt): Pt => ({
  x: clamp01(1 - (p.x - MARGIN) / (1 - 2 * MARGIN)), // mirror: the camera is a mirror image
  y: clamp01((p.y - MARGIN) / (1 - 2 * MARGIN)),
});

const PALM_HOLD_MS = 1100;
const SWIPE_DIST = 0.17; // screen-normalised sweep that counts as a swipe
const SWIPE_WINDOW_MS = 700;
const SWIPE_SPEED = 0.35; // screen widths per second
const SWIPE_RETURN_LOCK_MS = 1000; // the hand coming back after a swipe must not swipe the other way
const SWIPE_COOLDOWN_MS = 1200;
const LOST_GRACE_MS = 180;
/** [tip, mcp] per finger. */
const FINGERS: [number, number][] = [
  [8, 5],
  [12, 9],
  [16, 13],
  [20, 17],
];

/** Fingertip-to-wrist over knuckle-to-wrist. ~2 for a straight finger, <1.3 once curled. */
const EXTENDED = 1.45;
const CURLED = 1.3;

interface HandInfo {
  scale: number;
  pinchRatio: number;
  extended: boolean[];
  extCount: number;
  curledCount: number;
  palmCenter: Pt;
  pinchMid: Pt;
}

export function analyseHand(h: Hand): HandInfo {
  const scale = Math.max(1e-4, d2(h[0], h[9]));
  const ratios = FINGERS.map(([tip, mcp]) => d3(h[tip], h[0]) / Math.max(1e-4, d3(h[mcp], h[0])));
  const extended = ratios.map((r) => r > EXTENDED);
  const palmCenter = {
    x: (h[0].x + h[5].x + h[9].x + h[13].x + h[17].x) / 5,
    y: (h[0].y + h[5].y + h[9].y + h[13].y + h[17].y) / 5,
  };
  return {
    scale,
    pinchRatio: d2(h[4], h[8]) / scale,
    extended,
    extCount: extended.filter(Boolean).length,
    curledCount: ratios.filter((r) => r < CURLED).length,
    palmCenter,
    pinchMid: mid(h[4], h[8]),
  };
}

/**
 * Turns raw hand landmarks into intent: a smoothed cursor, click, drag-to-orbit,
 * two-hand pinch zoom, single-hand zoom and a reset. Pure logic (no DOM), so it can
 * be unit-tested with synthetic landmarks.
 */
export class GestureInterpreter {
  private cursorF = new OneEuro2(0.9, 20);
  private anchorF = new OneEuro2(1.4, 20);

  private lastAnchor: Pt | null = null;
  private lastPeaceY: number | null = null;
  private lastSwipeDir = 0;
  private swipeTrail: { t: number; x: number; y: number; open: boolean }[] = [];
  private swipeCool = 0;

  private poseCandidate: Pose = 'none';
  private poseCount = 0;
  private pose: Pose = 'none';

  private palmSince: number | null = null;
  private resetArmed = true;
  private lastSeen = 0;
  private lastPrimary: Pt | null = null;

  update(hands: Hand[], nowMs: number): GestureOutput {
    const t = nowMs / 1000;
    const out: GestureOutput = {
      pose: 'none',
      hands: hands.length,
      cursor: null,
      pinching: false,
      orbit: null,
      zoom: null,
      zoomStep: 0,
      click: null,
      swipe: 0,
      reset: false,
      resetProgress: 0,
    };

    if (hands.length === 0) {
      if (nowMs - this.lastSeen > LOST_GRACE_MS) this.releaseAll();
      out.pose = this.pose;
      return out;
    }
    this.lastSeen = nowMs;

    // Left-most-on-camera first, so slot 0/1 are stable between frames.
    const sorted = [...hands].sort((a, b) => a[0].x - b[0].x).slice(0, 2);
    const infos = sorted.map(analyseHand);

    // ---- single (primary) hand ----------------------------------------------------
    let pi = 0;
    if (infos.length === 2) {
      const prev = this.lastPrimary;
      if (prev) pi = d2(sorted[0][0], prev) <= d2(sorted[1][0], prev) ? 0 : 1;
      else pi = 0;
    }
    const h = sorted[pi];
    const info = infos[pi];
    this.lastPrimary = { x: h[0].x, y: h[0].y };
    // Cursor = index fingertip. (A single-hand pinch deliberately does nothing.)
    const rs = toScreen(h[8]);
    const [cx, cy] = this.cursorF.filter(rs.x, rs.y, t);
    out.cursor = { x: cx, y: cy };

    // Raw pose, then a 2-frame debounce for the "mode" poses.
    const e = info.extended;
    let raw_: Pose;
    // A fist needs ALL four fingers clearly curled; anything ambiguous stays 'open' so the cursor keeps working.
    if (info.curledCount === 4) raw_ = 'fist';
    else if (info.extCount === 4 && info.pinchRatio > 0.6) raw_ = 'palm';
    else if (e[0] && e[1] && !e[2] && !e[3]) raw_ = 'peace';
    else if (e[0] && !e[1] && !e[2] && !e[3]) raw_ = 'point';
    else raw_ = 'open';
    // pinch / point / open respond instantly; the "mode" poses need 2 frames to avoid flicker.
    const instant = raw_ === 'point' || raw_ === 'open';
    if (instant || raw_ === this.poseCandidate) this.poseCount++;
    else {
      this.poseCandidate = raw_;
      this.poseCount = 1;
    }
    if (instant || this.poseCount >= 2) this.pose = raw_;
    const pose = this.pose;
    out.pose = pose;

    // Closed fist = grab the room and drag it (palm centre, which is steadier than a fingertip).
    if (pose === 'fist') {
      const ps = toScreen(info.palmCenter);
      const [ax, ay] = this.anchorF.filter(ps.x, ps.y, t);
      if (this.lastAnchor) out.orbit = { dx: ax - this.lastAnchor.x, dy: ay - this.lastAnchor.y };
      this.lastAnchor = { x: ax, y: ay };
      out.cursor = { x: ax, y: ay };
    } else {
      this.lastAnchor = null;
      this.anchorF.reset();
    }

    // Peace sign: raise / lower the hand to zoom in / out.
    if (pose === 'peace') {
      if (this.lastPeaceY !== null) out.zoomStep = -(cy - this.lastPeaceY) * 2.6;
      this.lastPeaceY = cy;
    } else this.lastPeaceY = null;

    // Open-palm swipe: a quick, mostly horizontal sweep with the fingers spread. Motion blur makes the
    // finger count flicker mid-sweep, so we keep the trail through short gaps and only require that
    // MOST of the sweep looked like an open hand (pointing sweeps are mostly 1 finger, so they don't count).
    if (pose !== 'fist') {
      const pc = toScreen(info.palmCenter);
      this.swipeTrail.push({ t: nowMs, x: pc.x, y: pc.y, open: info.extCount >= 3 });
      while (this.swipeTrail.length && nowMs - this.swipeTrail[0].t > SWIPE_WINDOW_MS) this.swipeTrail.shift();
      // Try every start point so a hand that lingers before the sweep still counts.
      let hit = 0;
      const all = this.swipeTrail;
      for (let st = 0; st <= all.length - 4 && !hit; st++) {
        const tr = all.slice(st);
        const first = tr[0];
        const last = tr[tr.length - 1];
        const dx = last.x - first.x;
        const dy = last.y - first.y;
        const secs = (last.t - first.t) / 1000;
        if (secs < 0.12 || Math.abs(dx) < SWIPE_DIST) continue;
        const openShare = tr.filter((p) => p.open).length / tr.length;
        let agree = 0;
        for (let i = 1; i < tr.length; i++) if ((tr[i].x - tr[i - 1].x) * dx > 0) agree++;
        if (openShare >= 0.6 && agree >= 0.6 * (tr.length - 1) && Math.abs(dy) < 0.7 * Math.abs(dx) && Math.abs(dx) / secs >= SWIPE_SPEED) hit = dx > 0 ? 1 : -1;
      }
      const returnStroke = hit === -this.lastSwipeDir && nowMs < this.swipeCool + SWIPE_RETURN_LOCK_MS;
      if (hit && nowMs > this.swipeCool && !returnStroke) {
        out.swipe = hit as 1 | -1;
        this.lastSwipeDir = hit;
        this.swipeCool = nowMs + SWIPE_COOLDOWN_MS;
        this.swipeTrail = [];
        this.palmSince = null;
        this.resetArmed = false; // a swipe must not also count as a reset
      }
    } else this.swipeTrail = [];
    const moving = this.swipeTrail.length > 2 && Math.hypot(this.swipeTrail[this.swipeTrail.length - 1].x - this.swipeTrail[0].x, this.swipeTrail[this.swipeTrail.length - 1].y - this.swipeTrail[0].y) > 0.1;

    // Open palm held still = reset.
    if (pose === 'palm' && !moving) {
      this.palmSince ??= nowMs;
      const held = nowMs - this.palmSince;
      out.resetProgress = clamp01(held / PALM_HOLD_MS);
      if (held >= PALM_HOLD_MS && this.resetArmed) {
        out.reset = true;
        this.resetArmed = false;
      }
    } else {
      this.palmSince = null;
      if (pose !== 'palm' || !moving) this.resetArmed = this.resetArmed || pose !== 'palm';
    }
    return out;
  }

  private releaseAll() {
    this.lastAnchor = null;
    this.lastPeaceY = null;
    this.palmSince = null;
    this.resetArmed = true;
    this.lastPrimary = null;
    this.pose = 'none';
    this.poseCandidate = 'none';
    this.poseCount = 0;
    this.cursorF.reset();
    this.anchorF.reset();
  }
}
