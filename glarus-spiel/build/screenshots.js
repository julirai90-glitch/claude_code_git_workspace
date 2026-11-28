// Curated screenshots for the handover. Usage: node build/screenshots.js
const path = require('path');
const { open } = require('../test/lib');
const out = n => path.join(__dirname, '..', 'screenshots', n + '.jpg');
(async () => {
  {
    const { browser, page } = await open('desktop');
    await page.evaluate(() => localStorage.clear());
    const snap = async n => { await page.waitForTimeout(500); await page.screenshot({ path: out(n), type: 'jpeg', quality: 78 }); };
    const ev = f => page.evaluate(f);
    await page.waitForTimeout(2500);
    await snap('1-titel');
    await ev(() => {
      window.__manual = true; const g = __game; g.UI.resume(); g.Game.reset(); g.Game.startStory(1);
      const v = g.Game.spawnNear('rathaus', 'sport', '#c8312b', ''); g.Game.player.x = v.x; g.Game.player.y = v.y; g.Game.player.vehicle = v; v.driver = true; g.advance(3);
    });
    await snap('2-auftrag');
    await ev(() => { const g = __game; g.Game.endJob(false, null, true); g.Game.S.todTarget = 1; g.Game.S.tod = 1; g.Game.crime(85, 'Auto entwendet'); g.advance(9); });
    await snap('3-nacht-fahndung');
    await ev(() => {
      const g = __game; g.Game.save.story = 6; g.Game.reset(); g.UI.resume(); g.Game.startStory(4);
      const v = g.Game.S.job.car; g.Game.player.vehicle = v; v.driver = true; g.advance(.6); v.x = g.Places.zaun.x; v.y = g.Places.zaun.y - 13; v.vx = v.vy = 0; g.advance(.5);
    });
    await snap('4-zaunplatz-ring');
    await ev(() => { const g = __game; g.Game.save.story = 0; g.Game.reset(); g.UI.resume(); g.Game.teleport(1722, 3730); g.Game.player.x = 1748; g.Game.player.y = 3735; g.advance(3); });
    await snap('5-stadtkirche');
    await ev(() => { const g = __game; g.UI.openMap(); });
    await snap('6-karte');
    await ev(() => localStorage.clear());
    await browser.close();
  }
  {
    const { browser, page } = await open('phone');
    await page.evaluate(() => {
      window.__manual = true; localStorage.clear(); const g = __game; g.UI.resume(); g.Game.reset(); g.Game.startStory(0);
      const v = g.Game.S.job.car; g.Game.player.vehicle = v; v.driver = true; g.advance(2.5);
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: out('7-handy'), type: 'jpeg', quality: 72 });
    await browser.close();
  }
})();
