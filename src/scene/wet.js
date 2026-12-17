import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mulberry32, makeCanvasTexture, clamp } from './core.js';

/* ------------------------------------------------------------------ */
/*  Shared GLSL                                                        */
/* ------------------------------------------------------------------ */

const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec2(17.1, 9.2);
      a *= 0.5;
    }
    return s;
  }
`;

const PUDDLE_GLSL = /* glsl */ `
  uniform vec4 uPuddles[10];
  float puddleField(vec2 p, float thresholdA, float thresholdB) {
    float n = fbm(p * 0.34 + vec2(3.2, 8.7));
    float n2 = fbm(p * 1.15 + vec2(11.0, 2.5));
    float mask = smoothstep(thresholdA, thresholdB, n * 0.72 + n2 * 0.28 + 0.035);
    for (int i = 0; i < 10; i++) {
      vec4 s = uPuddles[i];
      vec2 q = p - s.xy;
      float wob = fbm(p * 0.9 + vec2(21.0, float(i) * 3.1)) - 0.5;
      float e = length(q / s.zw) + wob * 0.62;
      float m = smoothstep(1.02, 0.52, e);
      m = m * m * (3.0 - 2.0 * m);
      mask = max(mask, m);
    }
    return clamp(mask, 0.0, 1.0);
  }
`;

const RIPPLE_GLSL = /* glsl */ `
  float rippleField(vec2 p, float t, float density) {
    float acc = 0.0;
    for (int l = 0; l < 2; l++) {
      float cs = (l == 0) ? 0.70 : 1.06;
      vec2 q = p / cs + vec2(float(l) * 11.73, 3.17);
      vec2 id = floor(q);
      vec2 f = fract(q) - 0.5;
      float r1 = hash21(id + vec2(1.3, 7.1) + float(l) * 4.7);
      float r2 = hash21(id.yx + vec2(4.2, 1.9) + float(l) * 9.1);
      float isOn = step(1.0 - density, r2);
      float phase = fract(t * (0.52 + 0.36 * r1) + r2 * 5.0 + r1 * 2.0);
      vec2 c = (vec2(r1, r2) - 0.5) * 0.15;
      float d = length(f - c);
      float rad = phase * 0.43;
      float width = 0.018 + 0.022 * phase;
      float env = smoothstep(0.0, 0.07, phase) * (1.0 - phase) * (1.0 - phase);
      float ring = smoothstep(width, 0.0, abs(d - rad)) * env;
      float ring2 = smoothstep(width * 0.72, 0.0, abs(d - rad * 0.54)) * env * smoothstep(0.3, 0.58, phase) * 0.55;
      acc += (ring + ring2) * isOn;
    }
    return acc;
  }
