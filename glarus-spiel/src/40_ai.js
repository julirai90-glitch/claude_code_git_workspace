// ---------- AI: traffic, parked cars, pedestrians, police, race rivals ----------
const AI = (() => {
  const { nodes } = World;
  const settings = { traffic: Render.touchDevice ? 30 : 50, peds: Render.touchDevice ? 22 : 38 };

  function laneOffset(e) { return (e.r.f & 2) ? 0 : clamp(e.r.w / 4, .9, 2); }
  function lanePoint(from, to) {
    const a = nodes[from], b = nodes[to];
    const e = a.e.find(e => e.to === to);
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const off = e ? laneOffset(e) : 0;
    // y grows southwards, so (-dy, dx) is the driver's right-hand side
    return { x: b.x - dy / l * off, y: b.y + dx / l * off, node: to, k: e ? e.r.k : 2 };
  }
  // Dead ends (and the stubs leading to them): traffic only turns in there if there is no other way.
  const deadEnd = new Uint8Array(nodes.length);
  (function prune() {
    const degree = nodes.map(n => n.e.filter(World.trafficEdge).length);
    const queue = degree.map((d, i) => d <= 1 ? i : -1).filter(i => i >= 0);
    while (queue.length) {
      const u = queue.pop();
      if (deadEnd[u]) continue;
      deadEnd[u] = 1;
      for (const e of nodes[u].e) if (World.trafficEdge(e) && !deadEnd[e.to] && --degree[e.to] <= 1) queue.push(e.to);
    }
  })();
  function nextNode(from, at) {
    const n = nodes[at], came = nodes[from];
    const h = Math.atan2(n.y - came.y, n.x - came.x);
    // while the Landsgemeinde benches stand, traffic keeps off the Zaunplatz
    const ringFree = e => !(TOWN.ring && World.benchesUp() && segDist2(TOWN.ring.x, TOWN.ring.y, n.x, n.y, nodes[e.to].x, nodes[e.to].y) < 28 * 28);
    let opts = n.e.filter(e => e.to !== from && World.trafficEdge(e) && (!(e.r.f & 2) || e.fwd) && ringFree(e));
    const through = opts.filter(e => !deadEnd[e.to]);
    if (through.length) opts = through;
    if (!opts.length) return from;
    const weights = opts.map(e => .25 + Math.max(0, Math.cos(angDiff(h, Math.atan2(nodes[e.to].y - n.y, nodes[e.to].x - n.x)))) ** 2);
    let r = R() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < opts.length; i++) if ((r -= weights[i]) <= 0) return opts[i].to;
    return opts[0].to;
  }
  function extendRoute(ai) {
    while (ai.way.length < 3) {
      const to = nextNode(ai.prev, ai.last);
      ai.way.push(lanePoint(ai.last, to));
      ai.prev = ai.last; ai.last = to;
    }
  }

  function attachTraffic(v, from, to) {
    v.ai = { kind: 'traffic', prev: from, last: to, way: [lanePoint(from, to)], wait: 0, ghost: 0, knock: 0, stopped: 0 };
    extendRoute(v.ai);
    v.driver = true;
  }

  // Shared path follower: grips like on rails, so AI cars never slide off the road.
  function follow(v, tx, ty, want, dt) {
    const target = Math.atan2(ty - v.y, tx - v.x);
    const diff = angDiff(v.a, target);
    const sharp = Math.abs(diff);
    const goal = want * clamp(1 - sharp * .62, .28, 1);
    let sp = Ent.forwardSpeed(v);
    const pursuit = v.ai && v.ai.kind === 'police';
    sp += clamp(goal - sp, -22 * dt, v.type.acc * (pursuit && !v.ai.soft ? 1.15 : .65) * dt);
    const rate = v.type.turn * 1.25 * clamp(Math.abs(sp) / 5, .25, 1);
    v.a += clamp(diff, -rate * dt, rate * dt);
    const blend = Math.min(1, 9 * dt);
    v.vx += (Math.cos(v.a) * sp - v.vx) * blend;
    v.vy += (Math.sin(v.a) * sp - v.vy) * blend;
    v.braking = goal < sp - 2;
  }

  function blocked(v, look, obstacles) {
    const c = Math.cos(v.a), s = Math.sin(v.a);
    let near = 1e9;
    const test = (x, y, rad) => {
      const dx = x - v.x, dy = y - v.y;
      if (Math.abs(dx) > look + 12 || Math.abs(dy) > look + 12) return;
      const lx = dx * c + dy * s, ly = -dx * s + dy * c;
      if (lx > 0 && lx < look + rad && Math.abs(ly) < v.type.wid / 2 + rad * .65 + .2) near = Math.min(near, lx - rad);
    };
    for (const o of obstacles.vehicles) if (o !== v && !o.crushed) {
      const oc = Math.cos(o.a), os = Math.sin(o.a);
      for (const off of o.offs) test(o.x + oc * off, o.y + os * off, o.r);
    }
    for (const p of obstacles.peds) test(p.x, p.y, .5);
    if (obstacles.player) test(obstacles.player.x, obstacles.player.y, .6);
    for (const car of Ent.train.st.cars) {
      const cc = Math.cos(car.a), cs = Math.sin(car.a);
      for (let o = -car.len / 2; o <= car.len / 2; o += 3) test(car.x + cc * o, car.y + cs * o, 2.4);
    }
    return near;
  }

  function updateTraffic(v, dt, obstacles) {
    const ai = v.ai;
    if (ai.knock > 0) { // just got hit: roll freely, then carry on
      ai.knock -= dt;
      Ent.drive(v, { thr: 0, steer: 0, hand: false }, dt);
      return;
    }
    const wp = ai.way[0];
    const d = dist(v.x, v.y, wp.x, wp.y);
    const passed = (wp.x - v.x) * Math.cos(v.a) + (wp.y - v.y) * Math.sin(v.a) < 0 && d < 9;
    if (d < 4.2 || passed) { ai.way.shift(); extendRoute(ai); }
    else if (d > 60) { // pushed far off course: head back to the closest junction
      const n = World.nearestNode(v.x, v.y, World.isTrafficNode);
      ai.prev = n; ai.last = nextNode(n, n);
      ai.way = [lanePoint(ai.prev, ai.last)];
      extendRoute(ai);
    }
    let want = [14, 12, 9, 5.5][wp.k] || 8;
    if (v.type.id === 'bus' || v.type.id === 'traktor') want *= .75;
    want = Math.min(want, v.type.max * (v.type.id === 'velo' || v.type.id === 'ebike' ? .65 : 1));
    const speed = Math.max(0, Ent.forwardSpeed(v));
    if (speed < .6) ai.stopped += dt; else if (speed > 2.5) ai.stopped = 0;
    if (ai.ghost > 0) ai.ghost -= dt;
    else {
      const gap = blocked(v, v.type.len / 2 + 3 + speed * .9, obstacles);
      if (gap < 1e9) {
        want = Math.max(0, (gap - v.type.len / 2 - 1.6) * 1.4);
        if (want < .5) { want = 0; ai.wait += dt; } else ai.wait = 0;
        // break deadlocks: the longer a car has been standing, the sooner it just squeezes through
        if (ai.wait > (ai.stopped > 7 ? 1 : 3.5 + (v.id % 5) * .5)) { ai.ghost = 2.5; ai.wait = 0; }
      } else ai.wait = 0;
    }
    const t = ai.way[0];
    follow(v, t.x, t.y, want, dt);
  }

  // ----- police -----
  function attachPolice(v) {
    v.ai = { kind: 'police', path: null, i: 0, repath: 0, stuck: 0, back: 0, knock: 0, careful: 0 };
    v.driver = true; v.siren = true;
  }
  function updatePolice(v, dt, target, stars, soft) {
    const ai = v.ai;
    if (stars === 0) { // off duty: drive away like normal traffic
      v.siren = false;
      const n = World.nearestNode(v.x, v.y, World.isTrafficNode);
      attachTraffic(v, n, nextNode(n, n));
      return;
    }
    // they keep pace with a fleeing car (sports cars and the turbo can still pull away on a straight)
    const fleeing = target.vehicle ? target.speed : 0;
    // in the story's escape job they stay as mild as they used to be, so it remains winnable
    const top = soft ? 21 + stars * 3 : Math.max(22 + stars * 3, Math.min(fleeing + 3 + stars, 38 + stars * 2));
    if (ai.back > 0) {
      ai.back -= dt;
      Ent.drive(v, { thr: -1, steer: ai.turn, hand: false }, dt);
      return;
    }
    const d = dist(v.x, v.y, target.x, target.y);
    let tx, ty;
    ai.careful -= dt;
    // straight at the target only if both flanks of the car have a clear line too
    const ox = -(target.y - v.y) / (d || 1) * 1.1, oy = (target.x - v.x) / (d || 1) * 1.1;
    if (d < 55 && !(ai.careful > 0) && World.lineOfSight(v.x + ox, v.y + oy, target.x, target.y) && World.lineOfSight(v.x - ox, v.y - oy, target.x, target.y)) {
      const lead = soft ? clamp(d / 40, 0, .8) : clamp(d / 30, .15, 1.1); // aim where the car will be, which makes them ram it
      tx = target.x + (target.vx || 0) * lead; ty = target.y + (target.vy || 0) * lead;
      ai.path = null;
    } else {
      ai.repath -= dt;
      if (!ai.path || ai.repath <= 0) {
        // head for where the car is going, not where it was (from two stars on)
        const ahead = !soft && stars >= 2 && target.vehicle ? clamp(d / 25, 0, 2.5) : 0;
        ai.path = World.routeFrom(v.x, v.y, World.nearestNode(target.x + (target.vx || 0) * ahead, target.y + (target.vy || 0) * ahead));
        ai.i = 0; ai.repath = 1.3 + R() * .5;
      }
      if (ai.path) {
        // advance to the next node once reached; a small radius keeps the car inside narrow lanes
        while (ai.i < ai.path.length - 1) {
          const n = nodes[ai.path[ai.i]], m = nodes[ai.path[ai.i + 1]];
          const d0 = dist(v.x, v.y, n.x, n.y);
          // already on the following segment (not merely beside a corner)
          const beyond = segDist2(v.x, v.y, n.x, n.y, m.x, m.y) < 5 && SEG.t > .05;
          if (d0 < 3.8 || beyond) ai.i++; else break;
        }
        tx = nodes[ai.path[ai.i]].x; ty = nodes[ai.path[ai.i]].y;
      } else { tx = target.x; ty = target.y; }
    }
    const stopAt = target.vehicle ? (v.type.len + target.vehicle.type.len) / 2 + .9 : 3.2;
    const slow = (target.speed || 0) < 3 && d < 25;
    const want = slow && d < stopAt ? 0 : slow ? clamp((d - stopAt) * 1.6 + 2.5, 2.5, top) : top;
    follow(v, tx, ty, want, dt);
    if (want > 0 && Ent.speedOf(v) < 1.6) ai.stuck += dt; else ai.stuck = 0;
    if (ai.stuck > 1.4) { ai.stuck = 0; ai.back = .9; ai.turn = R() < .5 ? -1 : 1; ai.path = null; ai.careful = 4; }
  }

  // ----- race rival: follows a fixed node path -----
  function attachRival(v, path, pace) {
    v.ai = { kind: 'rival', path, i: 0, pace, stuck: 0, knock: 0, done: false };
    v.driver = true; v.keep = true;
  }
  function updateRival(v, dt, go) {
    const ai = v.ai;
    if (!go || ai.done) { follow(v, v.x + Math.cos(v.a), v.y + Math.sin(v.a), 0, dt); return; }
    const pt = i => nodes[ai.path[Math.min(i, ai.path.length - 1)]];
    while (ai.i < ai.path.length && dist(v.x, v.y, pt(ai.i).x, pt(ai.i).y) < 8) ai.i++;
    if (ai.i >= ai.path.length) { ai.done = true; return; }
    // slow down ahead of corners
    let bend = 0, l = 0;
    for (let i = ai.i; i < ai.path.length - 1 && l < 28; i++) {
      const a = pt(i - 1 < 0 ? 0 : i - 1), b = pt(i), c = pt(i + 1);
      bend += Math.abs(angDiff(Math.atan2(b.y - a.y, b.x - a.x), Math.atan2(c.y - b.y, c.x - b.x)));
      l += dist(b.x, b.y, c.x, c.y);
    }
    const want = Math.max(Math.min(9, ai.pace), ai.pace * (1 - clamp(bend * .38, 0, .62)));
    follow(v, pt(ai.i).x, pt(ai.i).y, want, dt);
    if (Ent.speedOf(v) < 2) ai.stuck += dt; else ai.stuck = 0;
    if (ai.stuck > 2.5) { const n = pt(ai.i); v.x = n.x; v.y = n.y; ai.stuck = 0; }
  }

  // ----- parked cars: fixed slots, spawned when the camera comes near -----
  const slots = [], slotGrid = new Grid(80);
  (function makeSlots() {
    const q = rng(20261128);
    const free = (x, y, a) => {
      for (const o of [-2, 0, 2]) {
        const px = x + Math.cos(a) * o, py = y + Math.sin(a) * o;
        if (World.insideBuilding(px, py) || World.insideBuilding(px - Math.sin(a), py + Math.cos(a)) || World.insideBuilding(px + Math.sin(a), py - Math.cos(a))) return false;
        if (World.areaAt(px, py) === 'water') return false;
      }
      return !slotGrid.query(x - 3, y - 3, x + 3, y + 3, []).some(s => dist(s.x, s.y, x, y) < 4.2);
    };
    const add = (x, y, a) => {
      if (!free(x, y, a)) return;
      const r = q();
      const type = r < .36 ? 'klein' : r < .65 ? 'limo' : r < .74 ? 'transporter' : r < .80 ? 'sport' : r < .83 ? 'taxi' : r < .86 ? 'traktor' : r < .90 ? 'velo' : r < .94 ? 'ebike' : 'motorrad';
      const s = { x, y, a, type, colour: null, v: null, used: false };
      slots.push(s); slotGrid.add(s, x, y, x, y);
    };
    for (const area of World.areas) {
      if (area.l !== 'parking') continue;
      const p = area.rings[0];
      let best = 0, ang = 0;
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length, l = dist(p[i], p[i + 1], p[j], p[j + 1]);
        if (l > best) { best = l; ang = Math.atan2(p[j + 1] - p[i + 1], p[j] - p[i]); }
      }
      const cx = (area.bb[0] + area.bb[2]) / 2, cy = (area.bb[1] + area.bb[3]) / 2;
      const rad = Math.min(60, Math.hypot(area.bb[2] - area.bb[0], area.bb[3] - area.bb[1]) / 2);
      let n = 0;
      for (let u = -rad; u <= rad && n < 14; u += 2.9) for (let w = -rad; w <= rad && n < 14; w += 7) {
        const x = cx + Math.cos(ang) * u - Math.sin(ang) * w, y = cy + Math.sin(ang) * u + Math.cos(ang) * w;
        if (q() < .45 && inRing(x, y, p)) { const before = slots.length; add(x, y, ang + Math.PI / 2 * (q() < .5 ? 1 : -1)); n += slots.length - before; }
      }
    }
    // bike stands the town asks for: a row of bikes and motorbikes around a point
    for (const rack of TOWN.racks || []) {
      let k = 0;
      for (let r = 3; r < 30 && k < rack.n; r += 2.5) for (let i = 0; i < 16 && k < rack.n; i++) {
        const a = i / 16 * Math.PI * 2, x = rack.x + Math.cos(a) * r, y = rack.y + Math.sin(a) * r;
        const rd = World.roadAt(x, y, 0);
        if (rd && rd.k !== 4) continue;
        const before = slots.length;
        add(x, y, a + Math.PI / 2);
        if (slots.length > before) { slots[slots.length - 1].type = rack.types[k % rack.types.length]; k++; }
      }
    }
    // squares: mostly bikes, now and then a car or a delivery van
    for (const area of World.areas) {
      if (area.l !== 'plaza') continue;
      const p = area.rings[0], w = area.bb[2] - area.bb[0], h = area.bb[3] - area.bb[1];
      const n = Math.min(12, Math.round(w * h / 260));
      for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
        const x = area.bb[0] + q() * w, y = area.bb[1] + q() * h;
        const rd = World.roadAt(x, y, 0);
        if (!inRing(x, y, p) || (rd && rd.k !== 4)) continue;
        const before = slots.length, r = q();
        add(x, y, q() * Math.PI * 2);
        if (slots.length > before) { slots[slots.length - 1].type = r < .62 ? 'velo' : r < .75 ? 'ebike' : r < .88 ? 'klein' : 'transporter'; k++; }
      }
    }
    // pedestrian lanes of the old town: bikes against the house walls, rarely a delivery van
    for (const r of World.roads) {
      if (r.k !== 4) continue;
      for (let i = 0; i + 2 < r.p.length; i += 2) {
        const dx = r.p[i + 2] - r.p[i], dy = r.p[i + 3] - r.p[i + 1], l = Math.hypot(dx, dy);
        for (let t = 4; t < l - 4; t += 5) {
          if (r.w < 5 || q() > .22) continue;
          const side = q() < .5 ? 1 : -1, off = r.w / 2 - .6, rr = q();
          const x = r.p[i] + dx * t / l - dy / l * off * side, y = r.p[i + 1] + dy * t / l + dx / l * off * side;
          const type = rr < .7 ? 'velo' : rr < .84 ? 'ebike' : rr < .93 ? 'transporter' : 'klein';
          const before = slots.length;
          add(x, y, type === 'velo' || type === 'ebike' ? Math.atan2(dy, dx) + Math.PI / 2 * side : Math.atan2(dy, dx));
          if (slots.length > before) slots[slots.length - 1].type = type;
        }
      }
    }
    // kerbside parking on residential streets
    for (const r of World.roads) {
      if (r.k !== 2 || r.f & 1) continue;
      for (let i = 0; i + 2 < r.p.length; i += 2) {
        const dx = r.p[i + 2] - r.p[i], dy = r.p[i + 3] - r.p[i + 1], l = Math.hypot(dx, dy);
        if (l < 14) continue;
        // several cars per long segment, clear of the junctions at both ends
        for (let t = 7; t < l - 7; t += 6) {
        if (q() > .25) continue;
        const side = q() < .5 ? 1 : -1, off = r.w / 2 + .85;
        const x = r.p[i] + dx * t / l - dy / l * off * side, y = r.p[i + 1] + dy * t / l + dx / l * off * side;
        const h = World.roadAt(x - dy / l * side, y + dx / l * side * 1, 0);
        if (!h) add(x, y, Math.atan2(dy, dx) + (side > 0 ? 0 : Math.PI));
        }
      }
    }
  })();

  // tractors wait along farm tracks
  (function farmSlots() {
    const q = rng(77);
    let n = 0;
    for (const r of World.roads) {
      if (r.k !== 5 || r.p.length < 4 || q() > .3 || n > 60) continue;
      const dx = r.p[2] - r.p[0], dy = r.p[3] - r.p[1], l = Math.hypot(dx, dy);
      if (l < 8) continue;
      const x = r.p[0] + dx / 2, y = r.p[1] + dy / 2, area = World.areaAt(x, y);
      if (World.insideBuilding(x, y) || area === 'forest' || area === 'water') continue;
      const s = { x, y, a: Math.atan2(dy, dx), type: 'traktor', colour: null, v: null, used: false };
      slots.push(s); slotGrid.add(s, x, y, x, y); n++;
    }
  })();
  // tanks on the military grounds, spread out, always where a track leads
  (function tankSlots() {
    if (!TOWN.tanks) return;
    const grounds = World.areas.filter(a => a.l === 'military');
    const inside = n => grounds.some(a => inRing(n.x, n.y, a.rings[0]));
    const cand = World.nodes.filter(n => n.e.length && n.comp === World.mainComp && inside(n) && !World.insideBuilding(n.x, n.y));
    const chosen = [];
    for (const gap of [220, 120, 60]) for (const n of cand) {
      if (chosen.length >= 6) break;
      if (chosen.every(m => dist(m.x, m.y, n.x, n.y) > gap)) chosen.push(n);
    }
    for (const n of chosen) {
      const to = nodes[n.e[0].to], a = Math.atan2(to.y - n.y, to.x - n.x);
      const x = n.x - Math.sin(a) * 3.5, y = n.y + Math.cos(a) * 3.5;
      const clear = !World.insideBuilding(x, y);
      const s = { x: clear ? x : n.x, y: clear ? y : n.y, a, type: 'panzer', colour: null, v: null, used: false };
      slots.push(s); slotGrid.add(s, s.x, s.y, s.x, s.y);
    }
  })();

  const onScreen = (x, y, pad = 8) => {
    const c = Render.cam;
    return Math.abs(x - c.x) < Render.vw / 2 / c.s + pad && Math.abs(y - c.y) < Render.vh / 2 / c.s + pad;
  };

  let slotTimer = 0, popTimer = 0;
  function populate(dt, focus, initial) {
    if ((slotTimer -= dt) <= 0) {
      slotTimer = .4;
      for (const s of slotGrid.query(focus.x - 150, focus.y - 150, focus.x + 150, focus.y + 150, [])) {
        if (s.v || s.used || (!initial && onScreen(s.x, s.y)) || dist(s.x, s.y, focus.x, focus.y) > 150) continue;
        if (Ent.vehicles.some(v => dist(v.x, v.y, s.x, s.y) < 5)) continue;
        if (TOWN.ring && World.benchesUp() && dist(s.x, s.y, TOWN.ring.x, TOWN.ring.y) < 31) continue; // no parking on the Landsgemeinde ring
        s.v = Ent.makeVehicle(s.type, s.x, s.y, s.a, s.colour);
        s.colour = s.v.colour; s.v.slot = s;
      }
    }
    // cull far away
    for (let i = Ent.vehicles.length - 1; i >= 0; i--) {
      const v = Ent.vehicles[i];
      if (v.keep || v === focus.vehicle) continue;
      const d = dist(v.x, v.y, focus.x, focus.y);
      const limit = v.ai && v.ai.kind === 'police' ? 330 : 230;
      const stuckAway = v.ai && v.ai.kind === 'traffic' && v.ai.stopped > 6 && !onScreen(v.x, v.y);
      if (d > limit || stuckAway) {
        if (v.slot) {
          // tanks are restocked, everything else stays gone once it was moved
          if (v.slot.type !== 'panzer' && (dist(v.x, v.y, v.slot.x, v.slot.y) > 3 || v.dead)) v.slot.used = true;
          v.slot.v = null;
        }
        Ent.vehicles.splice(i, 1);
      }
    }
    for (let i = Ent.peds.length - 1; i >= 0; i--) {
      const p = Ent.peds[i];
      if (!p.fixed && dist(p.x, p.y, focus.x, focus.y) > 150) Ent.peds.splice(i, 1);
    }
    if ((popTimer -= dt) > 0) return;
    popTimer = .25;
    const traffic = Ent.vehicles.filter(v => v.ai && v.ai.kind === 'traffic').length;
    const around = World.nodeGrid.query(focus.x - 180, focus.y - 180, focus.x + 180, focus.y + 180, []);
    if (!around.length) return;
    let budget = initial ? 120 : 4;
    const wanted = Math.round(settings.traffic * (Render.quality.low ? .6 : 1));
    for (let k = traffic; k < wanted && budget > 0; k++, budget--) {
      for (let tries = 0; tries < 8; tries++) {
        const n = pick(around);
        const d = dist(n.x, n.y, focus.x, focus.y);
        if (d > 165 || d < (initial ? 14 : 45) || (!initial && onScreen(n.x, n.y))) continue;
        const e = pick(n.e);
        if (!World.trafficEdge(e) || ((e.r.f & 2) && !e.fwd) || deadEnd[e.to]) continue;
        const to = nodes[e.to];
        const a = Math.atan2(to.y - n.y, to.x - n.x), off = laneOffset(e);
        const x = n.x - Math.sin(a) * off, y = n.y + Math.cos(a) * off;
        if (Ent.vehicles.some(v => dist(v.x, v.y, x, y) < 9)) continue;
        if (TOWN.ring && World.benchesUp() && dist(x, y, TOWN.ring.x, TOWN.ring.y) < 40) continue;
        const r = R();
        const patrols = Ent.vehicles.filter(v => v.type.id === 'polizei' && v.ai).length;
        let type = patrols < 2 && R() < .3 ? 'polizei' : r < .27 ? 'klein' : r < .55 ? 'limo' : r < .65 ? 'transporter' : r < .71 ? 'sport' : r < .76 ? 'taxi' : r < .81 ? 'bus' : r < .86 ? 'traktor' : r < .93 ? 'velo' : 'motorrad';
        if (type === 'bus' && MAP.bus) type = 'limo';
        const v = Ent.makeVehicle(type, x, y, a);
        attachTraffic(v, n.i, e.to);
        v.vx = Math.cos(a) * 6; v.vy = Math.sin(a) * 6;
        break;
      }
    }
    const walkers = Ent.peds.filter(p => !p.fixed).length;
    // in and near a crowded quarter there are more people, placed mostly inside it and closer by
    // the busiest zone within reach decides
    const crowd = TOWN.crowds.filter(c => dist(c.x, c.y, focus.x, focus.y) < c.r + 60).sort((a, b) => b.factor - a.factor)[0];
    const people = Math.round(settings.peds * (crowd ? crowd.factor : 1) * (Render.quality.low ? .6 : 1));
    const inCrowd = crowd ? around.filter(n => dist(n.x, n.y, crowd.x, crowd.y) < crowd.r) : [];
    budget = initial ? 260 : crowd ? 8 : 3;
    for (let k = walkers; k < people && budget > 0; k++, budget--) {
      for (let tries = 0; tries < 10; tries++) {
        const n = pick(inCrowd.length && R() < .85 ? inCrowd : around);
        const d = dist(n.x, n.y, focus.x, focus.y);
        if (d > (crowd ? 90 : 120) || d < (crowd ? 6 : 12) || (!initial && onScreen(n.x, n.y, 2))) continue;
        const opts = n.e.filter(Ent.walkable);
        if (!opts.length) continue;
        const e = pick(opts);
        const p = Ent.makePed(n.x, n.y);
        p.from = n.i; p.to = e.to;
        if (crowd && dist(n.x, n.y, crowd.x, crowd.y) < crowd.r) p.zone = crowd;
        const to = nodes[e.to], t = R(), off = e.r.k <= 4 ? p.side * (e.r.w / 2 + .8) : 0, l = e.len || 1;
        p.x = lerp(n.x, to.x, t) - (to.y - n.y) / l * off; p.y = lerp(n.y, to.y, t) + (to.x - n.x) / l * off;
        if (World.insideBuilding(p.x, p.y)) Ent.peds.pop();
        break;
      }
    }
  }

  function reset() { for (const s of slots) { s.v = null; s.used = false; } slotTimer = popTimer = 0; }

  return { blocked, settings, slots, attachTraffic, attachPolice, attachRival, updateTraffic, updatePolice, updateRival, populate, reset, onScreen, follow };
})();
