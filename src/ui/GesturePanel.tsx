'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useExperience } from '@/state/experienceStore';
import { useGesture, gestureLive } from '@/state/gestureStore';
import { useSeason } from '@/state/seasonStore';
import { useBedroom } from '@/state/bedroomStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';
import { SEASON_ORDER, SEASONS } from '@/config/seasons';
import { GestureEngine } from '@/cv/gestureEngine';
import { SeasonIcon } from './SeasonIcons';
import { SERIF, themeVars, useSeasonDef } from './seasonTheme';

const mono = 'var(--font-mono), ui-monospace, monospace';

const LEGEND: { icon: string; title: string; what: string }[] = [
  { icon: '☝️', title: 'Point', what: 'move the cursor' },
  { icon: '⏱', title: 'Hold still', what: 'click what you point at' },
  { icon: '✊', title: 'Fist + move', what: 'turn the room' },
  { icon: '✌️', title: 'Raise / lower', what: 'zoom' },
  { icon: '👋', title: 'Palm swipe', what: 'change the season' },
  { icon: '🖐', title: 'Hold palm', what: 'reset · go back' },
];

const POSE: Record<string, { icon: string; label: string }> = {
  none: { icon: '·', label: 'show a hand' },
  open: { icon: '🖐', label: 'open hand' },
  point: { icon: '☝️', label: 'pointing' },
  pinch: { icon: '🤏', label: 'pinch' },
  fist: { icon: '✊', label: 'fist · moving the room' },
  palm: { icon: '🖐', label: 'palm · hold to reset' },
  peace: { icon: '✌️', label: 'zooming' },
};

const css = `
@keyframes gp-pulse { 0%,100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--s-accent) 60%, transparent); } 50% { box-shadow: 0 0 0 6px transparent; } }
@keyframes gp-scan { 0% { transform: translateY(-10%); } 100% { transform: translateY(1100%); } }
@keyframes gp-in { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: none; } }
.gp-btn { cursor: pointer; transition: background .25s, transform .15s, color .25s, border-color .25s; }
.gp-btn:hover { transform: translateY(-1px); }
.gp-glass { background: var(--s-glass); border: 1px solid var(--s-border); color: var(--s-text); backdrop-filter: blur(18px) saturate(1.3); -webkit-backdrop-filter: blur(18px) saturate(1.3); transition: background .8s, border-color .8s, color .8s; }
`;

function Corner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const s: React.CSSProperties = { position: 'absolute', width: 14, height: 14, borderColor: 'var(--s-accent)', borderStyle: 'solid', borderWidth: 0, opacity: 0.9 };
  if (pos[0] === 't') (s.top = 6), (s.borderTopWidth = 2);
  else (s.bottom = 6), (s.borderBottomWidth = 2);
  if (pos[1] === 'l') (s.left = 6), (s.borderLeftWidth = 2), (s.borderTopLeftRadius = pos === 'tl' ? 6 : 0), (s.borderBottomLeftRadius = pos === 'bl' ? 6 : 0);
  else (s.right = 6), (s.borderRightWidth = 2), (s.borderTopRightRadius = pos === 'tr' ? 6 : 0), (s.borderBottomRightRadius = pos === 'br' ? 6 : 0);
  return <span style={s} />;
}

