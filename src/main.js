import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import './styles.css';
import { setMaxAniso, clamp } from './scene/core.js';
import { buildWorld } from './scene/world.js';
import { parseTimeInput } from './scene/daylight.js';
import { createSoundscape } from './audio.js';

const stage = document.getElementById('stage');

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  alpha: false,
  stencil: false,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.025;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
stage.appendChild(renderer.domElement);
setMaxAniso(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a162c, 0.0095);

const camera = new THREE.PerspectiveCamera(37, window.innerWidth / window.innerHeight, 0.2, 180);
camera.layers.enable(1);
camera.layers.enable(2);
const HOME = {
  position: new THREE.Vector3(18.15, 13.63, 29.32),
  target: new THREE.Vector3(0.56, 0.22, 3.74),
};
camera.position.copy(HOME.position);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.82;
controls.panSpeed = 0.74;
controls.screenSpacePanning = true;
controls.minDistance = 7.6;
controls.maxDistance = 58;
controls.minPolarAngle = 0.14;
controls.maxPolarAngle = 1.485;
controls.update();

// Keep the orbit target inside the diorama when the viewer pans around.
function clampTarget() {
  const t = controls.target;
  t.x = clamp(t.x, -8.2, 8.2);
  t.y = clamp(t.y, 0.1, 5.4);
  t.z = clamp(t.z, -8.2, 8.2);
}
controls.addEventListener('change', clampTarget);

/* ------------------------------------------------------------------ */
/*  Post-processing                                                    */
/* ------------------------------------------------------------------ */

const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = 4;
composer.renderTarget2.samples = 4;

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.325, 0.5, 1.03);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAspect: { value: window.innerWidth / window.innerHeight },
    uVignette: { value: 0.48 },
    uGrain: { value: 0.018 },
    uSat: { value: 1.075 },
    uContrast: { value: 1.035 },
    uShadowCool: { value: 1.0 },
    uWarmMids: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAspect;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uSat;
    uniform float uContrast;
    uniform float uShadowCool;
    uniform float uWarmMids;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      // gentle saturation lift & filmic S-curve
      col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uContrast + 0.5;
      // cool, slightly violet shadows
      col += (1.0 - smoothstep(0.0, 0.55, l)) * vec3(0.004, 0.008, 0.024) * uShadowCool;
      // warm mids
      col += smoothstep(0.25, 0.75, l) * (1.0 - smoothstep(0.75, 1.0, l)) * vec3(0.012, 0.006, 0.0) * uWarmMids;
      // vignette
      vec2 q = vUv - 0.5;
      q.x *= min(1.45, max(0.7, uAspect));
      float d = length(q * vec2(1.0, 1.12));
      float vig = smoothstep(0.84, 0.28, d);
      col *= mix(1.0 - uVignette, 1.0, vig);
      // very fine animated film grain
      float g = hash(floor(vUv * vec2(1920.0, 1080.0)) + fract(uTime * 0.37) * 131.0) - 0.5;
      col += g * uGrain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};
const gradePass = new ShaderPass(GradeShader);
composer.addPass(gradePass);

/* ------------------------------------------------------------------ */
/*  World                                                              */
/* ------------------------------------------------------------------ */

const world = buildWorld({ scene, camera, renderer, gradePass, bloomPass });
const soundscape = createSoundscape();
const soundButton = document.getElementById('sound-toggle');

function markInteracted() {
  document.body.classList.add('has-interacted');
  soundButton.tabIndex = 0;
}

function renderSoundState(enabled) {
  soundButton.setAttribute('aria-pressed', String(enabled));
  soundButton.setAttribute('aria-label', enabled ? '关闭环境声' : '开启环境声');
  document.body.classList.toggle('sound-on', enabled);
}

async function toggleSound() {
  try {
    const enabled = await soundscape.toggle();
    renderSoundState(enabled);
  } catch (error) {
    console.warn('Ambient sound is unavailable:', error);
  }
}

soundButton.addEventListener('click', () => {
  markInteracted();
  void toggleSound();
});
window.addEventListener('pointerdown', markInteracted, { capture: true, once: true });

