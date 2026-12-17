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
import { GROUND_Y } from './ground.js';
import {
  addPylonSign,
  addTrafficMirror,
  addGuardRail,
  addStopSign,
  addCrossingSign,
  addBench,
  addBusStop,
  addUtilityPole,
  addWireSpan,
  addStreetlightArm,
  addTrafficSignal,
  addStreetNamePlate,
} from './props_street.js';
import {
  addVendingMachine,
  addACUnit,
  addAFrameBoard,
  addUmbrellaStand,
  addBicycle,
  addTrashStation,
} from './props_market.js';
import {
  addPotPlant,
  addPlanterBox,
  addHedge,
  addTree,
} from './props_nature.js';
import { buildNeighborHouse } from './neighbor.js';

const BACK_INK = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function woodCrateBundle(root, x, z, count, colors, rnd) {
  const w = 0.58;
  const h = 0.31;
  const d = 0.4;
  let placed = 0;
  let row = 0;
  while (placed < count) {
    const perRow = Math.min(2, count - placed);
    for (let i = 0; i < perRow; i++) {
      const col = colors[placed % colors.length];
      const cx = x + (i - (perRow - 1) / 2) * (w + 0.025);
      const yb = GROUND_Y + row * (h + 0.005);
      const rot = (rnd() - 0.5) * 0.09;
      addRoundedB(root, w, h, d, 0.035, toon(col, { emissiveMix: 0.18 }), cx, yb, z + (rnd() - 0.5) * 0.04, {
        ry: rot,
        hull: true,
        hullT: 0.022,
        edges: true,
        cast: true,
        name: 'delivery_crate',
      });
      // hand-hole & top rim
      addRoundedB(root, w * 0.42, 0.06, 0.018, 0.03, toon('#0e2335', { emissiveMix: 0.08 }), cx - 0.1, yb + h * 0.55, z + d / 2 + 0.016, { ry: rot });
      addBoxB(root, w - 0.08, 0.035, d - 0.07, toon(col, { emissiveMix: 0.22 }), cx, yb + h - 0.012, z, { ry: rot, hull: true, hullT: 0.018 });
      placed++;
    }
    row++;
  }
}

