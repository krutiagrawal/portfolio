import { create } from 'zustand';
import { SEASON_ORDER, type SeasonId } from '@/config/seasons';

interface SeasonState {
  /** Where the visitor is heading (the transition veil starts as soon as this changes). */
  target: SeasonId;
  /** What the 3D scene is actually dressed as (swaps while the veil covers the screen). */
  applied: SeasonId;
  dir: 1 | -1;
  /** Bumped on every change so the veil can restart its animation. */
  stamp: number;
  busy: boolean;
  go: (id: SeasonId, dir?: 1 | -1) => void;
  step: (dir: 1 | -1) => void;
}

const SWAP_MS = 560; // the scene changes under the veil
const DONE_MS = 1700; // veil fully gone, input accepted again

export const useSeason = create<SeasonState>((set, get) => ({
  target: 'autumn',
  applied: 'autumn',
  dir: 1,
  stamp: 0,
  busy: false,
  go: (id, dir) => {
    const s = get();
    if (s.busy || id === s.target) return;
    const from = SEASON_ORDER.indexOf(s.target);
    const to = SEASON_ORDER.indexOf(id);
    set({ target: id, dir: dir ?? (to > from ? 1 : -1), stamp: s.stamp + 1, busy: true });
    setTimeout(() => set({ applied: id }), SWAP_MS);
    setTimeout(() => set({ busy: false }), DONE_MS);
  },
  step: (dir) => {
    const i = SEASON_ORDER.indexOf(get().target);
    get().go(SEASON_ORDER[(i + dir + SEASON_ORDER.length) % SEASON_ORDER.length], dir);
  },
}));

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __season: typeof useSeason }).__season = useSeason;
}
