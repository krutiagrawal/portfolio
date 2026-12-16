'use client';

import { useEffect, useState } from 'react';
import { useExperience } from '@/state/experienceStore';
import { useBedroom } from '@/state/bedroomStore';
import { CERTS } from '@/data/certificates';

const chip: React.CSSProperties = {
  background: 'rgba(92,52,20,0.78)',
  color: '#fff1d6',
  border: '1px solid rgba(255,225,170,0.4)',
  backdropFilter: 'blur(8px)',
  borderRadius: 999,
  padding: '10px 18px',
  fontSize: 14,
  letterSpacing: 0.3,
};

/** DOM overlay for the bedroom: intro hint, hover label, back button and the certificate lightbox. */
export function BedroomHud() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  const view = useBedroom((s) => s.view);
  const hover = useBedroom((s) => s.hover);
  const activeCert = useBedroom((s) => s.activeCert);
  const setView = useBedroom((s) => s.setView);
  const openCert = useBedroom((s) => s.openCert);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    if (!inRoom) return;
    const t1 = setTimeout(() => setShowHint(true), 1800);
    const t2 = setTimeout(() => setShowHint(false), 9000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [inRoom]);

  useEffect(() => {
    if (!inRoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView('room');
      if (view === 'certificate' && e.key === 'ArrowRight') openCert((activeCert + 1) % CERTS.length);
      if (view === 'certificate' && e.key === 'ArrowLeft') openCert((activeCert + CERTS.length - 1) % CERTS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inRoom, view, activeCert, setView, openCert]);

  useEffect(() => {
    if (view !== 'room') setShowHint(false);
  }, [view]);

  if (!inRoom) return null;
  const cert = CERTS[activeCert];

  return (
    <div className="pointer-events-none fixed inset-0 z-30" style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace' }}>
      <div style={{ position: 'absolute', top: 24, left: 28, color: '#5a3515', opacity: 0.9 }}>
        <div style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase' }}>Kruti Agrawal</div>
        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>developer&apos;s room</div>
      </div>

      {view === 'room' && (
        <div style={{ position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          {hover ? (
            <div style={chip}>{hover}</div>
          ) : (
            <div style={{ ...chip, opacity: showHint ? 1 : 0, transition: 'opacity 0.8s' }}>
              Drag to look around · click the computer for my projects · a frame for certificates · the record player for music
            </div>
          )}
        </div>
      )}

      {view === 'laptop' && (
        <button
          className="pointer-events-auto"
          onClick={() => setView('room')}
          style={{ ...chip, position: 'absolute', top: 24, right: 84, cursor: 'pointer' }}
        >
          ← Back to the room (Esc)
        </button>
      )}

      {view === 'certificate' && (
        <div
          className="pointer-events-auto"
          onClick={() => setView('room')}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(60,34,12,0.82)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            animation: 'bedroom-screen-in 300ms ease-out both',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cert.src}
            alt={cert.alt}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '82vw', maxHeight: '72vh', borderRadius: 8, boxShadow: '0 20px 80px rgba(0,0,0,0.6)' }}
          />
          <div style={{ color: '#f4e9dc', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 18 }}>{cert.name}</div>
            <div style={{ fontSize: 13, opacity: 0.6, marginTop: 4 }}>{cert.org}</div>
          </div>
          <div style={{ display: 'flex', gap: 12 }} onClick={(e) => e.stopPropagation()}>
            <button style={{ ...chip, cursor: 'pointer' }} onClick={() => openCert((activeCert + CERTS.length - 1) % CERTS.length)}>
              ←
            </button>
            <button style={{ ...chip, cursor: 'pointer' }} onClick={() => setView('room')}>
              Close (Esc)
            </button>
            <button style={{ ...chip, cursor: 'pointer' }} onClick={() => openCert((activeCert + 1) % CERTS.length)}>
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
