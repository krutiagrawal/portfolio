import type { CSSProperties } from 'react';
import { SEASONS, type SeasonDef } from '@/config/seasons';
import { useSeason } from '@/state/seasonStore';

/** CSS variables for the current season; spread onto any overlay root and style with var(--s-*). */
export function themeVars(def: SeasonDef): CSSProperties {
  return {
    '--s-ink': def.ui.ink,
    '--s-glass': def.ui.glass,
    '--s-border': def.ui.border,
    '--s-accent': def.ui.accent,
    '--s-accent2': def.ui.accent2,
    '--s-text': def.ui.text,
    '--s-wash-a': def.ui.wash[0],
    '--s-wash-b': def.ui.wash[1],
  } as CSSProperties;
}

export function useSeasonDef(): SeasonDef {
  return SEASONS[useSeason((s) => s.target)];
}

export const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif";
