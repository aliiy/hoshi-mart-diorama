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
} from './core.js';
import { starBadgeTexture, pylonTexture } from './textures.js';
import { GROUND_Y } from './ground.js';

const BACK_INK = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function spacedText(ctx, text, x, y, spacing = 0, align = 'center') {
  const chars = [...text];
  let total = 0;
  const widths = chars.map((ch) => {
    const w = ctx.measureText(ch).width;
    total += w + spacing;
    return w;
  });
  total -= spacing;
  let xx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, xx, y);
    xx += widths[i] + spacing;
  });
}

function tubeWithInk(parent, points, radius, material, opts = {}) {
  addTube(parent, points, radius + (opts.ink ?? 0.022), BACK_INK, {
    segments: opts.segments ?? 18,
    radial: 6,
  });
  const body = addTube(parent, points, radius, material, {
    segments: opts.segments ?? 18,
    radial: opts.radial ?? 7,
    cast: opts.cast ?? false,
  });
  return body;
}

function stripeTexture(colors, repeat = [2, 2], stripeW = 30, angle = -0.62) {
  const [a, b] = colors;
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = a;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = b;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle);
      for (let i = -10; i <= 10; i++) {
        ctx.fillRect(i * stripeW * 2, -300, stripeW, 600);
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 0, w, 20);
    },
    { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat },
  );
}

/* ------------------------------------------------------------------ */
/*  Roadside pylon sign                                                */
/* ------------------------------------------------------------------ */

export function addPylonSign(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'roadside_pylon_sign';
  parent.add(g);
  addRoundedB(g, 0.72, 0.2, 0.62, 0.055, toon('#8795ad', { emissiveMix: 0.14 }), 0, 0, 0, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  addRoundedB(g, 0.24, 3.52, 0.24, 0.045, toon('#1c334b', { emissiveMix: 0.14 }), 0, 0.18, 0, {
    hull: true,
    hullT: 0.026,
    cast: true,
  });
  addCylB(g, 0.17, 0.17, 0.11, toon('#168d96', { emissiveMix: 0.24 }), 0, 0.85, 0, { radial: 4, ry: Math.PI / 4 });
  addCylB(g, 0.17, 0.17, 0.06, toon('#ee6b58', { emissiveMix: 0.26 }), 0, 1.01, 0, { radial: 4, ry: Math.PI / 4 });
  addRod(g, [0, 3.2, -0.13], [0, 1.45, -0.68], 0.048, toon('#213951', { emissiveMix: 0.12 }), { radial: 8, hull: true, hullT: 0.018 });
  addRoundedB(g, 0.42, 0.09, 0.42, 0.03, toon('#2b435c', { emissiveMix: 0.12 }), 0, 1.32, -0.65, { hull: true, hullT: 0.02 });

  const ySign = 3.55;
  addRoundedB(g, 0.98, 1.88, 0.31, 0.095, toon('#14314b', { emissiveMix: 0.1 }), 0, ySign, 0, {
    hull: true,
    hullT: 0.034,
    cast: true,
    name: 'pylon_lightbox',
  });
  for (const sx of [-1, 1]) {
    addBoxB(g, 0.04, 1.8, 0.06, toon('#ee6a57', { emissiveMix: 0.24 }), sx * 0.476, ySign + 0.04, 0.145, {});
  }
  addRoundedB(g, 1.03, 0.13, 0.36, 0.05, toon('#1d4058', { emissiveMix: 0.13 }), 0, ySign + 1.88, 0, {
    hull: true,
    hullT: 0.022,
    cast: true,
  });
  addBoxB(g, 0.62, 0.055, 0.42, toon('#f4bd58', { emissiveMix: 0.3 }), 0, ySign + 1.99, 0, {
    hull: true,
    hullT: 0.018,
  });
  const faceMat = glowTex(pylonTexture(), 0.9);
  addPlane(g, 0.86, 1.72, faceMat, 0, ySign + 0.94, 0.162, { name: 'pylon_front' });
  const backMat = glowTex(pylonTexture(), 0.84);
  addPlane(g, 0.86, 1.72, backMat, 0, ySign + 0.94, -0.162, { ry: Math.PI, name: 'pylon_back' });
  for (const sx of [-0.3, 0.3]) {
    addCylB(g, 0.045, 0.045, 0.045, toon('#9cacc0', { emissiveMix: 0.2 }), sx, ySign + 1.83, 0.19, { rx: 0.65, radial: 10 });
  }
  const halo = addHalo(g, 0xffdda0, 2.6, 0, ySign + 0.96, 0.34, { intensity: 0.2, opacity: 0.09 });
  const halo2 = addHalo(g, 0x9ff3ee, 1.7, 0, ySign + 0.55, 0.31, { intensity: 0.16, opacity: 0.06 });
  return { group: g, faceMat, backMat, halo, halo2, ySign };
}

/* ------------------------------------------------------------------ */
/*  Convex traffic mirror                                              */
/* ------------------------------------------------------------------ */

function mirrorFaceTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(20, 20, 230, 240);
    g.addColorStop(0, '#7bb3d7');
    g.addColorStop(0.35, '#c7e8fb');
    g.addColorStop(0.55, '#6d9cce');
    g.addColorStop(0.8, '#3b568e');
    g.addColorStop(1, '#232e59');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const lights = [
      [86, 122, '#ffd37a', 16],
      [150, 146, '#ff916e', 11],
      [172, 112, '#f8f3cf', 8],
      [118, 170, '#82efe0', 9],
      [66, 164, '#f0b65a', 7],
    ];
    for (const [x, y, c, r] of lights) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      rg.addColorStop(0, c);
      rg.addColorStop(0.35, c);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.fillStyle = 'rgba(15,25,55,0.62)';
    ctx.beginPath();
    ctx.ellipse(120, 240, 148, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,234,182,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(138, 230, 76, 26, -0.15, 0.1, Math.PI * 1.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(128, 128, 96, -2.55, -1.62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 128, 82, -2.44, -2.02);
    ctx.stroke();
    ctx.restore();
  });
}

