import {
  THREE,
  toon,
  addBoxB,
  addRoundedB,
  addCylB,
  addSphere,
  addIco,
  addRod,
  addTube,
  mulberry32,
  INK,
} from './core.js';
import { GROUND_Y } from './ground.js';

const BACK_INK = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function tubeWithInk(parent, points, radius, material, opts = {}) {
  addTube(parent, points, radius + (opts.ink ?? 0.022), BACK_INK, {
    segments: opts.segments ?? 18,
    radial: 6,
  });
  const body = addTube(parent, points, radius, material, {
    segments: opts.segments ?? 18,
    radial: opts.radial ?? 8,
    cast: opts.cast ?? false,
  });
  return body;
}

export function addPotPlant(parent, { x, z, groundY = GROUND_Y, scale = 1, potColor = '#c97858', flower = null, type = 'bush', seed = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.scale.setScalar(scale);
  g.name = 'potted_plant';
  parent.add(g);
  const rnd = mulberry32(seed * 79 + 13);
  addCylB(g, 0.21, 0.145, 0.32, toon(potColor, { emissiveMix: 0.2 }), 0, 0, 0, { radial: 16, hull: true, hullT: 0.02, cast: true });
  addCylB(g, 0.235, 0.235, 0.06, toon(potColor, { emissiveMix: 0.22 }), 0, 0.29, 0, { radial: 16, hull: true, hullT: 0.018 });
  addCylB(g, 0.2, 0.2, 0.025, toon('#2a1f1b', { emissiveMix: 0.08 }), 0, 0.34, 0, { radial: 16 });
  const greens = [
    toon('#2e7468', { emissiveMix: 0.18 }),
    toon('#439079', { emissiveMix: 0.2 }),
    toon('#5fae86', { emissiveMix: 0.2 }),
    toon('#1f5d60', { emissiveMix: 0.18 }),
  ];
  if (type === 'snake') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd();
      const h = 0.55 + rnd() * 0.35;
      const grp = new THREE.Group();
      grp.position.set(Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09);
      grp.rotation.set(Math.sin(a) * 0.22, rnd() * 3, -Math.cos(a) * 0.22);
      g.add(grp);
      const mat = greens[i % greens.length];
      addIco(grp, 0.075, 0, mat, 0, h / 2, 0, { scale: [0.62, h / 0.15, 0.35], hull: true, hullT: 0.016, cast: true });
      addIco(grp, 0.05, 0, mat, 0.02, h + 0.04, 0, { scale: [0.42, 1.9, 0.26], hull: true, hullT: 0.014 });
    }
  } else if (type === 'tall') {
    addRod(g, [0, 0.34, 0], [0.04, 1.02, 0.02], 0.035, toon('#5f4537', { emissiveMix: 0.15 }), { radial: 8, hull: true, hullT: 0.018, cast: true });
    addRod(g, [0.02, 0.72, 0.01], [-0.19, 0.98, 0.05], 0.022, toon('#5f4537', { emissiveMix: 0.15 }), { radial: 7 });
    addRod(g, [0.03, 0.8, 0.01], [0.2, 1.06, -0.06], 0.022, toon('#5f4537', { emissiveMix: 0.15 }), { radial: 7 });
    const clusters = [
      [0.02, 1.14, 0.0, 0.3],
      [-0.2, 1.0, 0.05, 0.22],
      [0.23, 1.08, -0.05, 0.23],
      [-0.06, 1.3, -0.07, 0.21],
      [0.13, 1.24, 0.1, 0.19],
    ];
    clusters.forEach(([qx, qy, qz, r], i) => {
      addIco(g, r, 1, greens[i % greens.length], qx, qy, qz, {
        ry: rnd() * 3,
        scale: [1, 0.82 + rnd() * 0.2, 1],
        hull: true,
        hullT: 0.022,
        cast: true,
      });
    });
    for (let i = 0; i < 5; i++) {
      addSphere(g, 0.042, toon('#ffb24d', { emissiveMix: 0.32 }), -0.24 + rnd() * 0.5, 0.98 + rnd() * 0.35, (rnd() - 0.5) * 0.32, {
        ws: 8,
        hs: 6,
        hull: true,
        hullT: 0.01,
      });
    }
  } else {
    const clusters = [
      [0.0, 0.59, 0.0, 0.26],
      [-0.2, 0.54, 0.04, 0.19],
      [0.19, 0.56, -0.04, 0.2],
      [0.03, 0.76, -0.05, 0.21],
      [-0.12, 0.68, 0.13, 0.17],
      [0.13, 0.68, 0.12, 0.16],
    ];
    clusters.forEach(([qx, qy, qz, r], i) => {
      addIco(g, r, 1, greens[i % greens.length], qx, qy, qz, {
        ry: rnd() * 3,
        scale: [1, 0.86 + rnd() * 0.2, 1],
        hull: true,
        hullT: 0.022,
        cast: true,
      });
    });
    if (flower) {
      const fm = toon(flower, { emissiveMix: 0.36 });
      for (let i = 0; i < 7; i++) {
        const a = rnd() * Math.PI * 2;
        const rr = 0.18 + rnd() * 0.16;
        addSphere(g, 0.038, fm, Math.cos(a) * rr, 0.62 + rnd() * 0.22, Math.sin(a) * rr, { ws: 8, hs: 6 });
      }
    }
  }
  return g;
}

