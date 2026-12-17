import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/*  Palette & shared resources                                         */
/* ------------------------------------------------------------------ */

export const INK = 0x0d1324;
export const INK_EDGE_COLOR = 0x0b1020;
export const FONT_JP =
  '"Yu Gothic", "Yu Gothic UI", "Meiryo", "Hiragino Sans", "Noto Sans JP", "Microsoft YaHei", sans-serif';
export const FONT_DISPLAY =
  '"Arial Rounded MT Bold", "Yu Gothic", "Hiragino Maru Gothic ProN", "Meiryo", sans-serif';

let maxAniso = 8;
export function setMaxAniso(v) {
  maxAniso = Math.min(16, v || 8);
}
export function getMaxAniso() {
  return maxAniso;
}

const gradSteps = new Uint8Array([58, 128, 198, 255]);
const gradientMap = new THREE.DataTexture(gradSteps, gradSteps.length, 1, THREE.RedFormat);
gradientMap.minFilter = THREE.NearestFilter;
gradientMap.magFilter = THREE.NearestFilter;
gradientMap.generateMipmaps = false;
gradientMap.needsUpdate = true;

const toonCache = new Map();

/**
 * Cached three-step toon material.
 * emissiveMix > 0 adds a little self-illumination while keeping the base hue.
 */
export function toon(color, opts = {}) {
  const key = [
    color,
    opts.emissiveMix ?? '',
    opts.emissive ?? '',
    opts.ei ?? '',
    opts.flatShading ? 'flat' : '',
    opts.side ?? '',
  ].join('|');
  if (!opts.unique && toonCache.has(key)) return toonCache.get(key);
  const base = new THREE.Color(color);
  const m = new THREE.MeshToonMaterial({
    color: base,
    gradientMap,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive !== undefined) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.ei ?? 0.55;
  } else if (opts.emissiveMix) {
    m.emissive = base.clone().multiplyScalar(opts.emissiveMix);
  }
  if (opts.transparent) {
    m.transparent = true;
    m.opacity = opts.opacity ?? 1;
  }
  if (!opts.unique) toonCache.set(key, m);
  return m;
}

/** Unlit, HDR-capable flat colour (values above 1 feed the bloom pass). */
export function glowMat(color, intensity = 1.6, opts = {}) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  const m = new THREE.MeshBasicMaterial({
    color: c,
    toneMapped: false,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? !opts.transparent,
    blending: opts.blending ?? THREE.NormalBlending,
  });
  return m;
}

/** Emissive textured material. */
export function glowTex(tex, intensity = 1.15, opts = {}) {
  const m = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? !opts.transparent,
    alphaTest: opts.alphaTest ?? 0,
    toneMapped: false,
    blending: opts.blending ?? THREE.NormalBlending,
  });
  m.color.setScalar(intensity);
  return m;
}

const hullMat = new THREE.MeshBasicMaterial({
  color: INK,
  side: THREE.BackSide,
  toneMapped: false,
});
const edgeMat = new THREE.LineBasicMaterial({
  color: INK_EDGE_COLOR,
  transparent: true,
  opacity: 0.62,
  toneMapped: false,
});

export function materialOf(input, opts = {}) {
  if (input && input.isMaterial) return input;
  return toon(input, opts);
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

export function expandGeometry(geometry, t) {
  const g = geometry.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + nor.getX(i) * t,
      pos.getY(i) + nor.getY(i) * t,
      pos.getZ(i) + nor.getZ(i) * t,
    );
  }
  pos.needsUpdate = true;
  g.computeBoundingSphere();
  return g;
}

function applyTransform(mesh, x, y, z, opts) {
  mesh.position.set(x, y, z);
  if (opts.ry || opts.rx || opts.rz) {
    mesh.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0, opts.order ?? 'XYZ');
  }
  if (opts.scale !== undefined) {
    if (Array.isArray(opts.scale)) mesh.scale.set(...opts.scale);
    else mesh.scale.setScalar(opts.scale);
  }
  if (opts.name) mesh.name = opts.name;
  if (opts.renderOrder !== undefined) mesh.renderOrder = opts.renderOrder;
  mesh.castShadow = !!opts.cast;
  mesh.receiveShadow = opts.receive ?? true;
  return mesh;
}

