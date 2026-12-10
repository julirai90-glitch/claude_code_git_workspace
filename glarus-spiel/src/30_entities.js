// ---------- vehicles, people, trains, effects ----------
const TYPES = {
  klein: { id: 'klein', name: 'Kleinwagen', len: 3.7, wid: 1.75, max: 35, acc: 13, grip: 9.5, turn: 2.9, mass: 1 },
  limo: { id: 'limo', name: 'Limousine', len: 4.7, wid: 1.9, max: 42, acc: 14, grip: 9, turn: 2.6, mass: 1.25 },
  taxi: { id: 'taxi', name: 'Taxi', len: 4.7, wid: 1.9, max: 40, acc: 14, grip: 9, turn: 2.7, mass: 1.25 },
  sport: { id: 'sport', name: 'Sportwagen', len: 4.4, wid: 1.95, max: 54, acc: 22, grip: 7.6, turn: 2.9, mass: 1.1 },
  transporter: { id: 'transporter', name: 'Lieferwagen', len: 5.4, wid: 2.15, max: 31, acc: 9.5, grip: 8, turn: 2.2, mass: 1.9 },
  bus: { id: 'bus', name: 'Ortsbus', len: 10.4, wid: 2.55, max: 24, acc: 6.5, grip: 9, turn: 1.6, mass: 4.5 },
  traktor: { id: 'traktor', name: 'Traktor', len: 4.1, wid: 2.25, max: 15, acc: 8, grip: 12, turn: 2.4, mass: 2.6, offroad: true },
  velo: { id: 'velo', name: 'Velo', len: 1.9, wid: .75, max: 11, acc: 6.5, grip: 11, turn: 3.4, mass: .3, bike: true, silent: true },
  ebike: { id: 'ebike', name: 'E-Bike', len: 1.9, wid: .75, max: 13.5, acc: 9, grip: 11, turn: 3.4, mass: .32, bike: true, silent: true },
  goldvelo: { id: 'velo', name: 'Goldenes Redaktionsvelo', len: 1.9, wid: .75, max: 19, acc: 11, grip: 11, turn: 3.4, mass: .3, bike: true, silent: true },
  motorrad: { id: 'motorrad', name: 'Motorrad', len: 2.3, wid: .9, max: 47, acc: 19, grip: 8.6, turn: 3.2, mass: .5, bike: true },
  panzer: { id: 'panzer', name: 'Panzer', len: 7.2, wid: 3.5, max: 13.5, acc: 5.5, grip: 14, turn: 1.25, mass: 30, offroad: true, tank: true },
  polizei: { id: 'polizei', name: 'Polizeiauto', len: 4.7, wid: 1.9, max: 43, acc: 17, grip: 9.5, turn: 2.8, mass: 1.5 },
};
const PAINT = ['#c8312b', '#2f5fae', '#e8e8e4', '#2b2d33', '#8d9399', '#3c7d4f', '#d8932b', '#6e3c8c', '#1f8a96', '#b9bec6'];

