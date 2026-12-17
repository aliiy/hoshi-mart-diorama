import {
  THREE,
  toon,
  glowMat,
  glowTex,
  addBoxB,
  addRoundedB,
  addCylB,
  addSphere,
  addPlane,
  addRod,
  addTorus,
  addHalo,
  addLight,
  makeCanvasTexture,
  roundRect,
  drawStar,
  fittedText,
  verticalText,
  FONT_DISPLAY,
  FONT_JP,
  mulberry32,
  clamp,
} from './core.js';
import { STORE } from './store_building.js';
import {
  starBadgeTexture,
  aisleSignTexture,
  coolerHeaderTexture,
  chillerHeaderTexture,
} from './textures.js';

const FL = STORE.floorY;
const INK_NAVY = '#142d43';
const SHELF_CREAM = '#edf0e8';

/* ------------------------------------------------------------------ */
/*  Product rendering via instanced batches                            */
/* ------------------------------------------------------------------ */

let geometryCache = null;

function productGeometries() {
  if (geometryCache) return geometryCache;
  const prism = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, false);
  prism.rotateX(Math.PI / 2);
  prism.rotateZ(Math.PI / 2);
  const bottleProfile = [
    [0.0, 0.0],
    [0.47, 0.0],
    [0.5, 0.06],
    [0.5, 0.63],
    [0.37, 0.8],
    [0.3, 0.88],
    [0.3, 0.985],
    [0.24, 1.0],
    [0.0, 1.0],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bottle = new THREE.LatheGeometry(bottleProfile, 10);
  bottle.translate(0, -0.5, 0);
  geometryCache = {
    box: new THREE.BoxGeometry(1, 1, 1),
    bag: new THREE.SphereGeometry(0.5, 10, 7),
    cup: new THREE.CylinderGeometry(0.47, 0.37, 1, 12, 1, false),
    cupSleeve: new THREE.CylinderGeometry(0.478, 0.42, 1, 12, 1, true),
    bottle,
    bottleLabel: new THREE.CylinderGeometry(0.508, 0.508, 1, 12, 1, true),
    can: new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false),
    onigiri: prism,
  };
  return geometryCache;
}

