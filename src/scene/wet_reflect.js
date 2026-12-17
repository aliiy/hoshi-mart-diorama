import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/* A single planar-reflection sheet sits just above the pavement. The
 * mirrored camera clips everything beneath it, so the reflection captures
 * the whole shop, vending machines, lamps and skyline without being blocked
 * by the raised sidewalk slab. The sheet is transparent and blends a wet
 * mirror over both the road and the raised paver slabs. */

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

const SIDE_PUDDLES = [
  [-5.7, 2.25, 1.2, 0.62],
  [-0.55, 1.65, 0.86, 0.44],
  [1.7, 1.55, 0.62, 0.36],
  [3.45, 1.55, 0.62, 0.52],
  [4.06, -1.55, 0.44, 0.9],
  [-7.85, -1.7, 0.46, 1.05],
  [11.0, 4.9, 0.5, 1.05],
  [-3.7, 9.45, 0.95, 0.55],
  [4.15, 9.45, 0.62, 0.52],
  [2.9, 2.85, 0.55, 0.24],
].map((p) => new THREE.Vector4(...p));

const WetMirrorShader = {
  name: 'WetMirrorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3(18, 14, 30) },
    uRain: { value: 1 },
    uWet: { value: 1 },
    uRoadPuddles: { value: ROAD_PUDDLES.map((v) => v.clone()) },
    uSidePuddles: { value: SIDE_PUDDLES.map((v) => v.clone()) },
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
    uniform float uRain;
    uniform float uWet;
    uniform vec4 uRoadPuddles[10];
    uniform vec4 uSidePuddles[10];
    varying vec4 vRefl;
    varying vec3 vWorld;
    varying vec2 vUv;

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
    float puddleRoad(vec2 p, float ta, float tb) {
      float n = fbm(p * 0.34 + vec2(3.2, 8.7));
      float n2 = fbm(p * 1.15 + vec2(11.0, 2.5));
      float mask = smoothstep(ta, tb, n * 0.72 + n2 * 0.28 + 0.035);
      for (int i = 0; i < 10; i++) {
        vec4 s = uRoadPuddles[i];
        vec2 q = p - s.xy;
        float wob = fbm(p * 0.9 + vec2(21.0, float(i) * 3.1)) - 0.5;
        float e = length(q / s.zw) + wob * 0.62;
        float m = smoothstep(1.02, 0.52, e);
        m = m * m * (3.0 - 2.0 * m);
        mask = max(mask, m);
      }
      return clamp(mask, 0.0, 1.0);
    }
    float puddleSide(vec2 p, float ta, float tb) {
      float n = fbm(p * 0.42 + vec2(7.4, 4.1));
      float n2 = fbm(p * 1.3 + vec2(2.0, 12.5));
      float mask = smoothstep(ta, tb, n * 0.7 + n2 * 0.3 + 0.03);
      for (int i = 0; i < 10; i++) {
        vec4 s = uSidePuddles[i];
        vec2 q = p - s.xy;
        float wob = fbm(p * 1.1 + vec2(15.0, float(i) * 2.7)) - 0.5;
        float e = length(q / s.zw) + wob * 0.6;
        float m = smoothstep(1.02, 0.5, e);
        m = m * m * (3.0 - 2.0 * m);
        mask = max(mask, m);
      }
      return clamp(mask, 0.0, 1.0);
    }
    float rippleField(vec2 p, float t, float density) {
      float acc = 0.0;
      for (int l = 0; l < 2; l++) {
        float cs = (l == 0) ? 0.68 : 1.05;
        vec2 q = p / cs + vec2(float(l) * 11.73, 3.17);
        vec2 id = floor(q);
        vec2 f = fract(q) - 0.5;
        float r1 = hash21(id + vec2(1.3, 7.1) + float(l) * 4.7);
        float r2 = hash21(id.yx + vec2(4.2, 1.9) + float(l) * 9.1);
        float isOn = step(1.0 - density, r2);
        float phase = fract(t * (0.5 + 0.36 * r1) + r2 * 5.0 + r1 * 2.0);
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

    void main() {
      vec2 p = vWorld.xz;
      // raised sidewalk slab footprint
      float lot = step(-11.57, p.x) * step(p.x, 4.88) * step(-11.57, p.y) * step(p.y, 3.37);
      float sw = step(8.18, p.y) * step(p.y, 11.47) * step(-11.57, p.x) * step(p.x, 4.98);
      float ew = step(9.98, p.x) * step(p.x, 11.47) * step(-11.57, p.y) * step(p.y, 8.22);
      float cw = step(9.98, p.x) * step(p.x, 11.47) * step(8.18, p.y) * step(p.y, 11.47);
      float sideMask = clamp(lot + sw + ew + cw, 0.0, 1.0);

      // sheltered strip under the canopy and under store overhang stays dry
      float dry = step(-6.74, p.x) * step(p.x, 3.42) * step(0.2, p.y) * step(p.y, 1.62);
      float dryK = dry * sideMask;

      float wetK = clamp(uWet, 0.0, 1.0);
      float rainK = clamp(uRain, 0.0, 1.0);
      float pRoad = puddleRoad(p, mix(0.62, 0.54, wetK), mix(0.74, 0.64, wetK)) * mix(0.26, 1.0, wetK);
      float pSide = puddleSide(p, mix(0.63, 0.5, wetK), mix(0.76, 0.63, wetK)) * mix(0.26, 1.0, wetK) * (1.0 - dryK * 0.94);
      float puddle = mix(pRoad, pSide, sideMask);
      float dampArea = smoothstep(0.32, 0.68, fbm(p * 0.7 + vec2(5.0, 13.0)));
      float fineVar = fbm(p * 2.3 + vec2(4.0, 1.0));
      float ripples = rippleField(p * 1.15, uTime, 0.64 * rainK) * (1.0 - dryK * 0.95) * (0.16 + 0.84 * puddle);

      vec2 reflUV = vRefl.xy / max(vRefl.w, 1e-4);
      float blur = mix(0.0054, 0.0016, puddle);
      vec2 wobble = vec2(
        vnoise(p * 3.2 + uTime * 0.08 + 2.0) - 0.5,
        vnoise(p * 3.6 - uTime * 0.06 + 4.0) - 0.5
      ) * mix(0.012, 0.0042, puddle) * (0.52 + 0.48 * rainK);
      vec2 ripOff = vec2(
        vnoise(p * 12.0 + uTime * 0.55) - 0.5,
        vnoise(p * 12.0 - uTime * 0.5 + 8.0) - 0.5
      ) * ripples * 0.018;
      vec2 uv = reflUV + wobble + ripOff;

      vec3 refl = vec3(0.0);
      float wsum = 0.0;
      for (int i = -3; i <= 3; i++) {
        float fi = float(i);
        float w = 1.0 - abs(fi) / 5.1;
        vec2 off = vec2(fi * blur * 0.22, fi * blur);
        vec3 s = texture2D(tDiffuse, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
        refl += s * w;
        wsum += w;
      }
      refl /= wsum;
      // keep very hot reflected lightboxes from clipping to pure white
      refl = refl / (1.0 + refl * 0.16);

      vec3 col;
      float alpha;
      if (sideMask > 0.5) {
        col = refl * vec3(0.82, 0.91, 1.0);
        col += puddle * vec3(0.010, 0.018, 0.038);
        col += ripples * vec3(0.26, 0.4, 0.64);
        alpha = mix((0.10 + 0.22 * dampArea + 0.07 * fineVar) * mix(0.34, 1.0, wetK), 0.86, puddle);
        alpha *= (1.0 - dryK * 0.58);
      } else {
        col = refl * vec3(0.8, 0.9, 1.0) * 1.03;
        col += puddle * vec3(0.010, 0.018, 0.038);
        col += ripples * vec3(0.26, 0.4, 0.64);
        float fres = pow(1.0 - clamp(dot(normalize(uCamPos - vWorld), vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 2.0);
        alpha = mix((0.15 + 0.15 * dampArea + 0.08 * fineVar) * mix(0.34, 1.0, wetK), 0.9, puddle) * (0.82 + 0.22 * fres);
      }
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.93));
    }
  `,
};

export function createWetGround(scene) {
  // The mirror plane lives just above the sidewalks (top = 0.16) so the
  // mirrored camera can see the shop and street above the pavement.
  const geo = new THREE.PlaneGeometry(24, 24, 1, 1);
  const reflector = new Reflector(geo, {
    clipBias: 0.002,
    textureWidth: 1200,
    textureHeight: 750,
    multisample: 2,
    color: 0xffffff,
    shader: WetMirrorShader,
  });
  reflector.name = 'wet_road_reflector';
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0.17, 0);
  reflector.renderOrder = 4;
  reflector.material.transparent = true;
  reflector.material.depthWrite = false;
  reflector.material.blending = THREE.NormalBlending;
  reflector.material.toneMapped = false;
  scene.add(reflector);

  const originalBeforeRender = reflector.onBeforeRender;
  let reflectionTick = 0;
  const skyClear = new THREE.Color(0x000000);
  reflector.onBeforeRender = function (renderer, scn, cam) {
    // The water is animated procedurally at display rate; refreshing the
    // planar capture on alternate frames halves its cost with no visible
    // loss behind the ripples and blur taps.
    if (reflectionTick++ % 2 === 1) return;
    const prevBg = scn.background;
    const prevColor = renderer.getClearColor(new THREE.Color()).clone();
    const prevAlpha = renderer.getClearAlpha();
    scn.background = null;
    renderer.setClearColor(skyClear, 1);
    originalBeforeRender.call(this, renderer, scn, cam);
    scn.background = prevBg;
    renderer.setClearColor(prevColor, prevAlpha);
  };

  return {
    reflector,
    update(t, camera) {
      reflector.material.uniforms.uTime.value = t;
      if (camera) reflector.material.uniforms.uCamPos.value.copy(camera.position);
    },
    setWeather({ rain = 1, wet = 1, skyColor = null } = {}) {
      const u = reflector.material.uniforms;
      if (u.uRain) u.uRain.value = rain;
      if (u.uWet) u.uWet.value = wet;
      if (skyColor) {
        if (skyColor.isColor) skyClear.copy(skyColor);
        else skyClear.set(skyColor);
      }
    },
  };
}
