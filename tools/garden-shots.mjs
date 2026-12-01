// Mentari Acres — headless verification driver (Node 22, stdlib + playwright-core).
// Serves game/ itself and, in a headless Chromium:
//  1. runs the in-page self-test (?selftest=1) and reports pass/fail counts
//  2. play-tests the real game with keyboard + mouse
//  3. measures frame rate during live play
//  4. takes the 4 staged screenshots as JPEG (1280x720, q82) into screenshots/
// Run: node tools/garden-shots.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const require = createRequire('/home/hatch/workspace/makefun/shots/package.json');
const { chromium } = require('playwright-core');

const shellDir = readdirSync(join(process.env.HOME, '.cache/ms-playwright')).find((d) => d.startsWith('chromium_headless_shell'));
const exe = join(process.env.HOME, '.cache/ms-playwright', shellDir, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
const ENTRY = '/home/hatch/workspace/makefun/gardening-entry';
const GAME = join(ENTRY, 'game');
const OUT = join(ENTRY, 'screenshots');
const PORT = 8908;
const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover' },
  { name: '2-harvest.jpg', query: '?shot=harvest' },
  { name: '3-orders.jpg', query: '?shot=orders' },
  { name: '4-autumn.jpg', query: '?shot=autumn' },
];

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = resolve(join(GAME, normalize(p)));
  if (!file.startsWith(GAME + sep) && file !== GAME) { res.writeHead(403).end(); return; }
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ executablePath: exe });
const errors = [];
const failedReqs = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => failedReqs.push(`${r.url()} ${r.failure()?.errorText}`));
const snap = () => page.evaluate(() => {
  const g = window.__game;
  return {
    season: g.season, day: g.day, absDay: g.absDay, coins: g.coins, score: g.score,
    tool: g.tool, selectedSeed: g.selectedSeed, overlay: g.overlay,
    beds: g.beds.map((b) => ({ crop: b.crop, stage: b.stage, moisture: +b.moisture.toFixed(2), wilted: b.wilted })),
    seeds: g.seeds, harvest: g.harvest, ordersDone: g.orders.filter((o) => o.done).length,
    fps: g.fps,
  };
});

// ---- 1. self-test ----
await page.goto(`http://localhost:${PORT}/?selftest=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__selftest && window.__selftest.done, null, { timeout: 15000 });
const selftest = await page.evaluate(() => window.__selftest);
console.log('SELFTEST: ' + selftest.passed + ' passed, ' + selftest.failed + ' failed');
for (const line of selftest.lines) console.log('  ' + line);

// ---- 2. interactive play-test: plant, water, end day, harvest, sell ----
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__game, null, { timeout: 10000 });
await page.waitForTimeout(300);
await page.mouse.click(640, 360); // dismiss title
await page.waitForTimeout(200);
console.log('after title dismiss:', JSON.stringify(await snap()).slice(0, 200));
await page.keyboard.press('3'); // tomato seed
await page.mouse.click(312, 197); // bed 0 centre
await page.waitForTimeout(150);
await page.keyboard.press('w');
await page.mouse.click(312, 197); // water bed 0
await page.waitForTimeout(150);
let s = await snap();
console.log('plant+water bed 0:', JSON.stringify(s.beds[0]), 'seeds.tomato=' + s.seeds.tomato);
await page.keyboard.press('Enter'); // end day
await page.waitForTimeout(200);
s = await snap();
console.log('after end day: day=' + s.day + ' overlay=' + s.overlay + ' bed0=' + JSON.stringify(s.beds[0]));
await page.mouse.click(640, 530); // dismiss day report
await page.waitForTimeout(150);
// Fast-forward the tomato to maturity through the real day cycle (4 watered days).
await page.evaluate(() => {
  const g = window.__game;
  g.overlay = null;
  for (let d = 0; d < 4; d++) {
    g.beds[0].moisture = 1;
    g.applyDayEnd();
  }
});
await page.keyboard.press('h');
await page.mouse.click(312, 197); // harvest bed 0
await page.waitForTimeout(150);
s = await snap();
console.log('after harvest: harvest=' + JSON.stringify(s.harvest) + ' ordersDone=' + s.ordersDone);
await page.mouse.click(1205, 675); // Sell button (approx: sellBtn x 1130..1258, y 654..694)
await page.waitForTimeout(150);
s = await snap();
console.log('after sell: coins=' + s.coins + ' harvest=' + JSON.stringify(s.harvest));

// ---- 3. frame rate during live play ----
const fps = await page.evaluate(() => new Promise((done) => {
  let n = 0;
  const t0 = performance.now();
  const step = () => { n += 1; if (performance.now() - t0 < 3000) requestAnimationFrame(step); else done(Math.round(n / 3)); };
  requestAnimationFrame(step);
}));
console.log('approx fps over 3s of live play:', fps, '(in-game meter:', (await snap()).fps + ')');

// ---- 4. screenshots ----
for (const shot of SHOTS) {
  const before = errors.length;
  await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game, null, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, shot.name), type: 'jpeg', quality: 82 });
  const size = statSync(join(OUT, shot.name)).size;
  console.log(`${shot.name}: ${size} bytes (${(size / 1024).toFixed(1)} KiB) newErrors=${errors.length - before}`);
}

console.log('CONSOLE ERRORS:', errors.length);
for (const e of errors) console.log('  ', e);
console.log('FAILED REQUESTS:', failedReqs.length);
for (const e of failedReqs) console.log('  ', e);
await browser.close();
server.close();
console.log('DRIVER DONE');
