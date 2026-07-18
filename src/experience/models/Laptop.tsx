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
 * Empirically-measured gap between "world units" as the shader quad mesh
 * experiences them (nested inside the model's own normalized/scaled clone)
 * and as drei's `<Html transform>` overlay experiences them (a sibling group
 * outside that hierarchy — see the world-transform sync in useFrame below).
 * Determined by rendering at a known `uiScale`, measuring the panel's actual
 * on-screen pixel footprint, and comparing it against the quad's — not a
 * derived/theoretical constant, so re-measure if the model or its import
 * pipeline changes materially.
 */
const HTML_SCALE_CALIBRATION = 2.16;

/**
 * The laptop GLB is authored open, so we split its meshes into the screen (lid)
 * cluster and the keyboard/base cluster by geometry-space Z, reparent the screen
 * under a hinge pivot at its back-bottom edge, and drive that pivot's rotation
 * every frame from `sceneAnim.lidOpen` — closed on load, opening on its own as
 * the S2_LID_OPEN cinematic beat plays. A shader-driven quad (boot glow ->
 * liquid portal) and a matching point light ride along as children of the
 * same pivot, so both track the lid's motion for free.
 */
export function Laptop() {
  const { scene } = useGLTF('/models/electronics/laptop.glb');
  const pivotRef = useRef<THREE.Object3D | null>(null);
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
    const baseMeshes: THREE.Mesh[] = [];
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
        positive.geometry.computeBoundingBox();
        lidMeshes.push(positive);
        lidBounds.union(positive.geometry.boundingBox!);
        if (!commonParent) commonParent = positive.parent;
      }
      if (negative) {
        baseMeshes.push(negative);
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
    if (commonParent) {
      const parent = commonParent as THREE.Object3D;
      const pivot = new THREE.Object3D();
      pivot.name = 'lid-pivot';
      parent.add(pivot);
      pivot.position.set(0, lidBounds.min.y, lidBounds.min.z);
      parent.updateMatrixWorld(true);
      lidMeshes.forEach((m) => pivot.attach(m));
      pivot.rotation.x = LAPTOP.closedAngle; // starting angle; driven per-frame from here on
      // Force the rotated pivot's subtree matrices to recompute now — otherwise
      // normalizeObject's Box3.setFromObject can measure the lid's stale (open)
      // world matrix and ground the laptop ~5cm too high, leaving it floating.
      clone.updateMatrixWorld(true);
      pivotRef.current = pivot;

      const size = new THREE.Vector3();
      lidBounds.getSize(size);
      const center = new THREE.Vector3();
      lidBounds.getCenter(center);
      center.sub(pivot.position);
      screenDefaults.px = center.x;
      screenDefaults.py = center.y;
      // Nudge just off the lid's inner face so the quad doesn't z-fight the mesh.
      screenDefaults.pz = center.z + Math.sign(center.z || 1) * 0.002;
      screenDefaults.width = Math.max(size.x, size.y) * 0.82;
      screenDefaults.height = Math.max(size.x, size.y) * 0.52;
    }

    // Scale using the whole (lid+base) bounding box so the real-world size
    // stays correct, but CENTER and GROUND using only the BASE (keyboard/
    // case) cluster. The folded lid can overhang the case unevenly (the
    // closed angle isn't a perfectly flush fold), so a whole-object bounding
    // box center/min-y is skewed off the case's true footprint — that skew
    // is what made the laptop look off-center/misaligned and left it
    // floating with a visible gap/shadow under the case.
    const overallBox = new THREE.Box3().setFromObject(clone);
    const overallSize = new THREE.Vector3();
    overallBox.getSize(overallSize);
    const maxDim = Math.max(overallSize.x, overallSize.y, overallSize.z) || 1;
    clone.scale.setScalar(LAPTOP.targetSize / maxDim);
    clone.updateMatrixWorld(true);

    const baseBox = new THREE.Box3();
    baseBox.makeEmpty();
    baseMeshes.forEach((m) => baseBox.expandByObject(m));
    const baseCenter = new THREE.Vector3();
    baseBox.getCenter(baseCenter);
    clone.position.x -= baseCenter.x;
    clone.position.z -= baseCenter.z;
    clone.position.y -= baseBox.min.y;

    const grounded = new THREE.Group();
    grounded.add(clone);

    const screenMaterial = createScreenPortalMaterial(LAPTOP.screenColor);

    return { root: grounded, screenMaterial, screenDefaults };
  }, [scene]);

  const { px, py, pz, rx, ry, rz, width, height, lightRange, uiScale } = useControls(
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
          // Derived from the shader quad's own default width instead of an
          // unrelated guessed constant, so the DOM search-bar panel's
          // rendered footprint scales with the same geometry that sizes the
          // quad it's laid over, rather than the two drifting independently
          // as the model changes. `screenDefaults.width` is in raw,
          // pre-normalization geometry units (same space as the quad's own
          // `width` control above). drei's `<Html transform>` doesn't map
          // world-units 1:1 with the wrapping group's object-scale the way
          // the quad mesh (nested inside the normalized/scaled clone) does —
          // `HTML_SCALE_CALIBRATION` is that gap, measured empirically by
          // comparing the panel's rendered on-screen footprint against the
          // quad's at the S4_OS_READY camera pose.
          uiScale: {
            value: (screenDefaults.width / UI_W) * HTML_SCALE_CALIBRATION,
            min: 0.0005,
            max: 0.06,
            step: 0.0005,
          },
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
    const pivot = pivotRef.current;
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
    const pivot = pivotRef.current;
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
