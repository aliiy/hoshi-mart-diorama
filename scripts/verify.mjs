import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('shots');
fs.mkdirSync(outDir, { recursive: true });
const url = process.env.URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=d3d11', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
const warnings = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
  if (msg.type() === 'warning') warnings.push(msg.text());
});
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__diorama && window.__diorama.frames > 5, null, { timeout: 60000 });
const result = {};

const getState = () =>
  page.evaluate(() => {
    const d = window.__diorama;
    const pos = d.camera.position.toArray().map((v) => +v.toFixed(3));
    const target = d.controls.target.toArray().map((v) => +v.toFixed(3));
    return {
      pos,
      target,
      dist: +d.camera.position.distanceTo(d.controls.target).toFixed(3),
      home: d.home,
      time: +d.time.toFixed(2),
      frames: d.frames,
    };
  });

result.initial = await getState();

// --- interaction 1: left-drag orbit ---
await page.mouse.move(720, 450);
await page.mouse.down({ button: 'left' });
for (let i = 1; i <= 12; i++) await page.mouse.move(720 + i * 16, 450 + i * 3);
await page.mouse.up({ button: 'left' });
await page.waitForTimeout(500);
result.afterOrbit = await getState();
await page.screenshot({ path: path.join(outDir, 'verify-orbit.png'), timeout: 90000 });

// --- interaction 2: wheel zoom ---
await page.mouse.move(720, 450);
await page.mouse.wheel(0, -850);
await page.waitForTimeout(650);
result.afterZoom = await getState();

// --- interaction 3: right-drag pan ---
await page.mouse.move(700, 430);
await page.mouse.down({ button: 'right' });
for (let i = 1; i <= 10; i++) await page.mouse.move(700 - i * 7, 430 + i * 2);
await page.mouse.up({ button: 'right' });
await page.waitForTimeout(500);
result.afterPan = await getState();

// --- interaction 4: double click resets ---
await page.mouse.dblclick(720, 450);
await page.waitForTimeout(1700);
result.afterReset = await getState();
await page.screenshot({ path: path.join(outDir, 'verify-home.png'), timeout: 90000 });

// --- motion 1: the guest causes the automatic door to open, then it closes ---
await page.evaluate(() => window.__diorama.world.living.trigger());
const opened = await page
  .waitForFunction(
    () => {
      const d = window.__diorama;
      const l = d.scene.getObjectByName('automatic_door_left');
      const r = d.scene.getObjectByName('automatic_door_right');
      return l && r && l.position.x < -2.15 && r.position.x > 0.35;
    },
    null,
    { timeout: 22000, polling: 60 },
  )
  .then(() => true)
  .catch(() => false);
result.doorOpened = opened;
if (opened) {
  result.doorOpenState = await page.evaluate(() => {
    const d = window.__diorama;
    const l = d.scene.getObjectByName('automatic_door_left');
    const r = d.scene.getObjectByName('automatic_door_right');
    return { leftX: +l.position.x.toFixed(3), rightX: +r.position.x.toFixed(3), time: +d.time.toFixed(2) };
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, 'verify-door-open.png'), timeout: 90000 });
}
const closedAgain = await page
  .waitForFunction(
    () => {
      const d = window.__diorama;
      const l = d.scene.getObjectByName('automatic_door_left');
      return l && l.position.x > -1.4;
    },
    null,
    { timeout: 24000, polling: 80 },
  )
  .then(() => true)
  .catch(() => false);
result.doorClosedAgain = closedAgain;

// --- motion 2: traffic signal cycles to red & lamp materials update ---
const redSeen = await page
  .waitForFunction(
    () => {
      const d = window.__diorama;
      const sig = d.world.street.handles.signal;
      const red = sig.lamps.find((l) => l.name === 'red');
      const green = sig.lamps.find((l) => l.name === 'green');
      return red.lensMat.color.r > 0.6 && green.lensMat.color.g < 0.15;
    },
    null,
    { timeout: 24000, polling: 100 },
  )
  .then(() => true)
  .catch(() => false);
result.signalRedSeen = redSeen;

// --- motion 3: fans keep spinning, glass/rain uniforms advance ---
result.motionProbe = await page.evaluate(async () => {
  const d = window.__diorama;
  const fans = d.world.store.handles.fans;
  const a = fans.map((f) => f.group.rotation.y);
  await new Promise((r) => setTimeout(r, 420));
  const b = fans.map((f) => f.group.rotation.y);
  const reflector = d.scene.getObjectByName('wet_road_reflector');
  const glass = d.world.store.handles.glassMat;
  return {
    fansTurned: a.map((v, i) => Math.abs(b[i] - v) > 0.02),
    pylonFlicker: +d.world.street.handles.pylon.faceMat.color.r.toFixed(3),
    uTimeWet: +reflector.material.uniforms.uTime.value.toFixed(2),
    uTimeGlass: +glass.uniforms.uTime.value.toFixed(2),
    steamEmitters: d.world.store.handles.steamEmitters.length,
  };
});

