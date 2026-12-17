import { chromium } from 'playwright-core';

const url = process.env.URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=d3d11', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__diorama?.frames > 10, null, { timeout: 60000 });

const measure = () => page.evaluate(async () => {
  const d = window.__diorama;
  const info = d.renderer.info;
  info.autoReset = false;
  info.reset();
  const frame0 = d.frames;
  const stamps = [];
  let previous = performance.now();
  await new Promise((resolve) => {
    const tick = (now) => {
      stamps.push(now - previous);
      previous = now;
      if (stamps.length >= 180) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const elapsed = stamps.reduce((sum, value) => sum + value, 0);
  const frames = d.frames - frame0;
  const sorted = stamps.slice(5).sort((a, b) => a - b);
  const worstCount = Math.max(1, Math.floor(sorted.length * 0.01));
  const result = {
    frames,
    seconds: +(elapsed / 1000).toFixed(3),
    fps: +(frames / (elapsed / 1000)).toFixed(2),
    meanFrameMs: +(elapsed / stamps.length).toFixed(2),
    onePercentLowFps: +(1000 / (sorted.slice(-worstCount).reduce((a, b) => a + b, 0) / worstCount)).toFixed(2),
    drawCallsPerFrame: +(info.render.calls / Math.max(1, frames)).toFixed(1),
    trianglesPerFrame: +(info.render.triangles / Math.max(1, frames)).toFixed(0),
  };
  info.autoReset = true;
  return result;
});

const result = { url, idle: await measure() };
if (await page.evaluate(() => !!window.__diorama.world.living)) {
  await page.evaluate(() => window.__diorama.world.living.trigger());
  await page.waitForFunction(() => window.__diorama.world.living.state.eventProgress > 0.18, null, { timeout: 10000 });
  result.activeGuest = await measure();
}
console.log(JSON.stringify(result, null, 2));
await browser.close();
