import { THREE, toon } from './core.js';
import { samplePasserbyMotion } from './living_motion.js';
import { createWhalechan } from './whalechan.js';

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

  // A separate slim silhouette replaces the open canopy as soon as it is folded.
  const folded = new THREE.Group();
  folded.name = 'passerby_folded_umbrella';
  const foldedMat = new THREE.MeshBasicMaterial({
    color: 0x9fcddd,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const fabric = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.072, 0.78, 9), foldedMat);
  fabric.position.y = 0.43;
  fabric.renderOrder = 7;
  folded.add(fabric);
  const closedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.94, 7), shaftMat);
  closedShaft.position.y = 0.44;
  folded.add(closedShaft);
  const bandMat = new THREE.MeshBasicMaterial({ color: 0xf3d08a, transparent: true, opacity: 0.86, toneMapped: false });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 16), bandMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.31;
  folded.add(band);
  const foldedHook = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 7, 14, Math.PI), shaftMat);
  foldedHook.position.set(0.058, 0.02, 0);
  foldedHook.rotation.z = Math.PI;
  folded.add(foldedHook);
  folded.position.set(0.4, 0.64, 0.03);
  folded.rotation.z = 0.18;
  folded.visible = false;

  return { group, canopy, canopyMat, rimMat, ribs, folded };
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

  const whale = createWhalechan();
  const {
    rig,
    head,
    armLeft,
    armRight,
    legLeft,
    legRight,
    tail,
    flukeLeft,
    flukeRight,
    finLeft,
    finRight,
    paperBag,
  } = whale;
  root.add(rig);

  const umbrella = makeUmbrella();
  umbrella.group.position.x = 0.43;
  rig.add(umbrella.group, umbrella.folded);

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

  const applyVariant = (variant, index) => {
    if (!variant || walk.variantIndex === index) return;
    walk.variantIndex = index;
    whale.setBagColor(variant.bag);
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
      armLeft.rotation.x = -stride * 0.58 - motion.reach * 1.2;
      armRight.rotation.x = -0.16 + Math.sin(walk.phase + Math.PI) * 0.05 * motion.walking;
      rig.position.y = Math.abs(Math.sin(walk.phase)) * 0.034 * motion.walking;
      rig.rotation.x = motion.reach * 0.055;
      rig.rotation.z = Math.sin(walk.phase * 0.5) * 0.018 * motion.walking;
      head.rotation.x = motion.reach * 0.09;
      head.rotation.z = Math.sin(walk.phase * 0.5) * 0.018 * motion.walking;

      // Fin ears, curly tips and the whale tail keep moving even while she pauses.
      const finFlutter = Math.sin(time * 3.4) * 0.045 + Math.sin(walk.phase) * 0.035 * motion.walking;
      finLeft.rotation.z = -finFlutter;
      finRight.rotation.z = finFlutter;
      tail.rotation.y = Math.sin(walk.phase * 0.8) * 0.2 * motion.walking + Math.sin(time * 2.15) * 0.07;
      tail.rotation.x = 0.06 + Math.sin(time * 1.7 + 0.5) * 0.035 + motion.reach * 0.06;
      flukeLeft.rotation.z = 0.1 + Math.sin(time * 2.15 + 0.4) * 0.09;
      flukeRight.rotation.z = -0.1 - Math.sin(time * 2.15 + 0.4) * 0.09;

      const openTarget = wetness > 0.035 ? motion.umbrellaOpen : 0;
      const openAmount = Math.max(0, Math.min(1, openTarget));
      umbrella.group.visible = openAmount > 0.025;
      const gustLean = 0.035 + state.gust * 0.12;
      umbrella.group.position.y = -(1 - openAmount) * 0.2;
      umbrella.group.rotation.z = -gustLean + Math.sin(time * 4.2) * 0.012 * state.gust - (1 - openAmount) * 0.08;
      umbrella.group.rotation.x = Math.sin(time * 3.1 + 0.6) * 0.01 * state.gust;
      umbrella.canopy.visible = openAmount > 0.025;
      umbrella.canopy.scale.set(0.82 + openAmount * 0.18, 1, 0.82 + openAmount * 0.18);
      umbrella.canopyMat.opacity = (0.12 + Math.min(1, wetness) * 0.1) * openAmount;
      umbrella.rimMat.opacity = 0.52 * openAmount;
      umbrella.ribs.material.opacity = 0.34 * openAmount;

      umbrella.folded.visible = openAmount < 0.98;
      const foldedAmount = 1 - openAmount;
      umbrella.folded.scale.setScalar(0.72 + foldedAmount * 0.28);
      umbrella.folded.rotation.z = 0.16 + foldedAmount * 0.06 + Math.sin(walk.phase) * 0.025 * motion.walking;
      umbrella.folded.rotation.x = -0.08 + Math.sin(walk.phase * 0.5) * 0.025 * motion.walking;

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
