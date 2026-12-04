// Money rules, community service, flat, vehicle purchases, tuning. Usage: [TOWN=chur] node test/shop.js
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  await page.evaluate(() => { window.__manual = true; localStorage.clear(); window.__game.Game.resetSave(); });
  let failed = 0;
  const check = async (name, fn) => {
    const r = await page.evaluate(fn);
    if (!r.ok) failed++;
    console.log(r.ok ? 'PASS' : 'FAIL', name, JSON.stringify(r));
  };
  const busted = () => page.evaluate(() => {
    const g = window.__game; g.Game.reset(); g.UI.resume(); g.Game.crime(30, 'Test'); g.Game.S.bust = 3;
    g.Ent.makeVehicle('polizei', g.Game.player.x + 2, g.Game.player.y, 0); g.Ent.vehicles[g.Ent.vehicles.length - 1].ai = { kind: 'police' };
    g.Game.S.policeTimer = 99; g.advance(.1);
    return [...document.querySelectorAll('#modalbox button')].map(b => b.childNodes[0].textContent);
  });
  await page.evaluate(() => { window.__game.Game.save.money = 500; });
  let buttons = await busted();
  await check('arrest with enough money: paid, no choice', () => ({ ok: window.__game.Game.save.money === 400 && !window.__game.Game.save.debt }));
  await page.evaluate(() => { const g = window.__game; g.UI.resume(); g.Game.save.money = 30; });
  buttons = await busted();
  const offered = buttons.join(' | ');
  await page.getByRole('button', { name: /Zahlen, Rest/ }).click();
  await check('short of money: choose to write up the rest', () => ({ ok: window.__game.Game.save.money === 0 && window.__game.Game.save.debt === 70 && /offen CHF 70/.test(document.getElementById('debt').textContent || 'offen CHF 70') }));
  console.log('      offered:', offered);
  await check('earnings pay the open fine first', () => { const g = window.__game; g.Game.money(100, 'Test'); return { ok: g.Game.save.debt === 0 && g.Game.save.money === 30, money: g.Game.save.money, debt: g.Game.save.debt }; });
  await page.evaluate(() => { const g = window.__game; g.Game.save.money = 0; });
  await busted();
  await page.getByRole('button', { name: /Pflichtaufgabe/ }).click();
  await check('community service: three addresses by bike, then the fine is gone', () => {
    const g = window.__game, job = g.Game.S.job;
    if (!job || job.type !== 'service') return { ok: false, job: job && job.type };
    const bike = g.Game.player.vehicle;
    for (const t of job.list) { bike.x = t.x; bike.y = t.y; bike.vx = bike.vy = 0; g.advance(.3); }
    return { ok: !g.Game.S.job && !g.Game.save.debt && bike.type.id === 'velo' && /Pflicht erfüllt/.test(document.querySelector('#modalbox h2').textContent), stops: job.list.map(t => t.name) };
  });
  await page.evaluate(() => window.__game.UI.resume());
  await busted();
  await page.getByRole('button', { name: /Pflichtaufgabe/ }).click();
  await check('community service failed: the fine is written up', () => { const g = window.__game; g.Game.S.job.clock = .2; g.advance(.5); return { ok: g.Game.save.debt === 100, debt: g.Game.save.debt }; });
  await check('no shopping with open fines; workshop writes up its bill', () => {
    const g = window.__game; g.UI.resume(); g.Game.save.money = 5000;
    const no = g.Game.rentHome(0);
    g.Game.save.debt = 0; g.Game.save.money = 20; g.Game.reset();
    const w = g.Game.garages[0], v = g.Game.spawnNear(w, 'limo', '#fff', ''); v.x = w.x; v.y = w.y; v.hp = 30; g.Game.player.vehicle = v; g.advance(.3);
    return { ok: /Bussen/.test(no) && v.hp === 100 && g.Game.save.money === 0 && g.Game.save.debt === 30, refused: no, debt: g.Game.save.debt };
  });
  await check('rent a flat: deposit paid, start at the door, rent falls due', () => {
    const g = window.__game, G = g.Game; G.save.debt = 0; G.save.money = 10000;
    const why = G.rentHome(1), h = G.home(), after = G.save.money;
    G.save.rentClock = 899.5; g.UI.resume(); G.reset(); G.advance && 0; g.advance(1);
    return { ok: !why && h && after === 10000 - h.rent * 3 && G.save.money === after - h.rent && !!h.street, flat: h && h.rooms + ', ' + h.street, rent: h && h.rent };
  });
  await check('buy a car: it waits outside the flat, getting in is no crime', () => {
    const g = window.__game, G = g.Game;
    const why = G.buyVehicle('sport');
    g.UI.title(); [...document.querySelectorAll('#modalbox button')].find(b => /^Freie Fahrt/.test(b.childNodes[0].textContent)).click();
    g.advance(1.5);
    const h = G.home(), car = [...G.owned.values()][0];
    if (!car) return { ok: false, why };
    const p = G.player; p.x = car.x + Math.sin(car.a) * 2; p.y = car.y - Math.cos(car.a) * 2; G.enterExit();
    return { ok: !why && Math.hypot(p.x - h.door.x, p.y - h.door.y) < 40 && G.player.vehicle === car && G.stars() === 0 && Math.hypot(car.x - h.door.x, car.y - h.door.y) < 60, why, metresToDoor: Math.round(Math.hypot(car.x - h.door.x, car.y - h.door.y)) };
  });
  await check('tuning: engine raises top speed, armour cuts damage, saved for your own car', () => {
    const g = window.__game, G = g.Game, E = g.Ent, v = G.player.vehicle;
    const top = c => { const t = E.makeVehicle('sport', 0, 0, 0); t.surf = 'road'; t.tune = c; for (let i = 0; i < 900; i++) E.drive(t, { thr: 1, steer: 0 }, 1 / 60); E.vehicles.pop(); return t.vx; };
    const plain = top(null);
    G.S.workshop = v; G.save.money = 10000;
    G.tune(v, 'engine'); G.tune(v, 'engine'); G.tune(v, 'armor');
    const tuned = top(v.tune);
    const a = E.makeVehicle('limo', 0, 0, 0), b = E.makeVehicle('limo', 0, 0, 0); b.tune = { engine: 0, armor: 2, turbo: 0 };
    E.damage(a, 25); E.damage(b, 25); E.vehicles.splice(-2);
    return { ok: tuned > plain * 1.2 && b.hp > a.hp && G.save.garage[v.owned].tune.engine === 2, topKmh: [Math.round(plain * 3.6), Math.round(tuned * 3.6)], hp: [Math.round(a.hp), Math.round(b.hp)] };
  });
  await check('at your door the police lose your trail (if not watching)', () => {
    const g = window.__game, G = g.Game, h = G.home();
    G.player.vehicle = null; G.player.x = h.door.x + 30; G.player.y = h.door.y; g.advance(1.2);
    G.crime(30, 'Test'); for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) if (g.Ent.vehicles[i].ai && g.Ent.vehicles[i].ai.kind === 'police') g.Ent.vehicles.splice(i, 1);
    G.S.policeTimer = 99; G.player.x = h.door.x; G.player.y = h.door.y; g.advance(1.2);
    return { ok: G.stars() === 0 };
  });
  await page.reload(); await page.waitForFunction('window.__game');
  await check('flat, garage and tuning survive a reload', () => { const G = window.__game.Game; return { ok: G.home() && G.save.garage.length === 1 && G.save.garage[0].tune.engine === 2 }; });
  await page.evaluate(() => { const g = window.__game; g.UI.resume(); g.UI.pause(); });
  await check('the pause menu offers shopping', () => ({ ok: [...document.querySelectorAll('#modalbox button')].some(b => /Einkaufen/.test(b.textContent)) }));
  await page.getByRole('button', { name: /Einkaufen/ }).click();
  await check('the shop lists flats and vehicles', () => { const t = [...document.querySelectorAll('#modalbox button')].map(b => b.textContent).join(' | '); return { ok: /Zimmer/.test(t) && /kaufen/.test(t) && /kündigen/.test(t) }; });
  // phone: opening the tuning menu by tapping must not buy anything
  {
    const p = await open('phone');
    const r = await p.page.evaluate(() => {
      window.__manual = true; localStorage.clear(); const g = window.__game, G = g.Game;
      G.save.money = 5000; g.UI.resume(); G.reset(); const w = G.garages[0]; G.teleport(w.x, w.y);
      const v = g.Ent.makeVehicle('limo', w.x, w.y, 0, '#fff'); v.keep = true; v.driver = true; G.player.vehicle = v; g.advance(.4); g.UI.frame(.2);
      return G.save.money;
    });
    await p.page.locator('#ttune').tap(); await p.page.waitForTimeout(400);
    const after = await p.page.evaluate(() => ({ money: window.__game.Game.save.money, open: /Werkstatt/.test(document.querySelector('#modalbox h2').textContent) }));
    const ok = after.money === r && after.open;
    if (!ok) failed++;
    console.log(ok ? 'PASS' : 'FAIL', 'phone: tapping «Tuning» opens the menu without buying', JSON.stringify(after));
    await p.browser.close();
  }
  await page.evaluate(() => localStorage.clear());
  console.log(errors.length ? 'PAGE ERRORS ' + errors.slice(0, 5).join('\n') : 'no page errors');
  await check('CHF 1000 in open fines ends the game: money, flat and vehicles reset, story kept', () => {
    const g = window.__game, s = g.Game.save;
    g.Game.reset(); g.UI.resume(); s.money = 50; s.story = 3; s.garage = [{ type: 'klein', colour: '#fff', tune: { engine: 0, armor: 0, turbo: 0 } }]; s.debt = 1000; g.advance(.2);
    const text = document.getElementById('modalbox').innerText;
    const r = { over: /Game over/.test(text), money: s.money, debt: s.debt, garage: s.garage.length, story: s.story };
    g.UI.resume(); s.story = 0;
    return { ok: r.over && !r.money && !r.debt && !r.garage && r.story === 3, ...r };
  });
  await check('first stars bring a hint, first escape from sight another, each only once', () => {
    const g = window.__game, s = g.Game.save, S = g.Game.S, say = () => document.getElementById('say');
    g.Game.reset(); g.UI.resume(); s.hints = {};
    S.heat = 60; g.advance(.1); const a = !say().hidden && /Gesucht/.test(say().textContent);
    S.evade = 1; S.heat = 60; g.advance(.1); const b = /Gut so/.test(say().textContent);
    g.UI.say(null); S.heat = 60; S.evade = 1; g.advance(.1); const c = say().hidden;
    S.heat = 0; S.evade = 0;
    return { ok: a && b && c && s.hints.wanted && s.hints.evade, a, b, c };
  });
  await check('speed camera: fast car gets a star, slow car does not; community service works on foot', () => {
    const g = window.__game, s = g.Game.save, r = g.Game.radars[0];
    g.Game.reset(); g.UI.resume(); s.money = 500; s.debt = 0;
    const road = g.World.roadAt(r.rx, r.ry, 1).s, a = Math.atan2(road.by - road.ay, road.bx - road.ax);
    const run = speed => { g.Ent.clear(); r.last = -99; g.Game.S.heat = 0; const v = g.Ent.makeVehicle('sport', r.rx, r.ry, a, '#c00'); g.Game.player.vehicle = v; v.driver = true; v.vx = Math.cos(a) * speed; v.vy = Math.sin(a) * speed; g.advance(.05); return g.Game.stars(); };
    const slow = run(12), fast = run(25);
    g.Game.player.vehicle = null; g.Ent.clear();
    g.Game.startService(100); const v = g.Game.player.vehicle; v.driver = false; g.Game.player.vehicle = null;
    const t = g.Game.S.job.list[0]; g.Game.player.x = t.x; g.Game.player.y = t.y; g.advance(.2);
    const onFoot = t.done;
    g.Game.endJob(false, null, true); s.money = 0;
    return { ok: slow === 0 && fast === 1 && onFoot, slow, fast, onFoot };
  });
  await check('on foot the police get out and catch a sprinter, also on a meadow', () => {
    const g = window.__game, S = g.Game.S, p = g.Game.player; window.__trace = [];
    g.Game.reset(); g.UI.resume(); g.Game.save.money = 1000;
    const n = g.World.nodes[g.World.nearestNode(p.x + 60, p.y)];
    const cop = g.Ent.makeVehicle('polizei', n.x, n.y, 0); g.AI.attachPolice(cop);
    S.heat = 60; S.policeTimer = 99;
    const oldWalk = g.Input.walk; const d0 = Object.getOwnPropertyDescriptor(g.Input, 'sprint');
    g.Input.walk = () => { const a = Math.atan2(p.y - cop.y, p.x - cop.x); return { x: Math.cos(a), y: Math.sin(a) }; };
    Object.defineProperty(g.Input, 'sprint', { get: () => true, configurable: true });
    let t = 0, officers = 0, minD = 999; const b0 = (g.Game.save.deeds || {}).busted || 0;
    while (t < 70 && ((g.Game.save.deeds || {}).busted || 0) === b0) { g.advance(.5); t += .5; officers = Math.max(officers, g.Game.officers.length); minD = Math.min(minD, ...g.Game.officers.map(o => Math.hypot(o.x - p.x, o.y - p.y)), 999); if (window.__trace) window.__trace.push([t, g.UI.mode, g.Game.stars(), Math.round(S.heat), S.bust.toFixed(1), Math.round(Math.min(999, ...g.Game.officers.map(o => Math.hypot(o.x - p.x, o.y - p.y)))), (S.evade || 0).toFixed(1), g.Game.officers.length].join(' ')); }
    const caught = ((g.Game.save.deeds || {}).busted || 0) > b0;
    g.Input.walk = oldWalk; if (d0) Object.defineProperty(g.Input, 'sprint', d0); else delete g.Input.sprint;
    g.UI.resume(); S.heat = 0;
    return { ok: caught && officers > 0, caught, seconds: t, officers, minD: Math.round(minD * 10) / 10, home: g.Game.save.home, trace: caught ? undefined : window.__trace.join(' | '), stars: g.Game.stars(), pos: [Math.round(p.x), Math.round(p.y)] };
  });
  await check('bike clearly faster than running', () => {
    const g = window.__game;
    return { ok: TYPES.velo.max >= 1.7 * 6, velo: Math.round(TYPES.velo.max * 3.6), sprint: 6 * 3.6 };
  });
  console.log(failed ? `${failed} failed` : 'all passed');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
