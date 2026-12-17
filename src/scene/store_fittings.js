import {
  THREE,
  toon,
  glowMat,
  glowTex,
  addBoxB,
  addRoundedB,
  addCylB,
  addSphere,
  addIco,
  addPlane,
  addRod,
  addTorus,
  addHalo,
  addLight,
  makeCanvasTexture,
  roundRect,
  drawStar,
  fittedText,
  FONT_DISPLAY,
  FONT_JP,
  mulberry32,
} from './core.js';
import { STORE } from './store_building.js';
import { starBadgeTexture, menuBoardTexture, staffDoorTexture, posScreenTexture } from './textures.js';

const FL = STORE.floorY;
const CT = FL + 0.985; // counter top surface
const INK = '#13283e';
const METAL = '#b8c5d3';

/* ------------------------------------------------------------------ */
/*  Local textures                                                     */
/* ------------------------------------------------------------------ */

function coffeeFrontTexture() {
  return makeCanvasTexture(512, 700, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#243545');
    g.addColorStop(1, '#121e2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    roundRect(ctx, 0, 0, w, h, 28);
    ctx.clip();
    // top cream band
    ctx.fillStyle = '#f2e8d3';
    ctx.fillRect(0, 0, w, 108);
    ctx.fillStyle = '#e96555';
    ctx.fillRect(0, 108, w, 13);
    ctx.fillStyle = '#168c94';
    ctx.fillRect(0, 121, w, 10);
    ctx.fillStyle = '#16324b';
    drawStar(ctx, 64, 54, 33, 14.5);
    ctx.fill();
    ctx.font = `900 48px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#16324b';
    ctx.fillText('HOSHI CAFE', 112, 56);
    ctx.fillStyle = '#e96455';
    ctx.font = `700 22px ${FONT_JP}`;
    ctx.textAlign = 'right';
    ctx.fillText('挽きたて', 480, 58);
    // touch screen
    roundRect(ctx, 86, 154, 340, 194, 26);
    const sg = ctx.createLinearGradient(86, 154, 426, 348);
    sg.addColorStop(0, '#2e8e9c');
    sg.addColorStop(1, '#163f5b');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#9fd6d8';
    ctx.lineWidth = 6;
    roundRect(ctx, 86, 154, 340, 194, 26);
    ctx.stroke();
    // cup icon
    ctx.fillStyle = '#fff2d8';
    ctx.beginPath();
    ctx.moveTo(124, 206);
    ctx.lineTo(196, 206);
    ctx.lineTo(186, 286);
    ctx.quadraticCurveTo(160, 296, 134, 286);
    ctx.closePath();
    ctx.fill();
    roundRect(ctx, 118, 194, 84, 20, 8);
    ctx.fillStyle = '#e65f50';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,244,220,0.75)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const dx of [144, 166]) {
      ctx.beginPath();
      ctx.moveTo(dx, 186);
      ctx.bezierCurveTo(dx - 12, 168, dx + 12, 160, dx, 142);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff3dc';
    ctx.textAlign = 'left';
    ctx.font = `900 38px ${FONT_JP}`;
    ctx.fillText('ホット', 228, 208);
    ctx.fillText('コーヒー', 228, 252);
    ctx.fillStyle = '#ffd268';
    ctx.font = `900 29px ${FONT_DISPLAY}`;
    ctx.fillText('HOT  /  ICED', 230, 294);
    // selection buttons
    roundRect(ctx, 64, 374, 168, 68, 20);
    ctx.fillStyle = '#f3e3c9';
    ctx.fill();
    fittedText(ctx, 'HOT', 148, 409, 122, 42, FONT_DISPLAY, '900', { fill: '#1c364d' });
    roundRect(ctx, 250, 374, 196, 68, 20);
    ctx.fillStyle = '#41b8be';
    ctx.fill();
    fittedText(ctx, 'ICED', 348, 409, 146, 42, FONT_DISPLAY, '900', { fill: '#0d3041' });
    // small size buttons
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, 78 + i * 118, 458, 100, 42, 14);
      ctx.fillStyle = i === 1 ? '#eeb34e' : '#263d52';
      ctx.fill();
      fittedText(ctx, ['S', 'R', 'L'][i], 128 + i * 118, 480, 72, 27, FONT_DISPLAY, '900', {
        fill: i === 1 ? '#1a2d41' : '#e6eef5',
      });
    }
    // dispensing recess (printed backdrop behind the 3D parts)
    const rg = ctx.createLinearGradient(0, 514, 0, h);
    rg.addColorStop(0, '#0e1722');
    rg.addColorStop(1, '#1b2a3b');
    roundRect(ctx, 68, 514, 376, 190, 22);
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,213,232,0.3)';
    ctx.lineWidth = 5;
    roundRect(ctx, 68, 514, 376, 190, 22);
    ctx.stroke();
    // little illuminated dispense button
    ctx.fillStyle = '#ffcb65';
    ctx.beginPath();
    ctx.arc(256, 540, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(224,240,250,0.55)';
    ctx.font = `700 21px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.fillText('PUSH  ·  抽出', 256, 596);
    // steam vents
    ctx.fillStyle = '#0a111b';
    for (let i = 0; i < 5; i++) roundRect(ctx, 176 + i * 34, 670, 24, 16, 5), ctx.fill();
    // corner bevel highlight
    ctx.strokeStyle = 'rgba(230,241,248,0.25)';
    ctx.lineWidth = 5;
    roundRect(ctx, 6, 6, w - 12, h - 12, 24);
    ctx.stroke();
  });
}

