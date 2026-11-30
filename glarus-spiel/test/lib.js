// Shared Playwright setup. Set PLAYWRIGHT_CORE / CHROMIUM_PATH if the defaults do not fit.
const path = require('path');
const fs = require('fs');
const os = require('os');
function load() {
  for (const p of [process.env.PLAYWRIGHT_CORE, 'playwright-core', path.join(__dirname, '../../studio-tool/node_modules/playwright-core')].filter(Boolean)) {
    try { return require(p); } catch { /* try next */ }
  }
  throw new Error('playwright-core not found (npm i playwright-core, or set PLAYWRIGHT_CORE)');
}
const pw = load();
const exe = process.env.CHROMIUM_PATH || path.join(os.homedir(), '.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
// TOWN=chur (or another town) tests that town's build
const URL = 'file://' + path.join(__dirname, '..', process.env.TOWN ? '../' + process.env.TOWN + '-spiel' : '.', 'index.html');

async function open(device = 'desktop') {
  const browser = await pw.chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ['--disk-cache-dir=/dev/shm/glspiel/cache'] });
  const opts = device === 'desktop' ? { viewport: { width: 1366, height: 768 } }
    : device === 'phone' ? pw.devices['iPhone 13']
      : device === 'android' ? pw.devices['Pixel 7'] : device === 'landscape' ? pw.devices['iPhone 13 landscape'] : pw.devices[device];
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.stack || e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto(URL + '#seed=' + (process.env.SEED || 7));
  await page.waitForFunction('window.__game', null, { timeout: 30000 });
  return { browser, context, page, errors };
}
module.exports = { open, URL, pw };
