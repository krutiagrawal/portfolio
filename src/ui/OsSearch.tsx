'use client';

import { useEffect, useRef, useState } from 'react';
import { useExperience, normalizeName, TARGET_NAME } from '@/state/experienceStore';

/**
 * The laptop's custom minimal OS search field. Rendered INSIDE the 3D scene —
 * embedded on the laptop screen surface via `LaptopScreenUI`'s `<Html transform>`
 * — rather than as a page-level overlay, so it reads as software actually
 * running on the machine instead of text floating in front of it. The visitor
 * must physically type "Kruti Agrawal" (case-insensitive); only then does Enter
 * arm. Progresses the phase machine S4 -> S5 (typing) -> S6 (searching, on Enter).
 */
export function OsSearch() {
  const phase = useExperience((s) => s.phase);
  const typed = useExperience((s) => s.typed);
  const setTyped = useExperience((s) => s.setTyped);
  const setPhase = useExperience((s) => s.setPhase);
  const inputRef = useRef<HTMLInputElement>(null);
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
      className="flex w-full items-center justify-center transition-opacity duration-500"
      style={{ opacity: phase === 'S4_OS_READY' && !hint ? 0.96 : 1 }}
    >
      <div className="flex w-[26rem] flex-col items-center">
        {!searching && !found && (
          <div
            className="group flex w-full items-center gap-3 rounded-2xl border border-signal/12 bg-black/55 px-5 py-4 backdrop-blur-md transition-all duration-300"
            style={{
              boxShadow: isMatch
                ? '0 0 40px rgba(125,185,255,0.25), inset 0 0 20px rgba(125,185,255,0.06)'
                : '0 0 24px rgba(0,0,0,0.5)',
            }}
          >
            <SearchIcon armed={isMatch} />
            <div className="relative flex-1">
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
                className="w-full bg-transparent font-mono text-[0.95rem] tracking-wide text-signal placeholder:text-transparent"
              />
              {typed.length === 0 && (
                <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 select-none font-mono text-[0.9rem] text-signal/35">
                  {hint ? (
                    <>
                      Hint: Search <span className="text-signal/60">&ldquo;Kruti Agrawal&rdquo;</span>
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
              className={[
                'rounded-lg px-3 py-1.5 font-mono text-[0.7rem] tracking-widest transition-all duration-200 active:scale-90',
                isMatch
                  ? 'bg-portal/20 text-signal hover:bg-portal/30'
                  : 'cursor-not-allowed bg-signal/5 text-signal/25',
              ].join(' ')}
            >
              ⏎
            </button>
          </div>
        )}

        {searching && (
          <div className="flex items-center gap-3 font-mono text-[0.85rem] tracking-widest text-signal/70">
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-portal/40 border-t-portal"
              style={{ animation: 'spin 0.8s linear infinite' }}
            />
            Searching<Dots />
          </div>
        )}

        {found && (
          <div className="flex flex-col items-center gap-1">
            <div className="font-mono text-[0.9rem] tracking-[0.3em] text-portal" style={{ animation: 'soft-pulse 1.6s ease-in-out infinite' }}>
              IDENTITY FOUND
            </div>
            <div className="font-mono text-[0.65rem] tracking-widest text-signal/40">
              Kruti Agrawal
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Dots() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setN((v) => (v + 1) % 4), 350);
    return () => clearInterval(i);
  }, []);
  return <span className="inline-block w-5 text-left">{'.'.repeat(n)}</span>;
}

function SearchIcon({ armed }: { armed: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className={armed ? 'text-portal' : 'text-signal/35'}
      style={{ transition: 'color 0.3s' }}
    >
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M20 20L16.5 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