export function addPlanterBox(parent, {
  x,
  z,
  w = 1.35,
  d = 0.46,
  ry = 0,
  groundY = GROUND_Y,
  color = '#1d4b5d',
  plants = 3,
  flowers = ['#ffae5e', '#ffd76e'],
}) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'planter_box';
  parent.add(g);
  addRoundedB(g, w, 0.38, d, 0.045, toon(color, { emissiveMix: 0.16 }), 0, 0, 0, {
    hull: true,
    hullT: 0.026,
    edges: true,
    cast: true,
  });
  addBoxB(g, w - 0.07, 0.03, d - 0.07, toon('#201d25', { emissiveMix: 0.08 }), 0, 0.365, 0, {});
  addBoxB(g, w - 0.08, 0.02, 0.03, toon('#c7a467', { emissiveMix: 0.18 }), 0, 0.25, d / 2 + 0.008, {});
  const rnd = mulberry32(Math.round(x * 31 + z * 17) + 91);
  const cols = ['#2f766a', '#46957d', '#62b28a', '#266568'];
  for (let i = 0; i < plants; i++) {
    const px = plants === 1 ? 0 : -((w - 0.3) / 2) + (i * (w - 0.3)) / (plants - 1);
    const pz = (rnd() - 0.5) * 0.08;
    const rad = 0.21 + rnd() * 0.05;
    addIco(g, rad, 1, toon(cols[i % cols.length], { emissiveMix: 0.2 }), px, 0.52 + rnd() * 0.08, pz, {
      scale: [1.05, 0.94 + rnd() * 0.2, 0.95],
      ry: rnd() * 3,
      hull: true,
      hullT: 0.022,
      cast: true,
    });
    addIco(g, rad * 0.7, 1, toon(cols[(i + 1) % cols.length], { emissiveMix: 0.22 }), px + 0.13, 0.47, pz + 0.06, {
      ry: rnd() * 3,
      hull: true,
      hullT: 0.018,
      cast: true,
    });
    for (let k = 0; k < 4; k++) {
      const a = rnd() * Math.PI * 2;
      addSphere(g, 0.034, toon(flowers[(i + k) % flowers.length], { emissiveMix: 0.34 }), px + Math.cos(a) * rad * 0.72, 0.54 + rnd() * 0.19, pz + Math.sin(a) * rad * 0.7, {
        ws: 8,
        hs: 6,
      });
    }
  }
  return g;
}