function lockerHeaderTexture() {
  return makeCanvasTexture(1024, 132, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#126b75');
    g.addColorStop(0.5, '#1b8b8f');
    g.addColorStop(1, '#126b75');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2b94c';
    ctx.fillRect(0, 0, w, 9);
    ctx.fillStyle = '#ee6a5a';
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#ffd36c';
    drawStar(ctx, 80, 68, 39, 17);
    ctx.fill();
    ctx.fillStyle = '#fff3dc';
    ctx.font = `900 57px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI LOCKER', 144, 68);
    ctx.fillStyle = '#bfe9e0';
    ctx.font = `700 29px ${FONT_JP}`;
    ctx.fillText('宅配ロッカー  ·  PICK UP 24H', 626, 71);
  });
}

function snackCardTexture() {
  return makeCanvasTexture(384, 168, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fillStyle = '#ffd36a';
    ctx.fill();
    ctx.strokeStyle = '#8e422a';
    ctx.lineWidth = 7;
    roundRect(ctx, 13, 13, w - 26, h - 26, 18);
    ctx.stroke();
    ctx.fillStyle = '#883f27';
    ctx.font = `900 43px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('からあげ', 34, 62);
    ctx.fillStyle = '#d2503c';
    ctx.font = `900 39px ${FONT_JP}`;
    ctx.fillText('220円', 34, 118);
    ctx.fillStyle = '#fff1cf';
    ctx.beginPath();
    ctx.arc(315, 80, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d98c35';
    ctx.beginPath();
    ctx.ellipse(315, 82, 28, 22, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6c36a';
    ctx.beginPath();
    ctx.ellipse(307, 74, 12, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
}

function odenCardTexture() {
  return makeCanvasTexture(384, 176, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fillStyle = '#0f6873';
    ctx.fill();
    ctx.strokeStyle = '#ffd16a';
    ctx.lineWidth = 7;
    roundRect(ctx, 13, 13, w - 26, h - 26, 18);
    ctx.stroke();
    ctx.fillStyle = '#fff3da';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 57px ${FONT_JP}`;
    ctx.fillText('おでん', 30, 66);
    ctx.fillStyle = '#ffd16a';
    ctx.font = `900 34px ${FONT_DISPLAY}`;
    ctx.fillText('70', 32, 126);
    ctx.font = `900 29px ${FONT_JP}`;
    ctx.fillText('円〜', 96, 128);
    // small steam and pot icon
    ctx.strokeStyle = '#fff3da';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const dx of [284, 312, 340]) {
      ctx.beginPath();
      ctx.moveTo(dx, 70);
      ctx.bezierCurveTo(dx - 10, 56, dx + 10, 48, dx, 34);
      ctx.stroke();
    }
    roundRect(ctx, 264, 92, 94, 44, 12);
    ctx.fillStyle = '#e2a144';
    ctx.fill();
    ctx.strokeStyle = '#10253b';
    ctx.stroke();
  });
}

function registerSignTexture() {
  return makeCanvasTexture(256, 240, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundRect(ctx, 8, 8, w - 16, h - 16, 28);
    ctx.fillStyle = '#f6ead2';
    ctx.fill();
    ctx.strokeStyle = '#17334c';
    ctx.lineWidth = 9;
    roundRect(ctx, 12, 12, w - 24, h - 24, 24);
    ctx.stroke();
    fittedText(ctx, 'レジ', 128, 96, 190, 92, FONT_JP, '900', { fill: '#17334c' });
    fittedText(ctx, 'REGISTER', 128, 164, 192, 34, FONT_DISPLAY, '900', { fill: '#e86152' });
    ctx.fillStyle = '#f0b54c';
    drawStar(ctx, 128, 202, 16, 7);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------ */
/*  Counter                                                            */
/* ------------------------------------------------------------------ */

function buildCounter(root, handles) {
  const cx = 2.385;
  const zMid = -2.19;
  // recessed toe kick
  addBoxB(root, 0.86, 0.11, 2.72, toon('#102a3f', { emissiveMix: 0.14 }), cx, FL, zMid, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: false,
  });
  // body
  addBoxB(root, 0.85, 0.82, 2.69, toon('#eee4d0', { emissiveMix: 0.23 }), cx, FL + 0.08, zMid, {
    hull: true,
    hullT: 0.03,
    edges: true,
    cast: false,
    name: 'counter_body',
  });
  // dark teal base band
  addBoxB(root, 0.87, 0.09, 2.72, toon('#17536a', { emissiveMix: 0.22 }), cx, FL + 0.095, zMid, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  // countertop slab (warm wood-tone laminate)
  addRoundedB(root, 0.94, 0.078, 2.83, 0.034, toon('#d8b17e', { emissiveMix: 0.22 }), 2.39, FL + 0.907, zMid, {
    hull: true,
    hullT: 0.026,
    cast: false,
    name: 'counter_top',
  });
  // coral pinstripe along the staff side
  addBoxB(root, 0.014, 0.055, 2.69, toon('#ee6b58', { emissiveMix: 0.25 }), cx + 0.428, FL + 0.755, zMid, {});
  addBoxB(root, 0.014, 0.028, 2.69, toon('#ffd16b', { emissiveMix: 0.25 }), cx + 0.428, FL + 0.712, zMid, {});
  // cabinet seams and pulls on the staff side (+x), which faces the east windows
  const seamMat = toon('#a89b83', { emissiveMix: 0.15 });
  for (const z of [-3.02, -2.48, -1.94, -1.4]) {
    addBoxB(root, 0.016, 0.56, 0.022, seamMat, cx + 0.43, FL + 0.14, z, {});
  }
  const pullMat = toon('#c6d2df', { emissiveMix: 0.24 });
  for (const z of [-2.75, -2.21, -1.67, -1.08]) {
    addRod(root, [cx + 0.455, FL + 0.48, z], [cx + 0.455, FL + 0.64, z], 0.016, pullMat, { radial: 8 });
  }
  // customer-facing side hint (west): star badge & pinline
  addBoxB(root, 0.014, 0.06, 2.69, toon('#178e95', { emissiveMix: 0.25 }), cx - 0.428, FL + 0.755, zMid, {});
  addBoxB(root, 0.014, 0.028, 2.69, toon('#f3bb54', { emissiveMix: 0.25 }), cx - 0.428, FL + 0.712, zMid, {});
  addPlane(root, 0.42, 0.42, glowTex(starBadgeTexture(), 0.92), cx - 0.433, FL + 0.51, zMid + 0.02, { ry: -Math.PI / 2 });
  // cash mate mats on top for the stations
  addBoxB(root, 0.62, 0.012, 2.34, toon('#8b9cae', { emissiveMix: 0.24 }), 2.32, CT, zMid, {});
  handles.counterTop = CT;
}

/* ------------------------------------------------------------------ */
/*  Hot snack warmer                                                   */
/* ------------------------------------------------------------------ */

function buildSnackWarmer(root, handles) {
  const x = 2.385;
  const z = -1.075;
  const g = new THREE.Group();
  g.name = 'hot_snack_warmer';
  root.add(g);
  // base
  addRoundedB(g, 0.66, 0.062, 0.44, 0.025, toon('#8092a6', { emissiveMix: 0.24 }), x, CT + 0.012, z, {
    hull: true,
    hullT: 0.018,
    edges: true,
  });
  // glowing rear wall
  addBoxB(g, 0.045, 0.44, 0.41, glowMat('#ffc67a', 0.72), x + 0.3, CT + 0.062, z, {});
  // dark frame top & base trim
  addBoxB(g, 0.66, 0.04, 0.44, toon('#313f54', { emissiveMix: 0.14 }), x, CT + 0.505, z, {
    hull: true,
    hullT: 0.016,
    edges: true,
  });
  addBoxB(g, 0.66, 0.035, 0.025, toon('#2c3e52', { emissiveMix: 0.15 }), x, CT + 0.062, z + 0.205, {
    hull: true,
    hullT: 0.012,
  });
  // corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addRod(g, [x + sx * 0.305, CT + 0.065, z + sz * 0.198], [x + sx * 0.305, CT + 0.51, z + sz * 0.198], 0.018, toon('#4d6178', { emissiveMix: 0.18 }), { radial: 8 });
    }
  }
  // mid wire shelf
  for (const dx of [-0.25, -0.125, 0, 0.125, 0.25]) {
    addRod(g, [x + dx, CT + 0.31, z - 0.185], [x + dx, CT + 0.31, z + 0.185], 0.009, toon('#bac8d4', { emissiveMix: 0.26 }), { radial: 6 });
  }
  addRod(g, [x - 0.28, CT + 0.31, z + 0.17], [x + 0.28, CT + 0.31, z + 0.17], 0.012, toon('#c4d0dc', { emissiveMix: 0.26 }), { radial: 6 });
  addRod(g, [x - 0.28, CT + 0.31, z - 0.17], [x + 0.28, CT + 0.31, z - 0.17], 0.012, toon('#c4d0dc', { emissiveMix: 0.26 }), { radial: 6 });
  // paper tray liner
  addBoxB(g, 0.56, 0.012, 0.35, toon('#ead9b8', { emissiveMix: 0.3 }), x, CT + 0.078, z, {});
  // warm heat lamp
  addBoxB(g, 0.46, 0.03, 0.055, toon('#2e3f52'), x, CT + 0.478, z, {});
  addBoxB(g, 0.42, 0.028, 0.035, glowMat('#ffb45a', 1.6), x, CT + 0.452, z, {});
  addHalo(g, 0xffb865, 0.8, x, CT + 0.37, z, { intensity: 0.22, opacity: 0.24 });
  // fried chicken & croquettes
  const rnd = mulberry32(223);
  const pieceMats = [
    toon('#dc9238', { emissiveMix: 0.4 }),
    toon('#c9822c', { emissiveMix: 0.38 }),
    toon('#eda646', { emissiveMix: 0.42 }),
    toon('#bb6d27', { emissiveMix: 0.36 }),
  ];
  const lowerPos = [
    [2.218, -1.165],
    [2.36, -1.175],
    [2.512, -1.155],
    [2.255, -0.995],
    [2.405, -1.008],
    [2.548, -0.982],
  ];
  lowerPos.forEach(([px, pz], i) => {
    addIco(g, 0.06, 0, pieceMats[i % 4], px, CT + 0.132 + (i % 2) * 0.006, pz, {
      ry: rnd() * 3,
      rz: rnd() * 0.6,
      scale: [1.18, 0.78, 0.94],
      hull: true,
      hullT: 0.01,
      cast: false,
    });
  });
  // upper wire shelf: croquettes and chicken skewers
  for (const [px, pz, cc, sc] of [
    [2.26, -1.075, '#dfa14a', [1.2, 0.6, 0.9]],
    [2.5, -1.07, '#cf8c3a', [1.1, 0.62, 0.88]],
  ]) {
    addSphere(g, 0.06, toon(cc, { emissiveMix: 0.4 }), px, CT + 0.358, pz, { ws: 10, hs: 7, scale: sc, hull: true, hullT: 0.012 });
  }
  for (const dx of [-0.09, 0.09]) {
    addRod(g, [x + dx, CT + 0.325, z - 0.12], [x + dx + 0.02, CT + 0.325, z + 0.19], 0.008, toon('#e6c086'), { radial: 6 });
    for (let k = 0; k < 2; k++) {
      addIco(g, 0.044, 0, pieceMats[(k + 1) % 4], x + dx + 0.008, CT + 0.345, z - 0.055 + k * 0.105, {
        scale: [1.0, 0.8, 0.9],
        ry: rnd() * 2,
        hull: true,
        hullT: 0.008,
      });
    }
  }
  // price card
  const cardMat = glowTex(snackCardTexture(), 0.88);
  addPlane(g, 0.34, 0.148, cardMat, x, CT + 0.072, z + 0.224, { name: 'snack_price_card' });
  addPlane(g, 0.34, 0.148, glowTex(snackCardTexture(), 0.8), x, CT + 0.072, z + 0.219, { ry: Math.PI });
  // amber glass panels (front west, south, top and angled corners)
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xffdcab,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glintMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff0d4').multiplyScalar(0.8),
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const addPane = (w, h, px, py, pz, ry, rx, glint = true) => {
    const m = addPlane(g, w, h, glassMat, px, py, pz, { ry, rx, receive: false });
    m.renderOrder = 8;
    if (glint) {
      const l = addPlane(g, 0.075, h * 1.1, glintMat, px + (ry ? 0 : -w * 0.2), py, pz + 0.003, { ry, rx, rz: ry ? 0 : -0.25, receive: false });
      l.renderOrder = 9;
    }
  };
  addPane(0.41, 0.44, x - 0.318, CT + 0.275, z, -Math.PI / 2, 0);
  addPane(0.61, 0.44, x, CT + 0.275, z + 0.215, 0, 0);
  addPane(0.61, 0.38, x, CT + 0.52, z, 0, -Math.PI / 2, false);
  addHalo(g, 0xffb765, 1.05, x - 0.2, CT + 0.33, z + 0.25, { intensity: 0.2, opacity: 0.17 });
  handles.steamEmitters.push({ x, y: CT + 0.36, z: z + 0.04, rx: 0.12, rz: 0.08, count: 5, size: 0.15, rise: 0.32 });
}

/* ------------------------------------------------------------------ */
/*  Oden pot                                                           */
/* ------------------------------------------------------------------ */

function buildOden(root, handles) {
  const x = 2.39;
  const z = -1.73;
  const g = new THREE.Group();
  g.name = 'oden_counter';
  root.add(g);
  const steel = toon('#b7c5d4', { emissiveMix: 0.24 });
  const steelDark = toon('#6d8094', { emissiveMix: 0.2 });
  const potW = 0.66;
  const potD = 0.54;
  const potH = 0.205;
  const potL = 0.035;
  const wallOpts = { hull: true, hullT: 0.016, edges: true, cast: false };
  // bottom tray & feet
  addBoxB(g, potW, 0.034, potD, steelDark, x, CT + 0.004, z, wallOpts);
  // walls
  addBoxB(g, potW, potH, potL, steel, x, CT + 0.03, z + potD / 2 - potL / 2, wallOpts);
  addBoxB(g, potW, potH, potL, steel, x, CT + 0.03, z - potD / 2 + potL / 2, wallOpts);
  addBoxB(g, potL, potH, potD - potL * 2, steel, x + potW / 2 - potL / 2, CT + 0.03, z, wallOpts);
  addBoxB(g, potL, potH, potD - potL * 2, steel, x - potW / 2 + potL / 2, CT + 0.03, z, wallOpts);
  // rim
  addBoxB(g, potW + 0.035, 0.022, 0.055, toon('#d6e0e8', { emissiveMix: 0.28 }), x, CT + 0.229, z + potD / 2, { hull: true, hullT: 0.012 });
  addBoxB(g, potW + 0.035, 0.022, 0.055, toon('#d6e0e8', { emissiveMix: 0.28 }), x, CT + 0.229, z - potD / 2, { hull: true, hullT: 0.012 });
  addBoxB(g, 0.055, 0.022, potD + 0.02, toon('#d6e0e8', { emissiveMix: 0.28 }), x - potW / 2, CT + 0.229, z, { hull: true, hullT: 0.012 });
  addBoxB(g, 0.055, 0.022, potD + 0.02, toon('#d6e0e8', { emissiveMix: 0.28 }), x + potW / 2, CT + 0.229, z, { hull: true, hullT: 0.012 });
  // broth
  const broth = addPlane(g, potW - 0.07, potD - 0.07, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c38632').multiplyScalar(0.8),
  }), x, CT + 0.196, z, { rx: -Math.PI / 2, receive: false });
  // dividers
  const divMat = toon('#d9e3eb', { emissiveMix: 0.26 });
  for (const dx of [-0.108, 0.108]) {
    addBoxB(g, 0.012, 0.072, potD - 0.08, divMat, x + dx, CT + 0.14, z, { hull: true, hullT: 0.008 });
  }
  addBoxB(g, potW - 0.08, 0.072, 0.012, divMat, x, CT + 0.14, z, { hull: true, hullT: 0.008 });
  // handles
  for (const sx of [-1, 1]) {
    addRod(g, [x + sx * potW / 2, CT + 0.15, z - 0.11], [x + sx * (potW / 2 + 0.075), CT + 0.15, z - 0.08], 0.018, steelDark, { radial: 8 });
    addRod(g, [x + sx * potW / 2, CT + 0.15, z + 0.11], [x + sx * (potW / 2 + 0.075), CT + 0.15, z + 0.08], 0.018, steelDark, { radial: 8 });
    addRod(g, [x + sx * (potW / 2 + 0.075), CT + 0.15, z - 0.08], [x + sx * (potW / 2 + 0.075), CT + 0.15, z + 0.08], 0.018, steelDark, { radial: 8 });
  }
  // ingredients
  const daikon = toon('#f4d59a', { emissiveMix: 0.32 });
  const daikonTop = toon('#fff1c8', { emissiveMix: 0.34 });
  const eggMat = toon('#fff1d6', { emissiveMix: 0.32 });
  const yBase = CT + 0.167;
  // col 0: daikon
  for (const [dz, dx] of [[-0.155, 0], [0.005, -0.016]]) {
    addCylB(g, 0.057, 0.061, 0.076, daikon, x - 0.215 + dx, yBase + 0.015, z + dz, {
      radial: 16,
      hull: true,
      hullT: 0.012,
      cast: false,
    });
    addCylB(g, 0.046, 0.05, 0.012, daikonTop, x - 0.215 + dx, yBase + 0.09, z + dz, { radial: 16 });
  }
  // col 1: eggs
  for (const [dz, dx, ry] of [[-0.16, -0.012, 0.3], [-0.155, 0.038, -0.2], [0.0, 0.0, 1.0]]) {
    addSphere(g, 0.047, eggMat, x - 0.02 + dx, yBase + 0.07, z + dz, {
      ws: 14,
      hs: 10,
      scale: [1.1, 0.86, 0.92],
      ry,
      hull: true,
      hullT: 0.01,
      cast: false,
    });
  }
  // col 2: konjac triangles
  for (const dz of [-0.155, -0.005]) {
    addCylB(g, 0.073, 0.073, 0.045, toon('#86807b', { emissiveMix: 0.24 }), x + 0.205, yBase + 0.066, z + dz, {
      radial: 3,
      ry: 0.35 + dz,
      hull: true,
      hullT: 0.011,
      cast: false,
    });
  }
  // row 1 col 0: chikuwa
  for (const dz of [-0.08, -0.035]) {
    addRod(g, [x - 0.28, yBase + 0.06, z + dz], [x - 0.16, yBase + 0.06, z + dz + 0.014], 0.032, toon('#dba15f', { emissiveMix: 0.3 }), {
      radial: 10,
      hull: true,
      hullT: 0.01,
    });
  }
  // row 1 col 1: tofu cubes & skewer
  for (const [dz, dx, ry] of [[-0.012, -0.022, 0.12], [-0.045, 0.035, -0.1]]) {
    addBoxB(g, 0.088, 0.07, 0.088, toon('#fff1cd', { emissiveMix: 0.32 }), x - 0.02 + dx, yBase + 0.03, z + 0.08 + dz, {
      ry,
      hull: true,
      hullT: 0.011,
    });
  }
  // row 1 col 2: kombu rolls
  for (const [dx, dz] of [[0.185, 0.08], [0.225, 0.12]]) {
    addCylB(g, 0.038, 0.04, 0.085, toon('#3d7052', { emissiveMix: 0.26 }), x + dx, yBase + 0.055, z + dz, {
      radial: 12,
      hull: true,
      hullT: 0.01,
    });
    addCylB(g, 0.026, 0.026, 0.008, toon('#183528', { emissiveMix: 0.15 }), x + dx, yBase + 0.14, z + dz, { radial: 12 });
  }
  // two wooden skewers poking out
  addRod(g, [x - 0.24, yBase + 0.09, z + 0.02], [x - 0.305, yBase + 0.35, z - 0.035], 0.009, toon('#e8c893', { emissiveMix: 0.26 }), { radial: 6 });
  addIco(g, 0.043, 0, toon('#ac6a3b', { emissiveMix: 0.34 }), x - 0.28, yBase + 0.285, z - 0.007, {
    scale: [1, 1.08, 1],
    hull: true,
    hullT: 0.01,
  });
  addRod(g, [x + 0.1, yBase + 0.09, z - 0.1], [x + 0.13, yBase + 0.34, z - 0.155], 0.009, toon('#e8c893', { emissiveMix: 0.26 }), { radial: 6 });
  addIco(g, 0.043, 0, toon('#c48144', { emissiveMix: 0.34 }), x + 0.114, yBase + 0.27, z - 0.128, {
    scale: [1, 0.92, 0.92],
    hull: true,
    hullT: 0.01,
  });
  // label card
  addPlane(g, 0.31, 0.143, glowTex(odenCardTexture(), 0.88), 2.115, CT + 0.29, z + potD / 2 + 0.045, { name: 'oden_price_card' });
  addPlane(g, 0.31, 0.143, glowTex(odenCardTexture(), 0.8), 2.115, CT + 0.29, z + potD / 2 + 0.04, { ry: Math.PI });
  addRod(g, [2.115, CT + 0.1, z + potD / 2 + 0.043], [2.115, CT + 0.365, z + potD / 2 + 0.043], 0.009, toon('#dabe8f'), { radial: 6 });
  // faint amber back glow
  addHalo(g, 0xffb65d, 1.0, x, CT + 0.26, z, { intensity: 0.2, opacity: 0.16 });
  handles.odeonPos = new THREE.Vector3(x, CT + 0.26, z);
  handles.steamEmitters.push({ x, y: CT + 0.265, z, rx: 0.25, rz: 0.2, count: 17, size: 0.26, rise: 0.82 });
}

/* ------------------------------------------------------------------ */
/*  POS register station                                               */
/* ------------------------------------------------------------------ */

function buildRegister(root, handles) {
  const g = new THREE.Group();
  g.name = 'register_station';
  root.add(g);
  const rnd = mulberry32(7771);
  // cash drawer base
  addRoundedB(g, 0.43, 0.115, 0.5, 0.03, toon('#1a2b3c', { emissiveMix: 0.15 }), 2.265, CT, -2.53, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: false,
    name: 'pos_drawer',
  });
  addBoxB(g, 0.37, 0.028, 0.45, toon('#2e4257', { emissiveMix: 0.17 }), 2.265, CT + 0.114, -2.53, {});
  addBoxB(g, 0.012, 0.055, 0.19, toon('#c3d1df', { emissiveMix: 0.24 }), 2.048, CT + 0.035, -2.53, {});
  // keypad
  addRoundedB(g, 0.19, 0.028, 0.25, 0.02, toon('#23364a', { emissiveMix: 0.15 }), 2.14, CT + 0.14, -2.38, {
    hull: true,
    hullT: 0.015,
  });
  const keyColors = ['#e8eef2', '#e8eef2', '#f2bf57', '#dfe6eb', '#dfe6eb', '#dfe6eb', '#ee7e67', '#c3d0da', '#c3d0da', '#c3d0da', '#57b8b0', '#57b8b0'];
  let ki = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      addBoxB(g, 0.04, 0.014, 0.032, toon(keyColors[ki++ % keyColors.length], { emissiveMix: 0.26 }), 2.09 + c * 0.05, CT + 0.166, -2.462 + r * 0.054, {});
    }
  }
  // receipt printer
  addRoundedB(g, 0.185, 0.135, 0.2, 0.025, toon('#e6dfcf', { emissiveMix: 0.24 }), 2.14, CT + 0.14, -2.7, {
    hull: true,
    hullT: 0.016,
    edges: true,
  });
  addBoxB(g, 0.115, 0.012, 0.022, toon('#1d3044'), 2.14, CT + 0.27, -2.7, {});
  addPlane(g, 0.115, 0.012, glowMat('#8ce3d6', 1.2), 2.14, CT + 0.283, -2.7, { rx: -Math.PI / 2 });
  // receipt paper curling up from the printer
  const receipt = addPlane(g, 0.1, 0.21, toon('#fff8e7', { emissiveMix: 0.3, side: THREE.DoubleSide }), 2.14, CT + 0.38, -2.72, {
    rx: -0.12,
    name: 'receipt_paper',
  });
  receipt.castShadow = false;
  // small printer indicator
  addSphere(g, 0.012, glowMat('#67f0bf', 2.0), 2.205, CT + 0.27, -2.615, { ws: 8, hs: 6 });
  // barcode scanner gun
  addRoundedB(g, 0.1, 0.05, 0.07, 0.025, toon('#1d2e40', { emissiveMix: 0.12 }), 2.135, CT + 0.142, -2.53, {
    hull: true,
    hullT: 0.014,
    ry: 0.4,
  });
  addRod(g, [2.13, CT + 0.15, -2.51], [2.12, CT + 0.2, -2.48], 0.022, toon('#27394d'), { radial: 8 });
  addSphere(g, 0.012, glowMat('#ff6b60', 1.6), 2.157, CT + 0.166, -2.505, { ws: 8, hs: 6 });
  // touch screen assembly
  const outer = new THREE.Group();
  outer.name = 'pos_screen';
  outer.position.set(2.445, CT + 0.325, -2.54);
  outer.rotation.order = 'YXZ';
  outer.rotation.set(-0.46, Math.PI / 2, 0);
  g.add(outer);
  addRoundedB(outer, 0.48, 0.36, 0.04, 0.022, toon('#152638', { emissiveMix: 0.12 }), 0, -0.18, 0, {
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: false,
  });
  const screenMat = glowTex(posScreenTexture(), 1.06);
  addPlane(outer, 0.425, 0.305, screenMat, 0, 0, 0.0215, { name: 'pos_display' });
  addRoundedB(outer, 0.12, 0.085, 0.03, 0.02, toon('#22384f', { emissiveMix: 0.14 }), -0.19, -0.042, -0.02, {});
  // stand
  addRod(g, [2.43, CT + 0.14, -2.55], [2.41, CT + 0.29, -2.55], 0.048, toon('#1e3043', { emissiveMix: 0.15 }), { radial: 10, hull: true, hullT: 0.016 });
  addRoundedB(g, 0.16, 0.045, 0.22, 0.025, toon('#1e3043', { emissiveMix: 0.15 }), 2.38, CT + 0.125, -2.55, {
    hull: true,
    hullT: 0.016,
  });
  // customer-facing small display with amber total (angled toward south-east customers)
  const cust = new THREE.Group();
  cust.position.set(2.07, CT + 0.31, -2.3);
  cust.rotation.order = 'YXZ';
  cust.rotation.set(-0.28, -1.05, 0);
  g.add(cust);
  addRoundedB(cust, 0.27, 0.135, 0.03, 0.022, toon('#16293b', { emissiveMix: 0.1 }), 0, -0.067, 0, {
    hull: true,
    hullT: 0.016,
  });
  const totalTex = makeCanvasTexture(384, 160, (ctx, w, h) => {
    ctx.fillStyle = '#102838';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6fd8cc';
    ctx.font = `700 32px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('合計  TOTAL', w / 2, 36);
    ctx.fillStyle = '#ffd467';
    ctx.font = `900 88px ${FONT_DISPLAY}`;
    ctx.fillText('¥670', w / 2, 108);
  });
  addPlane(cust, 0.235, 0.098, glowTex(totalTex, 0.96), 0, 0, 0.017, {});
  addRod(g, [2.1, CT + 0.13, -2.35], [2.08, CT + 0.27, -2.31], 0.022, toon('#263b50'), { radial: 8 });
  // register flag / mini acrylic sign
  addPlane(g, 0.205, 0.195, glowTex(registerSignTexture(), 0.88, { transparent: true, depthWrite: false }), 2.02, CT + 0.3, -2.12, {
    ry: -0.5,
    name: 'register_mini_sign',
  });
  addRod(g, [2.02, CT + 0.008, -2.12], [2.02, CT + 0.225, -2.12], 0.009, toon('#c8d4df'), { radial: 6 });
  // tip tray
  addRoundedB(g, 0.22, 0.025, 0.15, 0.025, toon('#c9a36b', { emissiveMix: 0.22 }), 2.16, CT + 0.012, -2.15, {
    hull: true,
    hullT: 0.014,
  });
  addBoxB(g, 0.16, 0.008, 0.1, toon('#f5e7c8', { emissiveMix: 0.25 }), 2.16, CT + 0.038, -2.15, {});
  // soft glow from screens
  addHalo(g, 0x69d7d3, 0.65, 2.46, CT + 0.36, -2.5, { intensity: 0.16, opacity: 0.15 });
  // bag rack / small spare rolls tucked behind
  for (let i = 0; i < 3; i++) {
    addCylB(g, 0.055, 0.055, 0.3, toon('#f1e8d6', { emissiveMix: 0.22 }), 2.78, CT + 0.01, -2.35 - i * 0.02, {
      rz: Math.PI / 2,
      radial: 12,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Hoshi Cafe coffee machine                                          */
/* ------------------------------------------------------------------ */

function buildCoffeeMachine(root, handles) {
  const g = new THREE.Group();
  g.name = 'hoshi_cafe_machine';
  root.add(g);
  const x = 2.445;
  const z = -3.13;
  const w = 0.5;
  const h = 0.69;
  const d = 0.43;
  // dark body
  addRoundedB(g, w, h, d, 0.055, toon('#1c2b3b', { emissiveMix: 0.14 }), x, CT, z, {
    hull: true,
    hullT: 0.026,
    edges: false,
    cast: false,
    name: 'cafe_machine_body',
  });
  addRoundedB(g, w + 0.035, 0.05, d + 0.035, 0.04, toon('#2c4055', { emissiveMix: 0.17 }), x, CT + h - 0.02, z, {
    hull: true,
    hullT: 0.02,
  });
  // face plate
  const frontMat = glowTex(coffeeFrontTexture(), 0.86);
  addPlane(g, w - 0.035, h - 0.06, frontMat, x, CT + h / 2 - 0.005, z + d / 2 + 0.006, {
    name: 'cafe_front_panel',
  });
  // cream side trim strips
  for (const sx of [-1, 1]) {
    addBoxB(g, 0.014, h - 0.09, 0.06, toon('#d5cab4', { emissiveMix: 0.22 }), x + sx * (w / 2 + 0.001), CT + 0.035, z + d / 2 - 0.045, {});
  }
  // physical buttons
  addRoundedB(g, 0.145, 0.05, 0.02, 0.012, toon('#f2e4cb', { emissiveMix: 0.28 }), 2.33, CT + 0.42, z + d / 2 + 0.014, {
    hull: true,
    hullT: 0.01,
  });
  addRoundedB(g, 0.17, 0.05, 0.02, 0.012, toon('#3fb5ba', { emissiveMix: 0.32 }), 2.59, CT + 0.42, z + d / 2 + 0.014, {
    hull: true,
    hullT: 0.01,
  });
  addSphere(g, 0.02, glowMat('#ffd06b', 2.2), 2.59, CT + 0.59, z + d / 2 + 0.018, { ws: 10, hs: 7 });
  // bean hoppers on top
  for (const sx of [-0.125, 0.125]) {
    addRoundedB(g, 0.19, 0.16, 0.25, 0.045, toon('#27384b', { emissiveMix: 0.15 }), x + sx, CT + h + 0.012, z - 0.055, {
      hull: true,
      hullT: 0.022,
      cast: false,
    });
    addBoxB(g, 0.12, 0.11, 0.012, toon('#775235', { emissiveMix: 0.2 }), x + sx, CT + h + 0.04, z + 0.075 + 0.002, {});
    addBoxB(g, 0.12, 0.025, 0.014, toon('#f0e4ce', { emissiveMix: 0.24 }), x + sx, CT + h + 0.11, z + 0.076, {});
  }
  // drip tray and grill
  addRoundedB(g, 0.36, 0.05, 0.15, 0.025, toon('#8195aa', { emissiveMix: 0.22 }), x, CT + 0.0, z + d / 2 + 0.07, {
    hull: true,
    hullT: 0.016,
    edges: true,
  });
  for (let i = 0; i < 7; i++) {
    addBoxB(g, 0.022, 0.012, 0.105, toon('#24384c', { emissiveMix: 0.1 }), x - 0.12 + i * 0.04, CT + 0.05, z + d / 2 + 0.07, {});
  }
  // twin nozzles
  for (const dx of [-0.045, 0.045]) {
    addRod(g, [x + dx, CT + 0.31, z + d / 2 + 0.005], [x + dx, CT + 0.31, z + d / 2 + 0.072], 0.021, toon('#c5d2df', { emissiveMix: 0.25 }), {
      rx: Math.PI / 2,
      radial: 8,
    });
    addCylB(g, 0.023, 0.016, 0.05, toon('#d9e3ec', { emissiveMix: 0.25 }), x + dx, CT + 0.263, z + d / 2 + 0.07, { radial: 8 });
  }
  // paper cup under the spout
  addCylB(g, 0.058, 0.043, 0.15, toon('#fff6e6', { emissiveMix: 0.3 }), x, CT + 0.054, z + d / 2 + 0.07, {
    radial: 16,
    hull: true,
    hullT: 0.012,
    cast: false,
  });
  addCylB(g, 0.0605, 0.057, 0.04, toon('#ef7361', { emissiveMix: 0.3 }), x, CT + 0.11, z + d / 2 + 0.07, { radial: 16 });
  addCylB(g, 0.062, 0.062, 0.018, toon('#f8eedb', { emissiveMix: 0.3 }), x, CT + 0.204, z + d / 2 + 0.07, { radial: 16 });
  // stacked spare cups
  for (let i = 0; i < 3; i++) {
    addCylB(g, 0.052, 0.038, 0.095, toon('#fff4e2', { emissiveMix: 0.28 }), 2.755, CT + 0.01 + i * 0.028, -2.9, {
      radial: 14,
      hull: i === 2,
      hullT: 0.01,
    });
  }
  // cup lid stack
  addCylB(g, 0.053, 0.053, 0.055, toon('#2b3e51', { emissiveMix: 0.16 }), 2.755, CT + 0.01, -2.78, { radial: 14 });
  // warm mini menu strip above machine
  addHalo(g, 0xffcd84, 0.8, x, CT + 0.27, z + d / 2 + 0.16, { intensity: 0.17, opacity: 0.18 });
  handles.steamEmitters.push({ x, y: CT + 0.225, z: z + d / 2 + 0.075, rx: 0.045, rz: 0.04, count: 6, size: 0.135, rise: 0.34 });
}

/* ------------------------------------------------------------------ */
/*  Hanging menu lightboxes                                            */
/* ------------------------------------------------------------------ */

function buildMenuBoards(root) {
  const y = 3.055;
  const z = -1.42;
  const defs = [
    ['karaage', 1.37],
    ['coffee', 1.94],
    ['oden', 2.51],
  ];
  for (const [kind, x] of defs) {
    addRoundedB(root, 0.54, 0.47, 0.06, 0.04, toon('#112538', { emissiveMix: 0.08 }), x, y - 0.235, z, {
      hull: true,
      hullT: 0.022,
      cast: false,
      name: 'menu_lightbox',
    });
    addPlane(root, 0.50, 0.43, glowTex(menuBoardTexture(kind), 0.99), x, y, z + 0.033, {
      name: `menu_${kind}`,
    });
    addPlane(root, 0.5, 0.43, glowTex(menuBoardTexture(kind), 0.62), x, y, z - 0.033, { ry: Math.PI });
    for (const sx of [-0.17, 0.17]) {
      addRod(root, [x + sx, y + 0.235, z], [x + sx, 3.55, z], 0.013, toon('#4a6079'), { radial: 6 });
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Staff door, lockers and back-wall clutter                          */
/* ------------------------------------------------------------------ */

function buildStaffDoor(root) {
  const dx = -0.75;
  const dz = -6.985;
  const doorW = 0.88;
  const doorH = 2.26;
  // frame
  const frameMat = toon('#142c41', { emissiveMix: 0.13 });
  addBoxB(root, 1.03, 0.09, 0.12, frameMat, dx, FL + doorH, dz, { hull: true, hullT: 0.02, edges: true });
  addBoxB(root, 0.07, doorH, 0.12, frameMat, dx - doorW / 2 - 0.036, FL, dz, { hull: true, hullT: 0.018, edges: true });
  addBoxB(root, 0.07, doorH, 0.12, frameMat, dx + doorW / 2 + 0.036, FL, dz, { hull: true, hullT: 0.018, edges: true });
  // door slab
  addRoundedB(root, doorW, doorH, 0.08, 0.04, toon('#265770', { emissiveMix: 0.2 }), dx, FL + 0.01, dz, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: false,
    name: 'staff_door',
  });
  // inset panel lines
  addBoxB(root, doorW - 0.18, 0.028, 0.018, toon('#16374e', { emissiveMix: 0.12 }), dx, FL + 0.46, dz + 0.045, {});
  addBoxB(root, doorW - 0.18, 0.022, 0.018, toon('#16374e', { emissiveMix: 0.12 }), dx, FL + 1.52, dz + 0.045, {});
  // kickplate
  addBoxB(root, doorW - 0.06, 0.2, 0.02, toon('#bdcbd8', { emissiveMix: 0.22 }), dx, FL + 0.03, dz + 0.049, { hull: true, hullT: 0.012 });
  for (let i = 0; i < 4; i++) {
    addSphere(root, 0.012, toon('#7f92a6'), dx - 0.32 + i * 0.21, FL + 0.13, dz + 0.063, { ws: 8, hs: 6 });
  }
  // porthole window
  const portY = FL + 1.29;
  addCylB(root, 0.148, 0.148, 0.03, glowMat('#ffdba6', 0.95), dx, portY - 0.015, dz + 0.05, { rx: Math.PI / 2, radial: 24 });
  addTorus(root, 0.155, 0.027, 8, 24, toon('#e0e7ec', { emissiveMix: 0.22 }), dx, portY + 0.035, dz + 0.057, { hull: true, hullT: 0.012 });
  addSphere(root, 0.02, glowMat('#fff0d0', 1.4), dx + 0.03, portY + 0.06, dz + 0.065, { ws: 8, hs: 6 });
  // sign plate
  addPlane(root, 0.68, 0.3, glowTex(staffDoorTexture(), 0.86), dx, FL + 1.82, dz + 0.047, {
    name: 'staff_only_sign',
  });
  addRoundedB(root, 0.72, 0.34, 0.018, 0.04, toon('#162d42', { emissiveMix: 0.08 }), dx, FL + 1.82 - 0.17, dz + 0.03, {
    hull: true,
    hullT: 0.014,
  });
  // stainless pull handle
  addRod(root, [dx + 0.345, FL + 0.95, dz + 0.105], [dx + 0.345, FL + 1.38, dz + 0.105], 0.024, toon('#d1dce6', { emissiveMix: 0.26 }), {
    radial: 8,
    hull: true,
    hullT: 0.012,
  });
  for (const yy of [FL + 1.0, FL + 1.33]) {
    addRod(root, [dx + 0.345, yy, dz + 0.105], [dx + 0.345, yy, dz + 0.055], 0.016, toon('#bac8d5'), { rx: Math.PI / 2, radial: 6 });
  }
  // hinges
  for (const yy of [FL + 0.32, FL + 1.2, FL + 2.0]) {
    addBoxB(root, 0.035, 0.12, 0.035, toon('#c5d1dc', { emissiveMix: 0.22 }), dx - doorW / 2 - 0.012, yy, dz + 0.055, {});
  }
  // warm roof for staff threshold
  addBoxB(root, 1.02, 0.025, 0.3, toon('#7a8b9f', { emissiveMix: 0.2 }), dx, FL, dz + 0.12, {});
}

function buildParcelLockers(root) {
  const x0 = 0.5;
  const x1 = 2.96;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const zBody = -6.79;
  const bodyD = 0.48;
  const bodyH = 1.78;
  const baseH = 0.11;
  const headH = 0.25;
  // base
  addBoxB(root, w + 0.02, baseH, bodyD + 0.02, toon('#143149', { emissiveMix: 0.16 }), cx, FL, zBody, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: false,
  });
  // body
  addBoxB(root, w, bodyH, bodyD, toon('#d6ccb9', { emissiveMix: 0.2 }), cx, FL + baseH, zBody, {
    hull: true,
    hullT: 0.026,
    edges: true,
    cast: false,
    name: 'parcel_locker_bank',
  });
  // top cap
  addRoundedB(root, w + 0.04, headH, bodyD + 0.04, 0.035, toon('#146d7b', { emissiveMix: 0.16 }), cx, FL + baseH + bodyH - 0.015, zBody, {
    hull: true,
    hullT: 0.022,
    cast: false,
  });
  addPlane(root, w - 0.14, 0.225, glowTex(lockerHeaderTexture(), 0.86), cx, FL + baseH + bodyH + 0.075, zBody + bodyD / 2 + 0.022, {
    name: 'locker_header',
  });
  // front grid of locker doors
  const cols = 5;
  const rows = 3;
  const gap = 0.035;
  const padX = 0.065;
  const padBottom = 0.08;
  const doorW = (w - padX * 2 - gap * (cols - 1)) / cols;
  const doorH = (bodyH - padBottom - 0.09 - gap * (rows - 1)) / rows;
  const frontZ = zBody + bodyD / 2 + 0.025;
  const accentDoors = new Set(['1-1', '3-2', '4-0', '2-2']);
  const warmDoors = new Set(['0-2', '4-1']);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + padX + doorW / 2 + c * (doorW + gap);
      const yb = FL + baseH + padBottom + r * (doorH + gap);
      const key = `${c}-${r}`;
      let col = '#e9dfcd';
      if (accentDoors.has(key)) col = '#2c9298';
      if (warmDoors.has(key)) col = '#e9a84d';
      addRoundedB(root, doorW, doorH, 0.045, 0.024, toon(col, { emissiveMix: 0.23 }), x, yb, frontZ, {
        hull: true,
        hullT: 0.014,
        edges: true,
        cast: false,
      });
      // dark inset screen plate
      const darkText = col === '#e9dfcd';
      addRoundedB(root, doorW * 0.58, 0.052, 0.018, 0.012, toon(darkText ? '#17344d' : '#f4ecd9', { emissiveMix: 0.2 }), x - doorW * 0.1, yb + doorH - 0.095, frontZ + 0.027, {});
      // tiny touchscreen
      addPlane(root, doorW * 0.26, 0.04, glowMat(darkText ? '#6ee1d8' : '#34495e', darkText ? 1.3 : 0.8), x + doorW * 0.25, yb + doorH - 0.1, frontZ + 0.03, {});
      // handle notch
      addBoxB(root, 0.024, 0.105, 0.022, toon('#456078', { emissiveMix: 0.2 }), x + doorW * 0.33, yb + 0.11, frontZ + 0.026, {});
      // number badge
      addSphere(root, 0.021, toon('#f2b64f', { emissiveMix: 0.32 }), x - doorW * 0.33, yb + 0.125, frontZ + 0.028, { ws: 10, hs: 7 });
    }
  }
  // delivery instructions plaque on the left
  const noteTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    roundRect(ctx, 6, 6, w - 12, h - 12, 26);
    ctx.fillStyle = '#efb64f';
    ctx.fill();
    ctx.strokeStyle = '#7b4a20';
    ctx.lineWidth = 8;
    roundRect(ctx, 16, 16, w - 32, h - 32, 20);
    ctx.stroke();
    fittedText(ctx, '荷物', 128, 86, 180, 72, FONT_JP, '900', { fill: '#59351a' });
    fittedText(ctx, '受取', 128, 160, 180, 72, FONT_JP, '900', { fill: '#59351a' });
    fittedText(ctx, 'PICK UP HERE', 128, 218, 208, 24, FONT_DISPLAY, '900', { fill: '#7b4a20' });
  });
  addPlane(root, 0.28, 0.28, glowTex(noteTex, 0.92), cx, FL + baseH + bodyH + 0.075, zBody + bodyD / 2 + 0.025, { ry: Math.PI, visible: false });
}

function drawStoreClock(canvas, hourDecimal) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f7efde';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c3c54';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1c3c54';
  ctx.font = `900 29px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(i), 128 + Math.cos(a) * 89, 128 + Math.sin(a) * 89);
  }
  const hh = ((hourDecimal % 12) + 12) % 12;
  const mins = (((hourDecimal % 1) + 1) % 1) * 60;
  ctx.strokeStyle = '#17344b';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  const ha = (hh / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(ha) * 52, 128 + Math.sin(ha) * 52);
  ctx.stroke();
  ctx.lineWidth = 6;
  const ma = (mins / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(ma) * 78, 128 + Math.sin(ma) * 78);
  ctx.stroke();
  ctx.fillStyle = '#e86455';
  ctx.beginPath();
  ctx.arc(128, 128, 9, 0, Math.PI * 2);
  ctx.fill();
}

function buildBackClutter(root, handles) {
  // fire extinguisher near staff door
  const ex = -0.075;
  const ez = -6.82;
  addCylB(root, 0.078, 0.082, 0.4, toon('#d64840', { emissiveMix: 0.25 }), ex, FL, ez, {
    radial: 16,
    hull: true,
    hullT: 0.018,
    cast: false,
  });
  addCylB(root, 0.026, 0.04, 0.07, toon('#2b394b'), ex, FL + 0.4, ez, { radial: 12, hull: true, hullT: 0.012 });
  addBoxB(root, 0.11, 0.028, 0.035, toon('#2b394b'), ex, FL + 0.462, ez + 0.025, {});
  addRod(root, [ex + 0.03, FL + 0.44, ez + 0.055], [ex + 0.09, FL + 0.38, ez + 0.075], 0.016, toon('#1b2c3e'), { radial: 8 });
  addPlane(root, 0.13, 0.16, new THREE.MeshBasicMaterial({ color: 0xffe8bb, toneMapped: true }), ex, FL + 0.25, ez + 0.083, { name: 'extinguisher_label' });
  addBoxB(root, 0.09, 0.025, 0.013, toon('#ee6a5a', { emissiveMix: 0.32 }), ex, FL + 0.27, ez + 0.086, {});
  // mop bucket tucked in the corner
  addCylB(root, 0.18, 0.145, 0.31, toon('#e8b44d', { emissiveMix: 0.22 }), 0.36, FL, -6.84, {
    radial: 16,
    hull: true,
    hullT: 0.02,
    cast: false,
  });
  addCylB(root, 0.192, 0.192, 0.036, toon('#d19a35', { emissiveMix: 0.2 }), 0.36, FL + 0.292, -6.84, { radial: 16 });
  addRod(root, [0.36, FL + 0.2, -6.84], [0.55, FL + 1.2, -6.72], 0.02, toon('#b98b5b', { emissiveMix: 0.18 }), { radial: 8 });
  // wall clock above the staff door
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 256;
  clockCanvas.height = 256;
  drawStoreClock(clockCanvas, 23.7);
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  clockTex.generateMipmaps = false;
  clockTex.minFilter = THREE.LinearFilter;
  clockTex.magFilter = THREE.LinearFilter;
  clockTex.needsUpdate = true;
  handles.setClock = (hour) => {
    drawStoreClock(clockCanvas, hour);
    clockTex.needsUpdate = true;
  };
  addCylB(root, 0.235, 0.235, 0.045, toon('#19364f', { emissiveMix: 0.15 }), -0.75, FL + 2.55, -7.008, {
    rx: Math.PI / 2,
    radial: 28,
    hull: true,
    hullT: 0.016,
  });
  addPlane(root, 0.43, 0.43, glowTex(clockTex, 0.86, { transparent: true, depthWrite: false }), -0.75, FL + 2.55, -6.96, {
    name: 'wall_clock_live',
  });
}

/* ------------------------------------------------------------------ */
/*  Entrance extras                                                    */
/* ------------------------------------------------------------------ */

function buildEntranceExtras(root) {
  // nested shopping baskets just inside the right side of the doors
  for (let i = 0; i < 5; i++) {
    const col = i % 2 === 0 ? '#1b8e96' : '#1a7784';
    addRoundedB(root, 0.48 - i * 0.008, 0.1, 0.34 - i * 0.006, 0.035, toon(col, { emissiveMix: 0.22 }), 0.26, FL + 0.012 + i * 0.065, -0.35, {
      hull: i === 0 || i === 4,
      hullT: 0.018,
      cast: false,
      name: 'shopping_basket_stack',
    });
  }
  addTorus(root, 0.16, 0.022, 8, 16, toon('#263b4e', { emissiveMix: 0.12 }), 0.26, FL + 0.42, -0.35, {
    arc: Math.PI,
    rz: 0.12,
  });
  // little "basket" coral tag
  const tag = makeCanvasTexture(256, 128, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fillStyle = '#ee6d5d';
    ctx.fill();
    fittedText(ctx, 'カゴ', 128, 52, 170, 62, FONT_JP, '900', { fill: '#fff4df' });
    fittedText(ctx, 'BASKET', 128, 97, 170, 27, FONT_DISPLAY, '900', { fill: '#ffe4af' });
  });
  addPlane(root, 0.26, 0.13, glowTex(tag, 0.96), 0.26, FL + 0.3, -0.16, {});
  // umbrella bag stand on the left of the door
  addCylB(root, 0.09, 0.11, 0.38, toon('#2b9ba0', { emissiveMix: 0.22 }), -1.73, FL + 0.02, -0.2, {
    radial: 14,
    hull: true,
    hullT: 0.016,
    cast: false,
  });
  addCylB(root, 0.024, 0.024, 0.72, toon('#bfcbd8', { emissiveMix: 0.22 }), -1.73, FL + 0.1, -0.2, { radial: 8 });
  addRod(root, [-1.73, FL + 0.8, -0.2], [-1.48, FL + 1.04, -0.2], 0.022, toon('#bfcbd8'), { radial: 8 });
  addPlane(root, 0.22, 0.11, glowTex(tag, 0.9), -1.56, FL + 0.98, -0.17, {});
  // floor queue sticker near the counter
  const stickTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(240,101,86,0.9)';
    ctx.beginPath();
    ctx.arc(128, 128, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,225,0.9)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.stroke();
    fittedText(ctx, 'こちらで', 128, 92, 180, 39, FONT_JP, '900', { fill: '#fff5df' });
    fittedText(ctx, 'お待ちください', 128, 140, 186, 30, FONT_JP, '900', { fill: '#fff5df' });
    fittedText(ctx, 'PLEASE WAIT HERE', 128, 186, 194, 18, FONT_DISPLAY, '900', { fill: '#ffe5ae' });
  });
  addPlane(root, 0.52, 0.52, glowTex(stickTex, 0.93, { transparent: true, depthWrite: false }), 1.32, FL + 0.012, -1.74, {
    rx: -Math.PI / 2,
    rz: 0.1,
    name: 'queue_floor_sticker',
    receive: false,
  });
  // floor sticker by entrance
  const welcomeTex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundRect(ctx, 6, 16, w - 12, h - 32, 36);
    ctx.fillStyle = 'rgba(20,70,88,0.8)';
    ctx.fill();
    fittedText(ctx, 'WELCOME  ·  ほしマートへようこそ', 256, 66, 466, 36, FONT_JP, '900', { fill: '#fff1d7' });
  });
  addPlane(root, 1.25, 0.31, glowTex(welcomeTex, 0.92, { transparent: true, depthWrite: false }), -0.9, FL + 0.014, -0.03, {
    rx: -Math.PI / 2,
    name: 'entrance_welcome_strip',
    receive: false,
  });
}

/* ------------------------------------------------------------------ */
/*  Magazine & comic rack along the front-left window                  */
/* ------------------------------------------------------------------ */

const MAGAZINES = [
  { title: '週刊ほし', sub: '雨の日の過ごし方', bg: '#1e8793', accent: '#ffd15c', fg: '#fff7e6', pattern: 'dots', tag: '特集' },
  { title: 'MANGA KING', sub: '新連載 大集合!!', bg: '#e95d4e', accent: '#ffd14f', fg: '#fff8e9', pattern: 'burst', tag: '新連載' },
  { title: '旅とごはん', sub: '京都 小さな冬旅', bg: '#ece2c9', accent: '#3b8b76', fg: '#1d3a45', pattern: 'mountain', tag: '冬号' },
  { title: 'CAR STYLE', sub: '夜を走る、相棒。', bg: '#172d4e', accent: '#43c7d2', fg: '#f4f7ff', pattern: 'car', tag: 'NEW' },
  { title: 'Lily', sub: '雨の日コーデ', bg: '#ef95a6', accent: '#fff0df', fg: '#fffaf0', pattern: 'coat', tag: '12月号' },
  { title: 'GAME ARCADIA', sub: '最新ゲーム特集', bg: '#2b2458', accent: '#4fe1d2', fg: '#f4f1ff', pattern: 'pixels', tag: '攻略' },
  { title: '暮らしと猫', sub: '冬支度と小さな幸せ', bg: '#f5e5c6', accent: '#cb7a52', fg: '#3f3932', pattern: 'cat', tag: '保存版' },
  { title: 'MUSIC BEAT', sub: '夜更けのプレイリスト', bg: '#1a1c26', accent: '#f4bf4b', fg: '#fcf5df', pattern: 'vinyl', tag: 'INTERVIEW' },
];

function magazineCoverTexture(index) {
  const cfg = MAGAZINES[index % MAGAZINES.length];
  return makeCanvasTexture(240, 320, (ctx, w, h) => {
    ctx.fillStyle = cfg.bg;
    ctx.fillRect(0, 0, w, h);
    // subtle top gloss
    const gloss = ctx.createLinearGradient(0, 0, 0, 100);
    gloss.addColorStop(0, 'rgba(255,255,255,0.18)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, 100);

    // main cover artwork in the middle area
    ctx.save();
    ctx.translate(w / 2, 178);
    if (cfg.pattern === 'dots') {
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d9';
      drawStar(ctx, 0, 0, 42, 19);
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      drawStar(ctx, 0, 0, 22, 10);
      ctx.fill();
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.32)' : 'rgba(255,209,92,0.55)';
        ctx.beginPath();
        ctx.arc(-76 + (i * 37) % 150, -62 + (i * 53) % 125, 5 + (i % 3) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.pattern === 'burst') {
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const r = i % 2 === 0 ? 82 : 55;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff8e9';
      roundRect(ctx, -56, -36, 112, 72, 14);
      ctx.fill();
      fittedText(ctx, '大集合', 0, 0, 88, 32, FONT_JP, '900', { fill: '#b93d32' });
      ctx.fillStyle = '#172f49';
      ctx.fillRect(-70, 56, 140, 8);
    } else if (cfg.pattern === 'mountain') {
      ctx.fillStyle = '#f7f0de';
      ctx.beginPath();
      ctx.arc(42, -20, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#88b9ac';
      ctx.beginPath();
      ctx.moveTo(-100, 76);
      ctx.lineTo(-28, -12);
      ctx.lineTo(20, 34);
      ctx.lineTo(54, 6);
      ctx.lineTo(102, 76);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3f8676';
      ctx.beginPath();
      ctx.moveTo(-100, 82);
      ctx.lineTo(-42, 26);
      ctx.lineTo(10, 62);
      ctx.lineTo(102, 82);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e7bf8c';
      roundRect(ctx, -46, 50, 92, 12, 6);
      ctx.fill();
    } else if (cfg.pattern === 'car') {
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(-28, -34, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(10,22,50,0.62)';
      ctx.fillRect(-105, 22, 210, 56);
      ctx.fillStyle = '#eef5ff';
      ctx.beginPath();
      ctx.moveTo(-78, 38);
      ctx.lineTo(-48, 6);
      ctx.lineTo(28, 4);
      ctx.lineTo(62, 28);
      ctx.lineTo(90, 36);
      ctx.lineTo(88, 62);
      ctx.lineTo(-80, 62);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1f3d65';
      ctx.beginPath();
      ctx.moveTo(-42, 14);
      ctx.lineTo(22, 12);
      ctx.lineTo(46, 32);
      ctx.lineTo(-58, 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8564f';
      ctx.beginPath();
      ctx.arc(-54, 62, 14, 0, Math.PI * 2);
      ctx.arc(58, 62, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd066';
      ctx.fillRect(-80, 46, 22, 8);
    } else if (cfg.pattern === 'coat') {
      ctx.fillStyle = '#fff3e5';
      ctx.beginPath();
      ctx.arc(0, -64, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe3c7';
      ctx.beginPath();
      ctx.arc(0, -62, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e6a23d';
      ctx.beginPath();
      ctx.moveTo(-34, -32);
      ctx.lineTo(34, -32);
      ctx.lineTo(60, 76);
      ctx.lineTo(-60, 76);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c5842c';
      ctx.fillRect(-6, -32, 12, 108);
      ctx.fillStyle = '#fff3e5';
      ctx.beginPath();
      ctx.arc(0, -5, 5, 0, Math.PI * 2);
      ctx.arc(0, 25, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3c8d8e';
      ctx.fillRect(-86, -2, 22, 14);
      ctx.fillRect(64, -2, 22, 14);
    } else if (cfg.pattern === 'pixels') {
      const blocks = [
        [-60, -56, '#4fe1d2', 30],
        [-20, -70, '#ffd15c', 24],
        [22, -48, '#f07baf', 36],
        [52, -12, '#4fe1d2', 28],
        [-78, 4, '#f07baf', 26],
        [-38, -18, '#ffd15c', 38],
        [-8, 28, '#57a4eb', 40],
        [44, 44, '#ffd15c', 22],
        [-68, 50, '#4fe1d2', 20],
      ];
      for (const [bx, by, c, s] of blocks) {
        ctx.fillStyle = c;
        ctx.fillRect(bx, by, s, s);
        ctx.fillStyle = 'rgba(20,16,52,0.38)';
        ctx.fillRect(bx + s * 0.64, by, s * 0.36, s);
        ctx.fillRect(bx, by + s * 0.64, s, s * 0.36);
      }
      ctx.fillStyle = '#f4f1ff';
      ctx.font = `900 22px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('PLAY!', 0, 78);
    } else if (cfg.pattern === 'cat') {
      ctx.fillStyle = '#d69467';
      ctx.beginPath();
      ctx.ellipse(0, 28, 60, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -32, 48, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-42, -56);
      ctx.lineTo(-32, -98);
      ctx.lineTo(-8, -68);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(42, -56);
      ctx.lineTo(32, -98);
      ctx.lineTo(8, -68);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3df';
      ctx.beginPath();
      ctx.ellipse(0, -16, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#48382f';
      ctx.beginPath();
      ctx.arc(-18, -42, 5, 0, Math.PI * 2);
      ctx.arc(18, -42, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d48282';
      ctx.beginPath();
      ctx.arc(0, -25, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#48382f';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-38, -22);
      ctx.lineTo(-74, -30);
      ctx.moveTo(38, -22);
      ctx.lineTo(74, -30);
      ctx.stroke();
      ctx.fillStyle = '#f5e5c6';
      ctx.beginPath();
      ctx.arc(56, 60, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cb7a52';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(56, 60, 22, 0.4, Math.PI * 1.75);
      ctx.stroke();
    } else {
      // vinyl record
      ctx.fillStyle = '#0a0b12';
      ctx.beginPath();
      ctx.arc(0, 0, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244,191,75,0.34)';
      ctx.lineWidth = 2;
      for (const r of [66, 56, 46]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1c26';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(76, -44);
      ctx.lineTo(102, -70);
      ctx.lineTo(102, -44);
      ctx.stroke();
    }
    ctx.restore();

    // masthead
    ctx.fillStyle = cfg.fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = cfg.title;
    let size = 43;
    ctx.font = `900 ${size}px ${/[^\x00-\x7f]/.test(title) ? FONT_JP : FONT_DISPLAY}`;
    const mw = ctx.measureText(title).width;
    if (mw > w - 26) {
      size = Math.floor((size * (w - 26)) / mw);
      ctx.font = `900 ${size}px ${/[^\x00-\x7f]/.test(title) ? FONT_JP : FONT_DISPLAY}`;
    }
    ctx.fillText(title, 14, 42);
    // masthead underline & tag pill
    ctx.fillStyle = cfg.accent;
    ctx.fillRect(14, 70, w - 28, 5);
    roundRect(ctx, 14, 84, 82, 27, 12);
    ctx.fillStyle = cfg.accent;
    ctx.fill();
    fittedText(ctx, cfg.tag, 55, 98, 68, 18, FONT_JP, '900', { fill: cfg.bg === '#1a1c26' ? '#1a1c26' : cfg.fg === '#1d3a45' ? '#fff7e6' : '#1b3148' });
    // cover line
    ctx.fillStyle = cfg.fg;
    ctx.font = `700 18px ${FONT_JP}`;
    ctx.fillText(cfg.sub, 14, 286);
    // barcode
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w - 58, h - 34, 44, 22);
    ctx.fillStyle = '#152132';
    for (let i = 0; i < 11; i++) {
      if (i % 3 !== 1) ctx.fillRect(w - 55 + i * 3.6, h - 31, i % 2 ? 2 : 1.3, 16);
    }
    // clean paper border
    ctx.strokeStyle = 'rgba(10,20,35,0.3)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
}

function buildMagazineRack(root) {
  const cx = -4.58;
  const baseZ = -0.34;
  const rackW = 1.64;
  const navy = '#153d54';
  const teal = '#1d7883';
  const shelfMat = toon('#e9e0cb', { emissiveMix: 0.23 });
  // base plinth
  addRoundedB(root, rackW + 0.06, 0.14, 0.45, 0.045, toon(navy, { emissiveMix: 0.18 }), cx, FL, baseZ, {
    hull: true,
    hullT: 0.024,
    cast: false,
  });
  // back panel & cheeks
  addBoxB(root, rackW, 1.06, 0.055, toon('#20465d', { emissiveMix: 0.2 }), cx, FL + 0.1, -0.545, {});
  for (const sx of [-1, 1]) {
    addBoxB(root, 0.06, 1.12, 0.42, toon(teal, { emissiveMix: 0.22 }), cx + sx * (rackW / 2 + 0.015), FL + 0.07, baseZ - 0.01, {
      hull: true,
      hullT: 0.018,
      edges: true,
    });
  }
  addRoundedB(root, rackW + 0.12, 0.062, 0.49, 0.035, toon(navy, { emissiveMix: 0.18 }), cx, FL + 1.12, baseZ - 0.015, {
    hull: true,
    hullT: 0.02,
  });
  addBoxB(root, rackW - 0.08, 0.026, 0.03, glowMat('#ffedc8', 1.45), cx, FL + 1.105, -0.13, {});
  // shelf tiers with magazines
  const tiers = [FL + 0.15, FL + 0.47, FL + 0.79];
  const cols = 6;
  const rowStart = cx - 0.65;
  const step = 0.26;
  let mi = 0;
  tiers.forEach((sy, tier) => {
    addBoxB(root, rackW - 0.09, 0.036, 0.28, shelfMat, cx, sy, -0.285, {});
    // front retaining rail
    addBoxB(root, rackW - 0.06, 0.06, 0.032, toon(tier === 1 ? '#ee705d' : '#f1c05a', { emissiveMix: 0.24 }), cx, sy + 0.006, -0.128, {});
    for (let i = 0; i < cols; i++) {
      const x = rowStart + i * step;
      const tex = magazineCoverTexture((mi + tier * 2) % MAGAZINES.length);
      const cover = addPlane(root, 0.235, 0.31, glowTex(tex, 0.89), x, sy + 0.034 + 0.153, -0.235, {
        rx: -0.17,
        name: 'magazine_cover',
        receive: false,
      });
      cover.castShadow = false;
      mi++;
    }
  });
  // hanging header sign
  const headerTex = makeCanvasTexture(768, 128, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 22);
    ctx.fillStyle = '#12364e';
    ctx.fill();
    ctx.strokeStyle = '#f1c66b';
    ctx.lineWidth = 7;
    roundRect(ctx, 9, 9, w - 18, h - 18, 16);
    ctx.stroke();
    ctx.fillStyle = '#f1c66b';
    drawStar(ctx, 62, 64, 27, 12);
    ctx.fill();
    ctx.fillStyle = '#fff3da';
    ctx.font = `900 53px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('雑誌・コミック', 108, 65);
    ctx.fillStyle = '#ef8a72';
    ctx.font = `900 29px ${FONT_DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.fillText('MAGAZINES', 730, 66);
  });
  addRoundedB(root, 1.28, 0.22, 0.045, 0.045, toon('#102a3e', { emissiveMix: 0.1 }), cx, FL + 1.2, -0.135, {
    hull: true,
    hullT: 0.018,
  });
  addPlane(root, 1.22, 0.197, glowTex(headerTex, 0.95), cx, FL + 1.305, -0.108, { name: 'magazine_rack_header' });
  // small folded newspaper stack on the shelf end
  addRoundedB(root, 0.24, 0.055, 0.18, 0.02, toon('#f0e8d8', { emissiveMix: 0.24 }), -3.78, FL + 0.82, -0.26, {
    ry: 0.16,
    hull: true,
    hullT: 0.014,
  });
  addBoxB(root, 0.2, 0.012, 0.05, toon('#2e72a4', { emissiveMix: 0.24 }), -3.78, FL + 0.878, -0.26, { ry: 0.16 });
}

/* ------------------------------------------------------------------ */
/*  Public builder                                                     */
/* ------------------------------------------------------------------ */

export function buildFittings(root, handles) {
  buildCounter(root, handles);
  buildSnackWarmer(root, handles);
  buildOden(root, handles);
  buildRegister(root, handles);
  buildCoffeeMachine(root, handles);
  buildMenuBoards(root);
  buildStaffDoor(root);
  buildParcelLockers(root);
  buildBackClutter(root, handles);
  buildEntranceExtras(root);
  buildMagazineRack(root);
  return handles;
}
