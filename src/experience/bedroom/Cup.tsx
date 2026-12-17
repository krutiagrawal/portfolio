'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Howler } from 'howler';
import { useBedroom } from '@/state/bedroomStore';
import { Cyl } from './parts';
import { markShadowsDirty } from './ShadowScheduler';

/** Cup dimensions. Slightly larger than the original (1.5x) at 1.8x. */
const S = 1.8;
const H = 0.07 * S;
const R_BOT = 0.034 * S;
const R_TOP = 0.04 * S;
const SAUCER_R = 0.06 * S;
const SAUCER_H = 0.008 * S;
const CREAM = '#f6efe3';
const STAINED = '#cfae8e';
const COFFEE = '#4a2410';

const G = 7.5; // a touch under real gravity so the fall reads on screen
const SHARDS = 13;
const DROPS = 56;
const LINGER = 4; // seconds the mess stays before the cup comes back
const FADE = 0.8;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A ceramic crash made from a noise burst and a few bright clinks, routed through Howler's master gain so Mute applies. */
function playCrash() {
  const ctx = Howler.ctx as AudioContext | undefined;
  const out = (Howler as unknown as { masterGain?: GainNode }).masterGain;
  if (!ctx || !out) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const t0 = ctx.currentTime;

  const len = Math.floor(ctx.sampleRate * 0.22);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 1500;
  const ng = ctx.createGain();
  ng.gain.value = 0.55;
  noise.connect(hp).connect(ng).connect(out);
  noise.start(t0);

  for (let i = 0; i < 6; i++) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = rand(2200, 5800);
    const g = ctx.createGain();
    const at = t0 + (i === 0 ? 0 : rand(0.02, 0.32));
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + rand(0.08, 0.18));
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 0.25);
  }
}

type Phase = 'idle' | 'wobble' | 'slide' | 'fall' | 'broken' | 'fading' | 'spawn';

interface Shard {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  size: number;
  rest: boolean;
}

/**
 * A cup of coffee on a saucer at the table's inner edge. Click it and it gets
 * nudged over the edge, tumbles to the floor spilling coffee, and shatters:
 * curved ceramic shards skitter away and a puddle spreads. A few seconds later
 * the mess fades and a fresh cup pops back onto the saucer, ready again.
 * `edgeX` is the distance to the tabletop's edge (toward the open floor) and
 * `floorY` is the floor's height, both relative to `pos`, the spot on the
 * table the saucer sits on.
 */
