'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { Box, Cyl, Ball, Plant, Books, C } from './parts';
import { ROOM, WINDOW } from './Shell';
import { makePosterTexture } from './textures';
import { makeRugTexture } from './extraTextures';
import { Prop } from './Prop';
import { useBedroom } from '@/state/bedroomStore';
import { RecordPlayer } from './RecordPlayer';
import { CoffeeMaker } from './CoffeeMaker';
import { CupOnSaucer } from './Cup';
import { makeFurTexture } from './extraTextures';
import { TapHint } from './TapHint';
import { CareerBoard } from './CareerBoard';
import { EducationMarker } from './EducationMarker';
import { ContactLetter } from './ContactLetter';
import { EDUCATION_COLORS } from '@/data/profile';

const H = ROOM.half;

function Poster({ kind, pos, size }: { kind: 'grow' | 'code'; pos: [number, number, number]; size: [number, number] }) {
  const tex = useMemo(() => makePosterTexture(kind), [kind]);
  return (
    <group position={pos}>
      <Box size={[size[0] + 0.05, size[1] + 0.05, 0.03]} color="#2a2a30" cast={false} />
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={size} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Mushroom lamp: bright dome + stem. */
function MushroomLamp({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <Cyl r={0.06} h={0.03} pos={[0, 0.015, 0]} color={C.woodDark} />
      <Cyl r={0.025} rTop={0.03} h={0.12} pos={[0, 0.09, 0]} color="#e9dcc8" />
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#fff0cf" emissive="#ffc46b" emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Penguin({ pos, rotY = 0, scale = 1 }: { pos: [number, number, number]; rotY?: number; scale?: number }) {
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      <Ball r={0.13} pos={[0, 0.13, 0]} scale={[1, 1.05, 0.9]} color="#3a3d45" />
      <Ball r={0.1} pos={[0, 0.115, 0.075]} scale={[0.9, 1, 0.5]} color="#f1eee9" />
      <Ball r={0.085} pos={[0, 0.3, 0.01]} color="#3a3d45" />
      <Ball r={0.05} pos={[0, 0.285, 0.065]} scale={[1, 0.8, 0.5]} color="#f1eee9" />
      <Ball r={0.018} pos={[-0.03, 0.315, 0.085]} color="#111" />
      <Ball r={0.018} pos={[0.03, 0.315, 0.085]} color="#111" />
      <Ball r={0.022} pos={[0, 0.29, 0.095]} scale={[1.4, 0.7, 1]} color="#f0a73a" />
      <Ball r={0.05} pos={[-0.14, 0.14, 0]} scale={[0.5, 1, 0.7]} color="#33363d" />
      <Ball r={0.05} pos={[0.14, 0.14, 0]} scale={[0.5, 1, 0.7]} color="#33363d" />
      <Ball r={0.035} pos={[-0.06, 0.01, 0.06]} scale={[1.2, 0.5, 1.4]} color="#f0a73a" />
      <Ball r={0.035} pos={[0.06, 0.01, 0.06]} scale={[1.2, 0.5, 1.4]} color="#f0a73a" />
    </group>
  );
}

function OfficeChair() {
  // Local +z is the BACK of the chair; seat faces -z.
  return (
    <group>
      <Box size={[0.52, 0.09, 0.5]} pos={[0, 0.5, 0]} color="#222428" rough={0.9} />
      <Box size={[0.5, 0.62, 0.08]} pos={[0, 0.88, 0.26]} rot={[-0.12, 0, 0]} color="#26282d" rough={0.9} />
      <Box size={[0.06, 0.04, 0.3]} pos={[-0.3, 0.68, 0.0]} color="#17181b" />
      <Box size={[0.06, 0.04, 0.3]} pos={[0.3, 0.68, 0.0]} color="#17181b" />
      <Box size={[0.04, 0.2, 0.04]} pos={[-0.3, 0.58, 0.1]} color="#17181b" />
      <Box size={[0.04, 0.2, 0.04]} pos={[0.3, 0.58, 0.1]} color="#17181b" />
      <Cyl r={0.035} h={0.3} pos={[0, 0.3, 0]} color="#17181b" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <Box size={[0.3, 0.035, 0.06]} pos={[0.15, 0.1, 0]} color="#17181b" />
            <Ball r={0.035} pos={[0.3, 0.04, 0]} color="#111" />
          </group>
        );
      })}
    </group>
  );
}

