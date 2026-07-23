'use client';

import { useEffect, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useExperience } from '@/state/experienceStore';
import { sceneAnim } from '@/state/sceneAnim';
import { OsSearch } from '@/ui/OsSearch';

/**
 * Virtual screen resolution the DOM content is laid out at; `Laptop.tsx` maps
 * this fixed pixel canvas onto the actual world-space screen quad (uniform
 * scale derived from `UI_W` there — see `uiScale`, which depends only on
 * `UI_W`/`width`, NOT `UI_H`), so it reads as "software actually running on
 * the machine" rather than text floating in front of it. The laptop GLB's
 * real screen-panel width:height (raw glTF inspection: X≈6.83, Z≈4.115 →
 * ≈1.66:1) is what an edge-to-edge fill would use — see the
 * `SCREEN_FILL_FRACTION` comment in `Laptop.tsx` — but the panel is
 * deliberately shorter than that true ratio (`UI_HEIGHT_RATIO` below), so it
 * doesn't reach the bottom bezel/hinge edge-to-edge. `Laptop.tsx`'s
 * `UI_TOP_ANCHOR_NUDGE` shifts the panel's world position so this shrink
 * comes entirely from the bottom — the top edge stays put.
 */
export const UI_W = 900;
const UI_TRUE_ASPECT = 1.6602; // real GLB screen-panel width:height
const UI_HEIGHT_RATIO = 0.97; // < 1 shrinks the panel shorter than the true bezel ratio
export const UI_H = Math.round((UI_W / UI_TRUE_ASPECT) * UI_HEIGHT_RATIO);

const CYAN = '#57B8FF';
const AMBER = '#FFB14A';

/**
 * The laptop's on-screen software: a stripped-down OS desktop (top bar,
 * decorative dock, faint circuit-pattern background) wrapping phase-specific
 * content — a boot line, then the single-purpose search field. This is
 * intentionally NOT a browser chrome and NOT a real desktop: every element
 * other than the search input has `pointerEvents: 'none'`, so the whole
 * screen reads as a real machine that's been stripped to one search
 * experience. Rendered inside a wrapper `<group>` in `Laptop.tsx` whose
 * transform is synced every frame to the shader screen quad's world
 * transform, so it rides along with the lid and tracks the boot glow
 * underneath it.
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
          position: 'relative',
          width: UI_W,
          height: UI_H,
          display: 'flex',
          flexDirection: 'column',
          background: 'transparent',
          fontFamily: 'var(--font-mono), ui-monospace, monospace',
          opacity: 0,
          // Content is sized to fill the bezel opening edge to edge (see the
          // width/height multipliers in Laptop.tsx), so the shell's own
          // corners need rounding to match the bezel's curve, or they'd show
          // as sharp corners poking past it. The physical bezel's corners are
          // only lightly rounded, not pill-shaped — a large radius here reads
          // as visibly rounder than the bezel opening around it.
          borderRadius: 16,
          overflow: 'hidden',
          // Nothing on this screen is clickable except the search input
          // inside OsSearch, which opts itself back in with pointerEvents:
          // 'auto'. Everything else here — background, top bar, dock — stays
          // inert.
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <CircuitBackground />

        {showOs && <TopBar />}
        {showOs && <Dock />}

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {showBoot && <BootLines />}
          {showOs && <OsSearch />}
        </div>
      </div>
    </Html>
  );
}

/**
 * Dark navy base + a very faint tiled circuit-trace pattern + a handful of
 * slowly twinkling dots. No mountains, wallpapers, or globes — just enough
 * texture to read as "AI workstation" instead of a flat rectangle.
 */