function backDoor(root) {
  const x = -4.5;
  const z = -7.245;
  // step
  addRoundedB(root, 1.35, 0.14, 0.65, 0.035, toon('#8997ae', { emissiveMix: 0.14 }), x, GROUND_Y, z - 0.3, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  // frame
  const frame = toon('#1f3449', { emissiveMix: 0.1 });
  addBoxB(root, 1.2, 0.1, 0.12, frame, x, GROUND_Y + 2.32, z - 0.015, { hull: true, hullT: 0.022, edges: true });
  for (const sx of [-0.57, 0.57]) {
    addBoxB(root, 0.09, 2.22, 0.12, frame, x + sx, GROUND_Y + 0.12, z - 0.015, { hull: true, hullT: 0.02, edges: true });
  }
  // steel door slab
  addRoundedB(root, 1.04, 2.18, 0.075, 0.035, toon('#285870', { emissiveMix: 0.16 }), x, GROUND_Y + 0.15, z - 0.02, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: false,
    name: 'back_delivery_door',
  });
  addBoxB(root, 0.86, 0.025, 0.02, toon('#173b51', { emissiveMix: 0.12 }), x, GROUND_Y + 0.72, z - 0.065, {});
  addBoxB(root, 0.86, 0.025, 0.02, toon('#173b51', { emissiveMix: 0.12 }), x, GROUND_Y + 1.64, z - 0.065, {});
  addBoxB(root, 0.94, 0.2, 0.025, toon('#b8c6d6', { emissiveMix: 0.2 }), x, GROUND_Y + 0.2, z - 0.07, { hull: true, hullT: 0.014 });
  addRod(root, [x + 0.36, GROUND_Y + 0.94, z - 0.12], [x + 0.36, GROUND_Y + 1.3, z - 0.12], 0.024, toon('#d3dde7', { emissiveMix: 0.24 }), { radial: 8, hull: true, hullT: 0.012 });
  // small wire-glass window
  addRoundedB(root, 0.36, 0.32, 0.03, 0.065, glowMat('#ffd69c', 0.9), x, GROUND_Y + 1.66, z - 0.068, {});
  addBoxB(root, 0.025, 0.32, 0.032, frame, x, GROUND_Y + 1.66, z - 0.08, {});
  addBoxB(root, 0.36, 0.022, 0.032, frame, x, GROUND_Y + 1.82, z - 0.08, {});
  // delivery sign
  const signTex = makeCanvasTexture(384, 140, (ctx, w, h) => {
    roundRect(ctx, 3, 3, w - 6, h - 6, 20);
    ctx.fillStyle = '#f2e7d0';
    ctx.fill();
    ctx.strokeStyle = '#224660';
    ctx.lineWidth = 8;
    roundRect(ctx, 10, 10, w - 20, h - 20, 14);
    ctx.stroke();
    fittedText(ctx, '搬入口', 192, 52, 270, 56, FONT_JP, '900', { fill: '#224660' });
    fittedText(ctx, 'DELIVERY  ·  STAFF', 192, 102, 310, 27, FONT_DISPLAY, '900', { fill: '#c65d4e' });
  });
  addRoundedB(root, 0.56, 0.22, 0.035, 0.04, frame, x, GROUND_Y + 2.52, z - 0.02, { hull: true, hullT: 0.016 });
  addPlane(root, 0.52, 0.19, glowTex(signTex, 0.9), x, GROUND_Y + 2.63 - 0.02, z - 0.045, { ry: Math.PI });
  // bulkhead lamp
  addCylB(root, 0.075, 0.11, 0.13, glowMat('#ffd093', 2.0), x, GROUND_Y + 2.88, z - 0.12, { radial: 12, hull: true, hullT: 0.02 });
  addCylB(root, 0.13, 0.085, 0.055, toon('#435a73'), x, GROUND_Y + 3.0, z - 0.12, { radial: 12, hull: true, hullT: 0.016 });
  addHalo(root, 0xffc27a, 1.45, x, GROUND_Y + 2.86, z - 0.19, { intensity: 0.5, opacity: 0.44, aspect: 0.86 });
  addHalo(root, 0xffc27a, 3.2, x, GROUND_Y + 2.8, z - 0.28, { intensity: 0.28, opacity: 0.18 });
  addLight(root, 0xffc27d, 16, 7.5, x, GROUND_Y + 2.72, z - 0.8, 2);
  // small sloped lean-to awning above door
  addBoxB(root, 1.55, 0.075, 0.72, toon('#3a4f6a', { emissiveMix: 0.1 }), x, GROUND_Y + 3.03, z - 0.3, {
    rx: 0.13,
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  for (const sx of [-0.65, 0.65]) {
    addRod(root, [x + sx, GROUND_Y + 3.08, z - 0.05], [x + sx, GROUND_Y + 2.83, z - 0.61], 0.028, toon('#536a84'), { radial: 8, hull: true, hullT: 0.016 });
  }
}

function dumpster(root) {
  const g = new THREE.Group();
  g.position.set(1.32, GROUND_Y, -8.1);
  g.rotation.y = -0.08;
  root.add(g);
  addRoundedB(g, 1.5, 0.98, 0.86, 0.08, toon('#466f73', { emissiveMix: 0.16 }), 0, 0.12, 0, {
    hull: true,
    hullT: 0.03,
    edges: true,
    cast: true,
    name: 'refuse_container',
  });
  // sloped lid
  addRoundedB(g, 1.57, 0.11, 0.95, 0.07, toon('#2e4d5d', { emissiveMix: 0.14 }), 0, 1.085, -0.02, {
    hull: true,
    hullT: 0.028,
    cast: true,
    rx: 0.07,
  });
  addBoxB(g, 1.28, 0.035, 0.08, toon('#d9e1e8', { emissiveMix: 0.2 }), 0, 1.07, 0.43, {});
  for (const sx of [-0.58, 0.58]) {
    addCylB(g, 0.11, 0.11, 0.08, toon('#172535', { emissiveMix: 0.08 }), sx, 0.03, 0.34, { rz: Math.PI / 2, radial: 14, hull: true, hullT: 0.016 });
    addCylB(g, 0.11, 0.11, 0.08, toon('#172535', { emissiveMix: 0.08 }), sx, 0.03, -0.34, { rz: Math.PI / 2, radial: 14, hull: true, hullT: 0.016 });
  }
  // ribs & label
  for (const sx of [-0.45, -0.15, 0.15, 0.45]) {
    addBoxB(g, 0.045, 0.74, 0.035, toon('#345b65', { emissiveMix: 0.16 }), sx, 0.21, 0.432, { hull: true, hullT: 0.016 });
  }
  const lbl = makeCanvasTexture(512, 256, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 28);
    ctx.fillStyle = '#f3e9d3';
    ctx.fill();
    ctx.strokeStyle = '#1d6e74';
    ctx.lineWidth = 14;
    roundRect(ctx, 14, 14, w - 28, h - 28, 20);
    ctx.stroke();
    fittedText(ctx, '資源回収', 256, 92, 390, 82, FONT_JP, '900', { fill: '#1d6e74' });
    fittedText(ctx, 'RECYCLE  ·  KEEP OUR TOWN CLEAN', 256, 174, 430, 30, FONT_DISPLAY, '900', { fill: '#c55b4c' });
    ctx.fillStyle = '#f0b74d';
    drawStar(ctx, 80, 206, 20, 9);
    ctx.fill();
    drawStar(ctx, 432, 206, 20, 9);
    ctx.fill();
  });
  addPlane(g, 0.62, 0.31, glowTex(lbl, 0.88), -0.03, 0.72, 0.464, {});
  // leaning flattened cardboards beside it
  addRoundedB(g, 0.72, 0.58, 0.09, 0.03, toon('#b18c61', { emissiveMix: 0.16 }), 1.02, 0.02, 0.18, {
    rz: -0.24,
    ry: 0.22,
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: true,
  });
  addBoxB(g, 0.07, 0.59, 0.1, toon('#e2d1ab', { emissiveMix: 0.2 }), 1.03, 0.02, 0.18, { rz: -0.24, ry: 0.22 });
}

function gasCylinders(root) {
  for (const [x, z, h, c] of [
    [4.3, -7.84, 0.9, '#95a5b8'],
    [4.28, -7.49, 0.82, '#a8b5c4'],
  ]) {
    addCylB(root, 0.135, 0.145, h, toon(c, { emissiveMix: 0.16 }), x, GROUND_Y + 0.04, z, {
      radial: 16,
      hull: true,
      hullT: 0.022,
      cast: true,
    });
    addSphere(root, 0.135, toon(c, { emissiveMix: 0.18 }), x, GROUND_Y + 0.04 + h, z, { ws: 16, hs: 8, thetaStart: 0, thetaLength: Math.PI / 2, hull: true, hullT: 0.02 });
    addCylB(root, 0.052, 0.06, 0.12, toon('#5d7288', { emissiveMix: 0.14 }), x, GROUND_Y + 0.04 + h + 0.11, z, { radial: 10, hull: true, hullT: 0.016 });
    addCylB(root, 0.15, 0.15, 0.075, toon('#33485e', { emissiveMix: 0.12 }), x, GROUND_Y + 0.04 + h + 0.12, z, { radial: 16, hull: true, hullT: 0.018 });
    addTorus(root, 0.146, 0.018, 6, 18, toon('#687d94'), x, GROUND_Y + 0.65, z, { rx: Math.PI / 2 });
  }
  // safety chain & pipe along fence
  addRod(root, [4.3, GROUND_Y + 0.7, -8.1], [4.28, GROUND_Y + 0.68, -7.28], 0.022, toon('#c6a15a', { emissiveMix: 0.2 }), { radial: 6, hull: true, hullT: 0.012 });
  addTube(root, [[3.36, GROUND_Y + 2.5, -8.75], [3.37, GROUND_Y + 1.1, -8.72], [3.4, GROUND_Y + 0.22, -8.62]], 0.042, toon('#7d92a8', { emissiveMix: 0.14 }), { segments: 12, radial: 7 });
}

