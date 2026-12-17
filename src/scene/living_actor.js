import {
  THREE,
  toon,
  addRoundedB,
  addBoxB,
  addSphere,
} from './core.js';
import { samplePasserbyMotion } from './living_motion.js';

// Kept local to avoid depending on helper default details for the few bespoke parts.
const TAU = Math.PI * 2;

function makeUmbrella() {
  const group = new THREE.Group();
  group.name = 'passerby_umbrella';
  const shaftMat = toon('#d9e5ee', { unique: true, emissiveMix: 0.12 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.42, 8), shaftMat);
  shaft.position.y = 1.23;
  group.add(shaft);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 7, 16, Math.PI), shaftMat);
  hook.position.set(0.075, 0.53, 0);
  hook.rotation.z = Math.PI;
  group.add(hook);

  const canopy = new THREE.Group();
  const canopyMat = new THREE.MeshBasicMaterial({
    color: 0xccebf4,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const domeGeo = new THREE.SphereGeometry(0.74, 20, 8, 0, TAU, 0, Math.PI / 2);
  const dome = new THREE.Mesh(domeGeo, canopyMat);
  dome.scale.y = 0.42;
  dome.position.y = 1.86;
  dome.renderOrder = 7;
  canopy.add(dome);

  const rimMat = new THREE.MeshBasicMaterial({ color: 0xe2f6fb, transparent: true, opacity: 0.52, depthWrite: false, toneMapped: false });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.012, 5, 28), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.86;
  rim.renderOrder = 8;
  canopy.add(rim);

  const ribPositions = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ribPositions.push(0, 2.17, 0, Math.cos(a) * 0.74, 1.86, Math.sin(a) * 0.74);
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPositions, 3));
  const ribs = new THREE.LineSegments(
    ribGeo,
    new THREE.LineBasicMaterial({ color: 0xdaf3f8, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }),
  );
  ribs.renderOrder = 8;
  canopy.add(ribs);
  group.add(canopy);
  return { group, canopy, canopyMat, rimMat };
}