export function addHedge(parent, { x0, z0, x1, z1, h = 0.72, w = 0.55, groundY = GROUND_Y, colors = ['#2d6e64', '#3a8373', '#245c5d'], seed = 3 }) {
  const g = new THREE.Group();
  g.name = 'hedge';
  parent.add(g);
  const rnd = mulberry32(seed * 113 + 5);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const n = Math.max(2, Math.round(len / 0.62));
  const alongX = Math.abs(dx) > Math.abs(dz);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const hh = h * (0.86 + rnd() * 0.2);
    const ww = w * (0.9 + rnd() * 0.16);
    const y = groundY + hh / 2 - 0.02;
    addIco(g, 0.42, 1, toon(colors[i % colors.length], { emissiveMix: 0.18 }), x0 + dx * t, y, z0 + dz * t, {
      scale: [(alongX ? 0.52 : ww) / 0.42, hh / 0.84, (alongX ? ww : 0.52) / 0.42],
      ry: rnd() * 3,
      hull: true,
      hullT: 0.026,
      cast: true,
    });
  }
  return g;
}

export function addTree(parent, { x, z, groundY = GROUND_Y, scale = 1, seed = 4, colorShift = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.scale.setScalar(scale);
  g.name = 'street_tree';
  parent.add(g);
  const rnd = mulberry32(seed * 97 + 21);
  const bark = toon('#5d493e', { emissiveMix: 0.14 });
  addCylB(g, 0.14, 0.21, 2.5, bark, 0, 0, 0, { radial: 10, hull: true, hullT: 0.024, cast: true });
  addIco(g, 0.3, 0, toon('#22272e', { emissiveMix: 0.08 }), 0, 0.1, 0, { scale: [1.4, 0.35, 1.4] });
  tubeWithInk(g, [[0, 2.25, 0], [0.18, 2.8, 0.06], [0.55, 3.2, 0.12], [0.92, 3.48, 0.05]], 0.085, bark, { segments: 14, ink: 0.02, cast: true });
  tubeWithInk(g, [[0.05, 2.2, 0], [-0.25, 2.75, 0.1], [-0.72, 3.16, 0.15], [-1.02, 3.45, 0.08]], 0.08, bark, { segments: 14, ink: 0.02, cast: true });
  tubeWithInk(g, [[0.0, 2.35, 0], [0.1, 2.95, -0.2], [0.22, 3.45, -0.58]], 0.07, bark, { segments: 12, ink: 0.018, cast: true });
  const greens = colorShift ? ['#275f68', '#3a8279', '#559a82', '#2d7074'] : ['#2a6c62', '#3e8c78', '#5caa86', '#215e61'];
  const clusters = [
    [0.08, 3.85, 0.0, 0.78],
    [0.95, 3.72, 0.08, 0.56],
    [-1.0, 3.68, 0.12, 0.58],
    [-0.35, 4.32, -0.16, 0.54],
    [0.55, 4.35, 0.26, 0.5],
    [0.15, 3.65, 0.72, 0.5],
    [-0.32, 3.68, -0.64, 0.48],
    [0.6, 3.95, -0.55, 0.46],
    [-0.62, 4.0, -0.48, 0.42],
  ];
  clusters.forEach(([qx, qy, qz, r], i) => {
    addIco(g, r, 1, toon(greens[i % greens.length], { emissiveMix: 0.18 }), qx, qy, qz, {
      ry: rnd() * 3,
      scale: [1.08, 0.82 + rnd() * 0.16, 1.02],
      hull: true,
      hullT: 0.028,
      cast: true,
    });
  });
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    addIco(g, 0.14, 1, toon('#78c69d', { emissiveMix: 0.24 }), Math.cos(a) * 1.05, 3.85 + rnd() * 0.55, Math.sin(a) * 0.85, {
      scale: [1, 0.7, 1],
      hull: true,
      hullT: 0.018,
    });
  }
  return g;
}
