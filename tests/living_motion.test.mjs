import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePasserbyMotion } from '../src/scene/living_motion.js';

const variant = { side: -0.07, detour: 0.04 };

test('the guest enters from the foreground, crosses, visits the shop, then leaves on the far pavement', () => {
  const start = samplePasserbyMotion(0, variant);
  const crossing = samplePasserbyMotion(0.1, variant);
  const inside = samplePasserbyMotion(0.33, variant);
  const leaving = samplePasserbyMotion(1, variant);
  assert.ok(start.x > 4.5 && start.z > 8.8);
  assert.ok(crossing.z > 3.2 && crossing.z < 8.8);
  assert.ok(inside.inside);
  assert.ok(inside.z < 0 && Math.abs(inside.x + 0.9) < 0.3);
  assert.ok(leaving.x > 1.5 && leaving.z > 8.5);
});

test('the warm paper bag appears only after the shop visit and footsteps pause indoors', () => {
  assert.equal(samplePasserbyMotion(0.45, variant).bag, 0);
  assert.equal(samplePasserbyMotion(0.61, variant).bag, 1);
  assert.equal(samplePasserbyMotion(0.54, variant).walking, 0);
  assert.ok(samplePasserbyMotion(0.25, variant).walking > 0.8);
});

test('the path stays continuous and finite throughout the visit', () => {
  let last = samplePasserbyMotion(0, variant);
  for (let i = 1; i <= 200; i++) {
    const current = samplePasserbyMotion(i / 200, variant);
    for (const key of ['x', 'z', 'yaw']) assert.ok(Number.isFinite(current[key]));
    const distance = Math.hypot(current.x - last.x, current.z - last.z);
    assert.ok(distance < 0.32, `unexpected jump of ${distance.toFixed(3)} at ${i / 200}`);
    last = current;
  }
});


test('the umbrella is folded before entering and opens again after leaving', () => {
  assert.equal(samplePasserbyMotion(0.2, variant).umbrellaOpen, 1);
  assert.equal(samplePasserbyMotion(0.5, variant).umbrellaOpen, 0);
  assert.equal(samplePasserbyMotion(0.7, variant).umbrellaOpen, 0);
  assert.equal(samplePasserbyMotion(1, variant).umbrellaOpen, 1);
});

test('the guest walks to the hot-food counter, reaches for an order, and turns back with it', () => {
  const reaching = samplePasserbyMotion(0.54, variant);
  assert.ok(reaching.x > 1.0 && reaching.z < -0.7, 'guest should stand beside the hot-food counter');
  assert.ok(reaching.reach > 0.9, 'guest should reach toward the warm food');
  assert.equal(reaching.bag, 0);
  const carrying = samplePasserbyMotion(0.61, variant);
  assert.equal(carrying.bag, 1);
  assert.ok(carrying.reach < 0.2);
  const returning = samplePasserbyMotion(0.73, variant);
  assert.ok(returning.x < reaching.x - 1, 'guest should walk back toward the door');
});


test('after leaving the shop the route stays clear of both parked bicycles', () => {
  const bikes = [
    { cx: -3.58, cz: 1.64, hx: 1.0, hz: 0.4 },
    { cx: -3.28, cz: 2.13, hx: 1.0, hz: 0.4 },
  ];
  let closest = Infinity;
  for (let i = 0; i <= 120; i++) {
    const p = 0.82 + (1 - 0.82) * (i / 120);
    const point = samplePasserbyMotion(p, variant);
    for (const bike of bikes) {
      const dx = Math.max(Math.abs(point.x - bike.cx) - bike.hx, 0);
      const dz = Math.max(Math.abs(point.z - bike.cz) - bike.hz, 0);
      closest = Math.min(closest, Math.hypot(dx, dz));
    }
  }
  assert.ok(closest >= 0.42, `guest footprint comes within ${closest.toFixed(3)} of a bicycle`);
});
