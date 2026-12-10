// Plays every story mission and side mode with the autopilot. Usage: node test/missions.js [index ...]
const fs = require('fs');
const path = require('path');
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  await page.evaluate(() => { window.__manual = true; });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'autopilot.js'), 'utf8'));
  // Empty streets and no police heat: verifies that every mission can be completed within its time limit.
  // With TRAFFIC=1 the normal town traffic is kept (results then depend on chance).
  if (!process.env.TRAFFIC) await page.evaluate(() => { window.__calm = true; window.__game.AI.settings.traffic = 0; window.__game.AI.settings.peds = 0; });
  const count = await page.evaluate(() => window.__game.STORY.length);
  const side = await page.evaluate(() => !!TOWN.sideJob); // -1 = the newsroom's side job
  const wanted = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [...Array(count).keys(), ...(side ? [-1] : [])];
  let failed = 0;
  for (const i of wanted) {
    const started = Date.now();
    // the police chase depends on chance: the escape job gets three tries, and the number used is printed
    let r, tries = 0;
    do {
    tries++;
    r = await page.evaluate(i => {
      const g = window.__game;
      g.Game.reset(); g.UI.resume(); window.__trail = []; window.__still = false; g.Game.startStory(i);
      // race: slow the rivals so the run checks gates and the win condition, not the difficulty
      for (const v of (g.Game.S.job.rivals || [])) v.ai.pace = 7;
      window.__ap.cruise = 16;
      return window.__play(900);
    }, i);
    } while (!process.env.TOWN && i === 7 && !/Geschafft/.test(r.title) && tries < 3);
    const ok = !r.open && /Geschafft|Landsgemeinde|Druck|im Zug/.test(r.title);
    if (!ok) failed++;
    console.log(ok ? 'PASS' : 'FAIL', 'mission', i + 1, tries > 1 ? `(try ${tries})` : '', `${r.seconds}s game, ${((Date.now() - started) / 1000).toFixed(0)}s wall`, r.title, ok ? '' : JSON.stringify(r));
  }
  console.log(errors.length ? 'PAGE ERRORS ' + errors.slice(0, 5).join('\n') : 'no page errors');
  console.log(failed ? `${failed} failed` : 'all passed');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