function corrugatedFence(root) {
  const tex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#47637a';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const x = i * 16;
        const g = ctx.createLinearGradient(x, 0, x + 16, 0);
        g.addColorStop(0, '#324c64');
        g.addColorStop(0.3, '#6f8ca1');
        g.addColorStop(0.55, '#4f6d84');
        g.addColorStop(0.82, '#2b455e');
        g.addColorStop(1, '#56738b');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 16, h);
      }
      const rg = ctx.createLinearGradient(0, 0, 0, h);
      rg.addColorStop(0, 'rgba(255,255,255,0.08)');
      rg.addColorStop(0.4, 'rgba(8,18,35,0)');
      rg.addColorStop(1, 'rgba(8,18,35,0.35)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      // rust streaks
      for (let i = 0; i < 6; i++) {
        const x = 28 + i * 39;
        ctx.fillStyle = 'rgba(142,92,59,0.18)';
        ctx.fillRect(x, 20 + i * 11, 5, 90 + i * 17);
      }
    },
    { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [5.2, 1] },
  );
  const z0 = -10.95;
  const z1 = -4.62;
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;
  const x = 4.74;
  const yb = GROUND_Y;
  const hgt = 1.58;
  addBoxB(root, 0.08, hgt, len, toon('#374f67', { emissiveMix: 0.11 }), x, yb, zc, {
    hull: true,
    hullT: 0.026,
    edges: true,
    cast: true,
    name: 'alley_corrugated_fence',
  });
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.74, 0.78, 0.84), toneMapped: false });
  addPlane(root, len - 0.05, hgt - 0.06, faceMat, x + 0.045, yb + hgt / 2, zc, { ry: Math.PI / 2, name: 'fence_corrugated_face' });
  // top & bottom rails and posts
  for (const y of [yb + 0.06, yb + hgt - 0.04]) {
    addBoxB(root, 0.11, 0.075, len + 0.06, toon('#31475f', { emissiveMix: 0.11 }), x + 0.01, y, zc, { hull: true, hullT: 0.02, edges: true });
  }
  for (let z = z0; z <= z1 + 0.01; z += 1.58) {
    addBoxB(root, 0.11, hgt + 0.16, 0.1, toon('#2a4058', { emissiveMix: 0.12 }), x + 0.035, yb - 0.02, z, {
      hull: true,
      hullT: 0.022,
      edges: true,
      cast: true,
    });
    addSphere(root, 0.075, toon('#405a73', { emissiveMix: 0.14 }), x + 0.035, yb + hgt + 0.16, z, { ws: 10, hs: 7, hull: true, hullT: 0.018 });
  }
}

function blockWall(root, { x0, z0, x1, z1, h = 1.05, t = 0.18, groundY = GROUND_Y, color = '#7e8ba2' }) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const alongX = Math.abs(dx) > Math.abs(dz);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const wall = addBoxB(root, alongX ? len : t, h, alongX ? t : len, toon(color, { emissiveMix: 0.12 }), cx, groundY, cz, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
    name: 'block_boundary_wall',
  });
  // capstone
  addBoxB(root, alongX ? len + 0.06 : t + 0.08, 0.075, alongX ? t + 0.08 : len + 0.06, toon('#a3afc1', { emissiveMix: 0.16 }), cx, groundY + h, cz, {
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: true,
  });
  // block seams & horizontal courses (only on the face toward the viewer/outside)
  const n = Math.round(len / 0.8);
  for (let i = 1; i < n; i++) {
    const tt = i / n;
    if (alongX) {
      for (const z of [cz + t / 2 + 0.002, cz - t / 2 - 0.002]) {
        addBoxB(root, 0.02, h - 0.04, 0.012, toon('#5d6b83', { emissiveMix: 0.1 }), x0 + dx * tt, groundY + 0.02, z, {});
      }
    } else {
      for (const x of [cx + t / 2 + 0.002, cx - t / 2 - 0.002]) {
        addBoxB(root, 0.012, h - 0.04, 0.02, toon('#5d6b83', { emissiveMix: 0.1 }), x, groundY + 0.02, z0 + dz * tt, {});
      }
    }
  }
  for (const yy of [h * 0.34, h * 0.67]) {
    if (alongX) {
      addBoxB(root, len - 0.02, 0.018, 0.012, toon('#5d6b83', { emissiveMix: 0.1 }), cx, groundY + yy, cz + t / 2 + 0.002, {});
      addBoxB(root, len - 0.02, 0.018, 0.012, toon('#5d6b83', { emissiveMix: 0.1 }), cx, groundY + yy, cz - t / 2 - 0.002, {});
    } else {
      addBoxB(root, 0.012, 0.018, len - 0.02, toon('#5d6b83', { emissiveMix: 0.1 }), cx + t / 2 + 0.002, groundY + yy, cz, {});
      addBoxB(root, 0.012, 0.018, len - 0.02, toon('#5d6b83', { emissiveMix: 0.1 }), cx - t / 2 - 0.002, groundY + yy, cz, {});
    }
  }
  return wall;
}

