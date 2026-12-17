'use client';

import { useEffect, useState } from 'react';
import { useSeason } from '@/state/seasonStore';
import { useBedroom } from '@/state/bedroomStore';
import { useQuality } from '@/state/qualityStore';
import { SEASON_ORDER, SEASONS } from '@/config/seasons';
import { useScreenInfo } from '@/hooks/useScreenInfo';
import { BedroomHud } from '@/ui/BedroomHud';
import { SeasonIcon } from '@/ui/SeasonIcons';
import { themeVars, useSeasonDef } from '@/ui/seasonTheme';
import { LITE_BG, LITE_HOTSPOTS, LITE_IMAGE, type LiteHotspot } from './liteData';

const RATIO = LITE_IMAGE.w / LITE_IMAGE.h;
const MONO = 'var(--font-mono), ui-monospace, monospace';

const css = `
@keyframes lite-ring { 0%, 100% { transform: translate(-50%, -50%) scale(0.85); opacity: 0.95 } 50% { transform: translate(-50%, -50%) scale(1.25); opacity: 0.45 } }
.lite-hot { position: absolute; border: 0; padding: 0; background: transparent; border-radius: 12px; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background .2s, box-shadow .2s; }
.lite-hot:hover, .lite-hot:focus-visible { background: rgba(255,255,255,0.16); box-shadow: 0 0 0 2px var(--s-accent), 0 8px 28px rgba(0,0,0,0.22); outline: none; }
.lite-tip { position: absolute; left: 50%; bottom: calc(100% + 8px); transform: translateX(-50%); white-space: nowrap; padding: 7px 12px; border-radius: 999px; font-size: 13px; letter-spacing: .3px; background: var(--s-glass); color: var(--s-text); border: 1px solid var(--s-border); backdrop-filter: blur(12px); opacity: 0; pointer-events: none; transition: opacity .2s; }
.lite-hot:hover .lite-tip, .lite-hot:focus-visible .lite-tip { opacity: 1 }
.lite-ring { position: absolute; left: 50%; top: 50%; width: 30px; height: 30px; border-radius: 50%; border: 3px solid #ffd98a; box-shadow: 0 0 0 2px rgba(0,0,0,0.18); animation: lite-ring 2.2s ease-in-out infinite; pointer-events: none }
.lite-btn { cursor: pointer; font: inherit; color: inherit; transition: background .25s, transform .15s }
.lite-btn:hover { transform: translateY(-1px) }
`;

const glass = {
  background: 'var(--s-glass)',
  color: 'var(--s-text)',
  border: '1px solid var(--s-border)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
} as const;

/**
 * The lite room: a high-quality render of the real 3D room (one per season, made once with the same
 * scene and camera) with the same clickable objects laid over it. It does no 3D work at all, so it
 * runs the same on any device, and it has no WebGL requirement. Everything the full room opens
 * (education, experience, projects, contact, the certificates) opens here through the very same
 * panels, since those are plain page UI.
 */
export function LiteRoom({ can3d }: { can3d: boolean }) {
  const season = useSeason((s) => s.target);
  const go = useSeason((s) => s.go);
  const step = useSeason((s) => s.step);
  const def = useSeasonDef();
  const view = useBedroom((s) => s.view);
  const { width, height } = useScreenInfo();
  // on a short screen (landscape phone) the season dock would sit over the room's front corner: leave it room
  const pad = height < 600 ? 64 : 0;

  // the current season's picture first; the others arrive in the background so switching is instant
  const [visited, setVisited] = useState<string[]>([season]);
  const [ready, setReady] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setVisited((v) => (v.includes(season) ? v : [...v, season]));
  }, [season]);

  useEffect(() => {
    if (!ready[season]) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;
    const t = setTimeout(() => setVisited(SEASON_ORDER), 1500);
    return () => clearTimeout(t);
  }, [ready, season]);

  const interactive = view === 'room';

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ ...themeVars(def), fontFamily: MONO, background: LITE_BG[season].corner, transition: 'background 0.7s' }}>
      <style>{css}</style>

      {/* the picture, centred and as large as fits */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: `calc(50% - ${pad / 2}px)`,
          width: `min(100vw, calc((100dvh - ${pad}px) * ${RATIO}))`,
          aspectRatio: `${LITE_IMAGE.w} / ${LITE_IMAGE.h}`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* The page colour around it. Each layer is 2.5x the picture and centred on it, with the gradient
            stops placed so the colours match the render exactly where its edges (28% of the way out) and
            corners (40%) fall, then carry on outward: the picture melts into the page, no box. */}
        {visited.map((id) => (
          <div
            key={`bg-${id}`}
            aria-hidden
            style={{
              position: 'absolute',
              inset: '-75%',
              backgroundColor: LITE_BG[id].corner,
              backgroundImage: `radial-gradient(ellipse farthest-corner at 50% 50%, ${LITE_BG[id].edge} 0%, ${LITE_BG[id].edge} 24%, ${LITE_BG[id].corner} 40%, ${LITE_BG[id].corner} 100%)`,
              opacity: id === season ? 1 : 0,
              transition: 'opacity 0.7s',
            }}
          />
        ))}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            WebkitMaskImage: 'linear-gradient(to right, transparent, #000 4%, #000 96%, transparent), linear-gradient(to bottom, transparent, #000 3%, #000 97%, transparent)',
          WebkitMaskComposite: 'source-in',
          maskImage: 'linear-gradient(to right, transparent, #000 4%, #000 96%, transparent), linear-gradient(to bottom, transparent, #000 3%, #000 97%, transparent)',
          maskComposite: 'intersect',
        }}
        >
        {visited.map((id) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={id}
            src={`/lite/${id}.webp`}
            alt={id === season ? `The developer's room in ${SEASONS[season].label.toLowerCase()}` : ''}
            aria-hidden={id !== season}
            decoding="async"
            // @ts-expect-error fetchPriority is valid HTML; this React version's types lag
            fetchpriority={id === season ? 'high' : 'low'}
            draggable={false}
            onLoad={() => setReady((r) => (r[id] ? r : { ...r, [id]: true }))}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', userSelect: 'none', opacity: id === season && ready[id] ? 1 : 0, transition: 'opacity 0.7s' }}
          />
        ))}
        </div>

        {/* what you can open, laid over the objects in the picture */}
        {LITE_HOTSPOTS.map((h) => (
          <Hotspot key={h.id} h={h} on={interactive} />
        ))}
      </div>

      <SeasonDock season={season} go={go} step={step} hidden={!interactive} narrow={width < 640} />
      <Banner can3d={can3d} narrow={width < 640} hidden={!interactive} />

      <BedroomHud />
    </div>
  );
}

