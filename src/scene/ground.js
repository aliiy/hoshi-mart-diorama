import {
  THREE,
  toon,
  glowMat,
  glowTex,
  addBoxB,
  addBoxC,
  addRoundedB,
  addCylB,
  addPlane,
  addTorus,
  makeCanvasTexture,
  drawStar,
  fittedText,
  FONT_DISPLAY,
  FONT_JP,
  mulberry32,
  setMaxAniso,
} from './core.js';
import {
  paverTexture,
  asphaltTexture,
  basePlaqueTexture,
  baseSidePlateTexture,
  underBaseGlowTexture,
} from './textures.js';

export const GROUND_Y = 0.16;
export const LOT = { x0: -11.55, x1: 4.86, z0: -11.55, z1: 3.35 };
export const SOUTH_WALK = { x0: -11.55, x1: 4.96, z0: 8.2, z1: 11.45 };
export const EAST_WALK = { x0: 10.0, x1: 11.45, z0: -11.45, z1: 8.2 };
export const CORNER_WALK = { x0: 10.0, x1: 11.45, z0: 8.2, z1: 11.45 };

/* ------------------------------------------------------------------ */
/*  Small procedural decals                                            */
/* ------------------------------------------------------------------ */

function roadTextTexture(text, vertical = false) {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(226,236,255,0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${vertical ? 158 : 160}px ${FONT_JP}`;
    if (vertical) {
      const chars = [...text];
      chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 92 + i * 164));
    } else {
      ctx.fillText(text, w / 2, h / 2 + 8);
    }
  });
}

function manholeTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#2e3850';
    ctx.beginPath();
    ctx.arc(cx, cy, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#586885';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#44536e';
    ctx.lineWidth = 9;
    for (const r of [198, 158, 114]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // radial spokes
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 20; i++) {
      ctx.rotate((Math.PI * 2) / 20);
      ctx.strokeStyle = '#4b5b77';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(118, 0);
      ctx.lineTo(196, 0);
      ctx.stroke();
    }
    ctx.restore();
    // raised studs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.fillStyle = '#63738f';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 217, cy + Math.sin(a) * 217, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // star centre
    ctx.fillStyle = '#7d8ba4';
    drawStar(ctx, cx, cy, 62, 27);
    ctx.fill();
    ctx.fillStyle = '#2e3850';
    drawStar(ctx, cx, cy, 42, 18);
    ctx.fill();
    ctx.fillStyle = '#93a4c1';
    ctx.font = `700 25px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町 下水道', cx, cy + 224);
    // highlight arc
    ctx.strokeStyle = 'rgba(180,210,255,0.26)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 228, -2.4, -1.2);
    ctx.stroke();
  });
}

