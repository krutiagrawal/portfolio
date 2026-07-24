/**
 * One-shot device capability check, used to scale render cost (dpr,
 * antialiasing, postprocessing, particle counts) on weak hardware. Computed
 * once at module load rather than measured live (e.g. via a running-fps
 * monitor) because the cinematic is a single short run-through — there's no
 * long steady-state window to adapt into, so a cheap static heuristic beats
 * the complexity of runtime downgrading.
 */
function detectLowPerf(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  return Boolean(reducedMotion) || cores <= 4 || mem <= 4 || isMobile;
}

export const IS_LOW_PERF = detectLowPerf();
