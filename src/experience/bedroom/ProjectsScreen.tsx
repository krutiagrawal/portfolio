'use client';

import { useState } from 'react';
import { PROJECTS } from '@/data/projects';

export const SCREEN_PX_W = 900;
export const SCREEN_PX_H = 580;

const ACCENT = '#57B8FF';

/**
 * The interactive "OS" shown on the laptop once the camera has flown in:
 * a project list on the left, details for the selected project on the right.
 * Rendered through drei <Html transform>, so it is real DOM.
 */
export function ProjectsScreen() {
  const [selected, setSelected] = useState(0);
  const p = PROJECTS[selected];

  return (
    <div
      style={{
        width: SCREEN_PX_W,
        height: SCREEN_PX_H,
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(160deg,#0C1723 0%,#08131D 55%,#101B28 100%)',
        color: '#d7e3f1',
        fontFamily: 'var(--font-mono), ui-monospace, monospace',
        borderRadius: 14,
        overflow: 'hidden',
        animation: 'bedroom-screen-in 600ms ease-out both',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 18px',
          background: 'rgba(255,255,255,0.06)',
          fontSize: 14,
        }}
      >
        <span style={{ width: 11, height: 11, borderRadius: 99, background: '#ff6b6b' }} />
        <span style={{ width: 11, height: 11, borderRadius: 99, background: '#ffd166' }} />
        <span style={{ width: 11, height: 11, borderRadius: 99, background: '#6ee7a1' }} />
        <span style={{ marginLeft: 12, opacity: 0.7 }}>kruti@portfolio ~/projects</span>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <div
          style={{
            width: 250,
            padding: '18px 14px',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 12, letterSpacing: 2, opacity: 0.5, marginBottom: 4 }}>PROJECTS</div>
          {PROJECTS.map((proj, i) => (
            <button
              key={proj.id}
              onClick={() => setSelected(i)}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 10,
                border: `1px solid ${i === selected ? ACCENT : 'rgba(255,255,255,0.1)'}`,
                background: i === selected ? 'rgba(87,184,255,0.14)' : 'rgba(255,255,255,0.03)',
                color: 'inherit',
                font: 'inherit',
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              {proj.pill}
              <div style={{ fontSize: 12, opacity: 0.55, marginTop: 4 }}>
                {proj.role} · {proj.year}
              </div>
            </button>
          ))}
        </div>

        <div style={{ flex: 1, padding: '20px 26px', overflowY: 'auto', minWidth: 0 }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#fff' }}>{p.name}</div>
          <div style={{ fontSize: 13, color: ACCENT, margin: '6px 0 14px' }}>
            {p.role} · {p.year}
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.6, opacity: 0.85, margin: 0 }}>{p.description}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '16px 0' }}>
            {p.tech.map((t) => (
              <span
                key={t}
                style={{
                  fontSize: 12,
                  padding: '4px 10px',
                  borderRadius: 99,
                  background: 'rgba(255,177,74,0.14)',
                  color: '#FFB14A',
                }}
              >
                {t}
              </span>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            {p.images.slice(0, 4).map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                draggable={false}
                style={{ width: '100%', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)' }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
