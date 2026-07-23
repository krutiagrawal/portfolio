'use client';

import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useControls, folder } from 'leva';
import * as THREE from 'three';
import { cloneScene, prepareMaterials, splitMeshByZ } from '@/lib/gltf';
import { LAPTOP } from '@/config/laptop.config';
import { DESK_HEIGHT } from '@/config/scene.config';
import { sceneAnim } from '@/state/sceneAnim';
import { createScreenPortalMaterial } from '../portal/portalMaterial';
import { LaptopScreenUI, UI_W } from './LaptopScreenUI';

/**
 * drei's `<Html transform>` (no `distanceFactor` prop passed here, so it
 * defaults to 10) divides the object's world scale/rotation by
 * `1 / (distanceFactor / 400)` before turning it into a CSS transform — see
 * `getObjectCSSMatrix` in `@react-three/drei/web/Html.js`. That factor has to
 * be undone here so a `UI_W`-px-wide DOM panel actually renders at the
 * object's real world-space scale instead of 1/40th of it.
 */
const HTML_TRANSFORM_DISTANCE_FACTOR_INVERSE = 400 / 10; // = 40, fixed by drei's default distanceFactor

/**
 * drei's `<Html transform>` always centers its content on the object's
 * transformed position (`translate(-50%,-50%)` baked into `getObjectCSSMatrix`,
 * unconditional on the `center` prop — verified against
 * `node_modules/@react-three/drei/web/Html.js`). `uiGroup` copies the screen
 * mesh's world position every frame, so the DOM panel is always centered on
 * `pz` (this mesh's own position), regardless of the invisible glow quad's
 * `height` — shrinking that quad's `height` does NOT crop the DOM panel
 * (its world size is `UI_H * uiScale`, and `uiScale` depends only on
 * `width` — see the `uiScale` computation below). To shrink the DOM panel
 * itself "from the bottom" (top edge fixed, bottom recedes) while `UI_H` in
 * `LaptopScreenUI.tsx` is trimmed, the panel's center has to move toward the
 * top by half of the ACTUAL rendered-height reduction — empirically tuned
 * (screenshot + pixel comparison) rather than derived, since converting a
 * DOM-pixel height delta into this pivot-local `pz` unit space would require
 * threading the runtime `uiScale`/ancestor-normalization factor back into a
 * value computed before either exists.
 */
const UI_TOP_ANCHOR_NUDGE = 0.111;

/**
 * The laptop lid: the GLB's export pipeline merged geometry by material, so
 * the meshes touching the lid region also carry fused base/hinge triangles —
 * there is no whole-mesh name that isolates "only the lid" in this asset (see
 * `LAPTOP.lidZThreshold`'s comment). `splitMeshByZ` buckets every mesh's
 * triangles individually instead, so the lid-side pieces come out clean even
 * when their source mesh straddled the boundary. The lid pieces are
 * reparented under a `hingePivot` group placed at their own rear-bottom edge;
 * from then on only `hingePivot.rotation.x` is ever animated, driven every
 * frame from `sceneAnim.lidOpen` — no mesh position is ever touched
 * afterward. A shader-driven quad (boot glow -> liquid portal) and a
 * matching point light ride along as children of the same pivot, so both
 * track the lid's motion for free.
 */
