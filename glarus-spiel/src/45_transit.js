// ---------- line buses running to the real timetable ----------
// Times and stops: opentransportdata.swiss. The way between two stops is computed on the road network.
const Transit = (() => {
  const feeds = (MAP.bus && MAP.bus.feeds) || [];
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  let clock = () => Clock.now(); // the game clock; replaceable by the tests

  function feedFor(date) {
    const d = ymd(date);
    return feeds.find(f => d >= f.from && d <= f.to) || (feeds.length && (d < feeds[0].from ? feeds[0] : feeds[feeds.length - 1])) || null;
  }
  const kindFor = date => date.getDay() === 6 ? 'sa' : date.getDay() === 0 ? 'so' : 'wd';
  const secondsOf = d => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;

  // ----- geometry of a pattern: road path through its stops, and a time for every stop -----
  const cache = new Map();
  function geometry(feed, i) {
    const key = feed.from + ':' + i;
    let g = cache.get(key);
    if (g) return g;
    const P = feed.patterns[i];
    const road = n => n.e.some(e => e.r.k <= 3);
    const pts = [], at = [0];
    let len = 0;
    const push = (x, y) => {
      if (pts.length) {
        const l = pts[pts.length - 1], d = dist(l[0], l[1], x, y);
        if (d < .5) return;
        len += d;
      }
      pts.push([x, y, len]);
    };
    for (let k = 1; k < P.s.length; k++) {
      const a = feed.stops[P.s[k - 1]], b = feed.stops[P.s[k]];
      const path = World.route(World.nearestNode(a[1], a[2], road), World.nearestNode(b[1], b[2], road), { oneway: true });
      if (path) for (const n of path) push(World.nodes[n].x, World.nodes[n].y);
      else { push(a[1], a[2]); push(b[1], b[2]); }
      at.push(len);
    }
    // the timetable only knows whole minutes: spread stops that share a minute by distance
    const t = P.t.slice();
    for (let a = 0; a < t.length - 1;) {
      let b = a + 1;
      while (b < t.length - 1 && P.t[b] === P.t[a]) b++;
      if (b > a + 1) {
        const end = P.t[b] > P.t[a] ? P.t[b] : P.t[a] + 60;
        for (let k = a + 1; k < b; k++) t[k] = P.t[a] + (end - P.t[a]) * (at[k] - at[a]) / (at[b] - at[a] || 1);
      }
      a = b;
    }
    if (t[t.length - 1] <= t[t.length - 2]) t[t.length - 1] = t[t.length - 2] + 45;
    g = { pts, at, t, len, n: P.n, h: P.h, names: P.s.map(i => feed.stops[i][0]) };
    cache.set(key, g);
    return g;
  }
  // scheduled distance along the path, `s` seconds after the first departure
  function scheduled(g, s) {
    let k = 1;
    while (k < g.t.length - 1 && g.t[k] < s) k++;
    const f = clamp((s - g.t[k - 1]) / (g.t[k] - g.t[k - 1] || 1), 0, 1);
    return lerp(g.at[k - 1], g.at[k], f);
  }
  function pointAt(g, d, out) {
    const p = g.pts;
    let lo = 0, hi = p.length - 1;
    while (lo < hi - 1) { const m = (lo + hi) >> 1; if (p[m][2] <= d) lo = m; else hi = m; }
    const a = p[lo], b = p[Math.min(hi, p.length - 1)], f = clamp((d - a[2]) / (b[2] - a[2] || 1), 0, 1);
    out.a = Math.atan2(b[1] - a[1], b[0] - a[0]);
    out.x = lerp(a[0], b[0], f) - Math.sin(out.a) * 1.6; // keep to the right-hand side
    out.y = lerp(a[1], b[1], f) + Math.cos(out.a) * 1.6;
    return out;
  }

  // ----- trips under way right now -----
  function running(now = clock()) {
    const out = [];
    for (const back of [0, 1]) { // trips after midnight still belong to the previous day
      const day = new Date(now.getTime() - back * 864e5), feed = feedFor(day);
      if (!feed) continue;
      const kind = kindFor(day), t = secondsOf(now) + back * 86400;
      for (const [i, start] of feed.runs[kind]) {
        if (start > t) break;
        const P = feed.patterns[i];
        if (t <= start + P.t[P.t.length - 1] + 45) out.push({ id: feed.from + ':' + i + ':' + start + ':' + ymd(day), feed, i, since: t - start });
      }
    }
    return out;
  }

  // ----- the vehicles near the camera -----
  const live = new Map(), taken = new Set(), tmp = {};
  let scan = 0;
  function update(dt, focus, initial) {
    for (const [id, v] of live) {
      if (!Ent.vehicles.includes(v)) { live.delete(id); continue; }
      if (!v.ai || v.ai.kind !== 'linie') { live.delete(id); taken.add(id); v.keep = v.driver; continue; } // taken over or flattened
      if (!v.ai.ridden && (dist(v.x, v.y, focus.x, focus.y) > 330 || (v.ai.done && !AI.onScreen(v.x, v.y)))) { Ent.vehicles.splice(Ent.vehicles.indexOf(v), 1); live.delete(id); }
    }
    if ((scan -= dt) > 0 && !initial) return;
    scan = .5;
    for (const r of running()) {
      if (taken.has(r.id)) continue;
      const g = geometry(r.feed, r.i), d = scheduled(g, r.since), v = live.get(r.id);
      if (v) { v.ai.since = r.since; continue; }
      if (g.len < 30 || r.since > g.t[g.t.length - 1]) continue;
      pointAt(g, d, tmp);
      if (dist(tmp.x, tmp.y, focus.x, focus.y) > 250 || (!initial && AI.onScreen(tmp.x, tmp.y))) continue;
      if (Ent.vehicles.some(o => dist(o.x, o.y, tmp.x, tmp.y) < 8 && o.ai)) continue;
      const bus = Ent.makeVehicle('bus', tmp.x, tmp.y, tmp.a);
      // next: index of the stop ahead; dwell: seconds still to wait at the current one
      const next = g.at.findIndex(a => a > d + .5);
      bus.ai = { kind: 'linie', g, d, since: r.since, line: g.n, to: g.h, wait: 0, done: false, next: next < 0 ? g.at.length : next, dwell: 0, held: 0, at: -1 };
      bus.driver = true; bus.keep = true;
      live.set(r.id, bus);
    }
  }

  // A bus follows its timetable but brakes for whatever is in front of it, so real delays can build up.
  function drive(v, dt, obstacles) {
    const ai = v.ai, g = ai.g;
    ai.since += dt;
    const target = scheduled(g, ai.since);
    let speed = clamp((target - ai.d) * .5 + 2, 0, 15);
    if (target - ai.d < .5) speed = 0;
    if (ai.dwell > 0) { // halted at a stop; someone walking up to the door is waited for a little
      const p = obstacles.player;
      if (p && dist(p.x, p.y, v.x, v.y) < 14 && ai.held < 15) ai.held += dt; else ai.dwell -= dt;
      speed = 0;
    } else ai.at = -1;
    if (ai.ghost > 0) ai.ghost -= dt;
    else if (speed > 0 && AI.blocked(v, v.type.len / 2 + 2 + speed * .7, obstacles) < 1e9) {
      speed = 0;
      if ((ai.wait += dt) > 8) { ai.wait = 0; ai.ghost = 3; } // squeeze through rather than wait forever
    } else ai.wait = 0;
    if (target - ai.d > 160 && !AI.onScreen(v.x, v.y) && !ai.ridden) { ai.d = target; ai.next = g.at.findIndex(a => a > target + .5); if (ai.next < 0) ai.next = g.at.length; }
    const stopAt = ai.next < g.at.length ? g.at[ai.next] : g.len;
    ai.d = Math.min(g.len, stopAt, ai.d + speed * dt);
    if (ai.next < g.at.length && ai.d >= stopAt - .3) { ai.at = ai.next; ai.next++; ai.dwell = 6; ai.held = 0; }
    ai.done = ai.d >= g.len - 2 && ai.dwell <= 0 && ai.next >= g.at.length;
    pointAt(g, ai.d, tmp);
    const gap = dist(v.x, v.y, tmp.x, tmp.y);
    if (gap > 12) { v.x = tmp.x; v.y = tmp.y; v.vx = v.vy = 0; v.a = tmp.a; return; }
    v.a += angDiff(v.a, tmp.a) * Math.min(1, 5 * dt);
    v.vx = (tmp.x - v.x) * Math.min(1, 6 * dt) / dt; v.vy = (tmp.y - v.y) * Math.min(1, 6 * dt) / dt;
  }

  // ----- stops and departure board -----
  const stopsByName = new Map();
  for (const feed of feeds) {
    for (const [name, x, y] of feed.stops) {
      const k = name + '|' + Math.round(x / 60) + '|' + Math.round(y / 60);
      if (!stopsByName.has(k)) stopsByName.set(k, { name, x, y });
    }
  }
  // stops served by the timetable that applies today
  let stopsCache = null, stopsDay = '';
  function stops() {
    const day = ymd(clock());
    if (day !== stopsDay) {
      stopsDay = day;
      const feed = feedFor(clock());
      stopsCache = feed ? feed.stops.map(([name, x, y]) => ({ name, x, y })) : [];
    }
    return stopsCache;
  }
  function departures(name, limit = 4) {
    const now = clock(), out = [];
    for (const [back, ahead] of [[1, 0], [0, 0], [-1, 1]]) {
      const day = new Date(now.getTime() - back * 864e5), feed = feedFor(day);
      if (!feed) continue;
      const t = secondsOf(now) + back * 86400;
      void ahead;
      for (const [i, start] of feed.runs[kindFor(day)]) {
        const P = feed.patterns[i];
        // the last stop of a pattern is an arrival, not a departure (unless the line runs on beyond the map)
        for (let k = 0; k < P.s.length; k++) {
          if (feed.stops[P.s[k]][0] !== name || (k === P.s.length - 1 && P.h === name)) continue;
          const wait = start + P.t[k] - t;
          if (wait >= -20 && wait < 7200) out.push({ line: P.n, to: P.h, wait, at: (start + P.t[k]) % 86400 });
          break;
        }
      }
    }
    const seen = new Set();
    return out.sort((a, b) => a.wait - b.wait)
      .filter(d => { const k = d.line + d.to + d.at; if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, limit)
      .map(d => ({ ...d, time: pad(Math.floor(d.at / 3600)) + ':' + pad(Math.floor(d.at % 3600 / 60)) }));
  }

  function reset() { live.clear(); taken.clear(); scan = 0; }

  return {
    available: feeds.length > 0, update, drive, reset, running, geometry, scheduled, departures, stops, feedFor, live,
    get version() { const f = feedFor(clock()); return f ? f.version : ''; },
    setClock(fn) { clock = fn; stopsDay = ''; reset(); },
  };
})();
