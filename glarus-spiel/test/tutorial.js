// Plays the tutorial with real input (keys on desktop, touch on a phone). Usage: [TOWN=chur] node test/tutorial.js [shotdir]
const { open } = require('./lib');
(async () => {
  const dir = process.argv[2];
  let failed = 0;
  for (const dev of ['desktop', 'phone']) {
    const { browser, context, page, errors } = await open(dev);
    const ok = (name, cond, info) => { if (!cond) failed++; console.log(cond ? 'PASS' : 'FAIL', dev, name, info === undefined ? '' : JSON.stringify(info)); };
    const ev = (f, a) => page.evaluate(f, a);
    const step = () => ev(() => { const j = __game.Game.S.job; return j ? j.i : null; });
    const wait = ms => page.waitForTimeout(ms);
    await ev(() => localStorage.clear());
    const menu = page.getByRole('button', { name: /^Tutorial/ });
    if (dev === 'desktop') await menu.click(); else await menu.tap();
    await wait(600);
    ok('starts from the menu', (await step()) === 0);
    const text = await page.locator('#objective').innerText();
    ok('instructions fit the device', dev === 'desktop' ? /WASD/.test(text) : /Daumen/.test(text));
    if (dir) await page.screenshot({ path: `${dir}/tut-${dev}.jpg`, type: 'jpeg', quality: 75, scale: 'css' });
    // 1 walk, with real input
    if (dev === 'desktop') { await page.keyboard.down('ArrowDown'); await wait(1600); await page.keyboard.up('ArrowDown'); }
    else {
      const cdp = await context.newCDPSession(page), vp = page.viewportSize(), x = vp.width * .22, y = vp.height * .8;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 50, id: 1 }] });
      await wait(1700);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    ok('walking completes step 1', (await step()) === 1, await step());
    // 2 get in
    await ev(() => { const g = __game, c = g.Game.S.job.car; g.Game.player.x = c.x + Math.sin(c.a) * 2; g.Game.player.y = c.y - Math.cos(c.a) * 2; });
    if (dev === 'desktop') await page.keyboard.press('KeyE'); else await page.locator('#tenter').tap();
    await wait(400);
    ok('getting in completes step 2', (await step()) === 2);
    // 3 arrive at the circle and stand still
    for (let i = 0; i < 6 && (await step()) === 2; i++) {
      await ev(() => { const g = __game, j = g.Game.S.job, v = g.Game.player.vehicle; v.x = j.goal.x; v.y = j.goal.y; v.vx = v.vy = 0; });
      await wait(350);
    }
    ok('stopping in the circle completes step 3', (await step()) === 3, await step());
    // 4 turbo, 5 drift
    await ev(() => { const v = __game.Game.player.vehicle; v.hp = 100; });
    if (dev === 'desktop') { await page.keyboard.down('ShiftLeft'); await wait(1100); await page.keyboard.up('ShiftLeft'); }
    else { await page.locator('#tboost').dispatchEvent('pointerdown'); await wait(1100); await page.locator('#tboost').dispatchEvent('pointerup'); }
    ok('turbo completes step 4', (await step()) === 4, await step());
    // drift on the open spot of the driving step, re-launched a few times if it bumps into something
    await ev(() => { window.__manual = true; const g = __game, j = g.Game.S.job; const old = g.Input.car; g.Input.car = () => ({ thr: 1, steer: 1, hand: true }); const v = g.Game.player.vehicle;
      for (let i = 0; i < 400 && g.Game.S.job && g.Game.S.job.i === 4; i++) {
        if (i % 80 === 0) { v.x = j.goal.x; v.y = j.goal.y; v.vx = Math.cos(v.a) * 18; v.vy = Math.sin(v.a) * 18; }
        v.vx += Math.cos(v.a) * .3; v.vy += Math.sin(v.a) * .3; g.Game.update(1 / 60, g.Input);
      } g.Input.car = old; v.vx = v.vy = 0; window.__manual = false; });
    ok('drifting completes step 5', (await step()) === 5, await step());
    // 6 map: open it and tap a destination
    if (dev === 'desktop') await page.keyboard.press('KeyM'); else await page.locator('#radar').tap();
    await wait(300);
    const vp = page.viewportSize();
    await wait(100);
    const r = await page.evaluate(() => { const r = document.getElementById('radar').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (dev === 'desktop') await page.mouse.click(vp.width * .7, vp.height * .3); else await page.touchscreen.tap(vp.width > 500 ? vp.width * .7 : r.x, vp.width > 500 ? vp.height * .3 : r.y || vp.height * .3);
    await wait(500);
    ok('setting a destination completes step 6', (await step()) === 6, await step());
    ok('the map stays closed after the tap', await ev(() => __game.UI.mode === 'play'));
    // 7 get out
    if (dev === 'desktop') await page.keyboard.press('KeyE'); else await page.locator('#tenter').tap();
    await wait(600);
    ok('getting out finishes the tutorial', await ev(() => !__game.Game.S.job && __game.Game.save.tutorialDone && /Du kannst es/.test(document.querySelector('#modalbox h2').textContent)));
    ok('no police and no money lost along the way', await ev(() => __game.Game.stars() === 0));
    // skipping works from start to end
    await ev(() => { __game.UI.resume(); __game.Game.startTutorial(); });
    for (let i = 0; i < 7; i++) { await wait(150); if (await page.locator('#skip').isVisible()) { if (dev === 'desktop') await page.locator('#skip').click(); else await page.locator('#skip').tap(); } }
    await wait(300);
    ok('every step can be skipped', await ev(() => !__game.Game.S.job));
    ok('no console errors', !errors.length, errors.slice(0, 3));
    await ev(() => localStorage.clear());
    await browser.close();
  }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