function parkingNumberTexture(label) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(230,239,255,0.84)';
    ctx.font = `900 150px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);
  });
}

/* ------------------------------------------------------------------ */
/*  Collector's plinth                                                 */
/* ------------------------------------------------------------------ */

function buildPlinth(scene) {
  const base = new THREE.Group();
  base.name = 'collectors_plinth';
  scene.add(base);

  const std = (color, roughness = 0.42, metalness = 0.22, opts = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive: opts.emissive ?? 0x03060e,
      emissiveIntensity: opts.ei ?? 0.35,
    });

  // Deep studio floor + soft pool of light under the model
  const floor = addPlane(
    base,
    220,
    220,
    new THREE.MeshBasicMaterial({ color: 0x080f1f, fog: true }),
    0,
    -1.175,
    0,
    { rx: -Math.PI / 2, name: 'studio_floor', receive: false },
  );
  floor.renderOrder = -5;
  // Hidden: the painted sky card now provides the full backdrop and shifts
  // with the time of day; the pool of light below the plinth stays.
  floor.visible = false;
  const glow = addPlane(
    base,
    62,
    62,
    new THREE.MeshBasicMaterial({
      map: underBaseGlowTexture(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    }),
    0,
    -1.168,
    0,
    { rx: -Math.PI / 2, name: 'underbase_glow', receive: false },
  );
  glow.renderOrder = -4;

  // layered lacquer base
  addRoundedB(base, 24.92, 0.62, 24.92, 0.36, std(0x0b1122, 0.46, 0.3), 0, -1.16, 0, {
    hull: true,
    hullT: 0.028,
    cast: true,
    name: 'plinth_lower',
  });
  addRoundedB(base, 24.68, 0.058, 24.68, 0.3, std(0xc7a663, 0.29, 0.78, { emissive: 0x4a3715, ei: 0.45 }), 0, -0.548, 0, {
    hull: true,
    hullT: 0.012,
    name: 'plinth_brass_inlay',
  });
  addRoundedB(base, 24.42, 0.48, 24.42, 0.24, std(0x151d37, 0.4, 0.28), 0, -0.502, 0, {
    hull: true,
    hullT: 0.028,
    cast: true,
    name: 'plinth_upper',
  });
  addRoundedB(base, 24.2, 0.07, 24.2, 0.12, std(0x243252, 0.34, 0.32, { emissive: 0x0a1730, ei: 0.7 }), 0, -0.048, 0, {
    hull: true,
    hullT: 0.02,
    name: 'plinth_top_rim',
  });

  // inlaid brass pinstripe around upper tier (thin strips slightly proud of the face)
  const pinMat = std(0xc29f5e, 0.3, 0.72, { emissive: 0x503b15, ei: 0.5 });
  addBoxC(base, 24.44, 0.012, 0.022, pinMat, 0, -0.454, 12.215, {});
  addBoxC(base, 0.022, 0.012, 24.44, pinMat, 12.215, -0.454, 0, {});
  addBoxC(base, 24.44, 0.012, 0.022, pinMat, 0, -0.454, -12.215, {});
  addBoxC(base, 0.022, 0.012, 24.44, pinMat, -12.215, -0.454, 0, {});

  // front plaque on lower tier
  addRoundedB(base, 6.72, 0.43, 0.07, 0.07, std(0x0b1224, 0.36, 0.42), -1.3, -0.985, 12.445, {
    hull: true,
    hullT: 0.018,
    name: 'name_plaque_housing',
  });
  addPlane(base, 6.46, 0.35, glowTex(basePlaqueTexture(), 0.82), -1.3, -0.77, 12.488, {
    name: 'name_plaque',
  });
  // tiny screws
  const screwMat = std(0xd7b46c, 0.3, 0.8, { emissive: 0x3a2a0e, ei: 0.4 });
  for (const sx of [-4.54, 1.94]) {
    addCylB(base, 0.035, 0.035, 0.02, screwMat, sx, -0.798, 12.487, { rx: Math.PI / 2, radial: 10 });
  }

  // side plate on east face
  addRoundedB(base, 0.07, 0.84, 0.84, 0.06, std(0x0b1224, 0.36, 0.42), 12.445, -1.0, 3.6, {
    hull: true,
    hullT: 0.016,
  });
  addPlane(base, 0.72, 0.72, glowTex(baseSidePlateTexture(), 0.86), 12.487, -0.58, 3.6, {
    ry: Math.PI / 2,
    name: 'side_emblem',
  });

  // small brass corner keys
  for (const [x, z] of [
    [-12.04, 12.04],
    [12.04, 12.04],
    [12.04, -12.04],
    [-12.04, -12.04],
  ]) {
    addBoxB(base, 0.14, 0.34, 0.14, std(0xb99658, 0.32, 0.7), x, -0.66, z, { edges: true, edgesAngle: 40 });
  }
  return base;
}

/* ------------------------------------------------------------------ */
/*  Paving slabs                                                       */
/* ------------------------------------------------------------------ */

function makePaverMaterial(w, d, tint, seed = 1) {
  const tex = paverTexture(seed);
  tex.repeat.set(w / 2.35, d / 2.35);
  tex.needsUpdate = true;
  const m = new THREE.MeshToonMaterial({
    map: tex,
    color: tint,
    gradientMap: toon('#ffffff').gradientMap,
  });
  m.emissive = new THREE.Color('#10182a');
  m.emissiveIntensity = 0.26;
  return m;
}

function addSlab(parent, rect, h, tint, seed, overlayMat, name) {
  const w = rect.x1 - rect.x0;
  const d = rect.z1 - rect.z0;
  const cx = (rect.x0 + rect.x1) / 2;
  const cz = (rect.z0 + rect.z1) / 2;
  const mapMat = makePaverMaterial(w, d, tint, seed);
  const mesh = addBoxB(parent, w, h, d, mapMat, cx, 0, cz, {
    hull: true,
    hullT: 0.022,
    receive: true,
    name,
  });
  return mesh;
}

function addCurbRun(parent, group, axis, fixed, from, to, top, opts = {}) {
  // axis 'x' means the run lies along X at z=fixed
  const segLen = opts.segLen ?? 1.45;
  const width = opts.width ?? 0.11;
  const h = opts.height ?? 0.036;
  const color = opts.color ?? 0x8694b1;
  const total = Math.abs(to - from);
  const n = Math.max(1, Math.round(total / segLen));
  const len = total / n;
  const dir = Math.sign(to - from);
  const mat = toon(color);
  for (let i = 0; i < n; i++) {
    const a = from + dir * i * len;
    const b = a + dir * len;
    const mid = (a + b) / 2;
    if (axis === 'x') {
      addBoxB(group, Math.abs(b - a) - 0.025, h, width, mat, mid, top - h, fixed, {
        hull: true,
        hullT: 0.016,
        edges: true,
        edgeAngle: 40,
        name: 'curb_stone',
      });
    } else {
      addBoxB(group, width, h, Math.abs(b - a) - 0.025, mat, fixed, top - h, mid, {
        hull: true,
        hullT: 0.016,
        edges: true,
        edgeAngle: 40,
        name: 'curb_stone',
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Road markings                                                      */
/* ------------------------------------------------------------------ */

function buildRoadMarkings(scene) {
  const g = new THREE.Group();
  g.name = 'road_markings';
  scene.add(g);

  const paint = toon('#d7e2fb', { emissiveMix: 0.26 });
  const paintWorn = toon('#9aaac8', { emissiveMix: 0.2 });
  const vicMat = new THREE.MeshBasicMaterial({
    map: roadTextTexture('止まれ'),
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const Y = 0.034;
  const addMark = (w, d, x, z, material = paint, rz = 0) => {
    const m = addPlane(g, w, d, material, x, Y, z, { rx: -Math.PI / 2, rz, receive: false });
    m.renderOrder = 1;
    return m;
  };

  // zebra crossing across the south road
  for (let i = 0; i < 6; i++) {
    addMark(2.72, 0.41, 1.92, 3.74 + i * 0.79);
  }
  // zebra crossing across the east road
  for (let i = 0; i < 6; i++) {
    addMark(0.43, 2.62, 5.36 + i * 0.85, 1.85);
  }
  // stop lines
  addMark(0.24, 2.12, 0.33, 4.68);
  addMark(2.25, 0.24, 8.73, 0.33);

  // worn centre lines
  const dash = (axis, fixed, from, to, dashLen = 0.85, gap = 0.72) => {
    let p = from;
    while (p + dashLen <= to) {
      if (axis === 'x') addMark(dashLen, 0.095, p + dashLen / 2, fixed, paintWorn);
      else addMark(0.095, dashLen, fixed, p + dashLen / 2, paintWorn);
      p += dashLen + gap;
    }
  };
  dash('x', 5.85, -11.2, 0.05);
  dash('z', 7.48, -11.1, 0.0);
  dash('z', 7.48, 8.95, 11.25);

  // lane edge lines
  const edgeLine = (w, d, x, z, material = paintWorn) => addMark(w, d, x, z, material);
  edgeLine(7.2, 0.07, -7.7, 3.62);
  edgeLine(5.2, 0.07, -7.66, 8.04);
  edgeLine(6.3, 0.07, 9.72, 8.04);
  edgeLine(0.06, 2.7, 5.14, -9.75);
  edgeLine(0.06, 8.1, 9.83, -7.1);

  // painted stop text: south road (eastbound lane)
  const v1Geo = new THREE.PlaneGeometry(1.95, 1.95);
  v1Geo.rotateX(-Math.PI / 2);
  v1Geo.rotateY(-Math.PI / 2);
  const v1 = addPlane(g, 1.95, 1.95, vicMat, -1.9, 0.041, 4.72, {
    geometry: v1Geo,
    receive: false,
  });
  v1.renderOrder = 3;
  // painted stop text: east road (southbound lane, readable on approach from the north)
  const v2Geo = new THREE.PlaneGeometry(1.65, 2.7);
  v2Geo.rotateX(-Math.PI / 2);
  v2Geo.rotateY(Math.PI);
  const v2 = addPlane(g, 1.65, 2.7, new THREE.MeshBasicMaterial({
    map: roadTextTexture('止まれ', true),
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }), 8.74, 0.041, -1.7, {
    geometry: v2Geo,
    receive: false,
  });
  v2.renderOrder = 3;

  // forward arrows
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.11, -0.65);
  arrowShape.lineTo(0.11, -0.65);
  arrowShape.lineTo(0.11, 0.08);
  arrowShape.lineTo(0.3, 0.08);
  arrowShape.lineTo(0, 0.65);
  arrowShape.lineTo(-0.3, 0.08);
  arrowShape.lineTo(-0.11, 0.08);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrow = (x, z, ry) => {
    const m = new THREE.Mesh(arrowGeo, paintWorn);
    m.rotation.set(-Math.PI / 2, 0, 0);
    const wrap = new THREE.Group();
    wrap.position.set(x, 0.036, z);
    wrap.rotation.y = ry;
    wrap.add(m);
    g.add(wrap);
  };
  arrow(-8.0, 4.62, -Math.PI / 2);
  arrow(-5.0, 4.62, -Math.PI / 2);
  arrow(6.15, -4.2, Math.PI);
  arrow(6.15, -7.3, Math.PI);
  arrow(8.85, 9.6, 0);

  return g;
}

/* ------------------------------------------------------------------ */
/*  Street furniture set into the ground                               */
/* ------------------------------------------------------------------ */

function addDrainGrate(parent, x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.021, z);
  g.rotation.y = ry;
  parent.add(g);
  const frameMat = toon('#1b2438');
  const barMat = toon('#4a5974', { emissiveMix: 0.1 });
  addBoxB(g, 0.78, 0.034, 0.3, frameMat, 0, 0, 0, { hull: false });
  addBoxB(g, 0.7, 0.012, 0.23, toon('#070b15'), 0, 0.024, 0, {});
  for (let i = 0; i < 8; i++) {
    addBoxB(g, 0.04, 0.018, 0.24, barMat, -0.31 + i * 0.088, 0.033, 0, {});
  }
  addBoxB(g, 0.72, 0.018, 0.035, barMat, 0, 0.033, 0.105, {});
  addBoxB(g, 0.72, 0.018, 0.035, barMat, 0, 0.033, -0.105, {});
}

function addManhole(parent, x, z, r = 0.44, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.02, z);
  parent.add(g);
  addCylB(g, r, r, 0.024, toon('#283248', { emissiveMix: 0.1 }), 0, 0, 0, { radial: 28, hull: true, hullT: 0.014 });
  addPlane(g, r * 2 - 0.06, r * 2 - 0.06, glowTex(manholeTexture(), 0.62), 0, 0.046, 0, {
    rx: -Math.PI / 2,
    ry,
    receive: false,
  });
  addTorus(g, r - 0.02, 0.017, 8, 32, toon('#3b4861'), 0, 0.026, 0, { rx: Math.PI / 2 });
}

function addParkingBays(parent) {
  const g = new THREE.Group();
  g.name = 'parking_bays';
  parent.add(g);
  const Y = 0.164;
  const paint = toon('#e3ecff', { emissiveMix: 0.34 });
  const stripe = (w, d, x, z, material = paint) => {
    const m = addPlane(g, w, d, material, x, Y, z, {
      rx: -Math.PI / 2,
      receive: false,
      renderOrder: 1,
    });
    return m;
  };
  const x0 = -8.86;
  const x1 = -6.86;
  const x2 = -4.86;
  const zNear = 3.22;
  const zFar = 0.72;
  // bay dividers
  stripe(0.065, zNear - zFar, x0, (zNear + zFar) / 2);
  stripe(0.065, zNear - zFar, x1, (zNear + zFar) / 2);
  stripe(0.065, zNear - zFar, x2, (zNear + zFar) / 2);
  // back line
  stripe(x2 - x0 + 0.065, 0.06, (x0 + x2) / 2, zFar);
  // short lighter guide ticks
  for (let i = 0; i < 4; i++) {
    stripe(0.045, 0.2, x0 + 0.16 + i * 0.018, 2.95 - i * 0.28, paint);
  }
  // P numbers painted in each bay
  [['P 01', -7.86], ['P 02', -5.86]].forEach(([label, x]) => {
    const m = addPlane(
      g,
      0.92,
      0.92,
      new THREE.MeshBasicMaterial({
        map: parkingNumberTexture(label.split(' ')[1]),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      x,
      0.165,
      2.55,
      { rx: -Math.PI / 2, receive: false },
    );
    m.renderOrder = 2;
  });
  // parking wheel stops
  for (const cx of [-7.86, -5.86]) {
    const ws = new THREE.Group();
    ws.position.set(cx, 0.16, 1.08);
    g.add(ws);
    addRoundedB(ws, 1.42, 0.12, 0.19, 0.055, toon('#8b98b3', { emissiveMix: 0.12 }), 0, 0, 0, {
      hull: true,
      hullT: 0.022,
      cast: true,
      receive: true,
      name: 'wheel_stop',
    });
    const yellow = toon('#f1c14f', { emissiveMix: 0.35 });
    addBoxB(ws, 0.25, 0.008, 0.115, yellow, -0.38, 0.12, 0.045, {});
    addBoxB(ws, 0.25, 0.008, 0.115, yellow, 0.38, 0.12, 0.045, {});
  }
  return g;
}

/* ------------------------------------------------------------------ */
/*  Main ground builder                                                */
/* ------------------------------------------------------------------ */

export function buildGround(scene, wet) {
  const root = new THREE.Group();
  root.name = 'ground';
  scene.add(root);
  setMaxAniso(8);

  buildPlinth(root);
  buildRoadMarkings(root);

  // dark asphalt road bed underneath the transparent planar-reflection sheet
  const asphaltMat = new THREE.MeshToonMaterial({
    map: asphaltTexture(),
    color: 0xdfe5f5,
    gradientMap: toon('#ffffff').gradientMap,
  });
  asphaltMat.emissive = new THREE.Color('#0b1120');
  asphaltMat.emissiveIntensity = 0.32;
  const roadBed = addPlane(root, 24, 24, asphaltMat, 0, 0.012, 0, {
    rx: -Math.PI / 2,
    name: 'asphalt_road_bed',
    receive: true,
  });
  roadBed.renderOrder = 0;

  const slabs = new THREE.Group();
  slabs.name = 'pavement_slabs';
  root.add(slabs);

  // raised corner lot
  addSlab(slabs, LOT, GROUND_Y, 0xbfc8d6, 3, wet.overlayMaterial, 'corner_lot_slab');
  // far-side pavements
  addSlab(slabs, SOUTH_WALK, GROUND_Y, 0xbac4d4, 5, wet.overlayMaterial, 'south_sidewalk');
  addSlab(slabs, EAST_WALK, GROUND_Y, 0xb7c1d2, 8, wet.overlayMaterial, 'east_sidewalk');
  addSlab(slabs, CORNER_WALK, GROUND_Y, 0xbcc6d6, 11, wet.overlayMaterial, 'southeast_corner_walk');

  // curbs
  const curbs = new THREE.Group();
  curbs.name = 'curbs';
  root.add(curbs);
  const curbColor = 0x91a0bd;
  // lot south edge, with a lowered driveway apron between the parking bays
  addCurbRun(curbs, root, 'x', 3.30, -11.55, -8.96, 0.2, { color: curbColor });
  addCurbRun(curbs, root, 'x', 3.30, -8.90, -4.82, 0.186, {
    color: 0x7e8da9,
    height: 0.026,
    segLen: 1.02,
  });
  addCurbRun(curbs, root, 'x', 3.30, -4.82, 4.86, 0.2, { color: curbColor });
  // lot east edge
  addCurbRun(curbs, root, 'z', 4.805, -11.55, 3.32, 0.2, { color: curbColor, segLen: 1.65 });

  // opposite sidewalks
  addCurbRun(curbs, root, 'x', 8.26, -11.55, 0.50, 0.2, { color: curbColor });
  addCurbRun(curbs, root, 'x', 8.26, 0.50, 3.34, 0.186, {
    color: 0x7e8da9,
    height: 0.026,
    segLen: 0.95,
  });
  addCurbRun(curbs, root, 'x', 8.26, 3.34, 4.96, 0.2, { color: curbColor });
  addCurbRun(curbs, root, 'z', 10.055, -11.45, 0.42, 0.2, { color: curbColor, segLen: 1.65 });
  addCurbRun(curbs, root, 'z', 10.055, 0.42, 3.32, 0.186, {
    color: 0x7e8da9,
    height: 0.026,
    segLen: 0.97,
  });
  addCurbRun(curbs, root, 'z', 10.055, 3.32, 8.22, 0.2, { color: curbColor, segLen: 1.62 });
  // outer edge of the south sidewalk
  addCurbRun(curbs, root, 'x', 11.40, -11.5, 4.9, 0.2, { color: 0x6e7c96, segLen: 2.0 });
  addCurbRun(curbs, root, 'z', 11.40, -11.4, 11.4, 0.2, { color: 0x6e7c96, segLen: 2.0 });

  // small corner curbs
  addBoxB(curbs, 0.22, 0.036, 0.22, toon('#8b9ab6'), 4.74, 0.16, 3.24, {
    hull: true,
    hullT: 0.016,
    edges: true,
  });
  addBoxB(curbs, 0.22, 0.036, 0.22, toon('#8b9ab6'), 10.12, 0.16, 8.32, {
    hull: true,
    hullT: 0.016,
    edges: true,
  });

  addParkingBays(root);

  // storm drains along the gutters
  const drains = new THREE.Group();
  drains.name = 'storm_drains';
  root.add(drains);
  addDrainGrate(drains, 2.58, 3.50, 0);
  addDrainGrate(drains, -3.15, 3.50, 0);
  addDrainGrate(drains, 4.94, 1.24, Math.PI / 2);
  addDrainGrate(drains, 4.94, -4.4, Math.PI / 2);
  addDrainGrate(drains, 5.3, 8.02, 0);
  addDrainGrate(drains, 9.2, 8.34, 0);
  addDrainGrate(drains, 9.84, 6.7, Math.PI / 2);

  // manhole covers
  addManhole(root, 7.15, 5.46, 0.45, 0.3);
  addManhole(root, -2.25, 6.22, 0.42, 1.2);

  // drainage channel in the service alley
  const channel = new THREE.Group();
  channel.position.set(3.58, 0.166, -5.82);
  root.add(channel);
  addBoxB(channel, 0.22, 0.02, 2.45, toon('#1b263c'), 0, 0, 0, {});
  for (let i = 0; i < 12; i++) {
    addBoxB(channel, 0.17, 0.02, 0.035, toon('#4c5e79'), 0, 0.016, -1.1 + i * 0.2, {});
  }
  addBoxB(channel, 0.03, 0.02, 2.45, toon('#33455f'), -0.09, 0.017, 0, {});
  addBoxB(channel, 0.03, 0.02, 2.45, toon('#33455f'), 0.09, 0.017, 0, {});

  // white edge markers for the driveway (reflector posts are added with props)
  return root;
}

export function groundHeightAt(x, z) {
  const inRect = (r, pad = 0) => x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad;
  if (inRect(LOT) || inRect(SOUTH_WALK) || inRect(EAST_WALK) || inRect(CORNER_WALK)) return GROUND_Y;
  return 0.02;
}

export function isInsideStore(x, z, pad = 0) {
  return x > -6.72 - pad && x < 3.4 + pad && z > -7.34 - pad && z < 1.62 + pad;
}
