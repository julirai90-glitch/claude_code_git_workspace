// Edge cases: river, map border, train, high speed into walls, very long frame gaps.
const { open } = require('./lib');
(async () => {
  const { browser, page, errors } = await open('desktop');
  await page.evaluate(() => { window.__manual = true; });
  let failed = 0;
  const check = async (name, fn) => {
    const r = await page.evaluate(fn);
    if (!r.ok) failed++;
    console.log(r.ok ? 'PASS' : 'FAIL', name, JSON.stringify(r));
  };
  await page.evaluate(() => {
    const g = window.__game;
    // put a sports car somewhere and hold the throttle
    window.__ram = (x, y, a, seconds) => {
      g.Game.reset(); g.UI.resume();
      g.AI.settings.traffic = 0; g.AI.settings.peds = 0; g.Ent.clear();
      const v = g.Ent.makeVehicle('sport', x, y, a, '#c00');
      g.Game.player.vehicle = v; v.driver = true; v.keep = true; v.hp = 1e9;
      v.vx = Math.cos(a) * 30; v.vy = Math.sin(a) * 30;
      const old = g.Input.car; g.Input.car = () => ({ thr: 1, steer: 0, hand: false });
      const trace = [];
      for (let t = 0; t < seconds * 10; t++) { g.advance(.1); trace.push([v.x, v.y]); }
      g.Input.car = old;
      return { v, trace };
    };
  });
  await check('the Linth stops cars (20 places along the river)', () => {
    const g = window.__game, W = g.World;
    const pts = [];
    for (const w of W.water.filter(w => w.n === 'Linth')) for (let i = 0; i + 2 < w.p.length; i += 8) {
      const dx = w.p[i + 2] - w.p[i], dy = w.p[i + 3] - w.p[i + 1], l = Math.hypot(dx, dy) || 1;
      const mx = w.p[i], my = w.p[i + 1], sx = mx - dy / l * 22, sy = my + dx / l * 22;
      const inMap = (x, y) => x > 30 && y > 30 && x < W.W - 30 && y < W.H - 30;
      if (inMap(mx, my) && inMap(sx, sy) && !W.insideBuilding(sx, sy) && !W.isWater(sx, sy) && !W.roadAt(mx, my, 14)) pts.push([sx, sy, Math.atan2(my - sy, mx - sx), mx, my]);
    }
    let crossed = 0;
    const where = [];
    const use = pts.filter((p, i) => i % Math.max(1, Math.floor(pts.length / 20)) === 0).slice(0, 20);
    for (const [x, y, a, mx, my] of use) {
      const { trace } = window.__ram(x, y, a, 3);
      // signed distance along the ram direction: past the far bank means the river was crossed
      if (trace.some(([px, py]) => (px - mx) * Math.cos(a) + (py - my) * Math.sin(a) > 10)) { crossed++; where.push([Math.round(mx), Math.round(my), +a.toFixed(2), Math.round(x), Math.round(y)]); }
    }
    return { ok: use.length >= 10 && crossed === 0, tried: use.length, crossed, where };
  });
  await check('railway tracks stop cars away from crossings; level crossings let them through', () => {
    const g = window.__game, W = g.World;
    const pts = [];
    for (const r of W.rails.filter(r => r.main && !r.f)) for (let i = 0; i + 2 < r.p.length; i += 6) {
      const dx = r.p[i + 2] - r.p[i], dy = r.p[i + 3] - r.p[i + 1], l = Math.hypot(dx, dy) || 1;
      const mx = r.p[i] + dx / 2, my = r.p[i + 1] + dy / 2, sx = mx - dy / l * 12, sy = my + dx / l * 12;
      const ok = (x, y) => x > 30 && y > 30 && x < W.W - 30 && y < W.H - 30 && !W.insideBuilding(x, y) && !W.isWater(x, y);
      if (ok(mx, my) && ok(sx, sy) && !W.roadAt(mx, my, 10)) pts.push([sx, sy, Math.atan2(my - sy, mx - sx), mx, my]);
    }
    const use = pts.filter((p, i) => i % Math.max(1, Math.floor(pts.length / 15)) === 0).slice(0, 15);
    let crossed = 0;
    for (const [x, y, a, mx, my] of use) {
      const { trace } = window.__ram(x, y, a, 3);
      if (trace.some(([px, py]) => (px - mx) * Math.cos(a) + (py - my) * Math.sin(a) > 6)) crossed++;
    }
    // a level crossing: drive along the road over it
    let through = 0, tried = 0;
    for (const [cx, cy] of W.crossings.slice(0, 4)) {
      const on = W.roadAt(cx, cy, 2);
      if (!on || on.s.r.k > 4) continue;
      const s = on.s, l = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, a = Math.atan2(s.by - s.ay, s.bx - s.ax);
      tried++;
      const { trace } = window.__ram(cx - Math.cos(a) * 15, cy - Math.sin(a) * 15, a, 3);
      if (trace.some(([px, py]) => (px - cx) * Math.cos(a) + (py - cy) * Math.sin(a) > 6)) through++;
    }
    return { ok: use.length >= 5 && crossed === 0 && (tried === 0 || through > 0), tried: use.length, crossed, crossings: tried, through };
  });
  await check('Landsgemeinde benches stop cars only while they are set up', () => {
    const g = window.__game, R = TOWN.ring;
    if (!R) return { ok: true, skipped: true };
    const through = story => { g.Game.save.story = story; const { trace } = window.__ram(R.x + 3, R.y - 40, Math.PI / 2, 3); return trace.some(([, py]) => py > R.y); };
    const up = through(6), down = through(0);
    g.Game.save.story = 0;
    return { ok: !up && down, blockedWhenUp: !up, openWhenDown: down };
  });
  await check('map border holds on all four sides', () => {
    const W = window.__game.World;
    let out = 0;
    for (const [x, y, a] of [[20, 2900, Math.PI], [W.W - 20, 2900, 0], [1800, 20, -Math.PI / 2], [1800, W.H - 20, Math.PI / 2]]) {
      const { trace } = window.__ram(x, y, a, 3);
      if (trace.some(([px, py]) => px < 0 || py < 0 || px > W.W || py > W.H)) out++;
    }
    return { ok: out === 0, out };
  });
  await check('fast cars do not tunnel through houses (200 rams)', () => {
    const g = window.__game, W = g.World;
    let inside = 0, tried = 0;
    const big = W.buildings.filter(b => b.c !== 3 && b.area > 150);
    for (let i = 0; tried < 200 && i < big.length; i += 7) {
      const b = big[i], a = (i % 12) / 12 * Math.PI * 2;
      const x = b.x - Math.cos(a) * 30, y = b.y - Math.sin(a) * 30;
      if (W.insideBuilding(x, y) || W.isWater(x, y)) continue;
      tried++;
      const { trace } = window.__ram(x, y, a, 1.6);
      if (trace.some(([px, py]) => W.insideBuilding(px, py) && !W.roadAt(px, py, 0))) inside++;
    }
    return { ok: inside <= 2, tried, inside };
  });
  await check('the train runs, turns round and shoves cars aside', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    const T = g.Ent.train, start = T.st.s;
    let maxCars = 0, dirs = new Set();
    for (let t = 0; t < 900; t++) { T.update(.5); maxCars = Math.max(maxCars, T.st.cars.length); dirs.add(T.st.dir); }
    for (let i = 0; i < 4000 && !(T.st.cars.length === 4 && T.st.speed > 10); i++) T.update(.2);
    const c = T.st.cars[0];
    const v = g.Game.spawnNear({ x: c.x, y: c.y }, 'klein', '#c00', '');
    g.Game.player.vehicle = v; v.x = c.x + Math.cos(c.a) * 3 * T.st.dir; v.y = c.y + Math.sin(c.a) * 3 * T.st.dir; v.vx = v.vy = 0;
    const hp = v.hp; g.advance(.6);
    return { ok: maxCars === 4 && dirs.size === 2 && v.hp < hp, lineKm: +(T.st.length / 1000).toFixed(1), maxCars, damage: Math.round(hp - v.hp) };
  });
  await check('a long pause between frames does not break physics', () => {
    const g = window.__game; g.Game.reset(); g.UI.resume();
    const v = g.Game.spawnNear('rathaus', 'sport', '#c00', ''); g.Game.player.vehicle = v; v.vx = 40;
    g.Game.update(.1, g.Input);
    return { ok: Number.isFinite(v.x + v.y) && !g.World.insideBuilding(v.x, v.y), x: Math.round(v.x) };
  });
  console.log(errors.length ? 'PAGE ERRORS ' + errors.slice(0, 5).join('\n') : 'no page errors');
  console.log(failed ? `${failed} failed` : 'all passed');
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})();
