// Emulated phones: layout, touch targets, joystick, buttons, map taps. Usage: node test/mobile.js [shotdir]
const { open } = require('./lib');
(async () => {
  const dir = process.argv[2];
  let failed = 0;
  const ok = (name, cond, info) => { if (!cond) failed++; console.log(cond ? 'PASS' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)); };
  for (const dev of ['phone', 'android', 'landscape']) {
    console.log('---', dev);
    const { browser, context, page, errors } = await open(dev);
    const shot = n => dir && page.screenshot({ path: `${dir}/${dev}-${n}.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
    await shot('title');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok('no horizontal scrolling', !overflow);
    const small = () => page.evaluate(() => [...document.querySelectorAll('button, #radar')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
      .map(e => ({ id: e.id || e.textContent.slice(0, 20), r: e.getBoundingClientRect() })).filter(e => e.r.width && (e.r.width < 36 || e.r.height < 36)).map(e => e.id));
    ok('menu tap targets >= 36px', !(await small()).length, await small());
    // all title buttons reachable (scroll inside the menu box)
    const last = page.getByRole('button', { name: /Steuerung/ });
    await last.scrollIntoViewIfNeeded();
    const box = await last.boundingBox();
    ok('last menu entry reachable', box && box.y + box.height <= page.viewportSize().height + 1, box && Math.round(box.y));
    await page.getByRole('button', { name: /Freie Fahrt/ }).tap();
    await page.waitForTimeout(600);
    ok('game starts on tap', await page.evaluate(() => __game.UI.mode === 'play'));
    await page.evaluate(() => { const g = __game; const v = g.Game.spawnNear('rathaus', 'klein', '#c8312b', ''); g.Game.player.x = v.x + Math.sin(v.a) * 2; g.Game.player.y = v.y - Math.cos(v.a) * 2; window.__car = v; });
    await page.waitForTimeout(300);
    await shot('foot');
    await page.locator('#tenter').tap();
    await page.waitForTimeout(200);
    ok('enter button gets into the car', await page.evaluate(() => !!__game.Game.player.vehicle));
    ok('in-game tap targets >= 36px', !(await small()).length, await small());
    // drag the thumb stick towards the car's heading with real pointer events
    const cdp = await context.newCDPSession(page);
    const vp = page.viewportSize();
    const sx = vp.width * .22, sy = vp.height * .8;
    const a = await page.evaluate(() => __game.Game.player.vehicle.a);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    await touch('touchStart', [{ x: sx, y: sy, id: 1 }]);
    await touch('touchMove', [{ x: sx + Math.cos(a) * 50, y: sy + Math.sin(a) * 50, id: 1 }]);
    await page.waitForTimeout(1400);
    const speed = await page.evaluate(() => __game.Game.focus().speed);
    ok('stick accelerates the car', speed > 4, Math.round(speed * 3.6) + ' km/h');
    await shot('drive');
    // second finger on the turbo while steering
    await page.evaluate(() => { __game.Game.S.boost = 1; });
    const tb = await page.locator('#tboost').boundingBox();
    await touch('touchStart', [{ x: sx + Math.cos(a) * 50, y: sy + Math.sin(a) * 50, id: 1 }, { x: tb.x + tb.width / 2, y: tb.y + tb.height / 2, id: 2 }]);
    await page.waitForTimeout(500);
    ok('turbo works with a second finger', await page.evaluate(() => __game.Game.S.boost < .97), await page.evaluate(() => +__game.Game.S.boost.toFixed(2)));
    await touch('touchEnd', []);
    // buttons and HUD must not overlap each other
    const overlaps = await page.evaluate(() => {
      const ids = ['tenter', 'tdrift', 'tbrake', 'thorn', 'tboost', 'radar', 'speedbox', 'money', 'pausebtn', 'fsbtn'];
      const r = ids.map(i => [i, document.getElementById(i).getBoundingClientRect()]).filter(x => x[1].width);
      const out = [];
      for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
        const a = r[i][1], b = r[j][1];
        if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) out.push(r[i][0] + '/' + r[j][0]);
      }
      return out;
    });
    ok('controls do not overlap', !overlaps.length, overlaps);
    const covered = [];
    for (let i = 0; i < 16; i++) {
      await page.evaluate(i => { const g = __game, f = g.Game.focus(), a = i / 16 * Math.PI * 2; g.Game.S.waypoint = { x: f.x + Math.cos(a) * 600, y: f.y + Math.sin(a) * 600 }; g.Game.S.routeTimer = 99; }, i);
      await page.waitForTimeout(450);
      covered.push(...await page.evaluate(i => {
        const ids = ['tenter', 'tdrift', 'tbrake', 'thorn', 'tboost', 'stickbase', 'radar', 'speedbox', 'pausebtn', 'money'];
        return __game.arrows.flatMap(([x, y]) => ids.filter(id => { const r = document.getElementById(id).getBoundingClientRect(); return r.width && x + 15 > r.left && x - 15 < r.right && y + 30 > r.top && y - 12 < r.bottom; }).map(id => i + ':' + id));
      }, i));
    }
    await page.evaluate(() => { __game.Game.S.waypoint = null; });
    ok('direction arrows never sit on a control (16 directions)', !covered.length, covered.slice(0, 6));
    const sign = await page.evaluate(() => {
      const g = __game; if (!g.Transit.available) return null;
      g.Game.player.vehicle = null; const s = g.Transit.stops()[0]; g.Game.teleport(s.x, s.y); g.Game.player.x = s.x + 4; g.Game.player.y = s.y + 3; window.__s = s; return true;
    });
    if (sign) {
      await page.waitForTimeout(1500);
      const p = await page.evaluate(() => { const g = __game, c = g.Render.cam; return { x: (__s.x - c.x) * c.s + g.Render.vw / 2, y: (__s.y - c.y) * c.s + g.Render.vh / 2 }; });
      await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
      ok('tapping a stop sign opens the timetable', await page.evaluate(() => !document.getElementById('board').hidden));
      await page.locator('#boardclose').tap(); await page.waitForTimeout(200);
      ok('and the cross closes it', await page.evaluate(() => document.getElementById('board').hidden));
    }
    await page.locator('#radar').tap();
    await page.waitForTimeout(300);
    ok('radar tap opens the map', await page.evaluate(() => __game.UI.mode === 'map'));
    // the first visit shows the guided tour; skip it with a real tap
    ok('first map visit starts the tour', await page.evaluate(() => !document.getElementById('maptour').hidden));
    const skip = await page.locator('#maptourskip').boundingBox();
    await page.touchscreen.tap(skip.x + skip.width / 2, skip.y + skip.height / 2);
    await page.waitForTimeout(150);
    ok('tour can be skipped and stays done', await page.evaluate(() => document.getElementById('maptour').hidden && __game.Game.save.hints.maptour === 1 && __game.UI.mode === 'map'));
    await shot('map');
    // pinch zoom, then tap to set a destination
    const cx = vp.width / 2, cy = vp.height / 2;
    await touch('touchStart', [{ x: cx - 30, y: cy, id: 1 }, { x: cx + 30, y: cy, id: 2 }]);
    for (let d = 40; d <= 120; d += 20) await touch('touchMove', [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]);
    await touch('touchEnd', []);
    await page.waitForTimeout(200);
    ok('pinch keeps the map open (no stray destination)', await page.evaluate(() => __game.UI.mode === 'map' && !__game.Game.S.waypoint));
    await page.touchscreen.tap(cx + 40, cy - 90);
    await page.waitForTimeout(200);
    ok('tap sets a destination', await page.evaluate(() => __game.UI.mode === 'play' && !!__game.Game.S.waypoint));
    await page.locator('#pausebtn').tap();
    await page.waitForTimeout(200);
    await shot('pause');
    ok('pause menu opens', await page.evaluate(() => __game.UI.mode === 'pause'));
    await page.getByRole('button', { name: 'Weiter', exact: true }).tap();
    await page.evaluate(() => __game.UI.brief(2));
    await shot('brief');
    await page.getByRole('button', { name: /Los/ }).tap();
    await page.waitForTimeout(500);
    await shot('mission');
    ok('no console errors', !errors.length, errors.slice(0, 3));
    await browser.close();
  }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
