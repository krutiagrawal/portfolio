'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, Briefcase, ChevronRight, ExternalLink, GraduationCap, Mail, Terminal, User, X } from 'lucide-react';
import { FaGithub, FaLinkedinIn } from 'react-icons/fa';
import { useBedroom, type BedroomView } from '@/state/bedroomStore';
import { useGesture } from '@/state/gestureStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';
import { ABOUT, CONTACT, EDUCATION, EDUCATION_COLORS, EXPERIENCE } from '@/data/profile';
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
  { view: 'about', label: 'About', Icon: User },
  { view: 'education', label: 'Education', Icon: GraduationCap },
  { view: 'experience', label: 'Experience', Icon: Briefcase },
  { view: 'skills', label: 'Skills', Icon: Terminal },
  { view: 'contact', label: 'Contact', Icon: Mail },
];

/**
 * Quick access to the three profile sections without hunting for the objects:
 * each button flies the camera to the bookshelf, corkboard or monitor. A row at
 * the top on wide screens; a column of icon buttons down the right on phones.
 */
export function RoomMenu() {
  const view = useBedroom((s) => s.view);
  const setView = useBedroom((s) => s.setView);
  const { layout } = useScreenInfo();
  const column = layout.menu === 'column';
  const labels = layout.menu === 'full';

  return (
    <nav
      aria-label="Sections"
      className="pointer-events-auto"
      style={{
        position: 'absolute',
        top: column ? 64 : 24,
        right: column ? 14 : labels ? 84 : 68,
        display: 'flex',
        flexDirection: column ? 'column' : 'row',
        gap: column ? 10 : 8,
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
              height: column ? 42 : 40,
              width: labels ? undefined : column ? 42 : 40,
              padding: labels ? '0 13px' : 0,
              fontSize: 13,
              letterSpacing: 0.3,
              background: on ? 'var(--s-accent)' : glass.background,
              color: on ? '#2a1a0c' : 'var(--s-text)',
              boxShadow: on ? '0 4px 18px rgba(0,0,0,0.22)' : undefined,
            }}
          >
            <Icon size={17} strokeWidth={1.9} aria-hidden />
            {labels && label}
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
export function BackButton({ touch }: { touch: boolean }) {
  const setView = useBedroom((s) => s.setView);
  const { layout, width } = useScreenInfo();
  // big only where there is room: the icon menu row would otherwise sit under it
  const hands = useGesture((s) => s.status === 'ready') && width >= 900;
  return (
    <button
      className="pointer-events-auto"
      onClick={() => setView('room')}
      aria-label="Back to the room"
      style={{
        ...glass,
        position: 'absolute',
        ...(layout.sheet ? { left: 14, top: 124 } : width >= 900 ? { left: '50%', top: 16, transform: 'translateX(-50%)' } : { left: 156, top: 16 }),
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        cursor: 'pointer',
        borderRadius: 999,
        height: hands ? 72 : 56,
        padding: layout.sheet ? '0 20px 0 16px' : hands ? '0 32px 0 24px' : '0 26px 0 20px',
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
function Card({ narrow, Icon, kicker, title, summary, children, tall }: { narrow: boolean; Icon: typeof Briefcase; kicker: string; title: string; summary: string; children: ReactNode; tall?: boolean }) {
  const setView = useBedroom((s) => s.setView);
  const [shown, setShown] = useState(false);
  // let the camera arrive first, then bring the card in
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 650);
    return () => clearTimeout(t);
  }, []);

  const { layout, height } = useScreenInfo();
  // short screens (landscape phones, small phones) get a tighter header so the content gets the room
  const shortPhone = narrow && height < 700;
  const place: CSSProperties = narrow
    ? { left: 10, right: 10, bottom: 10, height: tall ? '62dvh' : shortPhone ? '54dvh' : '46dvh' }
    : { right: layout.side, top: layout.top, bottom: layout.bottom, width: layout.panelW };
  const dense = (layout.dense && !narrow) || shortPhone;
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
      <header style={{ display: 'flex', alignItems: 'center', gap: dense ? 10 : 14, padding: dense ? '10px 12px 6px' : narrow ? '14px 14px 10px' : '20px 20px 14px' }}>
        <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: narrow || dense ? 38 : 46, height: narrow || dense ? 38 : 46, flexShrink: 0, borderRadius: 14, background: 'var(--s-accent)', color: '#2a1a0c', boxShadow: '0 6px 18px rgba(0,0,0,0.22)' }}>
          <Icon size={narrow || dense ? 19 : 23} strokeWidth={1.8} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...chipLabel, fontSize: 10, letterSpacing: 3, opacity: 0.6 }}>{kicker}</div>
          <h2 style={{ margin: '2px 0 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: narrow || dense ? 22 : 28, lineHeight: 1.1 }}>{title}</h2>
          {!dense && <div style={{ fontSize: 12, opacity: 0.68, marginTop: 3 }}>{summary}</div>}
        </div>
        <button
          onClick={() => setView('room')}
          aria-label="Back to the room"
          title="Close"
          style={{ ...glass, cursor: 'pointer', display: 'grid', placeItems: 'center', width: dense ? 40 : 46, height: dense ? 40 : 46, flexShrink: 0, borderRadius: 999 }}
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
          padding: narrow ? '4px 14px 22px' : dense ? '4px 12px 18px' : '6px 20px 26px',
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

const fieldStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '11px 13px',
  borderRadius: 12,
  border: '1px solid var(--s-border)',
  background: 'rgba(255,255,255,0.1)',
  color: 'var(--s-text)',
  font: 'inherit',
  fontSize: 14,
  outline: 'none',
};

type SendStatus = 'idle' | 'sending' | 'sent' | 'error';

/** The same /api/contact the simple page uses (honeypot, rate limit and all), styled for the room. */
function MessageForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: hidden from people, irresistible to bots
  const [status, setStatus] = useState<SendStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [offerEmail, setOfferEmail] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('sending');
    setError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOfferEmail(res.status === 503); // the server has no mail login: point at plain email instead
        setError(data.error ?? 'Something went wrong. Please try again.');
        setStatus('error');
        return;
      }
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Something went wrong. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div style={{ ...itemBox, padding: '18px 16px' }}>
        <div style={{ fontFamily: SERIF, fontSize: 19, fontWeight: 700 }}>Message sent.</div>
        <div style={{ opacity: 0.78, marginTop: 4 }}>Thanks for reaching out. I&rsquo;ll get back to you soon.</div>
        <button onClick={() => setStatus('idle')} style={{ all: 'unset', cursor: 'pointer', marginTop: 12, color: 'var(--s-accent)', textDecoration: 'underline', textUnderlineOffset: 4 }}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{`.pc-field::placeholder { color: var(--s-text); opacity: 0.45 } .pc-field:focus { border-color: var(--s-accent) !important }`}</style>
      <input className="pc-field" style={fieldStyle} name="name" type="text" required maxLength={100} placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="pc-field" style={fieldStyle} name="email" type="email" required maxLength={200} placeholder="you@example.com" aria-label="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <textarea className="pc-field" style={{ ...fieldStyle, resize: 'none' }} name="message" required maxLength={5000} rows={4} placeholder="What would you like to say?" aria-label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <input name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {error && (
        <p style={{ margin: 0, color: '#ffb4a8' }}>
          {error}
          {offerEmail && (
            <>
              {' '}
              <a href={CONTACT.email.href} style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                {CONTACT.email.value}
              </a>
            </>
          )}
        </p>
      )}
      <button
        type="submit"
        disabled={status === 'sending'}
        style={{ cursor: status === 'sending' ? 'wait' : 'pointer', height: 48, borderRadius: 999, border: 0, background: 'var(--s-accent)', color: '#2a1a0c', font: 'inherit', fontSize: 15, letterSpacing: 0.4, opacity: status === 'sending' ? 0.6 : 1, boxShadow: '0 8px 24px rgba(0,0,0,0.22)' }}
      >
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}