function CircuitBackground() {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(160deg, #0C1723 0%, #08131D 55%, #101B28 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -220,
          backgroundImage: `url("data:image/svg+xml,${CIRCUIT_SVG}")`,
          backgroundSize: '220px 220px',
          opacity: 0.07,
          animation: 'circuit-shimmer 26s linear infinite',
        }}
      />
      {DOTS.map((d, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: 3,
            height: 3,
            borderRadius: '50%',
            background: i % 2 === 0 ? CYAN : AMBER,
            filter: 'blur(0.4px)',
            animation: `dot-twinkle ${3.4 + (i % 5) * 0.6}s ease-in-out ${i * 0.4}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

const DOTS = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 37 + 9) % 100,
  y: (i * 53 + 17) % 100,
}));

const CIRCUIT_SVG = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>
    <g fill='none' stroke='#6FA6C9' stroke-width='1'>
      <path d='M10 40 H90 V110 H180' />
      <path d='M40 6 V70 H150 V210' />
      <path d='M190 24 H120 V96 H70' />
      <path d='M4 160 H60 V190 H140' />
      <circle cx='90' cy='40' r='2.4' fill='#6FA6C9' />
      <circle cx='90' cy='110' r='2.4' fill='#6FA6C9' />
      <circle cx='150' cy='70' r='2.4' fill='#C99A6F' />
      <circle cx='120' cy='96' r='2.4' fill='#C99A6F' />
      <circle cx='60' cy='160' r='2.4' fill='#6FA6C9' />
    </g>
  </svg>`,
);

/** Thin GNOME-style top bar: Activities / clock / status icons. Decorative — see pointerEvents on the shell root. */
function TopBar() {
  const [time, setTime] = useState(() => formatTime());
  useEffect(() => {
    const i = setInterval(() => setTime(formatTime()), 30_000);
    return () => clearInterval(i);
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 3,
        flexShrink: 0,
        height: 34,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 22px',
        fontSize: 12.5,
        letterSpacing: '0.03em',
        color: 'rgba(225,236,247,0.68)',
        background: 'rgba(8,17,26,0.4)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <span>Activities</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', color: 'rgba(225,236,247,0.8)' }}>{time}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <WifiIcon />
        <VolumeIcon />
        <BatteryIcon />
      </div>
    </div>
  );
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const DOCK_ICONS = ['terminal', 'code', 'folder', 'browser', 'music', 'notes', 'grid'] as const;
type DockIconKind = (typeof DOCK_ICONS)[number];

/** Floating GNOME-style dock. Icons are decorative only — no hover, no click, no pointer events at all. */
function Dock() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 16,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        padding: 9,
        borderRadius: 20,
        background: 'rgba(12,22,33,0.42)',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
      }}
    >
      {DOCK_ICONS.map((kind) => (
        <div
          key={kind}
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.03)',
          }}
        >
          <DockIcon kind={kind} />
        </div>
      ))}
    </div>
  );
}

function DockIcon({ kind }: { kind: DockIconKind }) {
  const stroke = 'rgba(219,232,245,0.5)';
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none' as const };
  switch (kind) {
    case 'terminal':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" stroke={stroke} strokeWidth="1.6" />
          <path d="M7 9l3 3-3 3" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 15h4" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'code':
      return (
        <svg {...common}>
          <path d="M9 8l-4 4 4 4M15 8l4 4-4 4" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...common}>
          <path
            d="M4 7a1 1 0 011-1h4l2 2h8a1 1 0 011 1v9a1 1 0 01-1 1H5a1 1 0 01-1-1V7z"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'browser':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" stroke={stroke} strokeWidth="1.6" />
          <path d="M3.5 12h17M12 3.5c2.5 2.3 2.5 15 0 17M12 3.5c-2.5 2.3-2.5 15 0 17" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'music':
      return (
        <svg {...common}>
          <path d="M9 17V6l10-1.5V15" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="7" cy="17" r="2.2" stroke={stroke} strokeWidth="1.6" />
          <circle cx="17" cy="15" r="2.2" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'notes':
      return (
        <svg {...common}>
          <rect x="5" y="3.5" width="14" height="17" rx="1.6" stroke={stroke} strokeWidth="1.6" />
          <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="6" height="6" rx="1.2" stroke={stroke} strokeWidth="1.6" />
          <rect x="14" y="4" width="6" height="6" rx="1.2" stroke={stroke} strokeWidth="1.6" />
          <rect x="4" y="14" width="6" height="6" rx="1.2" stroke={stroke} strokeWidth="1.6" />
          <rect x="14" y="14" width="6" height="6" rx="1.2" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
  }
}

function WifiIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 9.5a13 13 0 0116 0M7 13a8.5 8.5 0 0110 0M10.2 16.4a4 4 0 013.6 0"
        stroke="rgba(225,236,247,0.62)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="19" r="1.1" fill="rgba(225,236,247,0.62)" />
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path d="M4 10v4h3.5L12 17.5v-11L7.5 10H4z" stroke="rgba(225,236,247,0.62)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16 9.5a4 4 0 010 5" stroke="rgba(225,236,247,0.62)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg width="20" height="15" viewBox="0 0 26 16" fill="none">
      <rect x="1" y="2" width="20" height="12" rx="2.5" stroke="rgba(225,236,247,0.62)" strokeWidth="1.5" />
      <rect x="3.5" y="4.5" width="14" height="7" rx="1" fill="rgba(225,236,247,0.5)" />
      <path d="M23 6v4" stroke="rgba(225,236,247,0.62)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function BootLines() {
  return (
    <div
      style={{
        position: 'relative',
        zIndex: 2,
        color: 'rgba(180,210,255,0.75)',
        fontSize: 20,
        letterSpacing: 4,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      booting<span className="caret">▍</span>
    </div>
  );
}
