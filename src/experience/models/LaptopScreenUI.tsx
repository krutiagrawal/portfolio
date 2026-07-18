'use client';

import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useExperience } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';
import { OsSearch } from '@/ui/OsSearch';

/**
 * Virtual screen resolution the DOM content is laid out at; `Html`'s `scale`
 * prop (passed in by the caller, tuned against the real screen mesh) maps this
 * fixed pixel canvas onto the actual world-space screen quad, so it reads as
 * "browser chrome + a page" running on the laptop rather than text floating in
 * front of it.
 */
export const UI_W = 900;
export const UI_H = 580;

/**
 * The laptop's on-screen software: a minimal browser chrome (traffic-light
 * dots + a fake address bar) wrapping phase-specific content — a boot line,
 * then the OS search field, then "Identity Found". Rendered inside a wrapper
 * `<group>` in `Laptop.tsx` whose transform is synced every frame to the
 * shader screen quad's world transform, so it rides along with the lid and
 * tracks the boot glow underneath it.
 */
export function LaptopScreenUI() {
  const phase = useExperience((s) => s.phase);
  const wrapRef = useRef<HTMLDivElement>(null);

  useFrame(() => {
    if (!wrapRef.current) return;
    // Cross-fade with the shader quad: fade in with the boot glow, fade back
    // out as the screen liquefies into the portal (same values driving
    // uGlow/uPortal on the mesh, so the DOM layer and the shader stay in sync).
    const opacity = Math.max(0, Math.min(sceneAnim.screenGlow, 1 - sceneAnim.portalForm * 1.4));
    wrapRef.current.style.opacity = String(opacity);
  });

  const showBoot = phase === 'S3_BOOT';
  const showOs =
    phase === 'S4_OS_READY' ||
    phase === 'S5_TYPING' ||
    phase === 'S6_SEARCHING' ||
    phase === 'S7_IDENTITY';

  if (!showBoot && !showOs && phase !== 'S8_PORTAL_FORM') return null;

  return (
    <Html transform zIndexRange={[10, 0]}>
      <div
        ref={wrapRef}
        style={{
          width: UI_W,
          height: UI_H,
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #0b1220 0%, #05080f 100%)',
          borderRadius: 14,
          overflow: 'hidden',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
          opacity: 0,
          boxShadow: 'inset 0 0 60px rgba(0,0,0,0.6)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '16px 22px',
            background: 'rgba(255,255,255,0.03)',
            borderBottom: '1px solid rgba(140,180,255,0.08)',
            flexShrink: 0,
          }}
        >
          <span style={{ width: 13, height: 13, borderRadius: 999, background: '#ff5f57' }} />
          <span style={{ width: 13, height: 13, borderRadius: 999, background: '#febc2e' }} />
          <span style={{ width: 13, height: 13, borderRadius: 999, background: '#28c840' }} />
          <div
            style={{
              marginLeft: 18,
              flex: 1,
              background: 'rgba(255,255,255,0.05)',
              borderRadius: 7,
              padding: '7px 16px',
              fontSize: 15,
              color: 'rgba(190,210,255,0.5)',
              letterSpacing: 1.5,
            }}
          >
            kruti.dev
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {showBoot && <BootLines />}
          {showOs && <OsSearch />}
        </div>
      </div>
    </Html>
  );
}

function BootLines() {
  return (
    <div
      style={{
        color: 'rgba(180,210,255,0.75)',
        fontSize: 20,
        letterSpacing: 4,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      booting kruti_os<span className="caret">▍</span>
    </div>
  );
}
