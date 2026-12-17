'use client';

import { SKILL_CLUSTERS } from '@/data/profile';

const ACCENTS = ['#5CC8FF', '#7BE3A6', '#FFB347', '#C79BFF', '#FF8FA3', '#F2E394'];
const MONO = 'var(--font-mono), ui-monospace, monospace';

const css = `
@keyframes st-in { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
@keyframes st-blink { 0%,49% { opacity: 1 } 50%,100% { opacity: 0 } }
.st-scroll { scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.st-scroll::-webkit-scrollbar { display: none }
.st-btn { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background .2s, border-color .2s; }
.st-btn:hover { background: rgba(255,255,255,0.1); }
`;

/**
 * Skills shown as a terminal session. `monitor` is the fixed 1280x800 page the
 * camera flies into on the in-world computer (rendered through drei <Html>);
 * `full` fills the screen on phones, where that monitor would be unreadable.
 */
export function SkillsTerminal({
  variant,
  onSwitch,
  onClose,
}: {
  variant: 'monitor' | 'full';
  /** Monitor only: hop back to the projects screen on the same computer. */
  onSwitch?: () => void;
  /** Full-screen only: leave the terminal. */
  onClose?: () => void;
}) {
  const monitor = variant === 'monitor';
  const pad = monitor ? '30px 40px' : '18px 16px 28px';

  return (
    <div
      style={{
        ...(monitor ? { width: 1280, height: 800, position: 'relative', borderRadius: 16 } : { position: 'fixed', inset: 0, zIndex: 40 }),
        display: 'flex',
        flexDirection: 'column',
        background: '#070d16',
        color: '#e6eef8',
        fontFamily: MONO,
        overflow: 'hidden',
        animation: 'st-in 500ms ease-out both',
        pointerEvents: 'auto',
      }}
    >
      <style>{css}</style>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(900px 500px at 80% 20%, rgba(123,227,166,0.14), transparent 62%), radial-gradient(600px 400px at 5% 100%, rgba(92,200,255,0.1), transparent 60%)', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: monitor ? 18 : 12, padding: monitor ? '16px 26px' : '12px 62px 12px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.03)' }}>
        {monitor && (
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ width: 12, height: 12, borderRadius: 99, background: '#ff6b6b' }} />
            <span style={{ width: 12, height: 12, borderRadius: 99, background: '#ffd166' }} />
            <span style={{ width: 12, height: 12, borderRadius: 99, background: '#6ee7a1' }} />
          </div>
        )}
        <div style={{ fontSize: monitor ? 14 : 13, opacity: 0.55, letterSpacing: 1 }}>kruti / skills</div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {monitor && onSwitch && (
            <button className="st-btn" onClick={onSwitch} style={{ padding: '9px 16px', borderRadius: 99, fontSize: 14, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(255,255,255,0.05)' }}>
              ‹ projects
            </button>
          )}
          {!monitor && onClose && (
            <button className="st-btn" onClick={onClose} style={{ padding: '9px 16px', borderRadius: 99, fontSize: 13, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(255,255,255,0.05)' }}>
              ✕ Close
            </button>
          )}
        </div>
      </div>

      <div className="st-scroll" style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', padding: pad, fontSize: monitor ? 16 : 14, lineHeight: 1.6 }}>
        <div style={{ color: '#7BE3A6' }}>
          <span style={{ opacity: 0.6 }}>$</span> whoami
        </div>
        <div style={{ opacity: 0.85, marginBottom: 12 }}>kruti-agrawal · AI engineer · machine learning &amp; applied systems</div>
        <div style={{ color: '#7BE3A6' }}>
          <span style={{ opacity: 0.6 }}>$</span> skills --list
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: monitor ? '1fr 1fr' : '1fr', gap: monitor ? '22px 40px' : 20, marginTop: 18 }}>
          {SKILL_CLUSTERS.map((c, i) => {
            const accent = ACCENTS[i % ACCENTS.length];
            return (
              <div key={c.label} style={{ animation: `st-in 450ms ease-out ${0.15 + i * 0.12}s both` }}>
                <div style={{ color: accent, fontSize: monitor ? 14 : 12, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 9 }}>
                  <span style={{ opacity: 0.5 }}>#</span> {c.label}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: monitor ? 8 : 6 }}>
                  {c.items.map((t) => (
                    <span key={t} style={{ fontSize: monitor ? 14 : 13, padding: monitor ? '5px 11px' : '4px 9px', borderRadius: 8, border: `1px dashed ${accent}66`, background: `${accent}14`, color: '#eaf1fa' }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 26, color: '#7BE3A6' }}>
          <span style={{ opacity: 0.6 }}>$</span> <span style={{ display: 'inline-block', width: 9, height: 17, background: '#7BE3A6', verticalAlign: '-3px', animation: 'st-blink 1.1s steps(1) infinite' }} />
        </div>
      </div>
    </div>
  );
}