const SOCIALS = [
  { item: CONTACT.email, Icon: Mail },
  { item: CONTACT.linkedin, Icon: FaLinkedinIn },
  { item: CONTACT.github, Icon: FaGithub },
] as const;

export function ContactCard({ narrow }: { narrow: boolean }) {
  return (
    <Card narrow={narrow} tall Icon={Mail} kicker="Get in touch" title="Contact" summary="Email, LinkedIn, GitHub, or send a message">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SOCIALS.map(({ item, Icon }) => (
          <a
            key={item.label}
            href={item.href}
            target={item.href.startsWith('http') ? '_blank' : undefined}
            rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            style={{ ...itemBox, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', color: 'inherit', textDecoration: 'none', cursor: 'pointer' }}
          >
            <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: 'var(--s-accent)', color: '#2a1a0c' }}>
              <Icon size={18} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', ...chipLabel, color: 'var(--s-accent)' }}>{item.label}</span>
              <span style={{ display: 'block', overflowWrap: 'anywhere' }}>{item.value}</span>
            </span>
            <ExternalLink aria-hidden size={16} style={{ flexShrink: 0, opacity: 0.55 }} />
          </a>
        ))}
      </div>
      <div style={{ ...chipLabel, opacity: 0.6, margin: '20px 0 10px' }}>Or send a message</div>
      <MessageForm />
    </Card>
  );
}

export function AboutCard({ narrow }: { narrow: boolean }) {
  return (
    <Card narrow={narrow} tall Icon={User} kicker="Profile" title="About" summary={ABOUT.tagline}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <figure style={{ margin: 0, width: narrow ? 96 : 118, flexShrink: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ABOUT.portrait}
            alt="Portrait of Kruti Agrawal"
            draggable={false}
            style={{ display: 'block', width: '100%', aspectRatio: '1023 / 1537', objectFit: 'cover', borderRadius: 12, border: '1px solid var(--s-border)', boxShadow: '0 8px 22px rgba(0,0,0,0.28)' }}
          />
          <figcaption style={{ marginTop: 6, fontSize: 10.5, letterSpacing: 1, opacity: 0.6 }}>{ABOUT.caption}</figcaption>
        </figure>
        <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          {ABOUT.facts.map(([label, value]) => (
            <div key={label}>
              <dt style={{ ...chipLabel, fontSize: 10, color: 'var(--s-accent)' }}>{label}</dt>
              <dd style={{ margin: '2px 0 0' }}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 18 }}>
        {ABOUT.paragraphs.map((text, i) => (
          <p key={i} style={{ margin: 0, opacity: 0.92 }}>
            {text}
          </p>
        ))}
      </div>
    </Card>
  );
}