function Hotspot({ h, on }: { h: LiteHotspot; on: boolean }) {
  const seen = useBedroom((s) => Boolean(s.seen[h.id]));
  // one marker per area is enough: the three certificate frames share the middle one
  const marker = !seen && (h.cert === undefined || h.cert === 1);

  const open = () => {
    const st = useBedroom.getState();
    st.markSeen(h.id);
    if (h.cert !== undefined) st.openCert(h.cert);
    else if (h.view) st.setView(h.view);
  };

  return (
    <button
      type="button"
      className="lite-hot"
      aria-label={h.label}
      onClick={open}
      tabIndex={on ? 0 : -1}
      style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%`, pointerEvents: on ? 'auto' : 'none' }}
    >
      <span className="lite-tip">{h.label}</span>
      {marker && on && <span className="lite-ring" aria-hidden />}
    </button>
  );
}

function SeasonDock({ season, go, step, hidden, narrow }: { season: string; go: (id: (typeof SEASON_ORDER)[number]) => void; step: (d: 1 | -1) => void; hidden: boolean; narrow: boolean }) {
  return (
    <div
      role="group"
      aria-label="Season"
      style={{
        ...glass,
        position: 'absolute',
        bottom: narrow ? 14 : 20,
        left: narrow ? '50%' : undefined,
        right: narrow ? undefined : 20,
        transform: narrow ? 'translateX(-50%)' : undefined,
        zIndex: 31,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: 5,
        borderRadius: 999,
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'auto',
        transition: 'opacity 0.3s',
      }}
    >
      <button className="lite-btn" aria-label="Previous season" onClick={() => step(-1)} style={navBtn}>
        ‹
      </button>
      {SEASON_ORDER.map((id) => {
        const on = id === season;
        return (
          <button
            key={id}
            className="lite-btn"
            aria-label={SEASONS[id].label}
            aria-pressed={on}
            title={SEASONS[id].label}
            onClick={() => go(id)}
            style={{ ...navBtn, width: on ? undefined : 36, padding: on ? '0 14px' : 0, gap: 7, fontSize: 13, background: on ? 'var(--s-accent)' : 'transparent', color: on ? '#2a1a0c' : 'var(--s-text)' }}
          >
            <SeasonIcon id={id} size={16} />
            {on && !narrow && SEASONS[id].label}
          </button>
        );
      })}
      <button className="lite-btn" aria-label="Next season" onClick={() => step(1)} style={navBtn}>
        ›
      </button>
    </div>
  );
}

const navBtn = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 36,
  minWidth: 36,
  border: 0,
  borderRadius: 999,
  background: 'transparent',
  color: 'inherit',
  fontSize: 18,
} as const;

/** Says why this is the lite room, and offers the full 3D one when the device might manage it. */
function Banner({ can3d, narrow, hidden }: { can3d: boolean; narrow: boolean; hidden: boolean }) {
  const reason = useQuality((s) => s.liteReason);
  const setLite = useQuality((s) => s.setLite);
  const [closed, setClosed] = useState(false);
  if (closed || hidden || !reason || reason === 'user') return null;

  const text =
    reason === 'auto'
      ? 'Switched to the lite room so it runs smoothly on this device.'
      : can3d
        ? 'Showing the lite room, which suits this device best.'
        : 'Showing the lite room: this browser can’t run the 3D one.';

  return (
    <div
      role="status"
      style={{
        ...glass,
        position: 'absolute',
        zIndex: 31,
        left: '50%',
        transform: 'translateX(-50%)',
        ...(narrow ? { bottom: 76, width: 'calc(100vw - 28px)' } : { top: 16, maxWidth: 560 }),
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px 10px 16px',
        borderRadius: 18,
        fontSize: 13,
        lineHeight: 1.4,
        boxShadow: '0 10px 34px rgba(40,22,8,0.25)',
      }}
    >
      <span style={{ flex: 1 }}>{text}</span>
      {can3d && (
        <button className="lite-btn" onClick={() => setLite(false, 'user')} style={{ border: 0, borderRadius: 999, padding: '8px 14px', background: 'var(--s-accent)', color: '#2a1a0c', fontSize: 13, whiteSpace: 'nowrap' }}>
          Try full 3D
        </button>
      )}
      <button className="lite-btn" aria-label="Dismiss" onClick={() => setClosed(true)} style={{ border: 0, background: 'transparent', fontSize: 16, padding: '4px 6px', opacity: 0.7 }}>
        ✕
      </button>
    </div>
  );
}