function Desk() {
  const view = useBedroom((s) => s.view);
  const legs: [number, number][] = [
    [-3.1, -2.03],
    [-2.5, -2.03],
    [-3.1, 0.73],
    [-2.5, 0.73],
  ];
  return (
    <group>
      {/* top */}
      <Box size={[0.8, 0.055, 2.9]} pos={[-2.8, 0.75, -0.65]} color={C.woodLight} rough={0.6} />
      {legs.map(([x, z], i) => (
        <Box key={i} size={[0.05, 0.725, 0.05]} pos={[x, 0.3625, z]} color={C.steel} metal={0.3} rough={0.5} />
      ))}
      {[-2.03, 0.73].map((z) => (
        <Box key={z} size={[0.62, 0.04, 0.04]} pos={[-2.8, 0.1, z]} color={C.steel} />
      ))}
      <Box size={[0.04, 0.04, 2.8]} pos={[-2.52, 0.68, -0.65]} color={C.steel} />

      {/* (the monitor is the clickable <Computer />) */}

      {/* desk mat, keyboard, mouse */}
      <Box size={[0.42, 0.006, 0.95]} pos={[-2.62, 0.781, -0.78]} color="#1d1f26" rough={0.95} receive />
      <Box size={[0.15, 0.018, 0.44]} pos={[-2.66, 0.793, -0.88]} color="#23252c" />
      <Box size={[0.145, 0.004, 0.43]} pos={[-2.66, 0.803, -0.88]} color="#3b6cff" emissive="#3b6cff" emissiveIntensity={0.8} />
      <Ball r={0.035} pos={[-2.62, 0.795, -0.3]} scale={[1.1, 0.55, 1.5]} color="#222" />

      {/* bottle, plant, figurine, small plant */}
      <Cyl r={0.05} h={0.28} pos={[-2.95, 0.92, -0.15]} color="#17181c" rough={0.4} />
      <Plant pos={[-3.0, 0.78, -1.55]} scale={0.8} leaves={7} seed={11} />
      <Ball r={0.05} pos={[-2.9, 0.84, -1.35]} scale={[1, 1.1, 0.9]} color="#d6b48f" />
      <Plant pos={[-2.9, 0.78, -0.4]} scale={0.55} leaves={6} seed={5} potColor="#d9cdbd" />

      {/* chair */}
      <group position={[-1.75, 0, -0.55]} rotation={[0, Math.PI / 2 + 0.12, 0]} visible={view !== 'laptop' && view !== 'skills'}>
        <OfficeChair />
      </group>

      {/* PC under the desk, near end */}
      <Box size={[0.4, 0.5, 0.38]} pos={[-2.9, 0.25, 0.75]} color="#1f1f23" />
      <Box size={[0.01, 0.4, 0.3]} pos={[-2.695, 0.25, 0.75]} color="#2c2d33" />
    </group>
  );
}

