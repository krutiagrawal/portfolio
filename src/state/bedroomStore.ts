import { create } from 'zustand';

export type BedroomView = 'room' | 'laptop' | 'certificate';

interface BedroomState {
  view: BedroomView;
  /** Index into CERTS of the certificate shown in the lightbox. */
  activeCert: number;
  /** Label of the interactive object currently under the cursor. */
  hover: string | null;
  /** Whether the record player is spinning and "La Vie en Rose" is playing. */
  record: boolean;
  /** Interactive objects the visitor has already tapped, so their touch hint ring stops pulsing. */
  seen: Record<string, boolean>;
  setView: (view: BedroomView) => void;
  openCert: (index: number) => void;
  setHover: (label: string | null) => void;
  toggleRecord: () => void;
  markSeen: (id: string) => void;
}

export const useBedroom = create<BedroomState>((set) => ({
  view: 'room',
  activeCert: 0,
  hover: null,
  record: true,
  seen: {},
  setView: (view) => set({ view }),
  openCert: (activeCert) => set({ activeCert, view: 'certificate' }),
  setHover: (hover) => set({ hover }),
  toggleRecord: () => set((s) => ({ record: !s.record })),
  markSeen: (id) => set((s) => (s.seen[id] ? s : { seen: { ...s.seen, [id]: true } })),
}));
