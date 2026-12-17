'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, Briefcase, ChevronRight, GraduationCap, Terminal, X } from 'lucide-react';
import { useBedroom, type BedroomView } from '@/state/bedroomStore';
import { useGesture } from '@/state/gestureStore';
import { EDUCATION, EDUCATION_COLORS, EXPERIENCE } from '@/data/profile';
import { SERIF } from './seasonTheme';

const glass: CSSProperties = {
  background: 'var(--s-glass)',
  color: 'var(--s-text)',
  border: '1px solid var(--s-border)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  transition: 'background 0.8s, color 0.8s, border-color 0.8s',
};

const ITEMS: { view: BedroomView; label: string; Icon: typeof Briefcase }[] = [
  { view: 'education', label: 'Education', Icon: GraduationCap },
  { view: 'experience', label: 'Experience', Icon: Briefcase },
  { view: 'skills', label: 'Skills', Icon: Terminal },
];

/**
 * Quick access to the three profile sections without hunting for the objects:
 * each button flies the camera to the bookshelf, corkboard or monitor. A row at
 * the top on wide screens; a column of icon buttons down the right on phones.
 */
export function RoomMenu({ narrow }: { narrow: boolean }) {
  const view = useBedroom((s) => s.view);
  const setView = useBedroom((s) => s.setView);

  return (
    <nav
      aria-label="Sections"
      className="pointer-events-auto"
      style={{
        position: 'absolute',
        top: narrow ? 64 : 24,
        right: narrow ? 14 : 84,
        display: 'flex',
        flexDirection: narrow ? 'column' : 'row',
        gap: narrow ? 10 : 8,
      }}
    >
      {ITEMS.map(({ view: v, label, Icon }) => {
        const on = view === v;
        return (
          <button
            key={v}
            onClick={() => setView(on ? 'room' : v)}
            aria-label={label}
            aria-pressed={on}
            title={label}
            style={{
              ...glass,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
              borderRadius: 999,
              height: narrow ? 42 : 40,
              width: narrow ? 42 : undefined,
              padding: narrow ? 0 : '0 16px',
              fontSize: 13,
              letterSpacing: 0.3,
              background: on ? 'var(--s-accent)' : glass.background,
              color: on ? '#fff' : 'var(--s-text)',
              boxShadow: on ? '0 4px 18px rgba(0,0,0,0.22)' : undefined,
            }}
          >
            <Icon size={17} strokeWidth={1.9} aria-hidden />
            {!narrow && label}
          </button>
        );
      })}
    </nav>
  );
}

