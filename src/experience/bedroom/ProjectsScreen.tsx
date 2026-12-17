'use client';

import { useEffect, useState } from 'react';
import { PROJECTS } from '@/data/projects';
import { useBedroom } from '@/state/bedroomStore';
import { OTHER_PROJECTS } from '@/data/profile';

export const SCREEN_PX_W = 1280;
export const SCREEN_PX_H = 800;

const ACCENTS = ['#5CC8FF', '#7BE3A6', '#FFB347', '#C79BFF', '#FF8FA3'];
const MONO = 'var(--font-mono), ui-monospace, monospace';

const css = `
@keyframes ps-in { from { opacity: 0; transform: translateY(14px) scale(.985) } to { opacity: 1; transform: none } }
@keyframes ps-slide { from { opacity: 0; transform: translateX(26px) } to { opacity: 1; transform: none } }
@keyframes ps-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
.ps-tab, .ps-btn { transition: background .2s, border-color .2s, color .2s, transform .15s; cursor: pointer; font: inherit; color: inherit; }
.ps-tab:hover, .ps-btn:hover { transform: translateY(-1px); }
.ps-scroll::-webkit-scrollbar { width: 0 }
`;

/**
 * The interactive showcase shown on the monitor once the camera has flown in:
 * a project switcher strip, a big device mockup carousel and a story panel for the selected project.
 * Rendered through drei <Html transform>, so it is real DOM (and works with hand-gesture click + scroll).
 */
