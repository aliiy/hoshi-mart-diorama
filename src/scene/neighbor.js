import {
  THREE,
  toon,
  glowMat,
  glowTex,
  addBoxB,
  addCylB,
  addSphere,
  addRoundedB,
  addIco,
  addPlane,
  addRod,
  addTube,
  addHalo,
  addLight,
  makeCanvasTexture,
  roundRect,
  fittedText,
  FONT_JP,
  mulberry32,
} from './core.js';
import { addACUnit } from './props_market.js';
import { addPotPlant, addPlanterBox } from './props_nature.js';

const GROUND = 0.16;
const HX0 = -11.12;
const HX1 = -8.7;
const HZ0 = -11.12;
const HZ1 = -5.62;
const HXC = (HX0 + HX1) / 2;
const HZC = (HZ0 + HZ1) / 2;
const WALL_B = 0.42;
const WALL_T = 4.6;
const EAVE_Y = 4.72;
const RIDGE_Y = 5.83;

function houseWindowTexture({ warm = true, curtain = '#f3d9b0', variant = 'living' }) {
  return makeCanvasTexture(512, 384, (ctx, w, h) => {
    if (warm) {
      const g = ctx.createRadialGradient(w * 0.48, h * 0.42, 20, w * 0.5, h * 0.5, w * 0.68);
      g.addColorStop(0, '#fff0c4');
      g.addColorStop(0.4, '#ffd188');
      g.addColorStop(1, '#d4834e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // warm ceiling glow
      const cg = ctx.createLinearGradient(0, 0, 0, 90);
      cg.addColorStop(0, 'rgba(255,247,220,0.75)');
      cg.addColorStop(1, 'rgba(255,247,220,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, w, 90);
      // room interior hints
      if (variant === 'living') {
        // hanging pendant lamp
        ctx.strokeStyle = 'rgba(106,65,40,0.62)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(w * 0.52, 0);
        ctx.lineTo(w * 0.52, 70);
        ctx.stroke();
        ctx.fillStyle = '#9a5c35';
        ctx.beginPath();
        ctx.moveTo(w * 0.52 - 42, 98);
        ctx.quadraticCurveTo(w * 0.52, 56, w * 0.52 + 42, 98);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff6d8';
        ctx.beginPath();
        ctx.ellipse(w * 0.52, 102, 17, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        // shelf silhouette
        ctx.fillStyle = 'rgba(92,57,42,0.45)';
        ctx.fillRect(w * 0.15, h * 0.48, w * 0.2, 8);
        ctx.fillRect(w * 0.73, h * 0.4, w * 0.14, 7);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = ['#a76743', '#718a71', '#c18857', '#7d5d75'][i];
          ctx.fillRect(w * 0.165 + i * 22, h * 0.48 - 44, 14, 44);
        }
        // chair back
        ctx.fillStyle = 'rgba(102,62,40,0.52)';
        roundRect(ctx, w * 0.56, h * 0.63, 82, 90, 18);
        ctx.fill();
        ctx.fillStyle = 'rgba(238,191,135,0.45)';
        roundRect(ctx, w * 0.58, h * 0.66, 56, 50, 12);
        ctx.fill();
      } else {
        // bedroom curtain partly drawn
        ctx.fillStyle = 'rgba(255,245,214,0.38)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(118,74,52,0.38)';
        ctx.fillRect(w * 0.06, h * 0.05, w * 0.28, h * 0.9);
        ctx.fillStyle = 'rgba(255,238,194,0.42)';
        for (let i = 0; i < 5; i++) ctx.fillRect(w * 0.08 + i * 26, h * 0.07, 8, h * 0.86);
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1c2f50');
      g.addColorStop(0.55, '#14223d');
      g.addColorStop(1, '#0e1830');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // faint reflected street glow
      const rg = ctx.createRadialGradient(w * 0.32, h * 0.6, 0, w * 0.32, h * 0.6, w * 0.55);
      rg.addColorStop(0, 'rgba(102,164,222,0.26)');
      rg.addColorStop(1, 'rgba(102,164,222,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    // curtains for warm rooms (drawn over the interior)
    if (warm) {
      const curtainW = variant === 'living' ? w * 0.17 : w * 0.24;
      const drawCurtain = (x0, dir) => {
        const cg = ctx.createLinearGradient(x0, 0, x0 + dir * curtainW, 0);
        cg.addColorStop(0, curtain);
        cg.addColorStop(0.5, 'rgba(255,244,215,0.65)');
        cg.addColorStop(1, curtain);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + dir * curtainW, 0);
        ctx.quadraticCurveTo(x0 + dir * curtainW * 1.08, h * 0.55, x0 + dir * curtainW * 0.72, h * 0.92);
        ctx.lineTo(x0 + dir * curtainW * 0.1, h * 0.92);
        ctx.quadraticCurveTo(x0 + dir * curtainW * 0.3, h * 0.45, x0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(104,65,40,0.24)';
        ctx.lineWidth = 4;
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(x0 + dir * curtainW * i * 0.22, 0);
          ctx.quadraticCurveTo(x0 + dir * curtainW * i * 0.3, h * 0.45, x0 + dir * curtainW * i * 0.21, h * 0.9);
          ctx.stroke();
        }
      };
      drawCurtain(0, 1);
      drawCurtain(w, -1);
      // curtain rod
      ctx.fillStyle = 'rgba(71,47,35,0.75)';
      ctx.fillRect(0, 0, w, 9);
    } else {
      // closed dark curtains
      ctx.fillStyle = 'rgba(50,77,112,0.82)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(110,146,184,0.23)';
      ctx.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(32 + i * 62, 0);
        ctx.quadraticCurveTo(24 + i * 62, h * 0.5, 40 + i * 62, h);
        ctx.stroke();
      }
    }
    // window cross mullions
    ctx.fillStyle = '#1a2b40';
    ctx.fillRect(w / 2 - 9, 0, 18, h);
    ctx.fillRect(0, h * 0.47 - 7, w, 14);
    // rain beads on glass
    const rnd = mulberry32(warm ? 123 : 77);
    for (let i = 0; i < 34; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 1.5 + rnd() * 4.5;
      ctx.fillStyle = `rgba(231,247,255,${0.2 + rnd() * 0.33})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.68, r, 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (rnd() > 0.65) {
        ctx.strokeStyle = `rgba(231,247,255,${0.16 + rnd() * 0.16})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + (rnd() - 0.5) * 10, y - 24 - rnd() * 40);
        ctx.stroke();
      }
    }
    // glass sheen
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(190,227,255,0.2)');
    sheen.addColorStop(0.25, 'rgba(190,227,255,0)');
    sheen.addColorStop(0.75, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,221,187,0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });
}

function windowFrameEast(root, planeX, zc, yc, w, h, tex, intensity, opts = {}) {
  const zW = w + 0.2;
  const hW = h + 0.2;
  const frame = toon('#22374f', { emissiveMix: 0.12 });
  const trim = toon('#9aa8b8', { emissiveMix: 0.16 });
  // glowing pane
  addPlane(root, w, h, glowTex(tex, intensity), planeX, yc, zc, { ry: Math.PI / 2, name: 'neighbor_window' });
  // outer frame (built from boxes embedded in the wall face)
  addBoxB(root, 0.1, 0.1, zW + 0.12, frame, planeX + 0.015, yc + h / 2 + 0.02, zc, { hull: true, hullT: 0.022, edges: true, cast: false });
  addBoxB(root, 0.16, 0.09, zW + 0.2, trim, planeX + 0.035, yc - h / 2 - 0.07, zc, { hull: true, hullT: 0.022, edges: true, cast: true });
  for (const sz of [-1, 1]) {
    addBoxB(root, 0.1, hW + 0.05, 0.1, frame, planeX + 0.012, yc - h / 2 - 0.07, zc + sz * (w / 2 + 0.055), { hull: true, hullT: 0.02, edges: true, cast: false });
  }
  // physical centre bar
  addBoxB(root, 0.045, h + 0.05, 0.055, frame, planeX + 0.065, yc - h / 2, zc, { hull: true, hullT: 0.012 });
  // lintel / little hood
  addBoxB(root, 0.2, 0.075, zW + 0.22, toon('#394b66', { emissiveMix: 0.1 }), planeX + 0.055, yc + h / 2 + 0.11, zc, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: true,
  });
  if (opts.bars) {
    for (let i = 0; i < 4; i++) {
      addRod(root, [planeX + 0.09, yc - h / 2 + 0.12 + i * (h - 0.2) / 3, zc - w / 2 - 0.02], [planeX + 0.09, yc - h / 2 + 0.12 + i * (h - 0.2) / 3, zc + w / 2 + 0.02], 0.022, toon('#bdcad6', { emissiveMix: 0.22 }), { radial: 7, hull: true, hullT: 0.012 });
    }
  }
  if (opts.flowerBox) {
    addPlanterBox(root, {
      x: planeX + 0.13,
      z: zc,
      ry: Math.PI / 2,
      w: w * 1.06,
      d: 0.24,
      groundY: yc - h / 2 - 0.12,
      color: '#274c5c',
      plants: 3,
      flowers: ['#ffbb68', '#ffe17d'],
    });
  }
}

function windowFrameSouth(root, xc, planeZ, yc, w, h, tex, intensity, opts = {}) {
  const frame = toon('#22374f', { emissiveMix: 0.12 });
  const trim = toon('#9aa8b8', { emissiveMix: 0.16 });
  addPlane(root, w, h, glowTex(tex, intensity), xc, yc, planeZ, { name: 'neighbor_window' });
  addBoxB(root, w + 0.22, 0.1, 0.12, frame, xc, yc + h / 2 + 0.02, planeZ + 0.012, { hull: true, hullT: 0.022, edges: true });
  addBoxB(root, w + 0.28, 0.095, 0.18, trim, xc, yc - h / 2 - 0.075, planeZ + 0.04, { hull: true, hullT: 0.022, edges: true, cast: true });
  for (const sx of [-1, 1]) {
    addBoxB(root, 0.105, h + 0.05, 0.12, frame, xc + sx * (w / 2 + 0.06), yc - h / 2 - 0.075, planeZ + 0.012, { hull: true, hullT: 0.022, edges: true });
  }
  addBoxB(root, 0.055, h + 0.05, 0.055, frame, xc, yc - h / 2, planeZ + 0.065, { hull: true, hullT: 0.012 });
  addBoxB(root, w + 0.32, 0.08, 0.24, toon('#394b66', { emissiveMix: 0.1 }), xc, yc + h / 2 + 0.115, planeZ + 0.055, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  if (opts.flowerBox) {
    addPlanterBox(root, {
      x: xc,
      z: planeZ + 0.19,
      w: w * 1.04,
      d: 0.24,
      groundY: yc - h / 2 - 0.12,
      color: '#274c5c',
      plants: 3,
      flowers: ['#ffb073', '#ffdf85'],
    });
  }
}

function gableGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.22, EAVE_Y - 0.04);
  shape.lineTo(1.22, EAVE_Y - 0.04);
  shape.lineTo(0, RIDGE_Y - 0.02);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 1 });
}

