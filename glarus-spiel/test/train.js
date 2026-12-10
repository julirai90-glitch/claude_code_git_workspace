// Train between Chur and St. Moritz: offer after job 5, missing it, the ride, arrival, shared wallet.
process.env.TOWN = 'chur';
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  let fail = 0;
  const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) fail++; };
  const h2 = () => page.evaluate(() => { const e = document.querySelector('#modal:not([hidden]) h2'); return e ? e.textContent : ''; });
  // finish job 5 (index 4): the train is offered
  await page.evaluate(() => { const g = window.__game; localStorage.clear(); g.Game.save.story = 4; g.Game.save.money = 777; g.Game.persist(); g.UI.resume(); g.Game.startStory(4); g.Game.endJob(true); });
  const buttons = await page.evaluate(() => [...document.querySelectorAll('#modal button')].map(b => b.textContent));
  check(buttons[0].startsWith('Der Zug ins Engadin'), 'train offered after job 5: ' + buttons[0]);
  // miss it on purpose: the clock runs out
  await page.evaluate(() => { const g = window.__game; g.UI.resume(); g.Game.startStory(-2); g.Input.car = () => ({ thr: 0, steer: 0, hand: true }); g.advance(700); });
  check(/Zug verpasst/.test(await h2()), 'missing the train: ' + await h2());
  // catch it: stand on the station square
  await page.evaluate(() => { const g = window.__game; g.UI.resume(); g.Game.startStory(-2); const b = g.Places.bahnhof; g.Game.player.vehicle = null; g.Game.player.x = b.x; g.Game.player.y = b.y; g.advance(2); });
  check(await page.evaluate(() => !!document.getElementById('trainride')), 'ride scene shows after catching the train');
  await page.waitForTimeout(+(process.env.RIDE_AT || 9000));
  const cap = await page.evaluate(() => document.querySelector('#trainride .cap').textContent);
  check(/Landwasserviadukt|Bergün|Filisur/.test(cap), 'caption mid-ride: ' + cap);
  await page.screenshot({ path: (process.env.OUT || '/tmp') + '/train-ride.png' });
  const churMoney = await page.evaluate(() => window.__game.Game.save.money);
  // skip: the St. Moritz page opens and welcomes
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Escape')]);
  await page.waitForFunction('window.__game', null, { timeout: 30000 });
  check(/stmoritz-spiel/.test(page.url()), 'now in St. Moritz: ' + page.url());
  check(/Willkommen in St. Moritz/.test(await h2()), 'arrival dialog: ' + await h2());
  const smMoney = await page.evaluate(() => window.__game.Game.save.money);
  check(smMoney === churMoney && churMoney > 777, `money travelled along (Chur ${churMoney}, St. Moritz ${smMoney})`);
  await page.click('#modal button.primary');
  await page.waitForTimeout(700);
  check(/Schief, aber gerade/.test(await h2()), 'first St. Moritz job is briefed: ' + await h2());
  console.log(errors.length ? 'page errors:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  process.exit(fail || errors.length ? 1 : 0);
})();
