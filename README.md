# Kruti Agrawal — Cinematic Intro

An interactive, AAA-game-style intro experience built with Next.js, React Three Fiber and
Three.js. The visitor chooses sound, watches hands open a laptop, boots a custom minimal OS,
types **"Kruti Agrawal"**, and is pulled through the monitor into an abstract portal that arrives
at a `COMING SOON` screen.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Desktop only — touch / small / low-power devices get a graceful on-theme fallback screen.

## The HDRI (optional but recommended)

The night-office environment map is **not** committed (it ships separately). Drop it here:

```
public/hdri/unfinished_office_night_4k.exr
```

When present it is used for image-based lighting automatically. When absent, a hand-built
procedural environment (warm key + cool rim `Lightformer`s) is used instead, so the scene always
renders.

## Scene flow

`GATE → S1 fade-in → S2 hands open laptop → S3 boot → S4 OS ready → S5 typing →
S6 searching → S7 identity found → S8 portal forms (camera dives in) → S9 tunnel → S10 coming soon`

The only interactions are: the sound choice, typing the name (case-insensitive; Enter arms only on
an exact match), and the mute toggle.

## Architecture

- `src/state/experienceStore.ts` — Zustand phase machine + audio/typed state.
- `src/state/sceneAnim.ts` — mutable values GSAP tweens and R3F reads each frame (no re-renders).
- `src/experience/rig/useSceneTimeline.ts` — maps each phase to GSAP tweens + timed advances.
- `src/experience/rig/CameraRig.tsx` — scripted camera poses + handheld breathing + screen dive.
- `src/experience/models/Laptop.tsx` — builds a hinge pivot at runtime (the GLB has none) and
  animates the lid open; emissive screen glow.
- `src/experience/models/Hands.tsx` — rigged FPS hands; plays `Equip`/`Idle`. Placement is exposed
  in the **Leva** panel (dev only) for live tuning.
- `src/experience/portal/` — instanced code-glyph atlas material + streaming tunnel.
- `src/experience/post/PostFX.tsx` — bloom, DoF, vignette, grain, tone map; chromatic aberration
  ramps only during the portal.
- `src/config/*` — all placement, timing, audio and laptop tuning live here.

## Dev tools

In development a **Leva** panel (top-right) exposes the hands transform. Tune `scale` / position /
rotation live, then copy the values into the defaults in `src/experience/models/Hands.tsx`.

## Optional: shrink the hands model

`public/models/characters/hands.glb` is ~19 MB (rigged). To compress (Draco + texture resize):

```bash
npx @gltf-transform/cli optimize public/models/characters/hands.glb public/models/characters/hands.glb --compress draco
```

Lazy loading + a Suspense warm-up during the sound-gate splash already hide its load time.
