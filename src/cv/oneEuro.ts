/**
 * One Euro filter (Casiez et al., CHI 2012): an adaptive low-pass filter. At low
 * speed the cutoff is low (kills jitter); as the signal speeds up the cutoff rises
 * (kills lag). It is the standard answer to "noisy fingertip landmark -> steady cursor".
 */
class LowPass {
  private y: number | null = null;
  filter(x: number, alpha: number) {
    this.y = this.y === null ? x : alpha * x + (1 - alpha) * this.y;
    return this.y;
  }
  get last() {
    return this.y;
  }
}

const alphaFor = (cutoff: number, dt: number) => {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
};

export class OneEuro {
  private x = new LowPass();
  private dx = new LowPass();
  private lastT: number | null = null;
  private lastRaw = 0;

  constructor(
    private minCutoff = 1.2,
    private beta = 12,
    private dCutoff = 1,
  ) {}

  /** `t` in seconds. */
  filter(value: number, t: number) {
    if (this.lastT === null) {
      this.lastT = t;
      this.lastRaw = value;
      return this.x.filter(value, 1);
    }
    const dt = Math.max(1e-3, t - this.lastT);
    this.lastT = t;
    const rawVel = (value - this.lastRaw) / dt;
    this.lastRaw = value;
    const vel = this.dx.filter(rawVel, alphaFor(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(vel);
    return this.x.filter(value, alphaFor(cutoff, dt));
  }

  reset() {
    this.x = new LowPass();
    this.dx = new LowPass();
    this.lastT = null;
  }
}

export class OneEuro2 {
  private fx: OneEuro;
  private fy: OneEuro;
  constructor(minCutoff?: number, beta?: number) {
    this.fx = new OneEuro(minCutoff, beta);
    this.fy = new OneEuro(minCutoff, beta);
  }
  filter(x: number, y: number, t: number): [number, number] {
    return [this.fx.filter(x, t), this.fy.filter(y, t)];
  }
  reset() {
    this.fx.reset();
    this.fy.reset();
  }
}
