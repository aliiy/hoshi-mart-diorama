const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const PATH = [
  { p: 0.0, x: 4.6, z: 9.15, walking: 1 },
  { p: 0.05, x: 2.0, z: 8.78, walking: 1 },
  { p: 0.15, x: 2.0, z: 3.22, walking: 1 },
  { p: 0.24, x: -0.9, z: 0.78, walking: 1 },
  { p: 0.29, x: -0.9, z: 0.08, walking: 1 },
  { p: 0.36, x: -0.8, z: -0.66, walking: 1 },
  { p: 0.48, x: 1.23, z: -1.08, walking: 0 },
  { p: 0.6, x: 1.25, z: -1.08, walking: 0 },
  { p: 0.7, x: -0.9, z: -0.15, walking: 1 },
  { p: 0.745, x: -0.9, z: 0.82, walking: 1 },
  { p: 0.82, x: -0.9, z: 3.12, walking: 1 },
  { p: 0.89, x: 1.85, z: 3.22, walking: 1 },
  { p: 0.95, x: 1.85, z: 5.9, walking: 1 },
  { p: 1.0, x: 1.85, z: 8.82, walking: 1 },
];

/** Sample the authored, collision-free path in normalized event time. */
export function samplePasserbyMotion(progress, variant = {}) {
  const p = clamp(progress, 0, 1);
  const side = variant.side ?? 0;
  const detour = variant.detour ?? 0;
  const points = PATH.map((node, index) => ({
    ...node,
    x: node.x + side * (index <= 4 || index >= 9 ? 1 : 0),
    z: node.z,
  }));
  points[3].x += detour * 0.35;
  points[4].x += detour * 0.2;
  points[8].x += detour * 0.15;
  points[9].x += detour * 0.1;
  points[12].x += detour * 0.08;

  let segment = points.length - 2;
  for (let i = 0; i < points.length - 1; i++) {
    if (p <= points[i + 1].p) {
      segment = i;
      break;
    }
  }
  const a = points[segment];
  const b = points[segment + 1];
  const span = Math.max(1e-6, b.p - a.p);
  const k = clamp((p - a.p) / span, 0, 1);
  const dx = b.x - a.x;
  const dz = b.z - a.z;

  // During the indoor pause there is no displacement. Retain the prior heading.
  let yaw = 0;
  for (let i = 0; i <= segment; i++) {
    const candidate = points[i + 1];
    const sx = candidate.x - points[i].x;
    const sz = candidate.z - points[i].z;
    if (Math.hypot(sx, sz) > 1e-4) yaw = Math.atan2(sx, sz);
  }
  if (Math.hypot(dx, dz) > 1e-4) yaw = Math.atan2(dx, dz);

  return {
    x: a.x + dx * k,
    z: a.z + dz * k,
    yaw,
    walking: a.walking + (b.walking - a.walking) * k,
    inside: p >= 0.29 && p < 0.745,
    umbrellaOpen: 1 - smooth(0.235, 0.285, p) * (1 - smooth(0.75, 0.81, p)),
    reach: smooth(0.485, 0.51, p) * (1 - smooth(0.58, 0.605, p)),
    bag: smooth(0.56, 0.595, p),
  };
}
