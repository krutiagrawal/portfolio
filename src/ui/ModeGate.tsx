'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { audioEngine } from '@/audio/audioEngine';

/**
 * The first screen. Replaces the old sound-choice splash: the visitor now
 * picks which portfolio to enter. Immersive unlocks audio synchronously
 * inside this click (the only gesture we get) before navigating away.
 */
export function ModeGate() {
  const router = useRouter();
  const [leaving, setLeaving] = useState<'immersive' | 'simple' | null>(null);

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 350);
    return () => clearTimeout(t);
  }, []);

  const enter = (mode: 'immersive' | 'simple') => {
    if (mode === 'immersive') audioEngine.unlock(); // must happen inside the gesture
    setLeaving(mode);
    setTimeout(() => router.push(mode === 'immersive' ? '/immersive' : '/simple'), 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void px-6 transition-opacity duration-700"
      style={{ opacity: leaving ? 0 : 1 }}
    >
      <div
        className="flex w-full max-w-3xl flex-col items-center transition-all duration-[1200ms]"
        style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(8px)' }}
      >
        <p className="mb-2 font-mono text-[0.65rem] uppercase tracking-widest2 text-signal/40">
          Kruti Agrawal
        </p>
        <h1 className="mb-12 text-center font-sans text-sm font-light tracking-[0.25em] text-signal/70">
          CHOOSE HOW YOU'D LIKE TO EXPLORE
        </h1>

        <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
          <ModeCard
            title="Immersive Portfolio"
            description="A cinematic, sound-on 3D experience. Best on desktop, headphones welcome."
            accent="portal"
            onClick={() => enter('immersive')}
          />
          <ModeCard
            title="Simple Portfolio"
            description="A clean, fast, editorial read of the work — no sound, no wait."
            accent="rust"
            onClick={() => enter('simple')}
          />
        </div>

        <p className="mt-12 font-mono text-[0.6rem] tracking-widest text-signal/25">
          you can always come back and choose again
        </p>
      </div>
    </div>
  );
}

function ModeCard({
  title,
  description,
  accent,
  onClick,
}: {
  title: string;
  description: string;
  accent: 'portal' | 'rust';
  onClick: () => void;
}) {
  const isPortal = accent === 'portal';
  return (
    <button
      onClick={onClick}
      className={[
        'group relative flex flex-col items-start overflow-hidden rounded-2xl border px-7 py-8 text-left transition-all duration-500',
        isPortal
          ? 'border-portal/25 hover:border-portal/70'
          : 'border-rust/30 hover:border-rust/80',
      ].join(' ')}
    >
      {/* preview swatch hinting at the aesthetic on the other side */}
      <div
        className={[
          'mb-6 h-16 w-full rounded-lg opacity-70 transition-opacity duration-500 group-hover:opacity-100',
          isPortal ? 'bg-gradient-to-br from-portal/25 via-void to-void' : 'bg-gradient-to-br from-beige via-rust/40 to-brown',
        ].join(' ')}
      />
      <span
        className={[
          'absolute inset-0 -z-10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100',
          isPortal ? 'bg-portal/10' : 'bg-rust/10',
        ].join(' ')}
      />
      <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-signal">{title}</h2>
      <p className="font-sans text-[0.8rem] font-light leading-relaxed text-signal/50">
        {description}
      </p>
    </button>
  );
}
