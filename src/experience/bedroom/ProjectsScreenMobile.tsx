'use client';

import { useState } from 'react';
import { PROJECTS } from '@/data/projects';

const ACCENTS = ['#5CC8FF', '#7BE3A6', '#FFB347', '#C79BFF', '#FF8FA3'];
const MONO = 'var(--font-mono), ui-monospace, monospace';

const css = `
@keyframes pm-in { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
.pm-scroll { scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.pm-scroll::-webkit-scrollbar { display: none }
.pm-btn { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
`;

/**
 * Phone / small-screen version of ProjectsScreen: the same projects, but as a
 * full-screen vertical page instead of a 1280x800 monitor image. Used in place
 * of the in-world monitor UI when the screen is too small to read it.
 */
export function ProjectsScreenMobile({ onClose }: { onClose: () => void }) {
  const [sel, setSel] = useState(0);
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState<'screens' | 'video'>('screens');
  const [chapter, setChapter] = useState(0);
  const p = PROJECTS[sel];
  const accent = ACCENTS[sel % ACCENTS.length];
  const n = p.images.length;
  const phone = p.frame === 'phone';
  const chapters = p.videos ?? (p.video ? [{ title: 'Walkthrough', src: p.video }] : []);
  const videoSrc = chapters[Math.min(chapter, chapters.length - 1)]?.src;

  const pick = (i: number) => {
    setSel(i);
    setShot(0);
    setTab('screens');
    setChapter(0);
  };

  const pill = (on: boolean): React.CSSProperties => ({
    flex: 'none',
    whiteSpace: 'nowrap',
    padding: '10px 16px',
    minHeight: 40,
    borderRadius: 99,
    fontSize: 13,
    border: `1px solid ${on ? accent : 'rgba(255,255,255,0.16)'}`,
    background: on ? `${accent}26` : 'rgba(255,255,255,0.04)',
    color: on ? '#fff' : 'rgba(230,238,248,0.72)',
  });

  return (
    <div
      className="pointer-events-auto"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        background: '#070d16',
        color: '#e6eef8',
        fontFamily: MONO,
        animation: 'pm-in 350ms ease-out both',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <style>{css}</style>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(520px 320px at 80% 12%, ${accent}2e, transparent 65%)`, transition: 'background .6s' }} />

      {/* top bar: back + project switcher */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 62px 12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
        <button className="pm-btn" onClick={onClose} aria-label="Back to the room" style={{ ...pill(false), padding: '10px 14px' }}>
          ←
        </button>
        <div className="pm-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1, minWidth: 0 }}>
          {PROJECTS.map((pr, i) => (
            <button key={pr.id} className="pm-btn" onClick={() => pick(i)} style={pill(i === sel)}>
              <span style={{ color: ACCENTS[i % ACCENTS.length], marginRight: 7 }}>{String(i + 1).padStart(2, '0')}</span>
              {pr.pill}
            </button>
          ))}
        </div>
      </div>

      {/* body */}
      <div key={p.id} className="pm-scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 18px 32px', animation: 'pm-in 400ms ease-out both' }}>
        <div style={{ fontSize: 12, letterSpacing: 3, color: accent }}>
          PROJECT {String(sel + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}
        </div>
        <h2 style={{ margin: '10px 0 12px', fontSize: 34, lineHeight: 1.05, fontWeight: 800, letterSpacing: -1, color: '#fff', fontFamily: 'var(--font-sans), system-ui, sans-serif' }}>{p.name}</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          <span style={{ padding: '5px 12px', borderRadius: 99, background: `${accent}22`, color: accent, fontSize: 12 }}>{p.role}</span>
          <span style={{ padding: '5px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.07)', fontSize: 12 }}>{p.year}</span>
          <span style={{ padding: '5px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.07)', fontSize: 12 }}>{phone ? 'Mobile app' : 'Web app'}</span>
        </div>

        {/* media */}
        {chapters.length > 0 && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {(['screens', 'video'] as const).map((t) => (
              <button key={t} className="pm-btn" onClick={() => setTab(t)} style={{ ...pill(tab === t), padding: '8px 14px', minHeight: 36, fontSize: 12 }}>
                {t === 'screens' ? `Screens · ${n}` : `Walkthrough ▶${chapters.length > 1 ? ` · ${chapters.length}` : ''}`}
              </button>
            ))}
          </div>
        )}

        <div style={{ borderRadius: 14, overflow: 'hidden', background: '#10161f', border: '1px solid rgba(255,255,255,0.14)', boxShadow: `0 20px 50px ${accent}26`, ...(phone ? { maxWidth: 240, margin: '0 auto' } : null) }}>
          <div style={{ background: '#f4e9dc', aspectRatio: phone ? '9 / 19.5' : '16 / 10', position: 'relative' }}>
            {tab === 'video' && videoSrc ? (
              <video key={videoSrc} src={videoSrc} autoPlay muted loop={chapters.length === 1} playsInline controls preload="metadata" onEnded={() => setChapter((c) => (c + 1 < chapters.length ? c + 1 : c))} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={shot} src={p.images[shot]} alt={p.captions?.[shot] ?? p.name} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
            )}
          </div>
        </div>

        {tab === 'video' && chapters.length > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
            {chapters.map((c, i) => (
              <button key={c.src} className="pm-btn" onClick={() => setChapter(i)} style={{ ...pill(i === chapter), padding: '7px 12px', minHeight: 34, fontSize: 12 }}>
                <span style={{ color: accent, marginRight: 6 }}>{String(i + 1).padStart(2, '0')}</span>
                {c.title}
              </button>
            ))}
          </div>
        )}

        {tab === 'screens' && n > 1 && (
          <div className="pm-scroll" style={{ display: 'flex', gap: 10, marginTop: 12, overflowX: 'auto' }}>
            {p.images.map((src, i) => (
              <button key={src} className="pm-btn" onClick={() => setShot(i)} aria-label={`Screenshot ${i + 1}`} style={{ flex: 'none', width: 72, height: 48, padding: 0, overflow: 'hidden', borderRadius: 9, border: `2px solid ${i === shot ? accent : 'rgba(255,255,255,0.14)'}`, opacity: i === shot ? 1 : 0.55, background: '#f4e9dc' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </button>
            ))}
          </div>
        )}
        {tab === 'screens' && p.captions?.[shot] && <p style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.5, opacity: 0.65 }}>{p.captions[shot]}</p>}

        {/* story */}
        <p style={{ margin: '22px 0 16px', fontSize: 15, lineHeight: 1.7, color: 'rgba(230,238,248,0.85)' }}>{p.description}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {p.tech.map((t) => (
            <span key={t} style={{ fontSize: 12, padding: '6px 11px', borderRadius: 8, border: '1px dashed rgba(255,255,255,0.22)', color: '#FFB347' }}>
              {t}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 26 }}>
          <button className="pm-btn" onClick={() => pick((sel + PROJECTS.length - 1) % PROJECTS.length)} style={{ ...pill(false), flex: 1 }}>
            ← Previous
          </button>
          <button className="pm-btn" onClick={() => pick((sel + 1) % PROJECTS.length)} style={{ ...pill(false), flex: 1 }}>
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
