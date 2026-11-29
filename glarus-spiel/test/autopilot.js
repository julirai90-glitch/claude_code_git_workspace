// Injected into the page: drives the player's car along the in-game GPS route.
(() => {
  const g = window.__game;
  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const st = { stuck: 0, back: 0, cruise: 16, impacts: 0, reversals: 0 };
  g.Input.car = v => {
    if (window.__still) return { thr: 0, steer: 0, hand: true };
    // route[0] is the car itself: steer along the road points, not from the car straight across corners
    const full = g.Game.S.route;
    let route = full && full.length > 2 ? full.slice(1) : full;
    // start the line at the point of the current road below the car, so the first stretch is followed too
    const on = route && g.World.roadAt(v.x, v.y, 4);
    if (on) {
      const s = on.s, dx = s.bx - s.ax, dy = s.by - s.ay;
      const t = Math.max(0, Math.min(1, ((v.x - s.ax) * dx + (v.y - s.ay) * dy) / (dx * dx + dy * dy || 1)));
      const p = [s.ax + dx * t, s.ay + dy * t];
      if (Math.hypot(p[0] - route[0][0], p[1] - route[0][1]) > 8) route = [p, ...route];
    }
    const sp = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a);
    const job = g.Game.S.job;
    if (job && job.step && job.step.k === 'escape') {
      const w = g.Game.garages.find(w => Math.hypot(w.x - v.x, w.y - v.y) < 22 && g.World.lineOfSight(v.x, v.y, w.x, w.y));
      if (w) {
        const d = Math.hypot(w.x - v.x, w.y - v.y), a = Math.atan2(w.y - v.y, w.x - v.x), s = d < 3 ? 0 : Math.min(12, d);
        v.a = a; v.vx = Math.cos(a) * s; v.vy = Math.sin(a) * s;
        return { thr: 0, steer: 0, hand: false };
      }
    }
    if (st.back > 0) { st.back -= 1 / 60; return { thr: -1, steer: st.turn, hand: false }; }
    if (!route || route.length < 2) return { thr: 0, steer: 0, hand: true };
    // closest route segment, then look ahead from there
    let bi = 0, bd = 1e9, bt = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const [ax, ay] = route[i], [bx, by] = route[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((v.x - ax) * dx + (v.y - ay) * dy) / l));
      const d = Math.hypot(ax + dx * t - v.x, ay + dy * t - v.y);
      if (d < bd) { bd = d; bi = i; bt = t; }
    }
    let look = 3.5 + Math.abs(sp) * .32, px = v.x, py = v.y, tx, ty, bend = 0;
    if (bd < 9) { // pure pursuit: measure the look-ahead from the closest point on the line, which pulls the car back onto it
      const [ax, ay] = route[bi], [bx, by] = route[bi + 1];
      px = ax + (bx - ax) * bt; py = ay + (by - ay) * bt;
    }
    // not yet past the start of the closest segment: drive to that point first instead of cutting the corner
    const first = bt < .02 && Math.hypot(route[bi][0] - v.x, route[bi][1] - v.y) > 4 ? bi : bi + 1;
    for (let i = first; i < route.length; i++) {
      [tx, ty] = route[i];
      const d = Math.hypot(tx - px, ty - py);
      if (d >= look) { tx = px + (tx - px) * look / d; ty = py + (ty - py) * look / d; break; }
      look -= d; px = tx; py = ty;
    }
    for (let i = bi + 1, l = 0; i < route.length - 1 && l < 30; i++) {
      const [ax, ay] = route[i - 1], [bx, by] = route[i], [cx, cy] = route[i + 1];
      bend += Math.abs(angDiff(Math.atan2(by - ay, bx - ax), Math.atan2(cy - by, cx - bx)));
      l += Math.hypot(cx - bx, cy - by);
    }
    const diff = angDiff(v.a, Math.atan2(ty - v.y, tx - v.x));
    let want = st.cruise * Math.max(.32, 1 - bend * .42 - Math.abs(diff) * .5);
    const end = route[route.length - 1];
    if (Math.hypot(end[0] - v.x, end[1] - v.y) < 25) want = Math.min(want, 6);
    want = Math.min(want, v.type.max * .95); // no faster than the vehicle could go
    // Path following with the same grip model the traffic uses: the test checks mission logic and
    // time limits at a moderate pace, not driving skill.
    if (g.Game.S.job && g.Game.S.job.step && g.Game.S.job.step.k === 'race' && g.Game.S.job.count > 0) want = 0; // countdown
    // wedged against a wall: back off like a player would
    if (want > 1 && Math.hypot(v.vx, v.vy) < 1) st.stuck += 1 / 60; else st.stuck = 0;
    if (st.stuck > 1.5) { st.stuck = 0; st.back = 1; st.turn = diff > 0 ? -1 : 1; st.reversals++;
      const where = [Math.round(v.x), Math.round(v.y)];
      st.wedges = (st.wedges || []).filter(w => Math.hypot(w[0] - where[0], w[1] - where[1]) < 8).concat([where]);
      if (st.wedges.length > 3) {
        (st.rescued = st.rescued || []).push(where);
        const n = g.World.nodes[g.World.nearestNode(tx, ty, n => Math.hypot(n.x - v.x, n.y - v.y) > 15)];
        v.x = n.x; v.y = n.y; v.vx = v.vy = 0; st.wedges = []; g.Game.S.routeTimer = 0; st.back = 0;
      } }
    let s = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a);
    s = Math.max(0, s) + Math.max(-22 / 60, Math.min((v.type.acc * .65 + 2.4) / 60, want - Math.max(0, s)));
    const rate = v.type.turn * 1.3 * Math.max(.35, Math.min(1, s / 5)) / 60;
    v.a += Math.max(-rate, Math.min(rate, diff));
    v.vx = Math.cos(v.a) * s; v.vy = Math.sin(v.a) * s;
    return { thr: 0, steer: 0, hand: false };
  };
  window.__ap = st;
  function Ent_near(v) {
    const o = g.Ent.vehicles.filter(o => o !== v && Math.hypot(o.x - v.x, o.y - v.y) < 6).map(o => o.type.id + (o.ai ? '*' : ''));
    const r = g.World.roadAt(v.x, v.y, 6);
    return o.join('+') + ' road:' + (r ? r.s.r.k + '/' + r.d.toFixed(1) : '-') + (g.World.insideBuilding(v.x, v.y) ? ' IN-BUILDING' : '') + ' surf:' + v.surf;
  }
  // Plays the current job until it ends; enters mission cars when asked.
  window.__play = (maxSeconds, quiet = true) => {
    const log = [];
    let t = 0, lastStep = -2, enterWait = 0;
    while (t < maxSeconds && g.Game.S.job) {
      const job = g.Game.S.job;
      if (job.i !== lastStep) { lastStep = job.i; log.push(`step ${job.i} t=${t.toFixed(0)} clock=${job.clock ? job.clock.toFixed(0) : '-'}`); }
      if (job.step && job.step.k === 'enter' && g.Game.player.vehicle !== job.car) {
        if (g.Game.player.vehicle) { g.Game.player.vehicle.vx = g.Game.player.vehicle.vy = 0; g.Game.enterExit(); }
        const c = job.car;
        g.Game.player.x = c.x + Math.sin(c.a) * 2; g.Game.player.y = c.y - Math.cos(c.a) * 2;
        g.Game.enterExit();
      }
      if (!g.Game.player.vehicle && job.step && job.step.k !== 'enter') {
        // take a car (as a player would)
        const v = g.Game.spawnNear({ x: g.Game.player.x, y: g.Game.player.y }, 'limo', '#888888', '');
        g.Game.player.x = v.x + Math.sin(v.a) * 2; g.Game.player.y = v.y - Math.cos(v.a) * 2; g.Game.enterExit();
      }
      if (g.UI.mode === 'dialog') break;
      // photo: stand still on the spot; follow: stay a good distance behind the tank
      const car = g.Game.player.vehicle;
      if (job.step && job.step.k === 'photo' && car && Math.hypot(job.stepTarget.x - car.x, job.stepTarget.y - car.y) < 8) { car.vx = car.vy = 0; window.__still = true; } else window.__still = false;
      if (job.step && job.step.k === 'follow' && car) {
        const t = job.rivals[0], trail = window.__trail || (window.__trail = []);
        trail.push([t.x, t.y, t.a]);
        let back = trail[0];
        for (let i = trail.length - 1; i >= 0; i--) if (Math.hypot(trail[i][0] - t.x, trail[i][1] - t.y) > 26) { back = trail[i]; break; }
        if (Math.hypot(back[0] - t.x, back[1] - t.y) < 26) back = [t.x - Math.cos(t.a) * 28, t.y - Math.sin(t.a) * 28, t.a];
        car.x = back[0]; car.y = back[1]; car.a = back[2]; car.vx = car.vy = 0; window.__still = true;
      }
      // while wanted, head for the nearest workshop
      if (job.step && job.step.k === 'escape') {
        const f = g.Game.focus();
        const w = g.Game.garages.slice().sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
        if (!g.Game.S.waypoint) { g.Game.S.waypoint = { x: w.x, y: w.y }; g.Game.S.routeTimer = 0; }
      }
      st.cruise = job.step && job.step.k === 'escape' ? 27 : st.cruise === 27 ? 16 : st.cruise; // flee briskly
      if (!(job.step && job.step.k === 'escape') && g.Game.S.waypoint) { g.Game.S.waypoint = null; g.Game.S.routeTimer = 0; }
      if (window.__calm) for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) {
        const v = g.Ent.vehicles[i]; // no parked cars in the way of the logic test
        if (!v.ai && !v.tag && v !== g.Game.player.vehicle) { if (v.slot) { v.slot.used = true; v.slot.v = null; } g.Ent.vehicles.splice(i, 1); }
      }
      if (window.__calm) { g.Game.S.heat = job.step && job.step.k === 'escape' ? g.Game.S.heat : 0; }
      g.advance(1); t += 1;
    }
    const job = g.Game.S.job;
    const box = document.querySelector('#modalbox');
    const title = box && !document.querySelector('#modal').hidden ? box.querySelector('h2').textContent + ' | ' + box.querySelector('p').textContent.slice(0, 90) : '';
    return { seconds: t, open: !!job, step: job ? job.i : null, title, reversals: st.reversals, log, stars: g.Game.stars(), heat: g.Game.S.heat,
      cargo: job ? job.cargo : null, pos: [Math.round(g.Game.focus().x), Math.round(g.Game.focus().y)], hp: g.Game.player.vehicle && Math.round(g.Game.player.vehicle.hp) };
  };
})();
