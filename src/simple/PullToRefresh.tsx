'use client';

import { useEffect, useRef, useState } from 'react';
import { SCROLL_ROOT_ID } from './scrollAnim';

// Distance (px) the finger has to drag down past PULL_START before a release
// triggers a reload — deliberately more than a light accidental brush, less
// than an uncomfortable full-arm drag.
const THRESHOLD = 72;
// Visual travel caps out here regardless of how far the finger actually
// drags, so the indicator never flies off past a sane resting spot.
const MAX_PULL = 96;
// Raw finger-drag px are damped by this factor before becoming visual pull —
// a 1:1 mapping made the indicator feel like it was outrunning the finger on
// a fast drag; this keeps the motion feeling weighted, closer to native
// pull-to-refresh implementations.
const DAMPING = 0.55;

/**
 * Custom pull-to-refresh — the page's real scroll container is a `position:
 * fixed` div (see app/simple/layout.tsx), not the document body, so the
 * browser's own native pull-to-refresh chrome (which only ever watches for
 * overscroll at the document level) can never fire here no matter what
 * overscroll-behavior is set. This reproduces the gesture by hand: a
 * downward drag starting from the very top of the scroll container shows a
 * small indicator that fills in as it crosses the trigger distance, and
 * releasing past that distance reloads the page.
 */
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const trackingRef = useRef(false);
  const startYRef = useRef(0);

  useEffect(() => {
    const scrollerEl = document.getElementById(SCROLL_ROOT_ID);
    if (!scrollerEl) return;

    function onTouchStart(e: TouchEvent) {
      if (refreshing || !scrollerEl || scrollerEl.scrollTop > 0) return;
      trackingRef.current = true;
      startYRef.current = e.touches[0].clientY;
    }

    function onTouchMove(e: TouchEvent) {
      if (!trackingRef.current || refreshing) return;
      // The user scrolled away from the top mid-gesture (or never was at the
      // top — a pinned section's own scrollTop-0-pinning can move it without
      // a matching touchstart) — stop treating this as a pull.
      if (!scrollerEl || scrollerEl.scrollTop > 0) {
        trackingRef.current = false;
        setPull(0);
        setReady(false);
        return;
      }
      const delta = e.touches[0].clientY - startYRef.current;
      if (delta <= 0) {
        setPull(0);
        setReady(false);
        return;
      }
      const damped = Math.min(delta * DAMPING, MAX_PULL);
      setPull(damped);
      setReady(damped >= THRESHOLD);
    }

    function onTouchEnd() {
      if (!trackingRef.current) return;
      trackingRef.current = false;
      if (ready) {
        setRefreshing(true);
        setPull(THRESHOLD);
        window.location.reload();
        return;
      }
      setPull(0);
      setReady(false);
    }

    // Passive: this never calls preventDefault — overscroll-y-contain on the
    // scroll root (layout.tsx) already stops the drag from doing anything
    // native to fight, so there's nothing to cancel.
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, refreshing]);

  if (pull <= 0 && !refreshing) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-1/2 z-40 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-rust/40 bg-beige shadow-[0_6px_16px_-6px_rgba(36,26,18,0.4)] dark:bg-brown"
      style={{
        top: 'calc(var(--nav-h, 64px) + 10px)',
        opacity: Math.min(1, pull / THRESHOLD),
        transform: `translate(-50%, ${Math.min(pull, MAX_PULL) - 36}px)`,
        transition: pull === 0 || refreshing ? 'transform 0.3s ease-out, opacity 0.3s ease-out' : undefined,
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        className={refreshing ? 'animate-spin' : ''}
        style={refreshing ? undefined : { transform: `rotate(${ready ? 180 : 0}deg)`, transition: 'transform 0.2s ease-out' }}
      >
        {refreshing ? (
          <path
            d="M20 12a8 8 0 1 1-2.34-5.66"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="text-rust"
          />
        ) : (
          <path
            d="M12 4v13m0 0-5-5m5 5 5-5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-rust"
          />
        )}
      </svg>
    </div>
  );
}
