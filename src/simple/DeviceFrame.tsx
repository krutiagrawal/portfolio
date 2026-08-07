import type { ReactNode } from 'react';

/**
 * Both frames are `flex flex-col` internally with a `flex-1` content slot,
 * not a plain block wrapper — so a caller passing a definite height (e.g. a
 * bento grid cell) can give the image area `h-full` and have it actually
 * resolve. A plain block chain needs every ancestor to carry an explicit
 * height for a percentage height to resolve at all; flexbox's own space
 * distribution doesn't have that requirement, which is what the width-only
 * chain silently collapsing to a sliver (the phone-frame bug) came from.
 */

/** Rounded browser-chrome frame — for the two web-app projects (ARTH Website, FactoryShield). Caller controls sizing entirely via `className` (e.g. `w-64` or `h-full w-full`). */
export function BrowserFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-rust/30 shadow-[0_24px_50px_-16px_rgba(36,26,18,0.55)] ${className}`}
    >
      <div className="flex flex-shrink-0 items-center gap-1.5 bg-brown px-3 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rust" />
        <span className="h-2.5 w-2.5 rounded-full bg-rust-light" />
        <span className="h-2.5 w-2.5 rounded-full bg-beige/40" />
      </div>
      <div className="min-h-0 flex-1 overflow-hidden bg-beige">{children}</div>
    </div>
  );
}

/** Rounded phone bezel with a notch — for the mobile-app project's screenshots and its walkthrough video. Caller controls sizing entirely via `className`. */
export function PhoneFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative flex flex-col rounded-[2.2rem] border-[8px] border-brown shadow-[0_24px_50px_-16px_rgba(36,26,18,0.55)] ${className}`}
    >
      <span className="absolute left-1/2 top-0 z-10 h-4 w-24 -translate-x-1/2 rounded-b-xl bg-brown" />
      <div className="min-h-0 flex-1 overflow-hidden rounded-[1.5rem] bg-brown">{children}</div>
    </div>
  );
}
