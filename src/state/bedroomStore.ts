import { create } from 'zustand';

/**
 * What the visitor is looking at. 'laptop' / 'skills' fly the camera to the monitor;
 * 'education' / 'experience' fly it to the bookshelf / corkboard and open a side card;
 * 'contact' and 'about' open a side card over the room (the letter on the desk; the menu).
 */
export type BedroomView = 'room' | 'laptop' | 'certificate' | 'education' | 'experience' | 'skills' | 'contact' | 'about';

/** The views that are an info panel over a focused object (not the plain room or a lightbox). */
export const PANEL_VIEWS: BedroomView[] = ['education', 'experience', 'skills', 'contact', 'about'];

interface BedroomState {
  view: BedroomView;
  /** Index into CERTS of the certificate shown in the lightbox. */
  activeCert: number;
  /** Index into EXPERIENCE of the job to open first in the experience card (the note tapped on the corkboard). */
  activeJob: number;
  /** Label of the interactive object currently under the cursor. */
  hover: string | null;
  /** Whether the record player is spinning and "La Vie en Rose" is playing. */
  record: boolean;
  /** Interactive objects the visitor has already tapped, so their touch hint ring stops pulsing. */
  seen: Record<string, boolean>;
  setView: (view: BedroomView) => void;
  openCert: (index: number) => void;
  openJob: (index: number) => void;
  setHover: (label: string | null) => void;
  toggleRecord: () => void;
  markSeen: (id: string) => void;
}

export const useBedroom = create<BedroomState>((set) => ({
  view: 'room',
  activeCert: 0,
  activeJob: 0,
  hover: null,
  record: true,
  seen: {},
  setView: (view) => set({ view }),
  openCert: (activeCert) => set({ activeCert, view: 'certificate' }),
  openJob: (activeJob) => set({ activeJob, view: 'experience' }),
  setHover: (hover) => set({ hover }),
  toggleRecord: () => set((s) => ({ record: !s.record })),
  markSeen: (id) => set((s) => (s.seen[id] ? s : { seen: { ...s.seen, [id]: true } })),
}));
