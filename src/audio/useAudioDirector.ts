'use client';

import { useEffect, useRef } from 'react';
import { useExperience, type Phase } from '@/state/experienceStore';
import { audioEngine } from './audioEngine';
import { FADE } from '@/config/audio.config';

/**
 * Maps phase transitions to audio cues. Runs once at the app root. Every cue is
 * a fade or a one-shot — nothing starts or stops abruptly.
 */
export function useAudioDirector(): void {
  const phase = useExperience((s) => s.phase);
  const muted = useExperience((s) => s.muted);
  const audioUnlocked = useExperience((s) => s.audioUnlocked);
  const prevPhase = useRef<Phase | null>(null);

  // Keep the global mute in sync.
  useEffect(() => {
    audioEngine.setMuted(muted);
  }, [muted]);

  // Preload decoders as soon as the engine is unlocked.
  useEffect(() => {
    if (audioUnlocked) {
      audioEngine.unlock();
      audioEngine.preloadAll();
    }
  }, [audioUnlocked]);

  useEffect(() => {
    if (!audioUnlocked) return;
    const from = prevPhase.current;
    prevPhase.current = phase;

    switch (phase) {
      case 'S1_FADEIN':
        // Establish the cozy room: rain + room ambience swell up from silence.
        audioEngine.fadeInBed('rain', FADE.in);
        audioEngine.fadeInBed('room', FADE.in);
        break;
      case 'S2_LID_OPEN':
        // Laptop wakes: startup/boot sound.
        audioEngine.play('startup');
        break;
      case 'S6_SEARCHING':
        audioEngine.play('click');
        break;
      case 'S8_PORTAL_FORM':
        // Portal takes over: its idle bed rises, room recedes.
        audioEngine.fadeInBed('portalAmbience', FADE.in);
        audioEngine.fadeOutBed('room', FADE.out);
        break;
      case 'S9_TUNNEL':
        audioEngine.play('portalWhoosh');
        audioEngine.fadeOutBed('rain', FADE.out);
        break;
      default:
        break;
    }

    // Suppress unused warning while keeping the transition available for tuning.
    void from;
  }, [phase, audioUnlocked]);
}