/** Bottom-right dock: the season switcher, the hand-control toggle, and the live CV card. */
export function GesturePanel() {
  const inRoom = useExperience((s) => s.phase === 'S10_ROOM');
  const view = useBedroom((s) => s.view);
  const { touch, compact } = useScreenInfo();
  const def = useSeasonDef();
  const target = useSeason((s) => s.target);
  const go = useSeason((s) => s.go);
  const step = useSeason((s) => s.step);
  const { status, message, pose, hands, fps, cvFingers, lkError, showMask, resetProgress } = useGesture();
  const engine = useRef<GestureEngine | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const on = status === 'loading' || status === 'ready';

  const stop = useCallback(() => {
    engine.current?.stop();
    engine.current = null;
    useGesture.getState().setStatus('off');
  }, []);

  const start = useCallback(() => {
    if (engine.current || !videoRef.current || !overlayRef.current) return;
    engine.current = new GestureEngine(videoRef.current, overlayRef.current);
    void engine.current.start();
  }, []);

  /** Stop and start again, for when the camera gets stuck (no page refresh needed). */
  const restart = useCallback(() => {
    engine.current?.stop();
    engine.current = null;
    useGesture.getState().setStatus('loading', 'Restarting camera…');
    setTimeout(() => {
      useGesture.getState().setStatus('off');
      start();
    }, 600);
  }, [start]);

  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => () => engine.current?.stop(), []);
  useEffect(() => {
    if (!inRoom && engine.current) stop();
  }, [inRoom, stop]);

  // The hand cursor lives outside React: it is repositioned every frame.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Ease the displayed cursor toward the latest detection every display frame: turns the
      // detector's 10-20 fps steps into continuous motion (time constant ~75 ms).
      const raw = gestureLive.active ? gestureLive.cursor : null;
      if (!raw) gestureLive.shown = null;
      else if (!gestureLive.shown) gestureLive.shown = { x: raw.x, y: raw.y };
      else {
        const k = 1 - Math.exp(-dt / 0.075);
        gestureLive.shown.x += (raw.x - gestureLive.shown.x) * k;
        gestureLive.shown.y += (raw.y - gestureLive.shown.y) * k;
      }
      const el = cursorRef.current;
      if (!el) return;
      const c = gestureLive.shown;
      if (!c) {
        el.style.opacity = '0';
        return;
      }
      const d = gestureLive.dwell;
      const scale = gestureLive.grabbing ? 0.8 : d > 0 ? 1.12 : 1;
      el.style.opacity = '1';
      el.style.transform = `translate(${c.x * window.innerWidth}px, ${c.y * window.innerHeight}px) translate(-50%, -50%) scale(${scale})`;
      el.style.background =
        d > 0 ? `conic-gradient(var(--s-accent) ${d * 360}deg, rgba(255,255,255,0.14) 0)` : gestureLive.grabbing ? 'color-mix(in srgb, var(--s-accent2) 55%, transparent)' : 'rgba(255,255,255,0.14)';
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!inRoom) return null;
  // The phone projects page is full-screen; the dock would float over it.
  const hideDock = compact && view !== 'room';
  const pz = POSE[hands ? pose : 'none'] ?? POSE.none;

  return (
    <div style={{ ...themeVars(def), fontFamily: mono }}>
      <style>{css}</style>

      {/* hand cursor: a ring that fills as you hold still on something clickable */}
      <div
        ref={cursorRef}
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 40,
          height: 40,
          borderRadius: '50%',
          border: '2px solid var(--s-accent)',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.25), 0 6px 22px rgba(0,0,0,0.3), inset 0 0 0 5px rgba(0,0,0,0.0)',
          pointerEvents: 'none',
          opacity: 0,
          zIndex: 60,
          transition: 'opacity 0.15s, background 0.12s',
        }}
      >
        <span style={{ position: 'absolute', inset: 13, borderRadius: '50%', background: 'var(--s-accent)' }} />
      </div>

      <div style={{ position: 'fixed', right: 20, bottom: 'max(20px, env(safe-area-inset-bottom))', zIndex: 40, display: hideDock ? 'none' : 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12, maxWidth: 'calc(100vw - 40px)' }}>
        {/* ---- live camera + CV card (the <video>/<canvas> stay mounted so the engine always has them) ---- */}
        <div
          data-gesture-ui
          className="gp-glass"
          style={{
            display: on || status === 'error' ? 'block' : 'none',
            width: 292,
            maxHeight: 'calc(100vh - 118px)',
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            scrollbarWidth: 'thin',
            borderRadius: 22,
            padding: 12,
            fontSize: 12,
            boxShadow: '0 18px 60px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.04) inset',
            animation: 'gp-in .35s ease both',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px 10px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: SERIF, fontStyle: 'italic', fontSize: 16 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: status === 'error' ? '#ff8a6b' : 'var(--s-accent)', animation: status === 'ready' ? 'gp-pulse 1.8s infinite' : undefined }} />
              Hand control
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ opacity: 0.6, fontSize: 11 }}>{status === 'ready' ? `${fps} fps` : status === 'loading' ? 'starting…' : ''}</span>
              <button className="gp-btn" onClick={restart} title="Restart the camera" aria-label="Restart the camera" style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid var(--s-border)', background: 'rgba(255,255,255,0.08)', color: 'var(--s-text)', fontSize: 15, lineHeight: 1, display: 'grid', placeItems: 'center' }}>
                ↻
              </button>
            </span>
          </div>

          <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', borderRadius: 14, overflow: 'hidden', background: '#05080c' }}>
            <video ref={videoRef} playsInline muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', opacity: showMask ? 0 : 1 }} />
            <canvas ref={overlayRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
            {status === 'ready' && !hands && (
              <span style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, background: 'linear-gradient(90deg, transparent, var(--s-accent), transparent)', animation: 'gp-scan 2.4s linear infinite', opacity: 0.7 }} />
            )}
            {(['tl', 'tr', 'bl', 'br'] as const).map((p) => (
              <Corner key={p} pos={p} />
            ))}
            {status === 'loading' && (
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(5,8,12,0.62)', textAlign: 'center', padding: 10 }}>{message}</div>
            )}
          </div>

          {status === 'error' ? (
            <div>
              <div style={{ marginTop: 10, color: '#ffb59a', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>{message}</div>
              <button className="gp-btn" onClick={restart} style={{ marginTop: 10, width: '100%', padding: '9px 12px', borderRadius: 12, border: 'none', background: 'var(--s-accent)', color: '#1d1408', fontFamily: mono, fontSize: 12 }}>
                ↻ Try the camera again
              </button>
            </div>
          ) : (
            <>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 12, background: 'rgba(255,255,255,0.08)' }}>
                <span style={{ fontSize: 20, width: 26, textAlign: 'center' }}>{pz.icon}</span>
                <span style={{ flex: 1 }}>{pz.label}</span>
              </div>
              <div style={{ height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.12)', marginTop: 8, overflow: 'hidden' }}>
                <div style={{ width: `${resetProgress * 100}%`, height: '100%', background: 'var(--s-accent)', transition: 'width 0.15s' }} />
              </div>

              <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  ['OpenCV fingers', cvFingers ?? '–'],
                  ['flow error', lkError != null ? `${lkError.toFixed(1)}px` : '–'],
                ].map(([k, v]) => (
                  <div key={k as string} style={{ padding: '6px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.06)' }}>
                    <div style={{ opacity: 0.55, fontSize: 10, letterSpacing: 0.4 }}>{k}</div>
                    <div style={{ fontSize: 15, marginTop: 1 }}>{v}</div>
                  </div>
                ))}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, cursor: 'pointer', fontSize: 11, opacity: 0.85 }}>
                <input type="checkbox" checked={showMask} onChange={(e) => useGesture.getState().patch({ showMask: e.target.checked })} style={{ accentColor: 'var(--s-accent)' }} />
                show OpenCV skin mask · contour · hull
              </label>

              <button className="gp-btn" onClick={() => setShowLegend((v) => !v)} aria-expanded={showLegend} style={{ marginTop: 10, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 12, border: 'none', background: 'rgba(255,255,255,0.06)', color: 'var(--s-text)', fontFamily: mono, fontSize: 11 }}>
                <span>Gestures</span>
                <span style={{ opacity: 0.6 }}>{showLegend ? '▾' : '▸'}</span>
              </button>
              <div style={{ marginTop: 8, display: showLegend ? 'grid' : 'none', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {LEGEND.map((l) => (
                  <div key={l.title} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '7px 8px', borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: 17, width: 24, textAlign: 'center', flexShrink: 0 }}>{l.icon}</span>
                    <span style={{ lineHeight: 1.25 }}>
                      <span style={{ display: 'block', fontSize: 11 }}>{l.title}</span>
                      <span style={{ display: 'block', fontSize: 10, opacity: 0.55 }}>{l.what}</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ---- the dock: hand toggle + season switcher ---- */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {/* Webcam hand tracking is a desktop feature: a phone is held in the hand, not set up facing it. */}
          {!touch && <button
            data-gesture-ui
            className="gp-btn gp-glass"
            onClick={on ? stop : start}
            aria-pressed={on}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '10px 16px 10px 12px',
              borderRadius: 999,
              fontSize: 13,
              fontFamily: mono,
              letterSpacing: 0.3,
              ...(on ? { background: 'var(--s-accent)', color: '#1d1408', borderColor: 'transparent' } : null),
            }}
          >
            <span style={{ fontSize: 17 }}>✋</span>
            {on ? 'Hand control on' : 'Use hand gestures'}
          </button>}

          <div className="gp-glass" style={{ display: 'flex', alignItems: 'center', gap: 4, padding: 5, borderRadius: 999 }} role="group" aria-label="Season">
            <button className="gp-btn" aria-label="Previous season" onClick={() => step(-1)} style={navBtn}>
              ‹
            </button>
            {SEASON_ORDER.map((id) => {
              const active = id === target;
              return (
                <button
                  key={id}
                  className="gp-btn"
                  aria-label={SEASONS[id].label}
                  aria-pressed={active}
                  title={SEASONS[id].label}
                  onClick={() => go(id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    height: 34,
                    padding: active ? '0 14px 0 10px' : '0 9px',
                    borderRadius: 999,
                    border: 'none',
                    fontFamily: mono,
                    fontSize: 12,
                    letterSpacing: 0.3,
                    background: active ? 'var(--s-accent)' : 'transparent',
                    color: active ? '#1d1408' : 'var(--s-text)',
                    opacity: active ? 1 : 0.72,
                  }}
                >
                  <SeasonIcon id={id} />
                  {active && SEASONS[id].label}
                </button>
              );
            })}
            <button className="gp-btn" aria-label="Next season" onClick={() => step(1)} style={navBtn}>
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const navBtn: React.CSSProperties = { width: 30, height: 34, borderRadius: 999, border: 'none', background: 'transparent', color: 'var(--s-text)', fontSize: 20, lineHeight: 1, opacity: 0.8, fontFamily: 'inherit' };
