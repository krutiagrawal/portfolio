/**
 * One-shot device capability check, used to scale render cost (dpr,
 * antialiasing, postprocessing, particle counts) on weak hardware. Computed
 * once at module load rather than measured live (e.g. via a running-fps
 * monitor) because the cinematic is a single short run-through — there's no
 * long steady-state window to adapt into, so a cheap static heuristic beats
 * the complexity of runtime downgrading. (The mobile room, which does run for
 * as long as the visitor stays, adds a live dpr backoff on top — see
 * ExperienceRoot.)
 */
const cores = typeof navigator === 'undefined' ? 8 : navigator.hardwareConcurrency ?? 8;
const mem = typeof navigator === 'undefined' ? 8 : (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;

// iPadOS Safari reports a desktop Mac user agent, so tell it apart by touch support.
export const IS_MOBILE =
  typeof navigator !== 'undefined' &&
  (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

function detectLowPerf(): boolean {
  if (typeof navigator === 'undefined') return false;
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return Boolean(reducedMotion) || cores <= 4 || mem <= 4 || IS_MOBILE;
}

export const IS_LOW_PERF = detectLowPerf();

/**
 * Render quality for the room (the only scene a phone runs). Phones used to share
 * the weakest desktop settings: 1x render scale (soft on a 3x screen), no
 * anti-aliasing and no sun shadows. A typical modern phone has the GPU for much
 * more in a single static room, so phones get their own middle tier, and only
 * genuinely weak ones (<=4 cores or <=3 GB) stay on cheap settings.
 *   low  - weak phone / weak desktop / reduced motion
 *   mid  - ordinary phone or tablet
 *   high - desktop
 */
type Tier = 'low' | 'mid' | 'high';
const detectedTier: Tier = IS_MOBILE ? (cores <= 4 || mem <= 3 ? 'low' : 'mid') : IS_LOW_PERF ? 'low' : 'high';
// `?gfx=low|mid|high` forces a tier, for testing a device class from another device.
const forcedTier = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('gfx');
const tier: Tier = forcedTier === 'low' || forcedTier === 'mid' || forcedTier === 'high' ? forcedTier : detectedTier;

export const GFX = {
  tier,
  /** Highest render scale to use; the actual value is min(this, devicePixelRatio). */
  dprMax: { low: IS_MOBILE ? 1.5 : 1, mid: 2, high: 1.75 }[tier],
  /** MSAA samples on the post-processing composer (the canvas's own antialias is unused once it is on). */
  msaa: { low: IS_MOBILE ? 2 : 0, mid: 4, high: 4 }[tier],
  /** The window sun casts shadows (the fill light always does). */
  sunShadow: tier !== 'low',
  shadowMap: { low: 1024, mid: 1024, high: 2048 }[tier],
  /** Mipmap-blurred bloom: smoother glow, a few extra half-res passes. */
  bloomMip: tier !== 'low',
};
