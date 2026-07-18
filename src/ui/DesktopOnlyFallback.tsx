'use client';

/**
 * Shown on touch / small / low-power devices. On-theme, not a 3D scene — all the
 * quality budget is reserved for desktop.
 */
export function DesktopOnlyFallback() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-void px-8">
      {/* faint drifting glow */}
      <div
        className="pointer-events-none absolute h-[36rem] w-[36rem] rounded-full opacity-30 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(125,185,255,0.35), transparent 60%)' }}
      />
      <div className="relative flex flex-col items-center text-center">
        <p className="mb-3 font-mono text-[0.6rem] uppercase tracking-widest2 text-signal/40">
          Kruti Agrawal
        </p>
        <h1 className="mb-5 font-sans text-2xl font-extralight tracking-[0.35em] text-signal">
          COMING SOON
        </h1>
        <p className="max-w-xs font-mono text-[0.7rem] leading-relaxed tracking-widest text-signal/45">
          This experience is crafted for a larger screen. Please return on a desktop
          to step inside.
        </p>
        <div className="mt-6 font-mono text-signal/60">
          <span className="caret">▍</span>
        </div>
      </div>
    </div>
  );
}
