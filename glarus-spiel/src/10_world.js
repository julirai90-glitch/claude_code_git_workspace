// ---------- world: geometry, collision data, road graph ----------
const World = (() => {
  const D = MAP, W = D.w / 10, H = D.h / 10;
  const m = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 10; return o; };
  const bbox = p => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
    }
    return [x0, y0, x1, y1];
  };

  // buildings
  const buildings = D.buildings.map(b => {
    const p = m(b.p), bb = bbox(p);
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      a += p[i] * p[j + 1] - p[j] * p[i + 1];
      cx += p[i]; cy += p[i + 1];
    }
    return { p, bb, h: b.h, c: b.c, s: b.s, n: b.n >= 0 ? D.names[b.n] : '', ccw: a > 0 ? 1 : -1,
      area: Math.abs(a / 2), x: cx / (p.length / 2), y: cy / (p.length / 2) };
  });
  const bGrid = new Grid(32), edgeGrid = new Grid(16);
  for (const b of buildings) {
    bGrid.add(b, b.bb[0], b.bb[1], b.bb[2], b.bb[3]);
    if (b.c === 3) continue; // roofs: drive underneath
    const p = b.p;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      const e = { ax: p[i], ay: p[i + 1], bx: p[j], by: p[j + 1], b };
      edgeGrid.add(e, Math.min(e.ax, e.bx), Math.min(e.ay, e.by), Math.max(e.ax, e.bx), Math.max(e.ay, e.by));
    }
  }

  // roads
  const roads = D.roads.map(r => ({ p: m(r.p), k: r.k, w: r.w, f: r.f, n: r.n >= 0 ? D.names[r.n] : '' }));
  const roadGrid = new Grid(24);
  for (const r of roads) {
    const p = r.p;
    for (let i = 0; i + 2 < p.length; i += 2) {
      const s = { ax: p[i], ay: p[i + 1], bx: p[i + 2], by: p[i + 3], r };
      const g = r.w / 2 + 1;
      roadGrid.add(s, Math.min(s.ax, s.bx) - g, Math.min(s.ay, s.by) - g, Math.max(s.ax, s.bx) + g, Math.max(s.ay, s.by) + g);
    }
  }

  // Railway tracks are a barrier: cross them only where a road or path crosses (level crossings,
  // bridges, underpasses). Track on a bridge is no barrier (you pass below); track laid in a street
  // (e.g. the Arosa line in Chur) neither.
  const RAIL = { dead: false, area: Infinity, p: [], rail: true };
  const tmpR = [];
  for (const r of D.rails) {
    if (r.f) continue;
    const p = m(r.p);
    for (let i = 0; i + 2 < p.length; i += 2) {
      const l = dist(p[i], p[i + 1], p[i + 2], p[i + 3]), n = Math.max(1, Math.ceil(l / 6));
      for (let k = 0; k < n; k++) {
        const ax = p[i] + (p[i + 2] - p[i]) * k / n, ay = p[i + 1] + (p[i + 3] - p[i + 1]) * k / n;
        const bx = p[i] + (p[i + 2] - p[i]) * (k + 1) / n, by = p[i + 1] + (p[i + 3] - p[i + 1]) * (k + 1) / n;
        // no barrier where the track lies on a road surface: level crossings, under or over bridges, street track
        const near = (x, y, s) => segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 1.2) ** 2;
        if (roadGrid.query(Math.min(ax, bx) - 8, Math.min(ay, by) - 8, Math.max(ax, bx) + 8, Math.max(ay, by) + 8, tmpR).some(s => s.r.k <= 4
          && (segsCross(ax, ay, bx, by, s.ax, s.ay, s.bx, s.by) || near(ax, ay, s) || near(bx, by, s) || near((ax + bx) / 2, (ay + by) / 2, s)))) continue;
        const e = { ax, ay, bx, by, b: RAIL };
        edgeGrid.add(e, Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by));
      }
    }
  }

  // Landsgemeinde ring benches (Glarus): solid only while they are set up (the game decides via setBenches)
  let benchesUp = () => false;
  const BENCH = { area: Infinity, p: [], bench: true, get dead() { return !benchesUp(); } };
  if (TOWN.ring) for (let ring = 0; ring < 6; ring++) {
    const r = 10 + ring * 3;
    for (let q = 0; q < 4; q++) {
      const a0 = q * Math.PI / 2 + .09, a1 = (q + 1) * Math.PI / 2 - .09, n = Math.ceil((a1 - a0) * r / 2);
      for (let k = 0; k < n; k++) {
        const u = a0 + (a1 - a0) * k / n, v = a0 + (a1 - a0) * (k + 1) / n;
        const e = { ax: TOWN.ring.x + Math.cos(u) * r, ay: TOWN.ring.y + Math.sin(u) * r, bx: TOWN.ring.x + Math.cos(v) * r, by: TOWN.ring.y + Math.sin(v) * r, b: BENCH };
        edgeGrid.add(e, Math.min(e.ax, e.bx), Math.min(e.ay, e.by), Math.max(e.ax, e.bx), Math.max(e.ay, e.by));
      }
    }
  }

  // Arcades, building passages and walls that crowd a street: along a drivable centre line there is
  // always a corridor a car fits through, whatever the footprint data says.
  const tmpPass = [];
  for (const e of edgeGrid.query(0, 0, W, H, []).slice()) {
    for (const s of roadGrid.query(Math.min(e.ax, e.bx) - 3, Math.min(e.ay, e.by) - 3, Math.max(e.ax, e.bx) + 3, Math.max(e.ay, e.by) + 3, tmpPass)) {
      const crosses = segsCross(e.ax, e.ay, e.bx, e.by, s.ax, s.ay, s.bx, s.by);
      if (e.b.bench) continue;
      const near = !crosses && !e.b.rail && s.r.k <= 4 && Math.min(
        segDist2(e.ax, e.ay, s.ax, s.ay, s.bx, s.by), segDist2(e.bx, e.by, s.ax, s.ay, s.bx, s.by),
        segDist2(s.ax, s.ay, e.ax, e.ay, e.bx, e.by), segDist2(s.bx, s.by, e.ax, e.ay, e.bx, e.by)) < 2.6 * 2.6;
      if (crosses || near) (e.pass || (e.pass = [])).push({ s, half: crosses ? s.r.w / 2 + .5 : 1.5 });
    }
  }
  // True when (x,y) is in such a corridor. Cars only fit through drivable ways, walkers also through footpaths.
  const passable = (e, x, y, onFoot) => e.pass !== undefined &&
    e.pass.some(({ s, half }) => (onFoot || s.r.k <= 4) && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < half * half);

  // areas & water
  const areas = D.areas.map(a => { const rings = a.r.map(m); return { l: D.layers[a.l], rings, bb: bbox(rings.flatMap(r => Array.from(r))) }; });
  // frozen lakes (TOWN.ice: one point inside each): drivable ice instead of water
  if (TOWN.ice) {
    if (!D.layers.includes('ice')) D.layers.splice(D.layers.indexOf('water') + 1, 0, 'ice');
    for (const a of areas) if (a.l === 'water' && TOWN.ice.some(([x, y]) => a.rings.reduce((inside, r) => inRing(x, y, r) ? !inside : inside, false))) a.l = 'ice';
  }
  const areaGrid = new Grid(64);
  for (const a of areas) areaGrid.add(a, ...a.bb);
  const water = D.water.map(w => ({ p: m(w.p), w: w.w, k: w.k, n: w.n >= 0 ? D.names[w.n] : '' }));
  const waterGrid = new Grid(24);
  for (const w of water) {
    if (w.k !== 'river' && w.k !== 'canal') continue;
    for (let i = 0; i + 2 < w.p.length; i += 2) {
      const s = { ax: w.p[i], ay: w.p[i + 1], bx: w.p[i + 2], by: w.p[i + 3], r: w.w / 2, n: w.n };
      waterGrid.add(s, Math.min(s.ax, s.bx) - s.r, Math.min(s.ay, s.by) - s.r, Math.max(s.ax, s.bx) + s.r, Math.max(s.ay, s.by) + s.r);
    }
  }
  const rails = D.rails.map(r => ({ p: m(r.p), f: r.f, main: r.m }));
  const walls = D.walls.map(w => ({ p: m(w.p), k: w.k }));
  const crossings = D.crossings.map(c => [c[0] / 10, c[1] / 10]);
  const pois = D.pois.map(p => ({ x: p.x / 10, y: p.y / 10, n: p.n, t: p.t }));
  const addrs = D.addrs.map(a => ({ street: D.names[a[0]], nr: a[1], x: a[2] / 10, y: a[3] / 10, city: a[4] >= 0 ? D.names[a[4]] : '' }));
  const addrGrid = new Grid(100), tmpD = [];
  for (const a of addrs) if (a.city) addrGrid.add(a, a.x, a.y, a.x, a.y);

  // ---------- road surface / water tests ----------
  const tmp = [];
  // Nearest road segment within `max` metres of (x,y); edge distance (negative = on the asphalt).
  function roadAt(x, y, max = 0) {
    let best = null, bd = 1e9;
    for (const s of roadGrid.query(x - max, y - max, x + max, y + max, tmp)) {
      const d = Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2;
      if (d < bd) { bd = d; best = s; }
    }
    return bd <= max ? { s: best, d: bd } : null;
  }
  const tmpW = [], tmpA = [];
  function areaAt(x, y) { // topmost painted area layer under a point
    let found = null;
    for (const a of areaGrid.query(x, y, x, y, tmpA)) {
      if (x < a.bb[0] || x > a.bb[2] || y < a.bb[1] || y > a.bb[3]) continue;
      let inside = false;
      for (const r of a.rings) if (inRing(x, y, r)) inside = !inside;
      if (inside && (!found || D.layers.indexOf(a.l) > D.layers.indexOf(found))) found = a.l;
    }
    return found;
  }
  // `ford`: a tank may wade through the rivers listed in TOWN.fordable
  function isWater(x, y, ford) {
    if (roadAt(x, y, 0.6)) return false; // bridges and fords along roads
    if (TOWN.ice && areaAt(x, y) === 'ice') return false;
    if (ford && TOWN.fordable.length) {
      for (const s of waterGrid.query(x - 25, y - 25, x + 25, y + 25, tmpW))
        if (TOWN.fordable.includes(s.n) && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r + 14) ** 2) return false;
    }
    for (const s of waterGrid.query(x, y, x, y, tmpW))
      if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < s.r * s.r * 0.8) return true;
    const a = areaAt(x, y);
    return a === 'water' || a === 'pool';
  }
  function surface(x, y) {
    if (roadAt(x, y, 0.3)) return 'road';
    const a = areaAt(x, y);
    if (a === 'ice') return 'ice';
    if (a === 'parking' || a === 'plaza' || a === 'industry' || a === 'resid') return 'road';
    if (a === 'forest' || a === 'scrub') return 'forest';
    if (a === 'rock') return 'forest';
    return 'grass';
  }
  const tmpB = [];
  function insideBuilding(x, y) {
    for (const b of bGrid.query(x, y, x, y, tmpB))
      if (b.c !== 3 && !b.dead && x >= b.bb[0] && x <= b.bb[2] && y >= b.bb[1] && y <= b.bb[3] && inRing(x, y, b.p)) return b;
    return null;
  }
  const tmpE = [];
  function lineOfSight(ax, ay, bx, by) {
    for (const e of edgeGrid.query(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by), tmpE))
      if (!e.b.dead && !e.b.rail && !e.b.bench && segsCross(ax, ay, bx, by, e.ax, e.ay, e.bx, e.by)) return false;
    return true;
  }

  // ---------- road graph ----------
  const nodes = []; // {x,y,e:[{to,len,r,fwd}]}
  const nodeIdx = new Map();
  function node(x, y) {
    const k = Math.round(x * 10) + ',' + Math.round(y * 10);
    let i = nodeIdx.get(k);
    if (i === undefined) { i = nodes.length; nodes.push({ x, y, e: [], comp: -1 }); nodeIdx.set(k, i); }
    return i;
  }
  for (const r of roads) {
    if (r.k > 5) continue;
    for (let i = 0; i + 2 < r.p.length; i += 2) {
      const a = node(r.p[i], r.p[i + 1]), b = node(r.p[i + 2], r.p[i + 3]);
      if (a === b) continue;
      const len = dist(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]);
      nodes[a].e.push({ to: b, len, r, fwd: true });
      nodes[b].e.push({ to: a, len, r, fwd: false });
    }
  }
  // Pinch points: segments whose centre line a car cannot follow (walls closer than its half width,
  // or open water). Navigation, traffic and police avoid them.
  const tmpC = [];
  let pinched = 0;
  function fits(a, b, len) {
    for (let t = 0; t <= len; t += .8) {
      const x = a.x + (b.x - a.x) * t / len, y = a.y + (b.y - a.y) * t / len;
      for (const e of edgeGrid.query(x - .9, y - .9, x + .9, y + .9, tmpC))
        if (!e.b.bench && !passable(e, x, y) && segDist2(x, y, e.ax, e.ay, e.bx, e.by) < .81) return false;
    }
    return true;
  }
  for (let i = 0; i < nodes.length; i++) for (const e of nodes[i].e) {
    if (e.blocked === undefined) {
      e.blocked = !fits(nodes[i], nodes[e.to], e.len || 1);
      const back = nodes[e.to].e.find(o => o.to === i && o.r === e.r);
      if (back) back.blocked = e.blocked;
      if (e.blocked) pinched++;
    }
  }
  // connected components; the biggest one is the drivable network
  let mainComp = -1, mainSize = 0, comps = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].comp >= 0) continue;
    const stack = [i]; nodes[i].comp = comps; let n = 0;
    while (stack.length) {
      const u = stack.pop(); n++;
      for (const e of nodes[u].e) if (nodes[e.to].comp < 0) { nodes[e.to].comp = comps; stack.push(e.to); }
    }
    if (n > mainSize) { mainSize = n; mainComp = comps; }
    comps++;
  }
  const nodeGrid = new Grid(40);
  nodes.forEach((n, i) => { if (n.comp === mainComp) { n.i = i; nodeGrid.add(n, n.x, n.y, n.x, n.y); } });
  const tmpN = [];
  function nearestNode(x, y, filter) {
    for (let r = 40; r < 8000; r *= 2) {
      let best = null, bd = 1e18;
      for (const n of nodeGrid.query(x - r, y - r, x + r, y + r, tmpN)) {
        if (filter && !filter(n)) continue;
        const d = (n.x - x) ** 2 + (n.y - y) ** 2;
        if (d < bd) { bd = d; best = n; }
      }
      if (best && bd <= r * r) return best.i;
    }
    return -1;
  }
  const trafficEdge = e => e.r.k <= 3 && !(e.r.f & 4) && e.r.w > 3.4 && !e.blocked;
  const isTrafficNode = n => n.e.some(trafficEdge);

  const COST = [1, 1, 1.15, 1.5, 2.2, 3];
  const gScore = new Float64Array(nodes.length), came = new Int32Array(nodes.length), seen = new Int32Array(nodes.length);
  let run = 0;
  // A* between two nodes; returns list of node ids (or null).
  function route(a, b, { oneway = false } = {}) {
    // `a` is a node id or a list of [id, startCost] (used when starting in the middle of a segment)
    const sources = Array.isArray(a) ? a : [[a, 0]];
    if (b < 0 || !sources.length || sources[0][0] < 0) return null;
    run++;
    const goal = nodes[b], open = new Heap();
    for (const [n, c] of sources) { gScore[n] = c; came[n] = -1; seen[n] = run; open.push(n, c); }
    let guard = 0;
    while (open.size && guard++ < 200000) {
      const u = open.pop();
      if (u === b) {
        const path = [];
        for (let v = b; v >= 0; v = came[v]) path.push(v);
        return path.reverse();
      }
      for (const e of nodes[u].e) {
        let c = e.len * COST[e.r.k] * (e.r.f & 4 ? 1.6 : 1) * (e.r.w < 4.5 && e.r.k <= 3 ? 1.35 : 1) * (e.blocked ? 25 : 1);
        if (oneway && (e.r.f & 2) && !e.fwd) c *= 6;
        const g = gScore[u] + c, v = e.to;
        if (seen[v] !== run || g < gScore[v]) {
          seen[v] = run; gScore[v] = g; came[v] = u;
          open.push(v, g + dist(nodes[v].x, nodes[v].y, goal.x, goal.y));
        }
      }
    }
    return null;
  }
  // Route from an arbitrary position: start at either end of the road segment underneath.
  const keyOf = (x, y) => nodeIdx.get(Math.round(x * 10) + ',' + Math.round(y * 10));
  function routeFrom(x, y, goal) {
    let best = null, bd = 14;
    for (const s of roadGrid.query(x - bd, y - bd, x + bd, y + bd, [])) {
      if (s.r.k > 5) continue;
      const d = Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by));
      // only a road that can be reached without crossing a wall
      if (d < bd && (d < s.r.w / 2 + .5 || lineOfSight(x, y, SEG.x, SEG.y))) { const i = keyOf(s.ax, s.ay); if (i !== undefined && nodes[i].comp === mainComp) { bd = d; best = s; } }
    }
    if (!best) { // off the network: head for the closest junction that is actually visible from here
      const seenNode = nearestNode(x, y, n => dist(x, y, n.x, n.y) < 70 && lineOfSight(x, y, n.x, n.y));
      return route(seenNode >= 0 ? seenNode : nearestNode(x, y), goal);
    }
    const ends = [[best.ax, best.ay], [best.bx, best.by]].map(([px, py]) => [keyOf(px, py), dist(x, y, px, py)]).filter(e => e[0] !== undefined);
    return route(ends, goal);
  }
  function pathLength(path) {
    let l = 0;
    for (let i = 1; i < path.length; i++) l += dist(nodes[path[i - 1]].x, nodes[path[i - 1]].y, nodes[path[i]].x, nodes[path[i]].y);
    return l;
  }
  // Road distance between two world points (falls back to straight line).
  function driveDistance(ax, ay, bx, by) {
    const p = route(nearestNode(ax, ay), nearestNode(bx, by));
    return p ? pathLength(p) : dist(ax, ay, bx, by) * 1.3;
  }

  // Snap a point of interest to the closest spot on the road network.
  function snap(x, y) {
    const n = nodes[nearestNode(x, y, n => n.e.some(e => e.r.k <= 4))];
    return { x: n.x, y: n.y };
  }
  function poi(name, fx, fy) {
    const p = pois.find(p => p.n === name);
    return p ? snap(p.x, p.y) : snap(fx, fy);
  }
  function streetName(x, y) {
    let best = '', bd = 18;
    for (const s of roadGrid.query(x - bd, y - bd, x + bd, y + bd, tmp)) {
      if (!s.r.n) continue;
      const d = Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by));
      if (d < bd) { bd = d; best = s.r.n; }
    }
    return best;
  }
  // Village name taken from the addresses around a point (OpenStreetMap addr:city).
  function district(x, y) {
    let best = '', bd = 1e9;
    for (const r of [80, 300]) {
      for (const a of addrGrid.query(x - r, y - r, x + r, y + r, tmpD)) {
        const d = dist(x, y, a.x, a.y);
        if (d < bd) { bd = d; best = a.city; }
      }
      if (best) break;
    }
    return best;
  }

  // ---------- terrain (only where height data exists) ----------
  let hills = null;
  if (D.height) {
    const bin = atob(D.height.h), h = new Int16Array(bin.length / 2);
    for (let i = 0; i < h.length; i++) h[i] = (bin.charCodeAt(2 * i) | bin.charCodeAt(2 * i + 1) << 8) << 16 >> 16;
    hills = { h, cols: D.height.cols, rows: D.height.rows, step: D.height.step };
  }
  function elevation(x, y) {
    if (!hills) return 0;
    const fx = clamp(x / hills.step, 0, hills.cols - 1.001), fy = clamp(y / hills.step, 0, hills.rows - 1.001);
    const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, a = j * hills.cols + i, b = a + hills.cols;
    return lerp(lerp(hills.h[a], hills.h[a + 1], tx), lerp(hills.h[b], hills.h[b + 1], tx), ty);
  }
  // gradient in metres per metre; points uphill
  function slope(x, y, out = { x: 0, y: 0 }) {
    if (!hills) { out.x = out.y = 0; return out; }
    out.x = (elevation(x + 10, y) - elevation(x - 10, y)) / 20;
    out.y = (elevation(x, y + 10) - elevation(x, y - 10)) / 20;
    return out;
  }

  const zones = (D.zones || []).map(z => ({ n: z.n, x: z.x / 10, y: z.y / 10, a: z.a }));

  return { setBenches: f => { benchesUp = f; }, benchesUp: () => benchesUp(), zones, hills, elevation, slope, pinched, passable, W, H, buildings, bGrid, edgeGrid, roads, roadGrid, areas, areaGrid, water, rails, walls, crossings, pois, addrs,
    nodes, nodeGrid, mainComp, nearestNode, trafficEdge, isTrafficNode, route, routeFrom, pathLength, driveDistance, snap, poi,
    roadAt, areaAt, isWater, surface, insideBuilding, lineOfSight, streetName, district, names: D.names, osm: D.osm };
})();