function Bed() {
  const view = useBedroom((s) => s.view);
  // Faces +z, headboard against the back wall (z = -H). Hidden while the camera is square-on to the
  // bookshelf: its near plane would slice the bed open.
  return (
    <group position={[1.25, 0, 0]} visible={view !== 'education'}>
      <Box size={[2.1, 1.0, 0.1]} pos={[0, 0.5, -H + 0.08]} color={C.wood} rough={0.6} radius={0.03} />
      <Box size={[2.0, 0.22, 2.25]} pos={[0, 0.2, -H + 1.2]} color={C.woodDark} rough={0.6} radius={0.03} />
      {[-0.95, 0.95].map((x) => (
        <Box key={x} size={[0.08, 0.1, 0.08]} pos={[x, 0.05, -0.95]} color={C.woodDark} />
      ))}
      <Box size={[1.9, 0.22, 2.1]} pos={[0, 0.42, -H + 1.2]} color={C.sheet} rough={0.95} radius={0.06} />
      {/* duvet */}
      <Box size={[1.96, 0.14, 1.5]} pos={[0, 0.58, -H + 1.65]} color={C.duvet} rough={0.95} radius={0.07} />
      <Box size={[1.96, 0.07, 0.3]} pos={[0, 0.63, -H + 1.0]} color={C.duvetDark} rough={0.95} radius={0.03} />
      <Box size={[1.98, 0.3, 0.08]} pos={[0, 0.45, -H + 2.4]} color={C.duvet} rough={0.95} radius={0.035} />
      {/* mustard throw folded across the foot */}
      <Box size={[1.9, 0.05, 0.42]} pos={[0, 0.67, -H + 2.05]} color="#f0b43a" rough={1} radius={0.02} rot={[0.0, 0, 0]} />
      <Box size={[1.9, 0.012, 0.06]} pos={[0, 0.7, -H + 1.87]} color="#fff0c4" rough={1} />
      {/* pillows */}
      <Box size={[0.8, 0.17, 0.46]} pos={[-0.45, 0.63, -H + 0.45]} rot={[0.14, 0.05, 0]} color={C.pillow} rough={0.95} radius={0.07} />
      <Box size={[0.8, 0.17, 0.46]} pos={[0.45, 0.63, -H + 0.45]} rot={[0.14, -0.05, 0]} color={C.pillow} rough={0.95} radius={0.07} />
      <Box size={[0.62, 0.16, 0.4]} pos={[0.0, 0.74, -H + 0.7]} rot={[0.3, 0.12, 0]} color="#f08a3c" rough={0.95} radius={0.07} />
      <Box size={[0.4, 0.14, 0.4]} pos={[-0.7, 0.72, -H + 0.95]} rot={[0.4, -0.3, 0.2]} color="#f3c14a" rough={0.95} radius={0.06} />
      <Penguin pos={[0.55, 0.64, -H + 1.05]} rotY={-0.4} scale={1.25} />
    </group>
  );
}

function Nightstand() {
  const z = -H + 0.27;
  return (
    <group position={[-0.25, 0, z]}>
      <Box size={[0.62, 0.62, 0.5]} pos={[0, 0.31, 0]} color={C.wood} rough={0.6} />
      <Box size={[0.66, 0.04, 0.54]} pos={[0, 0.64, 0]} color={C.woodLight} rough={0.5} />
      <Box size={[0.5, 0.14, 0.02]} pos={[0, 0.2, 0.255]} color={C.woodDark} />
      <Box size={[0.5, 0.14, 0.02]} pos={[0, 0.4, 0.255]} color={C.woodDark} />
      <Box size={[0.12, 0.02, 0.02]} pos={[0, 0.2, 0.275]} color="#cdbfae" />
      <Box size={[0.12, 0.02, 0.02]} pos={[0, 0.4, 0.275]} color="#cdbfae" />
      <MushroomLamp pos={[-0.1, 0.66, -0.03]} />
      <Plant pos={[0.2, 0.66, 0.0]} scale={0.7} leaves={7} seed={21} />
    </group>
  );
}

/** One degree: a fat cloth-bound book with gold bands, standing out from the filler books. */
function DegreeBook({ x, color, h }: { x: number; color: string; h: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Box size={[0.085, h, 0.3]} pos={[0, h / 2, 0]} color={color} rough={0.7} />
      <Box size={[0.088, 0.03, 0.302]} pos={[0, h * 0.72, 0]} color="#e8c36a" rough={0.35} metal={0.4} cast={false} />
      <Box size={[0.088, 0.03, 0.302]} pos={[0, h * 0.2, 0]} color="#e8c36a" rough={0.35} metal={0.4} cast={false} />
    </group>
  );
}

