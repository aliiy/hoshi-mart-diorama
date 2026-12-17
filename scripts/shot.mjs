import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('shots');
fs.mkdirSync(outDir, { recursive: true });

const url = process.env.URL || 'http://127.0.0.1:5173/';
const width = Number(process.env.W || 1440);
const height = Number(process.env.H || 900);
const waitFrames = Number(process.env.FRAMES || 8);
const name = process.env.NAME || 'view';
const view = process.env.VIEW ? process.env.VIEW.split(',').map(Number) : null;
const timeOfDay = process.env.TIME || process.env.HOUR || null;

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: [
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-angle=d3d11',
    '--disable-dev-shm-usage',
  ],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type())) logs.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}\n${err.stack}`));
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => !!window.__diorama, null, { timeout: 60000 }).catch(() => {});
if (timeOfDay) {
  await page.evaluate((t) => {
    window.__diorama?.setTime(t, { immediate: true });
  }, timeOfDay);
}
if (view && view.length === 6) {
  await page.evaluate(([px, py, pz, tx, ty, tz]) => {
    window.__diorama?.setView([px, py, pz], [tx, ty, tz]);
  }, view);
}
const start = Date.now();
await page.waitForFunction(
  (n) => window.__diorama && window.__diorama.frames >= n,
  waitFrames + 2,
  { timeout: 120000 },
).catch(() => {});
const stats = await page.evaluate(() => {
  const d = window.__diorama;
  if (!d) return { ok: false };
  return {
    ok: true,
    frames: d.frames,
    calls: d.renderer.info.render.calls,
    triangles: d.renderer.info.render.triangles,
    geometries: d.renderer.info.memory.geometries,
    textures: d.renderer.info.memory.textures,
    camera: d.camera.position.toArray(),
    target: d.controls.target.toArray(),
  };
});
const file = path.join(outDir, `${name}.png`);
await page.screenshot({ path: file, timeout: 90000 });
fs.writeFileSync(path.join(outDir, `${name}.log`), logs.join('\n') || '(no errors)');
console.log(JSON.stringify({ file, ms: Date.now() - start, stats, logs: logs.slice(0, 14) }, null, 2));
await browser.close();