export class ProductBatch {
  constructor() {
    this.buckets = new Map();
  }
  add(type, color, pos, rotY = 0, scale = [1, 1, 1], offset = [0, 0, 0]) {
    const key = `${type}|${color}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { type, color, matrices: [] };
      this.buckets.set(key, bucket);
    }
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const ox = offset[0] ?? 0;
    const oy = offset[1] ?? 0;
    const oz = offset[2] ?? 0;
    const p = new THREE.Vector3(pos[0] + ox * c + oz * s, pos[1] + oy, pos[2] - ox * s + oz * c);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const sc = new THREE.Vector3(scale[0], scale[1], scale[2]);
    bucket.matrices.push(new THREE.Matrix4().compose(p, q, sc));
  }
  finalize(parent) {
    const geos = productGeometries();
    let count = 0;
    for (const bucket of this.buckets.values()) {
      const geo = geos[bucket.type];
      if (!geo) continue;
      const mat = toon(bucket.color, { emissiveMix: 0.27 });
      const mesh = new THREE.InstancedMesh(geo, mat, bucket.matrices.length);
      for (let i = 0; i < bucket.matrices.length; i++) mesh.setMatrixAt(i, bucket.matrices[i]);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.name = `goods_${bucket.type}_${count++}`;
      parent.add(mesh);
    }
    return count;
  }
}

/**
 * Place one packaged product. `y` is the shelf surface; `rotY` turns the
 * package's printed front (+Z) to face the aisle.
 */
function pack(batch, kind, color, accent, label, x, y, z, rotY, w, h, d) {
  const cy = y + h / 2;
  const pos = [x, cy, z];
  if (kind === 'bag') {
    batch.add('bag', color, pos, rotY, [w, h, d]);
    batch.add('box', label, pos, rotY, [w * 0.60, h * 0.27, 0.02], [0, -h * 0.07, d * 0.43 + 0.006]);
    batch.add('box', accent, pos, rotY, [w * 0.38, h * 0.085, 0.022], [0, h * 0.13, d * 0.405 + 0.007]);
  } else if (kind === 'box') {
    batch.add('box', color, pos, rotY, [w, h, d]);
    batch.add('box', label, pos, rotY, [w * 0.64, h * 0.42, 0.018], [0, 0.0, d / 2 + 0.005]);
    batch.add('box', accent, pos, rotY, [w * 0.64, h * 0.11, 0.022], [0, -h * 0.27, d / 2 + 0.008]);
    batch.add('box', accent, pos, rotY, [w * 0.13, h * 0.25, 0.024], [w * 0.24, h * 0.26, d / 2 + 0.009]);
  } else if (kind === 'cup') {
    batch.add('cup', color, pos, rotY, [w, h, w]);
    batch.add('cupSleeve', accent, pos, rotY, [w * 0.985, h * 0.42, w * 0.985], [0, -h * 0.07, 0]);
    batch.add('can', label, [x, y + h + 0.006, z], rotY, [w * 0.95, 0.022, w * 0.95]);
  } else if (kind === 'bottle') {
    batch.add('bottle', color, pos, rotY, [w, h, w]);
    batch.add('bottleLabel', label, pos, rotY, [w * 1.02, h * 0.34, w * 1.02], [0, -h * 0.05, 0]);
  } else if (kind === 'onigiri') {
    batch.add('onigiri', '#fbf5e6', pos, rotY, [w, h, d]);
    batch.add('box', '#15352f', pos, rotY, [w * 0.4, h * 0.34, 0.03], [0, -h * 0.235, d * 0.44]);
    batch.add('box', accent, pos, rotY, [w * 0.34, h * 0.115, 0.027], [0, h * 0.1, d * 0.44]);
    batch.add('box', label, pos, rotY, [w * 0.18, h * 0.076, 0.03], [0, h * 0.22, d * 0.425]);
  } else if (kind === 'sandwich') {
    batch.add('onigiri', '#f7e8c1', pos, rotY, [w, h, d]);
    batch.add('box', accent, pos, rotY, [w * 0.82, h * 0.2, 0.026], [0, -h * 0.12, d * 0.44]);
    batch.add('box', label, pos, rotY, [w * 0.54, h * 0.1, 0.028], [0, h * 0.05, d * 0.435]);
    batch.add('box', '#fff5df', pos, rotY, [w * 0.52, h * 0.14, 0.024], [0, -h * 0.27, d * 0.445]);
  }
}

const PACKS = {
  snacks: {
    colors: ['#ef6355', '#ffb43d', '#ffd45c', '#47b6aa', '#4b8fe6', '#ef87a5', '#8b6bdb', '#ff8e4c', '#68c26a', '#f1e2c1', '#de5f9b', '#39b9dc', '#f7c948', '#e06a4d'],
    accents: ['#ffe08c', '#ff786b', '#33b8aa', '#fff0cf', '#77b8f2', '#f8a4b7', '#c6b3ff'],
    labels: ['#fff0cf', '#14304a', '#ffe48e', '#fff8e9', '#14304a', '#ffd7c9'],
    kinds: ['bag', 'bag', 'box', 'bag', 'box'],
    sizes: { bag: [0.21, 0.265, 0.095], box: [0.175, 0.205, 0.085] },
    gap: 0.03,
  },
  noodles: {
    colors: ['#e95a48', '#f1b842', '#2b9f99', '#3f7dca', '#f08a3e', '#7a5bc8', '#f1e7d2', '#45a56d', '#e56b92'],
    accents: ['#fff0cb', '#d94d3d', '#164c66', '#ffcf5d', '#f4f1e4', '#1f6f6e'],
    labels: ['#fff1d0', '#ffe07c', '#f7e9c8'],
    kinds: ['cup', 'cup', 'cup', 'box', 'cup'],
    sizes: { cup: [0.14, 0.158, 0.14], box: [0.195, 0.215, 0.095] },
    gap: 0.026,
  },
  bakery: {
    colors: ['#f4c16c', '#e6aa73', '#f1d7a5', '#ef939a', '#ffe1a6', '#88c08f', '#ffd36b', '#d99767', '#f7bfcc', '#f5dfb9', '#e5a866'],
    accents: ['#fff5de', '#b7623e', '#4b9f8c', '#f0675f', '#f3c14f', '#7c4c36'],
    labels: ['#fff5dd', '#6f422b', '#1e4b59', '#fffaf0'],
    kinds: ['bag', 'bag', 'box', 'bag', 'box'],
    sizes: { bag: [0.225, 0.24, 0.1], box: [0.18, 0.205, 0.085] },
    gap: 0.03,
  },
  daily: {
    colors: ['#eef1ea', '#91d1cf', '#70a5dc', '#f1b6ad', '#f4e1ae', '#a6cfa2', '#bca0e6', '#dce3ee', '#f3f2ed', '#90c3cb'],
    accents: ['#187c8c', '#ee6d5b', '#f4b74b', '#355e98', '#309b91'],
    labels: ['#fff8e7', '#f1f8fa', '#163b51', '#ffe7a3', '#fff3df'],
    kinds: ['box', 'bottle', 'box', 'bag', 'box'],
    sizes: { box: [0.165, 0.22, 0.09], bottle: [0.105, 0.235, 0.105], bag: [0.22, 0.20, 0.10] },
    gap: 0.028,
  },
  onigiri: {
    colors: ['#fbf5e6'],
    accents: ['#e56c5e', '#f3b64a', '#3e9c90', '#738fce', '#57a669', '#e68d5a', '#bb83d1'],
    labels: ['#fff2d2'],
    kinds: ['onigiri', 'onigiri', 'sandwich', 'onigiri', 'sandwich'],
    sizes: { onigiri: [0.185, 0.175, 0.075], sandwich: [0.185, 0.17, 0.075] },
    gap: 0.027,
  },
  deli: {
    colors: ['#f5e8cd', '#f1c8a5', '#f0c4d0', '#e9d99a', '#cfe2b9', '#f2dcb0', '#e4b38b', '#ffd787', '#f6d1c0', '#c3ddd8'],
    accents: ['#e96e5f', '#f1b348', '#3b9d92', '#b66c93', '#6eaa69', '#d48852'],
    labels: ['#fff6e0', '#6f4b34', '#1e5961', '#fff2c8'],
    kinds: ['cup', 'cup', 'bag', 'box', 'cup'],
    sizes: { cup: [0.135, 0.13, 0.135], bag: [0.2, 0.19, 0.09], box: [0.17, 0.17, 0.08] },
    gap: 0.03,
  },
};

function pick(rnd, arr) {
  return arr[Math.floor(rnd() * arr.length) % arr.length];
}

function fillRange(batch, cfg, rnd, xCenter, shelfY, zStart, zEnd, rotY, facingBias = 0) {
  let z = zStart;
  let guard = 0;
  let last = null;
  let remain = 0;
  while (z < zEnd - 0.1 && guard++ < 120) {
    let kind, color, accent, label, size;
    if (last && remain > 0) {
      ({ kind, color, accent, label, size } = last);
      remain--;
    } else {
      kind = cfg.kinds[Math.floor(rnd() * cfg.kinds.length + facingBias) % cfg.kinds.length];
      size = cfg.sizes[kind];
      color = pick(rnd, kind === 'onigiri' || kind === 'sandwich' ? ['#fbf5e6'] : cfg.colors);
      accent = pick(rnd, cfg.accents);
      label = pick(rnd, cfg.labels);
      remain = 1 + Math.floor(rnd() * 3.4);
      last = { kind, color, accent, label, size };
    }
    const w = size[0] * (0.96 + rnd() * 0.08);
    const h = size[1] * (0.96 + rnd() * 0.07);
    const d = size[2];
    if (z + w > zEnd) break;
    pack(batch, kind, color, accent, label, xCenter, shelfY, z + w / 2, rotY, w, h, d);
    z += w + cfg.gap + rnd() * 0.018;
  }
}

/* ------------------------------------------------------------------ */
/*  Gondola shelving                                                   */
/* ------------------------------------------------------------------ */

function endcapTexture(jp, en, accent, bg) {
  return makeCanvasTexture(256, 568, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fillStyle = bg;
    ctx.fill();
    // sun-ray pattern
    ctx.save();
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    for (let i = 0; i < 9; i++) {
      ctx.save();
      ctx.translate(w / 2, 80);
      ctx.rotate((i / 9) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-26, 700);
      ctx.lineTo(26, 700);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,244,219,0.82)';
    ctx.lineWidth = 6;
    roundRect(ctx, 12, 12, w - 24, h - 24, 21);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w / 2, 80, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bg;
    drawStar(ctx, w / 2, 80, 27, 12);
    ctx.fill();

    const chars = [...jp];
    const step = Math.min(83, 314 / chars.length);
    const fs = step * 0.86;
    let yy = 158 + step * 0.45;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3da';
    ctx.font = `900 ${fs}px ${FONT_JP}`;
    for (const ch of chars) {
      if (ch === '・') {
        ctx.beginPath();
        ctx.arc(w / 2, yy - fs * 0.05, fs * 0.13, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillText(ch, w / 2, yy);
      }
      yy += step;
    }
    ctx.fillStyle = accent;
    ctx.font = `900 20px ${FONT_DISPLAY}`;
    const words = en.split(' ');
    if (words.length > 1) {
      ctx.fillText(words[0], w / 2, 492);
      ctx.fillText(words.slice(1).join(' '), w / 2, 516);
    } else {
      ctx.fillText(en, w / 2, 504);
    }
    ctx.fillStyle = 'rgba(255,244,219,0.55)';
    ctx.font = `700 15px ${FONT_JP}`;
    ctx.fillText('HOSHI MART', w / 2, 544);
  });
}

function addHangingAisleSign(root, x, y, z, w, h, jp, en, accent, bg) {
  addRoundedB(root, w + 0.04, h + 0.035, 0.045, 0.045, toon('#122b41', { emissiveMix: 0.08 }), x, y - h / 2 - 0.017, z, {
    hull: true,
    hullT: 0.02,
    cast: false,
    name: 'hanging_aisle_sign',
  });
  const tex = aisleSignTexture(jp, en, accent, bg);
  addPlane(root, w, h, glowTex(tex, 0.93), x, y, z + 0.026, {});
  addPlane(root, w, h, glowTex(tex, 0.76), x, y, z - 0.026, { ry: Math.PI });
  const rodMat = toon('#3e526a');
  for (const sx of [-0.33, 0.33]) {
    addRod(root, [x + sx * w, y + h / 2 + 0.01, z], [x + sx * w, 3.55, z], 0.012, rodMat, {});
  }
}

export function buildGondolas(root, batch, handles) {
  const rnd = mulberry32(8901);
  const configs = [
    {
      x: -4.85,
      z0: -5.25,
      z1: -1.75,
      jp: 'お菓子',
      en: 'SNACKS',
      accent: '#ffd065',
      bg: '#d8584d',
      signAccent: '#ee6658',
      cat: 'snacks',
    },
    {
      x: -3.68,
      z0: -5.25,
      z1: -1.75,
      jp: 'カップ麺',
      en: 'NOODLES',
      accent: '#ffd065',
      bg: '#166e84',
      signAccent: '#f1b444',
      cat: 'noodles',
    },
    {
      x: -2.5,
      z0: -5.25,
      z1: -1.75,
      jp: 'パン・スイーツ',
      en: 'BAKERY & SWEETS',
      accent: '#ffe0a6',
      bg: '#b65878',
      signAccent: '#ef8ba0',
      cat: 'bakery',
    },
    {
      x: 0.9,
      z0: -5.2,
      z1: -2.35,
      jp: '日用品',
      en: 'DAILY GOODS',
      accent: '#ffd065',
      bg: '#15787f',
      signAccent: '#31bfb4',
      cat: 'daily',
    },
  ];
  const levelsRel = [0.155, 0.505, 0.855, 1.205];
  for (const cfg of configs) {
    const { x, z0, z1 } = cfg;
    const len = z1 - z0;
    const midZ = (z0 + z1) / 2;
    // kick plinth & coloured side skirts
    addBoxB(root, 0.73, 0.12, len + 0.03, toon('#133b52', { emissiveMix: 0.2 }), x, FL, midZ, {
      hull: true,
      hullT: 0.02,
      edges: true,
      cast: false,
    });
    for (const side of [-1, 1]) {
      addBoxB(root, 0.03, 0.135, len + 0.012, toon(cfg.bg, { emissiveMix: 0.22 }), x + side * 0.36, FL + 0.004, midZ, {});
    }
    // central spine
    addBoxB(root, 0.085, 1.57, len, toon('#dfe3dd', { emissiveMix: 0.24 }), x, FL + 0.105, midZ, {});
    addBoxB(root, 0.09, 0.06, len + 0.02, toon('#f4f3ea', { emissiveMix: 0.25 }), x, FL + 1.62, midZ, {});

    const shelfYs = levelsRel.map((r) => FL + r);
    let batchIdx = 0;
    const productKinds = ['snacks', 'noodles', 'bakery', 'daily'];
    for (const y of shelfYs) {
      addBoxB(root, 0.705, 0.042, len + 0.03, toon(SHELF_CREAM, { emissiveMix: 0.24 }), x, y - 0.042, midZ, { edges: false });
      for (const side of [-1, 1]) {
        const railColor = side > 0 ? '#f5d178' : '#f08a70';
        addBoxB(root, 0.022, 0.06, len + 0.08, toon(railColor, { emissiveMix: 0.24 }), x + side * 0.352, y - 0.048, midZ, {});
        // little price tags
        for (let z = z0 + 0.27; z < z1 - 0.16; z += 0.43) {
          const tagColor = (Math.floor(z * 3.3) & 1) === 0 ? '#fff8e5' : '#ffe69a';
          batch.add('box', tagColor, [x + side * 0.366, y - 0.028, z], side > 0 ? Math.PI / 2 : -Math.PI / 2, [0.082, 0.036, 0.012]);
        }
      }
    }
    // top cap & side accent strips
    addBoxB(root, 0.75, 0.055, len + 0.07, toon('#d6ded9', { emissiveMix: 0.22 }), x, FL + 1.595, midZ, {
      hull: true,
      hullT: 0.016,
    });
    for (const side of [-1, 1]) {
      addBoxB(root, 0.026, 0.075, len + 0.085, toon(cfg.bg, { emissiveMix: 0.24 }), x + side * 0.368, FL + 1.588, midZ, {});
    }

    // filled back side (both sides stocked)
    for (let lvl = 0; lvl < shelfYs.length; lvl++) {
      for (const side of [-1, 1]) {
        const xc = x + side * 0.245;
        const rot = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        fillRange(batch, PACKS[cfg.cat], rnd, xc, shelfYs[lvl], z0 + 0.17, z1 - 0.15, rot, lvl + batchIdx);
      }
      batchIdx += 3;
    }

    // front endcap
    const endZ = z1 + 0.036;
    addRoundedB(root, 0.7, 1.50, 0.07, 0.05, toon(cfg.bg, { emissiveMix: 0.12 }), x, FL + 0.075, endZ, {
      hull: true,
      hullT: 0.022,
      cast: false,
      name: 'gondola_endcap',
    });
    addPlane(root, 0.64, 1.42, glowTex(endcapTexture(cfg.jp, cfg.en, cfg.accent, cfg.bg), 0.8), x, FL + 0.825, endZ + 0.04, {});
    addBoxB(root, 0.75, 0.058, 0.12, toon('#e7e9df', { emissiveMix: 0.2 }), x, FL + 1.58, endZ, {
      hull: true,
      hullT: 0.016,
    });
    // rear end cap
    addBoxB(root, 0.7, 1.5, 0.06, toon(cfg.bg, { emissiveMix: 0.08 }), x, FL + 0.075, z0 - 0.028, {
      hull: true,
      hullT: 0.02,
    });

    // hanging category sign
    addHangingAisleSign(root, x, 3.02, z1 + 0.07, 1.04, 0.295, cfg.jp, cfg.en, cfg.signAccent, '#122a41');
  }

  // wall-length brand banner over the drinks cooler
  const bannerTex = makeCanvasTexture(1536, 224, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#0f6170');
    g.addColorStop(0.55, '#177c84');
    g.addColorStop(1, '#0f6170');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2b94c';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillStyle = '#ee6b5a';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#fff3da';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `900 94px ${FONT_JP}`;
    ctx.fillText('いつでも、あかりを。', 196, 104);
    ctx.fillStyle = '#f6c75d';
    ctx.font = `900 37px ${FONT_DISPLAY}`;
    ctx.fillText('HOSHI MART  ·  OPEN 24 HOURS', 202, 178);
    ctx.fillStyle = '#f5c45c';
    drawStar(ctx, 108, 112, 64, 29);
    ctx.fill();
    ctx.fillStyle = '#fff3da';
    ctx.beginPath();
    ctx.arc(1404, 112, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f6170';
    drawStar(ctx, 1404, 112, 36, 16);
    ctx.fill();
  });
  addPlane(root, 2.75, 0.40, glowTex(bannerTex, 0.8), -3.8, 3.12, -7.005, { name: 'deli_banner' });
}

/* ------------------------------------------------------------------ */
/*  Open chilled deli case (west wall)                                 */
/* ------------------------------------------------------------------ */

const BENTO_VARIANTS = [
  ['#ef8d48', '#6ab66a', '#e75a54'], // salmon, greens, umeboshi
  ['#b56b3d', '#f0c345', '#e85a52'], // chicken, egg, umeboshi
  ['#ee7f5c', '#f1c85a', '#72b570'], // shrimp, tamago, edamame
  ['#d8553f', '#f2d277', '#84bf71'], // spicy chicken, egg, greens
  ['#f3aa50', '#6cb48a', '#e85a52'],
  ['#c87e4c', '#f4cb5c', '#75b96a'],
];

function addBento(root, x, y, z, variant, scale = 1) {
  const [mainColor, sideColor, dotColor] = variant;
  const s = scale;
  addRoundedB(root, 0.22 * s, 0.058, 0.30 * s, 0.024, toon('#1c2635', { emissiveMix: 0.14 }), x, y, z, {
    segments: 2,
    cast: false,
  });
  // rice half
  addRoundedB(root, 0.084 * s, 0.028, 0.244 * s, 0.02, toon('#fff7e8', { emissiveMix: 0.32 }), x - 0.052 * s, y + 0.052, z, {
    segments: 2,
    cast: false,
  });
  // main dish
  addRoundedB(root, 0.083 * s, 0.03, 0.11 * s, 0.016, toon(mainColor, { emissiveMix: 0.26 }), x + 0.046 * s, y + 0.053, z - 0.063 * s, {
    segments: 2,
    cast: false,
  });
  // side dish
  addRoundedB(root, 0.076 * s, 0.026, 0.082 * s, 0.014, toon(sideColor, { emissiveMix: 0.26 }), x + 0.048 * s, y + 0.055, z + 0.064 * s, {
    segments: 2,
    cast: false,
  });
  // pickles / garnish
  addBoxB(root, 0.03 * s, 0.018, 0.05 * s, sideColor, x + 0.04 * s, y + 0.081, z + 0.078 * s, {});
  addSphere(root, 0.019 * s, toon(dotColor, { emissiveMix: 0.3 }), x - 0.055 * s, y + 0.091, z + 0.02 * s, { ws: 10, hs: 7 });
  addBoxB(root, 0.022 * s, 0.015, 0.078 * s, toon(mainColor, { emissiveMix: 0.25 }), x + 0.052 * s, y + 0.082, z - 0.028 * s, {});
}

export function buildChiller(root, batch, handles) {
  const rnd = mulberry32(4412);
  const xMid = -6.23;
  const z0 = -5.77;
  const z1 = -1.63;
  const len = z1 - z0;
  const zm = (z0 + z1) / 2;
  const shelfRel = [0.29, 0.61, 0.93, 1.25, 1.57];
  const shelfYs = shelfRel.map((r) => FL + r);

  // plinth / base
  addBoxB(root, 0.58, 0.18, len, toon('#163f56', { emissiveMix: 0.22 }), xMid, FL, zm, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: false,
  });
  addBoxB(root, 0.03, 0.17, len - 0.05, toon('#f1b44e', { emissiveMix: 0.28 }), -5.945, FL + 0.005, zm, {});
  // vent slats on base front
  for (let i = 0; i < 4; i++) {
    addBoxB(root, 0.012, 0.02, 1.1, toon('#0c263b', { emissiveMix: 0.06 }), -5.928, FL + 0.065 + i * 0.028, zm - 1.0, {});
  }
  // inner back panel
  addBoxB(root, 0.03, 1.74, len - 0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color('#d6ddce').multiplyScalar(0.72) }), -6.49, FL + 0.17, zm, {});
  // end walls
  for (const z of [z0 + 0.04, z1 - 0.04]) {
    addBoxB(root, 0.61, 1.76, 0.075, toon('#e8dfcc', { emissiveMix: 0.24 }), xMid + 0.015, FL + 0.16, z, {
      hull: true,
      hullT: 0.022,
      edges: true,
      cast: false,
    });
  }
  // top canopy / header housing
  addRoundedB(root, 0.67, 0.285, len + 0.07, 0.045, toon('#e8dfcc', { emissiveMix: 0.24 }), -6.2, FL + 1.885, zm, {
    hull: true,
    hullT: 0.024,
    cast: false,
  });
  addPlane(root, len - 0.17, 0.25, glowTex(chillerHeaderTexture(), 0.88), -5.862, FL + 2.03, zm, {
    ry: Math.PI / 2,
    name: 'chiller_header',
  });
  // interior LED lip
  addBoxB(root, 0.04, 0.03, len - 0.25, glowMat('#fff1d2', 1.45), -5.978, FL + 1.848, zm, { cast: false });

  // shelves, rails and price tags
  const tagColors = ['#fff7e3', '#ffe498', '#ffd36d', '#f58f7d'];
  for (const y of shelfYs) {
    addBoxB(root, 0.485, 0.038, len - 0.1, toon(SHELF_CREAM, { emissiveMix: 0.24 }), -6.225, y - 0.038, zm, {});
    addBoxB(root, 0.028, 0.06, len - 0.1, toon('#f3ead8', { emissiveMix: 0.24 }), -5.982, y - 0.052, zm, {});
    let k = 0;
    for (let z = z0 + 0.2; z < z1 - 0.14; z += 0.295) {
      batch.add('box', tagColors[k++ % tagColors.length], [-5.963, y - 0.025, z], Math.PI / 2, [0.084, 0.036, 0.012]);
    }
  }
  // warm under-shelf strip on bottom level
  addBoxB(root, 0.03, 0.035, len - 0.2, glowMat('#ffedc9', 1.1), -5.975, FL + 0.225, zm, {});

  const rot = Math.PI / 2;
  const xProd = -6.135;

  // ---- shelf 0 : bento + deli packs ----
  let bi = 0;
  for (const z of [-5.48, -5.13, -4.78, -4.43, -4.08, -3.73]) {
    addBento(root, -6.14, shelfYs[0], z, BENTO_VARIANTS[bi++ % BENTO_VARIANTS.length], 1.0);
  }
  fillRange(batch, PACKS.deli, rnd, xProd, shelfYs[0], -3.42, z1 - 0.13, rot, 1);

  // ---- shelf 1 : onigiri + sandwiches ----
  fillRange(batch, PACKS.onigiri, rnd, xProd, shelfYs[1], z0 + 0.2, z1 - 0.13, rot, 0);

  // ---- shelf 2 : bento + sweets ----
  for (const z of [-5.43, -5.07, -4.71, -4.35, -3.99]) {
    addBento(root, -6.14, shelfYs[2], z, BENTO_VARIANTS[bi++ % BENTO_VARIANTS.length], 1.0);
  }
  fillRange(batch, PACKS.deli, rnd, xProd, shelfYs[2], -3.72, z1 - 0.13, rot, 3);

  // ---- shelf 3 : onigiri + sandwiches (more varieties) ----
  fillRange(batch, PACKS.onigiri, rnd, xProd, shelfYs[3], z0 + 0.2, z1 - 0.13, rot, 1);

  // ---- shelf 4 : top row of deli packs ----
  fillRange(batch, PACKS.deli, rnd, xProd, shelfYs[4], z0 + 0.2, z1 - 0.13, rot, 2);

  // little vertical category flags clipped to the rail
  for (const [z, color, txt] of [
    [-4.6, '#e85e50', 'NEW'],
    [-3.6, '#14a09b', 'SALE'],
  ]) {
    const tag = makeCanvasTexture(128, 96, (ctx, w, h) => {
      roundRect(ctx, 0, 0, w, h, 14);
      ctx.fillStyle = color;
      ctx.fill();
      fittedText(ctx, txt, 64, 50, 108, 40, FONT_DISPLAY, '900', { fill: '#fff5df' });
    });
    addPlane(root, 0.17, 0.128, glowTex(tag, 0.95), -5.968, shelfYs[1] - 0.025, z, { ry: Math.PI / 2 });
  }

  // soft warm fill light inside the deli case
  addLight(root, 0xffe4bb, 2.3, 3.8, -5.72, 1.8, -3.7, 2);
}

/* ------------------------------------------------------------------ */
/*  Back-wall walk-in drinks cooler                                    */
/* ------------------------------------------------------------------ */

function coolerBackTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f5fdff');
    g.addColorStop(0.42, '#d8f4ff');
    g.addColorStop(0.76, '#a8e0f8');
    g.addColorStop(1, '#7cc9ee');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soft vertical cabinet light bars
    for (let i = 0; i < 5; i++) {
      const x = 44 + i * 230;
      const lg = ctx.createLinearGradient(x, 0, x + 42, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x, 0, 42, h);
    }
    // icy halo spots
    for (let i = 0; i < 24; i++) {
      const x = (i * 197) % w;
      const y = (i * 131) % h;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 72);
      rg.addColorStop(0, 'rgba(255,255,255,0.34)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - 72, y - 72, 144, 144);
    }
    // faint bokeh circles
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(240,252,255,${0.14 + (i % 3) * 0.05})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(68 + ((i * 163) % w), 50 + ((i * 97) % h), 18 + (i % 4) * 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    // bottom frost
    const fg = ctx.createLinearGradient(0, h - 90, 0, h);
    fg.addColorStop(0, 'rgba(255,255,255,0)');
    fg.addColorStop(1, 'rgba(255,255,255,0.7)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, h - 90, w, 90);
  });
}

export function buildDrinkCooler(root, batch, handles) {
  const rnd = mulberry32(6621);
  const x0 = -6.2;
  const x1 = -1.4;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const zBack = STORE.z0 + 0.02; // -7.18, wall interior at -7.02
  const doorZ = -6.47;
  const baseY = FL + 0.21;
  const glassH = 1.97;
  const glassMidY = baseY + 0.02 + glassH / 2;
  const headerBottom = baseY + 0.02 + glassH + 0.04;

  // backing panel and glowing interior
  addBoxB(root, w, 2.0, 0.08, toon('#152d43', { emissiveMix: 0.12 }), cx, FL + 0.2, -6.965, {});
  addPlane(root, w - 0.22, 1.86, glowTex(coolerBackTexture(), 0.82), cx, FL + 0.24 + 0.93, -6.918, {
    name: 'cooler_backlight',
  });

  // cabinet base
  addBoxB(root, w + 0.04, 0.21, 0.56, toon(INK_NAVY, { emissiveMix: 0.14 }), cx, FL, -6.76, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: false,
  });
  // vent grille along base kick
  for (let i = 0; i < 5; i++) {
    addBoxB(root, w - 0.28, 0.015, 0.02, toon('#405b75', { emissiveMix: 0.15 }), cx, FL + 0.06 + i * 0.024, -6.474, {});
  }
  addBoxB(root, w - 0.2, 0.026, 0.014, toon('#a8c4db', { emissiveMix: 0.18 }), cx, FL + 0.181, -6.471, {});

  // header
  addRoundedB(root, w + 0.06, 0.36, 0.58, 0.055, toon('#153149', { emissiveMix: 0.14 }), cx, headerBottom, -6.76, {
    hull: true,
    hullT: 0.026,
    edges: false,
    cast: false,
    name: 'drink_cooler_header',
  });
  addBoxB(root, w + 0.1, 0.045, 0.62, '#f1c255', cx, headerBottom + 0.36, -6.76, {
    hull: true,
    hullT: 0.02,
    edges: true,
    emissiveMix: 0.25,
  });
  addPlane(root, w - 0.22, 0.30, glowTex(coolerHeaderTexture(), 1.0), cx, headerBottom + 0.175, -6.464, {
    name: 'cooler_header_face',
  });
  // side pillars
  for (const x of [x0 + 0.045, x1 - 0.045]) {
    addBoxB(root, 0.1, glassH + 0.04, 0.56, toon('#173249', { emissiveMix: 0.14 }), x, baseY, -6.76, {
      hull: true,
      hullT: 0.024,
      edges: true,
      cast: false,
    });
  }
  // top and bottom rails
  addBoxB(root, w - 0.16, 0.085, 0.095, toon('#17344d', { emissiveMix: 0.14 }), cx, baseY + glassH - 0.035, doorZ - 0.02, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  addBoxB(root, w - 0.16, 0.075, 0.1, toon('#17344d', { emissiveMix: 0.14 }), cx, baseY - 0.035, doorZ - 0.02, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  // cool under-header LED strip
  addBoxB(root, w - 0.3, 0.03, 0.055, glowMat('#e5fbff', 1.4), cx, headerBottom - 0.025, -6.5, {});

  // shelves & bottles
  const bays = 5;
  const innerX0 = x0 + 0.1;
  const innerX1 = x1 - 0.1;
  const innerW = innerX1 - innerX0;
  const bayW = innerW / bays;
  const rowRel = [0.30, 0.66, 1.02, 1.38, 1.74];
  const colors = [
    ['#84d1f2', '#a9def6', '#6d6ad1', '#e95049', '#a9d567', '#61b85b', '#e95049', '#ff8a42', '#ffd059', '#e5a66e', '#f18ba7', '#5473d6', '#f2f4f1', '#7fe0d3', '#61b85b', '#ffcf5a'],
  ][0];
  const labelColors = ['#f8f5e8', '#173e58', '#ffce5c', '#f36e60', '#6fcab5', '#21707a', '#fff1cf', '#203a55'];
  for (let r = 0; r < rowRel.length; r++) {
    const y = FL + rowRel[r];
    addBoxB(root, w - 0.22, 0.034, 0.42, new THREE.MeshBasicMaterial({ color: new THREE.Color('#c9eaf8').multiplyScalar(0.8) }), cx, y - 0.034, -6.76, {});
    addBoxB(root, w - 0.22, 0.05, 0.03, new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9f8ff').multiplyScalar(0.82) }), cx, y - 0.045, -6.545, {});
    let x = innerX0 + 0.04;
    let bi = 0;
    // each door bay gets a neat row of drinks
    for (let b = 0; b < bays; b++) {
      const bayStart = innerX0 + b * bayW + 0.045;
      const bayEnd = innerX0 + (b + 1) * bayW - 0.045;
      let xx = bayStart;
      while (xx < bayEnd - 0.05) {
        const c = colors[(bi * 3 + r * 5 + b * 2 + Math.floor(bi / 3)) % colors.length];
        const lc = labelColors[(bi + r * 2) % labelColors.length];
        const bottleW = 0.086 + rnd() * 0.012;
        const bottleH = 0.225 + rnd() * 0.05 + (r % 2 === 0 ? 0.01 : 0);
        if (xx + bottleW > bayEnd) break;
        const px = xx + bottleW / 2;
        const py = y + 0.0;
        batch.add('bottle', c, [px, py + bottleH / 2, -6.68], 0, [bottleW, bottleH, bottleW]);
        batch.add('bottleLabel', lc, [px, py + bottleH / 2, -6.68], 0, [bottleW * 1.02, bottleH * 0.33, bottleW * 1.02], [0, -bottleH * 0.055, 0]);
        xx += bottleW + 0.022 + rnd() * 0.008;
        bi++;
      }
    }
    // tiny price strip tags
    for (let b = 0; b < bays; b++) {
      const bx = innerX0 + (b + 0.5) * bayW;
      batch.add('box', r % 2 ? '#ffe592' : '#fff8e6', [bx, y - 0.02, -6.529], 0, [bayW - 0.18, 0.036, 0.012]);
    }
  }

  // vertical mullions & doors
  const mullionMat = toon('#162f46', { emissiveMix: 0.14 });
  for (let i = 0; i <= bays; i++) {
    const xm = innerX0 + i * bayW;
    const isEdge = i === 0 || i === bays;
    addBoxB(root, isEdge ? 0.075 : 0.06, glassH + 0.01, 0.085, mullionMat, xm, baseY + 0.005, -6.49, {
      hull: true,
      hullT: 0.018,
      edges: true,
    });
  }
  const handleMat = toon('#cfdbea', { emissiveMix: 0.22 });
  const coolGlassMat = new THREE.MeshBasicMaterial({
    color: 0xa7dcff,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#d5efff').multiplyScalar(0.95),
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < bays; i++) {
    const xc = innerX0 + (i + 0.5) * bayW;
    const paneW = bayW - 0.075;
    const glass = addPlane(root, paneW, glassH - 0.03, coolGlassMat, xc, glassMidY, -6.455, {
      name: 'cooler_door_glass',
      receive: false,
    });
    glass.renderOrder = 6;
    // diagonal specular ribbon
    const sh = addPlane(root, 0.075, glassH * 1.25, shineMat, xc - paneW * 0.18 + (i % 2) * 0.13, glassMidY, -6.448, {
      rz: -0.24,
      receive: false,
    });
    sh.renderOrder = 7;
    const sh2 = addPlane(root, 0.025, glassH * 1.2, shineMat, xc - paneW * 0.09 + (i % 2) * 0.13, glassMidY, -6.446, {
      rz: -0.24,
      receive: false,
    });
    sh2.renderOrder = 7;
    // vertical door handle
    addRod(root, [xc + paneW * 0.37, FL + 0.93, -6.42], [xc + paneW * 0.37, FL + 1.63, -6.42], 0.021, handleMat, {
      hull: true,
      hullT: 0.012,
      radial: 8,
    });
    for (const yy of [FL + 1.0, FL + 1.56]) {
      addRod(root, [xc + paneW * 0.37, yy, -6.42], [xc + paneW * 0.37, yy, -6.47], 0.015, handleMat, { radial: 6 });
    }
  }

  // cool spill light
  addLight(root, 0xaee2ff, 4.2, 5.2, cx, 1.55, -6.05, 2);
}

/* ------------------------------------------------------------------ */
/*  Ice-cream island chest                                             */
/* ------------------------------------------------------------------ */

function iceCreamBadgeTexture() {
  return makeCanvasTexture(640, 204, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundRect(ctx, 4, 4, w - 8, h - 8, 40);
    ctx.fillStyle = '#f7f0e1';
    ctx.fill();
    ctx.strokeStyle = '#1a7d88';
    ctx.lineWidth = 7;
    roundRect(ctx, 13, 13, w - 26, h - 26, 32);
    ctx.stroke();
    ctx.fillStyle = '#1a8a95';
    ctx.beginPath();
    ctx.arc(98, 102, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd16a';
    drawStar(ctx, 98, 102, 38, 17);
    ctx.fill();
    ctx.fillStyle = '#17314b';
    ctx.font = `900 80px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI ICE', 180, 86);
    ctx.fillStyle = '#ea6b5c';
    ctx.font = `900 32px ${FONT_JP}`;
    ctx.fillText('つめた〜い アイスクリーム', 184, 148);
    // snowflake
    ctx.save();
    ctx.translate(574, 102);
    ctx.strokeStyle = '#1a8a95';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.lineTo(38, 0);
      ctx.stroke();
    }
    ctx.restore();
  });
}