function Bookshelf() {
  const view = useBedroom((s) => s.view);
  const setView = useBedroom((s) => s.setView);
  const setHover = useBedroom((s) => s.setHover);
  const w = 1.0;
  const d = 0.42;
  const hgt = 2.6;
  const z = -H + 0.075 + d / 2;
  const shelfY = [0.78, 1.18, 1.58, 1.98, 2.38];
  return (
    <group
      position={[-H + 0.075 + w / 2, 0, z]}
      onPointerOver={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHover('See my education');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (view !== 'room') return;
        e.stopPropagation();
        setHover(null);
        document.body.style.cursor = '';
        useBedroom.getState().markSeen('shelf');
        setView('education');
      }}
    >
      <TapHint id="shelf" position={[0.17, hgt + 0.14, 0.2]} px={36} />
      <EducationMarker top={hgt} />
      {/* the degrees: one book each, in the order they were earned */}
      <group position={[0.02, 1.995, 0]}>
        <DegreeBook x={0.04} color={EDUCATION_COLORS[0]} h={0.33} />
        <DegreeBook x={0.14} color={EDUCATION_COLORS[1]} h={0.29} />
        <DegreeBook x={0.24} color={EDUCATION_COLORS[2]} h={0.34} />
      </group>
      <Box size={[0.04, hgt, d]} pos={[-w / 2 + 0.02, hgt / 2, 0]} color={C.wood} />
      <Box size={[0.04, hgt, d]} pos={[w / 2 - 0.02, hgt / 2, 0]} color={C.wood} />
      <Box size={[w, hgt, 0.02]} pos={[0, hgt / 2, -d / 2 + 0.012]} color={C.woodDark} cast={false} />
      <Box size={[w, 0.04, d]} pos={[0, hgt, 0]} color={C.woodLight} />
      <Box size={[w - 0.04, 0.78, d - 0.02]} pos={[0, 0.39, 0.0]} color={C.wood} rough={0.6} />
      <Box size={[0.46, 0.7, 0.02]} pos={[-0.235, 0.39, d / 2 - 0.005]} color={C.woodLight} />
      <Box size={[0.46, 0.7, 0.02]} pos={[0.235, 0.39, d / 2 - 0.005]} color={C.woodLight} />
      <Box size={[0.02, 0.1, 0.03]} pos={[-0.04, 0.4, d / 2 + 0.015]} color="#cdbfae" />
      <Box size={[0.02, 0.1, 0.03]} pos={[0.04, 0.4, d / 2 + 0.015]} color="#cdbfae" />
      {shelfY.map((y, i) => (
        <Box key={y} size={[w - 0.04, 0.03, d - 0.02]} pos={[0, y, 0]} color={C.woodLight} />
      ))}
      <Books count={9} seed={2} maxH={0.34} depth={0.28} pos={[-0.43, 0.795, 0]} />
      <Books count={8} seed={3} maxH={0.34} depth={0.28} pos={[-0.3, 1.195, 0]} />
      <Books count={7} seed={4} maxH={0.34} depth={0.28} pos={[-0.43, 1.595, 0]} />
      <Plant pos={[0.2, 1.21, 0.0]} scale={0.6} leaves={6} seed={31} />
      <Books count={6} seed={9} maxH={0.34} depth={0.28} pos={[-0.4, 1.995, 0]} />
      <Plant pos={[0.2, 2.4, 0.0]} scale={0.36} leaves={8} seed={41} vine />
      <Plant pos={[0.28, 1.61, 0.04]} scale={0.55} leaves={6} seed={43} />
    </group>
  );
}