// Optional initial time via URL, e.g. ?time=day or ?time=18:30
const initialTime = parseTimeInput(new URLSearchParams(window.location.search).get('time'));
if (initialTime !== null) world.time.set(initialTime, { immediate: true });

let pointScale = 1000;
function updatePointScale() {
  const h = renderer.domElement.height;
  camera.updateProjectionMatrix();
  pointScale = h * 0.5 * camera.projectionMatrix.elements[5];
  world.updatePointScale?.(pointScale);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  gradePass.uniforms.uAspect.value = w / h;
  // slightly widen the framing on narrow / portrait displays
  const narrow = clamp((1.15 - camera.aspect) / 0.65, 0, 1);
  camera.fov = 37 + narrow * 10;
  camera.updateProjectionMatrix();
  updatePointScale();
}
window.addEventListener('resize', resize);
resize();

/* ------------------------------------------------------------------ */
/*  Cursor feedback & accessibility                                    */
/* ------------------------------------------------------------------ */

controls.addEventListener('start', () => stage.classList.add('is-dragging'));
controls.addEventListener('end', () => stage.classList.remove('is-dragging'));
window.addEventListener('blur', () => stage.classList.remove('is-dragging'));

// Press R or double-click to glide back to the opening composition.
let homing = null;
function goHome() {
  homing = {
    t: 0,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
  };
}
controls.addEventListener('start', () => {
  homing = null;
});
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  markInteracted();
  if (e.key === 'r' || e.key === 'R' || e.key === 'Home') {
    goHome();
    return;
  }
  // Time-of-day controls (no UI): T cycles, 1–4 pick a time, ←/→ scrub 30 min, A toggles slow auto-advance.
  const t = world.time;
  if (e.key === 't' || e.key === 'T') {
    if (!e.repeat) t.next();
  } else if (e.key >= '1' && e.key <= '4') {
    if (!e.repeat) t.set(t.presets[Number(e.key) - 1].key);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    t.nudge(0.5);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    t.nudge(-0.5);
  } else if (e.key === 'a' || e.key === 'A') {
    if (!e.repeat) t.toggleAuto();
  } else if (e.key === 'm' || e.key === 'M') {
    if (!e.repeat) void toggleSound();
  }
});
renderer.domElement.addEventListener('dblclick', goHome);

/* ------------------------------------------------------------------ */
/*  Render loop                                                        */
/* ------------------------------------------------------------------ */

const startedAt = performance.now();
let last = startedAt;
let frame = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const t = (now - startedAt) / 1000;
  const rawDt = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.05, rawDt);
  last = now;

  if (homing) {
    homing.t = Math.min(1, homing.t + rawDt / 1.25);
    const k = homing.t * homing.t * (3 - 2 * homing.t);
    camera.position.lerpVectors(homing.fromPos, HOME.position, k);
    controls.target.lerpVectors(homing.fromTarget, HOME.target, k);
    if (homing.t >= 1) homing = null;
  }

  controls.update();
  world.update(t, dt);
  soundscape.update(t, world.living.state, world.time.state.rain);
  gradePass.uniforms.uTime.value = t;
  composer.render(dt);
  frame++;
}
requestAnimationFrame(animate);

// Small debug surface (not shown to the viewer) for automated visual checks.
window.__diorama = {
  renderer,
  scene,
  camera,
  controls,
  composer,
  bloomPass,
  world,
  goHome,
  get audio() {
    return { state: soundscape.state, enabled: soundscape.enabled };
  },
  setTime(value, opts = {}) {
    const hour = typeof value === 'number' ? value : parseTimeInput(value);
    if (hour === null) return false;
    world.time.set(hour, opts);
    return true;
  },
  get timeState() {
    return world.time.state;
  },
  get time() {
    return (performance.now() - startedAt) / 1000;
  },
  get home() {
    return { position: HOME.position.toArray(), target: HOME.target.toArray() };
  },
  setView(position, target) {
    homing = null;
    camera.position.set(position[0], position[1], position[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
  },
  get frames() {
    return frame;
  },
};
