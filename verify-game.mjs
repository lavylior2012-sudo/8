import { createRequire } from 'module';
import path from 'path';

const require = createRequire('C:/Users/Me/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright@1.60.0/node_modules/playwright/package.json');
const { chromium } = require('playwright');

const url = 'http://127.0.0.1:5500/8/index.html';
const screenshotPath = path.resolve('ferrari-rush-desktop.png');
const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const consoleMessages = [];
const pageErrors = [];

page.on('console', (message) => {
  if (message.type() === 'error') consoleMessages.push(message.text());
});
page.on('pageerror', (error) => pageErrors.push(error.message));

await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#game');
await page.waitForTimeout(4500);
await page.screenshot({ path: screenshotPath, fullPage: true });

const before = await page.evaluate(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  const pixels = new Uint8Array(64 * 64 * 4);
  if (gl) {
    gl.readPixels(
      Math.max(0, Math.floor(canvas.width / 2 - 32)),
      Math.max(0, Math.floor(canvas.height / 2 - 32)),
      64,
      64,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels
    );
  } else if (ctx) {
    pixels.set(ctx.getImageData(Math.max(0, canvas.width / 2 - 32), Math.max(0, canvas.height / 2 - 32), 64, 64).data);
  }

  let bright = 0;
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    if (r + g + b > 30) bright++;
    colors.add(`${r >> 4},${g >> 4},${b >> 4}`);
  }

  return {
    bright,
    colorBuckets: colors.size,
    time: document.querySelector('#time')?.textContent,
    speed: document.querySelector('#speed')?.textContent,
    distance: document.querySelector('#distance')?.textContent,
    state: document.querySelector('#runState')?.textContent,
    carLoaded: window.__carLoaded,
    carLoadError: window.__carLoadError
  };
});

await page.evaluate(() => document.querySelector('#startButton')?.click());
await page.keyboard.down('w');
await page.keyboard.down('Shift');
await page.waitForTimeout(1300);
await page.keyboard.up('Shift');
await page.keyboard.press('d');
await page.waitForTimeout(900);
await page.keyboard.up('w');

const after = await page.evaluate(() => ({
  time: document.querySelector('#time')?.textContent,
  speed: document.querySelector('#speed')?.textContent,
  distance: document.querySelector('#distance')?.textContent,
  state: document.querySelector('#runState')?.textContent,
  carLoaded: window.__carLoaded,
  carLoadError: window.__carLoadError,
  bannerVisible: document.querySelector('#banner')?.classList.contains('show')
}));

await browser.close();

const result = {
  url,
  screenshotPath,
  before,
  after,
  consoleErrors: consoleMessages,
  pageErrors
};

console.log(JSON.stringify(result, null, 2));