/** Floating shelves + decor above the desk, authored in a frame facing +z against the left wall. */
function LeftWallDecor() {
  return (
    <group position={[-H + 0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* local x = -world z; local +z = into the room */}
      <Box size={[1.7, 0.04, 0.3]} pos={[1.55, 2.05, 0.15]} color={C.wood} />
      <Books count={8} seed={7} maxH={0.3} depth={0.2} pos={[0.85, 2.07, 0.15]} />
      <Penguin pos={[2.05, 2.07, 0.12]} scale={0.7} />
      <Plant pos={[0.8, 2.07, 0.14]} scale={0.85} leaves={9} seed={51} vine />

      <Box size={[1.0, 0.04, 0.3]} pos={[0.95, 1.62, 0.15]} color={C.wood} />
      <Books count={7} seed={8} maxH={0.26} depth={0.2} pos={[0.65, 1.64, 0.15]} />
      <Plant pos={[0.55, 1.64, 0.14]} scale={0.6} leaves={6} seed={61} />

      {/* poster + headphones */}
      <Poster kind="grow" pos={[-1.7, 2.6, 0.02]} size={[0.62, 0.84]} />
      <Poster kind="code" pos={[-2.6, 2.6, 0.02]} size={[0.62, 0.84]} />
      <group position={[-0.5, 1.33, 0.02]}>
        <Box size={[0.04, 0.04, 0.06]} pos={[0, 0.1, 0.02]} color="#333" />
        <mesh position={[0, 0, 0.06]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.1, 0.012, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#222" roughness={0.5} />
        </mesh>
        <Cyl r={0.045} h={0.045} pos={[-0.1, -0.05, 0.06]} rot={[0, 0, Math.PI / 2]} color="#3a2e28" />
        <Cyl r={0.045} h={0.045} pos={[0.1, -0.05, 0.06]} rot={[0, 0, Math.PI / 2]} color="#3a2e28" />
      </group>
    </group>
  );
}


function Rug() {
  const alpha = useMemo(() => makeFurTexture(), []);
  const layers = 16;
  return (
    <group position={[1.0, 0.012, 0.9]} scale={[1.55, 1, 1.05]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color="#d8c1a3" roughness={1} />
      </mesh>
      {Array.from({ length: layers }, (_, i) => {
        const f = (i + 1) / layers;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004 + f * 0.05, 0]} renderOrder={1}>
            <circleGeometry args={[1 + 0.004 * (1 - f), 64]} />
            <meshStandardMaterial
              color={new THREE.Color('#cdb594').lerp(new THREE.Color('#f7ecdb'), 0.2 + 0.8 * f)}
              roughness={1}
              alphaMap={alpha}
              alphaTest={0.1 + f * 0.6}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Antique mahogany side table: turned legs, carved apron, brass-pulled drawers, lace runner. */
function AntiqueTable() {
  const x = -H + 0.43;
  const z = 1.8;
  const len = 1.9;
  const top = 0.82;
  const MAHOG = '#6a3a22';
  const MAHOG_D = '#4e2a19';
  const MAHOG_L = '#85502f';
  const legZ = len / 2 - 0.08;
  const legX = 0.31;
  return (
    <group position={[x, 0, z]}>
      {/* turned legs */}
      {[[-legX, -legZ], [-legX, legZ], [legX, -legZ], [legX, legZ]].map(([dx, dz]) => (
        <group key={`${dx}${dz}`} position={[dx, 0, dz]}>
          <Cyl r={0.032} h={0.05} pos={[0, 0.025, 0]} color={MAHOG_D} rough={0.5} />
          <Cyl r={0.022} rTop={0.03} h={0.28} pos={[0, 0.19, 0]} color={MAHOG} rough={0.5} />
          <Ball r={0.04} pos={[0, 0.4, 0]} scale={[1, 0.8, 1]} color={MAHOG_L} rough={0.45} />
          <Cyl r={0.028} rTop={0.022} h={0.22} pos={[0, 0.55, 0]} color={MAHOG} rough={0.5} />
          <Cyl r={0.04} rTop={0.04} h={0.05} pos={[0, 0.7, 0]} color={MAHOG_D} rough={0.5} />
        </group>
      ))}
      {/* lower shelf */}
      <Box size={[0.66, 0.03, len - 0.2]} pos={[0, 0.2, 0]} color={MAHOG_D} rough={0.55} />
      {/* apron with a drawer pair */}
      <Box size={[0.7, 0.16, len - 0.1]} pos={[0, top - 0.115, 0]} color={MAHOG} rough={0.5} radius={0.012} />
      {[-0.42, 0.42].map((dz) => (
        <group key={dz}>
          <Box size={[0.014, 0.115, 0.7]} pos={[0.352, top - 0.115, dz]} color={MAHOG_L} rough={0.45} radius={0.006} />
          <Box size={[0.016, 0.085, 0.64]} pos={[0.36, top - 0.115, dz]} color={MAHOG} rough={0.5} radius={0.004} />
          <Ball r={0.017} pos={[0.375, top - 0.115, dz]} color="#d4a548" metal={0.8} rough={0.25} />
          {[-0.24, 0.24].map((o) => (
            <Ball key={o} r={0.008} pos={[0.372, top - 0.115, dz + o]} color="#d4a548" metal={0.8} rough={0.3} />
          ))}
        </group>
      ))}
      {/* carved bead trim under the top */}
      {Array.from({ length: 22 }, (_, i) => (
        <Ball key={i} r={0.011} pos={[0.358, top - 0.2, -len / 2 + 0.14 + (i / 21) * (len - 0.28)]} color="#d4a548" metal={0.7} rough={0.35} />
      ))}
      {/* top with a moulded edge */}
      <Box size={[0.8, 0.04, len + 0.06]} pos={[0, top - 0.01, 0]} color={MAHOG_L} rough={0.35} radius={0.014} />
      <Box size={[0.77, 0.012, len + 0.02]} pos={[0, top + 0.016, 0]} color={MAHOG_D} rough={0.4} radius={0.006} />
      {/* lace runner */}
      <Box size={[0.5, 0.004, len - 0.2]} pos={[0.0, top + 0.024, 0]} color="#f3e6cf" rough={1} cast={false} />
      {Array.from({ length: 20 }, (_, i) => (
        <Ball key={i} r={0.015} pos={[0.25, top + 0.024, -len / 2 + 0.14 + (i / 19) * (len - 0.28)]} color="#f3e6cf" rough={1} scale={[1, 0.3, 1]} />
      ))}

      {/* the record player */}
      <RecordPlayer pos={[0.1, top + 0.026, -0.42]} rotY={0} scale={1.2} />

      {/* coffee maker, brewing */}
      <CoffeeMaker pos={[0.02, top + 0.026, 0.5]} scale={2.1} />
      {/* a cup waiting: click it and it goes over the edge (the open floor is +x) */}
      <CupOnSaucer pos={[0.2, top + 0.026, 0.8]} edgeX={0.2} floorY={-(top + 0.026)} />
    </group>
  );
}

/** Replace the vase's transmission glass with cheap alpha so the room stays fast. */
function tameGlass(mesh: THREE.Mesh) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  mats.forEach((m) => {
    const sm = m as THREE.MeshPhysicalMaterial;
    if (sm.transmission > 0) {
      sm.transmission = 0;
      sm.transparent = true;
      sm.opacity = 0.28;
      sm.depthWrite = false;
      sm.roughness = 0.05;
    }
  });
}

/** Big leafy floor plant by the bed + a sill plant. */
function Greenery() {
  return (
    <group>
      <Prop url="/models/bedroom/plantB.glb" height={1.35} pos={[2.8, 0, 0.1]} recolor={{ Plant_Green: '#5fae3d', Brown: '#d9a066' }} />
      <Prop url="/models/bedroom/k_GlassVaseFlowers.glb" height={0.46} pos={[1.12, WINDOW.y0 - 0.03, -H + 0.2]} rot={[0, 0.9, 0]} onMesh={tameGlass} />
      <Plant pos={[2.5, WINDOW.y0 - 0.03, -H + 0.2]} scale={0.9} leaves={9} seed={77} vine />
    </group>
  );
}

export function Furniture() {
  return (
    <group>
      <Desk />
      <Bed />
      <Nightstand />
      <Bookshelf />
      <LeftWallDecor />
      <Rug />
      <AntiqueTable />
      <Greenery />
      <CareerBoard />
      {/* on the desk's near end, clear of the keyboard and the plant */}
      <ContactLetter pos={[-2.78, 0.7835, 0.42]} />
    </group>
  );
}
