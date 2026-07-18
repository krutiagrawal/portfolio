'use client';

import { useEffect, useState } from 'react';
import { Environment, Lightformer } from '@react-three/drei';

const HDRI_PATH = '/hdri/unfinished_office_night_4k.exr';

/**
 * Uses the night-office EXR for image-based lighting *if the file is present*.
 * The asset ships separately, so when it's missing we fall back to a hand-built
 * procedural environment (warm key + cool rim) — no network, no broken loader.
 */
export function EnvironmentHDRI() {
  const [hasHdri, setHasHdri] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(HDRI_PATH, { method: 'HEAD' })
      .then((r) => alive && setHasHdri(r.ok))
      .catch(() => alive && setHasHdri(false));
    return () => {
      alive = false;
    };
  }, []);

  if (hasHdri === null) return null; // wait for the probe before committing

  if (hasHdri) {
    return <Environment files={HDRI_PATH} background={false} />;
  }

  // Procedural fallback: a dim room with a warm lamp side and a cool window side.
  return (
    <Environment resolution={256} background={false} environmentIntensity={1.1}>
      <color attach="background" args={['#0a0a0f']} />
      {/* warm key (desk lamp side) */}
      <Lightformer
        form="rect"
        intensity={5}
        color="#ffcf9e"
        position={[-1.4, 1.0, 0.4]}
        scale={[2, 2, 1]}
        target={[0, 0.8, 0]}
      />
      {/* cool rim (window / monitor side) */}
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#7fa8ff"
        position={[1.6, 1.4, -0.6]}
        scale={[2.5, 2, 1]}
        target={[0, 0.8, 0]}
      />
      {/* soft ambient ceiling bounce */}
      <Lightformer
        form="rect"
        intensity={0.9}
        color="#4a5265"
        position={[0, 3, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[6, 6, 1]}
      />
    </Environment>
  );
}