function attachOutline(mesh, hullGeo, edgeGeo) {
  if (hullGeo) {
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.name = `${mesh.name || 'mesh'}_ink`;
    hull.userData.isOutline = true;
    hull.castShadow = false;
    hull.receiveShadow = false;
    hull.renderOrder = mesh.renderOrder;
    mesh.add(hull);
  }
  if (edgeGeo) {
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    edges.name = `${mesh.name || 'mesh'}_edges`;
    edges.userData.isOutline = true;
    mesh.add(edges);
  }
}

/** Box positioned by its bottom-centre. */
export function addBoxB(parent, w, h, d, material, x, yb, z, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, yb + h / 2, z, opts);
  parent.add(mesh);
  const t = opts.hullT ?? 0.026;
  const hullGeo = opts.hull
    ? new THREE.BoxGeometry(w + 2 * t, h + 2 * t, d + 2 * t)
    : null;
  const edgeGeo = opts.edges ? new THREE.EdgesGeometry(geo, opts.edgeAngle ?? 30) : null;
  attachOutline(mesh, hullGeo, edgeGeo);
  return mesh;
}

/** Box positioned by its centre. */
export function addBoxC(parent, w, h, d, material, x, yc, z, opts = {}) {
  return addBoxB(parent, w, h, d, material, x, yc - h / 2, z, opts);
}

/** Rounded box positioned by its bottom-centre. */
export function addRoundedB(parent, w, h, d, r, material, x, yb, z, opts = {}) {
  const geo = new RoundedBoxGeometry(w, h, d, opts.segments ?? 3, r);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, yb + h / 2, z, opts);
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.025;
    const hullGeo = new RoundedBoxGeometry(w + 2 * t, h + 2 * t, d + 2 * t, opts.segments ?? 3, r + t);
    attachOutline(mesh, hullGeo, null);
  }
  return mesh;
}

/** Cylinder positioned by its bottom-centre. */
export function addCylB(parent, rt, rb, h, material, x, yb, z, opts = {}) {
  const radial = opts.radial ?? 14;
  const open = !!opts.open;
  const geo = new THREE.CylinderGeometry(rt, rb, h, radial, opts.heightSegments ?? 1, open);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, yb + h / 2, z, opts);
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.025;
    const hullGeo = new THREE.CylinderGeometry(
      Math.max(0.001, rt + t),
      Math.max(0.001, rb + t),
      h + 2 * t,
      radial,
      1,
      open,
    );
    attachOutline(mesh, hullGeo, null);
  }
  return mesh;
}

export function addSphere(parent, r, material, x, y, z, opts = {}) {
  const geo = new THREE.SphereGeometry(r, opts.ws ?? 16, opts.hs ?? 12, opts.phiStart ?? 0, opts.phiLength ?? Math.PI * 2, opts.thetaStart ?? 0, opts.thetaLength ?? Math.PI);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, y, z, opts);
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.025;
    const hullGeo = new THREE.SphereGeometry(r + t, opts.ws ?? 16, opts.hs ?? 12, opts.phiStart ?? 0, opts.phiLength ?? Math.PI * 2, opts.thetaStart ?? 0, opts.thetaLength ?? Math.PI);
    attachOutline(mesh, hullGeo, null);
  }
  return mesh;
}

export function addIco(parent, r, detail, material, x, y, z, opts = {}) {
  const geo = new THREE.IcosahedronGeometry(r, detail);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, y, z, opts);
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.022;
    attachOutline(mesh, expandGeometry(geo, t), null);
  }
  return mesh;
}

export function addTorus(parent, R, tube, radialSeg, tubularSeg, material, x, y, z, opts = {}) {
  const arc = opts.arc ?? Math.PI * 2;
  const geo = new THREE.TorusGeometry(R, tube, radialSeg, tubularSeg, arc);
  const mat = materialOf(material, opts);
  const mesh = applyTransform(new THREE.Mesh(geo, mat), x, y, z, opts);
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.018;
    attachOutline(mesh, new THREE.TorusGeometry(R, tube + t, radialSeg, tubularSeg, arc), null);
  }
  return mesh;
}