`;

/* ------------------------------------------------------------------ */
/*  Puddle seeds                                                       */
/* ------------------------------------------------------------------ */

const ROAD_PUDDLES = [
  [7.5, 5.0, 1.35, 0.78],
  [8.65, 6.95, 0.82, 1.15],
  [6.25, 6.65, 0.72, 0.95],
  [3.7, 4.05, 1.25, 0.42],
  [5.35, 1.35, 0.38, 1.35],
  [9.75, 0.6, 0.4, 1.5],
  [-2.8, 7.8, 2.0, 0.42],
  [-7.6, 4.05, 1.6, 0.5],
  [1.6, 5.9, 0.75, 0.45],
  [9.45, 9.75, 1.0, 0.8],
].map((p) => new THREE.Vector4(...p));

const SIDEWALK_PUDDLES = [
  [-5.7, 2.25, 1.2, 0.62],
  [-0.55, 1.55, 0.78, 0.4],
  [1.95, 1.9, 0.55, 0.34],
  [3.75, 1.4, 0.55, 0.5],
  [4.05, -1.5, 0.42, 0.85],
  [-7.75, -1.7, 0.45, 1.0],
  [11.0, 4.9, 0.5, 1.05],
  [-3.7, 9.45, 0.95, 0.55],
  [4.2, 9.4, 0.6, 0.5],
  [4.05, 3.02, 0.55, 0.25],
].map((p) => new THREE.Vector4(...p));

/* ------------------------------------------------------------------ */
/*  Wet road reflector                                                 */
/* ------------------------------------------------------------------ */

const WetRoadShader = {
  name: 'WetRoadShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3(15, 12, 18) },
    uPuddles: { value: ROAD_PUDDLES.map((v) => v.clone()) },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vRefl;
    varying vec3 vWorld;
    varying vec2 vUv;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      vUv = uv;
      vRefl = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uCamPos;
    varying vec4 vRefl;
    varying vec3 vWorld;
    varying vec2 vUv;
    ${NOISE_GLSL}
    ${PUDDLE_GLSL}
    ${RIPPLE_GLSL}

    void main() {
      vec2 p = vWorld.xz;
      float puddle = puddleField(p, 0.55, 0.65);
      float damp = 1.0 - puddle;
      float blotch = fbm(p * 0.55 + vec2(8.0, 2.0));
      float grain = hash21(floor(p * 42.0));
      float micro = vnoise(p * 17.0);

      float ripples = rippleField(p * 1.12, uTime, 0.72) * (0.22 + 0.78 * puddle);

      vec2 reflUV = vRefl.xy / max(vRefl.w, 1e-4);
      float blur = mix(0.0018, 0.0054, damp);
      vec2 wobble = vec2(
        vnoise(p * 3.1 + uTime * 0.1) - 0.5,
        vnoise(p * 3.5 - uTime * 0.08 + 7.0) - 0.5
      ) * mix(0.006, 0.013, damp);
      vec2 ripOffset = vec2(
        vnoise(p * 11.0 + uTime * 0.6) - 0.5,
        vnoise(p * 11.0 - uTime * 0.5 + 3.0) - 0.5
      ) * ripples * 0.022;
      vec2 uv = reflUV + wobble + ripOffset;

      vec3 refl = vec3(0.0);
      float wsum = 0.0;
      for (int i = -3; i <= 3; i++) {
        float fi = float(i);
        float w = 1.0 - abs(fi) / 5.2;
        vec2 off = vec2(fi * blur * 0.22, fi * blur);
        vec3 s = texture2D(tDiffuse, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
        refl += s * w;
        wsum += w;
      }
      refl /= wsum;

      vec3 dark = vec3(0.020, 0.028, 0.055);
      vec3 lighter = vec3(0.047, 0.061, 0.108);
      vec3 base = mix(dark, lighter, 0.22 + 0.52 * blotch);
      base *= 0.82 + 0.36 * grain;
      base += vec3(0.012, 0.010, 0.024) * (1.0 - smoothstep(0.34, 0.56, micro));
      base = mix(base, base * 0.46, puddle);

      float fres = pow(1.0 - clamp(dot(normalize(uCamPos - vWorld), vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 2.0);
      float strength = mix(0.3, 1.14, puddle) * (0.72 + 0.32 * fres);

      vec3 col = base + refl * strength * vec3(0.74, 0.86, 1.0);
      col += ripples * vec3(0.3, 0.44, 0.68) * (0.28 + 0.72 * puddle);
      col += puddle * vec3(0.010, 0.016, 0.032) * (0.5 + 0.5 * blotch);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/* ------------------------------------------------------------------ */
/*  Wet pavement overlay (shares the road's planar reflection)         */
/* ------------------------------------------------------------------ */

function makeOverlayMaterial(reflector) {
  reflector.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(reflector.matrixWorld).invert();
  return new THREE.ShaderMaterial({
    name: 'WetPavementOverlay',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      tDiffuse: { value: reflector.getRenderTarget().texture },
      textureMatrix: { value: reflector.material.uniforms.textureMatrix.value },
      uReflInv: { value: inv },
      uTime: { value: 0 },
      uPuddles: { value: SIDEWALK_PUDDLES.map((v) => v.clone()) },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      uniform mat4 uReflInv;
      varying vec4 vRefl;
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 lp = uReflInv * wp;
        vRefl = textureMatrix * lp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      varying vec4 vRefl;
      varying vec3 vWorld;
      ${NOISE_GLSL}
      ${PUDDLE_GLSL}
      ${RIPPLE_GLSL}

      void main() {
        vec2 p = vWorld.xz;
        float puddle = puddleField(p, 0.49, 0.62);
        // Keep the sheltered strip below the canopy dry.
        float dryX = step(-6.72, p.x) * step(p.x, 3.42);
        float dryZ = step(0.2, p.y) * step(p.y, 1.64);
        float dry = dryX * dryZ;
        puddle *= (1.0 - dry * 0.96);
        float dampArea = smoothstep(0.38, 0.66, fbm(p * 0.72 + vec2(5.0, 13.0)));
        float wet = mix(0.18 + 0.36 * dampArea, 1.06, puddle);

        float ripples = rippleField(p * 1.14, uTime, 0.72) * (1.0 - dry * 0.95) * (0.18 + 0.82 * puddle);

        vec2 reflUV = vRefl.xy / max(vRefl.w, 1e-4);
        float blur = mix(0.002, 0.0056, 1.0 - puddle);
        vec2 wobble = vec2(
          vnoise(p * 3.4 + uTime * 0.1 + 2.0) - 0.5,
          vnoise(p * 3.8 - uTime * 0.08 + 4.0) - 0.5
        ) * mix(0.006, 0.012, 1.0 - puddle);
        vec2 ripOffset = vec2(
          vnoise(p * 12.0 + uTime * 0.6) - 0.5,
          vnoise(p * 12.0 - uTime * 0.5 + 8.0) - 0.5
        ) * ripples * 0.02;
        vec2 uv = reflUV + wobble + ripOffset;

        vec3 refl = vec3(0.0);
        float wsum = 0.0;
        for (int i = -2; i <= 2; i++) {
          float fi = float(i);
          float w = 1.0 - abs(fi) / 3.8;
          vec2 off = vec2(fi * blur * 0.25, fi * blur);
          vec3 s = texture2D(tDiffuse, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
          refl += s * w;
          wsum += w;
        }
        refl /= wsum;

        vec3 col = refl * wet * vec3(0.78, 0.89, 1.0) * 0.86;
        col += ripples * vec3(0.3, 0.44, 0.68) * (0.22 + 0.78 * puddle);
        col += puddle * vec3(0.014, 0.022, 0.045);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createWetGround(scene) {
  const roadGeo = new THREE.PlaneGeometry(24, 24, 1, 1);
  const reflector = new Reflector(roadGeo, {
    clipBias: 0.003,
    textureWidth: 1280,
    textureHeight: 800,
    multisample: 0,
    color: 0xffffff,
    shader: WetRoadShader,
  });
  reflector.name = 'wet_road_reflector';
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0.02, 0);
  reflector.renderOrder = 0;
  // Layer 1 holds the wet-pavement overlay that samples this reflection;
  // keeping the mirrored camera on layer 0 avoids a framebuffer feedback loop.
  reflector.camera.layers.set(0);
  scene.add(reflector);

  // Make the planar reflection render against black so it can be added to the
  // asphalt / pavement shaders without baking in the night-sky gradient.
  const originalBeforeRender = reflector.onBeforeRender;
  const scratchColor = new THREE.Color();
  reflector.onBeforeRender = function (renderer, scn, cam) {
    const prevBg = scn.background;
    const prevColor = renderer.getClearColor(scratchColor).clone();
    const prevAlpha = renderer.getClearAlpha();
    scn.background = null;
    renderer.setClearColor(0x000000, 1);
    originalBeforeRender.call(this, renderer, scn, cam);
    scn.background = prevBg;
    renderer.setClearColor(prevColor, prevAlpha);
  };

  const overlayMaterial = makeOverlayMaterial(reflector);

  return {
    reflector,
    overlayMaterial,
    update(t, camera) {
      reflector.material.uniforms.uTime.value = t;
      if (camera) reflector.material.uniforms.uCamPos.value.copy(camera.position);
      overlayMaterial.uniforms.uTime.value = t;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Falling rain                                                       */
/* ------------------------------------------------------------------ */

function createRainLayer({ count, seed, lenMin, lenMax, speedMin, speedMax, opacity, color, wind, area = 13.6, height = 15.5 }) {
  const rnd = mulberry32(seed);
  const base = new Float32Array(count * 2 * 3);
  const end = new Float32Array(count * 2);
  const seeds = new Float32Array(count * 2);
  const speeds = new Float32Array(count * 2);
  const lens = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = (rnd() * 2 - 1) * area;
    const z = (rnd() * 2 - 1) * area;
    const y = rnd() * height;
    const s = rnd();
    const sp = speedMin + rnd() * (speedMax - speedMin);
    const ln = lenMin + rnd() * (lenMax - lenMin);
    for (let k = 0; k < 2; k++) {
      const idx = i * 2 + k;
      base[idx * 3] = x;
      base[idx * 3 + 1] = y;
      base[idx * 3 + 2] = z;
      end[idx] = k;
      seeds[idx] = s;
      speeds[idx] = sp;
      lens[idx] = ln;
    }
  }
  const geo = new THREE.BufferGeometry();
  // vertex position attribute is unused by the shader but required by three
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
  geo.setAttribute('aBase', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aLen', new THREE.BufferAttribute(lens, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector3(wind[0], 0, wind[1]) },
      uColor: { value: new THREE.Color(color).multiplyScalar(1.15) },
      uOpacity: { value: opacity },
      uGust: { value: 0 },
      uHeight: { value: height },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uWind;
      uniform float uGust;
      uniform float uHeight;
      attribute vec3 aBase;
      attribute float aEnd;
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aLen;
      varying float vAlpha;
      void main() {
        float fall = mod(aBase.y - uTime * aSpeed + aSeed * 19.0, uHeight);
        float y = 0.06 + fall;
        vec3 dir = normalize(vec3(uWind.x, -1.0, uWind.z));
        float len = aLen * (0.8 + 0.45 * aSeed);
        vec3 p = vec3(aBase.x + uWind.x * y, y, aBase.z + uWind.z * y) + dir * len * aEnd;
        vAlpha = (1.0 - aEnd * 0.82) * (0.42 + 0.58 * aSeed) * (1.0 + 0.38 * uGust);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor, vAlpha * uOpacity);
      }
    `,
  });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.name = 'rain_layer';
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  return mesh;
}

