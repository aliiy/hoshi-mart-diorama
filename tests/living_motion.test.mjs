import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePasserbyMotion } from '../src/scene/living_motion.js';

const variant = { side: -0.07, detour: 0.04 };

test('the guest enters from the foreground, crosses, visits the shop, then leaves on the far pavement', () => {
  const start = samplePasserbyMotion(0, variant);
  const crossing = samplePasserbyMotion(0.22, variant);
  const inside = samplePasserbyMotion(0.7, variant);
  const leaving = samplePasserbyMotion(0.92, variant);
  assert.ok(start.x > 4.5 && start.z > 8.8);
  assert.ok(crossing.z > 3.2 && crossing.z < 8.8);
  assert.ok(inside.inside);
  assert.ok(inside.z < 0 && Math.abs(inside.x + 0.9) < 0.3);
  assert.ok(leaving.x < -2 && leaving.z > 2);
});

test('the warm paper bag appears only after the shop visit and footsteps pause indoors', () => {
  assert.equal(samplePasserbyMotion(0.45, variant).bag, 0);
  assert.equal(samplePasserbyMotion(0.7, variant).bag, 1);
  assert.equal(samplePasserbyMotion(0.68, variant).walking, 0);
  assert.ok(samplePasserbyMotion(0.25, variant).walking > 0.8);
});

test('the path stays continuous and finite throughout the visit', () => {
  let last = samplePasserbyMotion(0, variant);
  for (let i = 1; i <= 200; i++) {
    const current = samplePasserbyMotion(i / 200, variant);
    for (const key of ['x', 'z', 'yaw']) assert.ok(Number.isFinite(current[key]));
    const distance = Math.hypot(current.x - last.x, current.z - last.z);
    assert.ok(distance < 0.2, `unexpected jump of ${distance.toFixed(3)} at ${i / 200}`);
    last = current;
  }
});
