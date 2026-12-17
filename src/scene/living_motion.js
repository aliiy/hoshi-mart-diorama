const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const PATH = [
  { p: 0.0, x: 5.05, z: 9.15, walking: 1, inside: false },
  { p: 0.12, x: 2.0, z: 8.78, walking: 1, inside: false },
  { p: 0.34, x: 2.0, z: 3.22, walking: 1, inside: false },
  { p: 0.54, x: -0.9, z: 0.78, walking: 1, inside: false },
  { p: 0.63, x: -0.9, z: -0.55, walking: 0, inside: true },
  { p: 0.74, x: -0.9, z: -0.55, walking: 0, inside: true },
  { p: 0.85, x: -0.9, z: 0.86, walking: 1, inside: false },
  { p: 0.94, x: -3.5, z: 2.7, walking: 1, inside: false },
  { p: 1.0, x: -4.85, z: 3.15, walking: 1, inside: false },
];

/** Sample the authored, collision-free path in normalized event time. */
export function samplePasserbyMotion(progress, variant = {}) {
  const p = clamp(progress, 0, 1);
  const side = variant.side ?? 0;
  const detour = variant.detour ?? 0;
  const points = PATH.map((node, index) => ({
    ...node,
    x: node.x + side * (index < 5 ? 1 : index < 7 ? (index === 6 ? 0.25 : 0) : 1),
    z: node.z,
  }));
  points[3].x += detour * 0.35;
  points[6].x += detour * 0.25;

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
    inside: a.inside || b.inside,
    bag: smooth(0.64, 0.69, p),
  };
}
