import { create } from 'zustand';

/**
 * The linear cinematic is modelled as an explicit phase machine. Most transitions
 * are time-driven (the GSAP master timeline calls `setPhase`), a few are
 * input-driven (the visitor choosing audio, typing the name, pressing Enter).
 */
export const PHASES = [
  'GATE', // sound-choice splash (also the browser gesture unlock)
  'S1_FADEIN', // fade from black into the room
  'S2_LID_OPEN', // laptop lid opens on its own, boot begins
  'S3_BOOT', // screen powers on, keyboard lights
  'S4_OS_READY', // OS search UI appears, placeholder morphs to hint
  'S5_TYPING', // visitor types "Kruti Agrawal"
  'S6_SEARCHING', // Enter pressed, Searching...
  'S7_IDENTITY', // Identity Found, beat
  'S8_PORTAL_FORM', // monitor becomes a liquid-glass portal, camera dives in
  'S9_TUNNEL', // flight through the abstract tunnel
  'S10_COMING_SOON', // arrival
] as const;

export type Phase = (typeof PHASES)[number];

export const TARGET_NAME = 'kruti agrawal';

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

interface ExperienceState {
  phase: Phase;
  /** Visitor opted into sound at the gate. */
  audioEnabled: boolean;
  /** Runtime mute toggle (independent of the initial opt-in). */
  muted: boolean;
  /** Whether the audio engine has been unlocked by a user gesture. */
  audioUnlocked: boolean;
  /** Current OS search input value. */
  typed: string;

  isMatch: () => boolean;
  atOrAfter: (phase: Phase) => boolean;

  setPhase: (phase: Phase) => void;
  /** Resolve the gate: begin the experience with or without sound. */
  chooseAudio: (enabled: boolean) => void;
  toggleMute: () => void;
  setTyped: (value: string) => void;
  reset: () => void;
}

const phaseIndex = (phase: Phase) => PHASES.indexOf(phase);

export const useExperience = create<ExperienceState>((set, get) => ({
  phase: 'GATE',
  audioEnabled: false,
  muted: false,
  audioUnlocked: false,
  typed: '',

  isMatch: () => normalizeName(get().typed) === TARGET_NAME,
  atOrAfter: (phase) => phaseIndex(get().phase) >= phaseIndex(phase),

  setPhase: (phase) => set({ phase }),

  chooseAudio: (enabled) =>
    set({
      audioEnabled: enabled,
      muted: !enabled,
      audioUnlocked: true,
      phase: 'S1_FADEIN',
    }),

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  setTyped: (value) => set({ typed: value }),

  reset: () =>
    set({ phase: 'GATE', typed: '', audioEnabled: false, muted: false, audioUnlocked: false }),
}));
