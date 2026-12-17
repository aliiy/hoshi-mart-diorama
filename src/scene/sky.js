import * as THREE from 'three';
import { mulberry32 } from './core.js';

/*
 * Four hand-painted skies are generated once on 2D canvases, then crossfaded
 * on a full-screen clip-space card. The card lives on layer 2 so the planar
 * reflection camera skips it and uses a tinted clear colour instead.
 */

const SKY_W = 1024;
const SKY_H = 640;
const SKY_ASPECT = SKY_W / SKY_H;

function mkCanvas() {
  const c = document.createElement('canvas');
  c.width = SKY_W;
  c.height = SKY_H;
  return c;
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

function glow(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/*
 * Stylised anime cumulus: one solid, clipped silhouette built from rounded
 * cauliflower lobes, shaded inside like a cel-painted matte. `underlit` flips
 * the light so sunset clouds glow from their bellies.
 */
function cloud(ctx, { x, y, w, h, seed = 1, light, mid, shadow, alpha = 1, blur = 1.5, lobes = 9, lean = 0, underlit = false }) {
  const rnd = mulberry32(seed);
  const parts = [];
  for (let i = 0; i < lobes; i++) {
    const u = lobes === 1 ? 0 : i / (lobes - 1) - 0.5;
    const edge = 1 - Math.abs(u) * 2;
    const dome = Math.sqrt(Math.max(0, 1 - edge * edge));
    const r = (0.21 + dome * 0.2 + rnd() * 0.07) * h * (0.82 + 0.18 * (1 - Math.pow(u * 2, 2)));
    parts.push({
      px: u * w * 0.88 + (rnd() - 0.5) * w * 0.055,
      py: -dome * h * 0.26 - r * 0.18 + (rnd() - 0.5) * h * 0.12 + u * lean * h,
      r,
      top: rnd(),
    });
  }
  // a few small crown lobes for the puffy anime silhouette
  for (let i = 0; i < 4; i++) {
    const u = (rnd() - 0.5) * 0.62;
    const dome = Math.sqrt(Math.max(0, 1 - u * u));
    const r = (0.11 + rnd() * 0.08) * h;
    parts.push({ px: u * w * 0.88, py: -dome * h * 0.3 - r * 0.42, r, top: 1 });
  }
  const path = () => {
    ctx.beginPath();
    for (const p of parts) {
      ctx.moveTo(p.px + p.r, p.py);
      ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
    }
    ctx.ellipse(0, h * 0.075, w * 0.455, h * 0.095, 0, 0, Math.PI * 2);
  };

  ctx.save();
  ctx.translate(x, y);
  // atmospheric bloom around the silhouette
  ctx.save();
  ctx.globalAlpha = alpha * (underlit ? 0.3 : 0.36);
  ctx.filter = `blur(${Math.max(9, h * 0.11)}px)`;
  ctx.fillStyle = light;
  path();
  ctx.fill();
  ctx.restore();

  ctx.globalAlpha = alpha;
  ctx.filter = `blur(${blur}px)`;
  ctx.save();
  path();
  ctx.clip();
  // body gradient
  const g = ctx.createLinearGradient(0, -h * 0.58, 0, h * 0.2);
  if (underlit) {
    g.addColorStop(0, shadow);
    g.addColorStop(0.36, mid);
    g.addColorStop(0.8, light);
    g.addColorStop(1, mid);
  } else {
    g.addColorStop(0, light);
    g.addColorStop(0.42, mid);
    g.addColorStop(1, shadow);
  }
  ctx.fillStyle = g;
  ctx.fillRect(-w, -h * 1.5, w * 2, h * 3);

  // cel-like volume on every lobe
  ctx.filter = `blur(${Math.max(2.4, h * 0.055)}px)`;
  for (const p of parts) {
    if (underlit) {
      ctx.globalAlpha = alpha * 0.9;
      const hi = ctx.createRadialGradient(p.px + p.r * 0.06, p.py + p.r * 0.4, p.r * 0.03, p.px + p.r * 0.06, p.py + p.r * 0.3, p.r * 0.86);
      hi.addColorStop(0, light);
      hi.addColorStop(0.48, mid);
      hi.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(p.px + p.r * 0.06, p.py + p.r * 0.3, p.r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.38;
      const sh = ctx.createRadialGradient(p.px - p.r * 0.1, p.py - p.r * 0.48, p.r * 0.05, p.px, p.py - p.r * 0.3, p.r);
      sh.addColorStop(0, shadow);
      sh.addColorStop(0.7, shadow);
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(p.px, p.py - p.r * 0.3, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = alpha * 0.52;
      const sh = ctx.createRadialGradient(p.px + p.r * 0.16, p.py + p.r * 0.46, p.r * 0.04, p.px + p.r * 0.12, p.py + p.r * 0.34, p.r * 0.98);
      sh.addColorStop(0, shadow);
      sh.addColorStop(0.6, shadow);
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(p.px + p.r * 0.12, p.py + p.r * 0.34, p.r * 0.98, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.92;
      const hi = ctx.createRadialGradient(p.px - p.r * 0.28, p.py - p.r * 0.38, p.r * 0.03, p.px - p.r * 0.24, p.py - p.r * 0.32, p.r * 0.86);
      hi.addColorStop(0, light);
      hi.addColorStop(0.5, light);
      hi.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(p.px - p.r * 0.24, p.py - p.r * 0.32, p.r * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // shaded flat base
  ctx.globalAlpha = alpha * (underlit ? 0.46 : 0.82);
  ctx.filter = `blur(${Math.max(4, h * 0.065)}px)`;
  const bg = ctx.createLinearGradient(0, h * 0.02, 0, h * 0.22);
  bg.addColorStop(0, underlit ? mid : shadow);
  bg.addColorStop(0.65, shadow);
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.14, w * 0.49, h * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function stretchCloud(ctx, { x, y, w, h, seed = 1, color, rim, alpha = 0.6, blur = 8, lean = 0 }) {
  // long thin cloud streaks, drawn as blurred ellipses
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.translate(x, y);
  ctx.rotate(lean);
  for (let i = 0; i < 8; i++) {
    const u = (i / 7 - 0.5) * w;
    const rr = (0.16 + rnd() * 0.2) * h;
    const a = alpha * (0.32 + rnd() * 0.6) * (1 - Math.abs(u / w) * 1.2);
    ctx.globalAlpha = Math.max(0, a);
    const g = ctx.createRadialGradient(u, -rr * 0.2, 0, u, 0, rr * 2.8);
    g.addColorStop(0, rim);
    g.addColorStop(0.38, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(u, (rnd() - 0.5) * h * 0.35, rr * 2.8, rr, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function stars(ctx, seed, count, yMax = 0.62, bright = 1) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * SKY_W;
    const y = rnd() * SKY_H * yMax;
    const r = 0.5 + rnd() * 1.25;
    const a = (0.22 + rnd() * 0.66) * (1 - y / (SKY_H * yMax) * 0.55) * bright;
    ctx.fillStyle = `rgba(225,235,255,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (rnd() > 0.9) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
      g.addColorStop(0, `rgba(210,228,255,${a * 0.5})`);
      g.addColorStop(1, 'rgba(210,228,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paperGrain(ctx, seed, alpha = 0.04) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rnd() > 0.45 ? `rgba(255,255,255,${rnd() * alpha})` : `rgba(5,10,28,${rnd() * alpha})`;
    ctx.fillRect(rnd() * SKY_W, rnd() * SKY_H, 2, 2);
  }
}

/* ------------------------------- night ------------------------------- */
function paintNight(ctx) {
  const w = SKY_W;
  const h = SKY_H;
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [
    [0, '#070d1e'],
    [0.34, '#0f1b37'],
    [0.66, '#172a4d'],
    [1, '#0a1226'],
  ]);
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.63, h * 0.5, w * 0.68, [
    [0, 'rgba(46,106,172,0.5)'],
    [0.42, 'rgba(35,66,134,0.27)'],
    [1, 'rgba(10,16,38,0)'],
  ]);
  glow(ctx, w * 0.87, h * 0.67, w * 0.36, [
    [0, 'rgba(112,68,157,0.32)'],
    [1, 'rgba(40,25,74,0)'],
  ]);
  glow(ctx, w * 0.1, h * 0.25, w * 0.4, [
    [0, 'rgba(27,63,113,0.22)'],
    [1, 'rgba(10,18,42,0)'],
  ]);
  stars(ctx, 101, 120, 0.55, 0.85);
  // low rain clouds drifting across the light polution
  stretchCloud(ctx, { x: w * 0.19, y: h * 0.23, w: w * 0.46, h: 60, seed: 11, color: 'rgba(36,58,101,0.56)', rim: 'rgba(68,95,145,0.5)', alpha: 0.8, blur: 16, lean: -0.03 });
  stretchCloud(ctx, { x: w * 0.83, y: h * 0.17, w: w * 0.44, h: 52, seed: 12, color: 'rgba(45,53,103,0.5)', rim: 'rgba(92,94,151,0.44)', alpha: 0.75, blur: 15, lean: 0.04 });
  stretchCloud(ctx, { x: w * 0.56, y: h * 0.04, w: w * 0.55, h: 40, seed: 13, color: 'rgba(29,53,94,0.45)', rim: 'rgba(60,96,154,0.3)', alpha: 0.6, blur: 14 });
  paperGrain(ctx, 9, 0.05);
}

/* -------------------------------- day -------------------------------- */
function paintDay(ctx) {
  const w = SKY_W;
  const h = SKY_H;
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [
    [0, '#1750ad'],
    [0.3, '#2874d4'],
    [0.6, '#4696e3'],
    [0.84, '#6cb2ec'],
    [1, '#8ac9f1'],
  ]);
  ctx.fillRect(0, 0, w, h);
  // sun from the front-left, high in a fresh post-rain sky
  glow(ctx, w * 0.18, h * 0.15, w * 0.45, [
    [0, 'rgba(255,251,232,0.9)'],
    [0.16, 'rgba(255,246,212,0.5)'],
    [0.55, 'rgba(207,236,255,0.16)'],
    [1, 'rgba(160,215,255,0)'],
  ]);
  // high thin mares' tails
  stretchCloud(ctx, { x: w * 0.52, y: h * 0.15, w: w * 0.5, h: 46, seed: 21, color: 'rgba(236,249,255,0.5)', rim: 'rgba(255,255,255,0.72)', alpha: 0.62, blur: 8, lean: -0.05 });
  stretchCloud(ctx, { x: w * 0.8, y: h * 0.31, w: w * 0.42, h: 36, seed: 22, color: 'rgba(225,244,255,0.45)', rim: 'rgba(255,255,255,0.64)', alpha: 0.55, blur: 8, lean: 0.025 });
  // big sunlit cumulus at the shoulders of the frame
  cloud(ctx, { x: w * 0.085, y: h * 0.33, w: w * 0.4, h: 196, seed: 31, lobes: 9, light: '#ffffff', mid: '#f5fbff', shadow: '#a8c8e8', blur: 1.5, lean: -0.07 });
  cloud(ctx, { x: w * 0.03, y: h * 0.465, w: w * 0.24, h: 122, seed: 34, lobes: 7, light: '#fffef6', mid: '#eef8ff', shadow: '#a0c2e4', blur: 1.6, lean: -0.04, alpha: 0.96 });
  cloud(ctx, { x: w * 0.905, y: h * 0.3, w: w * 0.35, h: 164, seed: 32, lobes: 9, light: '#ffffff', mid: '#f2faff', shadow: '#a3c5e7', blur: 1.5, lean: 0.06 });
  cloud(ctx, { x: w * 0.795, y: h * 0.455, w: w * 0.2, h: 70, seed: 35, lobes: 6, light: '#ffffff', mid: '#e7f4ff', shadow: '#9dc0e2', blur: 1.2, alpha: 0.94 });
  cloud(ctx, { x: w * 0.57, y: h * 0.07, w: w * 0.16, h: 56, seed: 36, lobes: 6, light: '#ffffff', mid: '#f1faff', shadow: '#b0cfea', blur: 1.1, alpha: 0.94 });
  // warm sunlight breaking over the right shoulder
  glow(ctx, w * 0.98, h * 0.7, w * 0.24, [
    [0, 'rgba(255,248,224,0.55)'],
    [1, 'rgba(255,248,224,0)'],
  ]);
  paperGrain(ctx, 29, 0.032);
}

/* -------------------------------- dusk ------------------------------- */
function paintDusk(ctx) {
  const w = SKY_W;
  const h = SKY_H;
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [
    [0, '#11163b'],
    [0.22, '#262758'],
    [0.43, '#573f7b'],
    [0.6, '#a5537c'],
    [0.74, '#e1796e'],
    [0.86, '#f7a065'],
    [1, '#ffca82'],
  ]);
  ctx.fillRect(0, 0, w, h);
  stars(ctx, 301, 46, 0.3, 0.6);
  // the low sun just above the horizon, low on the right
  glow(ctx, w * 0.76, h * 0.72, w * 0.44, [
    [0, 'rgba(255,245,204,0.96)'],
    [0.16, 'rgba(255,216,150,0.72)'],
    [0.48, 'rgba(255,156,109,0.28)'],
    [1, 'rgba(255,140,110,0)'],
  ]);
  glow(ctx, w * 0.76, h * 0.735, w * 0.036, [
    [0, 'rgba(255,252,238,1)'],
    [0.72, 'rgba(255,231,172,0.95)'],
    [1, 'rgba(255,205,136,0)'],
  ]);
  // backlit evening clouds: violet bodies with gilded bellies
  stretchCloud(ctx, { x: w * 0.3, y: h * 0.25, w: w * 0.52, h: 58, seed: 41, color: 'rgba(76,61,124,0.8)', rim: 'rgba(221,130,142,0.64)', alpha: 0.9, blur: 7, lean: -0.045 });
  stretchCloud(ctx, { x: w * 0.8, y: h * 0.2, w: w * 0.5, h: 56, seed: 42, color: 'rgba(66,57,120,0.8)', rim: 'rgba(235,146,137,0.64)', alpha: 0.9, blur: 7, lean: 0.035 });
  stretchCloud(ctx, { x: w * 0.55, y: h * 0.55, w: w * 0.62, h: 36, seed: 46, color: 'rgba(153,86,128,0.66)', rim: 'rgba(255,204,145,0.86)', alpha: 0.8, blur: 6, lean: 0.015 });
  cloud(ctx, { x: w * 0.12, y: h * 0.46, w: w * 0.35, h: 160, seed: 43, lobes: 9, underlit: true, light: '#ffd7a4', mid: '#e8877b', shadow: '#594b8c', blur: 1.7, lean: -0.06 });
  cloud(ctx, { x: w * 0.905, y: h * 0.39, w: w * 0.33, h: 158, seed: 44, lobes: 9, underlit: true, light: '#ffca93', mid: '#cf7188', shadow: '#504480', blur: 1.7, lean: 0.06 });
  cloud(ctx, { x: w * 0.66, y: h * 0.655, w: w * 0.3, h: 86, seed: 45, lobes: 7, underlit: true, light: '#ffe1ac', mid: '#f4a06f', shadow: '#b06786', blur: 1.4, alpha: 0.95 });
  // glowing horizon haze
  const hz = ctx.createLinearGradient(0, h * 0.72, 0, h);
  hz.addColorStop(0, 'rgba(255,207,140,0)');
  hz.addColorStop(1, 'rgba(255,215,154,0.38)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  paperGrain(ctx, 49, 0.04);
}

/* -------------------------------- dawn ------------------------------- */
function paintDawn(ctx) {
  const w = SKY_W;
  const h = SKY_H;
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, [
    [0, '#1f335c'],
    [0.26, '#43608d'],
    [0.49, '#858caf'],
    [0.68, '#c29fb6'],
    [0.83, '#ecb4a7'],
    [1, '#f7d3b8'],
  ]);
  ctx.fillRect(0, 0, w, h);
  stars(ctx, 501, 34, 0.26, 0.5);
  // first warm light spilling over the left horizon
  glow(ctx, w * 0.24, h * 0.8, w * 0.46, [
    [0, 'rgba(255,242,222,0.88)'],
    [0.22, 'rgba(255,210,180,0.54)'],
    [0.55, 'rgba(248,176,176,0.2)'],
    [1, 'rgba(240,170,180,0)'],
  ]);
  stretchCloud(ctx, { x: w * 0.6, y: h * 0.2, w: w * 0.58, h: 52, seed: 51, color: 'rgba(99,115,163,0.58)', rim: 'rgba(230,192,205,0.52)', alpha: 0.85, blur: 9, lean: -0.03 });
  stretchCloud(ctx, { x: w * 0.24, y: h * 0.34, w: w * 0.45, h: 44, seed: 52, color: 'rgba(176,153,185,0.56)', rim: 'rgba(255,216,204,0.68)', alpha: 0.8, blur: 8, lean: 0.025 });
  cloud(ctx, { x: w * 0.115, y: h * 0.5, w: w * 0.35, h: 150, seed: 53, lobes: 9, underlit: true, light: '#ffe9dd', mid: '#e6bdc9', shadow: '#7076aa', blur: 1.8, lean: -0.05 });
  cloud(ctx, { x: w * 0.885, y: h * 0.39, w: w * 0.34, h: 158, seed: 54, lobes: 9, underlit: true, light: '#ffdfd2', mid: '#d5b0cb', shadow: '#656da4', blur: 1.8, lean: 0.05 });
  cloud(ctx, { x: w * 0.69, y: h * 0.61, w: w * 0.26, h: 78, seed: 55, lobes: 7, underlit: true, light: '#ffddca', mid: '#eaafb1', shadow: '#8479a6', blur: 1.6, alpha: 0.92 });
  // lilac ground mist
  const mist = ctx.createLinearGradient(0, h * 0.74, 0, h);
  mist.addColorStop(0, 'rgba(243,224,230,0)');
  mist.addColorStop(0.55, 'rgba(248,223,217,0.36)');
  mist.addColorStop(1, 'rgba(255,235,211,0.58)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
  paperGrain(ctx, 59, 0.042);
}

function skyTexture(paint) {
  const c = mkCanvas();
  const ctx = c.getContext('2d');
  paint(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.name = 'painted_sky';
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const SkyShader = {
  name: 'PaintedSkyCrossfade',
  uniforms: {
    tSkyA: { value: null },
    tSkyB: { value: null },
    uMix: { value: 0 },
    uAspect: { value: 16 / 10 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.999, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tSkyA;
    uniform sampler2D tSkyB;
    uniform float uMix;
    uniform float uAspect;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      // cover-fit so pixels stay crisp and clouds keep their proportions
      if (uAspect < ${SKY_ASPECT.toFixed(3)}) {
        uv.x = (uv.x - 0.5) * (uAspect / ${SKY_ASPECT.toFixed(3)}) + 0.5;
      } else {
        uv.y = (uv.y - 0.5) * (${SKY_ASPECT.toFixed(3)} / uAspect) + 0.5;
      }
      vec3 a = texture2D(tSkyA, uv).rgb;
      vec3 b = texture2D(tSkyB, uv).rgb;
      gl_FragColor = vec4(mix(a, b, uMix), 1.0);
    }
  `,
};

export function createSky(scene) {
  const textures = {
    dawn: skyTexture(paintDawn),
    day: skyTexture(paintDay),
    dusk: skyTexture(paintDusk),
    night: skyTexture(paintNight),
  };
  const material = new THREE.ShaderMaterial({
    name: 'PaintedSkyCrossfade',
    uniforms: THREE.UniformsUtils.clone(SkyShader.uniforms),
    vertexShader: SkyShader.vertexShader,
    fragmentShader: SkyShader.fragmentShader,
    transparent: false,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  material.uniforms.tSkyA.value = textures.night;
  material.uniforms.tSkyB.value = textures.night;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.name = 'painted_sky_card';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.layers.set(2); // main view only; reflection uses a tinted clear colour
  mesh.userData.dynamic = true;
  scene.add(mesh);

  let currentA = 'night';
  let currentB = 'night';
  return {
    mesh,
    textures,
    setAspect(aspect) {
      material.uniforms.uAspect.value = aspect;
    },
    apply(a, b, mix) {
      // keep texture bindings stable; swap only when the pair changes
      if (a !== currentA || b !== currentB) {
        material.uniforms.tSkyA.value = textures[a];
        material.uniforms.tSkyB.value = textures[b];
        currentA = a;
        currentB = b;
      }
      material.uniforms.uMix.value = mix;
    },
  };
}