export function addTrafficMirror(parent, { x, z, ry = -0.42, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.name = 'orange_corner_mirror';
  parent.add(g);
  addRoundedB(g, 0.32, 0.16, 0.32, 0.045, toon('#8b99af', { emissiveMix: 0.14 }), 0, 0, 0, { hull: true, hullT: 0.02, edges: true, cast: true });
  addCylB(g, 0.06, 0.075, 2.62, toon('#c97537', { emissiveMix: 0.18 }), 0, 0.12, 0, { radial: 12, hull: true, hullT: 0.018, cast: true });
  addCylB(g, 0.09, 0.09, 0.1, toon('#394b61'), 0, 0.16, 0, { radial: 12 });
  tubeWithInk(g, [[0, 2.55, 0], [0, 2.88, 0.04], [0, 3.02, 0.2]], 0.055, toon('#d48440', { emissiveMix: 0.2 }), {
    segments: 12,
    ink: 0.018,
    cast: true,
  });
  const head = new THREE.Group();
  head.position.set(0, 2.86, 0.3);
  head.rotation.y = ry;
  head.rotation.x = 0.14;
  g.add(head);
  addCylB(head, 0.335, 0.335, 0.075, toon('#f18c3f', { emissiveMix: 0.25 }), 0, -0.0375, -0.06, {
    rx: Math.PI / 2,
    radial: 30,
    hull: true,
    hullT: 0.022,
    cast: true,
  });
  addPlane(head, 0.62, 0.62, glowTex(mirrorFaceTexture(), 0.93, { transparent: true, depthWrite: false }), 0, 0, 0.023, {
    name: 'mirror_face',
  });
  addTorus(head, 0.31, 0.042, 10, 32, toon('#f39244', { emissiveMix: 0.26 }), 0, 0, 0.025, { hull: true, hullT: 0.016, cast: true });
  addTorus(head, 0.295, 0.014, 6, 32, toon('#3e3b3c'), 0, 0, 0.042, {});
  addRoundedB(head, 0.45, 0.06, 0.28, 0.03, toon('#2e3f55', { emissiveMix: 0.12 }), 0, 0.315, -0.03, { hull: true, hullT: 0.018 });
  addHalo(head, 0xffc887, 0.9, 0, 0.01, 0.1, { intensity: 0.2, opacity: 0.13 });
  return g;
}

/* ------------------------------------------------------------------ */
/*  Guard rails & signs                                                */
/* ------------------------------------------------------------------ */

export function addGuardRail(parent, { ax, az, bx, bz, groundY = GROUND_Y, height = 0.82, color = '#e2e9ee', postColor = '#ccd6e1', spacing = 1.25 }) {
  const g = new THREE.Group();
  g.name = 'guard_rail';
  parent.add(g);
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / spacing));
  const railMat = toon(color, { emissiveMix: 0.2 });
  const postMat = toon(postColor, { emissiveMix: 0.18 });
  const y0 = groundY + 0.02;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const px = ax + (bx - ax) * t;
    const pz = az + (bz - az) * t;
    addCylB(g, 0.044, 0.05, height + 0.09, postMat, px, y0, pz, { radial: 10, hull: true, hullT: 0.018, cast: true });
    addSphere(g, 0.06, railMat, px, y0 + height + 0.095, pz, { ws: 10, hs: 7, hull: true, hullT: 0.016 });
    addCylB(g, 0.08, 0.09, 0.035, postMat, px, y0, pz, { radial: 12, hull: true, hullT: 0.016 });
    if (i % 2 === 0) {
      const dx = (bx - ax) / len;
      const dz = (bz - az) / len;
      addCylB(g, 0.03, 0.03, 0.022, glowMat('#ffb64e', 1.25), px + dz * 0.05, y0 + height - 0.13, pz - dx * 0.05, {
        rx: Math.PI / 2,
        ry: Math.atan2(dx, dz),
        radial: 10,
      });
    }
  }
  for (const hh of [height * 0.58, height * 0.94]) {
    addRod(g, [ax, y0 + hh, az], [bx, y0 + hh, bz], 0.042, railMat, { radial: 10, hull: true, hullT: 0.018, cast: true });
  }
  return g;
}

function stopSignTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + 18);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / 3;
      const x = Math.cos(a) * 238;
      const y = Math.sin(a) * 238;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#d8423e';
    ctx.fill();
    ctx.lineWidth = 20;
    ctx.strokeStyle = '#f8f1e4';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = '#fff6e9';
    ctx.font = `900 108px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('止まれ', 0, -12);
    ctx.font = `900 34px ${FONT_DISPLAY}`;
    ctx.fillText('STOP', 0, 70);
    ctx.restore();
  });
}

function crossingSignTexture() {
  return makeCanvasTexture(384, 384, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 36);
    ctx.fillStyle = '#1d68aa';
    ctx.fill();
    ctx.strokeStyle = '#eaf4fb';
    ctx.lineWidth = 12;
    roundRect(ctx, 16, 16, w - 32, h - 32, 28);
    ctx.stroke();
    ctx.fillStyle = '#f7fbfe';
    ctx.beginPath();
    ctx.moveTo(192, 48);
    ctx.lineTo(334, 286);
    ctx.lineTo(50, 286);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(192, 186);
    ctx.fillStyle = '#162a40';
    ctx.beginPath();
    ctx.arc(0, -56, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#162a40';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(-8, 36);
    ctx.stroke();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-42, 24);
    ctx.moveTo(-2, -8);
    ctx.lineTo(34, 14);
    ctx.moveTo(-8, 34);
    ctx.lineTo(-42, 86);
    ctx.moveTo(-8, 34);
    ctx.lineTo(26, 86);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#eaf4fb';
    for (let i = 0; i < 5; i++) ctx.fillRect(74 + i * 48, 308, 28, 20);
    ctx.font = `900 31px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('横断歩道', 192, 352);
  });
}

export function addStopSign(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'stop_sign';
  parent.add(g);
  addCylB(g, 0.038, 0.048, 2.55, toon('#c8d4df', { emissiveMix: 0.2 }), 0, 0, 0, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addCylB(g, 0.075, 0.09, 0.06, toon('#9dacbd', { emissiveMix: 0.14 }), 0, 0, 0, { radial: 12, hull: true, hullT: 0.018 });
  addCylB(g, 0.315, 0.315, 0.026, toon('#aebccb', { emissiveMix: 0.15 }), 0, 2.42 - 0.013, 0.025, { rx: Math.PI / 2, radial: 3, hull: true, hullT: 0.02 });
  addPlane(g, 0.7, 0.7, glowTex(stopSignTexture(), 0.95, { transparent: true, depthWrite: false }), 0, 2.42, 0.06, {
    name: 'stop_sign_face',
  });
  const sub = makeCanvasTexture(320, 96, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 12);
    ctx.fillStyle = '#f4ead6';
    ctx.fill();
    ctx.strokeStyle = '#1c3b56';
    ctx.lineWidth = 7;
    roundRect(ctx, 7, 7, w - 14, h - 14, 10);
    ctx.stroke();
    fittedText(ctx, '一時停止', 160, 50, 240, 48, FONT_JP, '900', { fill: '#1c3b56' });
  });
  addBoxB(g, 0.42, 0.132, 0.028, toon('#8d9caf', { emissiveMix: 0.12 }), 0, 1.78, 0.028, { hull: true, hullT: 0.014 });
  addPlane(g, 0.4, 0.118, glowTex(sub, 0.92), 0, 1.912, 0.045, {});
  return g;
}