export function Laptop() {
  const { scene } = useGLTF('/models/electronics/laptop.glb');
  const hingePivotRef = useRef<THREE.Object3D | null>(null);
  const screenMeshRef = useRef<THREE.Mesh | null>(null);
  const screenLightRef = useRef<THREE.PointLight | null>(null);
  const uiGroupRef = useRef<THREE.Group>(null);
  const tmpPos = useRef(new THREE.Vector3());
  const tmpQuat = useRef(new THREE.Quaternion());
  const tmpScale = useRef(new THREE.Vector3());
  const tmpMeshWorld = useRef(new THREE.Matrix4());
  const tmpParentInv = useRef(new THREE.Matrix4());
  const tmpLocal = useRef(new THREE.Matrix4());

  const { root, screenMaterial, screenDefaults } = useMemo(() => {
    const clone = cloneScene(scene);
    prepareMaterials(clone, { cast: true, receive: false });

    // The GLB is authored open. In geometry space the SCREEN (lid) meshes cluster
    // at high Z; the keyboard/base clusters at low Z. (A loader Z-up→Y-up rotation
    // makes the screen the tall vertical panel and the keyboard the flat deck in
    // render space.) Collect the screen cluster + its combined geometry bounds so
    // we can hinge it at the correct back-bottom edge.
    const lidMeshes: THREE.Mesh[] = [];
    let commonParent: THREE.Object3D | null = null;
    const lidBounds = new THREE.Box3();
    lidBounds.makeEmpty();

    // Collect meshes into a plain array first, then classify. This GLB's
    // export pipeline merged geometry by material, so one primitive can bundle
    // triangles that straddle the lid/base boundary (verified against the raw
    // glTF data: the rear hinge-trim strip is fused into the same primitive as
    // part of the screen panel). splitMeshByZ mutates its target's parent's
    // children to swap it for its two halves — doing that from inside an
    // in-flight traverse() over that same array would skip/misorder siblings,
    // so the walk and the classification are kept as two separate passes.
    const allMeshes: THREE.Mesh[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) allMeshes.push(obj as THREE.Mesh);
    });

    allMeshes.forEach((mesh) => {
      const { positive, negative } = splitMeshByZ(mesh, LAPTOP.lidZThreshold);
      if (positive) {
        if (negative) {
          // A mesh that straddled the split threshold is, by construction, a
          // physical hinge/bridge connector (verified against this GLB: the
          // one primitive that does this shares the keyboard deck's beige
          // material yet spans the full base->screen depth) rather than an
          // intentionally-visible surface — it can't rigidly belong to only
          // one rotating half. Left in its inherited (base-colored) material,
          // the lid-side sliver reads as a stray beige bar across the bottom
          // of the screen as the lid swings open.
          //
          // A plain color tint (still lit, MeshStandardMaterial) wasn't
          // enough on its own: this connector's geometry faces a different
          // direction than the flat bezel/keyboard planes it sits between
          // (it's the hinge barrel, not a flat panel), so standard lighting
          // still shades it distinctly from its neighbors — it reads as its
          // own separate flat surface "floating" between the screen and the
          // keyboard as the lid swings through the mid-open angles, even
          // though it's rigidly attached and rotating correctly. Using an
          // unlit material instead removes that normal-dependent shading
          // entirely, so it renders as a flat, featureless black regardless
          // of viewing/light angle — reading as shadow/bezel rather than a
          // distinct lit shape.
          positive.material = new THREE.MeshBasicMaterial({ color: '#020202' });
        }
        positive.geometry.computeBoundingBox();
        lidMeshes.push(positive);
        lidBounds.union(positive.geometry.boundingBox!);
        if (!commonParent) commonParent = positive.parent;
      }
    });

    // Default screen-quad placement, in pivot-local space: the pivot sits at
    // (0, lidBounds.min.y, lidBounds.min.z) with zero rotation at the moment the
    // lid meshes are attached, so a point at the lid bounds' center in that same
    // (pre-rotation) frame lands at simply `center - pivot.position` once
    // reparented. Tunable further via Leva below.
    const screenDefaults = { px: 0, py: 0, pz: 0, width: 0.2, height: 0.13 };

    // Hinge = the screen's back-bottom edge (min geometry Y and Z). Rotating the
    // pivot about its X axis swings the screen down onto the keyboard.
    //
    // This is the hingePivot pattern: an empty group sits exactly at the
    // hinge line; the display (lid) meshes are reparented into it via
    // `.attach()`, which preserves their world position/rotation while
    // recomputing their LOCAL transform relative to the pivot — this is what
    // puts the display's bottom-rear edge at the pivot's local origin,
    // equivalent to translating the mesh so that edge lands at (0,0,0).
    // From here on, ONLY `hingePivot.rotation.x` is ever touched (see the
    // useFrame below) — the display's position is never animated, and the
    // base/keyboard meshes (still under their original parent) are never
    // touched at all.
    if (commonParent) {
      const parent = commonParent as THREE.Object3D;
      const hingePivot = new THREE.Group();
      hingePivot.name = 'hingePivot';
      parent.add(hingePivot);
      hingePivot.position.set(0, lidBounds.min.y, lidBounds.min.z);
      parent.updateMatrixWorld(true);
      lidMeshes.forEach((m) => hingePivot.attach(m));
      hingePivot.rotation.x = LAPTOP.closedAngle; // starting angle; driven per-frame from here on
      // Force the rotated pivot's subtree matrices to recompute now — otherwise
      // a stale (open) world matrix on the lid meshes could throw off anything
      // that measures the clone immediately after this block.
      clone.updateMatrixWorld(true);
      hingePivotRef.current = hingePivot;

      const size = new THREE.Vector3();
      lidBounds.getSize(size);
      const center = new THREE.Vector3();
      lidBounds.getCenter(center);
      center.sub(hingePivot.position);
      screenDefaults.px = center.x;
      screenDefaults.py = center.y;
      // Nudge just off the lid's inner face so the quad doesn't z-fight the mesh.
      // The `+ 0.1` extra forward offset was empirically found (canvas pixel
      // measurement) to move the rendered UI up on screen; a further `+
      // UI_TOP_ANCHOR_NUDGE / 2` below keeps the panel's top edge anchored
      // there even as `LaptopScreenUI`'s `UI_H` is trimmed to shrink the
      // panel from the bottom only (see that file + the note below).
      screenDefaults.pz = center.z + Math.sign(center.z || 1) * 0.002 + 0.1 + UI_TOP_ANCHOR_NUDGE / 2;
      // This GLB is authored Z-up: X is the panel's true width, Z is its true
      // height (the screen stands "tall" along Z when open), and Y is just
      // the panel's own thin depth/thickness. Earlier revisions fed
      // `Math.max(size.x, size.y)` into BOTH the width AND height targets —
      // since size.y is comparatively negligible, that max always resolved
      // to size.x, so height was silently being derived from the WIDTH value
      // instead of size.z. Using the correct axes directly (with one shared
      // fill fraction, since both are now the real planar dimensions) keeps
      // the synthetic screen quad's aspect ratio matching the real panel's.
      const SCREEN_FILL_FRACTION = 0.9;
      // Height gets its own, smaller fraction — visual tuning against the
      // reference screenshots found the panel still reading slightly tall
      // relative to the bezel opening even after the shared fraction above
      // was dialed in for width.
      const SCREEN_HEIGHT_FILL_FRACTION = 0.83;
      screenDefaults.width = size.x * SCREEN_FILL_FRACTION;
      screenDefaults.height = size.z * SCREEN_HEIGHT_FILL_FRACTION;
    } else {
      console.warn(
        '[Laptop] splitMeshByZ found no triangles above LAPTOP.lidZThreshold — hingePivot was never created, ' +
          'so the physical lid will not open/close and the screen UI has nowhere to attach.',
      );
    }

    // Scale using the whole (lid+base) bounding box so the real-world size
    // stays correct.
    const overallBox = new THREE.Box3().setFromObject(clone);
    const overallSize = new THREE.Vector3();
    overallBox.getSize(overallSize);
    const maxDim = Math.max(overallSize.x, overallSize.y, overallSize.z) || 1;
    clone.scale.setScalar(LAPTOP.targetSize / maxDim);
    clone.updateMatrixWorld(true);

    const grounded = new THREE.Group();
    grounded.add(clone);

    const screenMaterial = createScreenPortalMaterial(LAPTOP.screenColor);

    return { root: grounded, screenMaterial, screenDefaults };
  }, [scene]);

  const { px, py, pz, rx, ry, rz, width, height, lightRange } = useControls(
    'Laptop Screen',
    {
      transform: folder(
        {
          // NOTE: these are pivot-local coordinates, measured on the LID's raw
          // (pre-normalization) geometry — `mesh` is a child of `pivot`, which
          // itself lives inside the normalized/scaled clone, so a local offset
          // here is scaled down automatically same as `pivot.position` already
          // is. That raw scale can be several units, well past what the old
          // -1..1 / 0..1 slider ranges allowed (silently clamping width/height
          // to 1.0, far smaller than their true computed default) — widened to
          // fit the actual magnitudes.
          px: { value: screenDefaults.px, min: -10, max: 10, step: 0.005 },
          py: { value: screenDefaults.py, min: -10, max: 10, step: 0.005 },
          pz: { value: screenDefaults.pz, min: -10, max: 10, step: 0.005 },
          // The pivot's own basis (open) maps local Y -> world Z and local Z ->
          // world -Y (a side-effect of the GLB's authored axis conversion), so a
          // plain PlaneGeometry (facing local Z) lies flat instead of standing
          // upright. +90 deg about X cancels that, making the quad vertical and
          // camera-facing, matching how the GLTF's own lid meshes are attached.
          rx: { value: Math.PI / 2, min: -Math.PI, max: Math.PI, step: 0.01 },
          ry: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
          rz: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
          width: { value: screenDefaults.width, min: 0.02, max: 10, step: 0.01 },
          height: { value: screenDefaults.height, min: 0.02, max: 10, step: 0.01 },
          lightRange: { value: 0.6, min: 0.05, max: 2, step: 0.01 },
        },
        { collapsed: true },
      ),
    },
  );

  // Attach the screen quad + its light to the hinge pivot once (they ride along
  // with the lid automatically from then on); geometry is rebuilt if the tuned
  // width/height change.
  const screenGeometry = useMemo(() => new THREE.PlaneGeometry(width, height), [width, height]);
  useMemo(() => {
    const pivot = hingePivotRef.current;
    if (!pivot) return;

    if (!screenMeshRef.current) {
      const mesh = new THREE.Mesh(screenGeometry, screenMaterial);
      mesh.name = 'screen-portal-quad';
      pivot.add(mesh);
      screenMeshRef.current = mesh;
    } else {
      screenMeshRef.current.geometry = screenGeometry;
    }

    if (!screenLightRef.current) {
      // Low decay (1) so the falloff is a soft even wash instead of the sharp
      // inverse-square hotspot a close-range point light throws on whatever
      // geometry sits right under it (was blowing the keyboard deck out to
      // solid white).
      const light = new THREE.PointLight(LAPTOP.screenColor, 0, 1.2, 1);
      pivot.add(light);
      screenLightRef.current = light;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenGeometry, screenMaterial]);

  useFrame((state) => {
    const pivot = hingePivotRef.current;
    if (pivot) {
      pivot.rotation.x = THREE.MathUtils.lerp(LAPTOP.closedAngle, LAPTOP.openAngle, sceneAnim.lidOpen);
    }

    // Once the camera has dived through the screen, it's behind the viewer —
    // fade the quad and its light out so they don't blow out the tunnel view
    // from point-blank range.
    const throughFactor = 1 - sceneAnim.camDive;

    const mesh = screenMeshRef.current;
    if (mesh) {
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ry, rz);
      const mat = mesh.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = state.clock.elapsedTime;
      mat.uniforms.uGlow.value = sceneAnim.screenGlow * throughFactor;
      mat.uniforms.uPortal.value = sceneAnim.portalForm * throughFactor;
    }

    const light = screenLightRef.current;
    if (light) {
      // Pushed forward off the panel (away from the keyboard deck directly
      // below) so its nearest point isn't sitting on solid geometry.
      light.position.set(px, py, pz + 0.08);
      light.distance = lightRange;
      light.intensity = sceneAnim.monitorLight * 0.35 * throughFactor;
    }

    // Track the screen quad's actual world transform onto the (separately,
    // normally-parented) UI group. We deliberately do NOT reuse `pivot` as a
    // second JSX <primitive> parent for the Html overlay — R3F attaches
    // primitives to their JSX parent via Object3D.add(), which detaches the
    // object from any existing parent first, so a second <primitive
    // object={pivot}> would rip the pivot out of the laptop's mesh hierarchy
    // (collapsing its world transform — the screen would jump miles away and
    // become unclickable/unfocusable). Copying the world transform every
    // frame instead keeps the pivot's real parentage intact.
    //
    // This asset's GLTF ancestor chain bakes in a mirrored (negative) scale
    // axis (an artifact of its Z-up -> Y-up conversion), which is why the
    // mesh's own quaternion alone isn't enough to reproduce its true visual
    // orientation — decomposing then reconstructing with a plain positive
    // scale rendered the UI lying flat instead of upright. Preserving each
    // axis's SIGN while replacing its magnitude with `uiScale` keeps that
    // mirroring (and therefore the correct orientation) intact.
    const uiGroup = uiGroupRef.current;
    if (uiGroup && mesh && uiGroup.parent) {
      const parent = uiGroup.parent;
      mesh.updateWorldMatrix(true, false);
      parent.updateWorldMatrix(true, false);

      tmpMeshWorld.current.copy(mesh.matrixWorld).decompose(tmpPos.current, tmpQuat.current, tmpScale.current);
      // The mesh's own local scale is identity (only position/rotation are
      // set on it above) — its decomposed world scale is entirely the
      // ancestor chain's (the normalized clone's) uniform factor. Multiplying
      // that into `width / UI_W` gives the quad's real on-screen world size
      // per DOM pixel; scaling back up by drei's distance-factor divisor
      // (see the constant above) cancels the 1/40 it otherwise applies, so
      // the panel matches the quad's actual footprint with no separate
      // empirical fudge factor to drift out of sync when the model changes.
      const uiScale =
        (width / UI_W) * Math.abs(tmpScale.current.x || 1) * HTML_TRANSFORM_DISTANCE_FACTOR_INVERSE;
      tmpScale.current.set(
        Math.sign(tmpScale.current.x || 1) * uiScale,
        Math.sign(tmpScale.current.y || 1) * uiScale,
        Math.sign(tmpScale.current.z || 1) * uiScale,
      );
      tmpMeshWorld.current.compose(tmpPos.current, tmpQuat.current, tmpScale.current);

      tmpParentInv.current.copy(parent.matrixWorld).invert();
      tmpLocal.current.multiplyMatrices(tmpParentInv.current, tmpMeshWorld.current);
      tmpLocal.current.decompose(uiGroup.position, uiGroup.quaternion, uiGroup.scale);
    }
  });

  return (
    <group
      position={[LAPTOP.position[0], DESK_HEIGHT + LAPTOP.position[1], LAPTOP.position[2]]}
      rotation={[0, LAPTOP.rotationY, 0]}
    >
      <primitive object={root} />
      {/* A normally-parented group (not attached to `pivot` — see the
          world-transform sync in useFrame above) that tracks the screen
          quad's position/rotation every frame, so the embedded browser UI
          rides along with the lid without disturbing the mesh hierarchy. */}
      <group ref={uiGroupRef}>
        <LaptopScreenUI />
      </group>
    </group>
  );
}
