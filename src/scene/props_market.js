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
  addTube,
  addHalo,
  addLight,
  makeCanvasTexture,
  roundRect,
  drawStar,
  fittedText,
  FONT_DISPLAY,
  FONT_JP,
  INK,
  mulberry32,
} from './core.js';
import { starBadgeTexture } from './textures.js';
import { ProductBatch } from './store_goods.js';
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

/* ------------------------------------------------------------------ */
/*  Vending machines                                                   */
/* ------------------------------------------------------------------ */

function vendingHeaderTexture(theme) {
  const coral = theme === 'coral';
  return makeCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = coral ? '#fff2d8' : '#eefaff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = coral ? '#e8584d' : '#1f77b4';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = coral ? '#168d94' : '#23a7c0';
    ctx.fillRect(0, h - 16, w, 16);
    ctx.fillStyle = coral ? '#e8584d' : '#1b6fa7';
    ctx.font = `900 63px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI DRINK', 86, 75);
    ctx.fillStyle = coral ? '#168d94' : '#e85b50';
    ctx.beginPath();
    ctx.arc(46, 73, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd36a';
    drawStar(ctx, 46, 73, 21, 9);
    ctx.fill();
    ctx.fillStyle = coral ? '#15344e' : '#0e4a74';
    ctx.font = `900 29px ${FONT_JP}`;
    ctx.textAlign = 'right';
    ctx.fillText(coral ? 'つめた〜い' : 'あったか〜い', 484, 126);
    ctx.fillStyle = coral ? '#1b6fa7' : '#e8584d';
    ctx.font = `900 27px ${FONT_DISPLAY}`;
    ctx.fillText(coral ? 'COLD' : 'HOT', 356, 126);
  });
}

function vendingBackdropTexture(theme) {
  const coral = theme === 'coral';
  return makeCanvasTexture(384, 832, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (coral) {
      g.addColorStop(0, '#fff7ec');
      g.addColorStop(0.5, '#ffe2cf');
      g.addColorStop(1, '#d6f1f8');
    } else {
      g.addColorStop(0, '#f7fdff');
      g.addColorStop(0.5, '#d5f0ff');
      g.addColorStop(1, '#c5e9fa');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = coral ? 'rgba(255,152,120,0.18)' : 'rgba(86,178,226,0.2)';
    ctx.beginPath();
    ctx.moveTo(0, 190);
    ctx.bezierCurveTo(110, 130, 240, 250, 384, 160);
    ctx.lineTo(384, 270);
    ctx.bezierCurveTo(250, 340, 110, 230, 0, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = coral ? 'rgba(30,156,164,0.12)' : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(0, 660);
    ctx.bezierCurveTo(130, 590, 260, 730, 384, 630);
    ctx.lineTo(384, 832);
    ctx.lineTo(0, 832);
    ctx.closePath();
    ctx.fill();
    const rnd = mulberry32(coral ? 41 : 73);
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + rnd() * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 8 + rnd() * 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = coral ? 'rgba(232,88,77,0.15)' : 'rgba(31,117,180,0.14)';
    ctx.font = `900 86px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('COLD', w / 2, 520);
    ctx.font = `900 41px ${FONT_JP}`;
    ctx.fillText('おいしい一本を。', w / 2, 578);
  });
}