export function addCrossingSign(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'pedestrian_crossing_sign';
  parent.add(g);
  addCylB(g, 0.038, 0.048, 2.75, toon('#c8d4df', { emissiveMix: 0.2 }), 0, 0, 0, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addCylB(g, 0.075, 0.09, 0.06, toon('#9dacbd', { emissiveMix: 0.14 }), 0, 0, 0, { radial: 12, hull: true, hullT: 0.018 });
  addRoundedB(g, 0.66, 0.66, 0.045, 0.07, toon('#ced9e5', { emissiveMix: 0.16 }), 0, 2.43, 0.018, { hull: true, hullT: 0.02, edges: true });
  addPlane(g, 0.63, 0.63, glowTex(crossingSignTexture(), 0.94), 0, 2.76, 0.048, { name: 'crossing_sign_front' });
  addPlane(g, 0.63, 0.63, glowTex(crossingSignTexture(), 0.86), 0, 2.76, -0.012, { ry: Math.PI });
  addBoxB(g, 0.45, 0.115, 0.028, toon('#1d68aa', { emissiveMix: 0.18 }), 0, 2.13, 0.03, { hull: true, hullT: 0.014 });
  return g;
}

export function addBench(parent, { x, z, ry = 0, groundY = GROUND_Y, width = 1.45, color = '#b98a5c', frameColor = '#2b3e54' }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'street_bench';
  parent.add(g);
  const wood = toon(color, { emissiveMix: 0.18 });
  const metal = toon(frameColor, { emissiveMix: 0.14 });
  for (const sx of [-width / 2 + 0.13, width / 2 - 0.13]) {
    addBoxB(g, 0.07, 0.42, 0.07, metal, sx, 0, 0.12, { hull: true, hullT: 0.018, edges: true, cast: true });
    addBoxB(g, 0.07, 0.84, 0.07, metal, sx, 0, -0.16, { hull: true, hullT: 0.018, edges: true, cast: true });
    addRod(g, [sx, 0.39, 0.14], [sx, 0.84, 0.02], 0.028, metal, { radial: 8, hull: true, hullT: 0.016 });
    addBoxB(g, 0.09, 0.05, 0.5, metal, sx, 0, -0.03, { hull: true, hullT: 0.016, edges: true });
    addRoundedB(g, 0.09, 0.065, 0.38, 0.03, metal, sx, 0.6, -0.04, { hull: true, hullT: 0.016 });
  }
  for (let i = 0; i < 4; i++) {
    addRoundedB(g, width, 0.055, 0.105, 0.022, wood, 0, 0.4, -0.13 + i * 0.105, {
      hull: true,
      hullT: 0.018,
      cast: true,
    });
  }
  for (let i = 0; i < 3; i++) {
    addRoundedB(g, width, 0.115, 0.055, 0.022, wood, 0, 0.62 + i * 0.14, -0.2 - i * 0.015, {
      hull: true,
      hullT: 0.018,
      cast: true,
      rx: -0.12,
    });
  }
  return g;
}

/* ------------------------------------------------------------------ */
/*  Bus stop sign                                                      */
/* ------------------------------------------------------------------ */

function busStopTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4ead5';
    ctx.beginPath();
    ctx.arc(256, 256, 244, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#218b93';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e86b5a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(256, 256, 198, 0, Math.PI * 2);
    ctx.stroke();
    roundRect(ctx, 142, 132, 228, 142, 30);
    ctx.fillStyle = '#1a4059';
    ctx.fill();
    roundRect(ctx, 164, 154, 184, 68, 17);
    ctx.fillStyle = '#b9e5ef';
    ctx.fill();
    ctx.fillStyle = '#f2c24f';
    ctx.beginPath();
    ctx.arc(178, 254, 20, 0, Math.PI * 2);
    ctx.arc(334, 254, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17364e';
    ctx.font = `900 59px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町三丁目', 256, 334);
    ctx.fillStyle = '#1b8a93';
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    spacedText(ctx, 'HOSHI-MACHI 3', 256, 392, 4, 'center');
    ctx.fillStyle = '#de6354';
    ctx.font = `700 27px ${FONT_JP}`;
    ctx.fillText('バスのりば  ·  BUS STOP', 256, 442);
  });
}

export function addBusStop(parent, { x, z, ry = 0, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'bus_stop';
  parent.add(g);
  addCylB(g, 0.047, 0.06, 2.62, toon('#cbd7e2', { emissiveMix: 0.22 }), 0, 0, 0, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addCylB(g, 0.095, 0.12, 0.08, toon('#8b9bb0', { emissiveMix: 0.14 }), 0, 0, 0, { radial: 12, hull: true, hullT: 0.02 });
  addCylB(g, 0.32, 0.32, 0.045, toon('#203e56', { emissiveMix: 0.14 }), 0, 2.36, 0, { rx: Math.PI / 2, radial: 28, hull: true, hullT: 0.022, cast: true });
  addPlane(g, 0.65, 0.65, glowTex(busStopTexture(), 0.94, { transparent: true, depthWrite: false }), 0, 2.68, 0.03, { name: 'bus_stop_roundel' });
  addPlane(g, 0.65, 0.65, glowTex(busStopTexture(), 0.82, { transparent: true, depthWrite: false }), 0, 2.68, -0.03, { ry: Math.PI });
  const timetable = makeCanvasTexture(256, 320, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 14);
    ctx.fillStyle = '#f5eedf';
    ctx.fill();
    ctx.fillStyle = '#1d8790';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#fff4dd';
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TIME TABLE', w / 2, 28);
    ctx.fillStyle = '#193a53';
    ctx.font = `700 21px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.fillText('平日 6 30 45 · 7 10 25 40', 18, 88);
    ctx.fillStyle = '#d85c4f';
    ctx.fillText('土休 7 00 20 40 · 8 05 25', 18, 132);
    ctx.fillStyle = 'rgba(25,58,83,0.45)';
    for (let r = 0; r < 6; r++) {
      ctx.fillRect(20, 164 + r * 24, w - 40, 2);
    }
  });
  addRoundedB(g, 0.34, 0.43, 0.045, 0.04, toon('#d7e1e9', { emissiveMix: 0.18 }), 0, 1.64, 0.035, { hull: true, hullT: 0.02, edges: true });
  addPlane(g, 0.3, 0.375, glowTex(timetable, 0.9), 0, 1.995, 0.063, {});
  return g;
}

