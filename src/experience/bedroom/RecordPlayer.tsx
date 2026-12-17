'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Howl } from 'howler';
import { useBedroom } from '@/state/bedroomStore';
import { audioEngine } from '@/audio/audioEngine';
import { Box, Cyl, C } from './parts';
import { makeVinylTexture } from './extraTextures';
import { TapHint } from './TapHint';

const TEAL = '#35a39b';
const TEAL_DARK = '#27807a';
const CREAM = '#f6e6bf';
const BRASS = '#d9a441';

const ARM_REST = -0.2; // parked clear of the record, off to the side
const ARM_PLAY = 0.5; // needle in the outer groove
const ARM_SPAN = 0.42; // how far it creeps inward over the song

function makeGrilleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d6b67a';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) {
    ctx.fillStyle = i % 8 ? 'rgba(120,80,30,0.35)' : 'rgba(255,240,200,0.25)';
    ctx.fillRect(0, i, 128, 2);
    ctx.fillRect(i, 0, 2, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 4);
  return t;
}

function makeNoteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♪', 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Streams "La Vie en Rose" while `record` is on; fades in/out and ducks the room ambience. */
function useRecordAudio(playing: boolean) {
  const howl = useRef<Howl | null>(null);
  const soundId = useRef<number | undefined>(undefined);
  const stopTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    howl.current = new Howl({ src: ['/audio/la-vie-en-rose.mp3'], loop: true, volume: 0, html5: true, preload: true });
    return () => {
      window.clearTimeout(stopTimer.current);
      howl.current?.unload();
      howl.current = null;
      audioEngine.setBedLevel('room', 1, 0.5);
    };
  }, []);

  useEffect(() => {
    const h = howl.current;
    if (!h) return;
    window.clearTimeout(stopTimer.current);
    if (playing) {
      if (soundId.current === undefined || !h.playing(soundId.current)) soundId.current = h.play(soundId.current);
      h.fade(h.volume() as number, 0.6, 900, soundId.current);
      audioEngine.setBedLevel('room', 0.3, 0.9);
    } else if (soundId.current !== undefined) {
      const id = soundId.current;
      h.fade(h.volume() as number, 0, 350, id);
      stopTimer.current = window.setTimeout(() => h.pause(id), 380);
      audioEngine.setBedLevel('room', 1, 0.9);
    }
  }, [playing]);
}

/**
 * Suitcase record player: teal case, lid propped open against the wall, a spinning
 * "La Vie en Rose" LP and a tonearm that lowers the needle. Faces local +x.
 * Click it to lift the needle (music + spin stop) or drop it again.
 */
