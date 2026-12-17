import {
  THREE,
  toon,
  glowMat,
  glowTex,
  addBoxB,
  addBoxC,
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
  FONT_DISPLAY,
  FONT_JP,
} from './core.js';
import {
  mainSignTexture,
  starBadgeTexture,
  storeFloorTexture,
  posterOden,
  posterMatcha,
  posterCoffee,
  posterKaraage,
} from './textures.js';

export const STORE = {
  x0: -6.7,
  x1: 3.3,
  z0: -7.2,
  z1: 0.3,
  cx: -1.7,
  cz: -3.45,
  width: 10.0,
  depth: 7.5,
  floorY: 0.21,
  glassBottom: 0.66,
  glassTop: 3.36,
  wallTop: 4.02,
  roofTop: 4.2,
  signY0: 3.64,
  signY1: 4.88,
};

const CREAM = '#d7cbb8';
const CREAM_LIGHT = '#e6d8bd';
const FRAME = '#173149';
const PLINTH = '#15566b';
const PLINTH_DARK = '#0c3b50';
const SIGN_NAVY = '#10273e';
const CANOPY = '#1a3b52';
const CANOPY_DARK = '#102337';

/* ------------------------------------------------------------------ */
/*  Rain-streaked glass shader                                         */
/* ------------------------------------------------------------------ */