const chipLabel: CSSProperties = { fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' };

/**
 * A large, always-the-same-place way back to the room, for every focused view
 * (bookshelf, corkboard, monitor). It is deliberately big: a hand-tracked cursor
 * drifts a little, so a small target loses its 0.7s hold-to-click. It sits top-centre
 * because that is the easiest spot to reach with a hand: the cursor is mirrored and
 * trimmed 14% off every edge, so the screen's bottom corners need the hand at the very
 * edge of the camera's view, where tracking drops out. When hand control is on it grows
 * further and says that holding an open palm also works.
 */
export function BackButton({ narrow, touch }: { narrow: boolean; touch: boolean }) {
  const setView = useBedroom((s) => s.setView);
  const hands = useGesture((s) => s.status === 'ready');
  return (
    <button
      className="pointer-events-auto"
      onClick={() => setView('room')}
      aria-label="Back to the room"
      style={{
        ...glass,
        position: 'absolute',
        ...(narrow ? { left: 14, top: 124 } : { left: '50%', top: 16, transform: 'translateX(-50%)' }),
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        cursor: 'pointer',
        borderRadius: 999,
        height: hands ? 72 : 56,
        padding: narrow ? '0 20px 0 16px' : hands ? '0 32px 0 24px' : '0 26px 0 20px',
        fontSize: hands ? 17 : 15,
        letterSpacing: 0.3,
        boxShadow: '0 10px 34px rgba(40,22,8,0.3)',
      }}
    >
      <ArrowLeft size={hands ? 26 : 22} strokeWidth={2.2} aria-hidden />
      <span style={{ textAlign: 'left', lineHeight: 1.25 }}>
        Back to the room
        <span style={{ display: 'block', fontSize: 11.5, opacity: 0.65, letterSpacing: 0.5 }}>{hands ? 'or hold your open palm' : touch ? '' : 'or press Esc'}</span>
      </span>
    </button>
  );
}

/** The card that sits beside the focused object: right side on wide screens, a bottom sheet on phones. */
function Card({ narrow, Icon, kicker, title, summary, children }: { narrow: boolean; Icon: typeof Briefcase; kicker: string; title: string; summary: string; children: ReactNode }) {
  const setView = useBedroom((s) => s.setView);
  const [shown, setShown] = useState(false);
  // let the camera arrive first, then bring the card in
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 650);
    return () => clearTimeout(t);
  }, []);

  const place: CSSProperties = narrow
    ? { left: 10, right: 10, bottom: 10, height: '46dvh' }
    : { right: 28, top: 84, bottom: 100, width: 'min(440px, 36vw)' };
  const fade = 'linear-gradient(to bottom, #000 calc(100% - 26px), transparent)';

  return (
    <section
      className="pointer-events-auto"
      aria-label={title}
      style={{
        ...glass,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.13), rgba(255,255,255,0) 110px), var(--s-glass)',
        position: 'absolute',
        ...place,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 20,
        boxShadow: '0 22px 70px rgba(40,22,8,0.32), inset 0 1px 0 rgba(255,255,255,0.18)',
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : narrow ? 'translateY(24px)' : 'translateX(24px)',
        transition: 'opacity 0.45s ease-out, transform 0.45s ease-out, background 0.8s, color 0.8s, border-color 0.8s',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: narrow ? '14px 14px 10px' : '20px 20px 14px' }}>
        <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: narrow ? 40 : 46, height: narrow ? 40 : 46, flexShrink: 0, borderRadius: 14, background: 'var(--s-accent)', color: '#fff', boxShadow: '0 6px 18px rgba(0,0,0,0.22)' }}>
          <Icon size={narrow ? 20 : 23} strokeWidth={1.8} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...chipLabel, fontSize: 10, letterSpacing: 3, opacity: 0.6 }}>{kicker}</div>
          <h2 style={{ margin: '2px 0 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: narrow ? 24 : 28, lineHeight: 1.1 }}>{title}</h2>
          <div style={{ fontSize: 12, opacity: 0.68, marginTop: 3 }}>{summary}</div>
        </div>
        <button
          onClick={() => setView('room')}
          aria-label="Back to the room"
          title="Close"
          style={{ ...glass, cursor: 'pointer', display: 'grid', placeItems: 'center', width: 46, height: 46, flexShrink: 0, borderRadius: 999 }}
        >
          <X size={20} strokeWidth={2} aria-hidden />
        </button>
      </header>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          padding: narrow ? '4px 14px 22px' : '6px 20px 26px',
          fontSize: 14,
          lineHeight: 1.55,
          WebkitMaskImage: fade,
          maskImage: fade,
        }}
      >
        {children}
      </div>
    </section>
  );
}

/** A vertical rail with a dot per item; `colors` tint the dots (otherwise the accent). */
function Timeline({ colors, children }: { colors?: string[]; children: ReactNode[] }) {
  return (
    <ol style={{ position: 'relative', listStyle: 'none', margin: 0, padding: '0 0 0 26px' }}>
      <span aria-hidden style={{ position: 'absolute', left: 7, top: 16, bottom: 16, width: 2, borderRadius: 2, background: 'var(--s-border)' }} />
      {children.map((child, i) => (
        <li key={i} style={{ position: 'relative', marginBottom: i < children.length - 1 ? 12 : 0 }}>
          <span aria-hidden style={{ position: 'absolute', left: -26, top: 19, width: 16, height: 16, boxSizing: 'border-box', borderRadius: 99, background: colors?.[i] ?? 'var(--s-accent)', border: '3px solid var(--s-glass)', boxShadow: '0 0 0 2px var(--s-border)' }} />
          {child}
        </li>
      ))}
    </ol>
  );
}

const itemBox: CSSProperties = {
  borderRadius: 14,
  border: '1px solid var(--s-border)',
  background: 'rgba(255,255,255,0.07)',
  transition: 'background 0.25s, border-color 0.25s',
};

/** "CGPA 9.74 · Awarded scholarship" -> the grade for a badge, and whatever else is left over. */
function splitNote(note?: string): { grade?: string; rest?: string } {
  if (!note) return {};
  const parts = note.split(' · ');
  const grade = parts.find((x) => /^CGPA/i.test(x))?.replace(/^CGPA\s*/i, '');
  const rest = parts.filter((x) => !/^CGPA/i.test(x)).join(' · ');
  return { grade, rest: rest || undefined };
}

