import {
  THREE,
  toon,
  addRoundedB,
  addBoxB,
  addSphere,
  addCylB,
  addTorus,
  addTube,
} from './core.js';

const TAU = Math.PI * 2;

function material(color, emissiveMix = 0.18) {
  return toon(color, { unique: true, emissiveMix });
}

/**
 * Procedural compact-form Whale-chan for the diorama. This is an original 3D
 * interpretation of the community character's identity traits; no image files
 * from the reference project are embedded.
 */
export function createWhalechan() {
  const rig = new THREE.Group();
  rig.name = 'whalechan';

  const navy = material('#17335f', 0.2);
  const navyDark = material('#0d2348', 0.14);
  const white = material('#f7f2e7', 0.26);
  const ivory = material('#e7dfd1', 0.22);
  const gold = material('#d6ac58', 0.28);
  const skin = material('#f3c9ad', 0.16);
  const blush = material('#ed9e9b', 0.18);
  const hairDeep = material('#123467', 0.16);
  const hairBlue = material('#1c68a4', 0.2);
  const hairCyan = material('#43cfe2', 0.28);
  const finBlue = material('#286fa9', 0.2);
  const finLight = material('#8bddeb', 0.28);
  const eyeWhite = material('#fffaf0', 0.34);
  const iris = material('#22b9df', 0.6);
  const ink = material('#0b1730', 0.08);
  const rose = material('#b85f6c', 0.15);
  const bagMat = material('#f0cf86', 0.18);

  /* ---------------- maid dress ---------------- */
  addCylB(rig, 0.3, 0.43, 0.17, white, 0, 0.515, 0, { hull: true, hullT: 0.018, radial: 18 });
  addCylB(rig, 0.235, 0.39, 0.46, navy, 0, 0.6, 0, { hull: true, hullT: 0.024, radial: 18 });
  addTorus(rig, 0.392, 0.035, 7, 24, white, 0, 0.57, 0, { rx: Math.PI / 2, hull: true, hullT: 0.012 });

  addRoundedB(rig, 0.46, 0.34, 0.29, 0.12, navy, 0, 0.99, 0, { hull: true, hullT: 0.024, segments: 3 });
  addRoundedB(rig, 0.34, 0.27, 0.04, 0.045, white, 0, 1.015, 0.17, { hull: false, segments: 2 });
  addRoundedB(rig, 0.32, 0.42, 0.04, 0.045, white, 0, 0.66, 0.325, {
    rx: -0.165,
    hull: false,
    segments: 2,
  });
  addBoxB(rig, 0.34, 0.035, 0.025, gold, 0, 1.015, 0.194, { hull: false });

  // Small blue whale emblem on the apron.
  addSphere(rig, 0.045, iris, 0, 1.16, 0.198, { ws: 10, hs: 7, scale: [1.15, 0.68, 0.28], hull: false });
  addSphere(rig, 0.026, iris, 0.052, 1.165, 0.198, { ws: 8, hs: 6, scale: [0.9, 0.9, 0.28], hull: false });
  addSphere(rig, 0.018, iris, -0.046, 1.168, 0.198, { ws: 8, hs: 6, scale: [1.1, 0.65, 0.28], hull: false });

  for (const [x, y] of [[-0.115, 1.075], [0.115, 1.075], [-0.115, 0.995], [0.115, 0.995]]) {
    addSphere(rig, 0.022, gold, x, y, 0.196, { ws: 8, hs: 6, hull: false });
  }

  // White frilled collar and navy bow with blue gem.
  addRoundedB(rig, 0.19, 0.09, 0.065, 0.035, white, -0.105, 1.188, 0.14, {
    rz: 0.28,
    hull: false,
    segments: 2,
  });
  addRoundedB(rig, 0.19, 0.09, 0.065, 0.035, white, 0.105, 1.188, 0.14, {
    rz: -0.28,
    hull: false,
    segments: 2,
  });
  addRoundedB(rig, 0.16, 0.09, 0.065, 0.035, navyDark, -0.073, 1.195, 0.205, {
    rz: 0.24,
    hull: true,
    hullT: 0.012,
    segments: 2,
  });
  addRoundedB(rig, 0.16, 0.09, 0.065, 0.035, navyDark, 0.073, 1.195, 0.205, {
    rz: -0.24,
    hull: true,
    hullT: 0.012,
    segments: 2,
  });
  addSphere(rig, 0.048, iris, 0, 1.24, 0.25, { ws: 12, hs: 8, scale: [1, 1, 0.55], hull: true, hullT: 0.011 });

  /* ---------------- legs and strap shoes ---------------- */
  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.59, 0);
    rig.add(pivot);
    addRoundedB(pivot, 0.145, 0.47, 0.17, 0.065, white, 0, -0.52, 0, {
      hull: true,
      hullT: 0.018,
      segments: 2,
    });
    addRoundedB(pivot, 0.19, 0.14, 0.29, 0.06, navyDark, 0, -0.6, 0.055, {
      hull: true,
      hullT: 0.018,
      segments: 2,
    });
    addBoxB(pivot, 0.17, 0.026, 0.075, navy, 0, -0.5, 0.16, { hull: false });
    addBoxB(pivot, 0.07, 0.035, 0.04, gold, 0, -0.49, 0.19, { hull: false });
    return pivot;
  };
  const legLeft = makeLeg(-0.13);
  const legRight = makeLeg(0.13);

  /* ---------------- arms with puff sleeves and cuffs ---------------- */
  const makeArm = (x, name) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 1.22, 0);
    rig.add(pivot);
    addSphere(pivot, 0.135, navy, 0, -0.1, 0, { ws: 14, hs: 10, scale: [1.05, 1.05, 0.94], hull: true, hullT: 0.02 });
    addRoundedB(pivot, 0.14, 0.27, 0.15, 0.06, navy, 0, -0.43, 0, {
      hull: true,
      hullT: 0.016,
      segments: 2,
    });
    addRoundedB(pivot, 0.17, 0.06, 0.175, 0.025, white, 0, -0.43, 0, { hull: false, segments: 2 });
    addSphere(pivot, 0.078, skin, 0, -0.525, 0.012, { ws: 12, hs: 8, hull: false });
    return pivot;
  };
  const armLeft = makeArm(-0.285, 'passerby_reaching_arm');
  const armRight = makeArm(0.285, 'passerby_umbrella_arm');
  armRight.rotation.x = -0.16;

  /* ---------------- head, eyes, hair and fin ears ---------------- */
  const head = new THREE.Group();
  head.name = 'whalechan_head';
  head.position.set(0, 1.44, 0);
  rig.add(head);

  // Hair mass sits behind the broad round face.
  addSphere(head, 0.305, hairDeep, 0, 0.065, -0.055, {
    ws: 20,
    hs: 14,
    scale: [1.04, 0.96, 0.93],
    hull: true,
    hullT: 0.022,
  });
  addSphere(head, 0.276, skin, 0, -0.005, 0.06, {
    ws: 22,
    hs: 16,
    scale: [1.04, 0.98, 0.92],
    hull: false,
  });

  // Deep-ocean bangs over the forehead.
  for (const [x, y, rz] of [[-0.17, 0.125, -0.18], [-0.015, 0.15, 0.04], [0.15, 0.125, 0.18]]) {
    addSphere(head, 0.12, hairDeep, x, y, 0.258, {
      ws: 14,
      hs: 9,
      scale: [0.82, 0.92, 0.38],
      rz,
      hull: false,
    });
  }

  // Large bright eyes, tiny nose and small smile.
  for (const sign of [-1, 1]) {
    const x = sign * 0.105;
    addSphere(head, 0.074, eyeWhite, x, -0.015, 0.302, { ws: 16, hs: 10, scale: [0.9, 1.12, 0.22], hull: false });
    addSphere(head, 0.049, iris, x, -0.012, 0.317, { ws: 14, hs: 10, scale: [0.86, 1.02, 0.18], hull: false });
    addSphere(head, 0.026, ink, x, -0.005, 0.326, { ws: 12, hs: 8, scale: [0.82, 1.08, 0.14], hull: false });
    addSphere(head, 0.012, eyeWhite, x - 0.014, 0.024, 0.333, { ws: 8, hs: 6, hull: false });
    addSphere(head, 0.052, blush, sign * 0.19, -0.092, 0.25, {
      ws: 10,
      hs: 7,
      scale: [1.1, 0.48, 0.25],
      hull: false,
    });
  }
  addSphere(head, 0.014, rose, 0, -0.075, 0.335, { ws: 8, hs: 6, scale: [1, 0.7, 0.5], hull: false });
  addSphere(head, 0.036, rose, 0, -0.145, 0.312, { ws: 10, hs: 6, scale: [1.15, 0.26, 0.18], hull: false });

  // Side locks fading from ocean blue into cyan curled ends.
  for (const sign of [-1, 1]) {
    addSphere(head, 0.145, hairBlue, sign * 0.268, -0.035, 0.005, {
      ws: 14,
      hs: 10,
      scale: [0.6, 1.28, 0.72],
      rz: sign * 0.08,
      hull: true,
      hullT: 0.018,
    });
    addSphere(head, 0.11, hairCyan, sign * 0.285, -0.235, 0.02, {
      ws: 14,
      hs: 9,
      scale: [0.7, 0.8, 0.72],
      rz: -sign * 0.2,
      hull: false,
    });
    addTorus(head, 0.088, 0.032, 7, 16, hairCyan, sign * 0.245, -0.315, 0.01, {
      arc: Math.PI * 1.28,
      rz: sign > 0 ? -0.3 : Math.PI + 0.3,
      hull: false,
    });
  }
  addSphere(head, 0.27, hairBlue, 0, -0.105, -0.18, {
    ws: 18,
    hs: 12,
    scale: [1.0, 0.95, 0.72],
    hull: false,
  });
  addSphere(head, 0.105, hairCyan, -0.17, -0.29, -0.17, { ws: 12, hs: 8, scale: [0.8, 0.7, 0.7], hull: false });
  addSphere(head, 0.105, hairCyan, 0.17, -0.29, -0.17, { ws: 12, hs: 8, scale: [0.8, 0.7, 0.7], hull: false });

  // Paired whale-fin ears. Each is an independent pivot for a tiny idle sway.
  const makeFin = (sign) => {
    const group = new THREE.Group();
    group.name = sign < 0 ? 'whalechan_fin_left' : 'whalechan_fin_right';
    group.position.set(sign * 0.235, 0.075, -0.025);
    head.add(group);
    const angle = -sign * 1.13;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.44, 6), finBlue);
    fin.position.set(sign * 0.17, 0.039, 0);
    fin.rotation.z = angle;
    fin.scale.set(1, 1, 0.68);
    group.add(fin);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.29, 6), finLight);
    inner.position.set(sign * 0.165, 0.033, 0.047);
    inner.rotation.z = angle;
    inner.scale.set(0.85, 0.9, 0.5);
    group.add(inner);
    return group;
  };
  const finLeft = makeFin(-1);
  const finRight = makeFin(1);

  // One forward-curving ahoge, the unmistakable crown silhouette.
  const ahoge = addTube(head, [[0, 0.285, -0.005], [-0.025, 0.4, 0.025], [0.012, 0.49, 0.11], [0.105, 0.49, 0.205], [0.14, 0.39, 0.27]], 0.022, hairBlue, { segments: 24, radial: 6 });
  ahoge.name = 'whalechan_ahoge';
  addSphere(head, 0.034, hairCyan, 0.14, 0.39, 0.27, { ws: 10, hs: 7, hull: false });

  // White frilled maid headpiece follows the crown.
  addTorus(head, 0.307, 0.023, 7, 26, white, 0, 0.02, 0.018, { arc: Math.PI * 1.08, hull: false });
  for (const a of [0.18, 0.34, 0.5, 0.66, 0.82]) {
    const angle = a * Math.PI;
    addSphere(head, 0.078, white, Math.cos(angle) * 0.3, Math.sin(angle) * 0.3 + 0.025, 0.125, {
      ws: 12,
      hs: 8,
      scale: [0.78, 0.64, 0.5],
      rz: angle - Math.PI / 2,
      hull: false,
    });
  }

  /* ---------------- naturally attached whale tail ---------------- */
  const tail = new THREE.Group();
  tail.name = 'whalechan_tail';
  tail.position.set(0, 0.64, -0.13);
  rig.add(tail);
  addSphere(tail, 0.12, hairBlue, 0, -0.01, -0.12, { ws: 16, hs: 10, scale: [0.92, 0.84, 1.3], hull: true, hullT: 0.017 });
  addSphere(tail, 0.092, hairBlue, 0, 0.01, -0.3, { ws: 14, hs: 9, scale: [0.88, 0.8, 1.35], hull: true, hullT: 0.015 });
  addSphere(tail, 0.066, hairCyan, 0, 0.055, -0.47, { ws: 13, hs: 8, scale: [0.88, 0.8, 1.25], hull: false });
  const flukeLeft = new THREE.Group();
  const flukeRight = new THREE.Group();
  flukeLeft.position.set(-0.115, 0.08, -0.59);
  flukeRight.position.set(0.115, 0.08, -0.59);
  tail.add(flukeLeft, flukeRight);
  addSphere(flukeLeft, 0.13, hairCyan, -0.07, 0, -0.015, { ws: 14, hs: 8, scale: [1.35, 0.43, 0.72], rz: 0.13, hull: true, hullT: 0.014 });
  addSphere(flukeRight, 0.13, hairCyan, 0.07, 0, -0.015, { ws: 14, hs: 8, scale: [1.35, 0.43, 0.72], rz: -0.13, hull: true, hullT: 0.014 });

  /* ---------------- warm paper bag ---------------- */
  const paperBag = new THREE.Group();
  paperBag.name = 'passerby_paper_bag';
  paperBag.position.set(-0.43, 0.54, 0.08);
  rig.add(paperBag);
  addRoundedB(paperBag, 0.27, 0.31, 0.14, 0.035, bagMat, 0, 0.02, 0, { hull: true, hullT: 0.018, segments: 2 });
  addBoxB(paperBag, 0.055, 0.16, 0.012, ivory, 0, 0.18, 0.078, { hull: false });
  const handleMat = material('#a77450', 0.08);
  const handleGeo = new THREE.TorusGeometry(0.075, 0.011, 6, 14, Math.PI);
  const handleA = new THREE.Mesh(handleGeo, handleMat);
  handleA.position.set(-0.055, 0.33, 0);
  paperBag.add(handleA);
  const handleB = handleA.clone();
  handleB.position.x = 0.055;
  paperBag.add(handleB);
  paperBag.visible = false;

  return {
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
    setBagColor(hex) {
      const c = new THREE.Color(hex);
      bagMat.color.copy(c);
      bagMat.emissive.copy(c).multiplyScalar(0.18);
    },
  };
}
