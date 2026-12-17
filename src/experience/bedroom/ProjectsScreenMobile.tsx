'use client';

import { useRef, useState } from 'react';
import { PROJECTS } from '@/data/projects';
import { OTHER_PROJECTS } from '@/data/profile';

const ACCENTS = ['#5CC8FF', '#7BE3A6', '#FFB347', '#C79BFF', '#FF8FA3'];
const MONO = 'var(--font-mono), ui-monospace, monospace';
const SANS = 'var(--font-sans), system-ui, sans-serif';

const css = `
@keyframes pm-in { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
.pm-scroll { scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.pm-scroll::-webkit-scrollbar { display: none }
.pm-btn { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .15s, background .2s, border-color .2s; }
.pm-btn:active { transform: scale(0.985); }
`;

const mediaCounts = (p: (typeof PROJECTS)[number]) => {
  const chapters = p.videos?.length ?? (p.video ? 1 : 0);
  return [p.images.length ? `${p.images.length} screens` : '', chapters ? (chapters > 1 ? `${chapters} videos` : 'video') : ''].filter(Boolean).join(' · ');
};

/**
 * Phone / small-screen version of ProjectsScreen. Two levels, so it holds up as
 * projects are added: an index listing EVERY project as a stacked card (no
 * horizontal scrolling, nothing hidden off-screen), and a detail page for the
 * one you tap. Used in place of the in-world monitor UI when the screen is too
 * small to read it.
 */