function vendingLcdTexture(price) {
  return makeCanvasTexture(160, 104, (ctx, w, h) => {
    ctx.fillStyle = '#0a1820';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7ef2c8';
    ctx.font = `900 58px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`¥${price}`, w / 2, 50);
    ctx.fillStyle = 'rgba(126,242,200,0.45)';
    ctx.font = `700 17px ${FONT_JP}`;
    ctx.fillText('つり銭あります', w / 2, 88);
  });
}

function vendingBrandTexture(theme) {
  const coral = theme === 'coral';
  return makeCanvasTexture(512, 112, (ctx, w, h) => {
    ctx.fillStyle = coral ? '#f5ead4' : '#e9f7fd';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = coral ? '#e8584d' : '#2078b3';
    ctx.fillRect(0, 0, 92, h);
    ctx.fillStyle = '#ffd36a';
    drawStar(ctx, 46, 56, 32, 14);
    ctx.fill();
    ctx.fillStyle = coral ? '#173651' : '#0f436a';
    ctx.font = `900 46px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI DRINK', 116, 44);
    ctx.fillStyle = coral ? '#e8584d' : '#1b86a6';
    ctx.font = `700 22px ${FONT_JP}`;
    ctx.fillText('いつでも、ひと休み。', 118, 84);
    ctx.fillStyle = coral ? '#168d94' : '#e8584d';
    ctx.beginPath();
    ctx.arc(462, 56, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3dd';
    ctx.font = `900 22px ${FONT_DISPLAY}`;
    ctx.fillText('24H', 438, 57);
  });
}

export function addVendingMachine(parent, { x, z, ry = 0, theme = 'coral', groundY = GROUND_Y, price = 130 }) {
  const coral = theme === 'coral';
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = coral ? 'vending_machine_coral' : 'vending_machine_blue';
  parent.add(g);
  const main = coral ? '#e66055' : '#2d83b8';
  const trim = coral ? '#f5ead5' : '#e9f6fc';
  const W = 0.66;
  const H = 1.86;
  const D = 0.6;
  addBoxB(g, W - 0.04, 0.085, D - 0.03, toon('#10283d', { emissiveMix: 0.14 }), 0, 0, 0, {
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: true,
  });
  addRoundedB(g, W, H, D, 0.07, toon(main, { emissiveMix: 0.13 }), 0, 0.04, 0, {
    hull: true,
    hullT: 0.032,
    cast: true,
    name: 'vending_body',
  });
  addRoundedB(g, W + 0.025, 0.075, D + 0.025, 0.045, toon(trim, { emissiveMix: 0.2 }), 0, H + 0.005, 0, {
    hull: true,
    hullT: 0.022,
  });
  for (const sx of [-1, 1]) {
    addBoxB(g, 0.035, H - 0.12, 0.07, toon(trim, { emissiveMix: 0.24 }), sx * (W / 2 - 0.005), 0.09, D / 2 - 0.015, { hull: true, hullT: 0.014 });
  }
  addRoundedB(g, W - 0.06, 0.205, 0.07, 0.035, toon('#10263c', { emissiveMix: 0.1 }), 0, 1.605, D / 2 + 0.012, {
    hull: true,
    hullT: 0.02,
  });
  const headerMat = glowTex(vendingHeaderTexture(theme), 0.86);
  addPlane(g, W - 0.09, 0.176, headerMat, 0, 1.7075, D / 2 + 0.05, { name: 'vending_header' });

  const dispX = -0.045;
  const dispW = 0.49;
  const dispY0 = 0.64;
  const dispH = 0.94;
  const dispCy = dispY0 + dispH / 2;
  const zFace = D / 2;
  addBoxB(g, dispW + 0.045, dispH + 0.045, 0.035, toon('#132a40', { emissiveMix: 0.08 }), dispX, dispY0 - 0.022, zFace + 0.008, {
    hull: true,
    hullT: 0.018,
  });
  addPlane(g, dispW, dispH, glowTex(vendingBackdropTexture(theme), 0.7), dispX, dispCy, zFace + 0.031, {
    name: 'vending_backdrop',
  });
  const batch = new ProductBatch();
  const cold = ['#e65a50', '#2f9fc0', '#6abf5c', '#ffba45', '#f18b9e', '#3e74ce', '#f5e8d0', '#ff8d40', '#58b8ad', '#c5a0e5', '#bd6550'];
  const labels = ['#fff2d8', '#1a3e5a', '#ffd15c', '#f0655b', '#fef8eb', '#7fc9c3'];
  const bandsCol = coral ? ['#e66055', '#2b87ad'] : ['#2b87ad', '#e66055'];
  const slotX = [-0.255, -0.182, -0.109, -0.036, 0.037];
  const rows = [
    { y: 0.705, type: 'can', h: 0.108, d: 0.068 },
    { y: 0.935, type: 'bottle', h: 0.184, d: 0.074 },
    { y: 1.16, type: 'can', h: 0.108, d: 0.066 },
    { y: 1.375, type: 'bottle', h: 0.17, d: 0.07 },
  ];
  rows.forEach((row, r) => {
    batch.add('box', '#c8d5e1', [dispX, row.y - 0.028, zFace + 0.055], 0, [dispW - 0.01, 0.026, 0.07]);
    batch.add('box', '#182b40', [dispX, row.y - 0.045, zFace + 0.075], 0, [dispW - 0.01, 0.016, 0.035]);
    slotX.forEach((sx, i) => {
      const c = cold[(r * 3 + i * 2 + (coral ? 0 : 4)) % cold.length];
      const lc = labels[(i + r + (coral ? 1 : 3)) % labels.length];
      if (row.type === 'can') {
        batch.add('can', c, [sx, row.y + row.h / 2, zFace + 0.07], 0, [row.d, row.h, row.d]);
        batch.add('bottleLabel', lc, [sx, row.y + row.h / 2, zFace + 0.07], 0, [row.d * 1.02, row.h * 0.44, row.d * 1.02], [0, -row.h * 0.04, 0]);
        batch.add('can', '#d6dee7', [sx, row.y + row.h + 0.004, zFace + 0.07], 0, [row.d * 0.88, 0.012, row.d * 0.88]);
      } else {
        batch.add('bottle', c, [sx, row.y + row.h / 2, zFace + 0.07], 0, [row.d, row.h, row.d]);
        batch.add('bottleLabel', lc, [sx, row.y + row.h / 2, zFace + 0.07], 0, [row.d * 1.02, row.h * 0.33, row.d * 1.02], [0, -row.h * 0.05, 0]);
        batch.add('can', coral ? '#fff2da' : '#eaf6ff', [sx, row.y + row.h + 0.008, zFace + 0.07], 0, [row.d * 0.62, 0.028, row.d * 0.62]);
      }
      batch.add('box', bandsCol[(i + r) % 2], [sx, row.y - 0.036, zFace + 0.094], 0, [0.068, 0.026, 0.012]);
      batch.add('box', '#fff3da', [sx, row.y - 0.036, zFace + 0.101], 0, [0.04, 0.014, 0.006]);
    });
  });
  batch.finalize(g);
  addBoxB(g, 0.03, dispH + 0.02, 0.07, toon('#152d43', { emissiveMix: 0.12 }), dispX - dispW / 2 - 0.015, dispY0 - 0.005, zFace + 0.05, { hull: true, hullT: 0.014 });
  addBoxB(g, 0.03, dispH + 0.02, 0.07, toon('#152d43', { emissiveMix: 0.12 }), dispX + dispW / 2 + 0.015, dispY0 - 0.005, zFace + 0.05, { hull: true, hullT: 0.014 });
  addBoxB(g, dispW + 0.06, 0.03, 0.07, toon('#152d43', { emissiveMix: 0.12 }), dispX, dispY0 + dispH, zFace + 0.05, { hull: true, hullT: 0.014 });
  addBoxB(g, dispW + 0.06, 0.03, 0.07, toon('#152d43', { emissiveMix: 0.12 }), dispX, dispY0 - 0.035, zFace + 0.05, { hull: true, hullT: 0.014 });
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xc4ebff,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glintMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#e3f6ff').multiplyScalar(0.95),
    transparent: true,
    opacity: 0.052,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const gl = addPlane(g, dispW, dispH, glassMat, dispX, dispCy, zFace + 0.123, { name: 'vending_display_glass', receive: false });
  gl.renderOrder = 8;
  const glint = addPlane(g, 0.075, dispH * 1.2, glintMat, dispX - 0.09, dispCy, zFace + 0.126, { rz: -0.27, receive: false });
  glint.renderOrder = 9;
  const glint2 = addPlane(g, 0.022, dispH * 1.15, glintMat, dispX - 0.012, dispCy, zFace + 0.127, { rz: -0.27, receive: false });
  glint2.renderOrder = 9;

  const ctrlX = 0.255;
  addRoundedB(g, 0.145, 1.03, 0.04, 0.03, toon('#162d43', { emissiveMix: 0.12 }), ctrlX, 0.555, zFace + 0.03, {
    hull: true,
    hullT: 0.016,
  });
  addBoxB(g, 0.118, 0.018, 0.016, '#f2b64e', ctrlX, 1.548, zFace + 0.057, { emissiveMix: 0.26 });
  addPlane(g, 0.112, 0.073, glowTex(vendingLcdTexture(price), 1.0), ctrlX, 1.44, zFace + 0.056, { name: 'vending_lcd' });
  addBoxB(g, 0.075, 0.025, 0.022, toon('#c9d6e4', { emissiveMix: 0.22 }), ctrlX, 1.335, zFace + 0.058, {});
  addBoxB(g, 0.036, 0.01, 0.024, toon('#060c16'), ctrlX, 1.341, zFace + 0.068, {});
  addBoxB(g, 0.09, 0.065, 0.022, toon('#d6e0eb', { emissiveMix: 0.22 }), ctrlX, 1.24, zFace + 0.058, {});
  addBoxB(g, 0.066, 0.018, 0.022, toon('#121d2e'), ctrlX, 1.262, zFace + 0.07, {});
  addBoxB(g, 0.064, 0.05, 0.02, toon('#e96458', { emissiveMix: 0.3 }), ctrlX, 1.15, zFace + 0.06, {});
  addBoxB(g, 0.064, 0.05, 0.02, toon('#eeb84a', { emissiveMix: 0.3 }), ctrlX, 1.085, zFace + 0.06, {});
  addBoxB(g, 0.064, 0.05, 0.02, toon('#44b8ba', { emissiveMix: 0.3 }), ctrlX, 1.02, zFace + 0.06, {});
  for (let i = 0; i < 5; i++) {
    addBoxB(g, 0.048, 0.035, 0.028, toon(i % 2 ? '#ffd367' : '#4fc5c2', { emissiveMix: 0.34 }), -0.255 + i * 0.072, 0.575, zFace + 0.062, {});
  }
  addRoundedB(g, 0.09, 0.085, 0.028, 0.02, toon('#0c1724'), ctrlX, 0.67, zFace + 0.056, { hull: true, hullT: 0.012 });
  addRoundedB(g, 0.5, 0.22, 0.055, 0.045, toon('#0e1826', { emissiveMix: 0.08 }), -0.045, 0.225, zFace + 0.02, {
    hull: true,
    hullT: 0.022,
    name: 'vending_pickup_port',
  });
  addRoundedB(g, 0.42, 0.035, 0.035, 0.015, toon('#b6c5d5', { emissiveMix: 0.22 }), -0.045, 0.295, zFace + 0.05, { hull: true, hullT: 0.012 });
  addBoxB(g, 0.49, 0.025, 0.06, toon(trim, { emissiveMix: 0.2 }), -0.045, 0.456, zFace + 0.026, { hull: true, hullT: 0.016 });
  addPlane(g, W - 0.1, 0.135, glowTex(vendingBrandTexture(theme), 0.86), 0, 0.515, zFace + 0.064, { name: 'vending_brand_strip' });
  const sideMat = glowTex(vendingBrandTexture(theme), 0.8);
  addPlane(g, W - 0.09, 0.14, sideMat, W / 2 + 0.021, 1.38, 0, { ry: Math.PI / 2, name: 'vending_side_ad' });
  addBoxB(g, 0.016, 0.37, 0.015, toon('#fff1d4', { emissiveMix: 0.26 }), W / 2 + 0.02, 0.78, -0.14, {});
  addBoxB(g, 0.016, 0.28, 0.015, toon('#fff1d4', { emissiveMix: 0.26 }), W / 2 + 0.02, 0.78, 0.1, {});
  addPlane(g, 0.25, 0.25, glowTex(starBadgeTexture(), 0.9), W / 2 + 0.022, 1.07, 0, { ry: Math.PI / 2 });
  addPlane(g, 0.25, 0.25, glowTex(starBadgeTexture(), 0.9), -W / 2 - 0.022, 1.07, 0, { ry: -Math.PI / 2 });
  for (let i = 0; i < 5; i++) {
    addBoxB(g, 0.34, 0.012, 0.02, toon('#132b42', { emissiveMix: 0.08 }), 0, H + 0.005, -0.16 + i * 0.06, {});
  }
  const halo = addHalo(g, coral ? 0xffd6c2 : 0xc7ebff, 2.2, 0, 1.1, 0.74, { intensity: 0.18, opacity: 0.08 });
  const light = addLight(g, coral ? 0xff9d82 : 0x8dcfff, 3.4, 5.0, 0, 1.2, 0.95, 2);
  return { group: g, headerMat, halo, light };
}

/* ------------------------------------------------------------------ */
/*  AC outdoor units                                                   */
/* ------------------------------------------------------------------ */

export function addACUnit(parent, { x, y, z, ry = 0, groundY = GROUND_Y, scale = 1, label = true, pipe = true }) {
  const g = new THREE.Group();
  const onGround = y === undefined;
  g.position.set(x, onGround ? groundY : y, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  g.name = 'ac_outdoor_unit';
  parent.add(g);
  const w = 0.82;
  const h = 0.58;
  const d = 0.3;
  if (onGround) {
    addBoxB(g, 0.09, 0.13, d * 0.9, toon('#8d9db2', { emissiveMix: 0.14 }), -w * 0.3, 0, 0, { hull: true, hullT: 0.02, edges: true, cast: true });
    addBoxB(g, 0.09, 0.13, d * 0.9, toon('#8d9db2', { emissiveMix: 0.14 }), w * 0.3, 0, 0, { hull: true, hullT: 0.02, edges: true, cast: true });
  } else {
    // wall bracket arms and diagonal support
    for (const sx of [-0.3, 0.3]) {
      addBoxB(g, 0.065, 0.055, d + 0.2, toon('#63788f', { emissiveMix: 0.14 }), sx, -0.055, -0.04, { hull: true, hullT: 0.016, edges: true });
      addRod(g, [sx, -0.55, -d / 2 - 0.03], [sx, -0.07, d / 2 - 0.02], 0.025, toon('#63788f', { emissiveMix: 0.14 }), { radial: 8, hull: true, hullT: 0.016 });
    }
  }
  const yb = onGround ? 0.1 : 0.0;
  addRoundedB(g, w, h, d, 0.065, toon('#d8d5c8', { emissiveMix: 0.2 }), 0, yb, 0, {
    hull: true,
    hullT: 0.025,
    edges: true,
    cast: true,
    name: 'ac_body',
  });
  // fan well
  addCylB(g, 0.215, 0.215, 0.022, toon('#1a2a3d', { emissiveMix: 0.05 }), -0.14, yb + 0.29 - 0.011, d / 2 + 0.014, { rx: Math.PI / 2, radial: 28 });
  addTorus(g, 0.21, 0.023, 8, 28, toon('#eef1e9', { emissiveMix: 0.24 }), -0.14, yb + 0.29, d / 2 + 0.026, {});
  for (let i = 0; i < 5; i++) {
    const holder = new THREE.Group();
    holder.position.set(-0.14, yb + 0.29, d / 2 + 0.03);
    holder.rotation.z = (i / 5) * Math.PI * 2;
    addBoxB(holder, 0.15, 0.055, 0.012, toon('#7e93a9', { emissiveMix: 0.16 }), 0.08, -0.0275, 0, { rz: 0.35 });
    g.add(holder);
  }
  addCylB(g, 0.045, 0.045, 0.03, toon('#c5d2df', { emissiveMix: 0.2 }), -0.14, yb + 0.29 - 0.015, d / 2 + 0.035, { rx: Math.PI / 2, radial: 12 });
  for (const rr of [0.085, 0.15, 0.205]) {
    addTorus(g, rr, 0.009, 5, 26, toon('#c5d0dc', { emissiveMix: 0.24 }), -0.14, yb + 0.29, d / 2 + 0.058, {});
  }
  for (let i = 0; i < 6; i++) {
    addBoxB(g, 0.41, 0.011, 0.012, toon('#c5d0dc', { emissiveMix: 0.24 }), -0.14, yb + 0.29 - 0.0055, d / 2 + 0.066, {
      rz: (i / 6) * Math.PI,
    });
  }
  for (let i = 0; i < 7; i++) {
    addBoxB(g, 0.02, 0.022, 0.2, toon('#6e829a', { emissiveMix: 0.16 }), w / 2 - 0.048, yb + 0.1 + i * 0.054, d / 2 - 0.05, {});
  }
  if (label) {
    const tagTex = makeCanvasTexture(256, 128, (ctx, cw, ch) => {
      roundRect(ctx, 4, 4, cw - 8, ch - 8, 14);
      ctx.fillStyle = '#f4f1e6';
      ctx.fill();
      ctx.fillStyle = '#178f98';
      ctx.fillRect(0, 0, cw, 22);
      ctx.fillStyle = '#17344e';
      ctx.font = `900 31px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOSHI AIR', cw / 2, 51);
      ctx.font = `700 20px ${FONT_JP}`;
      ctx.fillStyle = '#4b6178';
      ctx.fillText('省エネ運転中', cw / 2, 91);
    });
    addPlane(g, 0.23, 0.115, glowTex(tagTex, 0.9), w / 2 - 0.075, yb + 0.4, d / 2 + 0.008, {});
  }
  if (pipe) {
    tubeWithInk(
      g,
      [
        [w / 2 - 0.05, yb + 0.34, -0.03],
        [w / 2 + 0.12, yb + 0.42, -0.02],
        [w / 2 + 0.17, yb + 0.62, -0.06],
        [w / 2 + 0.17, yb + 1.22, -0.06],
      ],
      0.036,
      toon('#e3dac4', { emissiveMix: 0.16 }),
      { segments: 18, ink: 0.02 },
    );
    addTube(
      g,
      [
        [-w / 2 + 0.08, yb + 0.04, 0.04],
        [-w / 2 - 0.06, yb - 0.02, 0.08],
        [-w / 2 - 0.12, -0.01, 0.14],
      ],
      0.022,
      toon('#7f95a9', { emissiveMix: 0.14 }),
      { segments: 10, radial: 6 },
    );
  }
  return { group: g };
}

/* ------------------------------------------------------------------ */
/*  A-frame board & umbrella stand                                     */
/* ------------------------------------------------------------------ */

function boardPosterTexture() {
  return makeCanvasTexture(384, 512, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 24);
    ctx.fillStyle = '#13374b';
    ctx.fill();
    ctx.strokeStyle = '#e7bf77';
    ctx.lineWidth = 12;
    roundRect(ctx, 18, 18, w - 36, h - 36, 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(231,191,119,0.45)';
    ctx.lineWidth = 4;
    roundRect(ctx, 32, 32, w - 64, h - 64, 12);
    ctx.stroke();
    ctx.fillStyle = '#f6cb6e';
    drawStar(ctx, 192, 86, 28, 12.5);
    ctx.fill();
    ctx.fillStyle = '#fff3da';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 80px ${FONT_JP}`;
    ctx.fillText('おでん', 192, 168);
    ctx.fillStyle = '#f3b94e';
    ctx.font = `900 46px ${FONT_JP}`;
    ctx.fillText('はじめました', 192, 236);
    ctx.fillStyle = 'rgba(255,243,218,0.3)';
    ctx.fillRect(72, 278, 240, 4);
    roundRect(ctx, 122, 360, 140, 54, 14);
    ctx.fillStyle = '#f2e6ce';
    ctx.fill();
    ctx.fillStyle = '#d59239';
    ctx.beginPath();
    ctx.ellipse(192, 360, 70, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f9db9f';
    ctx.beginPath();
    ctx.ellipse(168, 358, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2d8';
    ctx.beginPath();
    ctx.ellipse(212, 360, 17, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f9e6c5';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.moveTo(192 + dx, 334);
      ctx.bezierCurveTo(184 + dx, 314, 204 + dx, 302, 192 + dx, 286);
      ctx.stroke();
    }
    ctx.fillStyle = '#f26b58';
    ctx.beginPath();
    ctx.arc(310, 106, 43, 0, Math.PI * 2);
    ctx.fill();
    fittedText(ctx, '70', 310, 98, 66, 43, FONT_DISPLAY, '900', { fill: '#fff2d8' });
    fittedText(ctx, '円〜', 310, 131, 62, 22, FONT_JP, '900', { fill: '#fff2d8' });
    fittedText(ctx, 'HOSHI DELI', 192, 462, 226, 27, FONT_DISPLAY, '900', { fill: '#f3bc55' });
  });
}

export function addAFrameBoard(parent, { x, z, ry = 0.14, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY + 0.012, z);
  g.rotation.y = ry;
  g.name = 'oden_a_frame_board';
  parent.add(g);
  const tex = glowTex(boardPosterTexture(), 0.93);
  const wood = toon('#6b4936', { emissiveMix: 0.14 });
  const front = new THREE.Group();
  front.position.set(0, 0, 0.105);
  front.rotation.x = -0.21;
  g.add(front);
  addBoxB(front, 0.56, 0.78, 0.045, wood, 0, 0.015, 0, { hull: true, hullT: 0.022, edges: true, cast: true });
  addPlane(front, 0.5, 0.71, tex, 0, 0.4, 0.025, { name: 'a_frame_front_poster' });
  const back = new THREE.Group();
  back.position.set(0, 0, -0.085);
  back.rotation.x = 0.23;
  g.add(back);
  addBoxB(back, 0.56, 0.78, 0.045, wood, 0, 0.015, 0, { hull: true, hullT: 0.022, edges: true, cast: true });
  addPlane(back, 0.42, 0.42, glowTex(starBadgeTexture(), 0.86), 0, 0.4, -0.026, { ry: Math.PI });
  addRod(g, [-0.24, 0.55, 0.14], [-0.24, 0.55, -0.12], 0.012, toon('#b9c6d3'), { radial: 6 });
  addRod(g, [0.24, 0.55, 0.14], [0.24, 0.55, -0.12], 0.012, toon('#b9c6d3'), { radial: 6 });
  return g;
}

export function addUmbrellaStand(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'umbrella_stand';
  parent.add(g);
  const frame = toon('#263c53', { emissiveMix: 0.16 });
  const silver = toon('#c4d1dd', { emissiveMix: 0.24 });
  addRoundedB(g, 0.76, 0.075, 0.38, 0.045, toon('#163249', { emissiveMix: 0.14 }), 0, 0, 0, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: true,
  });
  addBoxB(g, 0.68, 0.022, 0.31, toon('#c8a263', { emissiveMix: 0.2 }), 0, 0.074, 0, {});
  for (const sz of [-0.15, 0.15]) {
    addRod(g, [-0.34, 0.63, sz], [0.34, 0.63, sz], 0.023, silver, { radial: 8, hull: true, hullT: 0.014 });
    for (const sx of [-0.33, 0.33]) {
      addRod(g, [sx, 0.07, sz], [sx, 0.65, sz], 0.021, frame, { radial: 8, hull: true, hullT: 0.014 });
    }
  }
  for (const sx of [-0.33, -0.17, 0, 0.17, 0.33]) {
    addRod(g, [sx, 0.62, -0.17], [sx, 0.62, 0.17], 0.016, silver, { radial: 6 });
  }
  const plateTex = makeCanvasTexture(256, 96, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 16);
    ctx.fillStyle = '#e9c37d';
    ctx.fill();
    fittedText(ctx, 'UMBRELLA', 128, 48, 208, 30, FONT_DISPLAY, '900', { fill: '#1b334a' });
  });
  addPlane(g, 0.26, 0.095, glowTex(plateTex, 0.9), 0, 0.55, 0.18, {});
  const specs = [
    { x: -0.25, z: 0.055, color: 0xd5ecff, clear: true, handle: '#2a4057', tiltZ: 0.08, tiltX: -0.06, h: 0.92 },
    { x: -0.1, z: -0.055, color: '#eab546', handle: '#513d35', tiltZ: -0.04, tiltX: 0.08, h: 0.87 },
    { x: 0.05, z: 0.05, color: '#233f64', handle: '#d6b07a', tiltZ: 0.11, tiltX: 0.02, h: 0.9 },
    { x: 0.2, z: -0.045, color: 0xd8efff, clear: true, handle: '#e8e4d9', tiltZ: -0.09, tiltX: 0.07, h: 0.94 },
    { x: 0.28, z: 0.075, color: '#e96c60', handle: '#213851', tiltZ: 0.05, tiltX: -0.04, h: 0.85 },
    { x: -0.01, z: -0.085, color: '#4ca99e', handle: '#e8e0cf', tiltZ: -0.06, tiltX: -0.1, h: 0.82 },
  ];
  const profile = [
    [0.0, 0.0],
    [0.012, 0.08],
    [0.03, 0.2],
    [0.057, 0.46],
    [0.064, 0.64],
    [0.036, 0.76],
    [0.016, 0.8],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const uGeo = new THREE.LatheGeometry(profile, 10);
  const clearInkMat = new THREE.MeshBasicMaterial({ color: 0x9bb5c8, side: THREE.BackSide, transparent: true, opacity: 0.6 });
  specs.forEach((sp, idx) => {
    const ug = new THREE.Group();
    ug.position.set(sp.x, 0.08, sp.z);
    ug.rotation.set(sp.tiltX, idx * 0.8, sp.tiltZ);
    g.add(ug);
    const clothMat = sp.clear
      ? new THREE.MeshBasicMaterial({ color: 0xc5e2fa, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })
      : toon(sp.color, { emissiveMix: 0.23 });
    if (sp.clear) {
      const hull = new THREE.Mesh(uGeo, clearInkMat);
      hull.scale.set(1.1, 1.01, 1.1);
      ug.add(hull);
    } else {
      const hull = new THREE.Mesh(uGeo, new THREE.MeshBasicMaterial({ color: '#29364d', side: THREE.BackSide, transparent: true, opacity: 0.82 }));
      hull.scale.set(1.12, (sp.h / 0.8) * 1.02, 1.12);
      ug.add(hull);
    }
    const cloth = new THREE.Mesh(uGeo, clothMat);
    cloth.scale.set(1, sp.h / 0.8, 1);
    ug.add(cloth);
    const ribMat = sp.clear ? toon('#e6f4ff', { emissiveMix: 0.26 }) : toon(sp.color, { emissiveMix: 0.3 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.2;
      addRod(ug, [Math.sin(a) * 0.012, 0.11, Math.cos(a) * 0.012], [Math.sin(a) * 0.05, sp.h * 0.69, Math.cos(a) * 0.05], 0.006, ribMat, { radial: 5 });
    }
    addRod(ug, [0, 0.02, 0], [0, sp.h + 0.16, 0], 0.012, toon('#d3dde7', { emissiveMix: 0.22 }), { radial: 6 });
    addRod(ug, [0, sp.h + 0.12, 0], [0, sp.h + 0.24, 0], 0.022, toon(sp.handle, { emissiveMix: 0.18 }), { radial: 8 });
    addTorus(ug, 0.06, 0.021, 8, 14, toon(sp.handle, { emissiveMix: 0.18 }), 0.06, sp.h + 0.24, 0, { arc: Math.PI, rz: Math.PI });
  });
  return g;
}

/* ------------------------------------------------------------------ */
/*  Bicycles                                                           */
/* ------------------------------------------------------------------ */

export function addBicycle(parent, { x, z, ry = 0, lean = 0.07, frameColor = '#7fc5b2', accent = '#f0e5ce', groundY = GROUND_Y }) {
  const outer = new THREE.Group();
  outer.position.set(x, groundY + 0.025, z);
  outer.rotation.y = ry;
  outer.name = 'mamachari_bicycle';
  parent.add(outer);
  const b = new THREE.Group();
  b.rotation.x = lean;
  outer.add(b);
  const frame = toon(frameColor, { emissiveMix: 0.22 });
  const accentMat = toon(accent, { emissiveMix: 0.2 });
  const tire = toon('#1b2638', { emissiveMix: 0.12 });
  const steel = toon('#bdcbd9', { emissiveMix: 0.24 });
  const darkSteel = toon('#4d6078', { emissiveMix: 0.16 });
  const saddle = toon('#2d2c36', { emissiveMix: 0.18 });
  const ink = { hull: true, hullT: 0.014, cast: true };
  const yAxle = 0.34;
  const wheel = (cx) => {
    addTorus(b, 0.31, 0.041, 8, 28, tire, cx, yAxle, 0, { ...ink });
    addTorus(b, 0.272, 0.014, 6, 26, steel, cx, yAxle, 0, {});
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      const dx = Math.cos(a) * 0.263;
      const dy = Math.sin(a) * 0.263;
      addRod(b, [cx - dx, yAxle - dy, 0], [cx + dx, yAxle + dy, 0], 0.006, steel, { radial: 5 });
    }
    addCylB(b, 0.037, 0.037, 0.09, steel, cx, yAxle - 0.045, 0, { rx: Math.PI / 2, radial: 10 });
    addTorus(b, 0.352, 0.021, 6, 24, accentMat, cx, yAxle + 0.006, 0, {
      arc: Math.PI * 0.96,
      rz: cx > 0 ? 0.04 : 0.09,
      hull: true,
      hullT: 0.012,
    });
    addRod(b, [cx > 0 ? 0.53 : -0.82, yAxle + 0.02, 0.03], [cx > 0 ? 0.46 : -0.62, yAxle + 0.36, 0], 0.009, steel, { radial: 5 });
  };
  wheel(-0.62);
  wheel(0.62);
  const rearAxle = [-0.62, yAxle, 0];
  const bb = [-0.08, 0.36, 0];
  const seatCluster = [-0.235, 0.83, 0];
  const headLow = [0.47, 0.655, 0];
  const headHigh = [0.415, 0.805, 0];
  addRod(b, rearAxle, bb, 0.024, frame, { ...ink, radial: 8 });
  addRod(b, rearAxle, seatCluster, 0.021, frame, { ...ink, radial: 8 });
  addRod(b, bb, seatCluster, 0.03, frame, ink);
  addRod(b, headHigh, headLow, 0.035, frame, ink);
  tubeWithInk(b, [bb, [-0.055, 0.43, 0], [0.1, 0.51, 0], [0.28, 0.575, 0], [0.44, 0.66, 0], headLow], 0.029, frame, {
    segments: 26,
    ink: 0.016,
    cast: true,
  });
  tubeWithInk(b, [[-0.235, 0.72, 0], [-0.12, 0.64, 0], [0.08, 0.62, 0], [0.28, 0.68, 0], [0.43, 0.77, 0]], 0.025, frame, {
    segments: 24,
    ink: 0.015,
    cast: true,
  });
  addRod(b, seatCluster, [-0.262, 0.995, 0], 0.019, steel, { hull: true, hullT: 0.012, radial: 8 });
  addRoundedB(b, 0.27, 0.075, 0.175, 0.06, saddle, -0.268, 0.99, 0, { hull: true, hullT: 0.02, cast: true });
  addRod(b, [-0.18, 0.975, 0.07], [-0.18, 0.975, -0.07], 0.012, steel, { radial: 6 });
  for (const sz of [-0.047, 0.047]) {
    addRod(b, [0.48, 0.66, sz * 0.65], [0.62, yAxle, sz], 0.019, frame, { hull: true, hullT: 0.012, cast: true, radial: 8 });
  }
  addCylB(b, 0.043, 0.035, 0.075, accentMat, 0.56, 0.665, 0.042, { rx: Math.PI / 2, radial: 12, hull: true, hullT: 0.012 });
  addCylB(b, 0.032, 0.032, 0.012, glowMat('#ffe4a3', 1.1), 0.56, 0.697, 0.042, { rx: Math.PI / 2, radial: 12 });
  addRod(b, headHigh, [0.415, 1.015, 0], 0.022, steel, { hull: true, hullT: 0.012, radial: 8 });
  tubeWithInk(b, [[0.53, 0.995, -0.275], [0.495, 1.02, -0.18], [0.42, 1.03, 0], [0.495, 1.02, 0.18], [0.53, 0.995, 0.275]], 0.02, steel, {
    segments: 20,
    ink: 0.016,
    cast: true,
  });
  for (const sz of [-0.28, 0.28]) {
    addRod(b, [0.532, 0.996, sz - Math.sign(sz) * 0.04], [0.532, 0.996, sz + Math.sign(sz) * 0.055], 0.028, saddle, { hull: true, hullT: 0.013, radial: 8 });
  }
  addSphere(b, 0.041, steel, 0.465, 1.055, -0.115, { ws: 12, hs: 8, scale: [1, 0.6, 1], hull: true, hullT: 0.012 });
  addRoundedB(b, 0.45, 0.105, 0.042, 0.05, accentMat, -0.34, 0.3, 0.064, { hull: true, hullT: 0.016, cast: true });
  addCylB(b, 0.1, 0.1, 0.025, darkSteel, -0.08, 0.36 - 0.0125, 0.094, { rx: Math.PI / 2, radial: 20, hull: true, hullT: 0.01 });
  addRod(b, [-0.08, 0.36, 0.11], [-0.16, 0.42, 0.115], 0.017, steel, { radial: 6 });
  addBoxB(b, 0.105, 0.025, 0.085, saddle, -0.18, 0.405, 0.125, { hull: true, hullT: 0.012 });
  addRod(b, [-0.08, 0.36, -0.11], [0.015, 0.3, -0.115], 0.017, steel, { radial: 6 });
  addBoxB(b, 0.105, 0.025, 0.085, saddle, 0.035, 0.286, -0.125, { hull: true, hullT: 0.012 });
  for (const sz of [-0.125, 0.125]) {
    addRod(b, [-0.82, 0.68, sz], [-0.33, 0.68, sz], 0.014, steel, { hull: true, hullT: 0.01, radial: 6 });
    addRod(b, [-0.62, yAxle + 0.01, sz * 0.7], [-0.78, 0.68, sz], 0.011, steel, { radial: 6 });
  }
  for (let i = 0; i < 6; i++) {
    const xx = -0.8 + i * 0.083;
    addRod(b, [xx, 0.68, -0.125], [xx, 0.68, 0.125], 0.01, steel, { radial: 5 });
  }
  addBoxB(b, 0.06, 0.05, 0.14, glowMat('#ff6d5d', 1.0), -0.836, 0.6, 0, { hull: true, hullT: 0.012 });
  // basket
  const bx0 = 0.6;
  const bx1 = 0.94;
  const by0 = 0.73;
  const by1 = 0.98;
  const bz0 = -0.16;
  const bz1 = 0.16;
  for (const yy of [by0, by1]) {
    addRod(b, [bx0, yy, bz0], [bx1, yy, bz0], 0.011, steel, { radial: 6, hull: yy === by1, hullT: 0.01 });
    addRod(b, [bx0, yy, bz1], [bx1, yy, bz1], 0.011, steel, { radial: 6, hull: yy === by1, hullT: 0.01 });
    addRod(b, [bx0, yy, bz0], [bx0, yy, bz1], 0.011, steel, { radial: 6 });
    addRod(b, [bx1, yy, bz0], [bx1, yy, bz1], 0.011, steel, { radial: 6, hull: yy === by1, hullT: 0.01 });
  }
  for (const zz of [-0.11, -0.055, 0, 0.055, 0.11]) {
    addRod(b, [bx1, by0, zz], [bx1, by1, zz], 0.008, steel, { radial: 5 });
  }
  for (const xx of [0.69, 0.79, 0.89]) {
    addRod(b, [xx, by0, bz0], [xx, by1, bz0], 0.008, steel, { radial: 5 });
    addRod(b, [xx, by0, bz1], [xx, by1, bz1], 0.008, steel, { radial: 5 });
  }
  addRod(b, [(bx0 + bx1) / 2, by0, bz0], [(bx0 + bx1) / 2, by0, bz1], 0.009, steel, { radial: 5 });
  addRod(b, [bx0, by0, 0], [bx1, by0, 0], 0.009, steel, { radial: 5 });
  addRod(b, [0.47, 0.7, 0.045], [0.63, 0.74, 0.055], 0.012, steel, { radial: 6 });
  addRod(b, [0.47, 0.7, -0.045], [0.63, 0.74, -0.055], 0.012, steel, { radial: 6 });
  addRoundedB(b, 0.24, 0.085, 0.16, 0.035, toon('#f1e9d8', { emissiveMix: 0.24 }), 0.77, by0 + 0.022, 0.0, {
    ry: 0.12,
    hull: true,
    hullT: 0.014,
  });
  addBoxB(b, 0.085, 0.012, 0.12, toon('#2d70a8', { emissiveMix: 0.24 }), 0.78, by0 + 0.108, 0.0, { ry: 0.12 });
  addRod(b, [-0.11, 0.35, 0.055], [-0.28, 0.006, 0.16], 0.018, darkSteel, { radial: 8, hull: true, hullT: 0.012 });
  addRod(b, [-0.35, 0.006, 0.19], [-0.26, 0.006, 0.155], 0.02, darkSteel, { radial: 8 });
  return outer;
}

/* ------------------------------------------------------------------ */
/*  Recycling bins                                                     */
/* ------------------------------------------------------------------ */

function binLabelTexture(jp, sub, color, icon) {
  return makeCanvasTexture(384, 256, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 28);
    ctx.fillStyle = '#f5ecd9';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 16;
    roundRect(ctx, 14, 14, w - 28, h - 28, 22);
    ctx.stroke();
    ctx.fillStyle = color;
    fittedText(ctx, jp, w / 2, 94, 300, 76, FONT_JP, '900', { fill: color });
    ctx.fillStyle = '#23374e';
    ctx.font = `700 35px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sub, w / 2, 162);
    ctx.fillStyle = 'rgba(35,55,78,0.65)';
    ctx.font = `900 25px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(icon, w / 2, 208);
  });
}

export function addTrashStation(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'recycling_station';
  parent.add(g);
  const bins = [
    { jp: 'もえるゴミ', sub: '燃えるごみ', icon: 'BURNABLE', color: '#e56755', lid: '#e56755', hole: 'rect' },
    { jp: 'かん・びん', sub: '缶・びん', icon: 'CANS & BOTTLES', color: '#1f8fa1', lid: '#25819a', hole: 'circle' },
    { jp: 'ペットボトル', sub: 'ペットボトル', icon: 'PET BOTTLES', color: '#cf8a2d', lid: '#3e9f8a', hole: 'circle' },
  ];
  addRoundedB(g, 1.22, 0.07, 0.46, 0.03, toon('#1e354b', { emissiveMix: 0.14 }), 0, 0, 0, {
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: true,
  });
  bins.forEach((bin, i) => {
    const bx = -0.39 + i * 0.39;
    addRoundedB(g, 0.35, 0.7, 0.39, 0.055, toon('#e8e1d2', { emissiveMix: 0.2 }), bx, 0.065, 0, {
      hull: true,
      hullT: 0.024,
      edges: true,
      cast: true,
      name: 'recycle_bin',
    });
    addRoundedB(g, 0.365, 0.105, 0.405, 0.045, toon(bin.lid, { emissiveMix: 0.22 }), bx, 0.745, 0, {
      hull: true,
      hullT: 0.022,
      edges: true,
      cast: true,
    });
    addBoxB(g, 0.38, 0.035, 0.42, toon(bin.color, { emissiveMix: 0.26 }), bx, 0.705, 0, {});
    if (bin.hole === 'rect') {
      addRoundedB(g, 0.25, 0.035, 0.13, 0.035, toon('#0b1522'), bx, 0.842, 0, {});
      addRoundedB(g, 0.25, 0.025, 0.045, 0.022, toon('#0b1522'), bx, 0.842, 0.085, {});
    } else {
      addCylB(g, 0.092, 0.092, 0.032, toon('#0b1522'), bx, 0.835, 0.015, { radial: 18 });
      addTorus(g, 0.095, 0.019, 8, 22, toon('#d8dfe6', { emissiveMix: 0.22 }), bx, 0.872, 0.015, { rx: Math.PI / 2 });
    }
    addRoundedB(g, 0.31, 0.21, 0.02, 0.035, toon('#f3e8d2', { emissiveMix: 0.22 }), bx, 0.43, 0.201, { hull: true, hullT: 0.014 });
    addPlane(g, 0.28, 0.19, glowTex(binLabelTexture(bin.jp, bin.sub, bin.color, bin.icon), 0.93), bx, 0.535, 0.214, {});
    for (let k = 0; k < 2; k++) {
      addBoxB(g, 0.32, 0.022, 0.016, toon('#b9b1a2', { emissiveMix: 0.14 }), bx, 0.24 + k * 0.06, 0.196, {});
    }
  });
  const hdr = makeCanvasTexture(512, 92, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fillStyle = '#17354e';
    ctx.fill();
    ctx.fillStyle = '#f2bc5b';
    ctx.font = `900 44px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ごみは分別しましょう', w / 2, h / 2 + 2);
  });
  addPlane(g, 0.88, 0.158, glowTex(hdr, 0.9), 0, 0.995, 0.1, {});
  addRod(g, [0.38, 0.83, 0.16], [0.38, 0.93, 0.13], 0.012, toon('#bcc9d6'), { radial: 6 });
  addRod(g, [-0.38, 0.83, 0.16], [-0.38, 0.93, 0.13], 0.012, toon('#bcc9d6'), { radial: 6 });
  return g;
}
