'use client';

import Link from 'next/link';

/**
 * Shown only when the browser can't create a WebGL context, so the 3D room
 * can't run at all. Points at the Simple portfolio, which works everywhere.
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
          3D UNAVAILABLE
        </h1>
        <p className="max-w-xs font-mono text-[0.7rem] leading-relaxed tracking-widest text-signal/45">
          This browser can&apos;t run the 3D room (WebGL is off or unsupported). Try another browser,
          or read the portfolio the simple way.
        </p>
        <Link
          href="/simple"
          className="mt-8 rounded-full border border-signal/30 px-6 py-3 font-mono text-[0.7rem] uppercase tracking-widest text-signal/80"
        >
          Read the portfolio →
        </Link>
      </div>
    </div>
  );
}