function createRainGlassMaterial() {
  return new THREE.ShaderMaterial({
    name: 'RainGlass',
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: 3.17 },
      uStrength: { value: 1.0 },
      uRain: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uStrength;
      uniform float uRain;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 uv = vUv;
        // faint cool glass tint, a little denser near the top
        float topness = smoothstep(0.0, 1.0, uv.y);
        vec3 col = mix(vec3(0.24, 0.42, 0.64), vec3(0.38, 0.58, 0.76), topness);
        float alpha = 0.022 + 0.012 * topness;

        // long soft diagonal reflection streaks
        float diag = uv.x * 0.72 + uv.y * 0.52;
        float b1 = smoothstep(0.085, 0.0, abs(fract(diag * 1.08 + 0.18 + uSeed * 0.11) - 0.5));
        float b2 = smoothstep(0.032, 0.0, abs(fract(diag * 2.35 + 0.57 + uSeed * 0.07) - 0.5));
        float b3 = smoothstep(0.022, 0.0, abs(fract(diag * 3.9 + 0.29) - 0.5));
        float bands = (b1 * 0.075 + b2 * 0.04 + b3 * 0.022) * smoothstep(0.0, 0.2, uv.y);
        col += vec3(0.52, 0.70, 0.88) * bands * 0.8;
        alpha += bands * 1.05;

        // sliding drops with trailing wakes
        for (int lk = 0; lk < 2; lk++) {
          float cols = (lk == 0) ? 8.0 : 14.0;
          float cx = uv.x * cols + uSeed * 3.1 + float(lk) * 1.9;
          float id = floor(cx);
          float fx = fract(cx) - 0.5;
          float rnd = hash21(vec2(id + float(lk) * 7.0, uSeed * 13.0 + float(lk)));
          float isOn = step(0.34, hash21(vec2(id * 1.93 + 3.1, float(lk) * 3.7 + uSeed)));
          float spd = 0.022 + 0.058 * rnd;
          float off = rnd * 9.0;
          float head = 1.0 - fract(uTime * spd + off + float(lk) * 0.31);
          float wob = sin(uv.y * 21.0 + id * 4.1 + float(lk)) * 0.075 + sin(uv.y * 47.0 + id * 1.3) * 0.027;
          float dx = fx - wob * 0.28;
          float above = uv.y - head;
          float trail = smoothstep(0.0, 0.014, above) * smoothstep(0.34, 0.0, above);
          trail *= smoothstep(0.068, 0.0, abs(dx)) * isOn;
          float headDrop = smoothstep(0.05, 0.0, length(vec2(dx, (uv.y - head) * cols * 0.62))) * isOn;
          float beads = smoothstep(0.04, 0.0, abs(fract(above * 17.0 + id * 0.73) - 0.5));
          beads *= smoothstep(0.075, 0.01, abs(dx)) * isOn * step(0.0, above) * step(above, 0.36);
          float lit = trail * 0.22 + headDrop * 0.88 + beads * 0.26;
          alpha += lit * 0.58 * uRain;
          col += vec3(0.52, 0.74, 0.9) * lit * 0.8 * uRain;
        }

        // static beads of water catching the store lights
        vec2 g = uv * vec2(38.0, 24.0) + uSeed * 5.0 + floor(uTime * 0.11) * 0.0;
        vec2 gid = floor(g);
        vec2 gf = fract(g) - 0.5;
        float rnd2 = hash21(gid + 7.3);
        vec2 jitter = (vec2(hash21(gid + 1.7), hash21(gid + 4.3)) - 0.5) * 0.5;
        float bead = smoothstep(0.19, 0.05, length(gf + jitter));
        float lit2 = bead * step(0.8, rnd2) * 0.48;
        alpha += lit2 * 0.4 * uRain;
        col += vec3(0.62, 0.8, 0.95) * lit2 * uRain;

        alpha *= uStrength;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.58));
      }
    `,
  });
}

/* ------------------------------------------------------------------ */
/*  Local canvas textures                                              */
/* ------------------------------------------------------------------ */

function doorMatTexture() {
  return makeCanvasTexture(640, 280, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.fillStyle = '#17465b';
    ctx.fill();
    ctx.save();
    roundRect(ctx, 0, 0, w, h, 26);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(0, i * 6, w, 2);
    }
    ctx.fillStyle = '#2d6b7e';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#efb74f';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#e96858';
    ctx.fillRect(0, h - 34, w, 12);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,242,209,0.72)';
    ctx.lineWidth = 5;
    roundRect(ctx, 18, 46, w - 36, h - 92, 18);
    ctx.stroke();
    ctx.fillStyle = '#ffd16a';
    drawStar(ctx, 108, 140, 38, 17);
    ctx.fill();
    ctx.fillStyle = '#fff1d5';
    ctx.font = `900 68px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI MART', 170, 138);
    ctx.fillStyle = '#9bd8cf';
    ctx.font = `700 25px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.fillText('いらっしゃいませ  ·  WELCOME', w / 2, 194);
  });
}

function doorStickerTexture(kind) {
  return makeCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (kind === 'auto') {
      roundRect(ctx, 8, 20, w - 16, h - 40, 42);
      ctx.fillStyle = 'rgba(20,48,66,0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,242,214,0.72)';
      ctx.lineWidth = 5;
      roundRect(ctx, 18, 30, w - 36, h - 60, 34);
      ctx.stroke();
      fittedText(ctx, '自動ドア  ·  AUTO DOOR', 256, 82, 410, 52, FONT_JP, '900', { fill: '#fff1d4' });
    } else {
      roundRect(ctx, 8, 16, w - 16, h - 32, 36);
      ctx.fillStyle = 'rgba(238,102,88,0.95)';
      ctx.fill();
      ctx.fillStyle = '#fff4dd';
      drawStar(ctx, 62, 82, 32, 14);
      ctx.fill();
      fittedText(ctx, 'OPEN 24 HOURS', 292, 82, 390, 56, FONT_DISPLAY, '900', { fill: '#fff4dd' });
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Rooftop pieces                                                     */
/* ------------------------------------------------------------------ */

function buildRoofUnit(parent, x, z, w, h, d, ry, fans) {
  const g = new THREE.Group();
  g.position.set(x, STORE.roofTop, z);
  g.rotation.y = ry;
  parent.add(g);

  const body = toon('#a7b7cc', { emissiveMix: 0.12 });
  // skid rails
  addBoxB(g, w + 0.1, 0.09, 0.13, toon('#33465e'), 0, 0, -d * 0.32, { hull: true, hullT: 0.02, edges: true });
  addBoxB(g, w + 0.1, 0.09, 0.13, toon('#33465e'), 0, 0, d * 0.32, { hull: true, hullT: 0.02, edges: true });
  // body
  addRoundedB(g, w, h, d, 0.07, body, 0, 0.09, 0, {
    hull: true,
    hullT: 0.026,
    cast: true,
    name: 'rooftop_hvac',
  });
  // lid & seam
  addRoundedB(g, w + 0.04, 0.075, d + 0.04, 0.05, toon('#bcc9da', { emissiveMix: 0.12 }), 0, 0.09 + h - 0.005, 0, {
    hull: true,
    hullT: 0.02,
  });
  addBoxB(g, w - 0.16, 0.016, d + 0.05, toon('#4b5e78'), 0, 0.09 + h * 0.5, 0, {});

  // fan opening
  const topY = 0.09 + h + 0.07;
  addCylB(g, Math.min(w, d) * 0.33, Math.min(w, d) * 0.33, 0.025, toon('#1d2a3e'), 0, topY, 0, {
    radial: 24,
    hull: false,
  });
  addTorus(g, Math.min(w, d) * 0.345, 0.034, 8, 28, toon('#d5dfe9'), 0, topY + 0.035, 0, { rx: Math.PI / 2 });
  // fan blades
  const fan = new THREE.Group();
  fan.position.set(0, topY + 0.052, 0);
  g.add(fan);
  const bladeMat = toon('#70839c', { emissiveMix: 0.08 });
  const bladeCount = 5;
  const bladeLen = Math.min(w, d) * 0.275;
  for (let i = 0; i < bladeCount; i++) {
    const b = addBoxB(fan, bladeLen, 0.016, 0.095, bladeMat, bladeLen * 0.52, -0.008, 0, { rz: 0.3, hull: false, cast: false });
    const holder = new THREE.Group();
    holder.rotation.y = (i / bladeCount) * Math.PI * 2;
    holder.add(b);
    fan.add(holder);
  }
  addCylB(fan, 0.085, 0.085, 0.045, toon('#c5d3e2'), 0, -0.02, 0, { radial: 14 });
  fans.push({ group: fan, speed: 1.25 + fans.length * 0.23 });

  // protective grille
  const grilleMat = toon('#d4dfea', { emissiveMix: 0.08 });
  const gr = Math.min(w, d) * 0.345;
  for (let i = -2; i <= 2; i++) {
    const zz = i * gr * 0.32;
    const half = Math.sqrt(Math.max(0.01, gr * gr - zz * zz));
    addBoxB(g, half * 2, 0.018, 0.02, grilleMat, 0, topY + 0.086, zz, {});
  }
  addBoxB(g, 0.024, 0.02, gr * 2, grilleMat, 0, topY + 0.09, 0, {});

  // louvres on the south face (+z) and outer face (+x)
  const louvre = toon('#425771');
  for (let i = 0; i < 6; i++) {
    addBoxB(g, w * 0.62, 0.035, 0.018, louvre, -w * 0.1, 0.2 + i * 0.075, d / 2 + 0.004, {});
    addBoxB(g, 0.018, 0.035, d * 0.55, louvre, w / 2 + 0.004, 0.2 + i * 0.075, 0, {});
  }
  addBoxB(g, w * 0.74, 0.46, 0.022, toon('#8fa2ba'), -w * 0.08, 0.2, d / 2 + 0.001, {});
  // little badge
  addPlane(g, 0.22, 0.22, glowTex(starBadgeTexture(), 0.96), -w * 0.32, 0.52, d / 2 + 0.018, {
    name: 'hvac_badge',
  });
  // pipe stub
  addCylB(g, 0.045, 0.045, 0.38, toon('#c19a68'), w * 0.34, 0.12, -d * 0.25, { radial: 10, hull: true, hullT: 0.016 });
  addCylB(g, 0.063, 0.063, 0.06, toon('#e0b98a'), w * 0.34, 0.48, -d * 0.25, { radial: 10 });
  return g;
}

function buildRoofDetails(parent, handles) {
  const roofTop = STORE.roofTop;
  // roof membrane seams
  const seam = toon('#33435e', { emissiveMix: 0.05 });
  for (const x of [-5.45, -3.8, -2.15, -0.5, 1.15, 2.7]) {
    addBoxB(parent, 0.028, 0.008, 6.95, seam, x, roofTop, -3.45, {});
  }
  for (const z of [-6.2, -4.55, -2.9, -1.25, 0.0]) {
    addBoxB(parent, 9.7, 0.008, 0.028, seam, -1.7, roofTop, z, {});
  }
  // parapets
  const parapet = '#8798b1';
  addBoxB(parent, 0.15, 0.27, 7.52, parapet, -6.62, roofTop, -3.45, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  addBoxB(parent, 0.15, 0.27, 7.52, parapet, 3.22, roofTop, -3.45, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  addBoxB(parent, 9.69, 0.27, 0.15, parapet, -1.7, roofTop, -7.12, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  // metal coping
  const coping = toon('#bccadc', { emissiveMix: 0.12 });
  addBoxB(parent, 0.21, 0.035, 7.56, coping, -6.62, roofTop + 0.27, -3.45, { hull: true, hullT: 0.016 });
  addBoxB(parent, 0.21, 0.035, 7.56, coping, 3.22, roofTop + 0.27, -3.45, { hull: true, hullT: 0.016 });
  addBoxB(parent, 9.7, 0.035, 0.21, coping, -1.7, roofTop + 0.27, -7.12, { hull: true, hullT: 0.016 });

  // HVAC units
  buildRoofUnit(parent, -4.55, -4.35, 1.62, 0.78, 1.12, 0, handles.fans);
  buildRoofUnit(parent, -0.35, -2.52, 1.38, 0.7, 1.02, 0.06, handles.fans);

  // roof hatch
  const hatch = new THREE.Group();
  hatch.position.set(1.68, roofTop, -1.0);
  parent.add(hatch);
  addBoxB(hatch, 0.9, 0.22, 0.86, toon('#7688a3', { emissiveMix: 0.1 }), 0, 0, 0, {
    hull: true,
    edges: true,
    cast: true,
  });
  addBoxB(hatch, 0.8, 0.055, 0.76, toon('#9eb0c8', { emissiveMix: 0.1 }), 0, 0.22, 0, {
    hull: true,
    edges: true,
    cast: true,
  });
  addRod(hatch, [0.22, 0.3, 0.27], [0.22, 0.39, 0.37], 0.018, toon('#dce5ef'), { hull: false });
  addRod(hatch, [-0.22, 0.3, 0.27], [-0.22, 0.39, 0.37], 0.018, toon('#dce5ef'), { hull: false });

  // mushroom vents and exhaust pipes
  const ventSpecs = [
    [-2.55, -6.35, 0.42],
    [0.85, -5.75, 0.52],
    [-5.25, -1.25, 0.34],
  ];
  for (const [x, z, hh] of ventSpecs) {
    addCylB(parent, 0.085, 0.105, hh, toon('#8ea0b9', { emissiveMix: 0.12 }), x, roofTop, z, {
      radial: 12,
      hull: true,
      hullT: 0.02,
    });
    addCylB(parent, 0.2, 0.12, 0.09, toon('#b7c6d8', { emissiveMix: 0.12 }), x, roofTop + hh, z, {
      radial: 14,
      hull: true,
      hullT: 0.02,
    });
  }
  // tall thin mast with weather vane
  addRod(parent, [-2.8, roofTop, -6.7], [-2.8, roofTop + 1.35, -6.7], 0.025, toon('#aebcd0'), { hull: true, cast: true });
  addRod(parent, [-3.08, roofTop + 1.2, -6.7], [-2.5, roofTop + 1.2, -6.7], 0.016, toon('#c9d5e4'), {});
  addBoxB(parent, 0.24, 0.07, 0.03, toon('#ffd16a', { emissiveMix: 0.3 }), -2.55, roofTop + 1.165, -6.7, {});
  // conduit run
  addBoxB(parent, 3.3, 0.035, 0.06, toon('#536782'), -2.55, roofTop + 0.025, -3.45, {});
  addBoxB(parent, 0.06, 0.035, 2.15, toon('#536782'), -0.93, roofTop + 0.025, -4.5, {});
  // puddle sheen on the flat roof
  const sheenMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#5578a8').multiplyScalar(0.44),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  for (const [x, z, rx, rz] of [
    [0.85, -3.75, 0.9, 0.35],
    [-2.8, -1.05, 0.6, 0.28],
    [1.9, -5.75, 0.55, 0.4],
  ]) {
    const m = addPlane(parent, 2, 2, sheenMat, x, roofTop + 0.012, z, { rx: -Math.PI / 2, ry: 0.12 });
    m.scale.set(rx, rz, 1);
    m.renderOrder = 2;
  }
}

/* ------------------------------------------------------------------ */
/*  Door assembly                                                      */
/* ------------------------------------------------------------------ */

function buildDoorPanel(root, glassMat, side) {
  const panelW = 0.96;
  const panelH = 3.085;
  const g = new THREE.Group();
  g.name = side === 'left' ? 'automatic_door_left' : 'automatic_door_right';
  g.position.set(side === 'left' ? -1.36 : -0.44, 0.218, side === 'left' ? 0.338 : 0.36);
  root.add(g);

  const frameMat = toon('#1b344b', { emissiveMix: 0.08 });
  addBoxB(g, panelW, 0.068, 0.06, frameMat, 0, 0, 0, { hull: true, hullT: 0.018, edges: true });
  addBoxB(g, panelW, 0.078, 0.06, frameMat, 0, panelH - 0.078, 0, { hull: true, hullT: 0.018, edges: true });
  addBoxB(g, 0.06, panelH, 0.06, frameMat, -panelW / 2 + 0.03, 0, 0, { hull: true, hullT: 0.018, edges: true });
  addBoxB(g, 0.06, panelH, 0.06, frameMat, panelW / 2 - 0.03, 0, 0, { hull: true, hullT: 0.018, edges: true });
  // thin mid rail and kick plate
  addBoxB(g, panelW - 0.12, 0.028, 0.045, frameMat, 0, 0.068, 0, {});
  addBoxB(g, panelW - 0.12, 0.085, 0.02, toon('#b6c4d6', { emissiveMix: 0.1 }), 0, 0.075, 0.022, {});

  const glass = addPlane(g, panelW - 0.115, panelH - 0.22, glassMat, 0, 0.068 + (panelH - 0.22) / 2, 0.0, {
    name: `${side}_door_glass`,
  });
  glass.material = glassMat;

  // safety brand belt applied to the glass
  const beltY = 1.22;
  const belt = addPlane(g, panelW - 0.13, 0.115, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#168a92').multiplyScalar(0.9),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  }), 0, beltY, 0.008, { name: 'door_brand_belt' });
  belt.renderOrder = 4;
  const belt2 = addPlane(g, panelW - 0.13, 0.036, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f0745c').multiplyScalar(0.95),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  }), 0, beltY - 0.09, 0.009, {});
  belt2.renderOrder = 4;
  const belt3 = addPlane(g, panelW - 0.13, 0.022, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffd06a').multiplyScalar(0.95),
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  }), 0, beltY - 0.13, 0.01, {});
  belt3.renderOrder = 4;

  // door stickers & emblem
  if (side === 'left') {
    addPlane(g, 0.28, 0.28, glowTex(starBadgeTexture(), 0.98, { transparent: false }), -0.23, 1.64, 0.013, {});
    const tex = doorStickerTexture('auto');
    const sticker = addPlane(g, 0.56, 0.175, glowTex(tex, 1.0, { transparent: true, depthWrite: false }), 0.08, 1.62, 0.014, {});
    sticker.renderOrder = 5;
  } else {
    const tex = doorStickerTexture('open');
    const sticker = addPlane(g, 0.6, 0.187, glowTex(tex, 1.05, { transparent: true, depthWrite: false }), 0.0, 1.62, 0.014, {});
    sticker.renderOrder = 5;
  }
  // vertical pull bar (subtle)
  addBoxB(g, 0.026, 0.62, 0.026, toon('#c5d2e2', { emissiveMix: 0.08 }), side === 'left' ? 0.37 : -0.37, 1.0, 0.045, {
    hull: true,
    hullT: 0.012,
    radial: 8,
  });
  return g;
}

/* ------------------------------------------------------------------ */
/*  Window poster helper                                               */
/* ------------------------------------------------------------------ */

function addWindowPoster(root, tex, x, y, w, h, rot = 0, intensity = 1.0) {
  const m = addPlane(root, w, h, glowTex(tex, intensity, { transparent: false }), x, y, 0.322, {
    name: 'window_poster',
  });
  m.rotation.z = rot;
  m.renderOrder = 2;
  // tiny strips of mounting tape at the top corners
  for (const sx of [-1, 1]) {
    const tape = addPlane(root, w * 0.16, h * 0.035, new THREE.MeshBasicMaterial({
      color: 0xf1e4c8,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }), x + sx * w * 0.38, y + h * 0.5 + 0.005, 0.324, {});
    tape.rotation.z = rot + sx * -0.32;
    tape.renderOrder = 3;
  }
  return m;
}

/* ------------------------------------------------------------------ */
/*  Building shell                                                     */
/* ------------------------------------------------------------------ */

export function buildBuilding(root) {
  const S = STORE;
  const handles = {
    fans: [],
    blinkers: [],
    doors: [],
    signMat: null,
  };
  const FL = S.floorY;
  const glassMat = createRainGlassMaterial();
  handles.glassMat = glassMat;

  /* ---------------- interior floor & ceiling ---------------- */
  addPlane(root, 9.62, 7.25, glowTex(storeFloorTexture(), 0.8), -1.7, FL + 0.004, -3.385, {
    rx: -Math.PI / 2,
    name: 'store_floor_vinyl',
    receive: false,
  });
  addPlane(root, 9.64, 7.27, new THREE.MeshBasicMaterial({ color: 0xb9a88e }), -1.7, 3.56, -3.385, {
    rx: Math.PI / 2,
    name: 'store_ceiling',
    receive: false,
  });
  // ceiling perimeter shadow gap
  const ceilTrim = toon('#b7a68b', { emissiveMix: 0.16 });
  addBoxB(root, 9.64, 0.045, 0.09, ceilTrim, -1.7, 3.52, 0.2, {});
  addBoxB(root, 9.64, 0.045, 0.09, ceilTrim, -1.7, 3.52, -6.97, {});
  addBoxB(root, 0.09, 0.045, 7.27, ceilTrim, -6.47, 3.52, -3.385, {});
  addBoxB(root, 0.09, 0.045, 7.27, ceilTrim, 3.07, 3.52, -3.385, {});

  // luminous ceiling panels
  const panelMat = glowMat('#fff0d2', 2.35);
  const panelFrameMat = toon('#b9a688', { emissiveMix: 0.2 });
  for (const x of [-5.1, -3.3, -1.5, 0.3, 2.08]) {
    for (const z of [-1.92, -4.92]) {
      addBoxB(root, 1.52, 0.028, 0.46, panelFrameMat, x, 3.532, z, {});
      addPlane(root, 1.40, 0.34, panelMat, x, 3.512, z, { rx: Math.PI / 2, receive: false });
      // slim diffuser bars
      addBoxB(root, 1.41, 0.012, 0.022, toon('#f7e8c8', { emissiveMix: 0.4 }), x, 3.497, z, {});
    }
  }

  /* ---------------- walls ---------------- */
  const wallOpts = { hull: true, edges: true, cast: true, emissiveMix: 0.15 };
  // west wall
  addBoxB(root, 0.18, 3.86, 7.5, CREAM, S.x0 + 0.09, 0.16, S.cz, { ...wallOpts, name: 'west_wall' });
  // back wall
  addBoxB(root, 10.0, 3.86, 0.18, CREAM_LIGHT, S.cx, 0.16, S.z0 + 0.09, { ...wallOpts, name: 'back_wall' });
  // east wall: north solid section + south corner pillar
  addBoxB(root, 0.18, 3.86, 2.30, CREAM, S.x1 - 0.09, 0.16, S.z0 + 1.15, { ...wallOpts, name: 'east_wall_north' });
  addBoxB(root, 0.18, 3.86, 0.85, CREAM, S.x1 - 0.09, 0.16, -0.125, { ...wallOpts, name: 'east_corner_pillar' });
  // east header above glass
  addBoxB(root, 0.22, 0.66, 4.35, '#16495f', S.x1 - 0.07, 3.36, -2.725, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.15,
  });
  // side plinth overlays
  addBoxB(root, 0.06, 0.5, 7.5, PLINTH, S.x1 + 0.025, 0.16, S.cz, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  addBoxB(root, 0.06, 0.5, 7.5, PLINTH, S.x0 - 0.025, 0.16, S.cz, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  addBoxB(root, 10.0, 0.5, 0.06, PLINTH, S.cx, 0.16, S.z0 - 0.025, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.12,
  });
  // side plinth caps
  const capMat = '#e1d4bc';
  addBoxB(root, 0.1, 0.04, 7.52, capMat, S.x1 + 0.03, 0.65, S.cz, { hull: true, hullT: 0.016, edges: true, emissiveMix: 0.15 });
  addBoxB(root, 0.1, 0.04, 7.52, capMat, S.x0 - 0.03, 0.65, S.cz, { hull: true, hullT: 0.016, edges: true, emissiveMix: 0.15 });
  addBoxB(root, 10.0, 0.04, 0.1, capMat, S.cx, 0.65, S.z0 - 0.03, { hull: true, hullT: 0.016, edges: true, emissiveMix: 0.15 });
  // seam lines along the east & west plinths
  for (const zz of [-6.45, -5.25, -4.05, -2.85, -1.65, -0.45]) {
    addBoxB(root, 0.012, 0.47, 0.024, PLINTH_DARK, S.x1 + 0.056, 0.165, zz, {});
    addBoxB(root, 0.012, 0.47, 0.024, PLINTH_DARK, S.x0 - 0.056, 0.165, zz, {});
  }

  // exterior brand stripes wrapping the solid sides
  const addSideStripesZ = (x, z, len) => {
    addBoxB(root, 0.014, 0.07, len, '#15939b', x, 2.95, z, { emissiveMix: 0.2 });
    addBoxB(root, 0.014, 0.055, len, '#ed6d59', x, 2.895, z, { emissiveMix: 0.2 });
    addBoxB(root, 0.014, 0.045, len, '#f6ad42', x, 2.85, z, { emissiveMix: 0.2 });
  };
  addSideStripesZ(S.x1 + 0.003, S.z0 + 1.15, 2.26);
  addSideStripesZ(S.x0 - 0.003, S.cz, 7.46);
  addBoxB(root, 10.0, 0.07, 0.014, '#15939b', S.cx, 2.95, S.z0 - 0.003, { emissiveMix: 0.2 });
  addBoxB(root, 10.0, 0.055, 0.014, '#ed6d59', S.cx, 2.895, S.z0 - 0.003, { emissiveMix: 0.2 });
  addBoxB(root, 10.0, 0.045, 0.014, '#f6ad42', S.cx, 2.85, S.z0 - 0.003, { emissiveMix: 0.2 });

  // downpipe at east back corner
  const pipeMat = toon('#b8c4d3', { emissiveMix: 0.12 });
  addCylB(root, 0.055, 0.055, 3.98, pipeMat, 3.4, 0.2, -7.04, { radial: 10, hull: true, hullT: 0.018, cast: true });
  addRod(root, [3.4, 4.1, -7.04], [3.4, 4.24, -6.86], 0.055, pipeMat, {});
  addRod(root, [3.4, 0.28, -7.04], [3.4, 0.16, -6.84], 0.055, pipeMat, {});
  for (const yy of [1.05, 2.25, 3.35]) {
    addBoxB(root, 0.16, 0.04, 0.11, toon('#536a84'), 3.35, yy, -7.04, {});
  }

  /* ---------------- front facade ---------------- */
  const frontZ = 0.2;
  addBoxB(root, 0.34, 3.86, 0.25, CREAM_LIGHT, -6.53, 0.16, frontZ, { ...wallOpts, name: 'front_pillar_left' });
  addBoxB(root, 0.16, 3.86, 0.25, CREAM_LIGHT, -1.94, 0.16, frontZ, { ...wallOpts, name: 'door_pillar_left' });
  addBoxB(root, 0.24, 3.86, 0.25, CREAM_LIGHT, 0.18, 0.16, frontZ, { ...wallOpts, name: 'door_pillar_right' });
  addBoxB(root, 0.34, 3.86, 0.25, CREAM_LIGHT, 3.13, 0.16, frontZ, { ...wallOpts, name: 'front_pillar_right' });
  // header band behind the canopy
  addBoxB(root, 9.32, 0.66, 0.25, '#16495f', S.cx, 3.36, 0.195, {
    hull: true,
    edges: true,
    cast: true,
    emissiveMix: 0.14,
    name: 'front_header',
  });
  // accent strip along header bottom
  addBoxB(root, 9.3, 0.035, 0.02, '#f4b24c', S.cx, 3.385, 0.324, { emissiveMix: 0.35 });

  // front plinth: split around the doorway
  const addFrontPlinth = (x0, x1) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    addBoxB(root, w, 0.5, 0.1, PLINTH, cx, 0.16, 0.31, {
      hull: true,
      edges: true,
      cast: true,
      emissiveMix: 0.12,
    });
    addBoxB(root, w, 0.04, 0.12, capMat, cx, 0.642, 0.315, {
      hull: true,
      hullT: 0.016,
      edges: true,
      emissiveMix: 0.15,
    });
    const n = Math.round(w / 1.0);
    for (let i = 1; i < n; i++) {
      addBoxB(root, 0.014, 0.47, 0.014, PLINTH_DARK, x0 + (w * i) / n, 0.165, 0.361, {});
    }
    // subtle horizontal accent line on the tiled base
    addBoxB(root, w, 0.025, 0.012, '#24a8a5', cx, 0.598, 0.364, { emissiveMix: 0.3 });
  };
  addFrontPlinth(-6.7, -1.86);
  addFrontPlinth(0.06, 3.3);
  // tiny star emblems on the outer plinth panels
  addPlane(root, 0.24, 0.24, glowTex(starBadgeTexture(), 0.94), -6.08, 0.43, 0.366, {});
  addPlane(root, 0.24, 0.24, glowTex(starBadgeTexture(), 0.94), 2.7, 0.43, 0.366, {});

  // sills & mullions
  const frameMat = toon(FRAME, { emissiveMix: 0.1 });
  const frameOpts = { hull: true, hullT: 0.02, edges: true, cast: true, emissiveMix: 0.1 };
  // lower sills
  addBoxB(root, 4.34, 0.075, 0.16, FRAME, -4.19, 0.625, 0.285, frameOpts);
  addBoxB(root, 2.66, 0.075, 0.16, FRAME, 1.63, 0.625, 0.285, frameOpts);
  // vertical mullions
  addBoxB(root, 0.085, 2.66, 0.13, FRAME, -4.92, 0.67, 0.3, frameOpts);
  addBoxB(root, 0.085, 2.66, 0.13, FRAME, -3.42, 0.67, 0.3, frameOpts);
  addBoxB(root, 0.085, 2.66, 0.13, FRAME, 1.64, 0.67, 0.3, frameOpts);
  // top window frames
  addBoxB(root, 4.34, 0.07, 0.13, FRAME, -4.19, 3.335, 0.3, frameOpts);
  addBoxB(root, 2.66, 0.07, 0.13, FRAME, 1.63, 3.335, 0.3, frameOpts);
  // door surround
  addBoxB(root, 1.98, 0.085, 0.18, FRAME, -0.9, 3.305, 0.3, frameOpts);
  addBoxB(root, 0.07, 2.66, 0.14, FRAME, -1.845, 0.665, 0.3, frameOpts);
  addBoxB(root, 0.07, 2.66, 0.14, FRAME, 0.045, 0.665, 0.3, frameOpts);
  // door threshold
  addBoxB(root, 1.84, 0.03, 0.11, toon('#a2b2c9', { emissiveMix: 0.14 }), -0.9, 0.18, 0.3, {
    hull: true,
    hullT: 0.012,
    edges: true,
    cast: false,
  });
  // upper door track housing
  addBoxB(root, 2.1, 0.1, 0.12, toon('#11293e', { emissiveMix: 0.08 }), -0.9, 3.3, 0.345, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });

  // window glass panes
  const paneDefs = [
    [-5.66, 1.40],
    [-4.17, 1.42],
    [-2.70, 1.36],
    [0.95, 1.30],
    [2.32, 1.28],
  ];
  for (const [x, w] of paneDefs) {
    const pane = addPlane(root, w, 2.70, glassMat, x, 2.01, 0.332, {
      name: 'storefront_glass',
      renderOrder: 5,
      receive: false,
    });
    pane.renderOrder = 5;
  }
  // east face glass panes
  const eastPaneDefs = [
    [-3.81, 2.08],
    [-1.64, 2.08],
  ];
  for (const [z, w] of eastPaneDefs) {
    const pane = addPlane(root, w, 2.67, glassMat, 3.3, 2.005, z, {
      ry: Math.PI / 2,
      name: 'east_glass',
      receive: false,
    });
    pane.renderOrder = 5;
  }
  // east window framing
  const eastFrameOpts = { ...frameOpts };
  addBoxB(root, 0.16, 0.07, 4.35, FRAME, 3.305, 0.625, -2.725, eastFrameOpts);
  addBoxB(root, 0.16, 0.075, 4.35, FRAME, 3.305, 3.32, -2.725, eastFrameOpts);
  addBoxB(root, 0.16, 2.68, 0.09, FRAME, 3.315, 0.665, -4.88, eastFrameOpts);
  addBoxB(root, 0.16, 2.68, 0.09, FRAME, 3.315, 0.665, -0.57, eastFrameOpts);
  addBoxB(root, 0.16, 2.68, 0.085, FRAME, 3.315, 0.665, -2.725, eastFrameOpts);

  // window posters, placed just behind the glass
  addWindowPoster(root, posterOden(), -5.62, 2.44, 0.62, 0.87, 0.015, 1.0);
  addWindowPoster(root, posterMatcha(), -4.11, 2.5, 0.55, 0.78, -0.02, 1.0);
  addWindowPoster(root, posterCoffee(), 0.93, 2.5, 0.54, 0.76, 0.02, 1.0);
  addWindowPoster(root, posterKaraage(), 2.31, 2.48, 0.58, 0.82, -0.018, 1.0);
  // small round 24H decal on the third pane
  const decal24 = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,244,219,0.92)';
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#128e95';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fillStyle = '#14314b';
    ctx.font = `900 94px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24H', 128, 112);
    ctx.fillStyle = '#ee6658';
    ctx.font = `900 31px ${FONT_JP}`;
    ctx.fillText('営業中', 128, 178);
  });
  addPlane(root, 0.31, 0.31, glowTex(decal24, 1.0, { transparent: true, depthWrite: false }), -2.55, 1.0, 0.319, {
    renderOrder: 4,
  });

  // automatic sliding doors
  const doorLeft = buildDoorPanel(root, glassMat, 'left');
  const doorRight = buildDoorPanel(root, glassMat, 'right');
  handles.doorLeft = doorLeft;
  handles.doorRight = doorRight;
  // sensor pod
  addRoundedB(root, 0.28, 0.075, 0.1, 0.025, toon('#0e2134', { emissiveMix: 0.05 }), -0.9, 3.235, 0.39, {
    hull: true,
    hullT: 0.018,
  });
  addBoxB(root, 0.1, 0.02, 0.045, toon('#1c334a'), -0.9, 3.223, 0.415, {});
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5c55').multiplyScalar(1.6), toneMapped: false });
  addSphere(root, 0.018, ledMat, -0.79, 3.262, 0.441, { ws: 8, hs: 6 });
  handles.doorLedMat = ledMat;
  const ledGlow = addHalo(root, 0xff625a, 0.18, -0.79, 3.262, 0.455, { intensity: 1.5, opacity: 0.75 });
  handles.doorLedGlow = ledGlow;

  // door mat
  addRoundedB(root, 1.86, 0.035, 0.82, 0.045, toon('#103448', { emissiveMix: 0.08 }), -0.9, 0.166, 0.9, {
    hull: true,
    hullT: 0.018,
    cast: false,
  });
  addPlane(root, 1.8, 0.76, glowTex(doorMatTexture(), 0.86), -0.9, 0.204, 0.9, {
    rx: -Math.PI / 2,
    name: 'door_mat',
    receive: false,
  });

  /* ---------------- sign ---------------- */
  addRoundedB(root, 10.0, 1.23, 0.25, 0.09, toon(SIGN_NAVY, { emissiveMix: 0.05 }), -1.7, 3.64, 0.385, {
    hull: true,
    hullT: 0.03,
    edges: false,
    cast: true,
    name: 'sign_housing',
  });
  // crown & underside trims
  addBoxB(root, 10.08, 0.075, 0.34, '#1d4058', -1.7, 4.88, 0.4, {
    hull: true,
    hullT: 0.022,
    edges: true,
    cast: true,
    emissiveMix: 0.14,
  });
  addBoxB(root, 10.02, 0.05, 0.3, '#0b1f33', -1.7, 3.6, 0.4, {
    hull: true,
    hullT: 0.018,
    edges: false,
    emissiveMix: 0.08,
  });
  // brass side caps
  addBoxB(root, 0.085, 1.15, 0.275, toon('#d2ad67', { emissiveMix: 0.2 }), -6.68, 3.68, 0.385, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  addBoxB(root, 0.085, 1.15, 0.275, toon('#d2ad67', { emissiveMix: 0.2 }), 3.28, 3.68, 0.385, {
    hull: true,
    hullT: 0.02,
    edges: true,
  });
  const signMat = glowTex(mainSignTexture(), 1.18, { transparent: false });
  handles.signMat = signMat;
  handles.signBaseIntensity = 1.18;
  addPlane(root, 9.70, 1.2125, signMat, -1.7, 4.255, 0.511, {
    name: 'main_sign_face',
    receive: false,
  });
  // glow wash around the sign
  const signHaloWarm = addHalo(root, 0xffd08a, 10.5, -1.7, 4.25, 0.75, {
    intensity: 0.26,
    opacity: 0.38,
    aspect: 0.6,
  });
  handles.signHalo = signHaloWarm;

  /* ---------------- canopy ---------------- */
  addRoundedB(root, 10.12, 0.115, 1.28, 0.04, toon(CANOPY, { emissiveMix: 0.1 }), -1.7, 3.42, 0.93, {
    hull: true,
    hullT: 0.025,
    cast: true,
    name: 'front_canopy',
  });
  addBoxB(root, 10.16, 0.17, 0.055, CANOPY_DARK, -1.7, 3.395, 1.57, {
    hull: true,
    hullT: 0.024,
    edges: true,
    cast: true,
    emissiveMix: 0.1,
  });
  // coral pinline & star on canopy fascia
  addBoxB(root, 10.08, 0.032, 0.015, '#ee705a', -1.7, 3.475, 1.605, { emissiveMix: 0.3 });
  addBoxB(root, 10.08, 0.014, 0.016, '#f3c15a', -1.7, 3.512, 1.605, { emissiveMix: 0.3 });
  addPlane(root, 0.25, 0.25, glowTex(starBadgeTexture(), 0.95), -1.7, 3.447, 1.607, {});
  // underside warm panel
  addPlane(root, 10.02, 1.2, new THREE.MeshBasicMaterial({ color: 0x9c8769 }), -1.7, 3.418, 0.93, {
    rx: Math.PI / 2,
    name: 'canopy_soffit',
    receive: false,
  });
  // recessed linear LEDs
  const canopyLampMat = glowMat('#ffe9c4', 2.5);
  for (const x of [-5.05, -1.7, 1.65]) {
    addBoxB(root, 2.25, 0.03, 0.12, toon('#233f55', { emissiveMix: 0.06 }), x, 3.402, 0.98, {});
    addPlane(root, 2.12, 0.075, canopyLampMat, x, 3.398, 0.98, { rx: Math.PI / 2, receive: false });
    addHalo(root, 0xffd79b, 2.4, x, 3.36, 1.02, { intensity: 0.16, opacity: 0.14, aspect: 0.45 });
  }
  // round downlights
  for (const x of [-6.1, -3.45, -0.35, 2.6]) {
    addCylB(root, 0.085, 0.085, 0.032, toon('#24435b', { emissiveMix: 0.06 }), x, 3.386, 1.34, { radial: 14 });
    addCylB(root, 0.06, 0.06, 0.016, canopyLampMat, x, 3.37, 1.34, { radial: 14 });
    addHalo(root, 0xffdfb0, 0.55, x, 3.355, 1.34, { intensity: 0.2, opacity: 0.26 });
  }
  // canopy tie rods
  for (const x of [-6.05, 2.65]) {
    addRod(root, [x, 4.04, 0.35], [x, 3.535, 1.46], 0.022, toon('#2c465e'), { hull: true, hullT: 0.012 });
    addCylB(root, 0.05, 0.05, 0.055, toon('#c7a364', { emissiveMix: 0.16 }), x, 4.04, 0.345, {
      rx: Math.PI / 2,
      radial: 10,
    });
  }

  // slim east eave
  addRoundedB(root, 0.36, 0.1, 4.56, 0.035, toon(CANOPY, { emissiveMix: 0.1 }), 3.44, 3.42, -2.72, {
    hull: true,
    hullT: 0.022,
    cast: true,
    name: 'east_eave',
  });
  addPlane(root, 0.28, 4.42, new THREE.MeshBasicMaterial({ color: 0xc7ab82 }), 3.44, 3.418, -2.72, {
    rx: Math.PI / 2,
    receive: false,
  });
  addPlane(root, 0.07, 4.36, glowMat('#ffe7c0', 2.2), 3.5, 3.395, -2.72, { rx: Math.PI / 2, receive: false });
  addBoxB(root, 0.16, 0.11, 0.035, '#ee705a', 3.62, 3.44, -4.98, { hull: true, hullT: 0.014, emissiveMix: 0.25 });
  addBoxB(root, 0.16, 0.11, 0.035, '#ee705a', 3.62, 3.44, -0.46, { hull: true, hullT: 0.014, emissiveMix: 0.25 });

  /* ---------------- roof ---------------- */
  addBoxB(root, 10.04, 0.18, 7.54, '#40516b', -1.7, 4.02, -3.45, {
    hull: true,
    hullT: 0.03,
    edges: true,
    cast: true,
    emissiveMix: 0.09,
    name: 'roof_slab',
  });
  buildRoofDetails(root, handles);

  /* ---------------- warm interior lighting ---------------- */
  const l1 = addLight(root, 0xffdfb1, 10.5, 9.5, -4.0, 3.12, -2.35, 2);
  const l2 = addLight(root, 0xffe4ba, 12.5, 10, -1.1, 3.1, -2.2, 2);
  const l3 = addLight(root, 0xffe0b0, 9.5, 9, -3.4, 3.1, -5.1, 2);
  const l4 = addLight(root, 0xffe5bb, 11, 9, 0.7, 3.1, -4.8, 2);
  const l5 = addLight(root, 0xffd2a0, 5.2, 5.5, 2.2, 2.5, -2.15, 2);
  handles.interiorLights = [l1, l2, l3, l4, l5];

  handles.update = (t) => {};
  return handles;
}
