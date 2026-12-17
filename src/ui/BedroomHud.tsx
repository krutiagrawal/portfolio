'use client';

import { useEffect, useState } from 'react';
import { useExperience } from '@/state/experienceStore';
import { useBedroom } from '@/state/bedroomStore';
import { CERTS } from '@/data/certificates';
import { useSeason } from '@/state/seasonStore';
import { useQuality } from '@/state/qualityStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';
import { ProjectsScreenMobile } from '@/experience/bedroom/ProjectsScreenMobile';
import { SkillsTerminal } from '@/experience/bedroom/SkillsTerminal';
import { AboutCard, BackButton, ContactCard, EducationCard, ExperienceCard, RoomMenu } from './ProfilePanels';
import { ABOUT } from '@/data/profile';
import { SERIF, themeVars, useSeasonDef } from './seasonTheme';

const chip: React.CSSProperties = {
  background: 'var(--s-glass)',
  color: 'var(--s-text)',
  border: '1px solid var(--s-border)',
  backdropFilter: 'blur(14px)',
  transition: 'background 0.8s, color 0.8s, border-color 0.8s',
  borderRadius: 999,
  padding: '10px 18px',
  fontSize: 14,
  letterSpacing: 0.3,
};

const HINTS_DESKTOP = [
  ['drag', 'look around'],
  ['computer', 'my projects'],
  ['bookshelf', 'education'],
  ['corkboard', 'experience'],
  ['letter', 'contact'],
  ['frames', 'certificates'],
  ['record player', 'music'],
  ['← →', 'change season'],
];

const HINTS_TOUCH = [
  ['drag', 'look around'],
  ['pinch', 'zoom'],
  ['tap computer', 'my projects'],
  ['tap bookshelf', 'education'],
  ['tap corkboard', 'experience'],
  ['tap letter', 'contact'],
  ['tap frames', 'certificates'],
  ['tap record player', 'music'],
  ['buttons below', 'change season'],
];