export function buildNeighborHouse(scene) {
  const root = new THREE.Group();
  root.name = 'neighbor_house';
  scene.add(root);
  const W = HX1 - HX0;
  const D = HZ1 - HZ0;

  // foundation & main volume
  addBoxB(root, W + 0.12, 0.26, D + 0.12, toon('#4b5e78', { emissiveMix: 0.12 }), HXC, GROUND, HZC, {
    hull: true,
    hullT: 0.03,
    edges: true,
    cast: true,
    name: 'neighbor_foundation',
  });
  addBoxB(root, W, WALL_T - WALL_B, D, toon('#6c7c96', { emissiveMix: 0.13 }), HXC, WALL_B, HZC, {
    hull: true,
    hullT: 0.035,
    edges: true,
    cast: true,
    name: 'neighbor_walls',
  });
  // dark lower band
  addBoxB(root, W + 0.035, 0.98, D + 0.035, toon('#4d607b', { emissiveMix: 0.12 }), HXC, GROUND + 0.26, HZC, {
    hull: false,
  });
  // storey separator trim
  addBoxB(root, W + 0.05, 0.11, D + 0.05, toon('#3c4f6b', { emissiveMix: 0.1 }), HXC, 2.55, HZC, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  // corner boards
  for (const sx of [HX0, HX1]) {
    addBoxB(root, 0.11, WALL_T - WALL_B, 0.11, toon('#3b4e68', { emissiveMix: 0.12 }), sx, WALL_B, HZ1, { hull: true, hullT: 0.018, edges: true });
  }
  // horizontal siding hints on visible faces (subtle narrow trims)
  for (const y of [1.25, 1.78, 2.32, 3.05, 3.58, 4.1]) {
    addBoxB(root, 0.018, 0.022, D - 0.16, toon('#5e6f8b', { emissiveMix: 0.11 }), HX1 + 0.004, y, HZC, {});
    addBoxB(root, W - 0.16, 0.022, 0.018, toon('#5e6f8b', { emissiveMix: 0.11 }), HXC, y, HZ1 + 0.004, {});
  }

  // gable roof slabs
  const slopeDX = 1.55;
  const roofRun = W / 2 + 0.32;
  const slopeDY = RIDGE_Y - EAVE_Y;
  const slopeAngle = Math.atan2(slopeDY, roofRun);
  const slopeLen = Math.hypot(slopeDX, slopeDY) + 0.02;
  const ridgeY = EAVE_Y + slopeDY + 0.02;
  const roofZ = HZC - 0.06;
  const roofDepth = D + 0.72;
  const tileMat = toon('#2f3f5b', { emissiveMix: 0.1 });
  const ribMat = toon('#23314a', { emissiveMix: 0.1 });
  const roofSide = (sign) => {
    const cx = HXC + (sign * roofRun) / 2;
    const cy = EAVE_Y + slopeDY / 2 + 0.02;
    const rz = sign > 0 ? -slopeAngle : slopeAngle;
    addBoxB(root, slopeLen, 0.14, roofDepth, tileMat, cx, cy - 0.07, roofZ, {
      rz,
      hull: true,
      hullT: 0.035,
      edges: true,
      cast: true,
      name: 'house_roof_slab',
    });
    const nx = sign * Math.sin(slopeAngle);
    const ny = Math.cos(slopeAngle);
    for (let i = 0; i < 13; i++) {
      const z = roofZ - roofDepth / 2 + 0.2 + (i * (roofDepth - 0.4)) / 12;
      addBoxB(root, slopeLen - 0.05, 0.03, 0.045, ribMat, cx + nx * 0.086, cy + ny * 0.086 - 0.015, z, {
        rz,
        hull: false,
      });
    }
    // eave fascia
    addBoxB(root, 0.09, 0.17, roofDepth - 0.02, toon('#3a4b68', { emissiveMix: 0.1 }), HXC + sign * (roofRun - 0.02), EAVE_Y - 0.02, roofZ, {
      hull: true,
      hullT: 0.022,
      edges: true,
      cast: true,
    });
    // rain gutter
    addCylB(root, 0.05, 0.05, roofDepth - 0.06, toon('#5d7088', { emissiveMix: 0.14 }), HXC + sign * (roofRun + 0.04), EAVE_Y - 0.09, roofZ, {
      rx: Math.PI / 2,
      radial: 8,
    });
  };
  roofSide(1);
  roofSide(-1);
  // ridge cap
  addRoundedB(root, 0.25, 0.14, roofDepth + 0.05, 0.06, toon('#1f2e48', { emissiveMix: 0.1 }), HXC, ridgeY - 0.02, roofZ, {
    hull: true,
    hullT: 0.028,
    cast: true,
  });
  for (const zz of [roofZ - roofDepth / 2 + 0.07, roofZ + roofDepth / 2 - 0.07]) {
    addCylB(root, 0.105, 0.105, 0.04, toon('#405573', { emissiveMix: 0.1 }), HXC, ridgeY + 0.065 - 0.02, zz, { rx: Math.PI / 2, radial: 14, hull: true, hullT: 0.014 });
  }
  // gable end walls
  const gGeo = gableGeometry();
  for (const [z, flip] of [
    [HZ1 - 0.085, false],
    [HZ0 - 0.05, false],
  ]) {
    const gable = new THREE.Mesh(gGeo, toon('#5e7090', { emissiveMix: 0.13 }));
    gable.position.set(HXC, 0, z);
    gable.castShadow = true;
    gable.receiveShadow = true;
    root.add(gable);
  }
  // small decorative gable vent (front)
  addCylB(root, 0.16, 0.16, 0.04, toon('#344861', { emissiveMix: 0.1 }), HXC, 5.05, HZ1 + 0.09, { rx: Math.PI / 2, radial: 16 });
  for (let i = 0; i < 4; i++) {
    addBoxB(root, 0.22, 0.027, 0.03, toon('#7f90a8', { emissiveMix: 0.14 }), HXC, 4.98 + i * 0.055, HZ1 + 0.12, {});
  }

  // downpipe at east-front corner
  const pipeMat = toon('#7f8fa4', { emissiveMix: 0.15 });
  addCylB(root, 0.046, 0.046, EAVE_Y - GROUND - 0.14, pipeMat, HX1 + 0.12, GROUND + 0.12, HZ1 - 0.18, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addTube(root, [[HX1 + 0.12, EAVE_Y - 0.07, HZ1 - 0.18], [HX1 + 0.12, EAVE_Y + 0.05, HZ1 - 0.18], [HX1 + 0.22, EAVE_Y + 0.04, HZ1 - 0.1]], 0.048, pipeMat, { segments: 10, radial: 8 });
  for (const yy of [1.1, 2.4, 3.7]) {
    addBoxB(root, 0.17, 0.04, 0.11, toon('#455b75'), HX1 + 0.05, yy, HZ1 - 0.18, {});
  }

  // windows
  const eastPlane = HX1 + 0.018;
  windowFrameEast(
    root,
    eastPlane,
    -8.35,
    3.42,
    1.26,
    0.96,
    houseWindowTexture({ warm: true, curtain: '#f2d4a8', variant: 'living' }),
    1.16,
    { flowerBox: false },
  );
  windowFrameEast(
    root,
    eastPlane,
    -6.6,
    3.42,
    1.1,
    0.94,
    houseWindowTexture({ warm: false, curtain: '#3d5b80', variant: 'dim' }),
    0.62,
    {},
  );
  windowFrameEast(
    root,
    eastPlane,
    -6.55,
    1.62,
    0.94,
    0.78,
    houseWindowTexture({ warm: true, curtain: '#f4dfc0', variant: 'bedroom' }),
    0.94,
    { bars: true, flowerBox: true },
  );
  const southPlane = HZ1 + 0.018;
  windowFrameSouth(
    root,
    -9.08,
    southPlane,
    1.65,
    0.94,
    0.82,
    houseWindowTexture({ warm: true, curtain: '#eabfa5', variant: 'bedroom' }),
    1.04,
    { flowerBox: true },
  );

  // house door, small canopy & entry light
  const doorX = -10.28;
  const doorW = 0.76;
  const doorH = 1.95;
  const doorZ = HZ1 + 0.035;
  addRoundedB(root, 1.0, 0.14, 0.56, 0.035, toon('#65768f', { emissiveMix: 0.14 }), doorX, GROUND, HZ1 + 0.26, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  addRoundedB(root, doorW, doorH, 0.07, 0.035, toon('#34566b', { emissiveMix: 0.14 }), doorX, GROUND + 0.11, doorZ, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
    name: 'neighbor_door',
  });
  const doorFrame = toon('#22374d', { emissiveMix: 0.1 });
  addBoxB(root, 0.1, doorH + 0.14, 0.14, doorFrame, doorX - doorW / 2 - 0.045, GROUND + 0.09, doorZ + 0.02, { hull: true, hullT: 0.02, edges: true });
  addBoxB(root, 0.1, doorH + 0.14, 0.14, doorFrame, doorX + doorW / 2 + 0.045, GROUND + 0.09, doorZ + 0.02, { hull: true, hullT: 0.02, edges: true });
  addBoxB(root, doorW + 0.24, 0.1, 0.15, doorFrame, doorX, GROUND + 0.11 + doorH, doorZ + 0.02, { hull: true, hullT: 0.02, edges: true });
  // inset panels & narrow warm glass slit
  addRoundedB(root, 0.54, 0.5, 0.025, 0.035, toon('#3c6276', { emissiveMix: 0.16 }), doorX, GROUND + 1.28, doorZ + 0.05, { hull: true, hullT: 0.015, edges: true });
  addRoundedB(root, 0.54, 0.44, 0.025, 0.035, toon('#3c6276', { emissiveMix: 0.16 }), doorX, GROUND + 0.68, doorZ + 0.05, { hull: true, hullT: 0.015, edges: true });
  addRoundedB(root, 0.23, 0.66, 0.03, 0.08, glowMat('#ffd391', 1.2), doorX + 0.04, GROUND + 1.17, doorZ + 0.075, {});
  addBoxB(root, 0.05, 0.68, 0.035, doorFrame, doorX + 0.04, GROUND + 1.16, doorZ + 0.085, {});
  addSphere(root, 0.045, toon('#e7c47a', { emissiveMix: 0.3 }), doorX - 0.24, GROUND + 1.14, doorZ + 0.095, { ws: 12, hs: 8, hull: true, hullT: 0.014 });
  addRod(root, [doorX - 0.24, GROUND + 1.09, doorZ + 0.10], [doorX - 0.24, GROUND + 1.21, doorZ + 0.10], 0.025, toon('#455b70'), { radial: 8 });
  // mail slot
  addRoundedB(root, 0.35, 0.075, 0.025, 0.025, toon('#bdc9d5', { emissiveMix: 0.22 }), doorX, GROUND + 1.52, doorZ + 0.06, { hull: true, hullT: 0.012 });
  addBoxB(root, 0.26, 0.022, 0.03, toon('#1b2b3b'), doorX, GROUND + 1.545, doorZ + 0.07, {});

  // porch canopy
  const canopyY = GROUND + 0.11 + doorH + 0.22;
  addBoxB(root, 1.2, 0.085, 0.65, toon('#31435e', { emissiveMix: 0.1 }), doorX, canopyY, HZ1 + 0.33, {
    rx: 0.12,
    hull: true,
    hullT: 0.026,
    edges: true,
    cast: true,
  });
  addBoxB(root, 1.25, 0.055, 0.06, toon('#566a85', { emissiveMix: 0.13 }), doorX, canopyY - 0.14, HZ1 + 0.63, {
    hull: true,
    hullT: 0.018,
    edges: true,
    cast: true,
  });
  for (const sx of [-0.45, 0.45]) {
    addRod(root, [doorX + sx, canopyY - 0.03, HZ1 + 0.55], [doorX + sx, canopyY - 0.32, HZ1 + 0.51], 0.03, toon('#374c67'), { radial: 6, hull: true, hullT: 0.014 });
    addRod(root, [doorX + sx, canopyY - 0.05, HZ1 + 0.12], [doorX + sx, canopyY - 0.3, HZ1 + 0.52], 0.028, toon('#374c67'), { radial: 6 });
  }
  // porch wall lantern
  const lampX = doorX + 0.46;
  const lampY = GROUND + 2.36;
  addRod(root, [lampX, lampY + 0.1, HZ1 + 0.05], [lampX, lampY + 0.11, HZ1 + 0.28], 0.024, toon('#34485e'), { radial: 6 });
  addRod(root, [lampX, lampY + 0.11, HZ1 + 0.27], [lampX, lampY - 0.03, HZ1 + 0.27], 0.022, toon('#34485e'), { radial: 6 });
  addCylB(root, 0.09, 0.13, 0.15, glowMat('#ffd08e', 2.0), lampX, lampY - 0.17, HZ1 + 0.27, { radial: 12, hull: true, hullT: 0.018 });
  addCylB(root, 0.16, 0.11, 0.055, toon('#3c4f63'), lampX, lampY - 0.03, HZ1 + 0.27, { radial: 12, hull: true, hullT: 0.015 });
  addHalo(root, 0xffc47c, 1.5, lampX, lampY - 0.12, HZ1 + 0.33, { opacity: 0.48, intensity: 0.55, aspect: 0.86 });
  addHalo(root, 0xffc47c, 3.2, lampX, lampY - 0.16, HZ1 + 0.4, { opacity: 0.2, intensity: 0.32 });
  addLight(root, 0xffc27e, 20, 8.5, lampX, lampY - 0.16, HZ1 + 0.46, 2);
  // warm light spilling from upper window
  addHalo(root, 0xffcf8e, 2.3, HX1 + 0.12, 3.42, -8.35, { opacity: 0.22, intensity: 0.36, aspect: 1.1 });
  addLight(root, 0xffc27d, 18, 8, HX1 + 0.44, 3.3, -8.25, 2);

  // wall-mounted nameplate & mailbox
  const nameTex = makeCanvasTexture(256, 100, (ctx, w, h) => {
    roundRect(ctx, 3, 3, w - 6, h - 6, 10);
    ctx.fillStyle = '#e8d7b7';
    ctx.fill();
    ctx.strokeStyle = '#4d4034';
    ctx.lineWidth = 5;
    roundRect(ctx, 8, 8, w - 16, h - 16, 7);
    ctx.stroke();
    fittedText(ctx, '星野', 128, 52, 160, 62, FONT_JP, '900', { fill: '#3c3028' });
  });
  addRoundedB(root, 0.34, 0.15, 0.035, 0.025, toon('#3e3a35', { emissiveMix: 0.1 }), -9.76, 1.42, HZ1 + 0.035, { hull: true, hullT: 0.014 });
  addPlane(root, 0.29, 0.112, glowTex(nameTex, 0.86), -9.76, 1.566, HZ1 + 0.057, {});

  // post box
  addRoundedB(root, 0.3, 0.4, 0.16, 0.045, toon('#b7473d', { emissiveMix: 0.18 }), -9.68, 1.0, HZ1 + 0.15, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: true,
  });
  addBoxB(root, 0.22, 0.028, 0.02, toon('#182431'), -9.68, 1.29, HZ1 + 0.24, {});
  addBoxB(root, 0.07, 0.08, 0.04, toon('#c9d4e0', { emissiveMix: 0.2 }), -9.86, 1.33, HZ1 + 0.15, { hull: true, hullT: 0.012 });
  addRod(root, [-9.86, 1.33, HZ1 + 0.15], [-9.86, 1.7, HZ1 + 0.05], 0.023, toon('#c9d4e0'), { radial: 6 });
  // small red flag
  addBoxB(root, 0.13, 0.075, 0.012, toon('#ee6d5e', { emissiveMix: 0.28 }), -9.79, 1.66, HZ1 + 0.055, {});

  // utility meters on east wall
  addRoundedB(root, 0.08, 0.42, 0.46, 0.035, toon('#b4c0ce', { emissiveMix: 0.17 }), HX1 + 0.04, 1.6, -7.55, { hull: true, hullT: 0.018, edges: true });
  addCylB(root, 0.11, 0.11, 0.035, toon('#33495f', { emissiveMix: 0.12 }), HX1 + 0.085, 1.78, -7.55 - 0.011, { rz: Math.PI / 2, radial: 18 });
  addPlane(root, 0.16, 0.12, glowMat('#d8edf4', 0.85), HX1 + 0.098, 1.78, -7.55, { ry: Math.PI / 2 });
  addTube(root, [[HX1 + 0.09, 1.55, -7.55], [HX1 + 0.12, 1.2, -7.5], [HX1 + 0.15, 0.58, -7.36], [HX1 + 0.2, GROUND + 0.08, -7.3]], 0.03, toon('#8e9eb2'), { segments: 14, radial: 6 });
  addTube(root, [[HX1 + 0.09, 2.05, -7.55], [HX1 + 0.14, 2.6, -7.55], [HX1 + 0.14, 3.1, -7.5], [HX1 + 0.1, 3.7, -7.4]], 0.022, toon('#7689a1'), { segments: 12, radial: 6 });

  // AC outside the east wall
  addACUnit(root, { x: HX1 + 0.37, y: GROUND, z: -6.05, ry: Math.PI / 2, scale: 0.9, pipe: true });
  // extra pipes along wall
  addTube(root, [[HX1 + 0.08, 1.95, -6.12], [HX1 + 0.1, 2.8, -6.3], [HX1 + 0.1, 4.3, -6.55]], 0.035, toon('#d6cdb8', { emissiveMix: 0.15 }), { segments: 14, radial: 7 });
  for (const y of [2.55, 3.45]) {
    addBoxB(root, 0.13, 0.045, 0.06, toon('#5e738c'), HX1 + 0.07, y, -6.3, {});
  }

  // roof vent pipe
  addCylB(root, 0.08, 0.08, 0.62, toon('#7d8fa6', { emissiveMix: 0.15 }), HXC - 0.7, 5.26, -9.2, { radial: 10, hull: true, hullT: 0.02, cast: true });
  addCylB(root, 0.15, 0.1, 0.09, toon('#9bacc0', { emissiveMix: 0.16 }), HXC - 0.7, 5.87, -9.2, { radial: 12, hull: true, hullT: 0.02 });

  // plants & entry clutter
  addPotPlant(root, { x: -10.98, z: -5.22, groundY: GROUND + 0.0, scale: 0.95, potColor: '#b86e52', type: 'bush', flower: '#ffb765', seed: 5 });
  addPotPlant(root, { x: -9.62, z: -5.1, groundY: GROUND, scale: 0.8, potColor: '#406274', type: 'snake', seed: 9 });
  addPotPlant(root, { x: HX1 + 0.34, z: -7.65, groundY: GROUND, scale: 0.78, potColor: '#bb7655', type: 'bush', seed: 11 });
  // bicycle tucked under the eave? a small watering can & folded stool near door
  addRoundedB(root, 0.32, 0.045, 0.3, 0.035, toon('#d4b06b', { emissiveMix: 0.18 }), -9.55, GROUND + 0.03, -5.2, { hull: true, hullT: 0.018, edges: true, cast: true });
  addCylB(root, 0.095, 0.08, 0.19, toon('#3e948e', { emissiveMix: 0.2 }), -9.58, GROUND + 0.07, -5.2, { radial: 14, hull: true, hullT: 0.016, cast: true });
  addRod(root, [-9.5, GROUND + 0.22, -5.2], [-9.34, GROUND + 0.3, -5.22], 0.022, toon('#3e948e', { emissiveMix: 0.2 }), { radial: 8, hull: true, hullT: 0.012 });
  return root;
}
