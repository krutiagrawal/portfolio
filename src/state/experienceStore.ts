import { create } from 'zustand';

/**
 * The linear cinematic is modelled as an explicit phase machine. Most transitions
 * are time-driven (the GSAP master timeline calls `setPhase`), a few are
 * input-driven (typing the name, pressing Enter). Sound is unlocked and enabled
 * by the mode-picker's "Immersive Portfolio" click, one screen upstream of this
 * store, so the machine itself just starts already-unlocked at S1_FADEIN.
 */
export const PHASES = [
  'S1_FADEIN', // fade from black into the room
  'S2_LID_OPEN', // laptop lid opens on its own, boot begins
  'S3_BOOT', // screen powers on, keyboard lights
  'S4_OS_READY', // OS search UI appears, placeholder morphs to hint
  'S5_TYPING', // visitor types "Kruti Agrawal"
  'S6_SEARCHING', // Enter pressed, Searching...
  'S7_IDENTITY', // Identity Found, beat
  'S8_PORTAL_FORM', // monitor becomes a liquid-glass portal, camera dives in
  'S9_TUNNEL', // flight through the abstract tunnel
  'S10_ROOM', // arrival: the isometric developer bedroom (final, interactive)
] as const;

export type Phase = (typeof PHASES)[number];

export const TARGET_NAME = 'kruti agrawal';

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

interface ExperienceState {
  phase: Phase;
  /** Always true — sound is on by default for the immersive experience. */
  audioEnabled: boolean;
  /** Runtime mute toggle (independent of `audioEnabled`). */
  muted: boolean;
  /** Whether the audio engine has been unlocked by a user gesture. */
  audioUnlocked: boolean;
  /** Current OS search input value. */
  typed: string;

  isMatch: () => boolean;
  atOrAfter: (phase: Phase) => boolean;

  setPhase: (phase: Phase) => void;
  toggleMute: () => void;
  setTyped: (value: string) => void;
  reset: () => void;
}

const phaseIndex = (phase: Phase) => PHASES.indexOf(phase);

export const useExperience = create<ExperienceState>((set, get) => ({
  // INTRO DISABLED (low-spec PCs lagged on the laptop zoom / portal tunnel): land straight in the room.
  // To restore the cinematic, set this back to 'S1_FADEIN' (and the same in reset() below).
  // phase: 'S1_FADEIN',
  phase: 'S10_ROOM',
  audioEnabled: true,
  muted: false,
  audioUnlocked: true,
  typed: '',

  isMatch: () => normalizeName(get().typed) === TARGET_NAME,
  atOrAfter: (phase) => phaseIndex(get().phase) >= phaseIndex(phase),

  setPhase: (phase) => set({ phase }),

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  setTyped: (value) => set({ typed: value }),

  reset: () =>
    // set({ phase: 'S1_FADEIN', typed: '', audioEnabled: true, muted: false, audioUnlocked: true }),
    set({ phase: 'S10_ROOM', typed: '', audioEnabled: true, muted: false, audioUnlocked: true }),
}));
