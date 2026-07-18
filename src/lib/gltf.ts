import * as THREE from 'three';

/**
 * Normalize an arbitrary GLTF scene to a target real-world size and (optionally)
 * ground it so its base sits at local y=0, centered on X/Z. This is essential
 * here because the source assets use wildly different unit scales (some in
 * meters, some in centimeters, some with size baked into node transforms).
 *
 * Uses Box3.setFromObject so it respects node-level transforms — the only
 * reliable way to measure these particular GLBs.
 */
export function normalizeObject(
  object: THREE.Object3D,
  targetSize: number,
  ground = true,
): THREE.Group {
  const group = new THREE.Group();
  group.add(object);

  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;
  object.scale.setScalar(scale);

  // Re-measure after scaling and recenter.
  const box2 = new THREE.Box3().setFromObject(object);
  const size2 = new THREE.Vector3();
  const center2 = new THREE.Vector3();
  box2.getSize(size2);
  box2.getCenter(center2);

  object.position.x -= center2.x;
  object.position.z -= center2.z;
  object.position.y -= ground ? box2.min.y : center2.y;

  return group;
}

/** Enable shadow casting/receiving and gently tame overly-glossy imported PBR. */
export function prepareMaterials(
  object: THREE.Object3D,
  opts: { cast?: boolean; receive?: boolean } = {},
): void {
  const { cast = true, receive = true } = opts;
  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
      const mats = Array.isArray(mat) ? mat : [mat];
      mats.forEach((m) => {
        if (m && 'roughness' in m) {
          // Arnold exports often come in near-mirror; nudge toward stylized matte.
          // Under a saturated warm spotlight, even moderately glossy surfaces
          // (mug, laptop lid) threw a hard, over-saturated orange specular
          // streak on the edge facing the lamp — pushed further toward matte
          // so the light reads as a soft, diffuse wash instead.
          m.envMapIntensity = 0.5;
          if (m.roughness < 0.4) m.roughness = 0.55;
          if ('metalness' in m && m.metalness > 0.2) m.metalness = 0.1;
        }
      });
    }
  });
}

/** Deep clone a loaded scene so multiple instances/normalizations don't collide. */
export function cloneScene(scene: THREE.Object3D): THREE.Object3D {
  return scene.clone(true);
}

/**
 * Split a mesh's geometry by per-triangle centroid Z against `thresholdZ`. Some
 * GLB export pipelines merge geometry by material into one primitive per
 * material, which can bundle triangles that belong on opposite sides of a
 * classification boundary (e.g. a laptop's screen-lid trim fused into the same
 * primitive as its keyboard-deck hinge cover). Per-mesh bounding-box checks
 * can't catch that — the mesh's overall centroid lands wherever the larger
 * cluster pulls it, silently dragging the smaller cluster along to the wrong
 * side. This buckets triangles individually instead.
 *
 * The two output geometries share the original position/normal/uv attribute
 * buffers (only the index arrays differ, no vertex duplication). New meshes
 * are inserted as siblings of the original (same parent, same local
 * transform) and the original is removed, so the result is a drop-in
 * replacement in the scene graph. If every triangle lands on one side, the
 * original mesh is returned untouched (the common case) as whichever side it
 * belongs to, so callers don't pay for a geometry rebuild that isn't needed.
 */
export function splitMeshByZ(
  mesh: THREE.Mesh,
  thresholdZ: number,
): { positive: THREE.Mesh | null; negative: THREE.Mesh | null } {
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const sourceIndex = geometry.index;
  const triangleCount = (sourceIndex ? sourceIndex.count : position.count) / 3;
  const vertexAt = (i: number) => (sourceIndex ? sourceIndex.getX(i) : i);

  const triangleCentroidZ = (t: number) => {
    const a = vertexAt(t * 3);
    const b = vertexAt(t * 3 + 1);
    const c = vertexAt(t * 3 + 2);
    return (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
  };

  let sawPositive = false;
  let sawNegative = false;
  const positiveIndices: number[] = [];
  const negativeIndices: number[] = [];
  for (let t = 0; t < triangleCount; t++) {
    const isPositive = triangleCentroidZ(t) > thresholdZ;
    if (isPositive) sawPositive = true;
    else sawNegative = true;
    const bucket = isPositive ? positiveIndices : negativeIndices;
    bucket.push(vertexAt(t * 3), vertexAt(t * 3 + 1), vertexAt(t * 3 + 2));
  }

  if (!(sawPositive && sawNegative)) {
    return sawPositive ? { positive: mesh, negative: null } : { positive: null, negative: mesh };
  }

  const buildSubMesh = (indices: number[]) => {
    const geo = new THREE.BufferGeometry();
    for (const name of Object.keys(geometry.attributes)) {
      geo.setAttribute(name, geometry.attributes[name]);
    }
    geo.setIndex(indices);
    const sub = new THREE.Mesh(geo, mesh.material);
    sub.name = mesh.name;
    sub.castShadow = mesh.castShadow;
    sub.receiveShadow = mesh.receiveShadow;
    sub.position.copy(mesh.position);
    sub.quaternion.copy(mesh.quaternion);
    sub.scale.copy(mesh.scale);
    return sub;
  };

  const positive = buildSubMesh(positiveIndices);
  const negative = buildSubMesh(negativeIndices);

  const parent = mesh.parent;
  if (parent) {
    parent.add(positive);
    parent.add(negative);
    parent.remove(mesh);
  }

  return { positive, negative };
}
