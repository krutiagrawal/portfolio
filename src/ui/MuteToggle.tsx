'use client';

import { useExperience } from '@/state/experienceStore';

/** Small, always-available sound toggle once the experience has begun. */
export function MuteToggle() {
  const phase = useExperience((s) => s.phase);
  const muted = useExperience((s) => s.muted);
  const toggleMute = useExperience((s) => s.toggleMute);

  if (phase === 'GATE') return null;

  return (
    <button
      onClick={toggleMute}
      aria-label={muted ? 'Unmute' : 'Mute'}
      className="fixed right-5 top-5 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-signal/10 bg-black/30 text-signal/50 backdrop-blur-sm transition-all duration-300 hover:border-signal/30 hover:text-signal/90"
    >
      {muted ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
          <path d="M17 9l4 6M21 9l-4 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
          <path d="M16 8.5a5 5 0 010 7M18.5 6a8 8 0 010 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
