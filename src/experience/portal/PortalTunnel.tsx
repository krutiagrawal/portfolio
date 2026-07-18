'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneAnim } from '@/state/sceneAnim';
import { TUNNEL_AXIS_Y as AXIS_Y, TUNNEL_NEAR as NEAR, TUNNEL_DEPTH as DEPTH } from '@/config/scene.config';
import { buildGlyphAtlas, createGlyphMaterial } from './portalMaterial';

const GLYPHS = 150;
const SPARKS = 620;
const SHARDS = 10;

type Field = { z: Float32Array; x: Float32Array; y: Float32Array; spd: Float32Array };

function seedField(n: number, rMin: number, rMax: number): Field {
  const z = new Float32Array(n);
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const spd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = rMin + Math.random() * (rMax - rMin);
    x[i] = Math.cos(a) * r;
    y[i] = AXIS_Y + Math.sin(a) * r;
    z[i] = -Math.random() * DEPTH;
    spd[i] = 0.6 + Math.random() * 0.9;
  }
  return { z, x, y, spd };
}

/**
 * The abstract flight: streaming code glyphs, spark/light-trails and slowly
 * tumbling wireframe shards rushing past the camera. Clean and minimal — no
 * planets, no galaxies. Opacity ramps with `portalForm`; speed with `tunnel`.
 */
export function PortalTunnel() {
  const glyphMesh = useRef<THREE.InstancedMesh>(null);
  const sparkGeo = useRef<THREE.BufferGeometry>(null);
  const sparkMat = useRef<THREE.PointsMaterial>(null);
  const shardGroup = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const glyphField = useMemo(() => seedField(GLYPHS, 0.25, 1.5), []);
  const sparkField = useMemo(() => seedField(SPARKS, 0.1, 1.9), []);

  const { material, sparkPositions } = useMemo(() => {
    const { texture, cols } = buildGlyphAtlas();
    const material = createGlyphMaterial(texture, cols);
    const sparkPositions = new Float32Array(SPARKS * 3);
    return { material, sparkPositions };
  }, []);

  // Per-instance atlas cell + brightness.
  const instanceAttribs = useMemo(() => {
    const cell = new Float32Array(GLYPHS);
    const fade = new Float32Array(GLYPHS);
    for (let i = 0; i < GLYPHS; i++) {
      cell[i] = Math.floor(Math.random() * 24);
      fade[i] = 0.4 + Math.random() * 0.6;
    }
    return { cell, fade };
  }, []);

  const shards = useMemo(
    () =>
      new Array(SHARDS).fill(0).map(() => ({
        z: -Math.random() * DEPTH,
        x: (Math.random() - 0.5) * 2.4,
        y: AXIS_Y + (Math.random() - 0.5) * 2.0,
        spd: 0.5 + Math.random() * 0.7,
        rot: new THREE.Vector3(Math.random(), Math.random(), Math.random()),
      })),
    [],
  );

  useFrame((_, delta) => {
    const active = Math.max(sceneAnim.portalForm, sceneAnim.tunnel);
    const opacity = THREE.MathUtils.clamp(active * 1.1, 0, 1);
    material.uniforms.uOpacity.value = opacity;
    if (sparkMat.current) sparkMat.current.opacity = opacity * 0.9;

    if (opacity < 0.001) return; // nothing to draw yet

    const speed = 1.2 + sceneAnim.portalForm * 3 + sceneAnim.tunnel * 46;
    const dz = speed * delta;

    // Glyphs
    const gm = glyphMesh.current;
    if (gm) {
      for (let i = 0; i < GLYPHS; i++) {
        let z = glyphField.z[i] + dz * glyphField.spd[i];
        if (z > NEAR) {
          z -= DEPTH;
          glyphField.x[i] = (Math.random() - 0.5) * 3;
          glyphField.y[i] = AXIS_Y + (Math.random() - 0.5) * 3;
        }
        glyphField.z[i] = z;
        dummy.position.set(glyphField.x[i], glyphField.y[i], z);
        dummy.lookAt(glyphField.x[i], glyphField.y[i], z + 1);
        const s = 0.09 + (1 - Math.min(1, -z / DEPTH)) * 0.05;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        gm.setMatrixAt(i, dummy.matrix);
      }
      gm.instanceMatrix.needsUpdate = true;
    }

    // Sparks / light trails
    const geo = sparkGeo.current;
    if (geo) {
      for (let i = 0; i < SPARKS; i++) {
        let z = sparkField.z[i] + dz * sparkField.spd[i] * 1.15;
        if (z > NEAR) {
          z -= DEPTH;
          const a = Math.random() * Math.PI * 2;
          const r = 0.1 + Math.random() * 1.9;
          sparkField.x[i] = Math.cos(a) * r;
          sparkField.y[i] = AXIS_Y + Math.sin(a) * r;
        }
        sparkField.z[i] = z;
        sparkPositions[i * 3] = sparkField.x[i];
        sparkPositions[i * 3 + 1] = sparkField.y[i];
        sparkPositions[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    }

    // Wireframe shards
    const sg = shardGroup.current;
    if (sg) {
      sg.visible = opacity > 0.01;
      shards.forEach((sh, i) => {
        let z = sh.z + dz * sh.spd * 0.9;
        if (z > NEAR) {
          z -= DEPTH;
          sh.x = (Math.random() - 0.5) * 2.6;
          sh.y = AXIS_Y + (Math.random() - 0.5) * 2.2;
        }
        sh.z = z;
        const child = sg.children[i];
        if (child) {
          child.position.set(sh.x, sh.y, z);
          child.rotation.x += delta * sh.rot.x;
          child.rotation.y += delta * sh.rot.y;
          (child as THREE.LineSegments).visible = true;
          const mat = (child as THREE.LineSegments).material as THREE.LineBasicMaterial;
          mat.opacity = opacity * 0.5;
        }
      });
    }
  });

  return (
    <group>
      <instancedMesh ref={glyphMesh} args={[undefined, undefined, GLYPHS]} material={material} frustumCulled={false}>
        <planeGeometry args={[1, 1]}>
          <instancedBufferAttribute attach="attributes-aCell" args={[instanceAttribs.cell, 1]} />
          <instancedBufferAttribute attach="attributes-aFade" args={[instanceAttribs.fade, 1]} />
        </planeGeometry>
      </instancedMesh>

      <points frustumCulled={false}>
        <bufferGeometry ref={sparkGeo}>
          <bufferAttribute attach="attributes-position" args={[sparkPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={sparkMat}
          size={0.02}
          sizeAttenuation
          color="#cfe2ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <group ref={shardGroup}>
        {shards.map((_, i) => (
          <lineSegments key={i} frustumCulled={false}>
            <wireframeGeometry args={[new THREE.IcosahedronGeometry(0.18 + (i % 3) * 0.06, 0)]} />
            <lineBasicMaterial color="#8fb6ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </lineSegments>
        ))}
      </group>
    </group>
  );
}