/** Flat plane, default facing +Z. Use rx: -Math.PI/2 for floors. */
export function addPlane(parent, w, h, material, x, y, z, opts = {}) {
  const geo = opts.geometry ?? new THREE.PlaneGeometry(w, h, opts.segW ?? 1, opts.segH ?? 1);
  const mesh = applyTransform(new THREE.Mesh(geo, material), x, y, z, opts);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

/** Cylinder rod between two local points. */
export function addRod(parent, a, b, radius, material, opts = {}) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  if (len < 1e-5) return null;
  const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mat = materialOf(material, opts);
  const geo = new THREE.CylinderGeometry(opts.taper ? radius * (opts.taper) : radius, radius, len, opts.radial ?? 8, 1, !!opts.open);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(mid);
  mesh.quaternion.copy(q);
  mesh.castShadow = !!opts.cast;
  mesh.receiveShadow = opts.receive ?? true;
  parent.add(mesh);
  if (opts.hull) {
    const t = opts.hullT ?? 0.018;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(radius + t, radius + t, len + 2 * t, opts.radial ?? 8), hullMat);
    hull.position.copy(mid);
    hull.quaternion.copy(q);
    hull.userData.isOutline = true;
    mesh.add(hull);
    hull.position.set(0, 0, 0);
    hull.quaternion.identity();
  }
  return mesh;
}

export function addTube(parent, points, radius, material, opts = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, opts.segments ?? 32, radius, opts.radial ?? 6, false);
  const mesh = new THREE.Mesh(geo, materialOf(material, opts));
  mesh.castShadow = !!opts.cast;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

/** Invisible vertical cylinder used only for raycasting clicks. */
export function addHitVolume(parent, r, h, x, yb, z, onClick) {
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat);
  mesh.position.set(x, yb + h / 2, z);
  mesh.userData.onClick = onClick;
  parent.add(mesh);
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  Canvas textures & graphic helpers                                  */
/* ------------------------------------------------------------------ */

export function makeCanvasTexture(w, h, draw, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = opts.wrapS ?? THREE.ClampToEdgeWrapping;
  tex.wrapT = opts.wrapT ?? THREE.ClampToEdgeWrapping;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  if (opts.offset) tex.offset.set(opts.offset[0], opts.offset[1]);
  tex.needsUpdate = true;
  return tex;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Draw text fitted to maxWidth by shrinking font-size. */
export function fittedText(ctx, text, x, y, maxWidth, fontSize, family = FONT_DISPLAY, weight = '900', opts = {}) {
  let size = fontSize;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = opts.baseline ?? 'middle';
  ctx.font = `${weight} ${size}px ${family}`;
  const metrics = ctx.measureText(text);
  if (metrics.width > maxWidth) {
    size = Math.max(8, Math.floor((size * maxWidth) / metrics.width));
    ctx.font = `${weight} ${size}px ${family}`;
  }
  if (opts.stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts.strokeWidth ?? Math.max(2, size * 0.085);
    ctx.strokeStyle = opts.stroke;
    ctx.strokeText(text, x, y, maxWidth);
  }
  ctx.fillStyle = opts.fill ?? '#1a2a3f';
  ctx.fillText(text, x, y, maxWidth);
  return { width: ctx.measureText(text).width, size };
}

export function verticalText(ctx, text, x, y, step, opts = {}) {
  const chars = [...text];
  let yy = y;
  for (const ch of chars) {
    fittedText(ctx, ch, x, yy, opts.maxWidth ?? step * 0.92, opts.fontSize ?? step * 0.82, opts.family ?? FONT_JP, opts.weight ?? '900', opts);
    yy += step;
  }
  return yy;
}

/* ------------------------------------------------------------------ */
/*  Halo / sprite helpers                                              */
/* ------------------------------------------------------------------ */

const glowTexCache = new Map();
export function glowTexture(key = 'white') {
  if (glowTexCache.has(key)) return glowTexCache.get(key);
  const tex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.86)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  glowTexCache.set(key, tex);
  return tex;
}

export function addHalo(parent, color, scale, x, y, z, opts = {}) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: new THREE.Color(color).multiplyScalar(opts.intensity ?? 1.4),
    transparent: true,
    opacity: opts.opacity ?? 0.8,
    blending: opts.normal ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: opts.depthTest ?? true,
    toneMapped: false,
    fog: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, y, z);
  sp.scale.set(scale, scale * (opts.aspect ?? 1), 1);
  sp.renderOrder = opts.renderOrder ?? 20;
  parent.add(sp);
  return sp;
}

export function addLight(parent, color, intensity, distance, x, y, z, decay = 2) {
  const l = new THREE.PointLight(color, intensity, distance, decay);
  l.position.set(x, y, z);
  parent.add(l);
  return l;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export { THREE, RoundedBoxGeometry, gradientMap };
