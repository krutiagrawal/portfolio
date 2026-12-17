'use client';

import { useEffect, useRef, useState } from 'react';
import { useExperience, normalizeName, TARGET_NAME } from '@/state/experienceStore';
import { useScreenInfo } from '@/hooks/useScreenInfo';

const CYAN = '#57B8FF';
const AMBER = '#FFB14A';

/**
 * The laptop's custom minimal OS search field. Rendered INSIDE the 3D scene —
 * embedded on the laptop screen surface via `LaptopScreenUI`'s `<Html transform>`
 * — rather than as a page-level overlay, so it reads as software actually
 * running on the machine instead of text floating in front of it. The visitor
 * must physically type "Kruti Agrawal" (case-insensitive); only then does Enter
 * arm. Progresses the phase machine S4 -> S5 (typing) -> S6 (searching, on Enter).
 *
 * This is the ONLY interactive element on the whole screen — everything else
 * in `LaptopScreenUI` (background, top bar, dock) has `pointerEvents: 'none'`.
 */
export function OsSearch() {
  const phase = useExperience((s) => s.phase);
  const typed = useExperience((s) => s.typed);
  const setTyped = useExperience((s) => s.setTyped);
  const setPhase = useExperience((s) => s.setPhase);
  const inputRef = useRef<HTMLInputElement>(null);
  const { touch } = useScreenInfo();
  const [hint, setHint] = useState(false);

  const visible = phase === 'S4_OS_READY' || phase === 'S5_TYPING' || phase === 'S6_SEARCHING' || phase === 'S7_IDENTITY';
  const isMatch = normalizeName(typed) === TARGET_NAME;
  const searching = phase === 'S6_SEARCHING';
  const found = phase === 'S7_IDENTITY';
  const canType = phase === 'S4_OS_READY' || phase === 'S5_TYPING';

  // Placeholder morphs from "Search..." to the hint after ~2s.
  useEffect(() => {
    if (phase !== 'S4_OS_READY') return;
    const t = setTimeout(() => setHint(true), 2000);
    return () => clearTimeout(t);
  }, [phase]);

  // Focus the field when the OS becomes ready.
  useEffect(() => {
    if (phase === 'S4_OS_READY') {
      const t = setTimeout(() => inputRef.current?.focus(), 400);
      return () => clearTimeout(t);
    }
  }, [phase]);

  const submit = () => {
    if (isMatch && canType) setPhase('S6_SEARCHING');
  };

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'relative',
        zIndex: 2,
        display: 'flex',
        width: '100%',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 34,
        pointerEvents: 'none',
        transition: 'opacity 0.5s',
        opacity: phase === 'S4_OS_READY' && !hint ? 0.96 : 1,
      }}
    >
      {!searching && !found && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-mono), ui-monospace, monospace',
              fontSize: 58,
              fontWeight: 500,
              letterSpacing: '-0.01em',
              color: 'rgba(232,242,251,0.94)',
            }}
          >
            hello.
          </h1>
          <p
            style={{
              margin: 0,
              fontFamily: 'var(--font-mono), ui-monospace, monospace',
              fontSize: 16,
              letterSpacing: '0.03em',
              color: 'rgba(232,242,251,0.42)',
            }}
          >
            Who are you looking for?
          </p>
        </div>
      )}

      {!searching && !found && (
        // Thin gradient-stroke wrapper: a padded outer layer paints the soft
        // cyan -> amber outline (a plain CSS border can't do a gradient
        // stroke on its own); it strengthens subtly once the typed name
        // matches, but stays understated either way — never a rainbow ring.
        <div
          className="os-search-shell"
          style={{
            width: 540,
            maxWidth: '90%',
            borderRadius: 999,
            padding: 1.5,
            pointerEvents: 'auto',
            background: `linear-gradient(90deg, ${CYAN}${isMatch ? '99' : '5c'}, ${AMBER}${isMatch ? '99' : '5c'})`,
            transition: 'background 0.4s ease',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              borderRadius: 999,
              background: 'rgba(11,20,31,0.72)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              padding: '17px 24px',
            }}
          >
            <SearchIcon armed={isMatch} />
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                ref={inputRef}
                id="os-search"
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  if (phase === 'S4_OS_READY') setPhase('S5_TYPING');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit();
                }}
                disabled={!canType}
                spellCheck={false}
                autoComplete="off"
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontFamily: 'var(--font-mono), ui-monospace, monospace',
                  fontSize: 16,
                  letterSpacing: '0.01em',
                  color: 'rgba(232,242,251,0.92)',
                }}
              />
              {typed.length === 0 && (
                <span
                  style={{
                    pointerEvents: 'none',
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    userSelect: 'none',
                    fontFamily: 'var(--font-mono), ui-monospace, monospace',
                    fontSize: 15,
                    color: 'rgba(232,242,251,0.32)',
                  }}
                >
                  {hint ? (
                    <>
                      Hint: Search <span style={{ color: 'rgba(232,242,251,0.55)' }}>&ldquo;Kruti Agrawal&rdquo;</span>
                    </>
                  ) : (
                    'Search...'
                  )}
                </span>
              )}
            </div>
            <button
              onClick={submit}
              disabled={!isMatch}
              aria-label="Search"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 32,
                height: 32,
                flexShrink: 0,
                borderRadius: '50%',
                border: 'none',
                background: isMatch ? `linear-gradient(90deg, ${CYAN}, ${AMBER})` : 'rgba(255,255,255,0.05)',
                cursor: isMatch ? 'pointer' : 'default',
                transition: 'background 0.3s ease',
              }}
            >
              <ArrowIcon armed={isMatch} />
            </button>
          </div>
        </div>
      )}

      {!searching && !found && touch && canType && (
        // Typing into a small in-world field on a phone is fiddly, so offer the
        // one answer the field accepts as a tap: it fills the name, lets it land,
        // then submits the same way Enter would.
        <button
          onClick={() => {
            setTyped('Kruti Agrawal');
            setPhase('S5_TYPING');
            setTimeout(() => {
              if (useExperience.getState().phase === 'S5_TYPING') setPhase('S6_SEARCHING');
            }, 700);
          }}
          style={{
            pointerEvents: 'auto',
            marginTop: -12,
            padding: '12px 26px',
            borderRadius: 999,
            border: `1px solid ${CYAN}66`,
            background: 'rgba(11,20,31,0.72)',
            color: 'rgba(232,242,251,0.85)',
            fontFamily: 'var(--font-mono), ui-monospace, monospace',
            fontSize: 15,
            letterSpacing: '0.04em',
            cursor: 'pointer',
          }}
        >
          Tap to search &ldquo;Kruti Agrawal&rdquo;
        </button>
      )}

      {searching && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontFamily: 'var(--font-mono), ui-monospace, monospace',
            fontSize: 17,
            letterSpacing: '0.2em',
            color: 'rgba(232,242,251,0.7)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: `1.5px solid ${CYAN}40`,
              borderTopColor: CYAN,
              animation: 'spin 0.8s linear infinite',
            }}
          />
          Searching
          <Dots />
        </div>
      )}

      {found && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div
            style={{
              fontFamily: 'var(--font-mono), ui-monospace, monospace',
              fontSize: 19,
              letterSpacing: '0.3em',
              color: CYAN,
              animation: 'furious-blink 0.15s steps(1) infinite',
            }}
          >
            IDENTITY FOUND
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono), ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: '0.2em',
              color: 'rgba(232,242,251,0.4)',
            }}
          >
            Kruti Agrawal
          </div>
        </div>
      )}
    </div>
  );
}

function Dots() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setN((v) => (v + 1) % 4), 350);
    return () => clearInterval(i);
  }, []);
  return <span style={{ display: 'inline-block', width: 20, textAlign: 'left' }}>{'.'.repeat(n)}</span>;
}

function SearchIcon({ armed }: { armed: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      style={{ flexShrink: 0, transition: 'stroke 0.3s' }}
    >
      <circle cx="11" cy="11" r="7" stroke={armed ? CYAN : 'rgba(232,242,251,0.38)'} strokeWidth="1.8" />
      <path d="M20 20L16.5 16.5" stroke={armed ? CYAN : 'rgba(232,242,251,0.38)'} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ArrowIcon({ armed }: { armed: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={armed ? '#0B1420' : 'rgba(232,242,251,0.3)'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
