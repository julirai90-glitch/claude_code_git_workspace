// Headless check of the two embeds: console errors, screenshots, basic interaction.
// Usage: NODE_PATH=/tmp/node_modules node tests/shot.js [outdir]
const { chromium, devices } = require("playwright-core");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "screenshots");
const EXE = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const MIME = { ".html": "text/html", ".json": "application/json" };
async function open(browser, ctxOpts, file, w, h) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", e => errs.push(String(e)));
  await page.route("https://emb.test/**", r => {
    const f = path.join(ROOT, new URL(r.request().url()).pathname);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, contentType: MIME[path.extname(f)] || "text/plain", body: fs.readFileSync(f) });
  });
  // fixed-height frame like the CMS iframe
  await page.setContent(`<head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id=f src="https://emb.test/${file}" style="border:0;width:${w}px;height:${h}px"></iframe></body>`);
  const frame = await (await page.waitForSelector("#f")).contentFrame();
  await frame.waitForLoadState("load");
  await page.waitForTimeout(600);
  return { ctx, page, frame, errs };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const shots = [];
  for (const [name, ctxOpts, w] of [["desktop", { viewport: { width: 760, height: 700 }, deviceScaleFactor: +(process.env.DSF || 1) }, 700], ["mobil360", { viewport: { width: 360, height: 700 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true, isMobile: true }, 360]]) {
    const k = await open(browser, ctxOpts, "karte.html", w, 560);
    await k.page.screenshot({ path: `${OUT}/karte-${name}-primar.png`, clip: { x: 0, y: 0, width: w, height: 560 } });
    await k.frame.click('button[data-t="mittel"]');
    await k.frame.click('button[data-d="zurueck"]');
    await k.page.waitForTimeout(200);
    await k.page.screenshot({ path: `${OUT}/karte-${name}-mittel-abend.png`, clip: { x: 0, y: 0, width: w, height: 560 } });
    // tap a village (the dot of Splügen)
    const pos = await k.frame.evaluate(() => { const i = D.dorf.findIndex(d => d.n === "Splügen"); const c = dots[i].c.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; });
    await k.page.mouse.click(pos[0], pos[1]);
    await k.page.waitForTimeout(200);
    const txt = await k.frame.textContent("#read");
    await k.page.screenshot({ path: `${OUT}/karte-${name}-tipp.png`, clip: { x: 0, y: 0, width: w, height: 560 } });
    const overflow = await k.frame.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight, document.documentElement.clientHeight]);
    shots.push({ page: "karte", name, read: txt, overflow, errs: k.errs });
    await k.ctx.close();
    const s = await open(browser, ctxOpts, "suche.html", w, 500).catch(e => ({ errs: [String(e)] }));
    if (s.frame) {
      await s.page.screenshot({ path: `${OUT}/suche-${name}-leer.png`, clip: { x: 0, y: 0, width: w, height: 500 } });
      await s.frame.fill("input", "Spl");
      await s.page.waitForTimeout(200);
      await s.page.screenshot({ path: `${OUT}/suche-${name}-tippen.png`, clip: { x: 0, y: 0, width: w, height: 500 } });
      await s.frame.click("#sugg button >> nth=0");
      await s.page.waitForTimeout(200);
      await s.page.screenshot({ path: `${OUT}/suche-${name}-ergebnis.png`, clip: { x: 0, y: 0, width: w, height: 500 } });
      const ov = await s.frame.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight, document.documentElement.clientHeight]);
      shots.push({ page: "suche", name, overflow: ov, errs: s.errs });
      await s.ctx.close();
    } else shots.push({ page: "suche", name, errs: s.errs });
  }
  console.log(JSON.stringify(shots, null, 1));
  await browser.close();
})();
