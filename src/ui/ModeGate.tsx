'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Audiowide, Yatra_One } from 'next/font/google';
import { audioEngine } from '@/audio/audioEngine';

type Mode = 'immersive' | 'simple';

const audiowide = Audiowide({ subsets: ['latin'], weight: '400', display: 'swap' });
const yatra = Yatra_One({ subsets: ['devanagari', 'latin'], weight: '400', display: 'swap' });

/** Live miniature of the Simple masthead: fixed rules and tagline, only the name swaps (as on the real page). */
function MastheadPreview({ hindi }: { hindi: boolean }) {
  const rule = (
    <div>
      <div style={{ height: 3, background: '#b5502b' }} />
      <div style={{ height: 1, marginTop: 2, background: 'rgba(181,80,43,0.55)' }} />
    </div>
  );
  return (
    <div className="flex h-full w-full flex-col justify-center px-[4%]" style={{ containerType: 'inline-size' }}>
      {rule}
      <div className="relative" style={{ height: '23cqw' }}>
        <span
          className={`${audiowide.className} absolute inset-0 flex items-center justify-center whitespace-nowrap uppercase`}
          style={{ color: '#b5502b', fontSize: '9.6cqw', opacity: hindi ? 0 : 1, transform: `translateY(${hindi ? -10 : 0}px)`, transition: 'opacity 500ms, transform 500ms' }}
        >
          Kruti Agrawal
        </span>
        <span
          className={`${yatra.className} absolute inset-0 flex items-center justify-center whitespace-nowrap`}
          style={{ color: '#b5502b', fontSize: '15cqw', opacity: hindi ? 1 : 0, transform: `translateY(${hindi ? 0 : 10}px)`, transition: 'opacity 500ms, transform 500ms' }}
        >
          कृति अग्रवाल
        </span>
      </div>
      {rule}
      <p className="mt-[2.2cqw] text-center font-mono uppercase" style={{ fontSize: '1.45cqw', letterSpacing: '0.32em', color: 'rgba(46,28,16,0.7)' }}>
        AI Developer · Machine Learning &amp; Applied Systems
      </p>
    </div>
  );
}

/**
 * The first screen: the viewport is split in two, one half per portfolio, each showing a real
 * glimpse of what is behind it. Hovering a half widens it. Immersive unlocks audio synchronously
 * inside the click (the only gesture we get) before navigating away.
 */
export function ModeGate() {
  const router = useRouter();
  const [leaving, setLeaving] = useState<Mode | null>(null);
  const [hover, setHover] = useState<Mode | null>(null);
  const [visible, setVisible] = useState(false);
  const [tick, setTick] = useState(0); // slow crossfade of the room preview
  const [nameTick, setNameTick] = useState(0); // same 2 s English/Hindi swap as the real masthead

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 250);
    const i = setInterval(() => setTick((n) => n + 1), 3600);
    const j = setInterval(() => setNameTick((n) => n + 1), 2000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
      clearInterval(j);
    };
  }, []);

  const enter = (mode: Mode) => {
    if (mode === 'immersive') audioEngine.unlock(); // must happen inside the gesture
    setLeaving(mode);
    setTimeout(() => router.push(mode === 'immersive' ? '/immersive' : '/simple'), 700);
  };

  const flex = (m: Mode) => (hover === m ? 1.35 : hover ? 0.8 : 1);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-void transition-opacity duration-700 md:flex-row"
      style={{ opacity: leaving ? 0 : 1 }}
    >
      <Half
        mode="immersive"
        eyebrow="01 / Immersive"
        title="Step into the room"
        blurb="A cozy 3D bedroom that changes with the seasons. Click the computer for my projects, play the record, or control it all with your hand (on desktop)."
        cta="Enter the room"
        note="Works on phones too, best on a big screen. Sound on, headphones welcome."
        tone="#F2C27A"
        flex={flex('immersive')}
        visible={visible}
        onHover={setHover}
        onPick={enter}
        shots={['/preview/room-autumn.jpg', '/preview/room-winter.jpg']}
        tick={tick}
        imgClass="object-cover"
        inset="inset-0"
        bg="linear-gradient(135deg,#f3d9a4,#d99a4e)"
        dark={false}
      />
      <div className="relative z-10 hidden w-px bg-white/10 md:block">
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/15 bg-void/80 px-4 py-2 font-mono text-[0.6rem] uppercase tracking-widest2 text-signal/60 backdrop-blur">
          choose a side
        </span>
      </div>
      <Half
        mode="simple"
        eyebrow="02 / Simple"
        title="Just read the work"
        blurb="A clean, fast, editorial portfolio. About, featured projects, experience, education and skills, with no sound and no wait."
        cta="Read the portfolio"
        note="Works everywhere, including your phone."
        tone="#B5502B"
        flex={flex('simple')}
        visible={visible}
        onHover={setHover}
        onPick={enter}
        shots={[]}
        tick={0}
        preview={<MastheadPreview hindi={nameTick % 2 === 1} />}
        imgClass="object-contain"
        inset="inset-x-0 top-[6%] h-[34%] md:top-[9%] md:h-[46%]"
        bg="#f3e6d1"
        dark={false}
        light
      />
      <p className="pointer-events-none absolute left-1/2 top-5 z-20 -translate-x-1/2 rounded-full bg-void/70 px-4 py-1.5 font-mono text-[0.62rem] uppercase tracking-widest2 text-white/85 backdrop-blur">
        Kruti Agrawal
      </p>
    </div>
  );
}

