// Chur build plus the vehicles and features added with it. Usage: node test/chur.js [shotdir]
process.env.TOWN = 'chur';
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  const dir = process.argv[2];
  await page.evaluate(() => { window.__manual = true; localStorage.clear(); });
  let failed = 0;
  const check = async (name, fn) => {
    const r = await page.evaluate(fn);
    if (!r.ok) failed++;
    console.log(r.ok ? 'PASS' : 'FAIL', name, JSON.stringify(r));
  };
  const snap = async n => { if (dir) { await page.waitForTimeout(300); await page.screenshot({ path: `${dir}/c-${n}.jpg`, type: 'jpeg', quality: 75 }); } };
  await page.evaluate(() => {
    const g = window.__game;
    window.__car = (type, x, y, a, speed) => {
      g.Game.reset(); g.UI.resume(); g.Ent.vehicles.length = 0; g.Ent.peds.length = 0; g.AI.settings.traffic = 0; g.AI.settings.peds = 0;
      g.AI.slots.forEach(s => s.used = true);
      const v = g.Ent.makeVehicle(type, x, y, a, '#c8312b'); v.keep = true; v.driver = true; g.Game.player.vehicle = v;
      v.vx = Math.cos(a) * speed; v.vy = Math.sin(a) * speed;
      return v;
    };
    window.__hold = (thr, seconds, each) => { const old = g.Input.car; g.Input.car = () => ({ thr, steer: 0, hand: false }); for (let t = 0; t < seconds * 10; t++) { g.advance(.1); if (each) each(); } g.Input.car = old; };
  });
  await check('menu offers the story and free ride, no side modes', () => {
    const t = [...document.querySelectorAll('#modalbox button')].map(b => b.childNodes[0].textContent);
    return { ok: t.includes('Freie Fahrt') && t.some(x => /geht/.test(x)) && !t.some(x => /Kurier|Stadtrunde|Strassen/.test(x)), buttons: t };
  });
  await check('three honks at the Medienhaus print an Extrablatt about your deeds', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    g.Game.save.deeds = { demolished: 3, knocked: 1 };
    const [x, y] = [1809, 2440];
    const n = g.World.nodes[g.World.nearestNode(x, y)];
    const v = g.Ent.makeVehicle('limo', n.x, n.y, 0, '#888'); v.keep = true; v.driver = true; g.Game.player.vehicle = v;
    const honk = on => { if (on) g.Input.keys.add('KeyH'); else g.Input.keys.delete('KeyH'); g.advance(.25); };
    const far = Math.hypot(n.x - x, n.y - y);
    honk(true); honk(false); honk(true); honk(false);
    const early = g.UI.mode;
    honk(true); g.Input.keys.delete('KeyH');
    const h = document.querySelector('.paper h3');
    return { ok: early === 'play' && g.UI.mode === 'dialog' && !!h && /Kleinbauten/.test(h.textContent) && !/erfunden/i.test(document.querySelector('.paper').textContent), metresToRoad: Math.round(far), headline: h && h.textContent };
  });
  await check('free ride starts in the open, car in view and a bike beside you (both starts)', () => {
    const g = window.__game, out = [];
    for (const label of ['Freie Fahrt', 'Start beim Rossboden']) {
      g.UI.title();
      [...document.querySelectorAll('#modalbox button')].find(b => b.childNodes[0].textContent === label).click();
      g.advance(.5);
      const p = g.Game.player, near = t => Math.min(999, ...g.Ent.vehicles.filter(v => !v.ai && !v.dead && v.type.id === t).map(v => Math.hypot(v.x - p.x, v.y - p.y)));
      const covered = g.World.bGrid.query(p.x - 1, p.y - 1, p.x + 1, p.y + 1, []).some(b => !b.dead && inRing(p.x, p.y, b.p));
      out.push([Math.round(near('klein')), Math.round(near('velo')), covered]);
    }
    return { ok: out.every(([c, b, covered]) => c >= 5 && c <= 11 && b < 4 && !covered), carBikeMetresAndCovered: out };
  });
  await check('the old town is busier on foot than other streets', () => {
    const g = window.__game;
    const count = (x, y) => {
      g.Game.reset(); g.UI.resume(); g.Game.teleport(x, y); for (let i = 0; i < 20; i++) g.advance(1);
      return g.Ent.peds.filter(p => Math.hypot(p.x - g.Game.player.x, p.y - g.Game.player.y) < 60).length;
    };
    const old = count(4080, 2340), elsewhere = count(g.Places.bahnhof.x, g.Places.bahnhof.y);
    return { ok: old > elsewhere * 1.8 && old >= 30, within60mOldTown: old, within60mStation: elsewhere };
  });
  await check('tanks wait on the military grounds', () => {
    const g = window.__game, W = g.World, t = g.AI.slots.filter(s => s.type === 'panzer');
    const inside = t.filter(s => W.areas.some(a => a.l === 'military' && a.rings[0] && (() => { let i = false; const p = a.rings[0]; for (let k = 0, j = p.length - 2; k < p.length; j = k, k += 2) if ((p[k + 1] > s.y) !== (p[j + 1] > s.y) && s.x < (p[j] - p[k]) * (s.y - p[k + 1]) / (p[j + 1] - p[k + 1]) + p[k]) i = !i; return i; })()));
    return { ok: t.length >= 3 && inside.length >= t.length - 1, tanks: t.length, inside: inside.length };
  });
  await check('getting into a tank means five stars at once', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    const s = g.AI.slots.find(s => s.type === 'panzer'); g.Game.teleport(s.x, s.y); g.advance(1);
    const v = g.Ent.vehicles.find(v => v.type.tank);
    g.Game.player.x = v.x + Math.sin(v.a) * 2.6; g.Game.player.y = v.y - Math.cos(v.a) * 2.6; g.Game.enterExit();
    return { ok: g.Game.player.vehicle === v && g.Game.stars() === 5, stars: g.Game.stars() };
  });
  await snap('tank');
  await check('the police cannot arrest a tank crew', () => {
    const g = window.__game; for (let i = 0; i < 60; i++) g.advance(1);
    return { ok: g.UI.mode === 'play' && !!g.Game.player.vehicle, police: g.Ent.vehicles.filter(v => v.ai && v.ai.kind === 'police').length };
  });
  await check('the tank flattens parked cars without stopping', () => {
    const g = window.__game, W = g.World;
    const s = g.AI.slots.find(s => s.type === 'panzer');
    const v = window.__car('panzer', s.x, s.y, s.a, 8);
    const c = g.Ent.makeVehicle('limo', s.x + Math.cos(s.a) * 9, s.y + Math.sin(s.a) * 9, s.a + 1.57, '#fff'); c.keep = true;
    window.__hold(1, 1.6);
    return { ok: c.crushed === true && v.hp > 95, crushed: c.crushed, tankHp: Math.round(v.hp), speed: +Math.hypot(v.vx, v.vy).toFixed(1) };
  });
  await snap('crush');
  await check('small houses break, big ones hold, a restart rebuilds them', () => {
    const g = window.__game, W = g.World;
    const tryRam = b => {
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, x = b.x - Math.cos(a) * 18, y = b.y - Math.sin(a) * 18;
        let free = true;
        for (let d = 0; d < 9; d += 1.5) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (W.insideBuilding(px, py) || W.isWater(px, py)) free = false; }
        if (!free || Math.hypot(...Object.values(W.slope(x, y))) > .2) continue;
        const v = window.__car('panzer', x, y, a, 9);
        window.__hold(1, 2.5);
        return v;
      }
      return null;
    };
    let small = 0, smallTried = 0, big = 0, bigTried = 0;
    for (const b of W.buildings.filter(b => b.c !== 3 && b.area > 30 && b.area < 90).slice(0, 400)) {
      if (smallTried >= 8) break;
      if (!tryRam(b)) continue;
      smallTried++; if (b.dead) small++;
    }
    for (const b of W.buildings.filter(b => b.c !== 3 && b.area > 600).slice(0, 200)) {
      if (bigTried >= 5) break;
      if (!tryRam(b)) continue;
      bigTried++; if (b.dead) big++;
    }
    g.Game.reset();
    const left = W.buildings.filter(b => b.dead).length;
    return { ok: small >= smallTried - 1 && smallTried >= 5 && big === 0 && left === 0, small: small + '/' + smallTried, bigBroken: big + '/' + bigTried, deadAfterReset: left };
  });
  await check('the Rhine stops tank and car; the tank wades the Plessur, a car does not', () => {
    const g = window.__game, W = g.World;
    const across = (name, type, n) => {
      let crossed = 0, tried = 0;
      for (const w of W.water.filter(w => w.n === name)) for (let i = 0; i + 2 < w.p.length && tried < n; i += 4) {
        const dx = w.p[i + 2] - w.p[i], dy = w.p[i + 3] - w.p[i + 1], l = Math.hypot(dx, dy) || 1, mx = w.p[i], my = w.p[i + 1];
        if (mx < 80 || my < 80 || mx > W.W - 80 || my > W.H - 80 || W.roadAt(mx, my, name === 'Rhein' ? 30 : 9)) continue;
        const reach = name === 'Rhein' ? 75 : 22;
        const sx = mx - dy / l * reach, sy = my + dx / l * reach, a = Math.atan2(my - sy, mx - sx);
        if (W.isWater(sx, sy) || W.insideBuilding(sx, sy)) continue;
        let clear = true;
        for (let d = 0; d < reach * 2; d += 2) if (W.insideBuilding(sx + Math.cos(a) * d, sy + Math.sin(a) * d)) clear = false;
        if (!clear) continue;
        const v = window.__car(type, sx, sy, a, 9); v.hp = 1e9;
        let past = false;
        window.__hold(1, name === 'Rhein' ? 14 : 7, () => { if ((v.x - mx) * Math.cos(a) + (v.y - my) * Math.sin(a) > (name === 'Rhein' ? 45 : 11)) past = true; });
        tried++; if (past) crossed++;
      }
      return [crossed, tried];
    };
    const r = { rheinTank: across('Rhein', 'panzer', 6), rheinCar: across('Rhein', 'limo', 6), plessurTank: across('Plessur', 'panzer', 6), plessurCar: across('Plessur', 'limo', 6) };
    return { ok: r.rheinTank[0] === 0 && r.rheinCar[0] === 0 && r.plessurCar[0] === 0 && r.plessurTank[0] > 0 && r.rheinCar[1] > 2, ...r };
  });
  await check('hills: uphill is slower than downhill, steep slopes are closed, the tank climbs higher', () => {
    const g = window.__game, W = g.World;
    let spot = null;
    for (let y = 200; y < W.H - 200 && !spot; y += 25) for (let x = 200; x < W.W - 200; x += 25) {
      const s = W.slope(x, y), m = Math.hypot(s.x, s.y);
      if (m < .16 || m > .3 || W.roadAt(x, y, 25) || ['forest', 'scrub', 'water'].includes(W.areaAt(x, y))) continue;
      const a = Math.atan2(s.y, s.x);
      let free = true;
      for (let d = -30; d < 30; d += 3) if (W.insideBuilding(x + Math.cos(a) * d, y + Math.sin(a) * d)) free = false;
      if (free) { spot = { x, y, a, m }; break; }
    }
    const run = dir => { const a = spot.a + (dir < 0 ? Math.PI : 0); const v = window.__car('limo', spot.x, spot.y, a, 6); v.hp = 1e9; window.__hold(1, 2); return Math.hypot(v.vx, v.vy); };
    const up = run(1), down = run(-1);
    // walk the grid for a slope between the two limits
    let closed = 0, tankUp = 0, n = 0;
    for (let y = 60; y < W.H - 60 && n < 12; y += 17) for (let x = 60; x < W.W - 60 && n < 12; x += 17) {
      const s = W.slope(x, y), m = Math.hypot(s.x, s.y);
      if (m < .72 || m > .9 || W.roadAt(x, y, 20) || W.insideBuilding(x, y) || W.isWater(x, y)) continue;
      const a = Math.atan2(s.y, s.x);
      const go = type => { const v = window.__car(type, x, y, a, 6); v.hp = 1e9; window.__hold(1, .8); return (v.x - x) * Math.cos(a) + (v.y - y) * Math.sin(a); };
      n++; if (go('limo') < 1.5) closed++; if (go('panzer') > 2) tankUp++;
    }
    return { ok: !!spot && down > up + 1 && n > 0 && closed >= n * .7 && tankUp >= n * .5, uphill: +up.toFixed(1), downhill: +down.toFixed(1), steepSpots: n, carStopped: closed, tankClimbed: tankUp };
  });
  await check('map border holds', () => {
    const W = window.__game.World; let out = 0;
    for (const [x, y, a] of [[25, 1900, Math.PI], [W.W - 25, 1900, 0], [2600, 25, -Math.PI / 2], [2600, W.H - 25, Math.PI / 2]]) {
      const v = window.__car('motorrad', x, y, a, 20); window.__hold(1, 2, () => { const f = window.__game.Game.focus(); if (f.x < 0 || f.y < 0 || f.x > W.W || f.y > W.H) out++; });
    }
    return { ok: out === 0, out };
  });
  await check('a hard hit throws the rider off velo and motorbike, unharmed', () => {
    const g = window.__game, W = g.World, res = {};
    const b = W.buildings.find(b => b.area > 600 && b.c !== 3);
    for (const type of ['velo', 'motorrad']) {
      let done = false;
      for (let k = 0; k < 24 && !done; k++) {
        const a = k / 24 * Math.PI * 2;
        let d = 40; while (d > 0 && W.insideBuilding(b.x - Math.cos(a) * d, b.y - Math.sin(a) * d) === null) d -= 1;
        const sx = b.x - Math.cos(a) * (d + 5), sy = b.y - Math.sin(a) * (d + 5);
        if (W.insideBuilding(sx, sy) || W.isWater(sx, sy)) continue;
        window.__car(type, sx, sy, a, type === 'velo' ? 9 : 18);
        window.__hold(1, 1);
        if (!g.Game.player.vehicle) done = true;
      }
      res[type] = done;
    }
    return { ok: res.velo && res.motorrad, ...res };
  });
  await check('velo, motorbike and tractor exist in town; Nusstorten are hidden', () => {
    const g = window.__game, n = {};
    for (const s of g.AI.slots) n[s.type] = (n[s.type] || 0) + 1;
    return { ok: n.velo > 10 && n.motorrad > 10 && n.traktor > 10 && g.Game.collectibles.length === 20, velo: n.velo, motorrad: n.motorrad, traktor: n.traktor };
  });
  await check('traffic flows in Chur (2 minutes at three places)', () => {
    const g = window.__game; g.AI.settings.traffic = 24; g.AI.settings.peds = 38;
    const out = {};
    for (const k of ['start', 'altstadt', 'kaserne']) {
      g.Game.reset(g.Places[k]); g.UI.resume();
      let samples = 0, stopped = 0;
      for (let s = 0; s < 120; s++) { g.advance(1); for (const v of g.Ent.vehicles) if (v.ai && v.ai.kind === 'traffic') { samples++; if (Math.hypot(v.vx, v.vy) < .3) stopped++; } }
      out[k] = +(100 * stopped / samples).toFixed(1);
    }
    return { ok: Object.values(out).every(p => p < 20), stoppedPct: out };
  });
  await check('progress is stored apart from Glarus', () => { const g = window.__game; g.Game.save.money = 5; g.Game.persist(); return { ok: !!localStorage.getItem('churfahrt-v1') && !localStorage.getItem('zigerkurier-v1') }; });
  await check('all Nusstorten unlock the golden bike; a tank finds a note at the door', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    g.Game.save.collected = g.Game.collectibles.map(c => c.id);
    g.Game.player.x = 1809; g.Game.player.y = 2440; g.advance(.3);
    const gold = g.Ent.vehicles.some(v => v.type.name === 'Goldenes Redaktionsvelo');
    g.Game.reset(); g.UI.resume();
    const t = g.Ent.makeVehicle('panzer', 1809, 2440, 0); t.keep = true; t.driver = true; g.Game.player.vehicle = t; g.advance(.1);
    const note = [...document.querySelectorAll('#popups div')].some(d => /Leserbriefe/.test(d.textContent));
    g.Game.save.collected = [];
    return { ok: gold && note, gold, note };
  });
  await check('line buses run to the timetable and keep moving', () => {
    const g = window.__game, T = g.Transit;
    const at = new Date(2026, 11, 1, 12, 10, 0);
    let now = at.getTime();
    T.setClock(() => new Date(now));
    g.AI.settings.traffic = 30; g.AI.settings.peds = 20;
    g.Game.reset(g.Places.bahnhof); g.UI.resume(); g.Game.teleport(g.Places.bahnhof.x, g.Places.bahnhof.y);
    const running = T.running().length, seen = new Set(), lines = new Set();
    let maxLive = 0, moved = 0;
    const start = new Map();
    for (let s = 0; s < 90; s++) {
      now += 1000; g.advance(1);
      maxLive = Math.max(maxLive, T.live.size);
      for (const [id, v] of T.live) {
        seen.add(id); lines.add(v.ai.line);
        if (!start.has(id)) start.set(id, [v.x, v.y]);
        else if (Math.hypot(v.x - start.get(id)[0], v.y - start.get(id)[1]) > 60) moved++;
      }
    }
    const lag = [...T.live.values()].map(v => Math.round(T.scheduled(v.ai.g, v.ai.since) - v.ai.d)).sort((a, b) => a - b);
    return { ok: running > 10 && maxLive >= 2 && moved > 0 && lines.size >= 2 && lag.length && lag[lag.length >> 1] < 60, running, maxLive, lines: [...lines], medianLagMetres: lag[lag.length >> 1] };
  });
  await check('the 2027 timetable takes over on 13 December', () => {
    const T = window.__game.Transit;
    const a = T.feedFor(new Date(2026, 11, 12, 12)).from, b = T.feedFor(new Date(2026, 11, 13, 12)).from;
    return { ok: a === '20251214' && b === '20261213', before: a, after: b };
  });
  await check('a stop shows the next departures', () => {
    const g = window.__game, T = g.Transit;
    T.setClock(() => new Date(2026, 11, 1, 12, 10, 0));
    const stop = T.stops().find(s => /Bahnhof/.test(s.name));
    g.Game.reset(); g.UI.resume(); g.Game.player.x = stop.x; g.Game.player.y = stop.y;
    const list = T.departures(stop.name);
    return { ok: list.length === 4 && list.every(d => d.line && d.to && d.wait >= -20) && list[0].wait <= list[3].wait, stop: stop.name, first: list.slice(0, 2).map(d => d.time + ' ' + d.line + ' ' + d.to) };
  });
  await check('ride along: board at a stop, request a halt, get off; hijacking needs its own key', () => {
    const g = window.__game, T = g.Transit, me = g.Game.player;
    let now = new Date(2026, 11, 1, 12, 10, 0).getTime();
    T.setClock(() => new Date(now));
    const step = s => { now += s * 1000; g.advance(s); };
    g.AI.settings.traffic = 0; g.AI.settings.peds = 0;
    g.Game.reset(); g.UI.resume(); g.Game.teleport(g.Places.bahnhof.x, g.Places.bahnhof.y);
    const waitStop = () => {
      for (let i = 0; i < 600; i++) {
        step(.5);
        const v = [...T.live.values()].find(v => v.ai && v.ai.dwell > 2 && v.ai.at < v.ai.g.at.length - 2);
        if (v) return v;
      }
    };
    const beside = v => { me.x = v.x - Math.sin(v.a) * 2.4; me.y = v.y + Math.cos(v.a) * 2.4; };
    let bus = waitStop();
    if (!bus) return { ok: false, why: 'no bus halted' };
    beside(bus); g.Game.enterExit();
    const aboard = me.ride === bus && g.Game.stars() === 0 && !me.vehicle;
    const from = [bus.x, bus.y], first = bus.ai.at;
    for (let i = 0; i < 40 && bus.ai.dwell > 0; i++) step(.5);
    for (let i = 0; i < 6; i++) step(.5);
    g.Game.enterExit(); // request the next halt while under way (or leave if already standing)
    let t = 0;
    while (me.ride && t < 400) { step(.5); t++; }
    const rode = Math.hypot(me.x - from[0], me.y - from[1]);
    const off = !me.ride && !g.World.insideBuilding(me.x, me.y);
    bus = waitStop(); beside(bus); g.Game.hijack();
    const taken = me.vehicle === bus && !bus.ai && g.Game.stars() >= 1;
    return { ok: aboard && off && rode > 40 && taken, aboard, off, metres: Math.round(rode), firstStop: first, hijacked: taken };
  });
  // the board opens on a click on the sign only
  await page.evaluate(() => {
    const g = window.__game; g.Transit.setClock(() => new Date(2026, 11, 1, 12, 10, 0)); g.Game.reset(); g.UI.resume();
    const s = g.Transit.stops().find(s => /Bahnhofplatz/.test(s.name)); g.Game.teleport(s.x, s.y); g.Game.player.x = s.x + 3; g.Game.player.y = s.y + 2; g.advance(1);
    window.__stop = s; window.__manual = false;
  });
  await page.waitForTimeout(1500);
  const sign = await page.evaluate(() => { const g = window.__game, c = g.Render.cam, s = window.__stop; return { x: (s.x - c.x) * c.s + g.Render.vw / 2, y: (s.y - c.y) * c.s + g.Render.vh / 2 }; });
  const shown = () => page.evaluate(() => !document.getElementById('board').hidden);
  const before = await shown();
  await page.mouse.click(sign.x, sign.y); await page.waitForTimeout(300);
  const opened = await shown();
  await page.click('#boardclose'); await page.waitForTimeout(300);
  const closed = !(await shown());
  await page.mouse.click(sign.x, sign.y); await page.waitForTimeout(200);
  await page.mouse.click(sign.x, sign.y); await page.waitForTimeout(200);
  const toggled = !(await shown());
  const okBoard = !before && opened && closed && toggled;
  if (!okBoard) failed++;
  console.log(okBoard ? 'PASS' : 'FAIL', 'departure board only after clicking the stop sign', JSON.stringify({ before, opened, closed, toggled }));
  await page.evaluate(() => { window.__manual = true; });
  // full screen needs a real click
  await page.evaluate(() => { const g = window.__game; g.Game.reset(); g.UI.resume(); window.__manual = false; });
  await page.click('#fsbtn'); await page.waitForTimeout(500);
  await check('full screen switches on', () => ({ ok: !!document.fullscreenElement }));
  await page.keyboard.press('KeyV'); await page.waitForTimeout(500);
  await check('and off again with V', () => ({ ok: !document.fullscreenElement }));
  await page.evaluate(() => localStorage.clear());
  console.log(errors.length ? 'PAGE ERRORS ' + errors.slice(0, 5).join('\n') : 'no page errors');
  console.log(failed ? `${failed} failed` : 'all passed');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
