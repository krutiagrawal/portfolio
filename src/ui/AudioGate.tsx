'use client';

import { useEffect, useState } from 'react';
import { useExperience } from '@/state/experienceStore';
import { audioEngine } from '@/audio/audioEngine';

/**
 * The opening. A quiet, on-theme sound-choice splash that also serves as the
 * browser gesture required to unlock audio. Either choice begins the experience.
 */
export function AudioGate() {
  const phase = useExperience((s) => s.phase);
  const chooseAudio = useExperience((s) => s.chooseAudio);
  const [leaving, setLeaving] = useState(false);

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 350);
    return () => clearTimeout(t);
  }, []);

  if (phase !== 'GATE') return null;

  const begin = (withSound: boolean) => {
    audioEngine.unlock(); // must happen inside the gesture
    setLeaving(true);
    setTimeout(() => chooseAudio(withSound), 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void transition-opacity duration-700"
      style={{ opacity: leaving ? 0 : 1 }}
    >
      <div
        className="flex flex-col items-center transition-all duration-[1200ms]"
        style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(8px)' }}
      >
        <p className="mb-2 font-mono text-[0.65rem] uppercase tracking-widest2 text-signal/40">
          Kruti Agrawal
        </p>
        <h1 className="mb-10 text-center font-sans text-sm font-light tracking-[0.25em] text-signal/70">
          THIS EXPERIENCE HAS SOUND
        </h1>

        <div className="flex items-center gap-4">
          <GateButton label="Enter with Sound" primary onClick={() => begin(true)} />
          <GateButton label="Continue Muted" onClick={() => begin(false)} />
        </div>

        <p className="mt-12 font-mono text-[0.6rem] tracking-widest text-signal/25">
          headphones recommended
        </p>
      </div>
    </div>
  );
}

function GateButton({
  label,
  onClick,
  primary,
}: {
  label: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'group relative overflow-hidden rounded-full border px-7 py-3 font-mono text-[0.7rem] tracking-widest transition-all duration-500',
        primary
          ? 'border-portal/40 text-signal hover:border-portal/90'
          : 'border-signal/15 text-signal/55 hover:border-signal/40 hover:text-signal/80',
      ].join(' ')}
    >
      <span
        className={[
          'absolute inset-0 -z-10 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100',
          primary ? 'bg-portal/20' : 'bg-signal/5',
        ].join(' ')}
      />
      {label}
    </button>
  );
}