function createWetTrace(scene) {
  const capacity = 18;
  const positions = new Float32Array(capacity * 3);
  const births = new Float32Array(capacity).fill(-100);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aBirth', new THREE.BufferAttribute(births, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPointScale: { value: 1000 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPointScale;
      attribute float aBirth;
      varying float vAge;
      void main() {
        vAge = clamp((uTime - aBirth) / 4.5, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float alive = step(-0.5, aBirth) * (1.0 - step(0.995, vAge));
        gl_PointSize = alive * (0.13 + vAge * 0.09) * uPointScale / max(0.5, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAge;
      void main() {
        float d = length((gl_PointCoord - 0.5) * 2.0);
        float ring = smoothstep(0.42, 0.64, d) * (1.0 - smoothstep(0.66, 0.94, d));
        float pool = (1.0 - smoothstep(0.15, 0.72, d)) * 0.25;
        float fade = (1.0 - vAge) * (1.0 - vAge);
        gl_FragColor = vec4(0.48, 0.72, 0.9, (ring * 0.5 + pool) * fade);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'passerby_wet_trace';
  points.frustumCulled = false;
  points.renderOrder = 13;
  scene.add(points);
  let cursor = 0;

  return {
    update(time, pointScale) {
      mat.uniforms.uTime.value = time;
      if (pointScale) mat.uniforms.uPointScale.value = pointScale;
    },
    emit(x, y, z, time) {
      positions[cursor * 3] = x;
      positions[cursor * 3 + 1] = y;
      positions[cursor * 3 + 2] = z;
      births[cursor] = time;
      cursor = (cursor + 1) % capacity;
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aBirth.needsUpdate = true;
    },
  };
}

export function createPasserby(scene) {
  const root = new THREE.Group();
  root.name = 'living_passerby';
  root.visible = false;
  scene.add(root);
  const rig = new THREE.Group();
  root.add(rig);

  const coatMat = toon('#e66f62', { unique: true, emissiveMix: 0.16 });
  const scarfMat = toon('#f6d38a', { unique: true, emissiveMix: 0.18 });
  const bagMat = toon('#f0cf86', { unique: true, emissiveMix: 0.16 });
  const hairMat = toon('#263142', { unique: true, emissiveMix: 0.1 });
  const skinMat = toon('#f1c8aa', { unique: true, emissiveMix: 0.14 });
  const trousersMat = toon('#283a53', { unique: true, emissiveMix: 0.1 });
  const bootMat = toon('#17283b', { unique: true, emissiveMix: 0.08 });

  addRoundedB(rig, 0.56, 0.68, 0.34, 0.16, coatMat, 0, 0.62, 0, {
    hull: true,
    hullT: 0.025,
    segments: 3,
  });
  // A short flared hem gives the silhouette a coat rather than a capsule.
  addRoundedB(rig, 0.62, 0.22, 0.37, 0.12, coatMat, 0, 0.57, -0.01, { hull: false, segments: 2 });

  const head = new THREE.Group();
  head.position.set(0, 1.45, 0);
  rig.add(head);
  addSphere(head, 0.225, skinMat, 0, 0, 0.055, { ws: 18, hs: 12, hull: false });
  addSphere(head, 0.245, hairMat, 0, 0.065, -0.055, { ws: 18, hs: 12, hull: false, scale: [1.04, 0.92, 0.88] });
  addSphere(head, 0.12, hairMat, -0.16, 0.09, -0.06, { ws: 12, hs: 8, hull: false, scale: [0.72, 1.0, 0.82] });
  addSphere(head, 0.12, hairMat, 0.16, 0.09, -0.06, { ws: 12, hs: 8, hull: false, scale: [0.72, 1.0, 0.82] });
  const inkMat = toon('#142236', { unique: true, emissiveMix: 0.05 });
  addSphere(head, 0.025, inkMat, -0.075, 0.01, 0.252, { ws: 8, hs: 6, hull: false });
  addSphere(head, 0.025, inkMat, 0.075, 0.01, 0.252, { ws: 8, hs: 6, hull: false });
  addSphere(head, 0.04, toon('#df8f87', { unique: true, emissiveMix: 0.12 }), -0.14, -0.055, 0.23, {
    ws: 8,
    hs: 6,
    hull: false,
    scale: [1, 0.5, 0.3],
  });
  addSphere(head, 0.04, toon('#df8f87', { unique: true, emissiveMix: 0.12 }), 0.14, -0.055, 0.23, {
    ws: 8,
    hs: 6,
    hull: false,
    scale: [1, 0.5, 0.3],
  });

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 7, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 1.23, 0.01);
  rig.add(scarf);
  addRoundedB(rig, 0.12, 0.32, 0.09, 0.035, scarfMat, -0.12, 0.95, 0.18, { hull: false, segments: 2 });

  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.64, 0);
    rig.add(pivot);
    addRoundedB(pivot, 0.18, 0.5, 0.2, 0.07, trousersMat, 0, -0.61, 0, { hull: true, hullT: 0.02, segments: 2 });
    addRoundedB(pivot, 0.21, 0.15, 0.31, 0.065, bootMat, 0, -0.66, 0.055, { hull: true, hullT: 0.018, segments: 2 });
    return pivot;
  };
  const legLeft = makeLeg(-0.155);
  const legRight = makeLeg(0.155);

  const makeArm = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.16, 0);
    rig.add(pivot);
    addRoundedB(pivot, 0.18, 0.52, 0.2, 0.075, coatMat, 0, -0.5, 0, { hull: true, hullT: 0.02, segments: 2 });
    addSphere(pivot, 0.105, skinMat, 0, -0.55, 0.01, { ws: 12, hs: 8, hull: false });
    return pivot;
  };
  const armLeft = makeArm(-0.355);
  const armRight = makeArm(0.355);
  armRight.rotation.x = -0.22;

  const paperBag = new THREE.Group();
  paperBag.name = 'passerby_paper_bag';
  paperBag.position.set(-0.43, 0.54, 0.08);
  rig.add(paperBag);
  addRoundedB(paperBag, 0.27, 0.31, 0.14, 0.035, bagMat, 0, 0.02, 0, { hull: true, hullT: 0.018, segments: 2 });
  addBoxB(paperBag, 0.055, 0.16, 0.012, toon('#f7ead0', { unique: true, emissiveMix: 0.16 }), 0, 0.18, 0.078, { hull: false });
  const handleMat = toon('#a77450', { unique: true, emissiveMix: 0.08 });
  const handleGeo = new THREE.TorusGeometry(0.075, 0.011, 6, 14, Math.PI);
  const handleA = new THREE.Mesh(handleGeo, handleMat);
  handleA.position.set(-0.055, 0.33, 0);
  paperBag.add(handleA);
  const handleB = handleA.clone();
  handleB.position.x = 0.055;
  paperBag.add(handleB);
  paperBag.visible = false;

  const umbrella = makeUmbrella();
  umbrella.group.position.x = 0.43;
  rig.add(umbrella.group);

  const wetTrace = createWetTrace(scene);
  const walk = {
    phase: 0,
    distance: 0,
    stepCounter: 0,
    lastStep: null,
    yaw: null,
    variantIndex: -1,
    visible: false,
  };

  const setMaterialColor = (mat, hex) => {
    const c = new THREE.Color(hex);
    mat.color.copy(c);
    mat.emissive.copy(c).multiplyScalar(mat.userData.emissiveMix ?? 0.14);
  };

  const applyVariant = (variant, index) => {
    if (!variant || walk.variantIndex === index) return;
    walk.variantIndex = index;
    setMaterialColor(coatMat, variant.coat);
    setMaterialColor(scarfMat, variant.scarf);
    setMaterialColor(bagMat, variant.bag);
    setMaterialColor(hairMat, variant.hair);
  };

  const angularDifference = (to, from) => {
    let d = (to - from + Math.PI) % TAU;
    if (d < 0) d += TAU;
    return d - Math.PI;
  };

  return {
    root,
    update(time, dt, state, wetness = 1, pointScale = 1000) {
      const active = state.phase === 'active' && !!state.variant;
      root.visible = active;
      wetTrace.update(time, pointScale);
      if (!active) {
        walk.visible = false;
        walk.lastStep = null;
        return walk;
      }
      applyVariant(state.variant, state.eventIndex);
      const motion = samplePasserbyMotion(state.eventProgress, state.variant);
      const onRoad = motion.z > 3.35 && motion.z < 8.2 && motion.x < 4.86;
      root.position.set(motion.x, onRoad ? 0.045 : 0.175, motion.z);
      if (!walk.visible || walk.yaw === null) walk.yaw = motion.yaw;
      else walk.yaw += angularDifference(motion.yaw, walk.yaw) * Math.min(1, dt * 9);
      root.rotation.y = walk.yaw;
      walk.visible = true;

      walk.phase += dt * motion.walking * 8.2;
      const stride = Math.sin(walk.phase) * 0.5 * motion.walking;
      legLeft.rotation.x = stride;
      legRight.rotation.x = -stride;
      armLeft.rotation.x = -stride * 0.58;
      armRight.rotation.x = -0.22 + Math.sin(walk.phase + Math.PI) * 0.05 * motion.walking;
      rig.position.y = Math.abs(Math.sin(walk.phase)) * 0.032 * motion.walking;
      rig.rotation.z = Math.sin(walk.phase * 0.5) * 0.018 * motion.walking;

      const gustLean = 0.035 + state.gust * 0.12;
      umbrella.group.rotation.z = -gustLean + Math.sin(time * 4.2) * 0.012 * state.gust;
      umbrella.group.rotation.x = Math.sin(time * 3.1 + 0.6) * 0.01 * state.gust;
      const canopyVisible = wetness > 0.035;
      umbrella.canopy.visible = canopyVisible;
      umbrella.canopyMat.opacity = 0.12 + Math.min(1, wetness) * 0.1;

      paperBag.visible = motion.bag > 0.015;
      paperBag.scale.setScalar(Math.max(0.001, motion.bag));
      paperBag.rotation.z = -stride * 0.2;

      const stepLength = onRoad ? 0.5 : 0.45;
      if (motion.walking > 0.05) {
        // Integrate the authored path rather than grounding steps in frame rate.
        const speedScale = 0.12 + motion.walking * 0.88;
        walk.distance += dt * speedScale;
        if (walk.distance >= stepLength) {
          walk.distance -= stepLength;
          walk.stepCounter++;
          const surface = motion.inside || motion.z < 0 ? 'indoor' : onRoad ? 'road' : 'pavement';
          const side = walk.stepCounter % 2 ? 0.11 : -0.11;
          const x = motion.x + Math.cos(walk.yaw) * side;
          const z = motion.z - Math.sin(walk.yaw) * side;
          if (surface !== 'indoor' && wetness > 0.04) {
            wetTrace.emit(x, onRoad ? 0.075 : 0.205, z, time);
          }
          walk.lastStep = { counter: walk.stepCounter, surface, strength: motion.walking };
        } else {
          walk.lastStep = null;
        }
      } else {
        walk.lastStep = null;
      }
      return walk;
    },
  };
}