function parkLantern(parent, { x, z, groundY = GROUND_Y }) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  g.name = 'neighborhood_lantern';
  parent.add(g);
  const green = toon('#274d58', { emissiveMix: 0.14 });
  addCylB(g, 0.11, 0.14, 0.12, green, 0, 0, 0, { radial: 12, hull: true, hullT: 0.02, cast: true });
  addCylB(g, 0.048, 0.065, 3.45, green, 0, 0.1, 0, { radial: 12, hull: true, hullT: 0.02, cast: true });
  addTorus(g, 0.075, 0.022, 6, 16, toon('#c9a55d', { emissiveMix: 0.22 }), 0, 2.95, 0, { rx: Math.PI / 2 });
  // lantern glass
  addCylB(g, 0.135, 0.17, 0.34, glowMat('#ffd191', 1.85), 0, 3.52, 0, { radial: 6, hull: true, hullT: 0.024, cast: false });
  const ribs = toon('#2b4655', { emissiveMix: 0.12 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    addRod(g, [Math.sin(a) * 0.155, 3.48, Math.cos(a) * 0.155], [Math.sin(a) * 0.125, 3.88, Math.cos(a) * 0.125], 0.016, ribs, { radial: 6, hull: true, hullT: 0.01 });
  }
  addCylB(g, 0.03, 0.24, 0.15, toon('#274556', { emissiveMix: 0.12 }), 0, 3.88, 0, { radial: 6, hull: true, hullT: 0.022, cast: true });
  addSphere(g, 0.052, toon('#d6b166', { emissiveMix: 0.22 }), 0, 4.075, 0, { ws: 10, hs: 7, hull: true, hullT: 0.016 });
  addCylB(g, 0.19, 0.19, 0.035, toon('#203e4f', { emissiveMix: 0.12 }), 0, 3.46, 0, { radial: 6, hull: true, hullT: 0.016 });
  addHalo(g, 0xffc37d, 2.0, 0, 3.68, 0.08, { opacity: 0.42, intensity: 0.46, aspect: 0.9 });
  addHalo(g, 0xffc37d, 4.6, 0, 3.6, 0.1, { opacity: 0.16, intensity: 0.24 });
  addLight(g, 0xffc684, 19, 8.5, 0, 3.58, 0.4, 2);
  // little hanging sign
  const sign = makeCanvasTexture(128, 256, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 12);
    ctx.fillStyle = '#f1e5cd';
    ctx.fill();
    ctx.fillStyle = '#254b56';
    ctx.font = `900 54px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['星', '町', '通', 'り'].forEach((ch, i) => ctx.fillText(ch, 64, 40 + i * 56));
  });
  addRod(g, [0.08, 3.05, 0], [0.34, 3.05, 0], 0.018, green, { radial: 6 });
  addRoundedB(g, 0.21, 0.44, 0.035, 0.03, green, 0.34, 2.6, 0, { hull: true, hullT: 0.015 });
  addPlane(g, 0.17, 0.38, glowTex(sign, 0.9), 0.34, 2.822, 0.022, {});
  return g;
}

function eastSidewalkBoxes(root) {
  // small utility cabinets & planter on the east pavement
  addRoundedB(root, 0.56, 0.84, 0.32, 0.045, toon('#778aa1', { emissiveMix: 0.14 }), 11.15, GROUND_Y + 0.03, -1.25, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
    ry: Math.PI / 2,
  });
  addBoxB(root, 0.38, 0.025, 0.33, toon('#405a73', { emissiveMix: 0.12 }), 11.15, GROUND_Y + 0.84, -1.25, { ry: Math.PI / 2, hull: true, hullT: 0.016 });
  addPlane(root, 0.24, 0.3, glowTex(plateSign('高圧注意', '#f0bf4d', '#372819'), 0.9), 10.975, GROUND_Y + 0.4, -1.25, { ry: -Math.PI / 2 });
}

function communityNoticeBoard(root) {
  const g = new THREE.Group();
  g.name = 'community_notice_board';
  g.position.set(1.55, GROUND_Y, 10.88);
  root.add(g);
  const wood = toon('#594033', { emissiveMix: 0.14 });
  const darkWood = toon('#3a2b24', { emissiveMix: 0.12 });
  const frame = toon('#294c58', { emissiveMix: 0.16 });
  // posts
  for (const sx of [-0.66, 0.66]) {
    addBoxB(g, 0.095, 2.08, 0.095, wood, sx, 0.05, 0, { hull: true, hullT: 0.02, edges: true, cast: true });
    addBoxB(g, 0.24, 0.1, 0.28, toon('#7d8a9f', { emissiveMix: 0.14 }), sx, 0, 0, { hull: true, hullT: 0.02, edges: true, cast: true });
  }
  // frame & cork board
  addBoxB(g, 1.62, 1.02, 0.095, frame, 0, 1.06, 0.005, {
    hull: true,
    hullT: 0.028,
    edges: true,
    cast: true,
    name: 'notice_board_frame',
  });
  const corkTex = makeCanvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#bd9364';
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(457);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(83,52,29,0.16)' : 'rgba(247,226,185,0.14)';
      const s = 1 + rnd() * 2.6;
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
  });
  addPlane(g, 1.46, 0.86, glowTex(corkTex, 0.82), 0, 1.57, 0.058, { name: 'cork_board' });
  // little roof
  addBoxB(g, 1.84, 0.075, 0.36, toon('#355169', { emissiveMix: 0.14 }), 0, 2.13, -0.01, {
    rx: 0.14,
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
  });
  addBoxB(g, 1.88, 0.035, 0.39, toon('#526f88', { emissiveMix: 0.16 }), 0, 2.195, -0.028, { hull: true, hullT: 0.018 });
  // mini header plate
  const hdrTex = makeCanvasTexture(512, 96, (ctx, w, h) => {
    roundRect(ctx, 2, 2, w - 4, h - 4, 12);
    ctx.fillStyle = '#f4e8ce';
    ctx.fill();
    ctx.strokeStyle = '#385345';
    ctx.lineWidth = 6;
    roundRect(ctx, 7, 7, w - 14, h - 14, 9);
    ctx.stroke();
    ctx.fillStyle = '#335349';
    ctx.font = `900 44px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町三丁目 町内会 掲示板', w / 2, 49);
  });
  addPlane(g, 0.88, 0.16, glowTex(hdrTex, 0.86), 0, 2.075, 0.155, {});

  // poster 1: community market
  const market = makeCanvasTexture(384, 480, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffd67d');
    gr.addColorStop(1, '#f3a04e');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d96a4a';
    ctx.beginPath();
    ctx.arc(192, 208, 104, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1d2';
    ctx.beginPath();
    ctx.arc(192, 210, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e78636';
    ctx.beginPath();
    ctx.ellipse(192, 215, 44, 37, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f8a5e';
    ctx.beginPath();
    ctx.ellipse(179, 184, 27, 11, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#375840';
    ctx.font = `900 54px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('星町マルシェ', w / 2, 57);
    ctx.fillStyle = '#7b3d27';
    ctx.font = `900 31px ${FONT_JP}`;
    ctx.fillText('12.20 SUN  10:00-15:00', w / 2, 380);
    ctx.fillStyle = '#7b3d27';
    ctx.fillRect(48, 412, 288, 4);
    ctx.font = `700 25px ${FONT_JP}`;
    ctx.fillText('星町公園  ·  雨天決行', w / 2, 445);
    ctx.strokeStyle = 'rgba(110,65,35,0.24)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
  addPlane(g, 0.39, 0.5, glowTex(market, 0.92), -0.43, 1.62, 0.083, { rz: 0.025, name: 'notice_market' });
  // poster 2: disaster drill
  const drill = makeCanvasTexture(360, 448, (ctx, w, h) => {
    ctx.fillStyle = '#f5ecd8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2872a6';
    ctx.fillRect(0, 0, w, 96);
    ctx.fillStyle = '#fff5df';
    ctx.font = `900 44px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('防災訓練', w / 2, 50);
    // simple helmet/emergency icon
    ctx.fillStyle = '#f0b44b';
    ctx.beginPath();
    ctx.arc(w / 2, 180, 62, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w / 2 - 82, 180, 164, 20);
    ctx.fillStyle = '#f5ecd8';
    ctx.fillRect(w / 2 - 10, 124, 20, 46);
    ctx.fillStyle = '#23425c';
    ctx.font = `900 32px ${FONT_JP}`;
    ctx.fillText('12月3日 (日)  9:00', w / 2, 270);
    ctx.font = `700 27px ${FONT_JP}`;
    ctx.fillText('星町小学校 校庭', w / 2, 322);
    ctx.fillStyle = '#e25f51';
    ctx.font = `900 25px ${FONT_JP}`;
    ctx.fillText('みんなで参加しましょう', w / 2, 382);
    ctx.strokeStyle = 'rgba(35,66,92,0.28)';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
  addPlane(g, 0.36, 0.45, glowTex(drill, 0.91), 0.04, 1.63, 0.086, { rz: -0.016, name: 'notice_drill' });
  // poster 3: traffic safety
  const safety = makeCanvasTexture(300, 344, (ctx, w, h) => {
    ctx.fillStyle = '#d8edcf';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2f7553';
    ctx.fillRect(0, 0, w, 70);
    ctx.fillStyle = '#fff7e4';
    ctx.font = `900 32px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('年末交通安全', w / 2, 37);
    ctx.fillStyle = '#f0b34a';
    ctx.beginPath();
    ctx.moveTo(w / 2, 92);
    ctx.lineTo(w / 2 + 70, 216);
    ctx.lineTo(w / 2 - 70, 216);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#28473a';
    ctx.font = `900 86px ${FONT_JP}`;
    ctx.fillText('徐', w / 2, 178);
    ctx.fillStyle = '#28473a';
    ctx.font = `900 25px ${FONT_JP}`;
    ctx.fillText('とまって みぎひだり', w / 2, 264);
    ctx.font = `700 21px ${FONT_JP}`;
    ctx.fillText('星町交通対策協議会', w / 2, 308);
  });
  addPlane(g, 0.3, 0.345, glowTex(safety, 0.9), 0.5, 1.7, 0.084, { rz: 0.032, name: 'notice_traffic_safety' });
  // pins
  for (const [x, y, c] of [
    [-0.58, 1.84, '#ef6f5e'],
    [-0.28, 1.84, '#ef6f5e'],
    [-0.13, 1.83, '#f3bf4f'],
    [0.21, 1.83, '#f3bf4f'],
    [0.38, 1.84, '#54b5ae'],
    [0.62, 1.84, '#54b5ae'],
  ]) {
    addSphere(g, 0.03, toon(c, { emissiveMix: 0.28 }), x, y, 0.105, { ws: 10, hs: 7, scale: [1, 1, 0.6] });
  }
  // tiny corner bench pot
  addPotPlant(g, { x: 1.0, z: 0.2, groundY: 0, scale: 0.7, potColor: '#b97254', type: 'bush', flower: '#ffbf67', seed: 88 });
  return g;
}

function plateSign(jp, bg, fg) {
  return makeCanvasTexture(256, 320, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 20);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = `900 68px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...jp];
    chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 56 + i * (250 / chars.length)));
  });
}

export function buildStreet(scene, storeHandles) {
  const root = new THREE.Group();
  root.name = 'street_and_exterior';
  scene.add(root);
  const rnd = mulberry32(20261216);
  const handles = {
    signal: null,
    signalLight: null,
    pylon: null,
    vending: [],
  };

  /* ---------------- neighbor house ---------------- */
  buildNeighborHouse(scene);

  /* ---------------- forecourt: pylon, mirror, signs ---------------- */
  handles.pylon = addPylonSign(root, { x: 4.22, z: 0.58 });
  addTrafficMirror(root, { x: 4.56, z: 1.46, ry: 0.62 });
  addStopSign(root, { x: 4.63, z: 0.03, ry: 0.62 });
  addAFrameBoard(root, { x: 0.34, z: 0.87, ry: -0.08 });
  addUmbrellaStand(root, { x: -2.34, z: 0.78, ry: 0.02 });

  /* ---------------- bikes ---------------- */
  addBicycle(root, { x: -3.58, z: 1.64, ry: 0.035, lean: 0.085, frameColor: '#56ac9c', accent: '#efe3ca' });
  addBicycle(root, { x: -3.28, z: 2.13, ry: -0.045, lean: -0.06, frameColor: '#e595a1', accent: '#f3ead8' });

  /* ---------------- vending machines & recycling ---------------- */
  handles.vending.push(addVendingMachine(root, { x: 3.45, z: 2.79, theme: 'coral', price: 130 }));
  handles.vending.push(addVendingMachine(root, { x: 4.14, z: 2.79, theme: 'blue', price: 150 }));
  addTrashStation(root, { x: 2.48, z: 2.93, ry: 0 });

  /* ---------------- planters & potted greenery ---------------- */
  addPlanterBox(root, { x: -5.72, z: 0.48, w: 1.4, d: 0.33, plants: 4, flowers: ['#ffb065', '#ffdc7d', '#f08a9a'] });
  addPlanterBox(root, { x: -4.16, z: 0.48, w: 1.2, d: 0.33, plants: 3, flowers: ['#ffce6c', '#ff916b'] });
  addPotPlant(root, { x: -6.45, z: 0.58, groundY: GROUND_Y, scale: 0.88, potColor: '#426a7b', type: 'snake', seed: 21 });
  addPotPlant(root, { x: 0.92, z: 0.7, groundY: GROUND_Y, scale: 0.64, potColor: '#c68360', type: 'bush', flower: '#ffc167', seed: 33 });
  // a little chalkboard-style flower bed marker (tiny) next to left planter
  addPotPlant(root, { x: 4.63, z: 2.34, groundY: GROUND_Y, scale: 0.7, potColor: '#356273', type: 'tall', seed: 44 });

  /* ---------------- service alley (east) ---------------- */
  addACUnit(root, { x: 3.62, z: -5.94, ry: Math.PI / 2, scale: 0.94, pipe: true });
  addACUnit(root, { x: 3.6, y: 2.02, z: -6.18, ry: Math.PI / 2, scale: 0.88, pipe: true });
  corrugatedFence(root);
  gasCylinders(root);
  // crates & utility clutter along the alley
  woodCrateBundle(root, 4.05, -9.65, 3, ['#27788a', '#e36656', '#e7b24a'], rnd);
  addCylB(root, 0.05, 0.05, 4.1, toon('#7d8fa5', { emissiveMix: 0.14 }), 3.4, GROUND_Y, -5.08, { radial: 10, hull: true, hullT: 0.018, cast: true });
  for (const yy of [0.75, 1.9, 3.1]) {
    addBoxB(root, 0.22, 0.045, 0.09, toon('#4c627a'), 3.36, GROUND_Y + yy, -5.08, { hull: true, hullT: 0.016 });
  }
  addRoundedB(root, 0.28, 0.36, 0.11, 0.035, toon('#a9b9ca', { emissiveMix: 0.16 }), 3.41, GROUND_Y + 1.25, -4.55, {
    hull: true,
    hullT: 0.02,
    edges: true,
    ry: Math.PI / 2,
  });
  addCylB(root, 0.105, 0.105, 0.03, toon('#31485e', { emissiveMix: 0.12 }), 3.47, GROUND_Y + 1.46, -4.57, { rz: Math.PI / 2, radial: 16 });
  // west wall AC units in the side alley
  addACUnit(root, { x: -6.9, z: -3.25, ry: -Math.PI / 2, scale: 0.9, pipe: true });
  addACUnit(root, { x: -6.9, y: 1.92, z: -4.58, ry: -Math.PI / 2, scale: 0.84, pipe: true });
  woodCrateBundle(root, -8.02, -3.4, 2, ['#e7b24a', '#257f8a'], rnd);
  // roof downpipe at west front corner
  addCylB(root, 0.052, 0.052, 4.02, toon('#b9c6d4', { emissiveMix: 0.15 }), -6.55, GROUND_Y, 0.55, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addTube(root, [[-6.55, 4.16, 0.55], [-6.55, 4.23, 0.4], [-6.55, 4.16, 0.27]], 0.054, toon('#b6c4d2', { emissiveMix: 0.16 }), { segments: 10, radial: 8 });
  for (const yy of [0.9, 2.1, 3.2]) {
    addBoxB(root, 0.17, 0.04, 0.12, toon('#506981'), -6.61, GROUND_Y + yy, 0.55, { hull: true, hullT: 0.014 });
  }

  /* ---------------- west side garden ---------------- */
  blockWall(root, { x0: -11.4, z0: -5.3, x1: -11.4, z1: 1.35, h: 0.76, t: 0.17, color: '#74839c' });
  addHedge(root, { x0: -10.9, z0: -5.0, x1: -10.9, z1: 0.8, h: 0.72, w: 0.64, seed: 7, colors: ['#2b6e68', '#3d8577', '#5da083'] });
  addTree(root, { x: -10.2, z: -2.15, groundY: GROUND_Y, scale: 0.8, seed: 21, colorShift: 1 });
  addPlanterBox(root, { x: -10.15, z: 1.12, w: 1.35, d: 0.42, plants: 3, flowers: ['#ffb263', '#ffd87d'] });
  addPotPlant(root, { x: -11.02, z: 2.0, groundY: GROUND_Y, scale: 0.95, potColor: '#bd765b', type: 'tall', seed: 46 });
  addPotPlant(root, { x: -11.08, z: 2.62, groundY: GROUND_Y, scale: 0.78, potColor: '#3b6273', type: 'snake', seed: 47 });

  /* ---------------- service yard (rear) ---------------- */
  blockWall(root, { x0: -8.52, z0: -11.38, x1: 4.65, z1: -11.38, h: 1.08, t: 0.18, color: '#7a889e' });
  addHedge(root, { x0: -6.25, z0: -11.08, x1: -3.3, z1: -11.08, h: 0.78, w: 0.64, seed: 12 });
  addHedge(root, { x0: 1.75, z0: -11.08, x1: 4.2, z1: -11.08, h: 0.66, w: 0.56, seed: 14, colors: ['#285f61', '#38796f', '#54957c'] });
  backDoor(root);
  dumpster(root);
  woodCrateBundle(root, -2.45, -7.82, 4, ['#257e8e', '#e26355', '#e7b14b', '#2b8d7d'], rnd);
  woodCrateBundle(root, -1.15, -8.52, 2, ['#e7b14b', '#287784'], rnd);
  // flattened cardboard & delivery sack
  addRoundedB(root, 0.78, 0.09, 0.56, 0.035, toon('#b58d60', { emissiveMix: 0.16 }), 2.85, GROUND_Y, -7.7, {
    ry: 0.15,
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: true,
  });
  addBoxB(root, 0.1, 0.095, 0.57, toon('#dfcba5', { emissiveMix: 0.2 }), 2.85, GROUND_Y, -7.7, { ry: 0.15 });
  addRoundedB(root, 0.66, 0.085, 0.52, 0.03, toon('#a77e54', { emissiveMix: 0.15 }), 2.8, GROUND_Y + 0.085, -7.74, {
    ry: -0.09,
    hull: true,
    hullT: 0.02,
    edges: true,
    cast: true,
  });
  // service yard puddle not needed; wet overlay handles it

  /* ---------------- utility poles, wires, lamps, signal ---------------- */
  const P1 = { x: -9.9, z: 3.03, h: 8.45 };
  const P2 = { x: 10.74, z: 2.85, h: 8.9 };
  const P3 = { x: -8.06, z: -9.45, h: 8.2 };
  const P4 = { x: 10.74, z: -8.6, h: 8.3 };
  const p1 = addUtilityPole(root, { ...P1, code: 'H-03', transformer: true });
  const p2 = addUtilityPole(root, { ...P2, code: 'H-04', transformer: true });
  const p3 = addUtilityPole(root, { ...P3, code: 'H-02', transformer: false });
  const p4 = addUtilityPole(root, { ...P4, code: 'H-05', transformer: false });

  const topY = (p, h) => p.h - 0.58 + 0.17 + GROUND_Y * 0;
  const lowY = (p) => p.h - 1.32 + 0.17;
  // Hmm pole vertical positions are local + GROUND_Y: groups placed at groundY
  // so world top arm positions already include groundY. See fix below.
  const gY = GROUND_Y;
  const p1Top = gY + topY(P1);
  const p2Top = gY + topY(P2);
  const p3Top = gY + topY(P3);
  const p4Top = gY + topY(P4);
  const p1Low = gY + lowY(P1);
  const p2Low = gY + lowY(P2);
  const p3Low = gY + lowY(P3);
  const p4Low = gY + lowY(P4);
  const wireRoot = new THREE.Group();
  wireRoot.name = 'overhead_wires';
  root.add(wireRoot);
  // front span: P1 -> P2 (three power lines on top arm + two sagging comm cables)
  for (const dz of [-0.8, 0, 0.8]) {
    addWireSpan(wireRoot, [P1.x, p1Top, P1.z + dz], [P2.x, p2Top, P2.z + dz], 0.72 + Math.abs(dz) * 0.16, 0.022, '#101a2c', 38);
  }
  addWireSpan(wireRoot, [P1.x, p1Low - 0.05, P1.z + 0.18], [P2.x, p2Low - 0.04, P2.z + 0.2], 1.12, 0.029, '#0b1322', 36);
  addWireSpan(wireRoot, [P1.x, p1Low - 0.1, P1.z - 0.18], [P2.x, p2Low - 0.09, P2.z - 0.18], 1.28, 0.025, '#0c1424', 36);
  // west side run: P1 -> P3 (lower arm along local X)
  for (const dx of [-0.8, 0, 0.8]) {
    addWireSpan(wireRoot, [P1.x + dx, p1Low, P1.z], [P3.x + dx, p3Low, P3.z], 0.78 + Math.abs(dx) * 0.12, 0.021, '#111c2e', 34);
  }
  addWireSpan(wireRoot, [P1.x + 0.28, p1Low - 0.08, P1.z - 0.1], [P3.x + 0.28, p3Low - 0.08, P3.z], 1.0, 0.026, '#0c1423', 34);
  // rear span: P3 -> P4 (top arm along Z)
  for (const dz of [-0.8, 0, 0.8]) {
    addWireSpan(wireRoot, [P3.x, p3Top, P3.z + dz], [P4.x, p4Top, P4.z + dz], 0.75 + Math.abs(dz) * 0.13, 0.021, '#111c2e', 36);
  }
  // east side run: P2 -> P4 (lower arm along local X)
  for (const dx of [-0.8, 0, 0.8]) {
    addWireSpan(wireRoot, [P2.x + dx, p2Low, P2.z], [P4.x + dx, p4Low, P4.z], 0.68 + Math.abs(dx) * 0.1, 0.021, '#111c2e', 36);
  }
  addWireSpan(wireRoot, [P2.x + 0.25, p2Low - 0.08, P2.z + 0.12], [P4.x + 0.25, p4Low - 0.08, P4.z + 0.12], 0.94, 0.025, '#0c1423', 36);

  // warm sodium lamp off P1
  const lamp1 = addStreetlightArm(root, {
    poleX: P1.x,
    poleZ: P1.z,
    poleY: gY + 5.7,
    dx: 1,
    dz: 0.12,
    reach: 1.68,
    color: 0xffbd70,
    intensity: 54,
    distance: 18,
    glow: 2.7,
    cool: false,
  });
  // cool LED lamp off P2 over the crossing
  const lamp2 = addStreetlightArm(root, {
    poleX: P2.x,
    poleZ: P2.z,
    poleY: gY + 6.72,
    dx: -1,
    dz: 0.1,
    reach: 1.6,
    color: 0xd3e8ff,
    intensity: 48,
    distance: 17,
    glow: 2.5,
    cool: true,
  });
  // signal arm and head
  const sigArmPts = [
    [P2.x, gY + 6.18, P2.z],
    [P2.x - 0.7, gY + 6.26, P2.z],
    [P2.x - 1.65, gY + 6.22, P2.z],
    [8.38, gY + 6.2, P2.z],
  ];
  addTube(root, sigArmPts, 0.095, BACK_INK, { segments: 20, radial: 7 });
  addTube(root, sigArmPts, 0.062, toon('#3c5069', { emissiveMix: 0.14 }), { segments: 20, radial: 8, cast: true });
  addRod(root, [P2.x - 0.2, gY + 5.55, P2.z], [P2.x - 1.3, gY + 6.18, P2.z], 0.032, toon('#425870', { emissiveMix: 0.14 }), { radial: 8, hull: true, hullT: 0.018 });
  for (const sx of [-0.35, 0.35]) {
    addRod(root, [7.88 + sx, gY + 6.2, P2.z], [7.88 + sx, gY + 5.98, P2.z], 0.03, toon('#334961'), { radial: 8 });
  }
  addRoundedB(root, 0.22, 0.16, 0.2, 0.04, toon('#31475f', { emissiveMix: 0.14 }), 8.38, gY + 6.12, P2.z, { hull: true, hullT: 0.02 });
  const sig = addTrafficSignal(root, { x: 7.88, y: gY + 5.76, z: P2.z + 0.07, ry: 0.13, scale: 1 });
  handles.signal = sig;
  handles.signalLight = addLight(root, 0x32f5c0, 14, 9, 7.9, gY + 5.6, P2.z + 0.7, 2);
  // street name plate on P2
  addStreetNamePlate(root, { x: P2.x - 0.02, y: gY + 3.25, z: P2.z + 0.16, ry: 0.02 });
  // extra small sign plates on P1
  addRoundedB(root, 0.55, 0.19, 0.04, 0.04, toon('#e8dfca', { emissiveMix: 0.16 }), P1.x + 0.02, gY + 2.14, P1.z + 0.17, { hull: true, hullT: 0.016 });

  /* ---------------- near sidewalk details ---------------- */
  addLight(root, 0xffd39c, 11, 7.5, -0.9, 3.2, 1.25, 2); // warm canopy spill
  // extra lamp near the store's west corner? no, keep reflection moody.

  /* ---------------- opposite southwest sidewalk ---------------- */
  addBusStop(root, { x: -3.72, z: 8.98, ry: 0.0 });
  addBench(root, { x: -4.14, z: 10.36, ry: Math.PI, groundY: GROUND_Y, width: 1.48 });
  addTree(root, { x: -6.5, z: 10.18, groundY: GROUND_Y, scale: 0.84, seed: 31, colorShift: 0 });
  parkLantern(root, { x: -5.86, z: 9.16, groundY: GROUND_Y });
  addPlanterBox(root, { x: -2.14, z: 10.72, w: 1.35, d: 0.42, plants: 3, flowers: ['#ffb265', '#ffdc82'], groundY: GROUND_Y });
  addHedge(root, { x0: -10.8, z0: 11.12, x1: -7.55, z1: 11.12, h: 0.62, w: 0.48, seed: 8, colors: ['#2a6863', '#3b8375', '#5a9b80'] });
  addHedge(root, { x0: -5.15, z0: 11.12, x1: -0.55, z1: 11.12, h: 0.66, w: 0.5, seed: 10, colors: ['#2a6863', '#3e8978', '#5da183'] });
  addPotPlant(root, { x: -1.0, z: 9.24, groundY: GROUND_Y, scale: 0.82, potColor: '#b36c53', type: 'bush', flower: '#ffb868', seed: 61 });
  addPotPlant(root, { x: -10.1, z: 10.5, groundY: GROUND_Y, scale: 0.9, potColor: '#3c6576', type: 'snake', seed: 60 });
  addGuardRail(root, { ax: -11.18, az: 8.47, bx: -6.15, bz: 8.47, groundY: GROUND_Y, height: 0.82 });
  addGuardRail(root, { ax: -2.32, az: 8.47, bx: 0.28, bz: 8.47, groundY: GROUND_Y, height: 0.82 });
  addCrossingSign(root, { x: 4.24, z: 8.74, ry: 0.12, groundY: GROUND_Y });
  communityNoticeBoard(root);

  /* ---------------- east sidewalk ---------------- */
  addTree(root, { x: 11.02, z: -3.1, groundY: GROUND_Y, scale: 0.79, seed: 37, colorShift: 1 });
  addHedge(root, { x0: 11.16, z0: -7.2, x1: 11.16, z1: -4.4, h: 0.56, w: 0.42, seed: 15, colors: ['#2a6461', '#3b8175', '#55947e'] });
  eastSidewalkBoxes(root);
  addGuardRail(root, { ax: 10.28, az: -9.95, bx: 10.28, bz: -0.55, groundY: GROUND_Y, height: 0.82 });
  addGuardRail(root, { ax: 10.28, az: 4.55, bx: 10.28, bz: 7.45, groundY: GROUND_Y, height: 0.82 });
  addGuardRail(root, { ax: 10.28, az: 8.95, bx: 10.28, bz: 11.08, groundY: GROUND_Y, height: 0.82 });
  addPotPlant(root, { x: 11.15, z: -10.2, groundY: GROUND_Y, scale: 0.86, potColor: '#bd7a5b', type: 'snake', seed: 71 });
  addPotPlant(root, { x: 10.6, z: -0.35, groundY: GROUND_Y, scale: 0.85, potColor: '#3d6878', type: 'bush', flower: '#ffcf73', seed: 72 });
  // small warm wall lamp / vending spot on the far side for a second warm accent
  addPotPlant(root, { x: 11.16, z: 10.45, groundY: GROUND_Y, scale: 0.8, potColor: '#bb7758', type: 'bush', flower: '#f6a76d', seed: 73 });

  /* ---------------- extra subtle warm point near pylon ---------------- */
  addLight(root, 0xffdfa8, 2.8, 5, 4.05, 4.4, 1.15, 2);

  return { root, handles, lamps: { lamp1, lamp2 } };
}

/**
 * Smoothly-numbered window function used by the traffic signal controller.
 */
export function signalPhase(t) {
  const period = 20.0;
  const edge = 0.28;
  const u = ((t % period) + period) % period;
  const inWindow = (start, end) => {
    let d = u - start;
    if (d < 0) d += period;
    const len = end - start;
    if (d > len + edge) return 0;
    if (d < edge) {
      const s = Math.max(0, Math.min(1, d / edge));
      return s * s * (3 - 2 * s);
    }
    if (d > len) {
      const s = Math.max(0, Math.min(1, (len + edge - d) / edge));
      return s * s * (3 - 2 * s);
    }
    return 1;
  };
  const green = inWindow(0, 8.8);
  const amber = inWindow(8.8, 11.0);
  const red = inWindow(11.0, 20.0);
  return { green, amber, red };
}
