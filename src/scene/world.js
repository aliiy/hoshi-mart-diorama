import * as THREE from 'three';
import { clamp } from './core.js';
import { createSky } from './sky.js';
import { TIMES, sampleLook, normalizeHour, formatHour, presetAt } from './daylight.js';
import { buildGround, groundHeightAt } from './ground.js';
import { buildStore } from './store.js';
import { buildStreet, signalPhase } from './street.js';
import {
  createRain,
  createSplashes,
  createDrips,
  createSteam,
} from './wet.js';
import { createWetGround } from './wet_reflect.js';
import { optimizeStaticScene } from './optimize.js';
import { createLivingDirector } from './living_events.js';
import { createPasserby } from './living_actor.js';

export function buildWorld({ scene, camera, renderer, gradePass, bloomPass }) {
  scene.background = null;
  renderer.setClearColor(0x050912, 1);
  const sky = createSky(scene);

  /* ---------------- global night lighting ---------------- */
  const hemi = new THREE.HemisphereLight(0xaac2e8, 0x262234, 0.86);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xb8ccf7, 1.12);
  moon.position.set(-13, 19, 11);
  moon.target.position.set(-1.2, 0.2, -1.2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -17;
  moon.shadow.camera.right = 17;
  moon.shadow.camera.top = 17;
  moon.shadow.camera.bottom = -17;
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 52;
  moon.shadow.bias = -0.00035;
  moon.shadow.normalBias = 0.04;
  scene.add(moon, moon.target);
  // soft cool fill from the opposite corner keeps left-side masses readable
  const rim = new THREE.DirectionalLight(0x7d92ce, 0.24);
  rim.position.set(15, 9, -13);
  rim.target.position.set(-1, 1.5, -1);
  scene.add(rim, rim.target);

  /* ---------------- world geometry ---------------- */
  const wet = createWetGround(scene);
  buildGround(scene, wet);
  const store = buildStore(scene);
  const street = buildStreet(scene, store.handles);
  const sh = store.handles;

  // Tone down the sign wash so the lettering stays crisp & readable.
    sh.signMat.color.setScalar(0.96);
    if (sh.signHalo) {
      sh.signHalo.material.opacity = 0.045;
      sh.signHalo.material.color.setRGB(1.25, 1.1, 0.85);
      sh.signHalo.scale.set(9.8, 5.6, 1);
    }

  /* ---------------- living rain / steam / drips ---------------- */
  const rain = createRain(scene);
  const splashes = createSplashes(scene, groundHeightAt);
  const steam = createSteam(scene, sh.steamEmitters);

  const dripEdges = [];
  for (let i = 0; i < 38; i++) {
    const x = -6.56 + (i / 37) * 9.82;
    dripEdges.push([x + ((i * 7) % 5) * 0.018 - 0.03, 3.407, 1.598 + ((i * 3) % 4) * 0.012, 0.174]);
  }
  for (let i = 0; i < 11; i++) {
    const z = -4.95 + (i / 10) * 4.45;
    dripEdges.push([3.635 + ((i * 5) % 3) * 0.015, 3.407, z, 0.174]);
  }
  // gentle runoff from the vending machine canopy lip
  for (const x of [3.24, 3.86, 4.44]) {
    dripEdges.push([x, 1.875, 3.11, 0.176]);
  }
  const drips = createDrips(scene, { edgePoints: dripEdges });

  /* ---------------- static batching ---------------- */
  // Mark the few animated transforms, then collapse the thousands of static
  // authored meshes into material buckets / merged ink strokes.
  if (sh.doorLeft) sh.doorLeft.userData.dynamic = true;
  if (sh.doorRight) sh.doorRight.userData.dynamic = true;
  for (const fan of sh.fans) fan.group.userData.dynamic = true;
  const skipMaterials = new Set();
  skipMaterials.add(sh.signMat);
  skipMaterials.add(sh.doorLedMat);
  if (street.handles.pylon) {
    skipMaterials.add(street.handles.pylon.faceMat);
    skipMaterials.add(street.handles.pylon.backMat);
  }
  if (street.handles.signal) {
    for (const lamp of street.handles.signal.lamps) skipMaterials.add(lamp.lensMat);
  }

  // Layer 2 = main-view-only detail. The planar mirror camera only renders
  // layer 0, so skip the 255 instanced product runs and the solid interior
  // fittings there; the luminous window posters, cooler backlights, logo and
  // glass stay in the reflection, which is all one can read through ripples.
  scene.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) {
      obj.layers.set(2);
      return;
    }
    if (
      obj.isMesh &&
      !Array.isArray(obj.material) &&
      (obj.material.isMeshToonMaterial || obj.material.isMeshStandardMaterial)
    ) {
      obj.getWorldPosition(wp);
      if (wp.x > -6.5 && wp.x < 3.15 && wp.y > 0.2 && wp.y < 3.55 && wp.z > -7.0 && wp.z < 0.2) {
        obj.layers.set(2);
      }
    }
  });
  const optimizeStats = optimizeStaticScene(scene, skipMaterials);

  /* ---------------- time-of-day bindings ---------------- */
  scene.updateMatrixWorld(true);
  const pointBindings = [];
  const haloBindings = [];
  const toonEmissives = new Map();
  const fixtureMats = new Map();
  const printMats = new Map();
  const signalLight = street.handles.signalLight;
  const underGlow = scene.getObjectByName('underbase_glow');
  const lightPos = new THREE.Vector3();
  scene.traverse((obj) => {
    if (obj.isPointLight && obj !== signalLight) {
      obj.getWorldPosition(lightPos);
      const interior =
        lightPos.x > -6.55 && lightPos.x < 3.2 && lightPos.y > 0.2 && lightPos.y < 3.55 && lightPos.z > -7.05 && lightPos.z < 0.1;
      pointBindings.push({ light: obj, base: obj.intensity, interior });
    } else if (obj.isSprite && obj.material && obj.material.isSpriteMaterial) {
      haloBindings.push({ mat: obj.material, base: obj.material.opacity });
    }
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.isMeshToonMaterial) {
        if (!toonEmissives.has(m) && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0.0005) {
          toonEmissives.set(m, { mat: m, base: m.emissiveIntensity });
        }
      } else if (
        m.isMeshBasicMaterial &&
        !m.transparent &&
        m.blending === THREE.NormalBlending &&
        m.toneMapped === false &&
        m.side !== THREE.BackSide &&
        !skipMaterials.has(m) &&
        !fixtureMats.has(m) &&
        !printMats.has(m)
      ) {
        // HDR neon tubes / lamp strips / LED bars dim with the "fixtures"
        // factor; ordinary printed posters & lit artwork (below 1.012) dim
        // more gently through the "print" factor during daylight.
        if (Math.max(m.color.r, m.color.g, m.color.b) > 1.012) {
          fixtureMats.set(m, { mat: m, base: m.color.clone() });
        } else {
          printMats.set(m, { mat: m, base: m.color.clone() });
        }
      }
    }
  });

  // Living events are created after batching so their moving silhouettes stay independent.
  const livingDirector = createLivingDirector({ seed: 20261217 });
  const passerby = createPasserby(scene);
  let livingState = livingDirector.snapshot(0);
  let liveStepCounter = 0;
  let liveStepSurface = 'pavement';
  let liveStepStrength = 0;
  let lastUpdateTime = 0;
  let steamActivity = 1;

  let currentHour = 22;
  let goalHour = 22;
  let autoTime = false;
  let visual = null;
  const AUTO_SPEED = 0.5; // hours per second when time-lapse playback is enabled

  function applyLook(v) {
    visual = v;
    sky.setAspect(camera.aspect);
    sky.apply(v.skyA, v.skyB, v.skyMix);
    renderer.toneMappingExposure = v.exposure;
    if (bloomPass) {
      bloomPass.strength = v.bloomStrength;
      bloomPass.radius = v.bloomRadius;
      bloomPass.threshold = v.bloomThreshold;
    }
    hemi.color.copy(v.hemiSky);
    hemi.groundColor.copy(v.hemiGround);
    hemi.intensity = v.hemi;
    moon.color.copy(v.keyColor);
    moon.intensity = v.keyIntensity;
    rim.color.copy(v.rimColor);
    rim.intensity = v.rimIntensity;
    scene.fog.color.copy(v.fogColor);
    scene.fog.density = v.fogDensity;
    if (gradePass) {
      const g = gradePass.uniforms;
      g.uSat.value = v.saturation;
      g.uContrast.value = v.contrast;
      g.uVignette.value = v.vignette;
      g.uGrain.value = v.grain;
      g.uShadowCool.value = v.shadowCool;
      g.uWarmMids.value = v.warmMids;
    }
    for (const b of pointBindings) {
      b.light.intensity = b.base * (b.interior ? v.interiorLights : v.exteriorLights);
    }
    for (const h of haloBindings) h.mat.opacity = h.base * v.halo;
    for (const b of toonEmissives.values()) b.mat.emissiveIntensity = b.base * v.emissive;
    for (const f of fixtureMats.values()) f.mat.color.copy(f.base).multiplyScalar(v.fixtures);
    for (const f of printMats.values()) f.mat.color.copy(f.base).multiplyScalar(v.print);
    if (underGlow) underGlow.material.opacity = 0.85 * (0.12 + 0.88 * v.halo);
    sh.glassMat.uniforms.uRain.value = clamp(v.rain, 0, 1);
    wet.setWeather({ rain: v.rain, wet: v.wet, skyColor: v.skyReflect });
    rain.setAmount?.(v.rain);
    splashes.setAmount?.(v.rain);
    drips.setAmount?.(v.rain);
    sh.setClock?.(v.hour);
  }

  function updateTime(dt) {
    if (autoTime) goalHour += dt * AUTO_SPEED;
    const diff = goalHour - currentHour;
    if (Math.abs(diff) > 0.0004) {
      const k = 1 - Math.exp(-dt * 1.75);
      currentHour += diff * k;
      if (Math.abs(goalHour - currentHour) < 0.012) currentHour = goalHour;
      applyLook(sampleLook(currentHour));
    } else if (currentHour !== goalHour) {
      currentHour = goalHour;
      applyLook(sampleLook(currentHour));
    }
    // keep the unwrapped clock bounded after long manual/auto journeys
    if (!autoTime && currentHour === goalHour && Math.abs(goalHour) >= 72) {
      const wrap = Math.floor(goalHour / 24) * 24;
      goalHour -= wrap;
      currentHour -= wrap;
    }
  }

  const time = {
    presets: TIMES,
    autoSpeed: AUTO_SPEED,
    get hour() {
      return normalizeHour(currentHour);
    },
    get state() {
      const p = presetAt(currentHour, 0.18);
      return {
        key: p ? p.key : null,
        label: p ? p.label : '时段流转',
        weather: p ? p.weather : '',
        clock: formatHour(currentHour),
        hour: normalizeHour(currentHour),
        goalHour: normalizeHour(goalHour),
        auto: autoTime,
        transitioning: Math.abs(goalHour - currentHour) > 0.0005,
        sky: !visual || visual.skyA === visual.skyB || visual.skyMix < 0.002
          ? visual?.skyA ?? 'night'
          : visual.skyMix > 0.998
            ? visual.skyB
            : `${visual.skyA}>${visual.skyB}`,
        rain: visual ? +visual.rain.toFixed(3) : 1,
      };
    },
    set(value, opts = {}) {
      let target;
      if (typeof value === 'string' && Number.isNaN(Number(value))) {
        const p = TIMES.find((q) => q.key === value || q.label === value);
        target = p ? p.hour : NaN;
      } else {
        target = Number(value);
      }
      if (!Number.isFinite(target)) return false;
      autoTime = false;
      const t = normalizeHour(target);
      if (opts.immediate) {
        currentHour = t;
        goalHour = t;
        applyLook(sampleLook(currentHour));
        return true;
      }
      const gm = normalizeHour(goalHour);
      let delta = t - gm;
      if (delta > 12) delta -= 24;
      if (delta <= -12) delta += 24;
      goalHour += delta;
      return true;
    },
    nudge(delta) {
      autoTime = false;
      goalHour += Number(delta) || 0;
    },
    next() {
      // always march forward: night → dawn → afternoon → dusk → night
      autoTime = false;
      const gm = normalizeHour(goalHour);
      const nextP = TIMES.find((p) => p.hour > gm + 0.002) || TIMES[0];
      let delta = nextP.hour - gm;
      if (delta <= 0.002) delta += 24;
      goalHour += delta;
      return nextP.key;
    },
    toggleAuto(force) {
      const nextAuto = typeof force === 'boolean' ? force : !autoTime;
      if (nextAuto !== autoTime) {
        autoTime = nextAuto;
        goalHour = currentHour;
      }
      return autoTime;
    },
  };
  applyLook(sampleLook(currentHour));

  let pointScale = 1000;
  const doorLedColorOpen = new THREE.Color('#4fffc0').multiplyScalar(1.8);
  const doorLedColorClosed = new THREE.Color('#ff6257').multiplyScalar(1.65);
  const tmpColor = new THREE.Color();
  let fanAngle = 0;

  function update(t, dt) {
    updateTime(dt);
    lastUpdateTime = t;
    livingState = livingDirector.snapshot(t);
    const walk = passerby.update(t, dt, livingState, visual ? visual.rain : 1, pointScale);
    if (walk.lastStep) {
      liveStepCounter = walk.lastStep.counter;
      liveStepSurface = walk.lastStep.surface;
      liveStepStrength = walk.lastStep.strength;
    }
    steamActivity = 1 + livingState.interiorFocus * 0.65;
    steam.setActivity?.(steamActivity);
    rain.setGust?.(livingState.gust * (visual ? Math.min(1, visual.rain) : 1));
    sky.setAspect(camera.aspect);
    const halo = visual ? visual.halo : 1;
    const signLevel = visual ? visual.sign : 1;
    const lenses = visual ? visual.lenses : 1;
    /* reflections, rain, splashes, steam, drips */
    wet.update(t, camera);
    rain.update(t);
    splashes.update(t, pointScale);
    steam.update(t, pointScale);
    drips.update(t, pointScale);

    /* glass rain streaks */
    sh.glassMat.uniforms.uTime.value = t;

    /* rooftop fans */
    for (const fan of sh.fans) {
      fan.group.rotation.y += dt * fan.speed * 4.2;
    }

    /* storefront sign: alive with a nearly imperceptible flutter */
    let flicker = 0.978 + 0.018 * Math.sin(t * 21.7) + 0.012 * Math.sin(t * 6.1 + 1.3);
    const cyc = t % 15.7;
    if ((cyc > 11.42 && cyc < 11.56) || (cyc > 11.64 && cyc < 11.71)) flicker *= 0.72;
    sh.signMat.color.setScalar(0.96 * flicker * signLevel);
    if (sh.signHalo) sh.signHalo.material.opacity = 0.042 * flicker * halo;

    /* pylon sign: separate slow electric pulse + tiny blink */
    const pylon = street.handles.pylon;
    if (pylon) {
      let pf = 0.985 + 0.02 * Math.sin(t * 5.2 + 0.4) + 0.012 * Math.sin(t * 17.3);
      const pc = (t + 4.2) % 19.3;
      if (pc > 13.1 && pc < 13.25) pf *= 0.68;
      pylon.faceMat.color.setScalar(0.9 * pf * signLevel);
      pylon.backMat.color.setScalar(0.84 * pf * signLevel);
      if (pylon.halo) pylon.halo.material.opacity = 0.09 * pf * halo;
    }

    /* vending machine lightboxes gently breathe */
    street.handles.vending.forEach((v, i) => {
      if (v.halo) v.halo.material.opacity = (0.08 + 0.01 * Math.sin(t * 2.1 + i * 2.4)) * halo;
    });

    /* automatic sliding doors are opened by the guest, never on a private timer */
    const e = livingState.door;
    const shift = 0.955;
    sh.doorLeft.position.x = -1.36 - shift * e;
    sh.doorRight.position.x = -0.44 + shift * e;
    tmpColor.copy(doorLedColorClosed).lerp(doorLedColorOpen, e);
    sh.doorLedMat.color.copy(tmpColor);
    if (sh.doorLedGlow) {
      sh.doorLedGlow.material.color.copy(tmpColor).multiplyScalar(0.7);
      sh.doorLedGlow.material.opacity = (0.55 + 0.3 * Math.sin(t * 3.2 + 1.0)) * (0.3 + 0.7 * halo);
    }

    /* distant corner traffic signal */
    const basePhase = signalPhase(t);
    const hold = livingState.trafficHold;
    const phase = {
      green: basePhase.green * (1 - hold),
      amber: basePhase.amber * (1 - hold),
      red: basePhase.red * (1 - hold) + hold,
    };
    if (street.handles.signal) {
      for (const lamp of street.handles.signal.lamps) {
        const level = phase[lamp.name] ?? 0;
        lamp.lensMat.color.copy(lamp.baseColor).multiplyScalar((0.035 + level * 2.0) * (0.58 + 0.42 * lenses));
        lamp.halo.material.opacity = level * 0.16 * halo;
        lamp.halo.material.color.copy(lamp.baseColor).multiplyScalar(0.75 + level * 0.6);
        const sc = 1.0 + level * 0.16;
        lamp.halo.scale.set(sc, sc, 1);
      }
      const sl = street.handles.signalLight;
      if (sl) {
        const g = new THREE.Color(0x32f5c0);
        const a = new THREE.Color(0xffc646);
        const r = new THREE.Color(0xff5359);
        sl.color.setRGB(0, 0, 0);
        sl.color.r = g.r * phase.green + a.r * phase.amber + r.r * phase.red;
        sl.color.g = g.g * phase.green + a.g * phase.amber + r.g * phase.red;
        sl.color.b = g.b * phase.green + a.b * phase.amber + r.b * phase.red;
        sl.intensity = (1.2 + phase.green * 3.4 + phase.amber * 3.8 + phase.red * 4.0) * (visual ? visual.signalLight : 1);
      }
    }

    /* tiny breathing of the warm street lamps */
    if (street.lamps.lamp1?.halo) {
      street.lamps.lamp1.halo.material.opacity = (0.34 + 0.018 * Math.sin(t * 1.6)) * halo;
    }
    if (street.lamps.lamp2?.halo) {
      street.lamps.lamp2.halo.material.opacity = (0.22 + 0.014 * Math.sin(t * 1.25 + 0.7)) * halo;
    }
  }

  return {
    update,
    updatePointScale(ps) {
      pointScale = ps;
    },
    wet,
    store,
    street,
    optimizeStats,
    time,
    sky,
    living: {
      get state() {
        return {
          ...livingState,
          stepCounter: liveStepCounter,
          stepSurface: liveStepSurface,
          stepStrength: liveStepStrength,
        };
      },
      get steamActivity() {
        return steamActivity;
      },
      trigger(delay = 0) {
        return livingDirector.trigger(lastUpdateTime, { delay });
      },
      get nextStart() {
        return livingDirector.nextStartAfter(lastUpdateTime);
      },
    },
  };
}