export function buildIceCreamChest(root, batch, handles) {
  const cx = -0.75;
  const cz = -4.15;
  const bodyW = 1.36;
  const bodyD = 0.74;
  // dark toe base
  addBoxB(root, bodyW - 0.12, 0.13, bodyD - 0.12, toon('#122d43', { emissiveMix: 0.15 }), cx, FL, cz, {
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: false,
  });
  // rounded enamel body
  addRoundedB(root, bodyW, 0.6, bodyD, 0.085, toon('#f1eadd', { emissiveMix: 0.21 }), cx, FL + 0.08, cz, {
    hull: true,
    hullT: 0.026,
    cast: false,
    name: 'ice_chest_body',
  });
  // brand colour belts (wrap all four faces)
  const beltY = FL + 0.235;
  addBoxB(root, bodyW + 0.012, 0.055, 0.02, '#1a9298', cx, beltY, cz + bodyD / 2 + 0.002, { emissiveMix: 0.25 });
  addBoxB(root, bodyW + 0.012, 0.032, 0.02, '#f0925a', cx, beltY - 0.05, cz + bodyD / 2 + 0.002, { emissiveMix: 0.25 });
  addBoxB(root, bodyW + 0.012, 0.022, 0.02, '#ffcf62', cx, beltY - 0.082, cz + bodyD / 2 + 0.002, { emissiveMix: 0.25 });
  addBoxB(root, 0.02, 0.055, bodyD + 0.012, '#1a9298', cx - bodyW / 2 - 0.002, beltY, cz, { emissiveMix: 0.25 });
  addBoxB(root, 0.02, 0.032, bodyD + 0.012, '#f0925a', cx - bodyW / 2 - 0.002, beltY - 0.05, cz, { emissiveMix: 0.25 });
  addBoxB(root, 0.02, 0.055, bodyD + 0.012, '#1a9298', cx + bodyW / 2 + 0.002, beltY, cz, { emissiveMix: 0.25 });
  addBoxB(root, 0.02, 0.032, bodyD + 0.012, '#f0925a', cx + bodyW / 2 + 0.002, beltY - 0.05, cz, { emissiveMix: 0.25 });
  // front & west decal
  addPlane(root, 0.82, 0.26, glowTex(iceCreamBadgeTexture(), 0.86, { transparent: true, depthWrite: false }), cx, FL + 0.47, cz + bodyD / 2 + 0.018, {
    name: 'ice_chest_decal',
  });
  addPlane(root, 0.62, 0.20, glowTex(iceCreamBadgeTexture(), 0.92, { transparent: true, depthWrite: false }), cx - bodyW / 2 - 0.016, FL + 0.47, cz, {
    ry: -Math.PI / 2,
  });

  // top rim frame around the glass opening
  const topY = FL + 0.665;
  const rimMat = toon('#d7e2e5', { emissiveMix: 0.23 });
  const rimH = 0.115;
  addRoundedB(root, bodyW + 0.035, rimH, 0.115, 0.038, rimMat, cx, topY, cz + bodyD / 2 - 0.04, { hull: true, hullT: 0.016 });
  addRoundedB(root, bodyW + 0.035, rimH, 0.115, 0.038, rimMat, cx, topY, cz - bodyD / 2 + 0.04, { hull: true, hullT: 0.016 });
  addRoundedB(root, 0.115, rimH, bodyD - 0.12, 0.038, rimMat, cx - bodyW / 2 + 0.04, topY, cz, { hull: true, hullT: 0.016 });
  addRoundedB(root, 0.115, rimH, bodyD - 0.12, 0.038, rimMat, cx + bodyW / 2 - 0.04, topY, cz, { hull: true, hullT: 0.016 });
  // glowing cold floor in opening
  addPlane(root, bodyW - 0.2, bodyD - 0.16, glowTex(coolerBackTexture(), 0.78), cx, topY + 0.028, cz, {
    rx: -Math.PI / 2,
    receive: false,
  });
  // ice cream cups visible through the glass
  const cupColors = ['#f6c5ce', '#ffe3a1', '#a6dfd1', '#f4b27c', '#b7c9f2', '#f7f2e8', '#c39a75', '#f08e8a', '#ffe7bf'];
  let ci = 0;
  for (let row = 0; row < 3; row++) {
    const zz = cz - 0.137 + row * 0.137;
    for (let i = 0; i < 9; i++) {
      const px = cx - 0.48 + i * 0.12;
      const cc = cupColors[(ci * 2 + row) % cupColors.length];
      const lc = row === 1 ? '#173e56' : '#fff4dc';
      const ac = ['#2c9d9d', '#ee6d5f', '#f1b54d', '#7b63c2', '#e4819c'][ci % 5];
      const h = 0.062 + (ci % 3) * 0.004;
      pack(batch, 'cup', cc, ac, lc, px + (row % 2) * 0.02, topY + 0.032, zz, row % 2 ? -0.12 : 0.1, 0.105, h, 0.105);
      ci++;
    }
  }
  // sliding glass lid
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xb6e7ff,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  for (const sx of [-0.29, 0.29]) {
    const gp = addPlane(root, 0.565, bodyD - 0.12, glassMat, cx + sx, topY + 0.126, cz, {
      rx: -Math.PI / 2,
      receive: false,
      name: 'ice_chest_lid',
    });
    gp.renderOrder = 6;
    // glint on sliding lid
    const gl = addPlane(root, 0.1, bodyD - 0.2, new THREE.MeshBasicMaterial({
      color: 0xe4f5ff,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), cx + sx, topY + 0.13, cz, { rx: -Math.PI / 2, rz: -0.45, receive: false });
    gl.renderOrder = 7;
  }
  // centre sliding rail + silver handles
  addBoxB(root, 0.035, 0.03, bodyD - 0.1, toon('#b7c7d7', { emissiveMix: 0.25 }), cx, topY + 0.115, cz, {});
  for (const sz of [-1, 1]) {
    addBoxB(root, 0.22, 0.035, 0.055, toon('#c7d5e3', { emissiveMix: 0.25 }), cx + 0.26, topY + 0.135, cz + sz * (bodyD / 2 - 0.075), {
      hull: true,
      hullT: 0.016,
    });
  }
  // little promo flag
  const flagTex = makeCanvasTexture(256, 152, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fillStyle = '#ee6b5b';
    ctx.fill();
    ctx.strokeStyle = '#fff1d6';
    ctx.lineWidth = 6;
    roundRect(ctx, 14, 14, w - 28, h - 28, 18);
    ctx.stroke();
    fittedText(ctx, 'NEW', 128, 56, 170, 54, FONT_DISPLAY, '900', { fill: '#fff2d8' });
    fittedText(ctx, '抹茶モナカ', 128, 108, 196, 34, FONT_JP, '900', { fill: '#ffe39a' });
  });
  addRod(root, [cx + 0.52, FL + 0.76, cz + 0.26], [cx + 0.52, FL + 0.98, cz + 0.26], 0.012, toon('#6b8099'), {});
  addPlane(root, 0.3, 0.178, glowTex(flagTex, 0.86), cx + 0.52, FL + 1.03, cz + 0.265, { name: 'ice_flag' });
  addPlane(root, 0.3, 0.178, glowTex(flagTex, 0.82), cx + 0.52, FL + 1.03, cz + 0.255, { ry: Math.PI });
  // cold glow halo
  addHalo(root, 0xa8e5ff, 1.15, cx, topY + 0.17, cz, { intensity: 0.5, opacity: 0.26 });
  handles.iceChestPos = new THREE.Vector3(cx, topY, cz);
}

/* ------------------------------------------------------------------ */
/*  Public helper for a few extra batched items                        */
/* ------------------------------------------------------------------ */

export function addExtraBatchItem(batch, type, color, pos, rotY, scale, offset) {
  batch.add(type, color, pos, rotY, scale, offset);
}