export function ProjectsScreen() {
  const [sel, setSel] = useState(0);
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState<'screens' | 'video'>('screens');
  const [zoom, setZoom] = useState(false);
  const [chapter, setChapter] = useState(0);
  // the "+ More" tab: the smaller projects, listed in place of the story and device
  const [more, setMore] = useState(false);
  const p = PROJECTS[sel];
  const accent = ACCENTS[sel % ACCENTS.length];
  const phone = p.frame === 'phone';
  const n = p.images.length;
  const chapters = p.videos ?? (p.video ? [{ title: 'Walkthrough', src: p.video }] : []);
  const videoSrc = chapters[Math.min(chapter, chapters.length - 1)]?.src;

  const pick = (i: number) => {
    setMore(false);
    setSel(i);
    setShot(0);
    setTab('screens');
    setZoom(false);
    setChapter(0);
  };

  // gentle auto-advance through the screenshots
  useEffect(() => {
    if (tab !== 'screens' || n < 2 || zoom) return;
    const t = setInterval(() => setShot((s) => (s + 1) % n), 4200);
    return () => clearInterval(t);
  }, [tab, n, sel, shot, zoom]);

  const arrow = (label: string, onClick: () => void) => (
    <button
      className="ps-btn"
      onClick={onClick}
      style={{ width: 46, height: 46, borderRadius: 99, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.06)', fontSize: 20 }}
    >
      {label}
    </button>
  );

  return (
    <div
      style={{
        width: SCREEN_PX_W,
        height: SCREEN_PX_H,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        background: '#070d16',
        color: '#e6eef8',
        fontFamily: MONO,
        borderRadius: 16,
        overflow: 'hidden',
        userSelect: 'none',
        animation: 'ps-in 600ms ease-out both',
      }}
    >
      <style>{css}</style>
      {/* ambient glow + faint grid, tinted by the project accent */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(900px 500px at 78% 38%, ${accent}2e, transparent 62%), radial-gradient(600px 400px at 8% 100%, ${accent}1c, transparent 60%)`, transition: 'background .6s' }} />
      <div style={{ position: 'absolute', inset: 0, opacity: 0.5, backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)', backgroundSize: '44px 44px', maskImage: 'radial-gradient(ellipse at 60% 45%, #000 30%, transparent 78%)' }} />

      {/* title bar + project switcher */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 18, padding: '16px 26px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.03)' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: '#ff6b6b' }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, background: '#ffd166' }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, background: '#6ee7a1' }} />
        </div>
        <div style={{ fontSize: 14, opacity: 0.55, letterSpacing: 1 }}>kruti / selected work</div>
        <button
          className="ps-btn"
          onClick={() => useBedroom.getState().setView('skills')}
          style={{ marginLeft: 'auto', whiteSpace: 'nowrap', padding: '10px 16px', borderRadius: 99, fontSize: 14, border: '1px solid rgba(123,227,166,0.45)', background: 'rgba(123,227,166,0.1)', color: '#7BE3A6' }}
        >
          $ skills ›
        </button>
        <div className="ps-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', maxWidth: 680 }}>
          {PROJECTS.map((pr, i) => {
            const on = i === sel && !more;
            const a = ACCENTS[i % ACCENTS.length];
            return (
              <button
                key={pr.id}
                className="ps-tab"
                onClick={() => pick(i)}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '10px 18px',
                  borderRadius: 99,
                  fontSize: 14,
                  border: `1px solid ${on ? a : 'rgba(255,255,255,0.14)'}`,
                  background: on ? `${a}26` : 'rgba(255,255,255,0.04)',
                  color: on ? '#fff' : 'rgba(230,238,248,0.7)',
                }}
              >
                <span style={{ color: a, marginRight: 8 }}>{String(i + 1).padStart(2, '0')}</span>
                {pr.pill}
              </button>
            );
          })}
          <button
            className="ps-tab"
            onClick={() => setMore(true)}
            style={{
              whiteSpace: 'nowrap',
              padding: '10px 18px',
              borderRadius: 99,
              fontSize: 14,
              border: `1px solid ${more ? '#FFB347' : 'rgba(255,255,255,0.14)'}`,
              background: more ? '#FFB34726' : 'rgba(255,255,255,0.04)',
              color: more ? '#fff' : 'rgba(230,238,248,0.7)',
            }}
          >
            <span style={{ color: '#FFB347', marginRight: 8 }}>+</span>
            More
          </button>
        </div>
      </div>

      {/* body */}
      {more && (
        <div className="ps-scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', padding: '34px 44px', animation: 'ps-slide 500ms ease-out both' }}>
          <div style={{ fontSize: 14, letterSpacing: 4, color: '#FFB347' }}>IN BRIEF</div>
          <div style={{ fontSize: 44, lineHeight: 1.05, fontWeight: 800, margin: '12px 0 26px', color: '#fff', letterSpacing: -1.5, fontFamily: 'var(--font-sans), system-ui, sans-serif' }}>More projects</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
            {OTHER_PROJECTS.map((o) => (
              <div key={o.name} style={{ padding: '20px 22px', borderRadius: 16, borderLeft: '3px solid #FFB347', background: 'rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.2, color: '#fff', fontFamily: 'var(--font-sans), system-ui, sans-serif' }}>{o.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 14 }}>
                  {o.tech.split(', ').map((t) => (
                    <span key={t} style={{ fontSize: 12.5, padding: '4px 10px', borderRadius: 8, border: '1px dashed rgba(255,255,255,0.22)', color: '#FFB347' }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {!more && (
      <div key={p.id} style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', gap: 34, padding: '30px 38px 26px', animation: 'ps-slide 500ms ease-out both' }}>
        {/* story */}
        <div style={{ width: 400, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ fontSize: 14, letterSpacing: 4, color: accent }}>
            PROJECT {String(sel + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}
          </div>
          <div style={{ fontSize: 50, lineHeight: 1.04, fontWeight: 800, margin: '14px 0 16px', color: '#fff', letterSpacing: -1.5, fontFamily: 'var(--font-sans), system-ui, sans-serif' }}>{p.name}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
            <span style={{ padding: '6px 13px', borderRadius: 99, background: `${accent}22`, color: accent, fontSize: 13 }}>{p.role}</span>
            <span style={{ padding: '6px 13px', borderRadius: 99, background: 'rgba(255,255,255,0.07)', fontSize: 13 }}>{p.year}</span>
            <span style={{ padding: '6px 13px', borderRadius: 99, background: 'rgba(255,255,255,0.07)', fontSize: 13 }}>{phone ? 'Mobile app' : 'Web app'}</span>
          </div>
          <div className="ps-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', fontSize: 16, lineHeight: 1.7, color: 'rgba(230,238,248,0.82)' }}>
            {p.description}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: p.tech.length > 10 ? 6 : 8, marginTop: 18 }}>
              {p.tech.map((t) => (
                <span key={t} style={{ fontSize: p.tech.length > 10 ? 12 : 13, padding: p.tech.length > 10 ? '4px 10px' : '6px 12px', borderRadius: 8, border: '1px dashed rgba(255,255,255,0.22)', color: '#FFB347' }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18 }}>
            {arrow('←', () => pick((sel + PROJECTS.length - 1) % PROJECTS.length))}
            {arrow('→', () => pick((sel + 1) % PROJECTS.length))}
            <span style={{ fontSize: 13, opacity: 0.5, marginLeft: 6 }}>next project</span>
          </div>
        </div>

        {/* device showcase */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 0 }}>
          <div style={{ display: 'flex', gap: 10, alignSelf: 'flex-end', marginBottom: 14 }}>
            {(['screens', ...(chapters.length ? ['video'] : [])] as ('screens' | 'video')[]).map((t) => (
              <button
                key={t}
                className="ps-tab"
                onClick={() => setTab(t)}
                style={{
                  padding: '9px 18px',
                  borderRadius: 99,
                  fontSize: 14,
                  border: `1px solid ${tab === t ? accent : 'rgba(255,255,255,0.16)'}`,
                  background: tab === t ? `${accent}26` : 'transparent',
                }}
              >
                {t === 'screens' ? `Screens · ${n}` : `Walkthrough ▶${chapters.length > 1 ? ` · ${chapters.length}` : ''}`}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, minHeight: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            {tab === 'screens' && n > 1 && arrow('‹', () => setShot((shot + n - 1) % n))}
            <div style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {phone ? (
                <div style={{ height: '100%', aspectRatio: '9 / 19.5', maxHeight: 480, borderRadius: 38, padding: 10, background: '#0c0f14', border: '2px solid rgba(255,255,255,0.18)', boxShadow: `0 30px 80px ${accent}33, 0 0 0 6px rgba(255,255,255,0.03)`, animation: 'ps-float 6s ease-in-out infinite' }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: 29, overflow: 'hidden', background: '#f4e9dc' }}>
                    {tab === 'video' && videoSrc ? (
                      <video key={videoSrc} src={videoSrc} autoPlay muted loop={chapters.length === 1} playsInline controls preload="auto" onEnded={() => setChapter((c) => (c + 1 < chapters.length ? c + 1 : c))} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={shot} src={p.images[shot]} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', animation: 'ps-slide 450ms ease-out both' }} />
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ width: '100%', borderRadius: 14, overflow: 'hidden', background: '#10161f', border: '1px solid rgba(255,255,255,0.14)', boxShadow: `0 30px 80px ${accent}33`, animation: 'ps-float 6s ease-in-out infinite' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 13px', background: 'rgba(255,255,255,0.06)' }}>
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: '#ff6b6b' }} />
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: '#ffd166' }} />
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: '#6ee7a1' }} />
                    <span style={{ marginLeft: 10, flex: 1, fontSize: 11, padding: '3px 12px', borderRadius: 6, background: 'rgba(0,0,0,0.3)', opacity: 0.7 }}>{p.id}.app</span>
                  </div>
                  <div style={{ background: '#f4e9dc', aspectRatio: '16 / 10', position: 'relative' }}>
                    {tab === 'video' && videoSrc ? (
                      <video key={videoSrc} src={videoSrc} autoPlay muted loop={chapters.length === 1} playsInline controls preload="auto" onEnded={() => setChapter((c) => (c + 1 < chapters.length ? c + 1 : c))} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={shot} src={p.images[shot]} alt="" draggable={false} onClick={() => setZoom(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block', cursor: 'zoom-in', animation: 'ps-slide 450ms ease-out both' }} />
                    )}
                    {tab === 'screens' && p.captions?.[shot] && (
                      <div key={`c${shot}`} style={{ position: 'absolute', left: 12, right: 12, bottom: 12, padding: '10px 14px', borderRadius: 10, background: 'rgba(7,13,22,0.82)', backdropFilter: 'blur(6px)', color: '#e6eef8', fontSize: 13, lineHeight: 1.35, border: `1px solid ${accent}55`, pointerEvents: 'none', animation: 'ps-in 400ms ease-out both' }}>
                        {p.captions[shot]} <span style={{ opacity: 0.55 }}>· click to enlarge</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {tab === 'screens' && n > 1 && arrow('›', () => setShot((shot + 1) % n))}
          </div>

          {tab === 'video' && chapters.length > 1 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 14, justifyContent: 'center', maxWidth: '100%' }}>
              {chapters.map((c, i) => (
                <button
                  key={c.src}
                  className="ps-tab"
                  onClick={() => setChapter(i)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 99,
                    fontSize: 12,
                    border: `1px solid ${i === chapter ? accent : 'rgba(255,255,255,0.16)'}`,
                    background: i === chapter ? `${accent}30` : 'rgba(255,255,255,0.04)',
                    color: i === chapter ? '#fff' : 'rgba(230,238,248,0.7)',
                  }}
                >
                  <span style={{ color: accent, marginRight: 6 }}>{String(i + 1).padStart(2, '0')}</span>
                  {c.title}
                </button>
              ))}
            </div>
          )}

          {tab === 'screens' && n > 1 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: n > 6 ? 8 : 10, maxWidth: '100%', marginTop: 16 }}>
              {p.images.map((src, i) => (
                <button
                  key={src}
                  className="ps-btn"
                  onClick={() => setShot(i)}
                  style={{ width: n > 6 ? 52 : 70, height: n > 6 ? 34 : 46, padding: 0, overflow: 'hidden', borderRadius: 9, border: `2px solid ${i === shot ? accent : 'rgba(255,255,255,0.14)'}`, opacity: i === shot ? 1 : 0.55, background: '#f4e9dc' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
      {zoom && tab === 'screens' && (
        <div
          onClick={() => setZoom(false)}
          style={{ position: 'absolute', inset: 0, zIndex: 5, background: 'rgba(4,8,14,0.985)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, cursor: 'zoom-out', animation: 'ps-in 300ms ease-out both' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.images[shot]} alt="" draggable={false} style={{ maxWidth: '100%', maxHeight: SCREEN_PX_H - 150, borderRadius: 12, border: `1px solid ${accent}66`, boxShadow: `0 30px 90px ${accent}40` }} />
          <div style={{ fontSize: 16, color: '#fff' }}>{p.captions?.[shot] ?? p.name}</div>
          <div style={{ display: 'flex', gap: 12 }} onClick={(e) => e.stopPropagation()}>
            {arrow('‹', () => setShot((shot + n - 1) % n))}
            <button className="ps-btn" onClick={() => setZoom(false)} style={{ padding: '0 24px', height: 46, borderRadius: 99, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', fontSize: 15 }}>
              Close ✕
            </button>
            {arrow('›', () => setShot((shot + 1) % n))}
          </div>
        </div>
      )}
    </div>
  );
}