export function RecordPlayer({ pos = [0, 0, 0], rotY = 0, scale = 1 }: { pos?: [number, number, number]; rotY?: number; scale?: number }) {
  const playing = useBedroom((s) => s.record);
  const toggle = useBedroom((s) => s.toggleRecord);
  const setHover = useBedroom((s) => s.setHover);
  const view = useBedroom((s) => s.view);
  const [hovered, setHovered] = useState(false);
  useRecordAudio(playing);

  const vinylTex = useMemo(() => makeVinylTexture(), []);
  const grille = useMemo(() => makeGrilleTexture(), []);
  const noteTex = useMemo(() => makeNoteTexture(), []);

  const platter = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const armLift = useRef<THREE.Group>(null);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const notes = useRef<(THREE.Mesh | null)[]>([]);
  const state = useRef({ speed: 0, angle: ARM_REST, lift: 1, progress: 0 });

  useFrame((_, dt) => {
    const s = state.current;
    const d = Math.min(dt, 0.05);
    // platter spins up / winds down
    s.speed += ((playing ? 3.4 : 0) - s.speed) * Math.min(1, d * (playing ? 1.6 : 2.4));
    if (platter.current) platter.current.rotation.y -= s.speed * d;
    // tonearm: swings out, drops the needle; creeps inward while playing
    const needle = playing ? 1 : 0;
    s.lift += ((playing ? 0 : 1) - s.lift) * Math.min(1, d * 3.2);
    if (playing && s.lift < 0.2) s.progress = Math.min(1, s.progress + d / 70);
    const target = playing ? ARM_PLAY + s.progress * ARM_SPAN : ARM_REST;
    // swing only once airborne so the needle never drags across the vinyl
    const swingRate = needle ? (s.lift < 0.6 ? 1.3 : 0.35) : s.lift > 0.5 ? 1.5 : 0.4;
    s.angle += (target - s.angle) * Math.min(1, d * swingRate);
    if (arm.current) arm.current.rotation.y = s.angle;
    if (armLift.current) armLift.current.rotation.z = s.lift * 0.24;
    if (led.current) led.current.emissiveIntensity = 0.3 + (playing ? 1.8 + Math.sin(performance.now() / 350) * 0.3 : 0);
    // floating notes
    const t = performance.now() / 1000;
    notes.current.forEach((n, i) => {
      if (!n) return;
      const ph = (t * 0.28 + i / 3) % 1;
      n.position.set(0.05 + Math.sin(ph * 6 + i * 2) * 0.1, 0.35 + ph * 0.55, 0.1 + i * 0.1 - 0.1);
      n.scale.setScalar(playing ? 0.1 * Math.sin(Math.PI * ph) : 0.0001);
      (n.material as THREE.MeshBasicMaterial).opacity = playing ? Math.sin(Math.PI * ph) * 0.9 : 0;
    });
  });

  const label = playing ? 'Lift the needle to pause “La Vie en Rose”' : 'Drop the needle to play “La Vie en Rose”';

  return (
    <group
      position={pos}
      rotation={[0, rotY, 0]}
      scale={scale}
      onPointerOver={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHovered(true);
        setHover(label);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        setHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        toggle();
        useBedroom.getState().markSeen('record');
        setHover(null);
      }}
    >
      <TapHint id="record" position={[-0.1, 0.55, 0]} px={36} />
      {/* invisible, generous hit volume covering case + open lid */}
      <mesh position={[-0.1, 0.3, 0]} visible={false}>
        <boxGeometry args={[0.7, 0.7, 0.62]} />
      </mesh>

      {/* ---- case ---- */}
      <Box size={[0.42, 0.13, 0.56]} pos={[0, 0.065, 0]} color={TEAL} rough={0.55} radius={0.018} />
      <Box size={[0.435, 0.014, 0.575]} pos={[0, 0.123, 0]} color={CREAM} rough={0.5} radius={0.006} />
      <Box size={[0.43, 0.012, 0.57]} pos={[0, 0.006, 0]} color={TEAL_DARK} radius={0.005} />
      {/* deck plate */}
      <Box size={[0.395, 0.01, 0.535]} pos={[0, 0.135, 0]} color="#efe0b8" rough={0.4} metal={0.15} />
      {/* brass latches */}
      {[-0.17, 0.17].map((z) => (
        <Box key={z} size={[0.012, 0.03, 0.05]} pos={[0.218, 0.108, z]} color={BRASS} metal={0.7} rough={0.3} radius={0.003} />
      ))}
      {/* feet */}
      {[[-0.17, -0.23], [0.17, -0.23], [-0.17, 0.23], [0.17, 0.23]].map(([x, z]) => (
        <Cyl key={`${x}${z}`} r={0.014} h={0.014} pos={[x, -0.004, z]} color="#2a2420" />
      ))}

      {/* ---- platter + LP ---- */}
      <Cyl r={0.196} h={0.012} pos={[0.0, 0.146, -0.045]} color="#b9b4aa" rough={0.3} />
      <group ref={platter} position={[0.0, 0.156, -0.045]}>
        <Cyl r={0.188} h={0.006} color="#1a1517" rough={0.35} />
        <mesh position={[0, 0.0032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.188, 64]} />
          <meshStandardMaterial map={vinylTex} roughness={0.28} metalness={0.25} />
        </mesh>
        <Cyl r={0.005} h={0.02} pos={[0, 0.012, 0]} color={BRASS} />
      </group>

      {/* ---- tonearm ---- */}
      <Cyl r={0.036} h={0.022} pos={[-0.135, 0.15, 0.2]} color={BRASS} rough={0.3} />
      <group position={[-0.135, 0.168, 0.2]}>
        <group ref={arm} rotation={[0, ARM_REST, 0]}>
          <group ref={armLift}>
            {/* tube */}
            <mesh position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.0075, 0.0075, 0.29, 10]} />
              <meshStandardMaterial color="#f1d98c" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* counterweight */}
            <Cyl r={0.022} h={0.05} pos={[-0.05, 0, 0]} rot={[0, 0, Math.PI / 2]} color="#2f2a27" />
            {/* headshell + needle */}
            <Box size={[0.06, 0.012, 0.028]} pos={[0.305, -0.003, 0]} color="#c4271f" rough={0.5} />
            <mesh position={[0.318, -0.015, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.003, 0.014, 8]} />
              <meshStandardMaterial color="#e9d9a8" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ---- controls ---- */}
      {[-0.2, -0.13].map((z) => (
        <Cyl key={z} r={0.014} h={0.016} pos={[0.17, 0.148, z]} color={BRASS} rough={0.3} />
      ))}
      <mesh position={[0.17, 0.142, 0.2]}>
        <sphereGeometry args={[0.009, 12, 10]} />
        <meshStandardMaterial ref={led} color="#ff5a3c" emissive="#ff3a1c" emissiveIntensity={0.3} toneMapped={false} />
      </mesh>

      {/* ---- lid, hinged at the back and propped open against the wall ---- */}
      <group position={[-0.215, 0.128, 0]} rotation={[0, 0, 1.95]}>
        <Box size={[0.43, 0.07, 0.57]} pos={[0.215, 0.035, 0]} color={TEAL} rough={0.55} radius={0.016} />
        <Box size={[0.445, 0.012, 0.585]} pos={[0.215, 0.002, 0]} color={CREAM} rough={0.5} radius={0.005} />
        {/* speaker grille cloth on the inside face */}
        <mesh position={[0.215, -0.0045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.37, 0.5]} />
          <meshStandardMaterial map={grille} roughness={1} />
        </mesh>
        <mesh position={[0.215, -0.0055, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.07, 0.078, 32]} />
          <meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.35} />
        </mesh>
        <Box size={[0.07, 0.003, 0.025]} pos={[0.06, -0.006, 0]} color={BRASS} metal={0.7} rough={0.3} />
        {/* carry handle on the outside (back) face */}
        <mesh position={[0.215, 0.07, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.07, 0.007, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#6b3f22" roughness={0.6} />
        </mesh>
      </group>

      {/* ---- floating notes ---- */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => {
            notes.current[i] = m;
          }} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={noteTex} color={i === 1 ? '#ff8a5c' : '#ffcf5c'} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}

      {/* hover halo */}
      {hovered && view === 'room' && (
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.4, 48]} />
          <meshBasicMaterial color={C.warm} transparent opacity={0.8} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}
