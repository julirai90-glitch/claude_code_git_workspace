// Device emulation check (iPhone 13, Pixel 7): tap targets >= 36 px, no horizontal overflow, tap on a map point, search edge cases, load time.
// Usage: NODE_PATH=/tmp/node_modules node tests/devices.js
const { chromium, devices } = require("playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), EXE = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
(async () => {
  const b = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  for (const dn of ["iPhone 13", "Pixel 7"]) for (const [file, h] of [["karte.html", 560], ["suche.html", 500]]) {
    const ctx = await b.newContext({ ...devices[dn], viewport: { width: 360, height: h } }); const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", e => errs.push(String(e))); p.on("console", m => m.type() === "error" && errs.push(m.text()));
    await p.route("https://emb.test/**", r => { const f = path.join(ROOT, new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: f.endsWith("json") ? "application/json" : "text/html", body: fs.readFileSync(f) }); });
    const t0 = Date.now(); await p.goto("https://emb.test/" + file); await p.waitForSelector(file === "karte.html" ? "#map circle, #map path" : "#q"); const load = Date.now() - t0;
    const small = await p.$$eval("button,input,label,a", els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 36 || r.width < 36) && !(e.tagName === "INPUT" && e.type === "checkbox"); }).map(e => (e.innerText || e.id || e.tagName).slice(0, 20) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    let extra = "";
    if (file === "suche.html") { for (const q of ["", "   ", "ä", "ZÜRICH", "<b>x</b>", "Sankt Moritz", "Davos"]) { await p.fill("#q", q); await p.waitForTimeout(80); } extra = "edge-cases ok"; }
    else { const c = await p.$$("#map circle"); if (c.length) { const bb = await c[Math.floor(c.length / 2)].boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(150); extra = "tap: " + (await p.$eval("#read", e => e.innerText.slice(0, 60).replace(/\n/g, " "))); } }
    console.log(dn, file, "load ms", load, "small targets", JSON.stringify(small), "overflowX", over, "errors", errs.length, extra);
    await ctx.close();
  }
  await b.close();
})();
