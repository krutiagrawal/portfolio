/**
 * Role -> file map for every sound in the intro. Filenames are the raw asset
 * names shipped in /public/audio (URL-encoded at load time).
 */
export type AudioRole =
  | 'rain'
  | 'room'
  | 'startup'
  | 'portalAmbience'
  | 'portalWhoosh'
  | 'click';

interface AudioDef {
  file: string;
  /** Target volume once faded in (0..1). */
  volume: number;
  loop: boolean;
  /** Whether this is an ambient bed (fades) or a one-shot. */
  bed: boolean;
}

const DIR = '/audio/';

export const AUDIO: Record<AudioRole, AudioDef> = {
  rain: {
    file: 'dragon-studio-lo-fi-rain-sounds-444804.mp3',
    volume: 0.32,
    loop: true,
    bed: true,
  },
  room: {
    file: 'freesound_community-big-room-ambience-1-77517.mp3',
    volume: 0.22,
    loop: true,
    bed: true,
  },
  startup: {
    file: 'freesound_community-computer_einschalten_ohne_rauschen-69808.mp3',
    volume: 0.6,
    loop: false,
    bed: false,
  },
  portalAmbience: {
    file: 'freesound_community-portal_idle-34022.mp3',
    volume: 0.5,
    loop: true,
    bed: true,
  },
  portalWhoosh: {
    file: 'alexzavesa-woosh-glitch-4-463014.mp3',
    volume: 0.7,
    loop: false,
    bed: false,
  },
  click: {
    file: 'mixkit-mouse-click-close-1113.wav',
    volume: 0.8,
    loop: false,
    bed: false,
  },
};

export const audioSrc = (role: AudioRole): string =>
  DIR + encodeURIComponent(AUDIO[role].file);

/** Default crossfade durations (seconds). */
export const FADE = {
  in: 2.4,
  out: 1.6,
  quick: 0.8,
};
