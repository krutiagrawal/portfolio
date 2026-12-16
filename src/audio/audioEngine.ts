import { Howl, Howler } from 'howler';
import { AUDIO, audioSrc, FADE, type AudioRole } from '@/config/audio.config';

/**
 * Thin imperative wrapper over Howler. One Howl per role, created lazily. Beds
 * fade; one-shots just play. All starts/stops are ramped so nothing pops.
 */
class AudioEngine {
  private howls = new Map<AudioRole, Howl>();
  private ids = new Map<AudioRole, number>();
  private unlocked = false;

  private get(role: AudioRole): Howl {
    let howl = this.howls.get(role);
    if (!howl) {
      const def = AUDIO[role];
      howl = new Howl({
        src: [audioSrc(role)],
        loop: def.loop,
        volume: 0,
        preload: true,
        html5: def.bed, // stream long ambient beds, decode short one-shots
      });
      this.howls.set(role, howl);
    }
    return howl;
  }

  /** Warm up decoders for everything so cues are instant. */
  preloadAll(): void {
    (Object.keys(AUDIO) as AudioRole[]).forEach((role) => this.get(role));
  }

  unlock(): void {
    this.unlocked = true;
    // Touching the context inside a user gesture resumes it on Safari/Chrome.
    const ctx = Howler.ctx;
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  /** Fade a looping bed up to its configured volume, starting it if needed. */
  fadeInBed(role: AudioRole, duration = FADE.in): void {
    if (!this.unlocked) return;
    const howl = this.get(role);
    const def = AUDIO[role];
    let id = this.ids.get(role);
    if (id === undefined || !howl.playing(id)) {
      id = howl.play();
      this.ids.set(role, id);
    }
    howl.fade(howl.volume(id) as number, def.volume, duration * 1000, id);
  }

  fadeOutBed(role: AudioRole, duration = FADE.out): void {
    const howl = this.howls.get(role);
    const id = this.ids.get(role);
    if (!howl || id === undefined) return;
    howl.fade(howl.volume(id) as number, 0, duration * 1000, id);
    window.setTimeout(() => howl.stop(id), duration * 1000 + 50);
    this.ids.delete(role);
  }

  /** Ease a running bed to a fraction of its configured volume (ducking under music). */
  setBedLevel(role: AudioRole, level: number, duration = 0.6): void {
    const howl = this.howls.get(role);
    const id = this.ids.get(role);
    if (!howl || id === undefined) return;
    howl.fade(howl.volume(id) as number, AUDIO[role].volume * level, duration * 1000, id);
  }

  /** Play a one-shot at its configured volume. */
  play(role: AudioRole): void {
    if (!this.unlocked) return;
    const howl = this.get(role);
    const id = howl.play();
    howl.volume(AUDIO[role].volume, id);
  }

  setMuted(muted: boolean): void {
    Howler.mute(muted);
  }

  stopAll(): void {
    this.howls.forEach((h) => h.stop());
    this.ids.clear();
  }
}

/** Module-level singleton — audio state should outlive component remounts. */
export const audioEngine = new AudioEngine();