export function ProjectsScreenMobile({ onClose, onSkills }: { onClose: () => void; onSkills?: () => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState<'screens' | 'video'>('screens');
  const [chapter, setChapter] = useState(0);
  const touchX = useRef<number | null>(null);

  const open = (i: number) => {
    setSel(i);
    setShot(0);
    setTab('screens');
    setChapter(0);
  };

  const shell: React.CSSProperties = {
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
  };

  const iconBtn: React.CSSProperties = {
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    padding: '0 16px',
    borderRadius: 99,
    border: '1px solid rgba(255,255,255,0.16)',
    background: 'rgba(255,255,255,0.05)',
    fontSize: 13,
  };

  /* ------------------------------------------------------------------ index */
  if (sel === null) {
    return (
      <div className="pointer-events-auto" style={shell}>
        <style>{css}</style>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(520px 320px at 85% 6%, #5CC8FF26, transparent 65%)' }} />

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 62px 12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
          <button className="pm-btn" onClick={onClose} aria-label="Back to the room" style={{ ...iconBtn, padding: '0 14px' }}>
            ←
          </button>
          <div style={{ fontSize: 12, letterSpacing: 2, opacity: 0.6 }}>kruti / selected work</div>
          {onSkills && (
            <button className="pm-btn" onClick={onSkills} style={{ ...iconBtn, padding: '0 12px', marginLeft: 'auto', fontSize: 12 }}>
              skills ›
            </button>
          )}
        </div>

        <div className="pm-scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '22px 16px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
            <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: -1, color: '#fff', fontFamily: SANS }}>Projects</h2>
            <span style={{ fontSize: 13, opacity: 0.55 }}>{String(PROJECTS.length).padStart(2, '0')} built</span>
          </div>
          <p style={{ margin: '0 0 18px', fontSize: 13, lineHeight: 1.5, opacity: 0.6 }}>Tap a project to see the screens, walkthrough and stack.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {PROJECTS.map((p, i) => {
              const accent = ACCENTS[i % ACCENTS.length];
              const phone = p.frame === 'phone';
              const stack = p.tech.slice(0, 2).join(' · ') + (p.tech.length > 2 ? ` +${p.tech.length - 2}` : '');
              return (
                <button
                  key={p.id}
                  className="pm-btn"
                  onClick={() => open(i)}
                  style={{ display: 'flex', gap: 14, alignItems: 'center', width: '100%', textAlign: 'left', padding: 12, borderRadius: 18, border: `1px solid ${accent}40`, background: `linear-gradient(135deg, ${accent}14, rgba(255,255,255,0.03))` }}
                >
                  <div style={{ flex: 'none', width: 84, height: 84, borderRadius: 12, overflow: 'hidden', background: '#10161f', border: '1px solid rgba(255,255,255,0.12)', display: 'grid', placeItems: 'center' }}>
                    {p.images[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0]} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: phone ? 'top' : 'center top' }} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, letterSpacing: 2.5, color: accent }}>
                      {String(i + 1).padStart(2, '0')} · {phone ? 'MOBILE APP' : 'WEB APP'}
                    </div>
                    <div style={{ margin: '4px 0 4px', fontSize: 19, lineHeight: 1.15, fontWeight: 700, color: '#fff', fontFamily: SANS }}>{p.name}</div>
                    <div style={{ fontSize: 12, opacity: 0.6 }}>
                      {p.role} · {p.year}
                    </div>
                    <div style={{ marginTop: 6, fontSize: 11, color: '#FFB347', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stack}</div>
                    {mediaCounts(p) && <div style={{ marginTop: 3, fontSize: 11, opacity: 0.45 }}>{mediaCounts(p)}</div>}
                  </div>
                  <span aria-hidden style={{ flex: 'none', fontSize: 20, opacity: 0.45, paddingRight: 2 }}>
                    ›
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ margin: '26px 0 10px', fontSize: 11, letterSpacing: 2.5, opacity: 0.55 }}>IN BRIEF · MORE PROJECTS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {OTHER_PROJECTS.map((o) => (
              <div key={o.name} style={{ padding: '12px 14px', borderRadius: 14, borderLeft: '3px solid rgba(255,179,71,0.6)', background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', fontFamily: SANS }}>{o.name}</div>
                <div style={{ marginTop: 5, fontSize: 12, lineHeight: 1.5, color: '#FFB347', opacity: 0.9 }}>{o.tech}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------------------------------------------- detail */
  const p = PROJECTS[sel];
  const accent = ACCENTS[sel % ACCENTS.length];
  const n = p.images.length;
  const phone = p.frame === 'phone';
  const chapters = p.videos ?? (p.video ? [{ title: 'Walkthrough', src: p.video }] : []);
  const videoSrc = chapters[Math.min(chapter, chapters.length - 1)]?.src;
  const step = (d: number) => n > 1 && setShot((s) => (s + d + n) % n);

  const seg = (on: boolean): React.CSSProperties => ({
    flex: 1,
    minHeight: 38,
    borderRadius: 99,
    border: 'none',
    fontSize: 12,
    background: on ? `${accent}30` : 'transparent',
    color: on ? '#fff' : 'rgba(230,238,248,0.65)',
    boxShadow: on ? `inset 0 0 0 1px ${accent}` : 'none',
  });

  const arrow = (dir: -1 | 1): React.CSSProperties => ({
    position: 'absolute',
    top: '50%',
    [dir < 0 ? 'left' : 'right']: 8,
    transform: 'translateY(-50%)',
    width: 40,
    height: 40,
    borderRadius: 99,
    border: '1px solid rgba(255,255,255,0.25)',
    background: 'rgba(7,13,22,0.62)',
    backdropFilter: 'blur(6px)',
    color: '#fff',
    fontSize: 20,
    lineHeight: 1,
  });

  return (
    <div className="pointer-events-auto" style={shell}>
      <style>{css}</style>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(520px 320px at 85% 6%, ${accent}2e, transparent 65%)` }} />

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 62px 12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
        <button className="pm-btn" onClick={() => setSel(null)} style={iconBtn}>
          ← All projects
        </button>
        <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.55 }}>
          {String(sel + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}
        </span>
      </div>

      <div key={p.id} className="pm-scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px 16px 28px', animation: 'pm-in 400ms ease-out both' }}>
        <div style={{ fontSize: 11, letterSpacing: 2.5, color: accent }}>
          {phone ? 'MOBILE APP' : 'WEB APP'} · {p.role.toUpperCase()} · {p.year}
        </div>
        <h2 style={{ margin: '8px 0 16px', fontSize: 32, lineHeight: 1.05, fontWeight: 800, letterSpacing: -1, color: '#fff', fontFamily: SANS }}>{p.name}</h2>

        {/* media */}
        {chapters.length > 0 && n > 0 && (
          <div style={{ display: 'flex', gap: 4, padding: 4, marginBottom: 12, borderRadius: 99, background: 'rgba(255,255,255,0.06)' }}>
            <button className="pm-btn" onClick={() => setTab('screens')} style={seg(tab === 'screens')}>
              Screens · {n}
            </button>
            <button className="pm-btn" onClick={() => setTab('video')} style={seg(tab === 'video')}>
              Walkthrough ▶
            </button>
          </div>
        )}

        <div
          style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#10161f', border: '1px solid rgba(255,255,255,0.14)', boxShadow: `0 20px 50px ${accent}26`, ...(phone ? { maxWidth: 250, margin: '0 auto' } : null) }}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (tab !== 'screens' || touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
          }}
        >
          <div style={{ background: '#f4e9dc', aspectRatio: phone ? '9 / 19.5' : '16 / 10', position: 'relative' }}>
            {tab === 'video' && videoSrc ? (
              <video key={videoSrc} src={videoSrc} autoPlay muted loop={chapters.length === 1} playsInline controls preload="metadata" onEnded={() => setChapter((c) => (c + 1 < chapters.length ? c + 1 : c))} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={shot} src={p.images[shot]} alt={p.captions?.[shot] ?? p.name} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }} />
            )}
          </div>
          {tab === 'screens' && n > 1 && (
            <>
              <button className="pm-btn" aria-label="Previous screenshot" onClick={() => step(-1)} style={arrow(-1)}>
                ‹
              </button>
              <button className="pm-btn" aria-label="Next screenshot" onClick={() => step(1)} style={arrow(1)}>
                ›
              </button>
              <span style={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', padding: '3px 10px', borderRadius: 99, background: 'rgba(7,13,22,0.7)', fontSize: 11 }}>
                {shot + 1} / {n}
              </span>
            </>
          )}
        </div>

        {tab === 'screens' && p.captions?.[shot] && <p style={{ margin: '10px 2px 0', fontSize: 12, lineHeight: 1.5, opacity: 0.65 }}>{p.captions[shot]}</p>}

        {tab === 'video' && chapters.length > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
            {chapters.map((c, i) => (
              <button key={c.src} className="pm-btn" onClick={() => setChapter(i)} style={{ padding: '7px 12px', minHeight: 34, borderRadius: 99, fontSize: 12, border: `1px solid ${i === chapter ? accent : 'rgba(255,255,255,0.16)'}`, background: i === chapter ? `${accent}30` : 'rgba(255,255,255,0.04)', color: i === chapter ? '#fff' : 'rgba(230,238,248,0.7)' }}>
                <span style={{ color: accent, marginRight: 6 }}>{String(i + 1).padStart(2, '0')}</span>
                {c.title}
              </button>
            ))}
          </div>
        )}

        {/* story */}
        <p style={{ margin: '22px 0 20px', fontSize: 15, lineHeight: 1.7, color: 'rgba(230,238,248,0.85)' }}>{p.description}</p>

        <div style={{ fontSize: 11, letterSpacing: 2.5, opacity: 0.5, marginBottom: 10 }}>BUILT WITH</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {p.tech.map((t) => (
            <span key={t} style={{ fontSize: 12, padding: '5px 10px', borderRadius: 8, border: '1px dashed rgba(255,255,255,0.22)', color: '#FFB347' }}>
              {t}
            </span>
          ))}
        </div>

        {PROJECTS.length > 1 && (
          <div style={{ display: 'flex', gap: 10, marginTop: 28 }}>
            <button className="pm-btn" onClick={() => open((sel + PROJECTS.length - 1) % PROJECTS.length)} style={{ ...iconBtn, flex: 1, justifyContent: 'center' }}>
              ← Previous
            </button>
            <button className="pm-btn" onClick={() => open((sel + 1) % PROJECTS.length)} style={{ ...iconBtn, flex: 1, justifyContent: 'center' }}>
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
