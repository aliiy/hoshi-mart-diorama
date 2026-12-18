import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const url = process.env.URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=d3d11', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__diorama && window.__diorama.frames > 5, null, { timeout: 60000 });

const outcome = {};
outcome.initial = await page.evaluate(() => {
  const d = window.__diorama;
  const actor = d.scene.getObjectByName('living_passerby');
  const hint = document.getElementById('scene-hint');
  const sound = document.getElementById('sound-toggle');
  return {
    phase: d.world.living?.state?.phase,
    actorVisible: actor?.visible,
    hintText: hint?.textContent?.trim(),
    hintVisible: hint ? getComputedStyle(hint).opacity !== '0' : false,
    soundPressed: sound?.getAttribute('aria-pressed'),
  };
});
assert.equal(outcome.initial.phase, 'idle');
assert.equal(outcome.initial.actorVisible, false);
assert.match(outcome.initial.hintText || '', /拖动观看/);

// The scene UI stays out of the first frame, then the sound control appears after intent is shown.
await page.mouse.click(40, 40);
await page.waitForTimeout(250);
outcome.control = await page.evaluate(() => {
  const body = document.body.classList.contains('has-interacted');
  const button = document.getElementById('sound-toggle');
  return { body, visible: getComputedStyle(button).pointerEvents !== 'none' || body };
});
assert.equal(outcome.control.body, true);
await page.locator('#sound-toggle').click();
await page.waitForFunction(() => document.getElementById('sound-toggle').getAttribute('aria-pressed') === 'true');
outcome.soundEnabled = await page.evaluate(() => ({
  pressed: document.getElementById('sound-toggle').getAttribute('aria-pressed'),
  audio: window.__diorama.audio.state,
}));
assert.equal(outcome.soundEnabled.pressed, 'true');
assert.equal(outcome.soundEnabled.audio, 'running');

await page.evaluate(() => window.__diorama.world.living.trigger());
await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.08, null, { timeout: 10000 });
outcome.crossing = await page.evaluate(() => {
  const s = window.__diorama.world.living.state;
  return { phase: s.phase, hold: +s.trafficHold.toFixed(3), gust: +s.gust.toFixed(3), actorVisible: window.__diorama.scene.getObjectByName('living_passerby').visible };
});
assert.equal(outcome.crossing.phase, 'active');
assert.ok(outcome.crossing.hold > 0.95);
assert.ok(outcome.crossing.gust > 0.3);
assert.equal(outcome.crossing.actorVisible, true);

await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.32, null, { timeout: 18000 });
outcome.door = await page.evaluate(() => {
  const d = window.__diorama;
  const s = d.world.living.state;
  return {
    door: +s.door.toFixed(3),
    leftX: +d.scene.getObjectByName('automatic_door_left').position.x.toFixed(3),
    rightX: +d.scene.getObjectByName('automatic_door_right').position.x.toFixed(3),
    umbrellaOpenVisible: d.scene.getObjectByName('passerby_umbrella').visible,
    umbrellaFoldedVisible: d.scene.getObjectByName('passerby_folded_umbrella').visible,
  };
});
assert.ok(outcome.door.door > 0.9);
assert.ok(outcome.door.leftX < -2.15 && outcome.door.rightX > 0.35);
assert.equal(outcome.door.umbrellaOpenVisible, false);
assert.equal(outcome.door.umbrellaFoldedVisible, true);

await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.54, null, { timeout: 12000 });
outcome.reaching = await page.evaluate(() => {
  const d = window.__diorama;
  const bag = d.scene.getObjectByName('passerby_paper_bag');
  const actor = d.scene.getObjectByName('living_passerby');
  const reachingArm = d.scene.getObjectByName('passerby_reaching_arm');
  return {
    focus: +d.world.living.state.interiorFocus.toFixed(3),
    bagVisible: bag?.visible,
    actorX: +actor.position.x.toFixed(3),
    actorZ: +actor.position.z.toFixed(3),
    armAngle: +reachingArm.rotation.x.toFixed(3),
    umbrellaFoldedVisible: d.scene.getObjectByName('passerby_folded_umbrella').visible,
    steamActivity: d.world.living.steamActivity,
    whaleIdentity: ['whalechan', 'whalechan_head', 'whalechan_tail', 'whalechan_fin_left', 'whalechan_fin_right', 'whalechan_ahoge'].every(
      (name) => !!d.scene.getObjectByName(name),
    ),
  };
});
assert.ok(outcome.reaching.focus > 0.9);
assert.equal(outcome.reaching.whaleIdentity, true);
assert.equal(outcome.reaching.bagVisible, false);
assert.ok(outcome.reaching.actorX > 1 && outcome.reaching.actorZ < -0.7);
assert.ok(outcome.reaching.armAngle < -1);
assert.equal(outcome.reaching.umbrellaFoldedVisible, true);
assert.ok(outcome.reaching.steamActivity > 1.35);

await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.61, null, { timeout: 8000 });
outcome.inside = await page.evaluate(() => {
  const d = window.__diorama;
  const bag = d.scene.getObjectByName('passerby_paper_bag');
  const reachingArm = d.scene.getObjectByName('passerby_reaching_arm');
  return {
    bagVisible: bag?.visible,
    armAngle: +reachingArm.rotation.x.toFixed(3),
  };
});
assert.equal(outcome.inside.bagVisible, true);
assert.ok(outcome.inside.armAngle > -0.7);

await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.84, null, { timeout: 16000 });
outcome.route = await page.evaluate(() => {
  const d = window.__diorama;
  const actor = d.scene.getObjectByName('living_passerby');
  const bikes = [
    { cx: -3.58, cz: 1.64, hx: 1.0, hz: 0.4 },
    { cx: -3.28, cz: 2.13, hx: 1.0, hz: 0.4 },
  ];
  const clearance = Math.min(
    ...bikes.map((bike) => {
      const dx = Math.max(Math.abs(actor.position.x - bike.cx) - bike.hx, 0);
      const dz = Math.max(Math.abs(actor.position.z - bike.cz) - bike.hz, 0);
      return Math.hypot(dx, dz);
    }),
  );
  return {
    x: +actor.position.x.toFixed(3),
    z: +actor.position.z.toFixed(3),
    bikeClearance: +clearance.toFixed(3),
    umbrellaOpenVisible: d.scene.getObjectByName('passerby_umbrella').visible,
  };
});
assert.ok(outcome.route.bikeClearance > 0.42);
assert.equal(outcome.route.umbrellaOpenVisible, true);

await page.waitForFunction(() => window.__diorama.world.living.state.eventIndex < 0 || window.__diorama.world.living.state.phase === 'idle', null, { timeout: 24000 });
outcome.settled = await page.evaluate(() => {
  const d = window.__diorama;
  const s = d.world.living.state;
  const actor = d.scene.getObjectByName('living_passerby');
  const left = d.scene.getObjectByName('automatic_door_left');
  return {
    phase: s.phase,
    door: s.door,
    hold: s.trafficHold,
    actorVisible: actor.visible,
    leftX: +left.position.x.toFixed(3),
  };
});
assert.equal(outcome.settled.phase, 'idle');
assert.equal(outcome.settled.door, 0);
assert.equal(outcome.settled.hold, 0);
assert.equal(outcome.settled.actorVisible, false);
assert.ok(Math.abs(outcome.settled.leftX + 1.36) < 0.01);
assert.deepEqual(errors, []);
console.log(JSON.stringify({ ok: true, outcome, errors }, null, 2));
await browser.close();