export function EducationCard({ narrow }: { narrow: boolean }) {
  // newest first: the highest degree leads. Colours match the degree books on the shelf.
  const degrees = EDUCATION.map((e, i) => ({ e, i })).reverse();
  const best = Math.max(...EDUCATION.map((e) => parseFloat(splitNote(e.note).grade ?? '0')));
  return (
    <Card narrow={narrow} Icon={GraduationCap} kicker="Academics" title="Education" summary={`${EDUCATION.length} qualifications · best CGPA ${best}`}>
      <Timeline colors={degrees.map(({ i }) => EDUCATION_COLORS[i % EDUCATION_COLORS.length])}>
        {degrees.map(({ e, i }, k) => {
          const color = EDUCATION_COLORS[i % EDUCATION_COLORS.length];
          const { grade, rest } = splitNote(e.note);
          return (
            <article key={e.degree} style={{ ...itemBox, display: 'flex', overflow: 'hidden' }}>
              <div style={{ flex: 1, minWidth: 0, padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ ...chipLabel, color: 'var(--s-accent)' }}>{e.dates}</span>
                  {k === 0 && <span style={{ ...chipLabel, fontSize: 9.5, padding: '2px 8px', borderRadius: 99, background: color, color: '#fff' }}>Latest</span>}
                </div>
                <div style={{ fontFamily: SERIF, fontSize: 18, fontWeight: 700, lineHeight: 1.25, margin: '6px 0 3px' }}>{e.degree}</div>
                <div style={{ opacity: 0.78 }}>{e.org}</div>
                {rest && (
                  <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', marginTop: 9, fontSize: 13, opacity: 0.9 }}>
                    <span aria-hidden style={{ color: 'var(--s-accent)' }}>★</span>
                    <span>{rest}</span>
                  </div>
                )}
              </div>
              {grade && (
                <div style={{ width: 78, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderLeft: '1px solid var(--s-border)', background: `${color}30` }}>
                  <span style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 700, lineHeight: 1 }}>{grade}</span>
                  <span style={{ ...chipLabel, fontSize: 9.5, opacity: 0.7, marginTop: 5 }}>CGPA</span>
                </div>
              )}
            </article>
          );
        })}
      </Timeline>
    </Card>
  );
}

/** "Apr 2025 – Present" / "Feb 2022 – Oct 2022" -> "2022 – present" across all roles. */
function spanOf(dates: string[]): string {
  const years = dates.flatMap((d) => d.match(/\d{4}/g) ?? []).map(Number);
  const to = dates.some((d) => /present/i.test(d)) ? 'present' : Math.max(...years);
  return `${Math.min(...years)} – ${to}`;
}

export function ExperienceCard({ narrow }: { narrow: boolean }) {
  // opens on the note that was tapped on the corkboard
  const [open, setOpen] = useState(() => useBedroom.getState().activeJob);
  const refs = useRef<(HTMLElement | null)[]>([]);

  // keep the opened role in view once its highlights have expanded
  useEffect(() => {
    if (open < 0) return;
    const t = setTimeout(() => refs.current[open]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <Card narrow={narrow} Icon={Briefcase} kicker="Employment history" title="Experience" summary={`${EXPERIENCE.length} roles · ${spanOf(EXPERIENCE.map((j) => j.dates))}`}>
      <Timeline>
        {EXPERIENCE.map((j, i) => {
          const on = open === i;
          const current = /present/i.test(j.dates);
          return (
            <article
              key={j.org}
              ref={(el) => {
                refs.current[i] = el;
              }}
              style={{ ...itemBox, ...(on ? { background: 'rgba(255,255,255,0.12)', borderColor: 'var(--s-accent)' } : null) }}
            >
              <button
                onClick={() => setOpen(on ? -1 : i)}
                aria-expanded={on}
                style={{ all: 'unset', boxSizing: 'border-box', width: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px' }}
              >
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ ...chipLabel, color: 'var(--s-accent)' }}>{j.dates}</span>
                    {current && <span style={{ ...chipLabel, fontSize: 9.5, padding: '2px 8px', borderRadius: 99, background: '#2f7d3b', color: '#fff' }}>Current</span>}
                  </span>
                  <span style={{ display: 'block', fontFamily: SERIF, fontSize: 18, fontWeight: 700, lineHeight: 1.25, margin: '6px 0 2px' }}>{j.title}</span>
                  <span style={{ display: 'block', opacity: 0.78 }}>{j.org}</span>
                  {!on && <span style={{ display: 'block', fontSize: 12, opacity: 0.55, marginTop: 5 }}>{j.bullets.length} highlights · tap to read</span>}
                </span>
                <ChevronRight aria-hidden size={19} style={{ flexShrink: 0, opacity: 0.6, transform: on ? 'rotate(90deg)' : 'none', transition: 'transform 0.25s' }} />
              </button>
              {on && (
                <ul style={{ listStyle: 'none', margin: 0, padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: 11, borderTop: '1px solid var(--s-border)', paddingTop: 13 }}>
                  {j.bullets.map((b) => (
                    <li key={b} style={{ display: 'flex', gap: 10, lineHeight: 1.6, opacity: 0.92 }}>
                      <span aria-hidden style={{ width: 6, height: 6, marginTop: 9, flexShrink: 0, borderRadius: 2, background: 'var(--s-accent)' }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </Timeline>
    </Card>
  );
}
