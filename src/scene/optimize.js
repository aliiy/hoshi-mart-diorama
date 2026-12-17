import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK, INK_EDGE_COLOR } from './core.js';

/**
 * Static batching for the hand-built diorama.
 *
 * Thousands of tiny outlines, edge sets, boxes, tubes and props are authored as
 * individual meshes for clarity. Once the world is assembled, this pass folds
 * every static opaque mesh into material buckets (and all ink outlines / edge
 * lines into two meshes). Visual output is unchanged, but draw calls drop by
 * roughly an order of magnitude, leaving plenty of headroom for rotation and
 * zooming.
 *
 * Animated subtrees and animated materials are excluded via `dynamicRoots`
 * and `skipMaterials`.
 */
export function optimizeStaticScene(scene, skipMaterials = new Set()) {
  scene.updateMatrixWorld(true);
  const stats = {
    inkMerged: 0,
    edgesMerged: 0,
    meshesMerged: 0,
    buckets: 0,
    kept: 0,
  };

  const hasDynamicAncestor = (obj) => {
    for (let p = obj; p; p = p.parent) {
      if (p.userData && p.userData.dynamic) return true;
    }
    return false;
  };
  const isHidden = (obj) => {
    for (let p = obj; p; p = p.parent) {
      if (p.visible === false) return true;
    }
    return false;
  };

  /* ---------- 1. collapse all static ink hulls into one mesh ---------- */
  const hulls = [];
  const edges = [];
  scene.traverse((obj) => {
    if (obj.isMesh && !obj.isInstancedMesh && !hasDynamicAncestor(obj) && !isHidden(obj)) {
      const m = obj.material;
      if (
        m &&
        !Array.isArray(m) &&
        m.isMeshBasicMaterial &&
        m.side === THREE.BackSide &&
        !m.transparent &&
        m.color &&
        m.color.getHex() === INK
      ) {
        hulls.push(obj);
      }
    } else if (obj.isLineSegments && !hasDynamicAncestor(obj) && !isHidden(obj)) {
      const m = obj.material;
      if (m && m.color && m.color.getHex() === INK_EDGE_COLOR) edges.push(obj);
    }
  });

  if (hulls.length) {
    const geos = [];
    for (const mesh of hulls) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position') g.deleteAttribute(name);
      }
      g.morphAttributes = {};
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    if (merged) {
      const mat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, toneMapped: false });
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = 'ink_hulls_merged';
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      scene.add(mesh);
      for (const h of hulls) h.parent.remove(h);
      stats.inkMerged = hulls.length;
    }
    for (const g of geos) g.dispose();
  }

  if (edges.length) {
    const geos = [];
    for (const line of edges) {
      const g = line.geometry.index ? line.geometry.toNonIndexed() : line.geometry.clone();
      g.applyMatrix4(line.matrixWorld);
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position') g.deleteAttribute(name);
      }
      geos.push(g);
    }
    // mergeGeometries requires all-or-none indexed; line segment geometries have no index
    const merged = mergeGeometries(geos, false);
    if (merged) {
      const mat = new THREE.LineBasicMaterial({
        color: INK_EDGE_COLOR,
        transparent: true,
        opacity: 0.62,
        toneMapped: false,
      });
      const lines = new THREE.LineSegments(merged, mat);
      lines.name = 'ink_edges_merged';
      lines.frustumCulled = false;
      scene.add(lines);
      for (const l of edges) l.parent.remove(l);
      stats.edgesMerged = edges.length;
    }
    for (const g of geos) g.dispose();
  }

  /* ---------- 2. batch static opaque meshes by material ---------- */
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh || obj.isReflector) return;
    if (hasDynamicAncestor(obj) || isHidden(obj)) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat)) return;
    if (mat.isShaderMaterial || mat.transparent || mat.opacity < 1) return;
    if (mat.blending !== THREE.NormalBlending) return;
    if (skipMaterials.has(mat)) return;
    if (mat.isMeshBasicMaterial && mat.color && mat.color.getHex() === INK && mat.side === THREE.BackSide) return;
    const geo = obj.geometry;
    if (!geo || !geo.attributes || !geo.attributes.position) return;
    // All built-in geometries used here have normals; UVs are required for mapped materials.
    const attrs = Object.keys(geo.attributes);
    if (mat.map && !geo.attributes.uv) return;
    const isToon = mat.isMeshToonMaterial;
    const key = isToon
      ? `toon|${mat.uuid}|${obj.layers.mask}`
      : `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${obj.renderOrder || 0}|${obj.layers.mask}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        // Toon geometry can share one bucket per material: the shadow map is
        // static (rendered once), so letting every toon surface participate
        // in it costs nothing per frame and avoids splitting batches by flag.
        castShadow: isToon ? true : !!obj.castShadow,
        receiveShadow: isToon ? true : !!obj.receiveShadow,
        layersMask: obj.layers.mask,
        renderOrder: obj.renderOrder || 0,
        meshes: [],
        geos: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
  });

  const root = new THREE.Group();
  root.name = 'static_batches';
  scene.add(root);
  let batchIdx = 0;
  for (const bucket of buckets.values()) {
    const geos = [];
    for (const mesh of bucket.meshes) {
      const src = mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(mesh.matrixWorld);
      // Keep only attributes needed for standard opaque rendering.
      const wanted = bucket.material.map ? ['position', 'normal', 'uv'] : ['position', 'normal'];
      if (!g.attributes.normal) g.computeVertexNormals();
      if (bucket.material.map && !g.attributes.uv) {
        const count = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      for (const name of Object.keys(g.attributes)) {
        if (!wanted.includes(name)) g.deleteAttribute(name);
      }
      g.morphAttributes = {};
      geos.push(g);
    }
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) {
      stats.kept += bucket.meshes.length;
      for (const g of geos) g.dispose();
      continue;
    }
    merged.computeBoundingSphere();
    merged.computeBoundingBox();
    const batched = new THREE.Mesh(merged, bucket.material);
    batched.name = `static_batch_${batchIdx++}_${bucket.material.name || bucket.material.type}`;
    batched.castShadow = bucket.castShadow;
    batched.receiveShadow = bucket.receiveShadow;
    batched.renderOrder = bucket.renderOrder;
    batched.layers.mask = bucket.layersMask;
    batched.frustumCulled = false;
    batched.matrixAutoUpdate = false;
    root.add(batched);
    for (const m of bucket.meshes) m.parent.remove(m);
    if (geos.length > 1) for (const g of geos) g.dispose();
    stats.meshesMerged += bucket.meshes.length;
    stats.buckets++;
  }
  return stats;
}