// --- time-of-day 1: keyboard cycling through all four moods ---
const readTime = () =>
  page.evaluate(() => {
    const d = window.__diorama;
    const u = d.world.store.handles.glassMat.uniforms;
    const rain = [];
    d.scene.traverse((o) => {
      if (o.isLineSegments && o.name === 'rain_layer') rain.push({ visible: o.visible, opacity: +o.material.uniforms.uOpacity.value.toFixed(3) });
    });
    return {
      state: d.timeState,
      exposure: +d.renderer.toneMappingExposure.toFixed(3),
      bloom: +d.bloomPass.strength.toFixed(3),
      rainLayers: rain,
      glassRain: +u.uRain.value.toFixed(3),
      skyVisible: d.scene.getObjectByName('painted_sky_card').visible,
      clockTexture: d.world.store.handles.setClock ? 'live' : 'missing',
    };
  });
const waitPreset = (key) =>
  page
    .waitForFunction(
      (key) => {
        const s = window.__diorama.timeState;
        return s.key === key && !s.transitioning;
      },
      key,
      { timeout: 14000, polling: 80 },
    )
    .then(() => true)
    .catch(() => false);
const timeChecks = {};
timeChecks.initial = await readTime();
timeChecks.states = {};
await page.keyboard.press('t');
timeChecks.TtoDawn = await waitPreset('dawn');
timeChecks.states.dawn = await readTime();
await page.screenshot({ path: path.join(outDir, 'time-dawn.png'), timeout: 90000 });
await page.keyboard.press('2');
timeChecks.key2toDay = await waitPreset('day');
timeChecks.states.day = await readTime();
await page.screenshot({ path: path.join(outDir, 'time-day.png'), timeout: 90000 });
await page.keyboard.press('3');
timeChecks.key3toDusk = await waitPreset('dusk');
timeChecks.states.dusk = await readTime();
await page.screenshot({ path: path.join(outDir, 'time-dusk.png'), timeout: 90000 });
await page.keyboard.press('4');
timeChecks.key4toNight = await waitPreset('night');
timeChecks.states.night = await readTime();
result.timeOfDay = timeChecks;

// --- time-of-day 2: scrub with arrows, slow auto-advance, stop cleanly ---
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(900);
timeChecks.afterArrowLeft = await readTime();
await page.keyboard.press('a');
const autoStart = await readTime();
await page.waitForTimeout(1600);
const autoLater = await readTime();
await page.keyboard.press('a');
const autoStopA = await readTime();
await page.waitForTimeout(700);
const autoStopB = await readTime();
timeChecks.auto = {
  enabled: autoStart.state.auto && autoLater.state.auto,
  advancedHours: +(((autoLater.state.hour - autoStart.state.hour) + 24) % 24).toFixed(3),
  stopped: !autoStopA.state.auto && !autoStopB.state.auto,
  heldStill: Math.abs(autoStopB.state.hour - autoStopA.state.hour) < 0.002,
};

// --- time-of-day 3: every hour sample applies finite looks, then return to night ---
timeChecks.sweep = await page.evaluate(async () => {
  const d = window.__diorama;
  let bad = 0;
  for (let h = 0; h < 24; h += 1.5) {
    d.setTime(h, { immediate: true });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const exp = d.renderer.toneMappingExposure;
    const mix = d.world.sky.mesh.material.uniforms.uMix.value;
    const hh = d.timeState.hour;
    if (!Number.isFinite(exp) || !Number.isFinite(mix) || !Number.isFinite(hh)) bad++;
  }
  d.setTime('night', { immediate: true });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { samples: 16, bad, finalKey: d.timeState.key, finalClock: d.timeState.clock };
});
{
  const qp = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const qErrors = [];
  qp.on('pageerror', (e) => qErrors.push(e.message));
  await qp.goto(`${url}${url.includes('?') ? '&' : '?'}time=day`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await qp.waitForFunction(() => window.__diorama && window.__diorama.frames > 3, null, { timeout: 60000 });
  timeChecks.queryDay = await qp.evaluate(() => {
    const d = window.__diorama;
    let rainVisible = 0;
    d.scene.traverse((o) => {
      if (o.isLineSegments && o.name === 'rain_layer' && o.visible) rainVisible++;
    });
    return { state: d.timeState, rainVisible };
  });
  timeChecks.queryErrors = qErrors;
  await qp.close();
}

// --- render stats: accumulate one or two frames ---
result.stats = await page.evaluate(async () => {
  const d = window.__diorama;
  const info = d.renderer.info;
  info.autoReset = false;
  info.reset();
  const f0 = d.frames;
  await new Promise((r) => setTimeout(r, 400));
  const frames = d.frames - f0;
  const out = {
    frames,
    drawCalls: info.render.calls,
    triangles: info.render.triangles,
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    programs: info.programs?.length ?? 0,
    pixelRatio: d.renderer.getPixelRatio(),
    size: [d.renderer.domElement.width, d.renderer.domElement.height],
  };
  info.autoReset = true;
  return out;
});

result.errors = errors;
result.warnings = warnings.slice(0, 10);
fs.writeFileSync(path.join(outDir, 'verify-report.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));

// --- responsive smoke tests ---
for (const [name, w, h] of [
  ['1280x720', 1280, 720],
  ['390x844', 390, 844],
]) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.__diorama && window.__diorama.frames > 3, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(350);
  await p.screenshot({ path: path.join(outDir, `verify-${name}.png`), timeout: 90000 });
  await p.close();
}
await browser.close();
