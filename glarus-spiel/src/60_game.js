// ---------- game state and rules ----------
const Game = (() => {
  const SAVE_KEY = TOWN.saveKey;
  const defaults = () => ({ money: 0, debt: 0, home: null, rentClock: 0, garage: [], story: 0, collected: [], best: {}, sound: true, radio: 1, ghost: null, deeds: {} });
  let save = defaults();
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* private mode / file:// */ }
  // towns linked by train share one wallet (money and open fines travel along)
  const WALLET = TOWN.wallet ? 'wallet-' + TOWN.wallet : null;
  if (WALLET) try { const w = JSON.parse(localStorage.getItem(WALLET) || 'null'); if (w) { save.money = w.money; save.debt = w.debt; } } catch { /* ignore */ }
  const persist = () => { try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    if (WALLET) localStorage.setItem(WALLET, JSON.stringify({ money: save.money, debt: save.debt || 0 }));
  } catch { /* ignore */ } };

  const player = { x: 0, y: 0, a: 0, vehicle: null, ride: null, down: 0, shirt: '#f2c230', hair: '#3a2414', step: 0, moving: false };
  const S = {
    running: false, paused: false, t: 0, heat: 0, evade: 0, bust: 0, policeTimer: 0, job: null, waypoint: null,
    route: null, routeTimer: 0, contact: false, chaseT: 0, boost: .35, boosting: false, combo: 0, comboT: 0, tod: 0, todTarget: null, freeClock: 0, drift: 0, driftT: 0, nearMiss: new Map(), hurtT: 0,
    stats: { jumps: 0 },
  };
  const stars = () => S.heat < 25 ? 0 : Math.min(5, Math.floor(S.heat / 25));

  // ----- hidden collectibles -----
  const collectibles = (() => {
    const q = rng(1388), out = [];
    const cand = World.nodes.filter(n => n.comp === World.mainComp && n.e.some(e => e.r.k >= 3) && !World.insideBuilding(n.x, n.y));
    let guard = 0;
    while (out.length < 20 && guard++ < 5000) {
      const n = cand[Math.floor(q() * cand.length)];
      if (out.every(o => dist(o.x, o.y, n.x, n.y) > (guard < 3000 ? 260 : 120))) out.push({ id: out.length, x: n.x, y: n.y });
    }
    return out;
  })();

  const garages = (() => {
    // the workshop sits where the station really is (beside the road), not on the nearest junction
    const spot = (x, y) => {
      if (World.insideBuilding(x, y) || World.isWater(x, y)) ({ x, y } = World.snap(x, y));
      // on a through road: move to the kerb side that is free
      const on = World.roadAt(x, y, 0);
      if (on && on.s.r.k <= 2) {
        const s = on.s, l = dist(s.ax, s.ay, s.bx, s.by) || 1, nx = -(s.by - s.ay) / l, ny = (s.bx - s.ax) / l, off = s.r.w / 2 + 3.5;
        for (const side of [1, -1]) {
          const px = x + nx * off * side, py = y + ny * off * side;
          if (!World.insideBuilding(px, py) && !World.isWater(px, py) && !World.roadAt(px, py, 0)) return { x: px, y: py };
        }
      }
      return { x, y };
    };
    const out = World.pois.filter(p => p.t === 'fuel').map(p => spot(p.x, p.y));
    for (const [x, y] of TOWN.extraGarages) out.push(spot(x, y));
    return out.filter((g, i) => out.findIndex(h => dist(g.x, g.y, h.x, h.y) < 60) === i);
  })();
  const policeStation = World.snap(...TOWN.police);

  // Two speed cameras on main roads near the centre (positions invented). Over 50 km/h: one star.
  const SPEED_LIMIT = 50;
  const radars = (() => {
    const c = Places.start, out = [];
    const cands = [];
    for (const r of World.roads) {
      if (r.k > 1) continue;
      for (let i = 0; i + 2 < r.p.length; i += 2) {
        const ax = r.p[i], ay = r.p[i + 1], bx = r.p[i + 2], by = r.p[i + 3], l = dist(ax, ay, bx, by);
        if (l < 25) continue;
        const mx = (ax + bx) / 2, my = (ay + by) / 2, d = dist(mx, my, c.x, c.y);
        if (d < 120 || d > 900) continue;
        cands.push({ mx, my, nx: -(by - ay) / l, ny: (bx - ax) / l, w: r.w, d });
      }
    }
    cands.sort((a, b) => a.d - b.d);
    for (const k of cands) {
      if (out.length >= 2) break;
      if (out.some(o => dist(o.rx, o.ry, k.mx, k.my) < 350)) continue;
      for (const side of [1, -1]) {
        const x = k.mx + k.nx * (k.w / 2 + 1.6) * side, y = k.my + k.ny * (k.w / 2 + 1.6) * side;
        if (World.insideBuilding(x, y) || World.isWater(x, y)) continue;
        out.push({ x, y, rx: k.mx, ry: k.my, last: -99 });
        break;
      }
    }
    return out;
  })();
  function checkRadars() {
    const v = player.vehicle;
    if (!v || (S.job && (S.job.type === 'tutorial' || S.job.type === 'service'))) return;
    const kmh = Math.round(Ent.speedOf(v) * 3.6);
    for (const r of radars) {
      if (kmh <= SPEED_LIMIT + 3 || S.t - r.last < 8 || dist(v.x, v.y, r.rx, r.ry) > 9) continue;
      r.last = S.t;
      UI.flash(); deed('radar');
      // the camera costs nothing directly: it puts the police on your trail (at least one star)
      crime(Math.max(5, 26 - S.heat), `geblitzt mit ${kmh} statt ${SPEED_LIMIT} km/h`);
    }
  }

  const focus = () => {
    const b = player.ride;
    if (b) return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, speed: Ent.speedOf(b), vehicle: null, riding: b };
    const v = player.vehicle;
    return v ? { x: v.x, y: v.y, vx: v.vx, vy: v.vy, speed: Ent.speedOf(v), vehicle: v }
      : { x: player.x, y: player.y, vx: 0, vy: 0, speed: 0, vehicle: null };
  };

  // what you have been up to (feeds the Extrablatt)
  function deed(name) { save.deeds = save.deeds || {}; save.deeds[name] = (save.deeds[name] || 0) + 1; persist(); }

  // Earnings pay off open fines first.
  function money(amount, why) {
    amount = Math.round(amount);
    let toDebt = 0;
    if (amount > 0 && save.debt > 0) { toDebt = Math.min(save.debt, amount); save.debt -= toDebt; }
    save.money = Math.max(0, save.money + amount - toDebt);
    if (why) UI.popup((amount >= 0 ? '+' : '−') + ' CHF ' + Math.abs(amount) + '  ' + why + (toDebt ? ` (CHF ${toDebt} an offene Bussen)` : ''), amount >= 0 ? '#8fe37a' : '#ff8a7a');
    persist();
  }
  // A bill: what you cannot pay is written up as an open fine.
  function pay(cost, why) {
    cost = Math.round(cost);
    const paid = Math.min(save.money, cost), rest = cost - paid;
    save.money -= paid;
    if (rest > 0) save.debt = (save.debt || 0) + rest;
    UI.popup(`− CHF ${cost}  ${why}` + (rest ? ` (CHF ${rest} angeschrieben)` : ''), '#ff8a7a');
    persist();
    return paid;
  }
  // purchases need cash on hand and no open fines
  function canBuy(price) {
    if (save.debt > 0) return 'Zuerst die offenen Bussen begleichen.';
    if (save.money < price) return `Dafür fehlen dir CHF ${price - save.money}.`;
    return '';
  }

  // ----- reset / start -----
  function reset(at = Places.start) {
    player.ride = null; S.stopRequested = false; owned.clear(); ownT = 0;
    Ent.clear(); AI.reset(); Transit.reset();
    S.heat = 0; S.evade = 0; S.bust = 0; S.atHouse = false; S.job = null; S.waypoint = null; S.gps = null; S.route = null; S.drift = 0; S.nearMiss.clear();
    S.boost = .35; S.combo = 0; S.todTarget = null; S.tod = 0; S.freeClock = 0;
    S.trainArmed = false; S.offerArmed = false;
    player.x = at.x; player.y = at.y; player.a = 0; player.vehicle = null; player.down = 0;
    UI.objective(''); UI.timer(null); UI.say(null); UI.clearHud();
    Render.cam.x = at.x; Render.cam.y = at.y;
    AI.populate(1, focus(), true);
    Transit.update(1, focus(), true);
  }

  function spawnNear(placeKey, type, colour, tag) {
    const p = Places[placeKey] || placeKey;
    const n = World.nodes[World.nearestNode(p.x, p.y)];
    const e = n.e.slice().sort((a, b) => a.r.k - b.r.k || b.len - a.len)[0];
    const to = World.nodes[e.to];
    const a = Math.atan2(to.y - n.y, to.x - n.x);
    const off = clamp(e.r.w / 4, .8, 2);
    let x = n.x - Math.sin(a) * off + Math.cos(a) * 2, y = n.y + Math.cos(a) * off + Math.sin(a) * 2;
    if (World.insideBuilding(x, y)) { x = n.x; y = n.y; }
    // make room
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
      const v = Ent.vehicles[i];
      if (v !== player.vehicle && dist(v.x, v.y, x, y) < 8) { if (v.slot) v.slot.v = null; Ent.vehicles.splice(i, 1); }
    }
    const v = Ent.makeVehicle(type, x, y, a, colour);
    v.keep = true; v.tag = tag;
    return v;
  }

  // ----- riding a line bus as a passenger -----
  const isLine = v => !!(v && v.ai && v.ai.kind === 'linie');
  const atStop = v => isLine(v) && v.ai.dwell > 0;
  function nearestLineBus(reach = 6) {
    let best = null, bd = reach;
    for (const v of Ent.vehicles) {
      if (!isLine(v) || v.dead) continue;
      const c = Math.cos(v.a), s = Math.sin(v.a);
      for (const o of v.offs) {
        const d = dist(player.x, player.y, v.x + c * o, v.y + s * o) - v.r;
        if (d < bd) { bd = d; best = v; }
      }
    }
    return best;
  }
  function board(bus) {
    player.ride = bus; bus.ai.ridden = true; S.stopRequested = false; S.waypoint = null;
    Sound.door();
    UI.popup(`Linie ${bus.ai.line} – gute Fahrt`, '#c8ff4a');
  }
  function leaveBus(quiet) {
    const bus = player.ride;
    if (!bus) return;
    player.ride = null; S.stopRequested = false;
    if (bus.ai) bus.ai.ridden = false;
    // step out on the pavement side (right of the driving direction)
    let x = bus.x, y = bus.y;
    for (const d of [3, 4.5, -3, -4.5, 1.8]) {
      const px = bus.x - Math.sin(bus.a) * d, py = bus.y + Math.cos(bus.a) * d;
      if (!World.insideBuilding(px, py) && !World.isWater(px, py)) { x = px; y = py; break; }
    }
    player.x = x; player.y = y; player.a = bus.a;
    if (!quiet) Sound.door();
  }
  function updateRide() {
    const bus = player.ride;
    if (!bus) return;
    if (!isLine(bus) || bus.dead || !Ent.vehicles.includes(bus)) return leaveBus();
    player.x = bus.x; player.y = bus.y;
    const ai = bus.ai, last = ai.at === ai.g.at.length - 1 || ai.done;
    if (last) { UI.popup(`Endstation auf dieser Karte: ${ai.g.names[ai.g.names.length - 1]}`, '#c8ff4a'); leaveBus(); }
    else if (S.stopRequested && atStop(bus)) leaveBus();
  }
  // Taking over a bus is a separate, deliberate action.
  function hijack() {
    if (player.ride) { const bus = player.ride; leaveBus(true); player.x = bus.x - Math.sin(bus.a) * 2.4; player.y = bus.y + Math.cos(bus.a) * 2.4; }
    if (!player.vehicle && nearestLineBus()) enterExit(true);
  }

  // ----- getting in and out -----
  function nearestCar() {
    let best = null, bd = 2.6;
    for (const v of Ent.vehicles) {
      if (v.dead || (v.ai && v.ai.kind === 'rival')) continue;
      const c = Math.cos(v.a), s = Math.sin(v.a);
      for (const o of v.offs) {
        const d = dist(player.x, player.y, v.x + c * o, v.y + s * o) - v.r;
        if (d < bd) { bd = d; best = v; }
      }
    }
    return best;
  }

  function enterExit(force) {
    if (player.ride) {
      if (atStop(player.ride) || Ent.speedOf(player.ride) < .4) leaveBus();
      else if (!S.stopRequested) { S.stopRequested = true; Sound.blip(); UI.popup('Halt verlangt', '#c8ff4a'); }
      return;
    }
    const v = player.vehicle;
    if (v) {
      if (Ent.speedOf(v) > 9) { UI.popup('Zu schnell zum Aussteigen', '#ffd35a'); return; }
      const sx = Math.sin(v.a), sy = -Math.cos(v.a), d = v.type.wid / 2 + .8; // driver side is left
      let x = v.x + sx * d, y = v.y + sy * d;
      if (World.insideBuilding(x, y) || World.isWater(x, y)) { x = v.x - sx * d; y = v.y - sy * d; }
      if (World.insideBuilding(x, y)) { x = v.x; y = v.y; }
      player.x = x; player.y = y; player.a = v.a; player.vehicle = null;
      v.driver = false; v.keep = !!v.tag;
      Sound.door();
      return;
    }
    if (player.down > 0) return;
    let c = force === true ? nearestLineBus() : nearestCar();
    // a bus standing at a stop can be reached from a little further away
    if (force !== true && !c) { const b = nearestLineBus(5); if (atStop(b)) c = b; }
    if (!c) return;
    if (isLine(c) && force !== true) {
      if (atStop(c) || Ent.speedOf(c) < .4) board(c);
      else UI.popup('Zusteigen geht, wenn der Bus hält', '#c8ff4a');
      return;
    }
    if (c.type.tank) { crime(140, 'Panzer entwendet'); UI.popup('Grossfahndung!', '#ff8a7a'); deed('tank'); }
    else if (c.ai) deed('carjack');
    if (c.type.bike) c.rider = player.shirt;
    if (c.ai && c.ai.kind === 'linie') UI.popup(`Linie ${c.ai.line} übernommen`, '#c8ff4a');
    if (c.ai) {
      const out = Ent.makePed(c.x + Math.sin(c.a) * 2, c.y - Math.cos(c.a) * 2);
      out.a = c.a - Math.PI / 2; out.jumpT = .5; out.jx = Math.sin(c.a) * 4; out.jy = -Math.cos(c.a) * 4;
      const n = World.nearestNode(out.x, out.y); out.from = n; out.to = (World.nodes[n].e[0] || {}).to ?? n;
      crime(c.type.id === 'polizei' ? 55 : 27, c.type.id === 'polizei' ? 'Polizeiauto entwendet' : c.type.bike ? c.type.name + ' entwendet' : 'Auto entwendet');
      UI.popup(pick(['«He! Das ist meins!»', '«Gopf! Mein Auto!»', '«Das melde ich!»']), '#fff');
    }
    c.ai = null; c.siren = false; c.driver = true; c.keep = true;
    if (c.slot) { c.slot.used = true; c.slot.v = null; c.slot = null; }
    for (const o of Ent.vehicles) if (o !== c && !o.tag && o.keep && !o.ai) o.keep = false;
    player.vehicle = c;
    Sound.door();
    UI.carName(c.type.name);
  }

  // ----- wanted level -----
  const isPatrol = v => v.type.id === 'polizei' && v.ai && v.ai.kind === 'traffic' && !v.dead;
  function witnessed() {
    const f = focus();
    return Ent.vehicles.some(v => isPatrol(v) && dist(v.x, v.y, f.x, f.y) < 60 && World.lineOfSight(v.x, v.y, f.x, f.y));
  }
  // a new chase: the first car sets off at once, and escaping only counts after contact
  function startChase(delay) { S.policeTimer = delay; S.contact = false; S.chaseT = 0; S.evade = 0; S.lastSeen = null; }

  function crime(points, label) {
    if (S.job && (S.job.type === 'tutorial' || S.job.type === 'service')) return;
    const before = stars();
    if (!before && witnessed()) points = Math.max(points, 27 - S.heat);
    S.heat = Math.min(140, S.heat + points);
    S.evade = 0; S.lastSeen = null;
    if (!before && stars()) startChase(.4);
    if (stars() > before) {
      UI.popup('Fahndung: ' + label, '#ff8a7a'); Sound.alarm();
      if (!S.wantedExplained && !(player.vehicle && player.vehicle.type.tank) && label !== 'Panzer entwendet') { S.wantedExplained = true; UI.popup('Abhängen – oder in eine blaue Werkstatt', '#9fd6ff'); }
    }
  }

  const officers = [], trail = [];
  function updatePolice(dt) {
    const f = focus(), n = stars();
    const cops = Ent.vehicles.filter(v => v.ai && v.ai.kind === 'police' && !v.dead);
    if (n > 0) for (const v of Ent.vehicles) {
      if (cops.length >= Math.min(4, n)) break;
      if (isPatrol(v) && dist(v.x, v.y, f.x, f.y) < 110) { AI.attachPolice(v); cops.push(v); }
    }
    if (n === 0 || player.vehicle || player.ride) { officers.length = 0; trail.length = 0; }
    if (n === 0) {
      S.evade = 0; S.bust = 0;
      if (S.heat > 0) S.heat = Math.max(0, S.heat - .6 * dt);
    } else if ((S.policeTimer -= dt) <= 0 && cops.length < Math.min(4, n)) {
      S.policeTimer = 2.6 - n * .3;
      const ring = World.nodeGrid.query(f.x - 180, f.y - 180, f.x + 180, f.y + 180, [])
        .filter(nd => World.isTrafficNode(nd) && !AI.onScreen(nd.x, nd.y, 3) && dist(nd.x, nd.y, f.x, f.y) > 45);
      let around = ring.filter(nd => dist(nd.x, nd.y, f.x, f.y) < 110);
      // from two stars on, new cars come from the front
      if (f.speed > 6 && n >= (S.job && S.job.step && S.job.step.k === 'escape' ? 3 : 2)) { const ahead = around.filter(nd => (nd.x - f.x) * f.vx + (nd.y - f.y) * f.vy > 0); if (ahead.length) around = ahead; }
      if (!around.length) around = ring.filter(nd => dist(nd.x, nd.y, f.x, f.y) < 180);
      if (around.length) {
        // of a few candidates take the one with the shortest drive
        const nd = Array.from({ length: Math.min(6, around.length) }, () => pick(around))
          .map(c => [World.driveDistance(c.x, c.y, f.x, f.y), c]).sort((a, b) => a[0] - b[0])[0][1];
        const v = Ent.makeVehicle('polizei', nd.x, nd.y, Math.atan2(f.y - nd.y, f.x - nd.x));
        AI.attachPolice(v);
      }
    }
    if (n === 0) return;
    let seen = false, caught = false;
    for (const v of cops) {
      const d = dist(v.x, v.y, f.x, f.y);
      if (d < 30 || (d < 85 && World.lineOfSight(v.x, v.y, f.x, f.y))) seen = true;
      if (!player.ride && !(player.vehicle && player.vehicle.type.tank) && f.speed < (player.vehicle && !(S.job && S.job.step && S.job.step.k === 'escape') ? 4.5 : 2.5) && d < (player.vehicle ? (v.type.len + player.vehicle.type.len) / 2 + 1.4 : 3.6)) caught = true;
    }
    // on foot: officers get out and run after you (a little faster than a sprint), also across meadows
    if (!player.vehicle && !player.ride) {
      // your footsteps: officers who cannot see you follow the way you took
      const last = trail[trail.length - 1];
      if (!last || dist(last.x, last.y, f.x, f.y) > 1.5) { trail.push({ x: f.x, y: f.y }); if (trail.length > 300) { trail.shift(); for (const o of officers) o.ti = Math.max(0, (o.ti || 0) - 1); } }
      for (const v of cops) if (officers.length < Math.min(3, n) && dist(v.x, v.y, f.x, f.y) < 45 && !officers.some(o => o.car === v))
        officers.push({ car: v, ...[1, -1].map(s => ({ x: v.x + Math.cos(v.a + Math.PI / 2) * 1.6 * s, y: v.y + Math.sin(v.a + Math.PI / 2) * 1.6 * s })).find(q => !World.insideBuilding(q.x, q.y) && !World.isWater(q.x, q.y)) || { x: v.x, y: v.y }, a: 0, stuck: 0, shirt: '#1f3f8f', hair: '#111', step: 0, moving: true, down: 0 });
      for (let i = officers.length - 1; i >= 0; i--) {
        const o = officers[i], d = dist(o.x, o.y, f.x, f.y);
        if (d > 140) { officers.splice(i, 1); continue; }
        if (d < 85 && World.lineOfSight(o.x, o.y, f.x, f.y)) seen = true;
        if (o.ti === undefined) { let bi = 0, bd = 1e9; trail.forEach((p, k) => { const e = dist(p.x, p.y, o.x, o.y); if (e < bd) { bd = e; bi = k; } }); o.ti = bi; }
        let tx = f.x, ty = f.y;
        if (!World.lineOfSight(o.x, o.y, f.x, f.y) && trail[o.ti]) {
          while (o.ti < trail.length - 1 && dist(o.x, o.y, trail[o.ti].x, trail[o.ti].y) < 1.2) o.ti++;
          tx = trail[o.ti].x; ty = trail[o.ti].y;
        } else o.ti = trail.length - 1;
        const a = Math.atan2(ty - o.y, tx - o.x), sp = 6.4 * dt;
        let moved = false;
        for (const t of [0, .7, -.7, 1.4, -1.4]) { // step around buildings
          const nx = o.x + Math.cos(a + t) * sp, ny = o.y + Math.sin(a + t) * sp;
          if (!World.insideBuilding(nx, ny) && !World.isWater(nx, ny)) { o.x = nx; o.y = ny; o.a = a + t; moved = true; break; }
        }
        // wedged in a corner for a moment: squeeze through rather than give up
        o.stuck = moved ? 0 : o.stuck + dt;
        if (o.stuck > .6) { o.x += Math.cos(a) * sp; o.y += Math.sin(a) * sp; o.a = a; }
        o.step += sp * 2.6;
        if (d < 1.3) caught = true;
      }
    }
    S.bust = caught ? S.bust + dt : Math.max(0, S.bust - dt * 2);
    if (S.bust > 2.6) return busted();
    // Waiting near the spot where you were last seen counts far less than getting away from it.
    if (seen || !S.lastSeen) S.lastSeen = { x: f.x, y: f.y };
    const away = dist(f.x, f.y, S.lastSeen.x, S.lastSeen.y) > 45;
    S.chaseT += dt;
    if (cops.some(v => dist(v.x, v.y, f.x, f.y) < 35)) S.contact = true;
    S.evade = seen || !(S.contact || S.chaseT > 35) ? 0 : S.evade + dt * (away ? 1 : .3);
    if (S.evade > 15 + n * 3) {
      S.heat = 0; S.evade = 0;
      money(40 * n, 'Abgehängt!'); Sound.success();
      for (const v of cops) v.siren = false;
    }
  }

  // CHF 1000 in open fines: game over. Money, flat and vehicles are gone; story and finds stay.
  const DEBT_LIMIT = 1000;
  function gameOver() {
    if (S.job) endJob(false, null, true);
    S.heat = 0; S.bust = 0;
    if (player.vehicle) { player.vehicle.keep = false; player.vehicle = null; }
    save.money = 0; save.debt = 0; save.home = null; save.garage = []; save.rentClock = 0;
    clearOwned(); persist(); Sound.fail();
    UI.dialog('Game over', `Die offenen Bussen haben CHF ${DEBT_LIMIT} erreicht. Konto, Wohnung und Fahrzeuge sind weg. Aufträge und gefundene ${TOWN.collect.name} bleiben.`,
      [{ label: 'Neu anfangen', fn: () => { reset(); UI.title(); } }]);
  }
  function busted() {
    deed('busted');
    const fine = 100 * stars();
    const had = !!S.job;
    const retry = S.job && S.job.type === 'story' ? S.job.index : null;
    if (had) endJob(false, null, true);
    S.heat = 0; S.bust = 0;
    if (player.vehicle) { player.vehicle.keep = false; player.vehicle.tag = ''; player.vehicle = null; }
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) if (Ent.vehicles[i].ai && Ent.vehicles[i].ai.kind === 'police') Ent.vehicles.splice(i, 1);
    player.x = policeStation.x; player.y = policeStation.y;
    Render.cam.x = player.x; Render.cam.y = player.y;
    const lost = had ? ' Der Auftrag ist geplatzt.' : '';
    const h = home();
    if (h) { player.x = h.door.x; player.y = h.door.y; Render.cam.x = player.x; Render.cam.y = player.y; }
    if (save.money >= fine) {
      pay(fine, 'Busse');
      return UI.dialog('Erwischt!', `Die Polizei bringt dich ${h ? 'nach Hause' : 'zum Posten'}. Busse: CHF ${fine}, bezahlt.` + lost,
        retry === null ? [{ label: 'Weiter' }] : [{ label: 'Auftrag nochmal', fn: () => { UI.resume(); startStory(retry); } }, { label: 'Frei herumfahren' }]);
    }
    // not enough cash: you choose
    UI.dialog('Erwischt!', `Die Polizei bringt dich ${h ? 'nach Hause' : 'zum Posten'}. Busse: CHF ${fine}, du hast CHF ${save.money}.` + lost, [
      { label: 'Zahlen, Rest anschreiben', sub: `CHF ${save.money} bezahlt, CHF ${fine - save.money} offene Busse` + ((save.debt || 0) + fine - save.money >= DEBT_LIMIT ? ' · Achtung: ab CHF 1000 ist Game over' : ''), fn: () => { pay(fine, 'Busse'); UI.resume(); } },
      { label: 'Pflichtaufgabe leisten', sub: 'Drei Adressen beliefern, mit dem Velo oder zu Fuss, dann ist die Busse erledigt', fn: () => { UI.resume(); startService(fine); } },
    ]);
  }

  // ----- jobs (story missions and side modes) -----
  function target(keyOrPoint) { return typeof keyOrPoint === 'string' ? Places[keyOrPoint] : keyOrPoint; }

  function timeFor(points, factor) {
    let len = 0;
    for (let i = 1; i < points.length; i++) len += World.driveDistance(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
    return Math.round((len / 11 + 12 + points.length * 3) * factor);
  }

  function clearJobEntities(job) {
    for (const r of job.rivals || []) { const i = Ent.vehicles.indexOf(r); if (i >= 0) Ent.vehicles.splice(i, 1); }
    if (job.waiting) { const i = Ent.peds.indexOf(job.waiting); if (i >= 0) Ent.peds.splice(i, 1); }
    for (const v of Ent.vehicles) if (v.tag) { v.tag = ''; if (v !== player.vehicle) v.keep = false; }
  }

  function startStory(index) {
    leaveBus(true);
    const m = index === -2 ? TOWN.train.job : index < 0 ? TOWN.sideJob : STORY[index]; // -1: the newsroom's side job, -2: catch the train
    if (S.job) endJob(false, null, true);
    S.heat = 0;
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) if (Ent.vehicles[i].ai && Ent.vehicles[i].ai.kind === 'police') Ent.vehicles.splice(i, 1);
    const job = { type: 'story', index, def: m, i: -1, steps: m.steps, cargo: 100, clock: null };
    S.job = job; S.waypoint = null; S.todTarget = m.tod;
    // Missions that start far away begin with a ride to the giver's spot.
    const first = m.steps[0];
    if (m.from && dist(focus().x, focus().y, Places[m.from].x, Places[m.from].y) > 80) teleport(Places[m.from].x, Places[m.from].y);
    const where = first.k === 'enter' ? target(first.spawn.near) : first.k === 'race' ? target(first.cps[0]) : null;
    // on foot, nobody should have to jog across town before a job can start
    if (where && first.k === 'enter' && dist(where.x, where.y, focus().x, focus().y) > (player.vehicle ? 350 : 60)) teleport(where.x, where.y);
    else if (first.k === 'race') teleport(where.x, where.y);
    else if (!m.from && first.k === 'multi' && dist(focus().x, focus().y, Places.rathaus.x, Places.rathaus.y) > 900) teleport(Places.rathaus.x, Places.rathaus.y);
    // jobs that begin with driving: never leave someone standing on foot without wheels
    if ((first.k === 'go' || first.k === 'multi' || first.k === 'follow') && !player.vehicle && !Ent.vehicles.some(v => !v.ai && !v.dead && dist(v.x, v.y, player.x, player.y) < 9)) {
      const car = spawnNear({ x: player.x, y: player.y }, 'klein', '#c8312b', '');
      car.keep = true;
    }
    nextStep();
  }

  function teleport(x, y) {
    leaveBus(true);
    const v = player.vehicle;
    player.vehicle = null;
    if (v) { v.driver = false; v.keep = false; v.tag = ''; }
    player.x = x; player.y = y + 1; Render.cam.x = x; Render.cam.y = y;
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
      const o = Ent.vehicles[i];
      if (o.ai || dist(o.x, o.y, x, y) > 200) { if (o.slot) o.slot.v = null; Ent.vehicles.splice(i, 1); }
    }
    Ent.peds.length = 0;
    AI.populate(1, focus(), true);
  }

  function burst(x, y) {
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU;
      Ent.particle({ x, y, vx: Math.cos(a) * (8 + R() * 6), vy: Math.sin(a) * (8 + R() * 6), life: .5 + R() * .4, r: .35, col: pick(['#ffd23a', '#fff2b0', '#8fe37a']) });
    }
  }

  function nextStep() {
    const job = S.job;
    job.i++;
    if (job.i >= job.steps.length) return endJob(true);
    let st = job.steps[job.i];
    job.step = st; job.clock = null; job.stepTarget = null; job.list = null; job.hold = 0;
    if (st.k === 'enter') {
      if (st.spawn.at) { // an exact spot off the carriageway, parked along the nearest road
        const [x, y] = st.spawn.at, r = World.roadAt(x, y, 8), a = r ? Math.atan2(r.s.by - r.s.ay, r.s.bx - r.s.ax) : 0;
        for (let i = Ent.vehicles.length - 1; i >= 0; i--) { const v = Ent.vehicles[i]; if (v !== player.vehicle && dist(v.x, v.y, x, y) < 4) { if (v.slot) v.slot.v = null; Ent.vehicles.splice(i, 1); } }
        job.car = Ent.makeVehicle(st.spawn.type, x, y, a, st.spawn.colour); job.car.tag = 'mission'; job.car.keep = true;
      } else job.car = spawnNear(st.spawn.near, st.spawn.type, st.spawn.colour, 'mission');
      if (dist(job.car.x, job.car.y, player.x, player.y) < 3 && !player.vehicle) { player.x += 3.5; }
    } else if (st.k === 'go') {
      job.stepTarget = target(st.to);
      if (st.time) { const f = focus(); job.clock = timeFor([f, job.stepTarget], st.time); }
      if (st.catchTrain && job.clock) { // the real departure: set the game clock so it comes when the countdown ends
        const d = departure(0, job.clock);
        Clock.at(new Date(d.at.getTime() - job.clock * 1000));
        job.step = st = { ...st, text: `${st.text} Der ${TOWN.train.line} fährt um ${d.dep}.` };
      }
      if (st.pickup) {
        job.waiting = Ent.makePed(job.stepTarget.x + 2.5, job.stepTarget.y + 1);
        job.waiting.fixed = true; job.waiting.shirt = '#2f3540';
      }
      if (st.fragile && job.i > 0 && !job.steps[job.i - 1].fragile) job.cargo = 100;
    } else if (st.k === 'multi') {
      job.list = st.to.map(k => ({ ...target(k), done: false }));
      S.gps = null;
      if (st.time) {
        // greedy tour as a fair estimate
        const left = job.list.slice(), order = [focus()];
        while (left.length) {
          const last = order[order.length - 1];
          left.sort((a, b) => dist(a.x, a.y, last.x, last.y) - dist(b.x, b.y, last.x, last.y));
          order.push(left.shift());
        }
        job.clock = timeFor(order, st.time * 1.08);
      }
    } else if (st.k === 'race') setupRace(job, st);
    else if (st.k === 'photo') job.stepTarget = target(st.to);
    else if (st.k === 'follow') setupFollow(job, st);
    else if (st.k === 'escape') { S.heat = st.stars * 25 + 10; startChase(4); Sound.alarm(); }
    S.routeTimer = 0;
    UI.objective(st.text);
    UI.say(st.say ? job.def.who : null, st.say);
    if (job.i > 0) Sound.blip();
  }

  function racePath(cps) {
    let path = [];
    for (let i = 1; i < cps.length; i++) {
      const a = target(cps[i - 1]), b = target(cps[i]);
      const p = World.route(World.nearestNode(a.x, a.y), World.nearestNode(b.x, b.y), { oneway: true }) || [];
      path = path.concat(i > 1 ? p.slice(1) : p);
    }
    return path;
  }

  function setupRace(job, st) {
    const path = racePath(st.cps);
    const n0 = World.nodes[path[0]], n1 = World.nodes[path[Math.min(3, path.length - 1)]];
    const a = Math.atan2(n1.y - n0.y, n1.x - n0.x), c = Math.cos(a), s = Math.sin(a);
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) if (dist(Ent.vehicles[i].x, Ent.vehicles[i].y, n0.x, n0.y) < 30) {
      if (Ent.vehicles[i].slot) Ent.vehicles[i].slot.used = true;
      Ent.vehicles.splice(i, 1);
    }
    const mine = Ent.makeVehicle('sport', n0.x - s * 1.4, n0.y + c * 1.4, a, '#c8312b');
    mine.keep = true; mine.tag = 'mission'; mine.driver = true;
    player.vehicle = mine;
    job.rivals = [];
    const colours = ['#2f5fae', '#3c7d4f', '#e8e8e4'];
    for (let i = 0; i < (st.rivals || 0); i++) {
      const back = (Math.floor((i + 1) / 2)) * 6.5, side = (i % 2 ? 1 : -1) * 1.4;
      const v = Ent.makeVehicle(i === 2 ? 'limo' : 'sport', n0.x - c * back - s * side, n0.y - s * back + c * side, a, colours[i]);
      AI.attachRival(v, path, 20.5 + i * 2.2);
      job.rivals.push(v);
    }
    job.cps = st.cps.slice(1).map(target);
    job.cp = 0; job.count = 3.2; job.raceT = 0; job.ghostRec = []; job.place = 0;
    Render.cam.x = mine.x; Render.cam.y = mine.y;
  }

  // a runaway tank drives across town; watch it from a sensible distance
  function setupFollow(job, st) {
    const a = target(st.from), b = target(st.to);
    const path = World.route(World.nearestNode(a.x, a.y), World.nearestNode(b.x, b.y));
    const n0 = World.nodes[path[Math.min(4, path.length - 1)]], n1 = World.nodes[path[Math.min(6, path.length - 1)]];
    const v = Ent.makeVehicle('panzer', n0.x, n0.y, Math.atan2(n1.y - n0.y, n1.x - n0.x));
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
      const o = Ent.vehicles[i];
      if (o !== v && o !== player.vehicle && dist(o.x, o.y, n0.x, n0.y) < 10) { if (o.slot) o.slot.used = true; Ent.vehicles.splice(i, 1); }
    }
    AI.attachRival(v, path.slice(5), 6.5);
    job.rivals = [v]; job.hold = 0; job.lost = 0; job.wait = 4;
  }
  function updateFollow(dt, job, st) {
    const tank = job.rivals[0], f = focus(), d = dist(f.x, f.y, tank.x, tank.y);
    AI.updateRival(tank, dt, (job.wait -= dt) <= 0);
    job.stepTarget = { x: tank.x, y: tank.y, name: 'Panzer' };
    const close = d < 13, good = !close && d < 55;
    job.hold = clamp(job.hold + (good ? dt : close ? -dt * 2 : 0), 0, st.need);
    job.lost = d > 110 ? job.lost + dt : 0;
    if (job.wait <= 0 && Math.floor(job.hold / 6) > (job.shots || 0)) { job.shots = Math.floor(job.hold / 6); Sound.shutter(); UI.flash(); }
    UI.objective(`${st.text} – Bilder ${Math.round(job.hold / st.need * 100)}%` + (close ? ' · <b>Zu nah!</b>' : good ? ' · guter Abstand' : ' · zu weit'));
    UI.timer(null);
    if (job.hold >= st.need) { Sound.pickup(); nextStep(); }
    else if (job.lost > 12) endJob(false, 'Du hast den Panzer aus den Augen verloren.');
    else if (tank.ai.done) endJob(false, 'Der Panzer ist angekommen, bevor genug Bilder im Kasten waren.');
  }

  function endJob(success, reason, silent) {
    const job = S.job;
    if (!job) return;
    S.job = null; S.route = null; S.todTarget = null; S.freeClock = (S.tod > .5 ? 300 : 0);
    clearJobEntities(job);
    UI.objective(''); UI.timer(null); UI.say(null);
    if (silent) return;
    if (job.type === 'story') {
      const m = job.def;
      if (success && m.train) { save.trainTaken = true; persist(); Sound.success(); return UI.board('caught'); }
      if (!success && m.train) {
        Sound.fail();
        return UI.dialog('Zug verpasst', `Der ${TOWN.train.line} ist weg. Der nächste fährt in einer Stunde.`, [
          { label: 'Auf den nächsten Zug warten', sub: `Abfahrt ${departure(1).dep}`, primary: true, fn: () => UI.board('next') },
          { label: 'Frei herumfahren' }]);
      }
      if (success) {
        let reward = m.reward;
        const intact = job.steps.some(s => s.fragile);
        if (intact) reward = Math.round(reward * (.5 + .5 * job.cargo / 100));
        money(reward);
        if (job.index === save.story) save.story++;
        persist(); Sound.success();
        if (m.finale) return UI.finale(m, reward);
        const buttons = [];
        if (job.index >= 0 && job.index + 1 < STORY.length) buttons.push({ label: 'Nächster Auftrag', fn: () => UI.brief(job.index + 1) });
        buttons.push({ label: 'Frei herumfahren' });
        const T = TOWN.train;
        if (T && T.job && job.index === T.unlock - 1 && !save.trainTaken) { // the next town opens up
          buttons.unshift({ label: T.job.title, sub: `Nach ${T.to}, Abfahrt ${departure().dep}`, primary: true, fn: () => { UI.resume(); startStory(-2); } });
          return UI.dialog('Geschafft!', `${m.done}  – ${m.who}<br><b>+ CHF ${reward}</b><br><br>${T.job.brief}  – ${T.job.who}`, buttons);
        }
        UI.dialog('Geschafft!', `${m.done}  – ${m.who}<br><b>+ CHF ${reward}</b>`, buttons);
      } else {
        Sound.fail();
        UI.dialog('Auftrag gescheitert', reason, [
          { label: 'Nochmal', fn: () => startStory(job.index) },
          { label: 'Frei herumfahren' },
        ]);
      }
    } else if (job.type === 'service') {
      if (success) { Sound.success(); UI.dialog('Pflicht erfüllt', `Die Busse von CHF ${job.fine} ist erledigt.`, [{ label: 'Weiter' }]); }
      else { save.debt = (save.debt || 0) + job.fine; persist(); Sound.fail(); UI.dialog('Zeit um', `Die Busse von CHF ${job.fine} wird angeschrieben.`, [{ label: 'Weiter' }]); }
    } else if (job.type === 'tutorial') {
      if (!success) return;
      save.tutorialDone = true; persist(); Sound.success();
      UI.dialog('Du kannst es!', `Noch gut zu wissen:<br><br><b>Polizei:</b> Wer Leute umfährt oder jemanden aus dem Auto holt, wird gesucht. Abhängen oder in einer blauen <b>Werkstatt</b> anhalten.`
        + (Transit.available ? '<br><br><b>Bus:</b> Hält er, kannst du mitfahren. Ein Klick auf das H-Schild zeigt den Fahrplan.' : '')
        + (TOWN.tanks ? '<br><br><b>Panzer:</b> stehen beim Rossboden.' : '')
        + `<br><br><b>${TOWN.collect.name}:</b> 20 Stück sind versteckt.`,
        [{ label: 'Hauptmenü', fn: () => UI.title() }, { label: 'Frei herumfahren' }]);
    } else if (job.type === 'courier') {
      const best = save.best.courier || 0;
      if (job.earned > best) { save.best.courier = job.earned; persist(); }
      Sound.fail();
      UI.dialog('Schicht zu Ende', `${reason || ''}<br>${job.count} Lieferungen, CHF ${job.earned} verdient.<br>Bestwert: CHF ${Math.max(best, job.earned)}`,
        [{ label: 'Neue Schicht', fn: startCourier }, { label: 'Frei herumfahren' }]);
    } else if (job.type === 'streets') {
      if (!success) return;
      const total = Math.round(job.total);
      const best = save.best.streets;
      if (!best || total < best) { save.best.streets = total; persist(); }
      Sound.success(); money(250, 'Strassenkunde');
      UI.dialog('Ortskundig!', `Fünf Adressen in ${UI.fmt(total)}.<br>Bestzeit: ${UI.fmt(best ? Math.min(best, total) : total)}`,
        [{ label: 'Nochmal', fn: startStreets }, { label: 'Frei herumfahren' }]);
    } else if (job.type === 'lap') {
      if (!success) return;
      const time = job.raceT, best = save.best.lap;
      const record = !best || time < best;
      if (record) { save.best.lap = time; save.ghost = job.ghostRec; persist(); }
      Sound.success();
      UI.dialog(record ? 'Neue Bestzeit!' : 'Runde beendet', `Deine Zeit: <b>${UI.fmt(time, true)}</b><br>Bestzeit: ${UI.fmt(record ? time : best, true)}<br>Die beste Runde fährt beim nächsten Mal als Geist mit.`,
        [{ label: 'Nochmal', fn: startLap }, { label: 'Frei herumfahren' }]);
    }
  }

  // ----- a flat of your own, with your vehicles parked outside -----
  const homes = (TOWN.homes || []).map((h, i) => {
    const n = World.nodes[World.nearestNode(h.x, h.y, World.isTrafficNode)];
    const e = n.e.filter(World.trafficEdge).sort((a, b) => b.len - a.len)[0] || n.e[0], to = World.nodes[e.to];
    const a = Math.atan2(to.y - n.y, to.x - n.x), side = e.r.w / 2 + 1;
    // the door is beside the road; vehicles park along the kerb
    const door = { x: n.x - Math.sin(a) * (side + 3), y: n.y + Math.cos(a) * (side + 3) };
    if (World.insideBuilding(door.x, door.y)) { door.x = n.x - Math.sin(a) * side; door.y = n.y + Math.cos(a) * side; }
    const bays = [];
    for (let k = 0; k < 8; k++) {
      const d = 7 + k * 6;
      if (d > e.len - 2) break;
      const x = n.x + Math.cos(a) * d - Math.sin(a) * (side - .2), y = n.y + Math.sin(a) * d + Math.cos(a) * (side - .2);
      if (!World.insideBuilding(x, y)) bays.push({ x, y, a });
    }
    while (bays.length < 6) bays.push({ x: door.x + Math.cos(a) * (bays.length * 5 + 5), y: door.y + Math.sin(a) * (bays.length * 5 + 5), a });
    return { ...h, i, x: n.x, y: n.y, door, bays, street: World.streetName(n.x, n.y) || World.district(n.x, n.y), district: World.district(n.x, n.y) };
  });
  const home = () => save.home === null || save.home === undefined ? null : homes[save.home] || null;
  const SHOP = [ // vehicles for sale
    { type: 'ebike', price: 800 }, { type: 'klein', price: 1200 }, { type: 'motorrad', price: 2500 },
    { type: 'transporter', price: 2800 }, { type: 'limo', price: 3000 }, { type: 'sport', price: 8000 },
  ];
  const TUNING = { engine: [1200, 2400], armor: [1000, 2000], turbo: [900] };
  function rentHome(i) {
    const h = homes[i], price = h.rent * 3, no = canBuy(price);
    if (no) return no;
    save.money -= price; save.home = i; save.rentClock = 0; persist();
    UI.popup(`Eingezogen: ${h.rooms}, ${h.street}`, '#ffb8e0'); Sound.success();
    return '';
  }
  function leaveHome() { save.home = null; persist(); clearOwned(); }
  function buyVehicle(type) {
    const item = SHOP.find(s => s.type === type);
    if (!home()) return 'Zuerst eine Wohnung mieten: dort steht der Parkplatz.';
    if (save.garage.length >= 6) return 'Der Parkplatz ist voll (6 Fahrzeuge).';
    const no = canBuy(item.price);
    if (no) return no;
    save.money -= item.price;
    save.garage.push({ type, colour: pick(PAINT), tune: { engine: 0, armor: 0, turbo: 0 } });
    persist(); Sound.success();
    UI.popup(`${TYPES[type].name} gekauft – steht vor deiner Wohnung`, '#ffb8e0');
    return '';
  }
  function tune(v, what) {
    if (what === 'paint') {
      const no = canBuy(150);
      if (no) return no;
      save.money -= 150; v.colour = PAINT[(PAINT.indexOf(v.colour) + 1) % PAINT.length];
    } else {
      v.tune = v.tune || { engine: 0, armor: 0, turbo: 0 };
      const level = v.tune[what], price = TUNING[what][level];
      if (price === undefined) return 'Schon ganz ausgebaut.';
      const no = canBuy(price);
      if (no) return no;
      save.money -= price; v.tune[what]++;
    }
    if (v.owned !== undefined && save.garage[v.owned]) { save.garage[v.owned].colour = v.colour; save.garage[v.owned].tune = { ...v.tune || { engine: 0, armor: 0, turbo: 0 } }; }
    persist(); Sound.pickup();
    return '';
  }
  const owned = new Map();
  function clearOwned() {
    for (const [, v] of owned) { const i = Ent.vehicles.indexOf(v); if (i >= 0 && v !== player.vehicle) Ent.vehicles.splice(i, 1); }
    owned.clear();
  }
  let ownT = 0, homeArmed = true;
  function updateHome(dt) {
    const h = home();
    // rent falls due every quarter hour of play
    if (h) {
      save.rentClock = (save.rentClock || 0) + dt;
      if (save.rentClock >= 900) { save.rentClock = 0; pay(h.rent, 'Miete'); }
    }
    if ((ownT -= dt) > 0) return;
    ownT = 1;
    const f = focus();
    for (const [i, v] of owned) { // vehicles left far away drive themselves home
      if (!Ent.vehicles.includes(v) || (v !== player.vehicle && dist(v.x, v.y, f.x, f.y) > 300)) {
        const k = Ent.vehicles.indexOf(v);
        if (k >= 0 && v !== player.vehicle) Ent.vehicles.splice(k, 1);
        if (v !== player.vehicle) owned.delete(i);
      }
    }
    if (!h) return;
    const near = dist(f.x, f.y, h.x, h.y) < 200;
    save.garage.forEach((g, i) => {
      if (owned.has(i) || !near) return;
      const b = h.bays[i % h.bays.length];
      const v = Ent.makeVehicle(g.type, b.x, b.y, b.a, g.colour);
      v.keep = true; v.owned = i; v.tune = { ...g.tune };
      owned.set(i, v);
    });
    // at your door the police lose your trail, unless they are watching
    const d = dist(f.x, f.y, h.door.x, h.door.y);
    if (d > 14) homeArmed = true;
    else if (d < 7 && homeArmed && stars() > 0) {
      homeArmed = false;
      const watched = Ent.vehicles.some(v => v.ai && v.ai.kind === 'police' && dist(v.x, v.y, f.x, f.y) < 45 && World.lineOfSight(v.x, v.y, f.x, f.y));
      if (watched) UI.popup('Nicht unter den Augen der Polizei!', '#ff8a7a');
      else { S.heat = 0; S.evade = 0; UI.popup('Zuhause – die Polizei verliert deine Spur', '#ffb8e0'); Sound.success(); }
    }
  }

  // ----- community service instead of a fine -----
  function startService(fine) {
    leaveBus(true);
    if (S.job) endJob(false, null, true);
    const bike = spawnNear({ x: player.x, y: player.y }, 'velo', '#e9b923', 'mission');
    bike.keep = true; bike.driver = true; player.vehicle = bike;
    const list = [], from = focus();
    for (let i = 0; i < 40 && list.length < 3; i++) {
      const t = randomAddress(list.length ? list[list.length - 1] : from, 110, 320);
      if (!list.some(o => dist(o.x, o.y, t.x, t.y) < 60)) list.push({ ...t, done: false });
    }
    const order = [from, ...list];
    S.job = { type: 'service', fine, list, step: { k: 'multi', text: 'Pflichtaufgabe: Zeitungen austragen' }, clock: timeFor(order, 1.7) + 15 };
    S.gps = null; S.routeTimer = 0;
    UI.objective('Pflichtaufgabe: Zeitungen an drei Adressen. Danach ist die Busse erledigt.');
  }
  function updateService(dt, job) {
    S.heat = 0; S.boost = 0; // no police, no turbo
    const f = focus();
    job.clock -= dt;
    UI.timer(job.clock, true);
    for (const t of job.list) {
      if (t.done || dist(f.x, f.y, t.x, t.y) > 9 || f.speed > 7) continue; // by bike or on foot
      t.done = true; S.routeTimer = 0; burst(t.x, t.y); Sound.pickup(); UI.popup('Zugestellt: ' + t.name, '#8fe37a');
    }
    const left = job.list.filter(t => !t.done);
    if (!left.length) return endJob(true);
    UI.objective(`Pflichtaufgabe: noch ${left.length} – ${left.map(t => t.name).join(' · ')}`);
    if (job.clock <= 0) endJob(false);
  }

  // ----- tutorial -----
  function startTutorial() {
    leaveBus(true);
    if (S.job) endJob(false, null, true);
    reset();
    S.todTarget = 0;
    const car = spawnNear({ x: player.x, y: player.y }, 'klein', '#c8312b', 'mission');
    if (dist(car.x, car.y, player.x, player.y) < 4) player.x += 4.5;
    // the place to drive to: a short hop along the road
    const spots = World.nodes.filter(n => n.comp === World.mainComp && World.isTrafficNode(n) && Math.abs(dist(n.x, n.y, car.x, car.y) - 110) < 15);
    const goal = spots.map(n => [World.driveDistance(car.x, car.y, n.x, n.y), n]).sort((a, b) => a[0] - b[0])[0];
    S.job = { type: 'tutorial', i: -1, car, goal: goal ? { x: goal[1].x, y: goal[1].y, name: 'Hier anhalten' } : { ...Places.start, name: 'Hier anhalten' } };
    tutorialNext();
  }
  function tutorialNext() {
    const job = S.job;
    if (!job || job.type !== 'tutorial') return;
    job.i++;
    if (job.i >= TUTORIAL.length) return endJob(true);
    const t = TUTORIAL[job.i];
    job.step = { k: t.id === 'enter' ? 'enter' : t.id };
    job.stepTarget = t.id === 'drive' ? job.goal : null;
    job.from = { x: player.x, y: player.y }; job.held = 0;
    S.waypoint = null; S.route = null; S.gps = null; S.routeTimer = 0;
    if (t.id === 'turbo') S.boost = 1;
    // steps behind the wheel need a car under you (after skipping, for instance)
    if (['drive', 'turbo', 'drift', 'exit'].includes(t.id) && !player.vehicle) {
      const c = job.car && Ent.vehicles.includes(job.car) ? job.car : spawnNear({ x: player.x, y: player.y }, 'klein', '#c8312b', 'mission');
      c.vx = c.vy = 0; c.driver = true; c.keep = true; player.vehicle = c;
    }
    UI.objective(`<small>Tutorial ${job.i + 1}/${TUTORIAL.length}</small><br>${t.text()}`);
    if (job.i > 0) Sound.pickup();
  }
  function updateTutorial(dt, input, job) {
    S.heat = 0; // a lesson is not a crime scene
    const v = player.vehicle, sp = v ? Ent.speedOf(v) : 0, id = TUTORIAL[job.i].id;
    if (v) { v.hp = 100; v.dead = false; }
    let done = false;
    if (id === 'walk') done = !!v || dist(player.x, player.y, job.from.x, job.from.y) > 5;
    else if (id === 'enter') done = !!v;
    else if (id === 'drive') done = !!v && sp < 2 && dist(v.x, v.y, job.goal.x, job.goal.y) < 10;
    else if (id === 'turbo') { if (S.boosting) job.held += dt; else S.boost = 1; done = job.held > .6; }
    else if (id === 'drift') { if (v && v.slip > 3 && sp > 6) job.held += dt; done = job.held > .35; }
    else if (id === 'map') done = !!S.waypoint;
    else if (id === 'exit') done = !v;
    if (done) { burst(player.x, player.y); tutorialNext(); }
  }

  // ----- side modes -----
  const nearAddrs = () => World.addrs.filter(a => a.street && !World.insideBuilding(World.snap(a.x, a.y).x, World.snap(a.x, a.y).y));
  function randomAddress(from, min, max) {
    for (let i = 0; i < 400; i++) {
      const a = pick(World.addrs);
      if (a.city && !TOWN.towns.includes(a.city)) continue;
      const d = dist(a.x, a.y, from.x, from.y);
      if (d < min || d > max) continue;
      const s = World.snap(a.x, a.y);
      if (dist(s.x, s.y, a.x, a.y) > 40) continue;
      return { x: s.x, y: s.y, hx: a.x, hy: a.y, name: `${a.street} ${a.nr}`, city: a.city };
    }
    return Places.rathaus;
  }

  function startCourier() {
    leaveBus(true);
    if (S.job) endJob(false, null, true);
    S.job = { type: 'courier', count: 0, earned: 0, cargo: 100 };
    courierNext();
  }
  function courierNext() {
    const job = S.job, f = focus();
    const t = randomAddress(f, 220, 520 + job.count * 70);
    job.stepTarget = t;
    const d = World.driveDistance(f.x, f.y, t.x, t.y);
    const squeeze = Math.max(.72, 1 - job.count * .025);
    job.clock = (job.count === 0 && !player.vehicle ? 12 : 0) + Math.round((d / 10 + 15) * squeeze);
    job.pay = Math.round(30 + d / 14 + job.count * 6);
    job.step = { k: 'go' };
    S.routeTimer = 0;
    UI.objective(`Paket ${job.count + 1}: ${t.name} (${t.city || World.district(t.x, t.y)}) · CHF ${job.pay}`);
  }

  const STREET_ROUNDS = 5;
  function startStreets() {
    leaveBus(true);
    if (S.job) endJob(false, null, true);
    S.job = { type: 'streets', round: 0, total: 0 };
    S.waypoint = null; S.route = null;
    streetsNext();
  }
  function streetsNext() {
    const job = S.job;
    job.stepTarget = randomAddress(focus(), 250, 800);
    job.startDist = dist(focus().x, focus().y, job.stepTarget.x, job.stepTarget.y);
  }

  function startLap() {
    leaveBus(true);
    if (S.job) endJob(false, null, true);
    S.heat = 0; S.todTarget = 0;
    const job = { type: 'lap', cargo: 100 };
    S.job = job;
    teleport(Places.rathaus.x, Places.rathaus.y);
    job.step = { k: 'race', cps: LOOP, rivals: 0 };
    setupRace(job, job.step);
    job.ghost = save.ghost;
    UI.objective('Stadtrunde: so schnell wie möglich durch alle Tore');
  }

  // ----- per frame job logic -----
  function updateJob(dt, input) {
    const job = S.job;
    if (!job) return;
    if (job.type === 'tutorial') return updateTutorial(dt, input, job);
    if (job.type === 'service') return updateService(dt, job);
    const f = focus();
    if (job.type === 'streets') {
      job.total += dt;
      const t = job.stepTarget;
      const d = Math.min(dist(f.x, f.y, t.x, t.y), dist(f.x, f.y, t.hx, t.hy));
      const warm = d < 60 ? 'heiss!' : d < 150 ? 'warm' : d < 350 ? 'lau' : 'kalt';
      UI.objective(`Finde ohne Navi: <b>${t.name}</b> (${t.city || World.district(t.x, t.y)}) · ${warm} · ${job.round + 1}/${STREET_ROUNDS}`);
      UI.timer(job.total, false);
      if (d < 16 && f.speed < 7) {
        job.round++;
        Sound.pickup(); UI.popup('Gefunden: ' + t.name, '#8fe37a');
        if (job.round >= STREET_ROUNDS) endJob(true); else streetsNext();
      }
      return;
    }
    const st = job.step;
    if (st.k === 'race') return updateRace(dt, job);
    if (st.k === 'follow') return updateFollow(dt, job, st);
    if (job.clock !== null && job.clock !== undefined) {
      job.clock -= dt;
      UI.timer(job.clock, true);
      if (job.clock <= 0) return endJob(false, 'Die Zeit ist abgelaufen.');
    } else UI.timer(null);
    if (job.car && job.car.dead && job.type === 'story') return endJob(false, 'Das Fahrzeug ist Schrott.');

    if (st.k === 'enter') {
      if (player.vehicle === job.car) nextStep();
      else UI.objective(player.vehicle ? `${st.text} – zuerst aussteigen` : st.text);
    } else if (st.k === 'go') {
      const t = job.stepTarget;
      const near = dist(f.x, f.y, t.x, t.y) < 9;
      if (near && (player.vehicle || st.onFoot) && f.speed < 7) { // onFoot: you may also run there (to the train)
        if (st.sameCar && player.vehicle !== job.car) { UI.objective('Nicht ohne das richtige Fahrzeug!'); return; }
        if (job.type === 'courier') {
          job.count++; job.earned += job.pay; money(job.pay, 'geliefert'); Sound.pickup(); courierNext(); return;
        }
        if (st.pickup && job.waiting) { Ent.peds.splice(Ent.peds.indexOf(job.waiting), 1); job.waiting = null; Sound.door(); }
        if (st.drop) { const p = Ent.makePed(f.x + 2.5, f.y + 1); p.shirt = '#2f3540'; const n = World.nearestNode(p.x, p.y); p.from = n; p.to = World.nodes[n].e[0].to; }
        Sound.pickup(); burst(t.x, t.y);
        nextStep();
      } else if (near && !player.vehicle) UI.popupOnce('Du brauchst ein Fahrzeug', '#ffd35a');
      else if (near) UI.popupOnce('Bremsen! Hier anhalten.', '#ffd35a');
    } else if (st.k === 'multi') {
      for (const t of job.list) {
        if (t.done || dist(f.x, f.y, t.x, t.y) > 9 || f.speed > 7 || !player.vehicle) continue;
        t.done = true; S.routeTimer = 0; burst(t.x, t.y);
        // a quote or finding for this stop, in the order the stops are listed
        if (st.notes) UI.say(t.name, st.notes[job.list.indexOf(t)]);
        Sound.pickup(); UI.popup((st.notes ? 'Befragt: ' : 'Geliefert: ') + t.name, '#8fe37a');
      }
      const left = job.list.filter(t => !t.done);
      if (!left.length) nextStep();
      else UI.objective(`${st.text} – noch ${left.length}: ${left.map(t => t.name).join(' · ')}`);
    } else if (st.k === 'photo') {
      const t = job.stepTarget, inside = dist(f.x, f.y, t.x, t.y) < 9, still = f.speed < 1;
      job.hold = inside && still ? job.hold + dt : 0;
      UI.objective(inside ? `${st.text} ${'●'.repeat(Math.min(5, Math.ceil(job.hold * 2)))}` : st.text);
      if (job.hold >= 2.5) { Sound.shutter(); UI.flash(); nextStep(); }
    } else if (st.k === 'escape') {
      if (stars() === 0) nextStep();
    }
  }

  function updateRace(dt, job) {
    if (job.count > -1) {
      const before = Math.ceil(job.count);
      job.count -= dt;
      const now = Math.ceil(job.count);
      if (before !== now && now >= 0) { UI.big(now > 0 ? String(now) : 'LOS!'); Sound.beep(now > 0 ? 440 : 880); }
    }
    const go = job.count <= 0;
    if (go) job.raceT += dt;
    for (const r of job.rivals) {
      AI.updateRival(r, dt, go);
      if (r.ai.done && !r.ai.finished) { r.ai.finished = true; job.place++; }
    }
    const f = focus(), cp = job.cps[job.cp];
    if (go && job.ghostRec && job.raceT >= job.ghostRec.length * .2) job.ghostRec.push([Math.round(f.x * 10) / 10, Math.round(f.y * 10) / 10, Math.round((player.vehicle ? player.vehicle.a : 0) * 100) / 100]);
    if (dist(f.x, f.y, cp.x, cp.y) < 14 && player.vehicle) {
      job.cp++; S.routeTimer = 0; Sound.pickup();
      if (job.cp >= job.cps.length) {
        if (job.type === 'lap') return endJob(true);
        const rank = job.place + 1;
        if (rank === 1) return endJob(true);
        return endJob(false, `Du wurdest ${rank}. von ${job.rivals.length + 1}.`);
      }
    }
    if (job.place >= job.rivals.length && job.rivals.length) return endJob(false, 'Alle drei waren schneller.');
    if (player.vehicle && player.vehicle.dead) return endJob(false, 'Dein Sportwagen ist Schrott.');
    job.stepTarget = job.cps[job.cp];
    UI.timer(job.raceT, false);
    if (job.type === 'story') UI.objective(`Tor ${job.cp + 1}/${job.cps.length}: ${job.cps[job.cp].name} · Platz ${rankNow(job)}`);
  }
  function rankNow(job) {
    const f = focus(), t = job.cps[job.cp];
    let ahead = 0;
    const path = job.rivals[0].ai.path;
    const nearestIdx = (x, y) => { let bi = 0, bd = 1e9; path.forEach((n, i) => { const d = (World.nodes[n].x - x) ** 2 + (World.nodes[n].y - y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
    // compare progress along the shared course
    let cpIdx = 0;
    for (let i = 0; i <= job.cp; i++) { const c = job.cps[i]; for (let k = cpIdx; k < path.length; k++) if (dist(World.nodes[path[k]].x, World.nodes[path[k]].y, c.x, c.y) < 12) { cpIdx = k; break; } }
    const mine = Math.min(nearestIdx(f.x, f.y), cpIdx);
    for (const r of job.rivals) if (r.ai.done || r.ai.i > mine) ahead++;
    void t;
    return ahead + 1;
  }

  // Free ride in Chur: a car and a bike at hand, and you stand in the open next to them, easy to spot.
  function welcome() {
    const h = home();
    if (h) { // your own place: start at the door, your vehicles outside
      player.x = h.door.x; player.y = h.door.y; ownT = 0; updateHome(0);
      Render.cam.x = player.x; Render.cam.y = player.y;
      if (save.garage.length) return;
    }
    if (!TOWN.startRide) return;
    const cfg = TOWN.startRide === true ? {} : TOWN.startRide;
    const covered = (x, y) => World.bGrid.query(x - 1, y - 1, x + 1, y + 1, []).some(b => !b.dead && inRing(x, y, b.p)); // also roofs
    const nearStop = (x, y) => Transit.available && Transit.stops().some(t => dist(t.x, t.y, x, y) < 5);
    const busyRoad = (x, y) => { const r = World.roadAt(x, y, .5); return r && r.s.r.k <= 3; };
    const crowded = (x, y, gap) => Ent.vehicles.some(v => dist(v.x, v.y, x, y) < gap);
    const open = (x, y, gap) => x > 20 && y > 20 && x < World.W - 20 && y < World.H - 20 && !covered(x, y) && !World.isWater(x, y) && !nearStop(x, y) && !crowded(x, y, gap);
    // a fixed starting point (Glarus: in front of the Rathaus): stand on the nearest open spot off the road
    if (cfg.at) {
      let best = null;
      for (let r = 0; r <= 14 && !best; r += 1) for (let k = 0; k < 24 && !best; k++) {
        const x = cfg.at[0] + Math.cos(k / 24 * TAU) * r, y = cfg.at[1] + Math.sin(k / 24 * TAU) * r;
        if (!covered(x, y) && !busyRoad(x, y) && !World.isWater(x, y)) best = { x, y };
      }
      if (best) { player.x = best.x; player.y = best.y; }
    }
    const car = spawnNear({ x: player.x, y: player.y }, 'klein', '#c8312b', '');
    car.keep = true;
    // best spot: off the carriageway, then anywhere open; always 6-10 m from the car so it stays in view
    let spot = cfg.at && dist(car.x, car.y, player.x, player.y) < 16 && World.lineOfSight(player.x, player.y, car.x, car.y) ? { x: player.x, y: player.y } : null;
    for (const strict of [true, false]) {
      for (let r = 6; r <= 10 && !spot; r += 2) for (let k = 0; k < 16 && !spot; k++) {
        const a = car.a + Math.PI / 2 + k / 16 * TAU, x = car.x + Math.cos(a) * r, y = car.y + Math.sin(a) * r;
        if (open(x, y, 3.5) && (!strict || !busyRoad(x, y)) && World.lineOfSight(x, y, car.x, car.y)) spot = { x, y };
      }
      if (spot) break;
    }
    if (spot) { player.x = spot.x; player.y = spot.y; }
    else if (dist(car.x, car.y, player.x, player.y) < 2.6) player.y += 3;
    player.a = Math.atan2(car.y - player.y, car.x - player.x);
    // the second ride (bike or motorbike) waits right beside you
    for (let k = 0; k < 12; k++) {
      const a = player.a + Math.PI / 2 + k / 12 * TAU, x = player.x + Math.cos(a) * 2.2, y = player.y + Math.sin(a) * 2.2;
      if (!open(x, y, 2.5)) continue;
      for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
        const o = Ent.vehicles[i];
        if (o !== car && dist(o.x, o.y, x, y) < 3) { if (o.slot) o.slot.v = null; Ent.vehicles.splice(i, 1); }
      }
      Ent.makeVehicle(cfg.second || 'velo', x, y, player.a + Math.PI / 2, '#2f5fae').keep = true;
      break;
    }
    Render.cam.x = (player.x + car.x) / 2; Render.cam.y = (player.y + car.y) / 2;
  }

  // Trains to the next town (TOWN.train): next departure at the real minute, by the device clock.
  const trainOpen = () => !!TOWN.train && save.story >= TOWN.train.unlock;
  // `lead`: seconds still needed to reach the platform. A train that left less than a minute ago still counts
  // (you just caught it when the countdown ended).
  function departure(later = 0, lead = 0) {
    const T = TOWN.train, now = Clock.now(), p = n => String(n).padStart(2, '0');
    const d = new Date(now); d.setMinutes(T.minute, 0, 0);
    while (d.getTime() < now.getTime() + lead * 1000 - 60000) d.setHours(d.getHours() + 1);
    d.setHours(d.getHours() + later);
    const a = new Date(d.getTime() + T.minutes * 60000);
    return { at: d, arrAt: a, dep: `${d.getHours()}.${p(d.getMinutes())}`, arr: `${a.getHours()}.${p(a.getMinutes())}` };
  }
  const station = () => trainOpen() && !S.job ? Places[TOWN.train.place] : null;

  // Where the next story job waits while roaming freely.
  const storyMarker = () => !S.job && save.story < STORY.length ? Places[TOWN.offerPlace] : null;

  // ----- targets for radar, arrows and GPS -----
  function targets() {
    const job = S.job, out = [];
    if (job) {
      if (job.type === 'streets') return out;
      if (job.step.k === 'enter' && job.car) out.push({ x: job.car.x, y: job.car.y, main: true });
      else if (job.list) out.push(...job.list.filter(t => !t.done).map(t => ({ x: t.x, y: t.y, main: true, name: t.name })));
      else if (job.step.k === 'escape') for (const g of garages) out.push({ x: g.x, y: g.y, garage: true });
      else if (job.stepTarget) out.push({ x: job.stepTarget.x, y: job.stepTarget.y, main: true, name: job.stepTarget.name });
    }
    const offer = storyMarker();
    if (offer) out.push({ x: offer.x, y: offer.y, offer: true, name: 'Auftrag' });
    const st = station();
    if (st) out.push({ x: st.x, y: st.y, offer: true, name: `Zug nach ${TOWN.train.to}` });
    if (S.waypoint) out.push({ x: S.waypoint.x, y: S.waypoint.y, way: true });
    return out;
  }

  function updateRoute(dt) {
    if ((S.routeTimer -= dt) > 0) return;
    S.routeTimer = .7;
    const f = focus();
    let t = null;
    if (S.waypoint) {
      t = S.waypoint;
      if (dist(f.x, f.y, t.x, t.y) < 15) { S.waypoint = null; t = null; UI.popup('Ziel erreicht', '#8fd8ff'); }
    }
    if (!t) {
      const c = targets().filter(t => t.main);
      // With several deliveries open, stick to one stop (chosen by road distance) instead of flip-flopping.
      if (c.length) {
        t = c.find(o => S.gps && o.x === S.gps.x && o.y === S.gps.y)
          || (c.length === 1 ? c[0] : c.map(o => [World.driveDistance(f.x, f.y, o.x, o.y), o]).sort((a, b) => a[0] - b[0])[0][1]);
        S.gps = t;
      }
    }
    if (!t) { S.route = null; return; }
    const p = World.routeFrom(f.x, f.y, World.nearestNode(t.x, t.y));
    S.route = p ? p.map(i => [World.nodes[i].x, World.nodes[i].y]) : null;
    if (S.route) {
      // drop the first point if we are already past it on the way to the second
      if (S.route.length > 1) {
        const [a, b] = S.route;
        if (segDist2(f.x, f.y, a[0], a[1], b[0], b[1]) < 12 && SEG.t * dist(a[0], a[1], b[0], b[1]) > 5) S.route.shift();
      }
      S.route.unshift([f.x, f.y]);
      S.route.push([t.x, t.y]);
    }
  }

  // ----- impacts on the player's car -----
  function playerImpact(impact, other) {
    if (impact < 2.5) return;
    Sound.crash(impact);
    Render.cam.shake = Math.min(1.6, Render.cam.shake + impact * .07);
    const v = player.vehicle;
    Ent.damage(v, other && other.ai && other.ai.kind === 'police' ? impact * .55 : impact);
    const job = S.job;
    const st = job && job.step;
    // sturdy > 1: light bumps do nothing and hard ones hurt less
    const sturdy = st && st.sturdy || 1;
    if (st && st.fragile && impact > 3.5 + (sturdy - 1) * 1.5) {
      job.cargo = Math.max(0, job.cargo - (impact - 3) * 2.6 / sturdy);
      if (job.cargo <= 0) endJob(false, st.broken || (st.fragile === 'Gast' ? 'Dem Gast ist schlecht. Er nimmt den Zug.' : 'Die Pastete ist Matsch.'));
    }
    S.drift = 0; S.combo = 0; S.comboT = 0;
    if (v.type.bike && impact > (v.type.id === 'motorrad' ? 9.5 : 6)) {
      v.driver = false; v.vx *= .3; v.vy *= .3; v.w = 4; v.keep = false;
      player.vehicle = null; player.down = 1.3; player.a = v.a;
      player.x = v.x + Math.sin(v.a) * 1.4; player.y = v.y - Math.cos(v.a) * 1.4;
      if (World.insideBuilding(player.x, player.y)) { player.x = v.x; player.y = v.y; }
      UI.popup('Abgeworfen! Nichts passiert.', '#ffd35a');
      deed('thrown');
    }
    if (other && other.ai) {
      if (other.type.id === 'polizei' && impact > 7) crime(stars() ? 14 : 27, 'Polizei gerammt');
      else if (impact > 10) crime(8, 'Unfall');
    }
  }

  function interact() { // automatic triggers: workshop and collectibles
    if (player.ride) return;
    const f = focus();
    for (const c of collectibles) {
      if (save.collected.includes(c.id) || dist(f.x, f.y, c.x, c.y) > 3.4) continue;
      save.collected.push(c.id); S.boost = 1;
      money(60, `${TOWN.collect.name} ${save.collected.length}/20`); Sound.pickup();
      if (save.collected.length === 20) { money(2000, `Alle ${TOWN.collect.short} gefunden!`); Sound.success(); }
    }
    const offer = storyMarker();
    if (offer) {
      const d = dist(f.x, f.y, offer.x, offer.y);
      if (d > 14) S.offerArmed = true;
      else if (d < 5 && f.speed < 6 && S.offerArmed) { S.offerArmed = false; UI.brief(save.story); }
    }
    const st = station();
    if (st) {
      const d = dist(f.x, f.y, st.x, st.y);
      if (d > 14) S.trainArmed = true;
      else if (d < 5 && f.speed < 6 && S.trainArmed && !stars()) { S.trainArmed = false; UI.board('station'); } // not while wanted
    }
    const v = player.vehicle;
    S.workshop = v && !v.type.tank && Ent.speedOf(v) < 6 && garages.some(g => dist(v.x, v.y, g.x, g.y) < 8.5) ? v : null;
    if (v && !v.type.tank && Ent.speedOf(v) < 6) {
      for (const g of garages) {
        if (dist(v.x, v.y, g.x, g.y) > 8.5) continue;
        if (v.garaged) return;
        v.garaged = true;
        UI.popup(Render.touchDevice ? 'Werkstatt – Knopf «Tuning» für mehr' : 'Werkstatt – T für Tuning', '#9fd6ff');
        if (v.hp >= 100 && stars() === 0) return;
        pay(50 + stars() * 50, 'Werkstatt: repariert und umlackiert');
        v.hp = 100; v.dead = false; v.burn = 0;
        if (!['polizei', 'bus', 'traktor', 'taxi'].includes(v.type.id) && !v.type.bike && v.owned === undefined) v.colour = pick(PAINT.filter(c => c !== v.colour));
        S.heat = 0; Sound.success();
        return;
      }
      if (!garages.some(g => dist(v.x, v.y, g.x, g.y) < 12)) v.garaged = false;
    }
  }

  // ----- stunts: drifting and near misses fill the Ziger-Turbo; chaining them pays more -----
  function stunt(amount, label, fill) {
    S.combo = S.comboT > 0 ? Math.min(5, S.combo + 1) : 1;
    S.comboT = 4;
    S.boost = Math.min(1, S.boost + fill);
    money(amount * S.combo, label + (S.combo > 1 ? ` ×${S.combo}` : ''));
  }
  function stunts(dt) {
    const v = player.vehicle;
    if (!v) { S.drift = 0; return; }
    const sp = Ent.speedOf(v);
    if (v.slip > 4.5 && sp > 9 && v.surf === 'road') { S.drift += v.slip * sp * dt * .06; S.driftT = .45; }
    else if ((S.driftT -= dt) <= 0 && S.drift > 0) {
      if (S.drift > 12) stunt(Math.min(60, Math.round(S.drift / 3)), 'Drift', Math.min(.5, S.drift / 110));
      S.drift = 0;
    }
    for (const o of Ent.vehicles) {
      if (o === v || !o.ai || o.ai.kind !== 'traffic') continue;
      const d = dist(v.x, v.y, o.x, o.y);
      const rec = S.nearMiss.get(o.id);
      if (d < 3.4 && sp > 19 && !rec) S.nearMiss.set(o.id, { t: .55, hp: v.hp, hit: o.ai.knock > 0 });
      if (rec) {
        if (o.ai.knock > 0) rec.hit = true;
        if (rec.t > 0 && (rec.t -= dt) <= 0) { if (!rec.hit && v.hp === rec.hp) { stunt(10, 'Haarscharf!', .22); Sound.blip(); } }
        else if (rec.t <= 0 && d > 12) S.nearMiss.delete(o.id);
      }
    }
  }

  // People are solid: on foot you shoulder past them instead of walking through.
  const BODY = 1; // closest distance between two people, matching how large they are drawn
  function bump(p) {
    if (p.down > 0) return;
    let dx = p.x - player.x, dy = p.y - player.y, d = Math.hypot(dx, dy);
    if (d >= BODY) return;
    if (d < .01) { dx = Math.cos(player.a); dy = Math.sin(player.a); d = 1; }
    const ux = dx / d, uy = dy / d, overlap = BODY - Math.hypot(p.x - player.x, p.y - player.y);
    // the other person gives way a little, unless a wall is behind them or they are waiting for you
    let give = p.fixed ? 0 : overlap * .35;
    if (give && World.insideBuilding(p.x + ux * give, p.y + uy * give)) give = 0;
    p.x += ux * give; p.y += uy * give;
    const nx = player.x - ux * (overlap - give), ny = player.y - uy * (overlap - give);
    if (!World.insideBuilding(nx, ny)) { player.x = nx; player.y = ny; }
  }

  Ent.onDemolish = () => { deed('demolished'); UI.popupOnce('Durchgebrochen! (Niemand verletzt.)', '#ffd35a'); };
  Ent.onCrush = () => deed('crushed');
  Ent.onSplash = v => { if (v === player.vehicle) deed('splash'); };

  // ----- the Medienhaus: three honks, a golden bike and a note for tank crews -----
  let honks = [], wasHonking = false;
  function medienhaus(input) {
    if (!TOWN.medienhaus) return;
    const f = focus(), near = dist(f.x, f.y, ...TOWN.medienhaus) < 55, v = player.vehicle;
    const honking = !!(v && input.horn);
    if (honking && !wasHonking && near) {
      honks = honks.filter(t => S.t - t < 4).concat(S.t);
      if (honks.length >= 3) { honks = []; Input.release(); Sound.success(); UI.extrablatt(save.deeds || {}); }
    }
    wasHonking = honking;
    if (!near) { S.atHouse = false; S.offered = false; return; }
    // the newsroom offers its side job once per visit, when you stop by
    if (TOWN.sideJob && !S.job && !S.offered && (!v || Math.hypot(v.vx, v.vy) < 2) && dist(f.x, f.y, ...TOWN.medienhaus) < 25) {
      S.offered = true; Input.release(); UI.side();
    }
    if (S.atHouse) return;
    S.atHouse = true;
    if (v && v.type.tank) UI.popup('Zettel an der Tür: «Leserbriefe bitte schriftlich.»', '#fff2c0');
    else if (save.collected.length >= collectibles.length && !Ent.vehicles.some(o => o.type === TYPES.goldvelo)) {
      const bike = spawnNear('medienhaus', 'goldvelo', '#e9b923', '');
      bike.keep = true;
      UI.popup('Das goldene Redaktionsvelo steht bereit!', '#ffd23a');
    }
  }

  // ----- simulation step -----
  const nearVehicles = [];
  function update(dt, input) {
    S.t += dt;
    if (save.debt >= DEBT_LIMIT && UI.mode === 'play') return gameOver();
    checkRadars();
    // first time wanted, first time out of sight: explain once per device
    if (stars() > 0) {
      save.hints = save.hints || {};
      if (!save.hints.wanted) {
        save.hints.wanted = 1; persist();
        UI.say('Tipp', 'Gesucht! Abhängen: ausser Sicht fahren, bis die Sterne verblassen – oder in einer blauen Werkstatt anhalten' + (home() ? ', oder nach Hause fahren.' : '.'));
      } else if (!save.hints.evade && S.evade > 0) {
        save.hints.evade = 1; persist();
        UI.say('Tipp', 'Gut so: Die Sterne blinken, die Polizei sieht dich nicht. Weiter verstecken!');
      }
    }
    const v = player.vehicle;
    Ent.keepSafe = v && !v.type.tank ? v : null;
    // time of day
    if (S.todTarget !== null && S.todTarget !== undefined) S.tod += clamp(S.todTarget - S.tod, -dt * .25, dt * .25);
    else { S.freeClock += dt; const c = (S.freeClock % 600) / 600; const want = c < .55 ? 0 : c < .68 ? (c - .55) / .13 : c < .9 ? 1 : 1 - (c - .9) / .1; S.tod += clamp(want - S.tod, -dt * .1, dt * .1); }

    const racing = S.job && S.job.step && S.job.step.k === 'race' && S.job.count > 0;
    if (v) {
      const ctl = racing ? { thr: 0, steer: 0, hand: true } : input.car(v);
      S.boosting = !racing && input.boost && S.boost > .02 && !v.dead;
      if (S.boosting) {
        S.boost = Math.max(0, S.boost - dt * (.33 - .1 * ((v.tune && v.tune.turbo) || 0)));
        ctl.boost = true; if (ctl.thr <= 0 && !ctl.hand) ctl.thr = 1;
        const bx = v.x - Math.cos(v.a) * v.type.len * .52, by = v.y - Math.sin(v.a) * v.type.len * .52;
        for (let i = 0; i < 2; i++) Ent.particle({ x: bx, y: by, vx: -v.vx * .15 + (R() - .5) * 3, vy: -v.vy * .15 + (R() - .5) * 3, life: .2 + R() * .15, r: .35, col: pick(['#bfff6a', '#eaffb0', '#6fd04a']), grow: -.8 });
      } else S.boost = Math.min(1, S.boost + dt * .012);
      S.comboT -= dt;
      v.surf = World.surface(v.x, v.y);
      const steps = Math.max(1, Math.ceil(Ent.speedOf(v) * dt / .5));
      for (let i = 0; i < steps; i++) {
        const h = dt / steps, px = v.x, py = v.y;
        Ent.drive(v, ctl, h);
        v.x += v.vx * h; v.y += v.vy * h;
        const hit = Ent.collideStatic(v, px, py, true);
        if (hit > 0) playerImpact(hit);
        if (!player.vehicle) break;
        for (const o of Ent.vehicles) {
          if (!player.vehicle) break;
          if (o === v) continue;
          const imp = Ent.collidePair(v, o);
          if (imp > 0) {
            if (o.ai && (o.ai.kind === 'traffic') && imp > 2.5) o.ai.knock = 1.4;
            if (!o.ai) o.moved = true;
            playerImpact(imp, o);
            if (o.ai && o.ai.kind !== 'rival') Ent.damage(o, imp);
          }
        }
        if (!player.vehicle) break;
        // the train does not yield
        for (const off of v.offs) {
          const th = Ent.train.hit(v.x + Math.cos(v.a) * off, v.y + Math.sin(v.a) * off, v.r);
          if (th) {
            v.x += th.nx * th.pen; v.y += th.ny * th.pen;
            const kick = Ent.train.st.speed + 6;
            v.vx = th.nx * kick; v.vy = th.ny * kick; v.w = 3;
            if (S.hurtT <= 0) { S.hurtT = 1; playerImpact(18); UI.popup('Der Zug hat Vortritt!', '#ff8a7a'); }
            break;
          }
        }
        if (!player.vehicle) break;
      }
      if (player.vehicle) {
        player.x = v.x; player.y = v.y;
        if ((v.slip > 3.6 || (v.braking && Ent.speedOf(v) > 16)) && v.surf === 'road') Ent.skidMarks(v); else v.lastSkid = null;
        Sound.skid(v.surf === 'road' ? clamp((v.slip - 3) / 7, 0, 1) : 0);
        if (v.surf !== 'road' && Ent.speedOf(v) > 7 && R() < .3) Ent.particle({ x: v.x - Math.cos(v.a) * 2, y: v.y - Math.sin(v.a) * 2, vx: R() - .5, vy: R() - .5, life: .5, r: .4, col: 'rgba(150,130,90,.45)', grow: 2 });
        if (input.horn && R() < .5) for (const p of Ent.peds) if (!p.fixed && dist(p.x, p.y, v.x, v.y) < 14) { p.flee = 4; }
      }
    } else if (player.ride) {
      Sound.skid(0); S.boosting = false; player.moving = false;
    } else {
      Sound.skid(0); S.boosting = false;
      if (player.down > 0) player.down -= dt;
      else {
        const m = input.walk();
        // sprinting tires you out after about six seconds; it comes back while walking
        const sprint = input.sprint && (S.stamina ?? 1) > 0;
        S.stamina = clamp((S.stamina ?? 1) + (sprint ? -dt / 6 : dt / 8), 0, 1);
        const sp = (sprint ? 6 : 3.8) * (World.surface(player.x, player.y) === 'forest' ? .7 : 1); // walking 14, sprinting 22 km/h
        player.moving = !!(m.x || m.y);
        if (player.moving) {
          player.a = Math.atan2(m.y, m.x);
          let nx = player.x + m.x * sp * dt, ny = player.y + m.y * sp * dt;
          const r = .4;
          for (const e of World.edgeGrid.query(nx - r, ny - r, nx + r, ny + r, nearVehicles)) {
            if (e.b.dead || (e.pass && World.passable(e, nx, ny, true))) continue;
            const d2 = segDist2(nx, ny, e.ax, e.ay, e.bx, e.by);
            if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2); nx += (nx - SEG.x) / d * (r - d); ny += (ny - SEG.y) / d * (r - d); }
          }
          if (!World.isWater(nx, ny) || World.isWater(player.x, player.y)) { player.x = clamp(nx, 1, World.W - 1); player.y = clamp(ny, 1, World.H - 1); }
          player.step += sp * dt * 2.6;
        }
        // cars push the walker aside; fast ones knock him over (no injuries in this game)
        for (const o of Ent.vehicles) {
          if (o.crushed) continue;
          const c = Math.cos(o.a), s = Math.sin(o.a);
          for (const off of o.offs) {
            const ox = o.x + c * off, oy = o.y + s * off, d = dist(ox, oy, player.x, player.y);
            if (d < o.r + .4 && d > .01) {
              player.x += (player.x - ox) / d * (o.r + .4 - d); player.y += (player.y - oy) / d * (o.r + .4 - d);
              if (Ent.speedOf(o) > 6) { player.down = 1.2; Sound.crash(5); }
            }
          }
        }
      }
    }
    S.hurtT -= dt;

    // other actors
    Ent.train.update(dt);
    const obstacles = { vehicles: Ent.vehicles, peds: Ent.peds, player: player.vehicle || player.ride ? null : player };
    const f = focus();
    for (const o of Ent.vehicles) {
      if (o === player.vehicle) continue;
      const kind = o.ai && o.ai.kind;
      if (o.dead) { o.vx *= .95; o.vy *= .95; o.x += o.vx * dt; o.y += o.vy * dt; if (o.ai) { o.ai = null; o.siren = false; } continue; }
      const px = o.x, py = o.y;
      if (kind === 'traffic') AI.updateTraffic(o, dt, obstacles);
      else if (kind === 'linie') Transit.drive(o, dt, obstacles);
      else if (kind === 'police') { o.ai.soft = !!(S.job && S.job.step && S.job.step.k === 'escape'); AI.updatePolice(o, dt, f, stars(), o.ai.soft); }
      else if (!kind) {
        if (Math.abs(o.vx) + Math.abs(o.vy) < .05 && Math.abs(o.w) < .05) continue;
        o.surf = 'road';
        Ent.drive(o, { thr: 0, steer: 0, hand: true }, dt);
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (kind === 'police' || !kind || (kind === 'traffic' && o.ai && o.ai.knock > 0)) Ent.collideStatic(o, px, py, kind !== 'traffic');
      for (const c of Ent.train.st.cars) if (Math.abs(c.x - o.x) < 14 && Math.abs(c.y - o.y) < 14) {
        const th = Ent.train.hit(o.x, o.y, o.r);
        if (th) { o.x += th.nx * th.pen; o.y += th.ny * th.pen; o.vx = th.nx * 9; o.vy = th.ny * 9; if (o.ai && o.ai.kind === 'traffic') o.ai.knock = 1.5; }
      }
    }
    updateRide();
    // AI-AI contacts near the player
    const close = Ent.vehicles.filter(o => o !== player.vehicle && Math.abs(o.x - f.x) < 90 && Math.abs(o.y - f.y) < 70);
    const squeezing = o => o.ai && o.ai.ghost > 0;
    for (let i = 0; i < close.length; i++) for (let j = i + 1; j < close.length; j++)
      if (!squeezing(close[i]) && !squeezing(close[j]) && !close[i].crushed && !close[j].crushed) Ent.collidePair(close[i], close[j]);

    // vehicles on fire
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
      const o = Ent.vehicles[i];
      if (!o.crushed && o.hp < 45 && R() < (o.hp < 20 ? .4 : .15)) Ent.smoke(o.x + Math.cos(o.a) * o.type.len * .35, o.y + Math.sin(o.a) * o.type.len * .35, o.hp < 20);
      if (!o.dead || o.burn <= 0) continue;
      o.burn -= dt;
      if (!o.blown && o.burn < 1.6) {
        o.blown = true; Ent.explode(o); Sound.crash(40); o.colour = '#35302c';
        if (dist(o.x, o.y, f.x, f.y) < 60) Render.cam.shake = 1.8;
      }
      if (R() < .7) Ent.fire(o.x, o.y);
      if (R() < .4) Ent.smoke(o.x, o.y, true, true);
      if (o === player.vehicle && o.burn < 4) { o.vx = o.vy = 0; enterExit(); UI.popup('Raus da! Der Wagen brennt.', '#ff8a7a'); }
    }

    // people
    const movers = Ent.vehicles.filter(o => Math.abs(o.x - f.x) < 100 && Math.abs(o.y - f.y) < 80);
    for (const p of Ent.peds) {
      Ent.updatePed(p, dt, movers);
      const v = player.vehicle;
      if (!v && !player.ride) bump(p);
      if (!v || p.down > 0 || Math.abs(p.x - v.x) > 8 || Math.abs(p.y - v.y) > 8) continue;
      const c = Math.cos(v.a), s = Math.sin(v.a);
      for (const off of v.offs) {
        const ox = v.x + c * off, oy = v.y + s * off, d = dist(ox, oy, p.x, p.y);
        if (d >= v.r + .35 || d < .01) continue;
        p.x += (p.x - ox) / d * (v.r + .35 - d); p.y += (p.y - oy) / d * (v.r + .35 - d);
        if (Ent.speedOf(v) > 4.5 && !p.fixed) {
          p.down = 2.2; p.a = v.a; deed('knocked');
          UI.popup(pick(['«Autsch!»', '«Spinnst du?!»', '«Mein Znüni!»', '«Hesch Tomate uf de Auge?»']), '#fff');
          Sound.crash(3);
          crime(27, 'Fussgänger umgefahren');
        }
        break;
      }
    }

    medienhaus(input);
    updateHome(dt);
    updateJob(dt, input);
    updatePolice(dt);
    interact();
    stunts(dt);
    updateRoute(dt);
    AI.populate(dt, focus(), false);
    Transit.update(dt, focus(), false);
    Ent.updateEffects(dt);
  }

  return { trainOpen, departure, homes, home, SHOP, TUNING, rentHome, leaveHome, buyVehicle, tune, pay, canBuy, startService, owned, startTutorial, tutorialNext, hijack, nearestLineBus, leaveBus, save, persist, player, S, stars, focus, reset, update, enterExit, nearestCar, startStory, startCourier, startStreets, startLap,
    endJob, welcome, officers, targets, storyMarker, collectibles, garages, radars, policeStation, crime, money, teleport, spawnNear,
    resetSave() { Object.assign(save, defaults()); persist(); clearOwned(); } };
})();