const Ent = (() => {
  const vehicles = [], peds = [], particles = [], skids = [];
  let nextId = 1;

  function makeVehicle(type, x, y, a, colour) {
    const t = TYPES[type];
    const r = t.wid / 2;
    const n = Math.max(2, Math.ceil((t.len - t.wid) / (t.wid * .8)) + 1);
    const offs = [];
    for (let i = 0; i < n; i++) offs.push(-(t.len / 2 - r) + i * (t.len - 2 * r) / (n - 1));
    const v = {
      id: nextId++, type: t, x, y, a, vx: 0, vy: 0, w: 0, r, offs, hp: 100,
      colour: colour || (type === 'taxi' ? '#e9e7df' : type === 'polizei' ? '#e9ebee' : type === 'bus' ? '#e9b51f'
        : type === 'traktor' ? pick(['#3c8a3f', '#b8352c']) : type === 'panzer' ? '#5d6b41' : pick(PAINT)),
      ai: null, driver: false, braking: false, siren: false, burn: 0, dead: false, slip: 0, tag: '', keep: false, inWater: 0,
    };
    vehicles.push(v);
    return v;
  }
  const speedOf = v => Math.hypot(v.vx, v.vy);
  const forwardSpeed = v => v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a);

  const grad = { x: 0, y: 0 };
  // Arcade physics for a player-driven or free-rolling vehicle.
  const NOTUNE = { engine: 0, armor: 0, turbo: 0 };
  function drive(v, ctl, dt) {
    const t = v.type, c = Math.cos(v.a), s = Math.sin(v.a), tune = v.tune || NOTUNE;
    const acc = t.acc * (1 + .18 * tune.engine); // tuned engines pull harder
    let vf = v.vx * c + v.vy * s, vr = -v.vx * s + v.vy * c;
    const surf = v.surf || 'road';
    let max = t.max * (1 + .12 * tune.engine), grip = t.grip, drag = .12;
    if (!t.offroad && surf === 'grass') { max *= .62; grip *= .55; drag = .35; }
    if (surf === 'ice') { grip *= t.tank ? .5 : .14; drag = .04; } // frozen lake: long slides
    if (surf === 'forest') { max *= t.offroad ? .75 : .28; grip *= .6; drag = t.offroad ? .2 : 1.4; }
    if (v.hp < 30) max *= .6;
    // hills: uphill costs speed, downhill pushes (much gentler on the road)
    if (World.hills) {
      const g = World.slope(v.x, v.y, grad), along = g.x * c + g.y * s, road = surf === 'road';
      vf -= along * (road ? 3.5 : 7) * (t.tank ? .3 : 1) * dt;
      if (!road && along * Math.sign(vf || 1) > 0) max *= Math.max(.25, 1 - Math.hypot(g.x, g.y) * (t.tank ? .5 : 1.1));
    }
    const boost = ctl.boost && !v.dead;
    if (boost) { max *= 1.3; if (vf > -1 && vf < max) vf += 17 * (1 + .35 * tune.turbo) * dt; }
    const thr = v.dead ? 0 : ctl.thr;
    v.braking = false;
    if (thr > 0) {
      if (vf < -.5) { vf += 30 * thr * dt / Math.sqrt(t.mass); v.braking = true; }
      else vf += acc * thr * Math.max(0, 1 - (vf / max) ** 2) * dt;
    } else if (thr < 0) {
      if (vf > .5) { vf += 30 * thr * dt / Math.sqrt(t.mass); v.braking = true; }
      else if (vf > -max * .28) vf += acc * .6 * thr * dt;
    }
    if (vf > max) vf -= (vf - max) * Math.min(1, 2 * dt);
    vf -= vf * drag * dt + Math.sign(vf) * Math.min(Math.abs(vf), (thr ? .4 : 2.2) * dt);
    if (ctl.hand) {
      grip = t.offroad ? grip * .6 : 1.25;
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), 2.5 * dt);
      vf += Math.sign(vf) * Math.min(Math.abs(vr) * .45, 7) * dt; // part of the sideways slide carries on forward
    }
    vr *= Math.exp(-grip * dt);
    v.slip = Math.abs(vr);
    v.vx = vf * c - vr * s;
    v.vy = vf * s + vr * c;
    const sp = Math.abs(vf);
    // tracks can turn on the spot
    let yaw = ctl.steer * t.turn * (t.tank ? (vf < -.5 ? -1 : 1) : clamp(vf / 5, -1, 1) / (1 + sp / 48));
    if (ctl.hand) yaw *= 1.45;
    v.w *= Math.exp(-6 * dt);
    v.a += (yaw + v.w) * dt;
  }

  const qe = [], qp = [];
  // Push a vehicle out of buildings, trees and water. Returns the hardest impact speed.
  function collideStatic(v, px, py, checkWater) {
    let impact = 0;
    const r = v.r;
    for (const off of v.offs) {
      const c = Math.cos(v.a), s = Math.sin(v.a);
      let cx = v.x + c * off, cy = v.y + s * off;
      const hit = (nx, ny, pen) => {
        v.x += nx * pen; v.y += ny * pen; cx += nx * pen; cy += ny * pen;
        const vn = v.vx * nx + v.vy * ny;
        if (vn < 0) {
          v.vx -= 1.25 * vn * nx; v.vy -= 1.25 * vn * ny;
          // friction grows with the force of the hit: grazing a wall lets the car slide along it
          const scrape = 1 - Math.min(.1, -vn * .012);
          v.vx *= scrape; v.vy *= scrape;
          impact = Math.max(impact, -vn);
          v.w += clamp((c * off * ny - s * off * nx) * -vn * .055, -2.2, 2.2);
          if (-vn > 4) sparks(cx - nx * r, cy - ny * r, -vn);
        }
      };
      for (const e of World.edgeGrid.query(cx - r, cy - r, cx + r, cy + r, qe)) {
        if (e.b.dead || (e.pass && World.passable(e, cx, cy))) continue;
        const d2 = segDist2(cx, cy, e.ax, e.ay, e.bx, e.by);
        if (d2 < r * r) {
          // a tank goes straight through sheds, garages and small houses
          if (v.type.tank && e.b.area <= SMALL && speedOf(v) > 1.2) { demolish(e.b); v.vx *= .82; v.vy *= .82; continue; }
          const d = Math.sqrt(d2);
          let nx = (cx - SEG.x) / (d || 1), ny = (cy - SEG.y) / (d || 1);
          let pen = r - d;
          // centre already inside the footprint: push back out through this edge
          if (inRing(cx, cy, e.b.p)) { nx = -nx; ny = -ny; pen = r + d; }
          hit(nx, ny, pen);
        }
      }
      for (const o of Render.props.query(cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2, qp)) {
        if (o.dead) continue;
        const rad = o.kind === 'fountain' ? 1.8 : .45;
        if (v.type.tank && o.kind === 'tree' && speedOf(v) > 1) {
          if (dist(o.x, o.y, cx, cy) < r + rad) { o.dead = true; fallen.push(o); debris(o.x, o.y, ['#3f6237', '#6b4a2a', '#577f47'], 14); }
          continue;
        }
        const d = dist(o.x, o.y, cx, cy);
        if (d < r + rad && d > .01) hit((cx - o.x) / d, (cy - o.y) / d, r + rad - d);
      }
      // world border
      if (cx < r) hit(1, 0, r - cx);
      if (cy < r) hit(0, 1, r - cy);
      if (cx > World.W - r) hit(-1, 0, cx - World.W + r);
      if (cy > World.H - r) hit(0, -1, cy - World.H + r);
    }
    // Safety net: a car must never end up inside a house (row houses share walls, there is no way out).
    const house = World.insideBuilding(v.x, v.y);
    if (house && !(v.type.tank && house.area <= SMALL) && !(World.roadAt(v.x, v.y, 0) && World.roadAt(v.x, v.y, 0).s.r.k <= 4)) {
      if (!World.insideBuilding(px, py)) { v.x = px; v.y = py; v.vx *= -.25; v.vy *= -.25; }
    }
    // too steep to climb (roads are always passable)
    if (World.hills && !World.roadAt(v.x, v.y, 1.5)) {
      const g = World.slope(v.x, v.y, grad);
      if (Math.hypot(g.x, g.y) > (v.type.tank ? 1 : .65) && (v.x - px) * g.x + (v.y - py) * g.y > 0) {
        v.x = px; v.y = py; impact = Math.max(impact, speedOf(v) * .25); v.vx *= -.3; v.vy *= -.3;
      }
    }
    if (checkWater) {
      const c = Math.cos(v.a), s = Math.sin(v.a), h = v.type.len * .35 * Math.sign(forwardSpeed(v) || 1);
      if (World.isWater(v.x + c * h, v.y + s * h, v.type.tank) && !World.isWater(px, py, v.type.tank)) {
        splash(v.x + c * h, v.y + s * h);
        if (api.onSplash) api.onSplash(v);
        v.x = px; v.y = py;
        impact = Math.max(impact, speedOf(v) * .6);
        v.vx *= -.35; v.vy *= -.35;
        v.inWater = 1;
      }
    }
    return impact;
  }

  function overlaps(a, b) {
    const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a);
    return a.offs.some(oa => b.offs.some(ob => dist(a.x + ca * oa, a.y + sa * oa, b.x + cb * ob, b.y + sb * ob) < a.r + b.r));
  }

  // ----- demolition (tank only): buildings and trees come back on restart -----
  const SMALL = 100, ruins = [], fallen = [];
  function debris(x, y, cols, n) {
    for (let i = 0; i < n; i++) particle({ x: x + (R() - .5) * 3, y: y + (R() - .5) * 3, vx: (R() - .5) * 13, vy: (R() - .5) * 13, life: .4 + R() * .6, r: .2 + R() * .35, col: pick(cols) });
  }
  function demolish(b) {
    if (b.dead) return;
    b.dead = true; ruins.push(b);
    debris(b.x, b.y, ['#a4503c', '#d9cdb4', '#6f6a68', '#8a5a3c'], 40);
    for (let i = 0; i < 10; i++) smoke(b.x + (R() - .5) * 6, b.y + (R() - .5) * 6, false, true);
    Render.invalidate(b.bb[0], b.bb[1], b.bb[2], b.bb[3]);
    if (typeof Sound !== 'undefined') Sound.crash(30);
    if (api.onDemolish) api.onDemolish(b);
  }
  function rebuild() {
    for (const b of ruins.splice(0)) { b.dead = false; Render.invalidate(b.bb[0], b.bb[1], b.bb[2], b.bb[3]); }
    for (const o of fallen.splice(0)) o.dead = false;
  }

  // Circle based vehicle-vehicle collision with impulse exchange.
  function collidePair(a, b) {
    const reach = (a.type.len + b.type.len) / 2;
    if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) return 0;
    if (a.type.tank !== b.type.tank) {
      const tank = a.type.tank ? a : b, other = tank === a ? b : a;
      if (overlaps(tank, other)) {
        if (other === api.keepSafe && !other.crushed) { /* bump, don't flatten */ } else if (!other.crushed && speedOf(tank) > .8) {
          other.crushed = other.dead = true; other.hp = 0; other.burn = 0; other.ai = null; other.siren = false; other.driver = false;
          if (api.onCrush) api.onCrush(other);
          debris(other.x, other.y, ['#222', other.colour, '#999'], 16); sparks(other.x, other.y, 8);
          if (typeof Sound !== 'undefined') Sound.crash(18);
          return 0;
        }
        if (other.crushed) return 0; // flat wrecks no longer block the tracks
      }
    }
    let impact = 0;
    const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a);
    for (const oa of a.offs) for (const ob of b.offs) {
      const ax = a.x + ca * oa, ay = a.y + sa * oa, bx = b.x + cb * ob, by = b.y + sb * ob;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d >= min || d < .001) continue;
      const nx = dx / d, ny = dy / d, pen = min - d;
      const ma = a.type.mass, mb = b.type.mass, wa = mb / (ma + mb), wb = ma / (ma + mb);
      a.x -= nx * pen * wa; a.y -= ny * pen * wa; b.x += nx * pen * wb; b.y += ny * pen * wb;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const j = -1.25 * rel / (1 / ma + 1 / mb);
        a.vx -= j * nx / ma; a.vy -= j * ny / ma; b.vx += j * nx / mb; b.vy += j * ny / mb;
        a.w += clamp((ca * oa * ny - sa * oa * nx) * rel * .04 * wa, -2, 2);
        b.w -= clamp((cb * ob * ny - sb * ob * nx) * rel * .04 * wb, -2, 2);
        impact = Math.max(impact, -rel);
        if (-rel > 4) sparks(ax + nx * a.r, ay + ny * a.r, -rel);
      }
    }
    return impact;
  }

  function damage(v, impact) {
    if (impact < 5 || v.dead) return;
    v.hp -= (impact - 5) * .85 / Math.sqrt(Math.max(1, v.type.mass)) * (v.type.tank ? .1 : 1) * (1 - .3 * ((v.tune && v.tune.armor) || 0)); // forgiving on purpose: wrecks should be rare
    if (v.hp <= 0) { v.hp = 0; v.dead = true; v.burn = 6; }
  }

  // ----- effects -----
  function particle(p) { if (particles.length < 260) particles.push(p); }
  function sparks(x, y, k) {
    for (let i = 0; i < Math.min(9, k); i++)
      particle({ x, y, vx: (R() - .5) * 14, vy: (R() - .5) * 14, life: .25 + R() * .2, r: .14, col: pick(['#ffd35a', '#fff2b0', '#ff9b3d']) });
  }
  function splash(x, y) {
    for (let i = 0; i < 26; i++)
      particle({ x, y, vx: (R() - .5) * 12, vy: (R() - .5) * 12, life: .4 + R() * .4, r: .3 + R() * .3, col: pick(['#bfe6f5', '#ffffff', '#7cc4e0']) });
  }
  function smoke(x, y, dark, big) {
    particle({ x: x + R() - .5, y: y + R() - .5, vx: R() - .2, vy: -1 - R(), life: .9 + R() * .7, r: (big ? 1 : .5) + R() * .4,
      col: dark ? 'rgba(45,42,40,.55)' : 'rgba(215,215,215,.4)', grow: 1.5 });
  }
  function fire(x, y) {
    particle({ x: x + (R() - .5) * 1.6, y: y + (R() - .5) * 1.6, vx: R() - .5, vy: -1.5 - R(), life: .35 + R() * .3, r: .4 + R() * .5,
      col: pick(['#ff7b1c', '#ffbe2e', '#e8421c']), grow: -.5 });
  }
  // A burnt-out wreck goes up once: flash, debris and a push for everything nearby. Nobody gets hurt.
  function explode(v) {
    for (let i = 0; i < 40; i++) fire(v.x + (R() - .5) * 3, v.y + (R() - .5) * 3);
    for (let i = 0; i < 18; i++) particle({ x: v.x, y: v.y, vx: (R() - .5) * 28, vy: (R() - .5) * 28, life: .5 + R() * .6, r: .18 + R() * .25, col: pick(['#222', v.colour, '#555']) });
    for (let i = 0; i < 12; i++) smoke(v.x, v.y, true, true);
    particle({ x: v.x, y: v.y, vx: 0, vy: 0, life: .22, r: 3, col: 'rgba(255,230,150,.85)', grow: 30 });
    for (const o of vehicles) {
      const d = dist(o.x, o.y, v.x, v.y);
      if (o === v || d > 9 || d < .1) continue;
      const k = (9 - d) / o.type.mass;
      o.vx += (o.x - v.x) / d * k; o.vy += (o.y - v.y) / d * k; o.w += (R() - .5) * 3;
      if (o.ai && o.ai.kind === 'traffic') o.ai.knock = 1.5;
    }
  }
  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.r = Math.max(.02, p.r + (p.grow || 0) * dt);
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = skids.length - 1; i >= 0; i--) if ((skids[i].life -= dt) <= 0) skids.splice(i, 1);
  }
  function skidMarks(v) {
    const c = Math.cos(v.a), s = Math.sin(v.a), back = -v.type.len * .3, side = v.type.wid * .42;
    const pts = [-side, side].map(o => [v.x + c * back - s * o, v.y + s * back + c * o]);
    if (v.lastSkid && dist(pts[0][0], pts[0][1], v.lastSkid[0][0], v.lastSkid[0][1]) < 4)
      for (let i = 0; i < 2; i++) skids.push({ x0: v.lastSkid[i][0], y0: v.lastSkid[i][1], x1: pts[i][0], y1: pts[i][1], life: 22 });
    v.lastSkid = pts;
    if (skids.length > 700) skids.splice(0, skids.length - 700);
  }

  // ----- pedestrians -----
  const SHIRTS = ['#d8453c', '#3468b8', '#e9b23a', '#4d9a63', '#8a4fb0', '#e5e2da', '#2f3540', '#d46a94', '#39a0a8'];
  const HAIR = ['#2b1d14', '#6b4a2a', '#c9a45a', '#1a1a1c', '#9b9b9b', '#8a3b22'];
  function makePed(x, y) {
    const p = { x, y, a: R() * TAU, shirt: pick(SHIRTS), hair: pick(HAIR), step: R() * 6, moving: true, down: 0,
      from: -1, to: -1, side: R() < .5 ? -1 : 1, jumpT: 0, jx: 0, jy: 0, flee: 0, speed: 1.1 + R() * .7, fixed: false };
    peds.push(p);
    return p;
  }
  const walkable = e => e.r.k >= 1 && e.r.k <= 6 && !(e.r.k === 3 && e.r.w > 3.8 && (e.r.f & 4));
  function pedTarget(p) {
    const a = World.nodes[p.from], b = World.nodes[p.to];
    const e = a.e.find(e => e.to === p.to);
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const off = e && e.r.k <= 4 ? p.side * (e.r.w / 2 + .8) : p.side * .4;
    // stay on the pavement unless that would lead into a house: then the other side, then the road
    for (const o of [off, -off, off * .4, 0]) {
      const x = b.x - dy / l * o, y = b.y + dx / l * o;
      if (o === 0 || (!World.insideBuilding(x, y) && !World.insideBuilding((x + p.x) / 2, (y + p.y) / 2))) return [x, y];
    }
  }
  function updatePed(p, dt, threats) {
    if (p.down > 0) { p.down -= dt; if (p.down <= 0) p.flee = 6; return; }
    if (p.fixed) { p.moving = false; return; }
    if (p.jumpT > 0) {
      p.jumpT -= dt;
      const nx = p.x + p.jx * dt, ny = p.y + p.jy * dt;
      if (!World.insideBuilding(nx, ny)) { p.x = nx; p.y = ny; }
      return;
    }
    // jump out of the way of fast vehicles
    for (const v of threats) {
      const dx = p.x - v.x, dy = p.y - v.y;
      if (Math.abs(dx) > 14 || Math.abs(dy) > 14) continue;
      const sp = speedOf(v);
      if (sp < 5) continue;
      const along = (dx * v.vx + dy * v.vy) / sp, across = (dx * v.vy - dy * v.vx) / sp;
      if (along > 0 && along < 2 + sp * .32 && Math.abs(across) < v.type.wid / 2 + 1) {
        if (R() < .9) {
          const sgn = across > 0 ? 1 : -1;
          p.jumpT = .34; p.jx = v.vy / sp * sgn * 7.5; p.jy = -v.vx / sp * sgn * 7.5; p.flee = 4;
          p.a = Math.atan2(p.jy, p.jx);
        }
        return;
      }
    }
    if (p.from < 0) return;
    if (p.flee > 0) p.flee -= dt;
    if (p.goal !== p.to + ':' + p.from) { p.goal = p.to + ':' + p.from; p.target = pedTarget(p); }
    const [tx, ty] = p.target;
    const d = dist(p.x, p.y, tx, ty);
    if (d < 1) {
      const n = World.nodes[p.to];
      let opts = n.e.filter(e => walkable(e) && e.to !== p.from);
      if (!opts.length) opts = n.e;
      // people in a busy quarter mostly stroll on inside it
      if (p.zone && R() < .85) {
        const stay = opts.filter(e => dist(World.nodes[e.to].x, World.nodes[e.to].y, p.zone.x, p.zone.y) < p.zone.r);
        if (stay.length) opts = stay; else if (R() < .7) opts = n.e.filter(e => e.to === p.from).concat(opts).slice(0, 1);
      }
      p.from = p.to; p.to = pick(opts).to;
      return;
    }
    p.a = Math.atan2(ty - p.y, tx - p.x);
    const sp = p.speed * (p.flee > 0 ? 3 : 1);
    p.x += (tx - p.x) / d * sp * dt; p.y += (ty - p.y) / d * sp * dt;
    p.step += sp * dt * 4.2; p.moving = true;
  }

  // ----- train: runs back and forth on the longest stitched main-line path -----
  const train = (() => {
    const segs = World.rails.filter(r => r.main).map(r => Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i], r.p[2 * i + 1]]));
    const head = (s, end) => end ? s[s.length - 1] : s[0];
    let best = [], bestLen = 0;
    for (let start = 0; start < segs.length; start++) {
      for (const flip of [false, true]) {
        const used = new Set([start]);
        let path = flip ? segs[start].slice().reverse() : segs[start].slice();
        for (;;) {
          const end = path[path.length - 1], prev = path[path.length - 2];
          const h = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
          let pickSeg = null, bd = .6;
          segs.forEach((s, i) => {
            if (used.has(i)) return;
            for (const rev of [false, true]) {
              const q = rev ? s.slice().reverse() : s;
              if (dist(end[0], end[1], q[0][0], q[0][1]) > .3) continue;
              const turn = Math.abs(angDiff(h, Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])));
              if (turn < bd) { bd = turn; pickSeg = [i, q]; }
            }
          });
          if (!pickSeg) break;
          used.add(pickSeg[0]);
          path = path.concat(pickSeg[1].slice(1));
        }
        const len = path.reduce((l, p, i) => i ? l + dist(p[0], p[1], path[i - 1][0], path[i - 1][1]) : 0, 0);
        if (len > bestLen) { bestLen = len; best = path; }
      }
    }
    const cum = [0];
    for (let i = 1; i < best.length; i++) cum.push(cum[i - 1] + dist(best[i][0], best[i][1], best[i - 1][0], best[i - 1][1]));
    const at = s => {
      let lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
      const t = clamp((s - cum[lo]) / (cum[hi] - cum[lo] || 1), 0, 1);
      return [lerp(best[lo][0], best[hi][0], t), lerp(best[lo][1], best[hi][1], t)];
    };
    const CARS = 4, LEN = 17, GAP = 1.2, total = CARS * (LEN + GAP);
    const st = { s: bestLen * .3, dir: 1, wait: 0, speed: 0, cars: [], length: bestLen };
    function update(dt) {
      if (bestLen < 400) return;
      if (st.wait > 0) { st.wait -= dt; st.speed = 0; }
      else {
        st.speed = Math.min(19, st.speed + 3 * dt);
        st.s += st.dir * st.speed * dt;
        // turn round once the whole train has left the map (only at the end it is heading for)
        const end = st.dir > 0 ? bestLen + total + 40 : -total - 40;
        if ((st.s - end) * st.dir > 0) { st.s = end; st.dir *= -1; st.wait = 12; st.speed = 0; }
      }
      st.cars.length = 0;
      for (let i = 0; i < CARS; i++) {
        const front = st.s - st.dir * i * (LEN + GAP), rear = front - st.dir * LEN;
        if (Math.min(front, rear) < 0 || Math.max(front, rear) > bestLen) continue;
        const f = at(front), r = at(rear);
        st.cars.push({ x: (f[0] + r[0]) / 2, y: (f[1] + r[1]) / 2, a: Math.atan2(f[1] - r[1], f[0] - r[0]), len: LEN, wid: 2.9, lead: i === 0 });
      }
    }
    // Collision circles of the train for traffic look-ahead and player impact.
    function hit(x, y, rad) {
      for (const c of st.cars) {
        const dx = x - c.x, dy = y - c.y, ca = Math.cos(c.a), sa = Math.sin(c.a);
        const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
        if (Math.abs(lx) < c.len / 2 + rad && Math.abs(ly) < c.wid / 2 + rad)
          return { nx: -sa * Math.sign(ly || 1), ny: ca * Math.sign(ly || 1), pen: c.wid / 2 + rad - Math.abs(ly) };
      }
      return null;
    }
    return { st, update, hit, path: best };
  })();

  function clear() { vehicles.length = 0; peds.length = 0; particles.length = 0; skids.length = 0; rebuild(); }

  const api = { SMALL, ruins, demolish, onDemolish: null, onCrush: null, onSplash: null, keepSafe: null, vehicles, peds, particles, skids, makeVehicle, makePed, drive, collideStatic, collidePair, damage, speedOf, forwardSpeed,
    updatePed, updateEffects, explode, skidMarks, sparks, splash, smoke, fire, particle, train, walkable, clear };
  return api;
})();
