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

export interface TopFacingPatches {
  left: THREE.BufferGeometry | null;
  right: THREE.BufferGeometry | null;
}

/**
 * Pull the real, already-flat/top-facing surface out of a normalized object
 * instead of approximating it with a hand-placed `PlaneGeometry`. Built for
 * props whose "page"/"note" surface isn't a separate sub-mesh in the source
 * GLB (fused into the same primitives as curled/fanned edges), so there's no
 * name or material to select by — only geometry itself tells you which
 * triangles are the flat top surface.
 *
 * For every triangle in every mesh under `object` (already-normalized, so
 * this operates in exactly the frame that object renders in — `matrixWorld`
 * is computed relative to `object` itself, not a live scene), the world-space
 * face normal is computed directly from its (already world-transformed)
 * vertices — robust to non-uniform scale, unlike transforming a stored
 * per-vertex normal through the same matrix. Triangles whose normal isn't
 * close to world +Y (fanned page edges, curled stack, spine hump, cover) are
 * discarded, and so is any survivor whose 3 vertices don't all share the same
 * x-sign — measured directly off this book's GLB, ~26% of "flat" triangles
 * straddle the x=0 spine line, and bucketing those by centroid alone let both
 * pages' independently-textured patches physically overlap in that shared
 * strip, which is what made two pages' handwriting read as one merged block.
 *
 * The surviving points per side are NOT rendered as the raw triangle soup —
 * measured coverage was only ~13-15% of each side's own bounding box (i.e.
 * mostly gaps), which is why text looked bunched into a small area instead of
 * spread across the page. A dense grid is built spanning each side's real
 * bounding box instead — but its `y` is NOT a single least-squares plane fit:
 * measured residuals between the real points and their own best-fit plane
 * reach ~2-3.7cm on a page that's only ~10-17cm across, i.e. this surface has
 * genuine curvature far too large for one flat tilt to average out (a first
 * attempt at this used a global plane fit and made the notebook's text
 * disappear entirely — the flat grid dipped below the real curved page at
 * enough points that the opaque book mesh occluded it). Instead each grid
 * vertex's `y` is inverse-distance-weighted from the real nearby sample
 * points, so the surface actually follows the true (curved) shape rather
 * than averaging it into a plane — still 100% real, measured geometry, just
 * densified into a clean, fully-tiled surface a canvas texture can spread
 * across, the same way `writings.png` does.
 */
export function extractTopFacingPatches(object: THREE.Object3D, normalThreshold = 0.9): TopFacingPatches {
  object.updateMatrixWorld(true);

  interface Pt {
    x: number;
    y: number;
    z: number;
  }
  const leftPts: Pt[] = [];
  const rightPts: Pt[] = [];

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const position = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!position) return;
    const index = mesh.geometry.index;
    const triCount = index ? index.count / 3 : position.count / 3;
    const vertexAt = (i: number) => (index ? index.getX(i) : i);

    for (let t = 0; t < triCount; t++) {
      a.fromBufferAttribute(position, vertexAt(t * 3)).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(position, vertexAt(t * 3 + 1)).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(position, vertexAt(t * 3 + 2)).applyMatrix4(mesh.matrixWorld);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      normal.crossVectors(ab, ac);
      if (normal.lengthSq() < 1e-12) continue; // degenerate triangle
      normal.normalize();
      if (normal.y < normalThreshold) continue;

      // Spine-straddling guard: reject any triangle whose vertices aren't
      // all on the same side of x=0, so left/right patches can never overlap.
      const signA = Math.sign(a.x);
      const signB = Math.sign(b.x);
      const signC = Math.sign(c.x);
      if (signA !== signB || signA !== signC) continue;

      const bucket = signA < 0 ? leftPts : rightPts;
      bucket.push({ x: a.x, y: a.y, z: a.z }, { x: b.x, y: b.y, z: b.z }, { x: c.x, y: c.y, z: c.z });
    }
  });

  function buildGrid(points: Pt[]): THREE.BufferGeometry | null {
    if (points.length < 3) {
      return null;
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const spanX = maxX - minX || 1;
    const spanZ = maxZ - minZ || 1;

    // Inverse-distance-weighted height at (x,z): blends the real nearby
    // sample points instead of forcing a single flat plane through a surface
    // that's actually curved (see the function doc comment above for why).
    // Squared distance in the x/z plane only — height is what we're solving
    // for, not part of the distance metric.
    function idwHeight(x: number, z: number): number {
      let weightSum = 0;
      let ySum = 0;
      for (const p of points) {
        const dx = x - p.x;
        const dz = z - p.z;
        const distSq = dx * dx + dz * dz;
        const weight = 1 / (distSq + 1e-6);
        weightSum += weight;
        ySum += weight * p.y;
      }
      return ySum / weightSum;
    }

    const segsX = 10;
    const segsZ = 14;
    const positions: number[] = [];
    const uvs: number[] = [];
    for (let j = 0; j <= segsZ; j++) {
      const v = j / segsZ;
      const z = minZ + v * spanZ;
      for (let i = 0; i <= segsX; i++) {
        const u = i / segsX;
        const x = minX + u * spanX;
        const y = idwHeight(x, z);
        positions.push(x, y, z);
        // V is flipped: the raw v mapping put the canvas's "top" on the
        // far/wall-side Z extreme, so handwriting read facing away from the
        // camera (toward the wall) instead of toward the user.
        uvs.push(u, 1 - v);
      }
    }
    const indices: number[] = [];
    const rowLen = segsX + 1;
    for (let j = 0; j < segsZ; j++) {
      for (let i = 0; i < segsX; i++) {
        const topLeft = j * rowLen + i;
        const topRight = topLeft + 1;
        const bottomLeft = topLeft + rowLen;
        const bottomRight = bottomLeft + 1;
        // Winding verified by hand for increasing x/z: gives a +Y-facing
        // normal, matching the camera looking down from above.
        indices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  return { left: buildGrid(leftPts), right: buildGrid(rightPts) };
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
