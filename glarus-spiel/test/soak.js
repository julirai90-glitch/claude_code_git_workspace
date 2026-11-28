// Long-run sanity check of traffic, pedestrians and frame cost. Usage: node test/soak.js
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  const r = await page.evaluate(() => {
    const g = window.__game, W = g.World;
    const out = [];
    for (const key of ['rathaus', 'netstal', 'ennenda', 'spital', 'bahnhof']) {
      const p = g.Places[key];
      g.Game.reset(p); g.UI.resume();
      const still = new Map();
      let samples = 0, stopped = 0, inBuilding = 0, knocked = 0, nan = 0;
      for (let s = 0; s < 120; s++) {
        g.advance(1);
        for (const v of g.Ent.vehicles) {
          if (!Number.isFinite(v.x + v.y + v.a)) nan++;
          if (!v.ai || v.ai.kind !== 'traffic') continue;
          samples++;
          if (Math.hypot(v.vx, v.vy) < .3) stopped++;
          if (v.ai.knock > 0) knocked++;
          const b = W.insideBuilding(v.x, v.y);
          if (b && !W.roadAt(v.x, v.y, 0)) inBuilding++;
        }
      }
      const traffic = g.Ent.vehicles.filter(v => v.ai).length;
      out.push({ place: key, traffic, peds: g.Ent.peds.length, vehicles: g.Ent.vehicles.length, stoppedPct: +(100 * stopped / samples).toFixed(1), inBuildingPct: +(100 * inBuilding / samples).toFixed(1), knocked, nan });
    }
    return out;
  });
  console.table(r);
  // frame cost while driving through the centre
  const perf = await page.evaluate(async () => {
    const g = window.__game;
    g.Game.reset(); g.UI.resume();
    const times = [];
    let last = performance.now();
    await new Promise(res => {
      let n = 0;
      const tick = now => {
        times.push(now - last); last = now;
        g.Game.player.x += 0.4; // pan across town so new ground tiles get built
        if (++n < 240) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
    times.sort((a, b) => a - b);
    return { medianMs: times[120], p95Ms: times[228], maxMs: times[239], heapMB: performance.memory && performance.memory.usedJSHeapSize / 1e6 };
  });
  console.log('frame times (headless, software rendering)', perf);
  console.log(errors.length ? errors.slice(0, 5) : 'no page errors');
  await browser.close();
})();
