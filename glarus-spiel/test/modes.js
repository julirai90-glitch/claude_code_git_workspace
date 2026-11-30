// Side modes, getting in and out, wanted level, save/load. Usage: node test/modes.js
const fs = require('fs');
const path = require('path');
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  await page.evaluate(() => { window.__manual = true; });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'autopilot.js'), 'utf8'));
  let failed = 0;
  const check = async (name, fn) => {
    const r = await page.evaluate(fn);
    if (!r.ok) failed++;
    console.log(r.ok ? 'PASS' : 'FAIL', name, JSON.stringify(r));
  };
  await page.evaluate(() => { localStorage.clear(); window.__game.Game.resetSave(); });

  await check('enter and leave a car', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    const v = g.Game.spawnNear('rathaus', 'klein', '#fff', '');
    g.Game.player.x = v.x + Math.sin(v.a) * 2; g.Game.player.y = v.y - Math.cos(v.a) * 2;
    g.Game.enterExit(); const inside = g.Game.player.vehicle === v;
    g.Game.enterExit(); return { ok: inside && !g.Game.player.vehicle && !g.World.insideBuilding(g.Game.player.x, g.Game.player.y) };
  });
  await check('on foot you cannot walk through other people', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Ent.peds.length = 0; g.Ent.vehicles.length = 0;
    const me = g.Game.player, old = g.Input.walk;
    const res = [];
    for (const fixed of [true, false]) {
      g.Ent.peds.length = 0;
      const x = me.x, y = me.y, p = g.Ent.makePed(x + 3, y);
      p.fixed = fixed;
      g.Input.walk = () => ({ x: 1, y: 0 });
      let min = 99;
      for (let i = 0; i < 90; i++) { g.Game.update(1 / 60, g.Input); min = Math.min(min, Math.hypot(p.x - me.x, p.y - me.y)); }
      res.push(+min.toFixed(2));
      me.x = x; me.y = y;
    }
    g.Input.walk = old;
    return { ok: res.every(d => d > .85), closest: res };
  });
  await check('courier shift: 4 deliveries, then time out', () => {
    const g = window.__game; window.__calm = true; g.AI.settings.traffic = 0; g.AI.settings.peds = 0;
    g.Game.reset(); g.UI.resume(); g.Game.spawnNear('rathaus', 'limo', '#888', ''); g.Game.startCourier();
    let t = 0;
    // the clock is topped up: this checks the delivery chain, not the driving speed
    while (g.Game.S.job && g.Game.S.job.count < 4 && t < 1500) { g.Game.S.job.clock = 99; window.__play(1); t++; }
    const count = g.Game.S.job && g.Game.S.job.count, money = g.Game.save.money;
    const f = g.Game.focus(), at = [Math.round(f.x), Math.round(f.y)], goal = g.Game.S.job && g.Game.S.job.stepTarget, line = (g.Game.S.route || []).slice(0, 4).map(p => p.map(Math.round).join('/'));
    if (g.Game.S.job) g.Game.S.job.clock = .5;
    g.advance(1);
    const ok = count === 4 && money > 0 && !g.Game.S.job && g.UI.mode === 'dialog';
    return ok ? { ok, count, money, seconds: t } : { ok, count, money, seconds: t, at, goal, line };
  });
  await check('street knowledge: 5 addresses', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Game.startStreets();
    const v = g.Game.spawnNear('rathaus', 'klein', '#fff', ''); g.Game.player.vehicle = v;
    let n = 0;
    const seen = [];
    while (g.Game.S.job && n < 8) {
      const t = g.Game.S.job.stepTarget; seen.push(t.name);
      v.x = t.x; v.y = t.y; v.vx = v.vy = 0; g.advance(.3); n++;
    }
    return { ok: !g.Game.S.job && n === 5 && g.Game.save.best.streets >= 0, n, seen };
  });
  await check('time trial records a ghost', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Game.startLap(); window.__ap.cruise = 20; window.__play(500);
    return { ok: !!g.Game.save.best.lap && g.Game.save.ghost.length > 100, lap: g.Game.save.best.lap, ghost: g.Game.save.ghost && g.Game.save.ghost.length };
  });
  await check('wanted level: police arrive, standing still gets you busted', () => {
    const g = window.__game; window.__calm = false; g.Game.reset(); g.UI.resume();
    g.Game.save.money = 1000; g.Game.crime(60, 'Test');
    const stars = g.Game.stars();
    let t = 0;
    while (g.UI.mode === 'play' && t < 90) { g.advance(1); t++; }
    return { ok: stars === 2 && g.UI.mode === 'dialog' && g.Game.save.money === 800 && g.Game.stars() === 0, stars, seconds: t, money: g.Game.save.money };
  });
  await check('carjacking gives a star, an empty parked car does not', () => {
    const g = window.__game;
    const take = occupied => {
      g.Game.reset(); g.UI.resume(); g.Ent.vehicles.length = 0;
      const v = g.Game.spawnNear('rathaus', 'klein', '#fff', '');
      if (occupied) { const n = g.World.nearestNode(v.x, v.y, g.World.isTrafficNode); g.AI.attachTraffic(v, n, g.World.nodes[n].e[0].to); v.vx = v.vy = 0; }
      g.Game.player.x = v.x + Math.sin(v.a) * 2; g.Game.player.y = v.y - Math.cos(v.a) * 2; g.Game.enterExit();
      return g.Game.stars();
    };
    const r = [take(true), take(false)];
    return { ok: r[0] === 1 && r[1] === 0, stars: r };
  });
  await check('police reach a standing suspect quickly (6 places)', () => {
    const g = window.__game, times = [];
    for (const place of ['rathaus', 'bahnhof', 'netstal', 'ennenda', 'spital', 'volksgarten']) {
      g.Game.reset(); g.UI.resume();
      const v = g.Game.spawnNear(place, 'limo', '#888', ''); g.Game.player.vehicle = v; v.driver = true; v.hp = 1e9;
      g.Game.crime(27, 'Test');
      let t = 0;
      while (t < 40 && g.UI.mode === 'play' && !g.Ent.vehicles.some(c => c.ai && c.ai.kind === 'police' && Math.hypot(c.x - v.x, c.y - v.y) < 40)) { g.advance(.5); t += .5; }
      times.push(t);
    }
    const sorted = times.slice().sort((a, b) => a - b);
    return { ok: sorted[3] <= 9 && sorted[5] < 40, seconds: times };
  });
  await check('a patrol car books a fender bender it sees', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Ent.vehicles.length = 0;
    const v = g.Game.spawnNear('rathaus', 'limo', '#888', ''); g.Game.player.vehicle = v; g.advance(.1);
    g.Ent.vehicles.splice(0, g.Ent.vehicles.length, v);
    g.Game.crime(8, 'Unfall'); const alone = g.Game.stars(); g.Game.S.heat = 0;
    const p = g.Ent.makeVehicle('polizei', v.x + Math.cos(v.a) * 8, v.y + Math.sin(v.a) * 8, v.a);
    const n = g.World.nearestNode(p.x, p.y, g.World.isTrafficNode); g.AI.attachTraffic(p, n, g.World.nodes[n].e[0].to);
    g.Game.crime(8, 'Unfall');
    return { ok: alone === 0 && g.Game.stars() === 1, alone, watched: g.Game.stars() };
  });
  await check('workshop clears the wanted level and repairs', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Game.save.money = 500;
    const w = g.Game.garages[0];
    const v = g.Game.spawnNear(w, 'limo', '#fff', ''); v.x = w.x; v.y = w.y; v.hp = 40; g.Game.player.vehicle = v; g.Game.crime(80, 'Test'); g.advance(.5);
    return { ok: v.hp === 100 && g.Game.stars() === 0 && g.Game.save.money < 500, money: g.Game.save.money };
  });
  await check('free ride starts in front of the Rathaus, car and motorbike in view', () => {
    const g = window.__game, p = g.Game.player;
    g.UI.title(); [...document.querySelectorAll('#modalbox button')].find(b => /^Freie Fahrt/.test(b.childNodes[0].textContent)).click(); g.advance(.5);
    const near = t => Math.min(999, ...g.Ent.vehicles.filter(v => !v.ai && v.type.id === t).map(v => Math.hypot(v.x - p.x, v.y - p.y)));
    const r = { toRathaus: Math.round(Math.hypot(p.x - 1873, p.y - 3794)), car: Math.round(near('klein')), moto: Math.round(near('motorrad')), covered: !!g.World.insideBuilding(p.x, p.y) };
    return { ok: r.toRathaus < 15 && r.car < 16 && r.moto < 4 && !r.covered, ...r };
  });
  await check('newsroom: side job offer, extrablatt and finale epilogue name the town', () => {
    const g = window.__game;
    if (!TOWN.sideJob) return { ok: true, skipped: true };
    g.Game.reset(); g.UI.resume(); const p = g.Game.player; p.x = 1800; p.y = 3700; g.Game.S.offered = false; g.advance(.5);
    const offer = document.getElementById('modalbox').innerText;
    g.UI.resume(); g.UI.extrablatt({ splash: 1 }); const paper = document.getElementById('modalbox').innerText;
    g.UI.finale(g.STORY[g.STORY.length - 1], 10); const fin = document.getElementById('modalbox').innerText; g.UI.resume();
    const r = { offer: /Landsgemeinde-Fotos/.test(offer), paper: /Glarus,/.test(paper) && /Die Linth/.test(paper), epilogue: /Rathausgasse/.test(fin) };
    return { ok: r.offer && r.paper && r.epilogue, ...r };
  });
  await check('collectible and turbo', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Game.save.collected = []; const c = g.Game.collectibles[0];
    g.Game.player.x = c.x; g.Game.player.y = c.y; g.advance(.2);
    return { ok: g.Game.save.collected.includes(c.id) && g.Game.S.boost === 1, n: g.Game.collectibles.length };
  });
  await check('jobs started on foot come with a car nearby', () => {
    const g = window.__game, res = [];
    for (let i = 0; i < g.STORY.length; i++) {
      g.Game.reset(); g.UI.resume(); g.Game.startStory(i);
      const job = g.Game.S.job, p = g.Game.player;
      const near = p.vehicle ? 0 : Math.min(...g.Ent.vehicles.filter(v => !v.ai && !v.dead).map(v => Math.hypot(v.x - p.x, v.y - p.y)), 999);
      const missionCar = job.car ? Math.hypot(job.car.x - p.x, job.car.y - p.y) : null;
      res.push(Math.round(missionCar === null ? near : missionCar));
      g.Game.endJob(false, null, true);
    }
    return { ok: res.every(d => d < 90), metres: res };
  });
  await check('free roam: the orange marker offers the next job', () => {
    const g = window.__game; g.Game.save.story = 2; g.Game.reset(); g.UI.resume();
    const m = g.Game.storyMarker();
    g.Game.player.x = m.x + 30; g.Game.player.y = m.y; g.advance(.2);
    g.Game.player.x = m.x; g.Game.player.y = m.y; g.advance(.2);
    const r = { ok: g.UI.mode === 'dialog' && /Pastete/.test(document.querySelector('#modalbox h2').textContent) };
    g.Game.save.story = 0; g.UI.resume(); return r;
  });
  await check('wreck burns, explodes, driver gets out unharmed', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    const v = g.Game.spawnNear('rathaus', 'klein', '#fff', ''); g.Game.player.vehicle = v; v.hp = 1; g.Ent.damage(v, 30);
    g.advance(8);
    return { ok: v.dead && v.blown && !g.Game.player.vehicle };
  });
  await check('progress survives a reload', () => { const g = window.__game; g.Game.save.money = 4321; g.Game.persist(); return { ok: true }; });
  await page.reload(); await page.waitForFunction('window.__game');
  await check('progress loaded', () => ({ ok: window.__game.Game.save.money === 4321, money: window.__game.Game.save.money }));
  await check('broken save data does not crash', () => { localStorage.setItem('zigerkurier-v1', '{oops'); return { ok: true }; });
  await page.reload(); await page.waitForFunction('window.__game', null, { timeout: 15000 });
  await check('loads after broken save', () => ({ ok: window.__game.UI.mode === 'title' }));
  await page.evaluate(() => localStorage.clear());
  console.log('test driver had to be rescued at', JSON.stringify(await page.evaluate(() => window.__ap && window.__ap.rescued || [])));
  console.log(errors.length ? 'PAGE ERRORS ' + errors.slice(0, 5).join('\n') : 'no page errors');
  console.log(failed ? `${failed} failed` : 'all passed');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
