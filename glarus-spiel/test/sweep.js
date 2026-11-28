// Drives the test driver between random real addresses and reports every spot where it got wedged.
// Usage: node test/sweep.js [runs]
const fs = require('fs');
const path = require('path');
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  await page.evaluate(() => { window.__manual = true; });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'autopilot.js'), 'utf8'));
  const r = await page.evaluate(runs => {
    const g = window.__game, W = g.World;
    window.__calm = true; g.AI.settings.traffic = 0; g.AI.settings.peds = 0;
    g.Game.reset(); g.UI.resume();
    g.Game.startCourier();
    window.__ap.cruise = 18; window.__ap.rescued = [];
    let done = 0, seconds = 0, metres = 0;
    let last = g.Game.focus(), count = 0;
    while (done < runs && seconds < runs * 200) {
      g.Game.S.job.clock = 99;
      window.__play(1); seconds++;
      const f = g.Game.focus();
      metres += Math.min(30, Math.hypot(f.x - last.x, f.y - last.y)); last = f;
      if (g.Game.S.job.count !== count) { count = g.Game.S.job.count; done++; if (count % 6 === 0) g.Game.startCourier(), count = 0; }
    }
    const spots = {};
    for (const [x, y] of window.__ap.rescued) { const k = Math.round(x / 10) * 10 + ',' + Math.round(y / 10) * 10; spots[k] = (spots[k] || 0) + 1; }
    return { deliveries: done, gameSeconds: seconds, wedgedSpots: spots };
  }, +(process.argv[2] || 40));
  console.log(JSON.stringify(r));
  console.log(errors.length ? errors.slice(0, 5) : 'no page errors');
  await browser.close();
})();