/** DOM overlay for the bedroom: intro hint, hover label, back button and the certificate lightbox. */
export function BedroomHud() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  const view = useBedroom((s) => s.view);
  const hover = useBedroom((s) => s.hover);
  const activeCert = useBedroom((s) => s.activeCert);
  const setView = useBedroom((s) => s.setView);
  const openCert = useBedroom((s) => s.openCert);
  const [showHint, setShowHint] = useState(false);
  const [showMobileProjects, setShowMobileProjects] = useState(false);
  const def = useSeasonDef();
  const { touch, compact: smallScreen, width, height, layout } = useScreenInfo();
  const lite = useQuality((s) => s.lite);
  const can3d = useQuality((s) => s.can3d);
  // the lite room has no in-world monitor, so the projects / skills pages always use the full-screen version
  const compact = smallScreen || lite;
  const narrow = width < 640;
  // phones and portrait tablets get the bottom-sheet layout for the info cards
  const sheet = layout.sheet;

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
      if (view === 'room' && e.key === 'ArrowRight') useSeason.getState().step(1);
      if (view === 'room' && e.key === 'ArrowLeft') useSeason.getState().step(-1);
      if (view === 'certificate' && e.key === 'ArrowRight') openCert((activeCert + 1) % CERTS.length);
      if (view === 'certificate' && e.key === 'ArrowLeft') openCert((activeCert + CERTS.length - 1) % CERTS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inRoom, view, activeCert, setView, openCert]);

  useEffect(() => {
    if (view !== 'room') setShowHint(false);
  }, [view]);

  // The phone projects page fades in once the camera has flown to the monitor (same beat as the in-world UI on desktop).
  useEffect(() => {
    if ((view === 'laptop' || view === 'skills') && compact) {
      const t = setTimeout(() => setShowMobileProjects(true), 900);
      return () => clearTimeout(t);
    }
    setShowMobileProjects(false);
  }, [view, compact]);

  if (!inRoom) return null;
  const cert = CERTS[activeCert];
  const hints = touch ? HINTS_TOUCH : HINTS_DESKTOP;

  return (
    <div className="pointer-events-none fixed inset-0 z-30" style={{ ...themeVars(def), fontFamily: 'var(--font-mono), ui-monospace, monospace' }}>
      <div style={{ position: 'absolute', top: narrow ? 18 : 24, left: narrow ? 18 : 28, color: 'var(--s-ink)', opacity: view === 'laptop' || view === 'skills' || view === 'education' || (layout.dense && view !== 'room' && view !== 'certificate') ? 0 : 0.92, transition: 'color 0.8s, opacity 0.4s' }}>
        <div style={{ fontSize: narrow ? 12 : 13, letterSpacing: 3, textTransform: 'uppercase' }}>Kruti Agrawal</div>
        <div style={{ fontSize: 11, opacity: 0.65, marginTop: 4, maxWidth: 230, lineHeight: 1.4 }}>{ABOUT.tagline}</div>
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: narrow ? 20 : 22, marginTop: 10, letterSpacing: 0.5 }}>{def.label}</div>
        {/* A way out for visitors who just want the content: a plain link, not client navigation, so the WebGL scene is torn down cleanly. */}
        <a
          href="/simple"
          style={{
            display: 'inline-block',
            marginTop: 6,
            padding: '8px 0',
            fontSize: 12,
            letterSpacing: 1,
            color: 'var(--s-ink)',
            opacity: 0.75,
            textDecoration: 'underline',
            textUnderlineOffset: 4,
            pointerEvents: view === 'room' ? 'auto' : 'none',
          }}
        >
          Simple version →
        </a>
        {/* the two ways to see the room: the live 3D one, or a pre-rendered one that runs on anything */}
        {(!lite || can3d) && (
          <button
            onClick={() => useQuality.getState().setLite(!lite, 'user')}
            style={{
              display: 'block',
              padding: '6px 0',
              border: 0,
              background: 'none',
              font: 'inherit',
              fontSize: 12,
              letterSpacing: 1,
              color: 'var(--s-ink)',
              opacity: 0.75,
              textDecoration: 'underline',
              textUnderlineOffset: 4,
              cursor: 'pointer',
              pointerEvents: view === 'room' ? 'auto' : 'none',
            }}
          >
            {lite ? 'Full 3D room →' : 'Lite mode →'}
          </button>
        )}
      </div>

      {/* No hover on a touchscreen, and the bottom edge belongs to the season dock there. */}
      {view === 'room' && hover && !touch && (
        <div style={{ position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          <div style={chip}>{hover}</div>
        </div>
      )}

      {view === 'room' && (
        <div
          style={{
            position: 'absolute',
            left: narrow ? 18 : 28,
            // Phones: sit above the season dock instead of underneath it.
            bottom: width < 1100 ? 96 : 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            fontSize: narrow ? 13 : 14,
            letterSpacing: 0.3,
            lineHeight: 1.35,
            color: 'var(--s-ink)',
            opacity: showHint && height >= 480 && !lite ? 0.9 : 0,
            transition: 'opacity 0.8s, color 0.8s',
          }}
        >
          {hints.map(([k, v]) => (
            <div key={k}>
              <span style={{ fontWeight: 700, marginRight: 10 }}>{k}</span>
              <span style={{ opacity: 0.8 }}>{v}</span>
            </div>
          ))}
        </div>
      )}

      {(view === 'room' || view === 'education' || view === 'experience' || view === 'contact' || view === 'about') && <RoomMenu />}
      {view === 'education' && <EducationCard narrow={sheet} />}
      {view === 'experience' && <ExperienceCard narrow={sheet} />}
      {view === 'contact' && <ContactCard narrow={sheet} />}
      {view === 'about' && <AboutCard narrow={sheet} />}

      {(view === 'education' || view === 'experience' || view === 'contact' || view === 'about' || ((view === 'laptop' || view === 'skills') && !compact)) && <BackButton touch={touch} />}

      {view === 'laptop' && compact && showMobileProjects && <ProjectsScreenMobile onClose={() => setView('room')} onSkills={() => setView('skills')} />}
      {view === 'skills' && compact && showMobileProjects && <SkillsTerminal variant="full" onClose={() => setView('room')} />}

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
            padding: '0 12px',
            animation: 'bedroom-screen-in 300ms ease-out both',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cert.src}
            alt={cert.alt}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: narrow ? '92vw' : '82vw', maxHeight: '72dvh', borderRadius: 8, boxShadow: '0 20px 80px rgba(0,0,0,0.6)' }}
          />
          <div style={{ color: '#f4e9dc', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 18 }}>{cert.name}</div>
            <div style={{ fontSize: 13, opacity: 0.6, marginTop: 4 }}>{cert.org}</div>
          </div>
          <div style={{ display: 'flex', gap: 12 }} onClick={(e) => e.stopPropagation()}>
            <button style={{ ...chip, cursor: 'pointer' }} aria-label="Previous certificate" onClick={() => openCert((activeCert + CERTS.length - 1) % CERTS.length)}>
              ←
            </button>
            <button style={{ ...chip, cursor: 'pointer' }} onClick={() => setView('room')}>
              Close{touch ? '' : ' (Esc)'}
            </button>
            <button style={{ ...chip, cursor: 'pointer' }} aria-label="Next certificate" onClick={() => openCert((activeCert + 1) % CERTS.length)}>
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