/* ------------------------------------------------------------------ */
/*  Utility poles, lamps, wires, traffic signal                        */
/* ------------------------------------------------------------------ */

function polePlateTexture(code) {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    roundRect(ctx, 3, 3, w - 6, h - 6, 15);
    ctx.fillStyle = '#f3e5c8';
    ctx.fill();
    ctx.strokeStyle = '#1f405c';
    ctx.lineWidth = 7;
    roundRect(ctx, 8, 8, w - 16, h - 16, 11);
    ctx.stroke();
    ctx.fillStyle = '#1f405c';
    ctx.font = `900 37px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町電力', w / 2, 44);
    ctx.fillStyle = '#c35446';
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.fillText(code, w / 2, 90);
  });
}

export function addUtilityPole(parent, { x, z, h = 8.3, ry = 0, groundY = GROUND_Y, code = 'H-03', transformer = false }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.rotation.y = ry;
  g.name = 'utility_pole';
  parent.add(g);
  const concrete = toon('#8090a4', { emissiveMix: 0.13 });
  addRoundedB(g, 0.56, 0.14, 0.56, 0.05, toon('#68788f', { emissiveMix: 0.12 }), 0, 0, 0, { hull: true, hullT: 0.022, edges: true, cast: true });
  addCylB(g, 0.075, 0.17, h, concrete, 0, 0.02, 0, { radial: 14, hull: true, hullT: 0.028, cast: true });
  const hazardTex = stripeTexture(['#f0c245', '#1c2536'], [2, 2.5], 36, -0.62);
  const hazardMat = new THREE.MeshBasicMaterial({ map: hazardTex, toneMapped: false, color: new THREE.Color(0.76, 0.74, 0.7) });
  addCylB(g, 0.172, 0.184, 1.35, hazardMat, 0, 0.22, 0, { radial: 18, open: true });
  addTorus(g, 0.178, 0.022, 6, 22, toon('#cfb15f', { emissiveMix: 0.16 }), 0, 0.24, 0, { rx: Math.PI / 2 });
  addTorus(g, 0.153, 0.022, 6, 22, toon('#cfb15f', { emissiveMix: 0.16 }), 0, 1.57, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 9; i++) {
    const y = 2.2 + i * 0.52;
    const side = i % 2 === 0 ? 1 : -1;
    const rr = 0.125 - (i / 9) * 0.025;
    addRod(g, [side * (rr - 0.02), y, 0], [side * (rr + 0.18), y, 0.03], 0.017, toon('#aab7c6', { emissiveMix: 0.18 }), { radial: 6, hull: true, hullT: 0.01 });
    addRod(g, [side * (rr + 0.155), y, 0.027], [side * (rr + 0.155), y - 0.05, 0.027], 0.017, toon('#aab7c6', { emissiveMix: 0.18 }), { radial: 6 });
  }
  const wood = toon('#53647b', { emissiveMix: 0.12 });
  const topArmY = h - 0.58;
  addBoxB(g, 0.11, 0.11, 2.45, wood, 0, topArmY, 0, { hull: true, hullT: 0.022, edges: true, cast: true });
  addRod(g, [-0.22, topArmY - 0.28, 0.52], [0, topArmY, 0.52], 0.027, toon('#77879b', { emissiveMix: 0.14 }), { radial: 6 });
  addRod(g, [0.22, topArmY - 0.28, -0.52], [0, topArmY, -0.52], 0.027, toon('#77879b', { emissiveMix: 0.14 }), { radial: 6 });
  addBoxB(g, 0.16, 0.2, 0.07, toon('#5c6f86', { emissiveMix: 0.12 }), 0, topArmY - 0.02, 0, { hull: true, hullT: 0.016 });
  for (const dz of [-0.98, -0.49, 0, 0.49, 0.98]) {
    addCylB(g, 0.045, 0.062, 0.14, toon('#dfe7ef', { emissiveMix: 0.23 }), 0, topArmY + 0.065, dz, { radial: 10, hull: true, hullT: 0.014 });
    addCylB(g, 0.066, 0.066, 0.024, toon('#c5d2df', { emissiveMix: 0.22 }), 0, topArmY + 0.09, dz, { radial: 10 });
  }
  const lowArmY = h - 1.32;
  addBoxB(g, 2.1, 0.095, 0.1, wood, 0, lowArmY, 0, { hull: true, hullT: 0.022, edges: true, cast: true });
  for (const dx of [-0.82, -0.42, 0.42, 0.82]) {
    addCylB(g, 0.042, 0.058, 0.13, toon('#dfe7ef', { emissiveMix: 0.23 }), dx, lowArmY + 0.05, 0, { radial: 10, hull: true, hullT: 0.014 });
  }
  for (const yy of [topArmY - 0.45, lowArmY + 0.15, h - 2.35, 2.65]) {
    addTorus(g, 0.128, 0.024, 6, 18, toon('#aebdcd', { emissiveMix: 0.2 }), 0, yy, 0, { rx: Math.PI / 2 });
  }
  if (transformer) {
    const canX = 0.38;
    const canY = h - 2.05;
    addCylB(g, 0.26, 0.26, 0.76, toon('#98a8bb', { emissiveMix: 0.16 }), canX, canY, 0.12, { radial: 18, hull: true, hullT: 0.026, cast: true });
    addCylB(g, 0.29, 0.29, 0.055, toon('#687b92', { emissiveMix: 0.14 }), canX, canY + 0.72, 0.12, { radial: 18, hull: true, hullT: 0.018 });
    addCylB(g, 0.21, 0.26, 0.16, toon('#7e90a6', { emissiveMix: 0.14 }), canX, canY - 0.16, 0.12, { radial: 18, hull: true, hullT: 0.02 });
    for (const yy of [canY + 0.2, canY + 0.46, canY + 0.62]) {
      addTorus(g, 0.266, 0.022, 6, 20, toon('#b7c5d4', { emissiveMix: 0.2 }), canX, yy, 0.12, { rx: Math.PI / 2 });
    }
    for (const dz of [-0.1, 0.12]) {
      addCylB(g, 0.048, 0.064, 0.23, toon('#e3ded0', { emissiveMix: 0.22 }), canX - 0.04, canY + 0.77, 0.12 + dz, { radial: 10, hull: true, hullT: 0.014 });
    }
    addBoxB(g, 0.44, 0.065, 0.09, toon('#576b82'), 0.2, canY + 0.25, 0.12, { hull: true, hullT: 0.016, edges: true });
    addBoxB(g, 0.44, 0.065, 0.09, toon('#576b82'), 0.2, canY + 0.56, 0.12, { hull: true, hullT: 0.016, edges: true });
    addTube(g, [[canX - 0.05, canY + 0.86, 0.02], [0.2, canY + 1.1, 0.02], [0.15, canY + 1.5, 0.0], [0.02, lowArmY + 0.08, -0.2]], 0.018, toon('#202f43'), {
      segments: 18,
      radial: 5,
    });
  }
  addPlane(g, 0.28, 0.14, glowTex(polePlateTexture(code), 0.88), 0, 2.22, 0.137, { ry: 0.06 });
  addRoundedB(g, 0.26, 0.36, 0.13, 0.035, toon('#aab9ca', { emissiveMix: 0.17 }), -0.07, 2.92, 0.1, { hull: true, hullT: 0.018, edges: true });
  addBoxB(g, 0.15, 0.025, 0.015, toon('#566a82'), -0.07, 3.15, 0.17, {});
  addTube(g, [[0.03, 3.2, 0.11], [0.02, 4.2, 0.135], [0.04, 5.2, 0.1], [0.0, lowArmY + 0.1, 0.04]], 0.021, toon('#1c2a3d'), { segments: 16, radial: 5 });
  return { group: g, topY: topArmY + 0.2, lowY: lowArmY + 0.17 };
}

export function addWireSpan(parent, a, b, sag = 0.7, radius = 0.023, color = '#101a2c', segments = 32) {
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
    pts.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]);
  }
  return addTube(parent, pts, radius, toon(color, { emissiveMix: 0.05 }), { segments, radial: 4 });
}

export function addStreetlightArm(parent, { poleX, poleZ, poleY, dx, dz, reach = 1.55, color = 0xffbf72, intensity = 62, distance = 17, glow = 2.6, cool = false }) {
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const lampPos = [poleX + ux * reach, poleY + 1.02, poleZ + uz * reach];
  const armMat = toon('#354b63', { emissiveMix: 0.14 });
  const armMat2 = toon('#70839b', { emissiveMix: 0.16 });
  const pts = [
    [poleX, poleY - 0.55, poleZ],
    [poleX + ux * 0.16, poleY - 0.12, poleZ + uz * 0.16],
    [poleX + ux * 0.55, poleY + 0.55, poleZ + uz * 0.55],
    [poleX + ux * 1.02, poleY + 0.98, poleZ + uz * 1.02],
    [poleX + ux * reach, poleY + 1.02, poleZ + uz * reach],
  ];
  addTube(parent, pts, 0.074, BACK_INK, { segments: 26, radial: 7 });
  addTube(parent, pts, 0.052, armMat, { segments: 26, radial: 8, cast: true });
  addTorus(parent, 0.145, 0.034, 8, 20, armMat2, poleX, poleY - 0.53, poleZ, { rx: Math.PI / 2 });
  const angleY = Math.atan2(-uz, ux);
  const head = new THREE.Group();
  head.position.set(lampPos[0], lampPos[1], lampPos[2]);
  head.rotation.y = angleY;
  parent.add(head);
  addRoundedB(head, 0.64, 0.15, 0.3, 0.065, toon('#2c445f', { emissiveMix: 0.14 }), 0, -0.075, 0, {
    hull: true,
    hullT: 0.026,
    cast: true,
  });
  addRoundedB(head, 0.5, 0.04, 0.25, 0.085, toon('#8ea0b6', { emissiveMix: 0.18 }), 0, 0.062, 0, {
    hull: true,
    hullT: 0.02,
  });
  const lensMat = glowMat(color, glow * 0.72);
  addRoundedB(head, 0.48, 0.035, 0.225, 0.08, lensMat, 0, -0.108, 0, {});
  const halo = addHalo(head, color, 1.55, 0, -0.18, 0, { intensity: cool ? 0.24 : 0.34, opacity: cool ? 0.22 : 0.34 });
  const haloBig = addHalo(head, color, 3.5, 0, -0.42, 0, { intensity: cool ? 0.12 : 0.16, opacity: 0.1 });
  const lightPos = [lampPos[0], lampPos[1] - 0.22, lampPos[2]];
  const light = addLight(parent, color, intensity, distance, ...lightPos, 2);
  addHalo(head, cool ? 0xd8eeff : 0xfff2d0, 0.48, 0, -0.14, 0.02, { intensity: 1.0, opacity: 0.76 });
  return { head, halo, haloBig, lampPos, lightPos, light, lensMat };
}

export function addTrafficSignal(parent, { x, y, z, ry = 0, scale = 1 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  g.name = 'traffic_signal_head';
  parent.add(g);
  addRoundedB(g, 1.28, 0.43, 0.27, 0.09, toon('#182b3d', { emissiveMix: 0.11 }), 0, -0.215, 0, {
    hull: true,
    hullT: 0.03,
    edges: true,
    cast: true,
  });
  addRoundedB(g, 1.37, 0.51, 0.035, 0.075, toon('#24394c', { emissiveMix: 0.1 }), 0, -0.255, 0.045, { hull: true, hullT: 0.02 });
  addBoxB(g, 1.36, 0.035, 0.018, toon('#e9b950', { emissiveMix: 0.25 }), 0, -0.28, 0.07, {});
  const colors = { green: 0x32f5c0, amber: 0xffc646, red: 0xff5359 };
  const lamps = [];
  const names = ['green', 'amber', 'red'];
  names.forEach((name, i) => {
    const lx = (i - 1) * 0.395;
    addCylB(g, 0.143, 0.143, 0.022, toon('#0a1622', { emissiveMix: 0.04 }), lx, -0.012, 0.135, { rx: Math.PI / 2, radial: 24 });
    const lensMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colors[name]).multiplyScalar(0.045),
      toneMapped: false,
    });
    const lens = addCylB(g, 0.128, 0.128, 0.028, lensMat, lx, -0.02, 0.147, { rx: Math.PI / 2, radial: 26 });
    addRoundedB(g, 0.315, 0.045, 0.22, 0.07, toon('#1d344a', { emissiveMix: 0.1 }), lx, 0.125, 0.215, {
      hull: true,
      hullT: 0.016,
      cast: false,
    });
    const halo = addHalo(g, colors[name], 1.1, lx, 0, 0.23, { intensity: 0.1, opacity: 0.0 });
    addCylB(g, 0.04, 0.04, 0.012, new THREE.MeshBasicMaterial({ color: new THREE.Color(colors[name]).multiplyScalar(0.3) }), lx, 0.008, 0.166, { rx: Math.PI / 2, radial: 10 });
    lamps.push({ name, lensMat, halo, lens, baseColor: new THREE.Color(colors[name]) });
  });
  for (const sx of [-0.57, 0.57]) {
    addCylB(g, 0.028, 0.028, 0.02, toon('#9caec2', { emissiveMix: 0.16 }), sx, -0.17, 0.14, { rx: Math.PI / 2, radial: 8 });
  }
  return { group: g, lamps };
}

export function addStreetNamePlate(parent, { x, y, z, ry = 0 }) {
  const tex = makeCanvasTexture(640, 128, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 16);
    ctx.fillStyle = '#1c5b99';
    ctx.fill();
    ctx.strokeStyle = '#eaf4ff';
    ctx.lineWidth = 6;
    roundRect(ctx, 10, 10, w - 20, h - 20, 11);
    ctx.stroke();
    ctx.fillStyle = '#f4f9ff';
    ctx.font = `900 58px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町三丁目', 28, 64);
    ctx.textAlign = 'right';
    ctx.font = `900 35px ${FONT_DISPLAY}`;
    ctx.fillText('HOSHI-MACHI 3', 614, 66);
  });
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  addRoundedB(g, 0.86, 0.185, 0.035, 0.04, toon('#d5dfe9', { emissiveMix: 0.18 }), 0, 0, 0, { hull: true, hullT: 0.016 });
  addPlane(g, 0.82, 0.16, glowTex(tex, 0.94), 0, 0.0925, 0.025, {});
  return g;
}