function Half({
  mode,
  eyebrow,
  title,
  blurb,
  cta,
  note,
  tone,
  flex,
  visible,
  onHover,
  onPick,
  shots,
  tick,
  imgClass,
  inset,
  bg,
  dark,
  light = false,
  preview,
}: {
  mode: Mode;
  eyebrow: string;
  title: string;
  blurb: string;
  cta: string;
  note: string;
  tone: string;
  flex: number;
  visible: boolean;
  onHover: (m: Mode | null) => void;
  onPick: (m: Mode) => void;
  shots: string[];
  tick: number;
  imgClass: string;
  inset: string;
  bg: string;
  dark: boolean;
  light?: boolean;
  preview?: ReactNode;
}) {
  const active = tick % Math.max(1, shots.length);
  return (
    <button
      onClick={() => onPick(mode)}
      onMouseEnter={() => onHover(mode)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(mode)}
      onBlur={() => onHover(null)}
      className="group relative flex min-h-0 min-w-0 flex-1 items-end overflow-hidden text-left outline-none transition-[flex-grow] duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)]"
      style={{ flexGrow: flex, background: bg, opacity: visible ? 1 : 0, transition: 'flex-grow 900ms cubic-bezier(.2,.7,.2,1), opacity 1000ms' }}
      aria-label={`${title}. ${cta}`}
    >
      {preview ? (
        <div className={`absolute ${inset}`}>{preview}</div>
      ) : (
        shots.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            className={`absolute ${inset} h-full w-full transition-[opacity,transform] duration-[1600ms] ease-out group-hover:scale-[1.06] ${imgClass}`}
            style={{ opacity: i === active ? 1 : 0, transform: 'scale(1.015)' }}
          />
        ))
      )}
      {/* legibility scrim */}
      <div
        className="absolute inset-0"
        style={{
          background: light
            ? 'linear-gradient(0deg, rgba(243,230,209,0.98) 0%, rgba(243,230,209,0.9) 42%, rgba(243,230,209,0) 74%)'
            : dark
            ? 'linear-gradient(0deg, rgba(20,13,8,0.96) 0%, rgba(20,13,8,0.7) 42%, rgba(20,13,8,0) 72%)'
            : 'linear-gradient(0deg, rgba(45,24,6,0.94) 0%, rgba(45,24,6,0.72) 40%, rgba(45,24,6,0.1) 72%)',
        }}
      />
      <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ boxShadow: `inset 0 0 0 2px ${tone}` }} />

      <div className="relative z-10 w-full max-w-xl px-6 pb-7 pt-16 md:px-12 md:pb-14 md:pt-24">
        <p className="mb-2 font-mono text-[0.68rem] md:mb-3 uppercase tracking-widest2" style={{ color: tone }}>
          {eyebrow}
        </p>
        <h2 className="mb-2 font-sans text-2xl font-semibold leading-tight md:mb-3 md:text-5xl" style={{ color: light ? '#2e1c10' : '#fff' }}>{title}</h2>
        <p className="mb-6 hidden max-w-md font-sans text-sm font-light leading-relaxed md:block md:text-[0.95rem]" style={{ color: light ? 'rgba(46,28,16,0.75)' : 'rgba(255,255,255,0.75)' }}>{blurb}</p>
        <span
          className="inline-flex items-center gap-3 rounded-full border px-6 py-3 font-mono text-xs uppercase tracking-widest backdrop-blur transition-all duration-300 group-hover:gap-5"
          style={{ color: light ? '#2e1c10' : '#fff', borderColor: `${tone}aa`, background: `${tone}26` }}
        >
          {cta}
          <span aria-hidden>→</span>
        </span>
        <p className="mt-4 hidden font-mono text-[0.6rem] tracking-widest md:block" style={{ color: light ? 'rgba(46,28,16,0.5)' : 'rgba(255,255,255,0.45)' }}>{note}</p>
      </div>
    </button>
  );
}