export function createRain(scene) {
  const near = createRainLayer({
    count: 700,
    seed: 401,
    lenMin: 0.28,
    lenMax: 0.62,
    speedMin: 12.5,
    speedMax: 16.8,
    opacity: 0.33,
    color: 0xa9ceff,
    wind: [0.085, 0.032],
    area: 13.8,
    height: 15.0,
  });
  const far = createRainLayer({
    count: 1400,
    seed: 907,
    lenMin: 0.2,
    lenMax: 0.42,
    speedMin: 8.8,
    speedMax: 12.4,
    opacity: 0.16,
    color: 0x8cb3f0,
    wind: [0.06, 0.024],
    area: 16.5,
    height: 17.5,
  });
  scene.add(far, near);
  const nearOpacity = near.material.uniforms.uOpacity.value;
  const farOpacity = far.material.uniforms.uOpacity.value;
  const nearWind = [0.085, 0.032];
  const farWind = [0.06, 0.024];
  return {
    update(t) {
      near.material.uniforms.uTime.value = t;
      far.material.uniforms.uTime.value = t * 0.82 + 3.1;
    },
    setAmount(amount) {
      const a = clamp(amount, 0, 1.3);
      near.material.uniforms.uOpacity.value = nearOpacity * a;
      far.material.uniforms.uOpacity.value = farOpacity * a;
      near.visible = a > 0.002;
      far.visible = a > 0.002;
    },
    setGust(amount) {
      const g = clamp(amount, 0, 1);
      near.material.uniforms.uGust.value = g;
      far.material.uniforms.uGust.value = g;
      near.material.uniforms.uWind.value.set(
        nearWind[0] + g * 0.15,
        0,
        nearWind[1] - g * 0.105,
      );
      far.material.uniforms.uWind.value.set(
        farWind[0] + g * 0.1,
        0,
        farWind[1] - g * 0.075,
      );
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Rain splashes on the ground (sprites in one Points draw call)      */
/* ------------------------------------------------------------------ */

function splashTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // little crown splash silhouette
    ctx.save();
    ctx.translate(64, 86);
    ctx.strokeStyle = 'rgba(220,240,255,0.95)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    const spikes = [-0.64, -0.25, 0.12, 0.48];
    for (const a of spikes) {
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * 17, 2);
      ctx.lineTo(Math.sin(a) * 34, -24 - Math.cos(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(235,248,255,0.95)';
    for (const [dx, dy, r] of [
      [-28, -28, 4],
      [-4, -38, 5],
      [22, -32, 3.5],
      [36, -14, 3],
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function createSplashes(scene, groundHeightAt) {
  const rnd = mulberry32(551);
  const count = 300;
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const period = new Float32Array(count);
  const size = new Float32Array(count);
  let i = 0;
  let guard = 0;
  while (i < count && guard < count * 20) {
    guard++;
    const x = (rnd() * 2 - 1) * 11.6;
    const z = (rnd() * 2 - 1) * 11.6;
    // no splashes inside the shop or under the canopy
    if (x > -6.72 && x < 3.48 && z > -7.4 && z < 1.62) continue;
    // concentrate a little around lit, visible areas
    pos[i * 3] = x;
    pos[i * 3 + 1] = groundHeightAt(x, z) + 0.01;
    pos[i * 3 + 2] = z;
    phase[i] = rnd();
    period[i] = 0.65 + rnd() * 0.95;
    size[i] = 0.1 + rnd() * 0.1;
    i++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aPeriod', new THREE.BufferAttribute(period, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: splashTexture() },
      uPointScale: { value: 800 },
      uColor: { value: new THREE.Color(0xb7dcff) },
      uRain: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPointScale;
      attribute float aPhase;
      attribute float aPeriod;
      attribute float aSize;
      varying float vLife;
      void main() {
        float ph = fract(uTime / aPeriod + aPhase);
        vLife = ph;
        vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, 0.03 * sin(ph * 3.14159), 0.0), 1.0);
        float sz = aSize * (0.55 + sin(ph * 3.14159) * 1.15) * step(ph, 0.34);
        gl_PointSize = sz * uPointScale / max(0.5, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uRain;
      varying float vLife;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        float fade = smoothstep(0.0, 0.05, vLife) * (1.0 - smoothstep(0.14, 0.34, vLife));
        gl_FragColor = vec4(uColor * 1.25, t.a * fade * 0.72 * uRain);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'rain_splashes';
  points.frustumCulled = false;
  points.renderOrder = 10;
  scene.add(points);
  return {
    points,
    update(t, pointScale) {
      mat.uniforms.uTime.value = t;
      if (pointScale) mat.uniforms.uPointScale.value = pointScale;
    },
    setAmount(amount) {
      const a = clamp(amount, 0, 1);
      mat.uniforms.uRain.value = a;
      points.visible = a > 0.004;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Canopy drips                                                       */
/* ------------------------------------------------------------------ */

function dropTexture() {
  return makeCanvasTexture(64, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 12, 0, 118);
    g.addColorStop(0, 'rgba(205,235,255,0)');
    g.addColorStop(0.35, 'rgba(205,235,255,0.55)');
    g.addColorStop(0.84, 'rgba(244,252,255,0.98)');
    g.addColorStop(0.93, 'rgba(255,255,255,0.98)');
    g.addColorStop(1, 'rgba(205,235,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.52, 12, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function rippleRingTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(220,242,255,0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(64, 64, 50, 46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,242,255,0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245,252,255,0.95)';
    ctx.beginPath();
    ctx.arc(64, 64, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

const DROP_VS = /* glsl */ `
  uniform float uTime;
  uniform float uPointScale;
  attribute float aPhase;
  attribute float aPeriod;
  attribute vec3 aEdge;
  attribute float aGround;
  varying float vAlpha;
  void main() {
    float ph = fract(uTime / aPeriod + aPhase);
    float k = ph / 0.38;
    float alive = step(k, 1.0);
    float kk = clamp(k, 0.0, 1.0);
    float fallY = mix(aEdge.y - 0.02, aGround + 0.04, kk * kk);
    float dripY = mix(aEdge.y - 0.015, aEdge.y - 0.075, smoothstep(0.0, 0.6, kk)) ;
    float y = mix(dripY, fallY, step(0.6, kk));
    vec3 p = vec3(aEdge.x, y, aEdge.z);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float worldSize = mix(0.075, 0.16, ss(kk)) * alive;
    gl_PointSize = worldSize * uPointScale / max(0.4, -mv.z);
    vAlpha = alive * smoothstep(0.0, 0.05, kk) * (1.0 - smoothstep(0.92, 1.0, kk));
    gl_Position = projectionMatrix * mv;
  }
`;

// GLSL ES doesn't have ss(); inject helper before use via shader replacement.
const DROP_VS_FIXED = DROP_VS.replace('ss(kk)', 'smoothstep(0.0, 1.0, kk)');

const DROP_FS = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform float uRain;
  varying float vAlpha;
  void main() {
    vec4 t = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(uColor, t.a * vAlpha * 0.95 * uRain);
  }
`;

const RING_VS = /* glsl */ `
  uniform float uTime;
  uniform float uPointScale;
  attribute float aPhase;
  attribute float aPeriod;
  attribute vec3 aEdge;
  attribute float aGround;
  varying float vAlpha;
  void main() {
    float ph = fract(uTime / aPeriod + aPhase);
    float rk = clamp((ph - 0.36) / 0.64, 0.0, 1.0);
    float alive = step(0.36, ph);
    vec3 p = vec3(aEdge.x + 0.05, aGround + 0.035, aEdge.z + 0.02);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float worldSize = (0.12 + rk * 0.34) * alive;
    gl_PointSize = worldSize * uPointScale / max(0.4, -mv.z);
    vAlpha = alive * (1.0 - rk) * smoothstep(0.0, 0.12, rk);
    gl_Position = projectionMatrix * mv;
  }
`;

export function createDrips(scene, { edgePoints, groundY = 0.17, pointScale = 800 }) {
  const rnd = mulberry32(231);
  const count = edgePoints.length;
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const period = new Float32Array(count);
  const edge = new Float32Array(count * 3);
  const ground = new Float32Array(count);
  edgePoints.forEach((pt, i) => {
    edge[i * 3] = pt[0];
    edge[i * 3 + 1] = pt[1];
    edge[i * 3 + 2] = pt[2];
    pos[i * 3] = pt[0];
    pos[i * 3 + 1] = pt[1];
    pos[i * 3 + 2] = pt[2];
    phase[i] = rnd();
    period[i] = 1.15 + rnd() * 1.55;
    ground[i] = pt[3] ?? groundY;
  });
  const mk = (vs, map, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aPeriod', new THREE.BufferAttribute(period, 1));
    geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 3));
    geo.setAttribute('aGround', new THREE.BufferAttribute(ground, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uPointScale: { value: pointScale },
        uMap: { value: map },
        uColor: { value: new THREE.Color(color).multiplyScalar(1.25) },
        uRain: { value: 1 },
      },
      vertexShader: vs,
      fragmentShader: DROP_FS,
    });
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    p.renderOrder = 13;
    scene.add(p);
    return p;
  };
  const drops = mk(DROP_VS_FIXED, dropTexture(), 0xd6efff);
  const rings = mk(RING_VS, rippleRingTexture(), 0xc3e4ff);
  drops.name = 'canopy_drips';
  rings.name = 'canopy_drip_rings';
  return {
    update(t, ps) {
      drops.material.uniforms.uTime.value = t;
      rings.material.uniforms.uTime.value = t;
      if (ps) {
        drops.material.uniforms.uPointScale.value = ps;
        rings.material.uniforms.uPointScale.value = ps;
      }
    },
    setAmount(amount) {
      const a = clamp(amount, 0, 1);
      drops.material.uniforms.uRain.value = a;
      rings.material.uniforms.uRain.value = a;
      drops.visible = a > 0.004;
      rings.visible = a > 0.004;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Steam wisps (oden pot, coffee machine, hot snacks)                 */
/* ------------------------------------------------------------------ */

function steamTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.7)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.32)');
    g.addColorStop(0.8, 'rgba(255,255,255,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function createSteam(scene, emitters, pointScale = 800) {
  const rnd = mulberry32(841);
  const centers = [];
  const seeds = [];
  const phases = [];
  const sizes = [];
  emitters.forEach((em) => {
    for (let i = 0; i < em.count; i++) {
      centers.push(em.x + (rnd() * 2 - 1) * em.rx, em.y, em.z + (rnd() * 2 - 1) * em.rz);
      seeds.push(rnd());
      phases.push(rnd());
      sizes.push((em.size ?? 0.24) * (0.65 + rnd() * 0.7));
    }
  });
  const count = seeds.length;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(centers), 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(seeds), 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(phases), 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sizes), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uPointScale: { value: pointScale },
      uMap: { value: steamTexture() },
      uColor: { value: new THREE.Color(0xfff0d6) },
      uActivity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPointScale;
      uniform float uActivity;
      attribute float aSeed;
      attribute float aPhase;
      attribute float aSize;
      varying float vAlpha;
      void main() {
        float ph = fract(uTime * (0.22 + 0.1 * aSeed) + aPhase);
        float rise = ph * (0.55 + 0.35 * aSeed);
        vec3 p = position;
        p.x += sin(ph * 5.2 + aSeed * 23.0) * 0.085 * ph + 0.06 * ph * ph;
        p.z += cos(ph * 4.1 + aSeed * 17.0) * 0.055 * ph;
        p.y += rise;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float sz = aSize * (0.45 + ph * 1.35) * mix(1.0, 1.16, uActivity);
        gl_PointSize = sz * uPointScale / max(0.4, -mv.z);
        vAlpha = smoothstep(0.0, 0.14, ph) * (1.0 - smoothstep(0.5, 1.0, ph));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uActivity;
      varying float vAlpha;
      void main() {
        float a = texture2D(uMap, gl_PointCoord).a;
        gl_FragColor = vec4(uColor, a * vAlpha * mix(0.45, 0.76, uActivity));
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 9;
  scene.add(points);
  return {
    update(t, ps) {
      mat.uniforms.uTime.value = t;
      if (ps) mat.uniforms.uPointScale.value = ps;
    },
    setActivity(activity) {
      mat.uniforms.uActivity.value = clamp(activity, 0, 1.35);
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Soft volumetric light cone shader                                  */
/* ------------------------------------------------------------------ */

export function lightConeMaterial(color, opacity = 0.08) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        // vUv.y = 1 at the narrow top (the lamp), 0 at the wide foot
        float beam = pow(max(vUv.y, 0.0), 1.65);
        float shimmer = 0.88 + 0.12 * sin(vUv.x * 40.0 + uTime * 0.45);
        float streak = 0.86 + 0.14 * sin(vUv.x * 83.0 + uTime * 0.25 + 1.7);
        gl_FragColor = vec4(uColor, beam * uOpacity * shimmer * streak);
      }
    `,
  });
}