export function CupOnSaucer({
  pos,
  edgeX,
  floorY,
  onKnock,
}: {
  pos: [number, number, number];
  edgeX: number;
  floorY: number;
  onKnock?: () => void;
}) {
  const view = useBedroom((s) => s.view);
  const setHover = useBedroom((s) => s.setHover);

  const cupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const coffeeRef = useRef<THREE.Mesh>(null);
  const dropsRef = useRef<THREE.InstancedMesh>(null);
  const puddleRef = useRef<THREE.Group>(null);
  const shardRefs = useRef<(THREE.Mesh | null)[]>([]);

  const home = useMemo(() => new THREE.Vector3(0, SAUCER_H + H / 2, 0), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // ---- geometry / materials (built once) --------------------------------
  const shardGeos = useMemo(() => {
    const list: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      // curved wall pieces
      const h = rand(0.022, 0.05) * S;
      list.push(new THREE.CylinderGeometry(R_TOP * 0.97, R_BOT * 0.97, h, 8, 1, true, rand(0, 6.28), rand(0.8, 1.7)));
    }
    list.push(new THREE.CylinderGeometry(R_BOT, R_BOT, 0.01 * S, 10, 1, false, rand(0, 6.28), 2.4)); // base chunk
    list.push(new THREE.TorusGeometry(0.018 * S, 0.006 * S, 6, 8, 2.2)); // handle piece
    for (let i = 0; i < 4; i++) list.push(new THREE.TetrahedronGeometry(rand(0.008, 0.016) * S)); // chips
    return list;
  }, []);
  const matCream = useMemo(() => new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.3, side: THREE.DoubleSide }), []);
  const matStained = useMemo(() => new THREE.MeshStandardMaterial({ color: STAINED, roughness: 0.35, side: THREE.DoubleSide }), []);
  const matDrop = useMemo(() => new THREE.MeshStandardMaterial({ color: COFFEE, roughness: 0.2, transparent: true }), []);
  const puddleMats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.MeshStandardMaterial({
            color: '#33170a',
            roughness: 0.1,
            transparent: true,
            opacity: 0.94,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          }),
      ),
    [],
  );
  const puddleShape = useMemo(
    () => [0, 1, 2].map((i) => ({ rx: rand(0.2, 0.32) - i * 0.05, ry: rand(0.17, 0.27) - i * 0.04, ox: rand(-0.05, 0.05), oz: rand(-0.05, 0.05), rot: rand(0, 3.14) })),
    [],
  );

  // ---- simulation state (mutated every frame, no React renders) ---------
  const st = useRef({
    phase: 'idle' as Phase,
    t: 0,
    tBroken: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    wx: 0,
    wy: 0,
    wz: 0,
    coffee: 0,
    hovered: false,
    hoverScale: 1,
    dropNext: 0,
    impact: new THREE.Vector3(),
    shards: [] as Shard[],
    dropPos: new Float32Array(DROPS * 3),
    dropVel: new Float32Array(DROPS * 3),
    dropState: new Uint8Array(DROPS), // 0 unused, 1 flying, 2 landed
    dropSize: new Float32Array(DROPS),
  });

  const resetVisuals = () => {
    const cup = cupRef.current;
    if (cup) {
      cup.position.copy(home);
      cup.rotation.set(0, 0, 0);
      cup.visible = true;
    }
    if (coffeeRef.current) coffeeRef.current.visible = true;
    shardRefs.current.forEach((m) => m && (m.visible = false));
    if (dropsRef.current) dropsRef.current.visible = false;
    if (puddleRef.current) puddleRef.current.visible = false;
    puddleMats.forEach((m) => (m.opacity = 0.94));
    matDrop.opacity = 1;
    const s = st.current;
    s.dropState.fill(0);
    s.shards = [];
  };

  useEffect(() => {
    resetVisuals();
    return () => {
      document.body.style.cursor = '';
      setHover(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spawnDrop = (p: THREE.Vector3, v: THREE.Vector3) => {
    const s = st.current;
    const i = s.dropNext++ % DROPS;
    s.dropState[i] = 1;
    s.dropSize[i] = rand(0.7, 1.5);
    s.dropPos.set([p.x, p.y, p.z], i * 3);
    s.dropVel.set([v.x, v.y, v.z], i * 3);
    if (dropsRef.current) dropsRef.current.visible = true;
  };

  const knock = () => {
    const s = st.current;
    if (s.phase !== 'idle') return;
    s.phase = 'wobble';
    s.t = 0;
    s.hovered = false;
    document.body.style.cursor = '';
    setHover(null);
    onKnock?.();
  };

  const breakCup = (at: THREE.Vector3) => {
    const s = st.current;
    s.phase = 'broken';
    s.tBroken = 0;
    s.impact.set(at.x, floorY, at.z);
    if (cupRef.current) cupRef.current.visible = false;
    playCrash();

    // shards: thrown mostly the way the cup was travelling
    s.shards = Array.from({ length: SHARDS }, (_, i) => ({
      pos: new THREE.Vector3(at.x + rand(-0.04, 0.04), floorY + 0.03 + rand(0, 0.04), at.z + rand(-0.04, 0.04)),
      vel: new THREE.Vector3(s.vx * 0.4 + rand(-0.1, 0.9), rand(0.7, 2.0), s.vz * 0.4 + rand(-0.75, 0.75)),
      spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
      size: i < 8 ? 0.02 : 0.012,
      rest: false,
    }));
    shardRefs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = true;
      m.scale.setScalar(1);
      m.position.copy(s.shards[i].pos);
      m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    });

    // the rest of the coffee splashes out radially
    for (let k = 0; k < 30; k++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(0.3, 1.5);
      spawnDrop(new THREE.Vector3(at.x, floorY + 0.03, at.z), new THREE.Vector3(Math.cos(a) * sp + s.vx * 0.3, rand(0.8, 2.2), Math.sin(a) * sp));
    }

    if (puddleRef.current) {
      puddleRef.current.visible = true;
      puddleRef.current.position.set(at.x, floorY + 0.006, at.z);
      puddleRef.current.children.forEach((c) => c.scale.set(0.001, 0.001, 1));
    }
  };

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    // capped so a hitch can't skip the floor, but loose enough that a slow phone still plays this in real time
    const dt = Math.min(rawDt, 1 / 15);
    const s = st.current;
    const cup = cupRef.current;
    const inner = innerRef.current;
    if (!cup || !inner) return;

    // hover nudge (only while it can be knocked)
    const targetScale = s.hovered && s.phase === 'idle' ? 1.06 : 1;
    if (s.phase !== 'spawn') s.hoverScale += (targetScale - s.hoverScale) * Math.min(1, dt * 12);
    if (s.phase === 'idle') {
      inner.scale.setScalar(s.hoverScale);
      return;
    }
    s.t += dt;
    markShadowsDirty(250); // the mug (or its shards) is moving

    if (s.phase === 'wobble') {
      // the cup rocks back, then gets pushed
      const k = s.t / 0.2;
      cup.rotation.z = Math.sin(k * Math.PI * 2) * 0.09 * (1 - k * 0.3);
      if (k >= 1) {
        s.phase = 'slide';
        s.vx = 0.7;
        cup.rotation.z = 0;
      }
    } else if (s.phase === 'slide') {
      cup.position.x += s.vx * dt;
      const x = cup.position.x;
      // steps off the saucer, then leans out over the table edge
      cup.position.y = home.y - smooth(SAUCER_R - 0.02, SAUCER_R + 0.03, x) * SAUCER_H;
      cup.rotation.z = -smooth(edgeX - 0.08, edgeX, x) * 0.4;
      if (x >= edgeX) {
        s.phase = 'fall';
        s.vy = 0;
        s.vz = rand(-0.12, 0.12);
        s.wx = rand(-0.8, 0.8);
        s.wy = rand(-0.8, 0.8);
        s.wz = -rand(4.2, 5.4); // tips mouth-first over the edge
        s.coffee = 1;
        if (coffeeRef.current) coffeeRef.current.visible = false;
      }
    } else if (s.phase === 'fall') {
      cup.position.x += s.vx * dt;
      cup.position.y += s.vy * dt;
      cup.position.z += s.vz * dt;
      s.vy -= G * dt;
      cup.rotation.x += s.wx * dt;
      cup.rotation.y += s.wy * dt;
      cup.rotation.z += s.wz * dt;

      // coffee streams from the mouth while it tumbles
      if (s.coffee > 0) {
        s.coffee -= dt * 2;
        const n = Math.ceil(dt * 90);
        for (let i = 0; i < n; i++) {
          tmp.set(rand(-0.4, 0.4) * R_TOP, H / 2, rand(-0.4, 0.4) * R_TOP).applyEuler(cup.rotation).add(cup.position);
          tmpV.set(s.vx + rand(-0.25, 0.25), s.vy + rand(0, 0.5), s.vz + rand(-0.25, 0.25));
          spawnDrop(tmp, tmpV);
        }
      }

      // lowest point of the tilted cup against the floor
      const low = cup.position.y - (Math.abs(Math.cos(cup.rotation.z)) * (H / 2) + Math.abs(Math.sin(cup.rotation.z)) * R_TOP);
      if (low <= floorY) breakCup(cup.position);
    } else if (s.phase === 'broken' || s.phase === 'fading') {
      s.tBroken += dt;
      // shards bounce, slide and settle
      s.shards.forEach((sh, i) => {
        const m = shardRefs.current[i];
        if (!m || sh.rest) return;
        sh.vel.y -= G * dt;
        sh.pos.addScaledVector(sh.vel, dt);
        if (sh.pos.y <= floorY + sh.size) {
          sh.pos.y = floorY + sh.size;
          if (Math.abs(sh.vel.y) < 0.35) {
            sh.vel.set(sh.vel.x * 0.5, 0, sh.vel.z * 0.5);
          } else {
            sh.vel.y *= -0.32;
          }
          sh.vel.x *= 0.62;
          sh.vel.z *= 0.62;
          sh.spin.multiplyScalar(0.55);
          if (sh.vel.lengthSq() < 0.004) {
            sh.rest = true;
            sh.vel.set(0, 0, 0);
          }
        }
        m.position.copy(sh.pos);
        m.rotation.x += sh.spin.x * dt;
        m.rotation.y += sh.spin.y * dt;
        m.rotation.z += sh.spin.z * dt;
      });

      // puddle spreads out and settles
      const pg = puddleRef.current;
      if (pg) {
        const grow = 1 - Math.exp(-3 * s.tBroken);
        pg.children.forEach((c, i) => c.scale.set(puddleShape[i].rx * grow, puddleShape[i].ry * grow, 1));
      }

      if (s.phase === 'broken' && s.tBroken > LINGER) {
        s.phase = 'fading';
        s.t = 0;
      }
      if (s.phase === 'fading') {
        const k = Math.min(1, s.t / FADE);
        shardRefs.current.forEach((m) => m && m.scale.setScalar(1 - k));
        puddleMats.forEach((m) => (m.opacity = 0.94 * (1 - k)));
        matDrop.opacity = 1 - k;
        if (k >= 1) {
          resetVisuals();
          s.phase = 'spawn';
          s.t = 0;
          inner.scale.setScalar(0.001);
        }
      }
    } else if (s.phase === 'spawn') {
      // a fresh cup pops back with a little overshoot
      const k = Math.min(1, s.t / 0.4);
      inner.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.1 * (1 - k) - (1 - k) * (1 - k) * 0.999);
      if (k >= 1) {
        inner.scale.setScalar(1);
        s.phase = 'idle';
        s.hoverScale = 1;
      }
    }

    // coffee droplets
    const dm = dropsRef.current;
    if (dm && dm.visible) {
      for (let i = 0; i < DROPS; i++) {
        const state = s.dropState[i];
        if (state === 0) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          const b = i * 3;
          if (state === 1) {
            s.dropVel[b + 1] -= G * dt;
            s.dropPos[b] += s.dropVel[b] * dt;
            s.dropPos[b + 1] += s.dropVel[b + 1] * dt;
            s.dropPos[b + 2] += s.dropVel[b + 2] * dt;
            if (s.dropPos[b + 1] <= floorY + 0.008) {
              s.dropPos[b + 1] = floorY + 0.004;
              s.dropState[i] = 2; // lands as a small flat speck
            }
          }
          const sz = s.dropSize[i];
          dummy.position.set(s.dropPos[b], s.dropPos[b + 1], s.dropPos[b + 2]);
          if (s.dropState[i] === 2) dummy.scale.set(sz * 1.8, sz * 0.2, sz * 1.8);
          else dummy.scale.setScalar(sz);
        }
        dummy.updateMatrix();
        dm.setMatrixAt(i, dummy.matrix);
      }
      dm.instanceMatrix.needsUpdate = true;
    }
  });

  const interactive = view === 'room';

  return (
    <group position={pos}>
      {/* saucer stays put when the cup goes over */}
      <Cyl r={SAUCER_R} h={SAUCER_H} pos={[0, SAUCER_H / 2, 0]} color={CREAM} rough={0.3} />

      <group
        ref={cupRef}
        onPointerOver={(e) => {
          if (!interactive || st.current.phase !== 'idle') return;
          e.stopPropagation();
          st.current.hovered = true;
          setHover('Give the cup a nudge');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          st.current.hovered = false;
          setHover(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          if (!interactive || st.current.phase !== 'idle') return;
          e.stopPropagation();
          knock();
        }}
      >
        <group ref={innerRef}>
          <Cyl r={R_BOT} rTop={R_TOP} h={H} pos={[0, 0, 0]} color={CREAM} rough={0.3} />
          {/* The cup is a solid cylinder topping out at y = H/2, so the coffee
              surface sits above that: flush with the rim it z-fought (flickered
              brown/cream as the camera moved). 3.5mm proud avoids it. */}
          <mesh ref={coffeeRef} position={[0, H / 2 + 0.0035 * S, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[R_BOT, R_BOT, 0.004 * S, 24]} />
            <meshStandardMaterial color={COFFEE} roughness={0.3} />
          </mesh>
          {/* handle on the side that faces the room */}
          <mesh position={[R_TOP * 0.95, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <torusGeometry args={[0.018 * S, 0.006 * S, 8, 14, Math.PI]} />
            <meshStandardMaterial color={CREAM} roughness={0.3} />
          </mesh>
          {/* generous invisible hit area: the cup is small and fingers are not */}
          <mesh visible={false}>
            <cylinderGeometry args={[0.12, 0.12, 0.22, 10]} />
          </mesh>
        </group>
      </group>

      {/* shards */}
      {shardGeos.map((geo, i) => (
        <mesh
          key={i}
          ref={(m) => {
            shardRefs.current[i] = m;
          }}
          geometry={geo}
          material={i % 4 === 1 ? matStained : matCream}
          visible={false}
          castShadow
          receiveShadow
        />
      ))}

      {/* coffee droplets */}
      <instancedMesh ref={dropsRef} args={[undefined, undefined, DROPS]} material={matDrop} frustumCulled={false} visible={false}>
        <sphereGeometry args={[0.009, 6, 5]} />
      </instancedMesh>

      {/* the puddle */}
      <group ref={puddleRef} visible={false}>
        {puddleShape.map((p, i) => (
          <mesh key={i} position={[p.ox, i * 0.0006, p.oz]} rotation={[-Math.PI / 2, 0, p.rot]} material={puddleMats[i]}>
            <circleGeometry args={[1, 36]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
