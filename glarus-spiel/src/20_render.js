// ---------- rendering ----------
const Render = (() => {
  const CHUNK = 128; // metres
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  let vw = 0, vh = 0, dpr = 1, chunkRes = 6;
  const touchDevice = matchMedia('(pointer: coarse)').matches;
  const chunks = new Map();
  const cam = { x: 0, y: 0, s: 6, shake: 0, fx: -1e9, fy: -1e9 };

  const quality = { low: false, slow: 0 };
  // Called with the real frame interval: after a few seconds of stutter, trade sharpness for speed (once).
  function adapt(dt) {
    if (quality.low || dt > .25) return;
    quality.slow = Math.max(0, quality.slow + (dt > 1 / 36 ? dt : -dt * .5));
    if (quality.slow > 3) { quality.low = true; resize(); }
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, quality.low ? 1.15 : touchDevice ? 1.75 : 2);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    const res = clamp(Math.round(baseScale() * dpr), 4, quality.low ? 5 : touchDevice ? 7 : 10);
    if (res !== chunkRes) { chunkRes = res; chunks.clear(); }
  }
  const baseScale = () => clamp(Math.min(vw, vh) / 80, touchDevice ? 6.3 : 4.8, 12.5);

  // ----- ground chunks -----
  const AREA_COL = {
    resid: '#8f9a76', industry: '#8d8b84', farm: '#9aa35c', meadow: '#7c9c4f', forest: '#3f6237', scrub: '#587643',
    rock: '#8a8880', grass: '#79a052', park: '#6f9c4c', cemetery: '#76905e', garden: '#7f9a55', play: '#c2a878',
    pitch: '#4f9a6a', parking: '#73747a', plaza: '#b4aa98', pool: '#4fb4d6', water: '#3b7f9e', military: '#8d8f62', gravel: '#b3ab95',
 ice: '#d6e6ee',
  };
  Object.assign(AREA_COL, TOWN.palette || {}); // e.g. snow in winter towns
  const GROUND = TOWN.ground || '#7f9856';
  const ROAD_COL = ['#55575e', '#585a60', '#5e6066', '#6a6b70', '#aea48f', '#97815d', '#b3ab9a', '#a49c90', '#b9b6ae'];

  function poly(g, p) {
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  }
  function line(g, p, w, col, dash) {
    g.beginPath(); poly(g, p);
    g.lineWidth = w; g.strokeStyle = col;
    g.setLineDash(dash || []);
    g.stroke();
    g.setLineDash([]);
  }

  function tree(g, x, y, r, tone) {
    const cols = [['#2f5230', '#41693a', '#577f47'], ['#2a4a33', '#37603f', '#4a764c'], ['#496b2e', '#62873a', '#7ea24a']][tone];
    g.fillStyle = 'rgba(15,25,20,.28)'; g.beginPath(); g.arc(x + r * .45, y + r * .55, r, 0, TAU); g.fill();
    g.fillStyle = cols[0]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = cols[1]; g.beginPath(); g.arc(x - r * .18, y - r * .2, r * .72, 0, TAU); g.fill();
    g.fillStyle = cols[2]; g.beginPath(); g.arc(x - r * .32, y - r * .36, r * .36, 0, TAU); g.fill();
    if (TOWN.winter) { // snow on the branches
      g.fillStyle = 'rgba(245,248,252,.85)'; g.beginPath(); g.arc(x - r * .3, y - r * .32, r * .48, 0, TAU); g.fill();
      g.beginPath(); g.arc(x + r * .35, y + r * .2, r * .22, 0, TAU); g.fill();
    }
  }

  // forest canopies are stamped from three pre-drawn sprites: far cheaper than thousands of arcs
  const stamps = [0, 1, 2].map(tone => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.scale(16, 16); tree(g, 1.6, 1.6, 1.5, tone);
    return c;
  });
  const stampTree = (g, x, y, r, tone) => g.drawImage(stamps[tone], x - r * 1.6 / 1.5, y - r * 1.6 / 1.5, r * 4 / 1.5, r * 4 / 1.5);
  const grain = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), q = rng(9);
    for (let k = 0; k < 2600; k++) { g.fillStyle = q() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.11)'; g.fillRect(q() * 255, q() * 255, 1.6, 1.6); }
    return c;
  })();

  function buildChunk(i, j) {
    const x0 = i * CHUNK, y0 = j * CHUNK, x1 = x0 + CHUNK, y1 = y0 + CHUNK;
    const c = document.createElement('canvas');
    c.width = c.height = CHUNK * chunkRes;
    const g = c.getContext('2d', { alpha: false });
    g.setTransform(chunkRes, 0, 0, chunkRes, -x0 * chunkRes, -y0 * chunkRes);
    const r = rng(i * 7919 + j * 104729 + 5);
    g.fillStyle = GROUND; g.fillRect(x0, y0, CHUNK, CHUNK);
    // meadow mottling
    for (let k = 0; k < 70; k++) {
      g.fillStyle = r() < .5 ? 'rgba(255,240,150,.05)' : 'rgba(20,60,20,.07)';
      g.beginPath(); g.ellipse(x0 + r() * CHUNK, y0 + r() * CHUNK, 3 + r() * 11, 2 + r() * 7, r() * 3, 0, TAU); g.fill();
    }
    const areas = World.areaGrid.query(x0, y0, x1, y1, []).slice()
      .sort((a, b) => MAP.layers.indexOf(a.l) - MAP.layers.indexOf(b.l));
    for (const a of areas) {
      if (a.l === 'ice') continue; // drawn after the waterways, so rivers vanish under the ice
      g.beginPath();
      for (const ring of a.rings) { poly(g, ring); g.closePath(); }
      g.fillStyle = AREA_COL[a.l]; g.fill('evenodd');
      if (a.l === 'water' || a.l === 'pool') { g.lineWidth = .9; g.strokeStyle = '#b9b39a'; g.stroke(); }
      if (a.l === 'pitch') { g.lineWidth = .35; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); }
      if (a.l === 'parking') { g.lineWidth = .5; g.strokeStyle = '#a5a49e'; g.stroke(); }
      if (a.l === 'farm' || a.l === 'garden') {
        g.save(); g.clip('evenodd');
        g.strokeStyle = 'rgba(60,45,10,.16)'; g.lineWidth = .5; g.beginPath();
        for (let y = Math.floor(a.bb[1]); y < a.bb[3]; y += 2) if (y > y0 - 2 && y < y1 + 2) { g.moveTo(x0, y); g.lineTo(x1, y); }
        g.stroke(); g.restore();
      }
      if (a.l === 'plaza') { // cobbles
        g.save(); g.clip('evenodd');
        g.strokeStyle = 'rgba(70,60,50,.18)'; g.lineWidth = .1; g.beginPath();
        for (let x = x0; x < x1; x += 1.2) { g.moveTo(x, y0); g.lineTo(x, y1); }
        for (let y = y0; y < y1; y += 1.2) { g.moveTo(x0, y); g.lineTo(x1, y); }
        g.stroke(); g.restore();
      }
    }
    hillShade(g, x0, y0);
    contours(g, x0, y0);
    // military ground: fence line as mapped
    for (const a of areas) {
      if (a.l !== 'military') continue;
      g.beginPath();
      for (const ring of a.rings) { poly(g, ring); g.closePath(); }
      g.lineWidth = .7; g.strokeStyle = 'rgba(90,40,30,.85)'; g.setLineDash([2.4, 1.4]); g.stroke(); g.setLineDash([]);
    }
    // waterways
    g.lineJoin = g.lineCap = 'round';
    for (const w of World.water) {
      line(g, w.p, w.w + 1.6, '#a9a58c');
    }
    for (const w of World.water) {
      line(g, w.p, w.w, '#3b7f9e');
      if (w.w > 4) line(g, w.p, w.w * .5, '#468dab');
      if (w.w > 4) line(g, w.p, .35, 'rgba(255,255,255,.28)', [3, 9]);
    }
    for (const a of areas) {
      if (a.l !== 'ice') continue;
      g.beginPath();
      for (const ring of a.rings) { poly(g, ring); g.closePath(); }
      g.fillStyle = AREA_COL.ice; g.fill('evenodd');
      // shore line, then skate and runner tracks on the ice
        g.lineWidth = .9; g.strokeStyle = '#a9b8bf'; g.stroke();
        g.save(); g.clip('evenodd'); g.lineWidth = .25; g.strokeStyle = 'rgba(120,150,170,.35)';
        for (let k = 0; k < 26; k++) { const cx = x0 + r() * CHUNK, cy = y0 + r() * CHUNK, rr = 6 + r() * 30; g.beginPath(); g.ellipse(cx, cy, rr, rr * (.3 + r() * .5), r() * 3, r() * 3, r() * 3 + 2); g.stroke(); }
        g.restore();
    }
    // grain
    for (let gx = x0; gx < x1; gx += CHUNK / 2) for (let gy = y0; gy < y1; gy += CHUNK / 2) g.drawImage(grain, gx, gy, CHUNK / 2, CHUNK / 2);

    const segs = World.roadGrid.query(x0 - 8, y0 - 8, x1 + 8, y1 + 8, []);
    const rs = Array.from(new Set(segs.map(s => s.r))).sort((a, b) => (a.f & 1) - (b.f & 1) || b.k - a.k);
    const ground = rs.filter(r => !(r.f & 1)), bridges = rs.filter(r => r.f & 1);
    const drawRoads = list => {
      // kerbs / sidewalks first so junctions merge
      g.lineCap = 'round';
      for (const rd of list) {
        if (rd.k <= 2) line(g, rd.p, rd.w + 3.4, '#a9a59c');
        else if (rd.k <= 4) line(g, rd.p, rd.w + 1, '#8c877c');
      }
      for (const rd of list) if (rd.k <= 2) line(g, rd.p, rd.w + .5, '#cfccc2');
      for (const rd of list) {
        if (rd.k === 7) { line(g, rd.p, rd.w, '#8d877d'); g.lineCap = 'butt'; line(g, rd.p, rd.w, '#c3bdb0', [.35, .35]); g.lineCap = 'round'; }
        else if (rd.k >= 5) line(g, rd.p, rd.w, ROAD_COL[rd.k], rd.k === 6 ? [] : [1.4, .5]);
      }
      for (const rd of list) if (rd.k <= 4) line(g, rd.p, rd.w, ROAD_COL[rd.k]);
      g.lineCap = 'butt';
      for (const rd of list) {
        if (rd.k === 0) line(g, rd.p, .22, '#e9d76a', [4, 4]);
        else if (rd.k === 1) line(g, rd.p, .18, '#e4e2da', [3, 5]);
      }
      g.lineCap = 'round';
    };
    drawRoads(ground);
    // railway
    for (const t of World.rails) {
      line(g, t.p, 3.6, '#7a6f66');
      g.lineCap = 'butt';
      line(g, t.p, 2.5, '#4d3d31', [.45, .55]);
      for (const off of [-.62, .62]) {
        g.beginPath();
        const p = t.p;
        for (let k = 0; k + 2 < p.length; k += 2) {
          const dx = p[k + 2] - p[k], dy = p[k + 3] - p[k + 1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * off, oy = dx / l * off;
          g.moveTo(p[k] + ox, p[k + 1] + oy); g.lineTo(p[k + 2] + ox, p[k + 3] + oy);
        }
        g.lineWidth = .16; g.strokeStyle = '#c9ccd1'; g.stroke();
      }
      g.lineCap = 'round';
    }
    // level crossings: planks over the rails
    for (const [cx, cy] of World.crossings) {
      const h = World.roadAt(cx, cy, 3);
      if (!h) continue;
      const s = h.s, a = Math.atan2(s.by - s.ay, s.bx - s.ax);
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.fillStyle = '#5b5c61'; g.fillRect(-2.2, -s.r.w / 2, 4.4, s.r.w);
      g.fillStyle = '#d9d9d9'; g.fillRect(-.75, -s.r.w / 2, .16, s.r.w); g.fillRect(.6, -s.r.w / 2, .16, s.r.w);
      for (const side of [-2.8, 2.6]) for (let y = -s.r.w / 2; y < s.r.w / 2; y += 1) {
        g.fillStyle = '#e8e8e8'; g.fillRect(side, y, .3, .5); g.fillStyle = '#c8392f'; g.fillRect(side, y + .5, .3, .5);
      }
      g.restore();
    }
    // bridges with railings
    for (const rd of bridges) {
      g.lineCap = 'butt';
      line(g, rd.p, rd.w + 2.4, 'rgba(10,15,20,.3)');
      line(g, rd.p, rd.w + 1.6, '#d6d1c4');
      line(g, rd.p, rd.w + .6, '#6d685f');
    }
    drawRoads(bridges);

    // parked bay stripes and zebra crossings near the centre
    g.lineCap = 'butt';
    // walls, hedges, fences
    for (const w of World.walls) {
      if (w.k === 1) line(g, w.p, 1.1, '#3f6a34');
      else if (w.k === 0) line(g, w.p, .55, '#b9b2a4');
      else line(g, w.p, .22, '#6b5a45');
    }
    // building shadows and floor slabs
    const blds = World.bGrid.query(x0 - 14, y0 - 14, x1 + 14, y1 + 14, []);
    g.fillStyle = 'rgba(20,24,45,.25)';
    for (const b of blds) {
      if (b.c === 3 || b.dead) continue;
      const d = Math.min(b.h * .38, 7), p = b.p;
      g.beginPath();
      for (let k = 0; k < p.length; k += 2) {
        const n = (k + 2) % p.length;
        g.moveTo(p[k], p[k + 1]); g.lineTo(p[n], p[n + 1]); g.lineTo(p[n] + d, p[n + 1] + d); g.lineTo(p[k] + d, p[k + 1] + d); g.closePath();
      }
      g.fill();
    }
    for (const b of blds) {
      if (b.c === 3) continue;
      if (b.dead) { rubble(g, b); continue; }
      g.beginPath(); poly(g, b.p); g.closePath();
      g.fillStyle = '#5b5650'; g.fill();
      g.lineWidth = .7; g.strokeStyle = 'rgba(30,30,30,.25)'; g.stroke();
    }
    // forest canopy (scenery, baked)
    for (const a of areas) {
      if (a.l !== 'forest' && a.l !== 'scrub') continue;
      const step = a.l === 'forest' ? 5 : 8;
      const gx0 = Math.floor(Math.max(a.bb[0], x0 - 6) / step), gx1 = Math.ceil(Math.min(a.bb[2], x1 + 6) / step);
      const gy0 = Math.floor(Math.max(a.bb[1], y0 - 6) / step), gy1 = Math.ceil(Math.min(a.bb[3], y1 + 6) / step);
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        const q = rng(gx * 92821 + gy * 68917);
        const tx = gx * step + q() * step, ty = gy * step + q() * step;
        let inside = false;
        for (const ring of a.rings) if (inRing(tx, ty, ring)) inside = !inside;
        if (inside && !World.roadAt(tx, ty, 3)) stampTree(g, tx, ty, a.l === 'forest' ? 2.4 + q() * 1.8 : 1 + q(), q() < .55 ? 1 : 0);
      }
    }
    mapEdge(g, x0, y0, segs);
    return c;
  }

  // relief: light from the north-west, computed on a coarse grid and smoothly scaled up
  function hillShade(g, x0, y0) {
    if (!World.hills) return;
    const cell = 8, n = CHUNK / cell + 2, c = document.createElement('canvas');
    c.width = c.height = n;
    const h = c.getContext('2d'), img = h.createImageData(n, n), grad = { x: 0, y: 0 };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      World.slope(x0 + (i - .5) * cell, y0 + (j - .5) * cell, grad);
      const steep = Math.hypot(grad.x, grad.y), light = (grad.x + grad.y) * .75, o = (j * n + i) * 4;
      const dark = light < 0;
      img.data[o] = dark ? 12 : 255; img.data[o + 1] = dark ? 18 : 245; img.data[o + 2] = dark ? 45 : 205;
      img.data[o + 3] = Math.min(150, Math.abs(light) * (dark ? 200 : 130) + Math.max(0, steep - .55) * 90);
    }
    h.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(c, x0 - cell, y0 - cell, n * cell, n * cell);
  }
  // contour lines every 20 m of height
  function contours(g, x0, y0) {
    if (!World.hills) return;
    const cell = 8;
    g.beginPath();
    for (let y = y0; y < y0 + CHUNK; y += cell) for (let x = x0; x < x0 + CHUNK; x += cell) {
      const v = [World.elevation(x, y), World.elevation(x + cell, y), World.elevation(x + cell, y + cell), World.elevation(x, y + cell)];
      const lo = Math.min(...v), hi = Math.max(...v);
      if (hi - lo < .6) continue;
      for (let level = Math.ceil(lo / 20) * 20; level <= hi; level += 20) {
        const pts = [];
        const corner = [[x, y], [x + cell, y], [x + cell, y + cell], [x, y + cell]];
        for (let k = 0; k < 4; k++) {
          const a = v[k], b = v[(k + 1) % 4];
          if ((a < level) === (b < level)) continue;
          const t = (level - a) / (b - a), p = corner[k], q = corner[(k + 1) % 4];
          pts.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
        }
        if (pts.length >= 2) { g.moveTo(...pts[0]); g.lineTo(...pts[1]); }
      }
    }
    g.lineWidth = .35; g.strokeStyle = 'rgba(70,50,20,.22)'; g.stroke();
  }

  function rubble(g, b) {
    g.beginPath(); poly(g, b.p); g.closePath(); g.fillStyle = '#6d6259'; g.fill();
    const q = rng(b.s + 3);
    for (let i = 0; i < Math.min(60, b.area / 1.5); i++) {
      const x = lerp(b.bb[0], b.bb[2], q()), y = lerp(b.bb[1], b.bb[3], q());
      if (!inRing(x, y, b.p)) continue;
      g.save(); g.translate(x, y); g.rotate(q() * 6);
      g.fillStyle = ['#a4503c', '#d9cdb4', '#8a837b', '#5b4636'][i % 4];
      g.fillRect(-.6, -.2, .5 + q() * 1.2, .25 + q() * .5);
      g.restore();
    }
  }

  // the end of the map: darkness beyond it and barriers on the roads leading out
  function mapEdge(g, x0, y0, roadSegs) {
    if (!TOWN.edgeMarkers) return;
    const x1 = x0 + CHUNK, y1 = y0 + CHUNK, W = World.W, H = World.H, F = 45;
    if (x0 > F && y0 > F && x1 < W - F && y1 < H - F) return;
    const fade = (ax, ay, bx, by, rx, ry, rw, rh) => {
      const gr = g.createLinearGradient(ax, ay, bx, by);
      gr.addColorStop(0, 'rgba(8,14,11,.92)'); gr.addColorStop(1, 'rgba(8,14,11,0)');
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
    };
    g.fillStyle = 'rgba(8,14,11,.92)';
    if (x0 < 0) g.fillRect(x0, y0, -x0, CHUNK);
    if (y0 < 0) g.fillRect(x0, y0, CHUNK, -y0);
    if (x1 > W) g.fillRect(W, y0, x1 - W, CHUNK);
    if (y1 > H) g.fillRect(x0, H, CHUNK, y1 - H);
    if (x0 < F) fade(0, 0, F, 0, 0, y0, F, CHUNK);
    if (y0 < F) fade(0, 0, 0, F, x0, 0, CHUNK, F);
    if (x1 > W - F) fade(W, 0, W - F, 0, W - F, y0, F, CHUNK);
    if (y1 > H - F) fade(0, H, 0, H - F, x0, H - F, CHUNK, F);
    const M = 9;
    for (const s of roadSegs) {
      if (s.r.k > 4) continue;
      for (const [axis, line] of [[0, M], [0, W - M], [1, M], [1, H - M]]) {
        const a = axis ? s.ay : s.ax, b = axis ? s.by : s.bx;
        if ((a < line) === (b < line)) continue;
        const t = (line - a) / (b - a), x = lerp(s.ax, s.bx, t), y = lerp(s.ay, s.by, t);
        g.save(); g.translate(x, y); g.rotate(axis ? 0 : Math.PI / 2);
        for (let i = -s.r.w / 2; i < s.r.w / 2; i += 1) { g.fillStyle = (Math.floor(i + 20) % 2) ? '#e8e8e8' : '#d2342a'; g.fillRect(i, -.5, 1, 1); }
        g.restore();
      }
    }
  }

  function invalidate(x0, y0, x1, y1) {
    for (let i = Math.floor((x0 - 14) / CHUNK); i <= Math.floor((x1 + 14) / CHUNK); i++)
      for (let j = Math.floor((y0 - 14) / CHUNK); j <= Math.floor((y1 + 14) / CHUNK); j++) chunks.delete(i + ',' + j);
  }

  let builtThisFrame = 0, prevX = 0, prevY = 0;
  function readAhead(x0, y0, x1, y1, dx, dy) {
    const sx = Math.abs(dx) > .02 ? Math.sign(dx) : 0, sy = Math.abs(dy) > .02 ? Math.sign(dy) : 0;
    if (!sx && !sy) return;
    for (let i = Math.floor((x0 + sx * 70) / CHUNK); i <= Math.floor((x1 + sx * 70) / CHUNK); i++)
      for (let j = Math.floor((y0 + sy * 70) / CHUNK); j <= Math.floor((y1 + sy * 70) / CHUNK); j++)
        if (!chunks.has(i + ',' + j)) { chunks.set(i + ',' + j, buildChunk(i, j)); return; }
  }
  function drawGround(x0, y0, x1, y1) {
    builtThisFrame = 0;
    // the very first view is built in one go; afterwards at most one or two tiles per frame
    let budget = touchDevice ? 1 : 2;
    const dx = cam.x - prevX, dy = cam.y - prevY;
    prevX = cam.x; prevY = cam.y;
    const want = [];
    for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++)
      for (let j = Math.floor(y0 / CHUNK); j <= Math.floor(y1 / CHUNK); j++) want.push([i, j]);
    // after a jump (start, teleport) most of the view is missing: build it in one go instead of flashing
    if (want.filter(([i, j]) => !chunks.has(i + ',' + j)).length * 2 >= want.length) budget = 16;
    for (const [i, j] of want) {
      const k = i + ',' + j;
      let c = chunks.get(k);
      if (!c && builtThisFrame < budget) { c = buildChunk(i, j); builtThisFrame++; }
      if (c) {
        chunks.delete(k); chunks.set(k, c); // LRU order
        ctx.drawImage(c, i * CHUNK, j * CHUNK, CHUNK + .15, CHUNK + .15);
      } else { ctx.fillStyle = GROUND; ctx.fillRect(i * CHUNK, j * CHUNK, CHUNK, CHUNK); }
    }
    if (!builtThisFrame) readAhead(x0, y0, x1, y1, dx, dy);
    const limit = Math.max(want.length + 6, Math.round((touchDevice ? 60e6 : 170e6) / (CHUNK * CHUNK * chunkRes * chunkRes * 4)));
    while (chunks.size > limit) {
      const k = chunks.keys().next().value;
      const c = chunks.get(k); c.width = c.height = 0;
      chunks.delete(k);
    }
  }

  // ----- buildings (pseudo-3D, roofs lean away from the screen centre) -----
  const SNOWROOFS = ['#f4f6f8', '#e7ebef', '#dbe1e6', '#eef0ee'];
  const ROOFS = ['#a4503c', '#8e4436', '#b4664a', '#6f6a68', '#7d5548', '#9a8f84', '#585a62', '#a87154'];
  const WALLS = ['#e8dfc9', '#d9cdb4', '#c9b497', '#e4e1da', '#b7a58c', '#d6c3a1', '#c8cbc4', '#dcae84'];
  const shadeCache = new Map();
  function shade(hex, f) {
    const k = hex + (f * 100 | 0);
    let v = shadeCache.get(k);
    if (!v) {
      const n = parseInt(hex.slice(1), 16);
      v = `rgb(${clamp((n >> 16) * f, 0, 255) | 0},${clamp((n >> 8 & 255) * f, 0, 255) | 0},${clamp((n & 255) * f, 0, 255) | 0})`;
      shadeCache.set(k, v);
    }
    return v;
  }
  const house = TOWN.medienhaus ? World.insideBuilding(...TOWN.medienhaus) || World.bGrid.query(TOWN.medienhaus[0] - 25, TOWN.medienhaus[1] - 25, TOWN.medienhaus[0] + 25, TOWN.medienhaus[1] + 25, [])
    .sort((a, b) => dist(a.x, a.y, ...TOWN.medienhaus) - dist(b.x, b.y, ...TOWN.medienhaus))[0] : null;
  function colours(b) {
    if (b === house) return ['#9e2b27', '#f2efe6'];
    if (b.c === 1) return ['#4f6f66', '#d8d2c2'];
    if (b.c === 2) return [['#8f9498', '#77807f', '#9d9488'][b.s % 3], '#b9b7b0'];
    if (b.c === 3) return ['#8a8680', '#777'];
    if (b.c === 4) return [['#6d6660', '#7a5a46', '#5f6266'][b.s % 3], '#a99c86'];
    if (b.c === 5) return ['#7b4a40', '#e9e2cd'];
    if (TOWN.winter && b.s % 5) return [SNOWROOFS[b.s % SNOWROOFS.length], WALLS[(b.s >> 3) % WALLS.length]]; // most roofs under snow
    return [ROOFS[b.s % ROOFS.length], WALLS[(b.s >> 3) % WALLS.length]];
  }
  const vis = [], roofBuf = new Float32Array(4096);
  const LEAN = .0085; // perspective strength per metre of height

  function drawBuildings(x0, y0, x1, y1, night) {
    const pad = 35;
    World.bGrid.query(x0 - pad, y0 - pad, x1 + pad, y1 + pad, vis);
    for (const b of vis) b._d = (b.x - cam.x) ** 2 + (b.y - cam.y) ** 2;
    vis.sort((a, b) => b._d - a._d);
    const detail = cam.s > 4.5 && !quality.low;
    for (const b of vis) {
      const p = b.p, n = p.length;
      if (b.dead || n > roofBuf.length) continue;
      const k = b.h * LEAN, [roof, wall] = colours(b);
      for (let i = 0; i < n; i += 2) {
        roofBuf[i] = p[i] + (p[i] - cam.x) * k;
        roofBuf[i + 1] = p[i + 1] + (p[i + 1] - cam.y) * k;
      }
      // see through the roof when the camera subject is underneath (arcades, passages)
      const through = b.c === 3 || (Math.abs(b.x - cam.fx) < 60 && Math.abs(b.y - cam.fy) < 60 && inRing(cam.fx, cam.fy, b.p));
      if (through) ctx.globalAlpha = .45;
      if (b.c !== 3) {
        for (let i = 0; i < n; i += 2) {
          const j = (i + 2) % n;
          let nx = p[j + 1] - p[i + 1], ny = p[i] - p[j];
          if (b.ccw < 0) { nx = -nx; ny = -ny; }
          const l = Math.hypot(nx, ny) || 1;
          // only walls that face the camera are visible
          if (nx * (cam.x - p[i]) + ny * (cam.y - p[i + 1]) <= 0) continue;
          ctx.beginPath();
          ctx.moveTo(p[i], p[i + 1]); ctx.lineTo(p[j], p[j + 1]);
          ctx.lineTo(roofBuf[j], roofBuf[j + 1]); ctx.lineTo(roofBuf[i], roofBuf[i + 1]);
          ctx.closePath();
          ctx.fillStyle = shade(wall, .78 - (nx / l) * .14 - (ny / l) * .18);
          ctx.fill();
          // window rows
          const depth = Math.hypot(roofBuf[i] - p[i], roofBuf[i + 1] - p[i + 1]);
          if (detail && l > 4 && depth > .8 && b.c !== 4 && b.c !== 2) {
            const floors = Math.min(5, Math.max(1, Math.round(b.h / 3.2)));
            const cnt = Math.floor(l / 2.6);
            ctx.beginPath();
            for (let f = 0; f < floors; f++) {
              const t = (f + .55) / floors;
              const ax = lerp(p[i], roofBuf[i], t), ay = lerp(p[i + 1], roofBuf[i + 1], t);
              const bx = lerp(p[j], roofBuf[j], t), by = lerp(p[j + 1], roofBuf[j + 1], t);
              ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
            }
            const seg = l / (cnt || 1);
            ctx.setLineDash([seg * .42, seg * .58]);
            ctx.lineDashOffset = -seg * .29;
            ctx.lineWidth = Math.min(1.1, depth / floors * .5);
            ctx.strokeStyle = night && (b.s % 3) ? 'rgba(255,214,120,.85)' : 'rgba(40,58,80,.72)';
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.lineDashOffset = 0;
          }
        }
      }
      ctx.beginPath();
      ctx.moveTo(roofBuf[0], roofBuf[1]);
      for (let i = 2; i < n; i += 2) ctx.lineTo(roofBuf[i], roofBuf[i + 1]);
      ctx.closePath();
      ctx.fillStyle = roof; ctx.fill();
      // pitched roof: lighter half split along the long axis
      if (n === 8 && b.c !== 2 && b.c !== 3) {
        const d01 = (p[2] - p[0]) ** 2 + (p[3] - p[1]) ** 2, d12 = (p[4] - p[2]) ** 2 + (p[5] - p[3]) ** 2;
        const o = d01 < d12 ? 0 : 2; // short edge first
        const q = t => (t + o) % 8;
        const m1x = (roofBuf[q(0)] + roofBuf[q(2)]) / 2, m1y = (roofBuf[q(1)] + roofBuf[q(3)]) / 2;
        const m2x = (roofBuf[q(4)] + roofBuf[q(6)]) / 2, m2y = (roofBuf[q(5)] + roofBuf[q(7)]) / 2;
        ctx.beginPath();
        ctx.moveTo(m1x, m1y); ctx.lineTo(roofBuf[q(2)], roofBuf[q(3)]); ctx.lineTo(roofBuf[q(4)], roofBuf[q(5)]); ctx.lineTo(m2x, m2y);
        ctx.closePath();
        ctx.fillStyle = shade(roof, 1.17); ctx.fill();
        ctx.beginPath(); ctx.moveTo(m1x, m1y); ctx.lineTo(m2x, m2y);
        ctx.lineWidth = .3; ctx.strokeStyle = shade(roof, .72); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(roofBuf[0], roofBuf[1]);
        for (let i = 2; i < n; i += 2) ctx.lineTo(roofBuf[i], roofBuf[i + 1]);
        ctx.closePath();
      } else if (b.area > 220 && b.c !== 3) {
        ctx.save(); ctx.clip();
        ctx.lineWidth = 2.2; ctx.strokeStyle = shade(roof, 1.15); ctx.stroke();
        ctx.fillStyle = shade(roof, .75);
        for (let i = 0; i < 3; i++) ctx.fillRect(b.x + (b.x - cam.x) * k + ((b.s >> i * 2) % 7) - 4, b.y + (b.y - cam.y) * k + ((b.s >> i * 3) % 7) - 4, 1.4, 1.1);
        ctx.restore();
      }
      ctx.lineWidth = .22; ctx.strokeStyle = shade(roof, .62); ctx.stroke();
      if (b.c === 1 && b.area > 150) { // churches get a cross on the roof
        const rx = b.x + (b.x - cam.x) * k, ry = b.y + (b.y - cam.y) * k;
        ctx.fillStyle = '#f1e6c4'; ctx.fillRect(rx - .35, ry - 2.2, .7, 4.4); ctx.fillRect(rx - 1.4, ry - .9, 2.8, .7);
      }
      if (through) ctx.globalAlpha = 1;
    }
  }

  // The twin towers of the Stadtkirche (built 1863-66 by Ferdinand Stadler). Position from the two corner
  // bays of the footprint; shape and height are schematic.
  const TOWERS = TOWN.towers || [], TOWER_A = -.46, TOWER_H = 34, SPIRE_H = 46;
  function drawHouseSign() {
    if (!house || house.dead || Math.abs(cam.x - house.x) > 220 || Math.abs(cam.y - house.y) > 220) return;
    const k = house.h * LEAN, x = house.x + (house.x - cam.x) * k, y = house.y + (house.y - cam.y) * k;
    ctx.save();
    ctx.translate(x, y);
    ctx.font = '900 2.6px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText((TOWN.houseSign || 'MEDIENHAUS')).width + 2;
    ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2, -2, w, 4);
    ctx.fillStyle = '#c8312b'; ctx.fillText((TOWN.houseSign || 'MEDIENHAUS'), 0, .2);
    ctx.restore();
  }
  function drawTowers() {
    if (!TOWERS.length || Math.abs(cam.x - TOWERS[0][0]) > 220 || Math.abs(cam.y - TOWERS[0][1]) > 220) return;
    const lift = (x, y, h) => [x + (x - cam.x) * h * LEAN * .7, y + (y - cam.y) * h * LEAN * .7];
    const order = TOWERS.slice().sort((a, b) => dist(b[0], b[1], cam.x, cam.y) - dist(a[0], a[1], cam.x, cam.y));
    for (const [tx, ty] of order) {
      const c = Math.cos(TOWER_A) * 3.3, s = Math.sin(TOWER_A) * 3.3;
      const base = [[tx + c - s, ty + s + c], [tx - c - s, ty - s + c], [tx - c + s, ty - s - c], [tx + c + s, ty + s - c]];
      const top = base.map(([x, y]) => lift(x, y, TOWER_H)), apex = lift(tx, ty, SPIRE_H);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, mx = (base[i][0] + base[j][0]) / 2, my = (base[i][1] + base[j][1]) / 2;
        if ((mx - tx) * (cam.x - mx) + (my - ty) * (cam.y - my) <= 0) continue;
        ctx.beginPath(); ctx.moveTo(...base[i]); ctx.lineTo(...base[j]); ctx.lineTo(...top[j]); ctx.lineTo(...top[i]); ctx.closePath();
        ctx.fillStyle = shade('#d9d1bd', .86 - ((mx - tx) + (my - ty)) * .035); ctx.fill();
        ctx.lineWidth = .2; ctx.strokeStyle = '#8b8474'; ctx.stroke();
        for (const f of [.45, .66, .86]) { // window openings
          const px = lerp(mx, (top[i][0] + top[j][0]) / 2, f), py = lerp(my, (top[i][1] + top[j][1]) / 2, f);
          ctx.fillStyle = '#4a4e5c'; ctx.beginPath(); ctx.arc(px, py, .55, 0, TAU); ctx.fill();
        }
      }
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        ctx.beginPath(); ctx.moveTo(...top[i]); ctx.lineTo(...top[j]); ctx.lineTo(...apex); ctx.closePath();
        ctx.fillStyle = shade('#5d7f73', .78 + i * .13); ctx.fill();
        ctx.lineWidth = .15; ctx.strokeStyle = '#35493f'; ctx.stroke();
      }
      ctx.fillStyle = '#f0cf62'; ctx.beginPath(); ctx.arc(apex[0], apex[1], .45, 0, TAU); ctx.fill();
    }
  }

  // ----- free-standing trees and fountains -----
  const props = new Grid(16), visP = [];
  (function placeProps() {
    const add = (x, y, kind, r, tone, n) => props.add({ x, y, kind, r, tone, n }, x - r, y - r, x + r, y + r);
    for (const t of MAP.trees) if (!World.roadAt(t[0] / 10, t[1] / 10, .4)) add(t[0] / 10, t[1] / 10, 'tree', 2.3, 2);
    for (const a of World.areas) {
      if (a.l !== 'park' && a.l !== 'cemetery' && a.l !== 'garden') continue;
      const q = rng(Math.round(a.bb[0] * 13 + a.bb[1] * 7));
      const n = Math.min(60, (a.bb[2] - a.bb[0]) * (a.bb[3] - a.bb[1]) / (a.l === 'park' ? 160 : 260));
      for (let i = 0; i < n; i++) {
        const x = lerp(a.bb[0], a.bb[2], q()), y = lerp(a.bb[1], a.bb[3], q());
        if (inRing(x, y, a.rings[0]) && !World.roadAt(x, y, 2) && !World.insideBuilding(x, y)) add(x, y, 'tree', 1.4 + q() * 1.4, q() < .5 ? 0 : 2);
      }
    }
    for (const p of World.pois) if (p.t === 'fountain' && !World.insideBuilding(p.x, p.y) && !World.roadAt(p.x, p.y, .8)) add(p.x, p.y, 'fountain', 1.8, 0, p.n);
  })();

  // Stone basin with a rim, water, a central column and four jets.
  function fountain(o, t) {
    const { x, y } = o;
    const octagon = (r, dx = 0, dy = 0) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; ctx[i ? 'lineTo' : 'moveTo'](x + dx + Math.cos(a) * r, y + dy + Math.sin(a) * r); }
      ctx.closePath();
    };
    ctx.fillStyle = 'rgba(15,20,35,.3)'; octagon(2.05, .55, .65); ctx.fill();
    ctx.fillStyle = '#8f887a'; octagon(2.05); ctx.fill();
    ctx.fillStyle = '#ddd6c4'; octagon(1.92, -.08, -.1); ctx.fill();
    ctx.fillStyle = '#2f7f9f'; octagon(1.45); ctx.fill();
    ctx.fillStyle = '#4aa8c8'; octagon(1.3, -.1, -.1); ctx.fill();
    ctx.lineWidth = .1;
    for (let i = 0; i < 2; i++) { // ripples
      const p = (t * .55 + i * .5) % 1;
      ctx.strokeStyle = `rgba(235,250,255,${.75 * (1 - p)})`; ctx.beginPath(); ctx.arc(x, y, .45 + p * .8, 0, TAU); ctx.stroke();
    }
    const h = 3.2 * LEAN, tx = x + (x - cam.x) * h, ty = y + (y - cam.y) * h;
    ctx.strokeStyle = '#b9b19d'; ctx.lineWidth = .5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(tx, ty, .42, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8f887a'; ctx.beginPath(); ctx.arc(tx, ty, .18, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) { // water jets falling into the basin
      const a = i * TAU / 4 + .4, ex = tx + Math.cos(a) * .95, ey = ty + Math.sin(a) * .95;
      ctx.strokeStyle = 'rgba(220,245,255,.9)'; ctx.lineWidth = .14;
      ctx.beginPath(); ctx.moveTo(tx + Math.cos(a) * .32, ty + Math.sin(a) * .32); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = 'rgba(240,252,255,.95)'; ctx.beginPath(); ctx.arc(ex, ey, .12 + .06 * Math.sin(t * 9 + i * 2), 0, TAU); ctx.fill();
    }
    ctx.lineCap = 'butt';
  }

  function drawProps(x0, y0, x1, y1, t) {
    props.query(x0 - 5, y0 - 5, x1 + 5, y1 + 5, visP);
    for (const o of visP) {
      if (o.dead) continue;
      if (o.kind === 'fountain') {
        fountain(o, t);
      } else {
        const h = o.r * 2.2 * LEAN;
        tree(ctx, o.x + (o.x - cam.x) * h, o.y + (o.y - cam.y) * h, o.r, o.tone);
      }
    }
  }

  // ----- vehicle sprites -----
  const sprites = new Map();
  const padOf = type => type.tank ? 5 : 1; // the gun barrel reaches beyond the hull
  function sprite(type, colour) {
    const key = type.id + colour;
    let c = sprites.get(key);
    if (c) return c;
    const S = 16, L = type.len, Wd = type.wid, pad = padOf(type);
    c = document.createElement('canvas');
    c.width = Math.ceil((L + pad) * S); c.height = Math.ceil((Wd + 1) * S);
    const g = c.getContext('2d');
    g.scale(S, S); g.translate((L + pad) / 2, (Wd + 1) / 2);
    const rr = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
    const wheel = (x, y, l, w) => rr(x - l / 2, y - w / 2, l, w, w * .3, '#17181b');
    const hl = L / 2, hw = Wd / 2;
    if (type.bike) {
      const moto = type.id === 'motorrad';
      wheel(-hl * .66, 0, moto ? .72 : .66, moto ? .24 : .1); wheel(hl * .66, 0, moto ? .68 : .66, moto ? .2 : .1);
      rr(-hl * .62, moto ? -.17 : -.05, hl * 1.2, moto ? .34 : .1, .1, colour);
      if (moto) { rr(-hl * .15, -.27, hl * .55, .54, .2, shade(colour, 1.15)); rr(-hl * .62, -.16, hl * .45, .32, .12, '#222'); }
      if (type.id === 'ebike') rr(-hl * .3, -.16, hl * .5, .32, .08, '#2c2f36'); // battery
      rr(hl * .42, -type.wid / 2 + .04, .1, type.wid - .08, .05, '#333');
    } else if (type.tank) {
      for (const sy of [-hw, hw - .8]) {
        rr(-hl, sy, L - .2, .8, .3, '#2b2d25');
        for (let x = -hl + .2; x < hl - .4; x += .42) rr(x, sy + .06, .18, .68, .04, '#44473a');
      }
      rr(-hl + .25, -hw + .62, L - .75, Wd - 1.24, .45, colour);
      rr(hl - .9, -hw + .75, .6, Wd - 1.5, .2, shade(colour, .82));
      for (let i = 0; i < 4; i++) rr(-hl + .45 + i * .3, -.7, .15, 1.4, .05, shade(colour, .7));
      rr(.5, -.27, hl + 1.5, .54, .1, '#23261c');
      rr(.5, -.17, hl + 1.45, .34, .08, shade(colour, 1.05));
      rr(hl + 1.6, -.32, .55, .64, .1, '#23261c');
      rr(-1.75, -1.32, 3.15, 2.64, .9, '#262a1d');
      rr(-1.6, -1.18, 2.85, 2.36, .8, shade(colour, 1.32));
      rr(-1.05, -.62, .95, .95, .48, '#2f3324');
      rr(-.9, -.47, .65, .65, .33, shade(colour, .95));
      rr(.2, -.85, .6, .5, .12, shade(colour, .9));
    } else if (type.id === 'traktor') {
      wheel(-hl * .5, -hw, 1.6, .55); wheel(-hl * .5, hw, 1.6, .55); wheel(hl * .65, -hw * .8, .9, .36); wheel(hl * .65, hw * .8, .9, .36);
      rr(-hl * .1, -hw * .42, hl * 1.08, hw * .84, .25, colour);
      rr(-hl * .85, -hw * .66, hl * .85, hw * 1.32, .25, shade(colour, .82));
      rr(-hl * .72, -hw * .5, hl * .62, hw, .12, '#9fd0e4');
      rr(-hl * .68, -hw * .44, hl * .52, hw * .88, .1, '#e9e4d4');
      rr(hl * .5, -.08, .16, .16, .08, '#222');
      rr(hl * .92, -hw * .34, .1, hw * .68, .03, '#222');
    } else if (!type.bike && !type.tank) {
      for (const sx of [-hl * .62, hl * .62]) for (const sy of [-hw * .93, hw * .93]) wheel(sx, sy, .85, .34);
      rr(-hl, -hw, L, Wd, type.id === 'sport' ? .75 : .45, shade(colour, .7));
      rr(-hl + .12, -hw + .1, L - .24, Wd - .2, type.id === 'sport' ? .65 : .4, colour);
      if (type.id === 'bus') {
        rr(-hl + .5, -hw + .35, L - 1.5, Wd - .7, .25, shade(colour, 1.12));
        rr(hl - .75, -hw + .2, .5, Wd - .4, .15, '#2b3d4f');
        for (let x = -hl + 1; x < hl - 2; x += 1.5) { rr(x, -hw + .14, 1.1, .22, .08, '#2b3d4f'); rr(x, hw - .36, 1.1, .22, .08, '#2b3d4f'); }
        rr(-1.4, -.45, 2.2, .9, .15, shade(colour, .86));
      } else if (type.id === 'transporter') {
        rr(hl - 1.65, -hw + .22, .65, Wd - .44, .14, '#2b3d4f');
        rr(-hl + .3, -hw + .26, L - 2.2, Wd - .52, .2, shade(colour, 1.14));
        for (let x = -hl + .9; x < hl - 2.4; x += .9) rr(x, -hw + .3, .12, Wd - .6, .04, shade(colour, .92));
      } else {
        const sport = type.id === 'sport', cabX = sport ? -hl * .45 : -hl * .58, cabL = L * (sport ? .44 : .56);
        rr(cabX, -hw + .2, cabL, Wd - .4, .4, '#2b3d4f');
        rr(cabX + cabL * .2, -hw + .27, cabL * (sport ? .48 : .55), Wd - .54, .22, shade(colour, 1.12));
        rr(cabX + cabL * .76, -hw + .3, cabL * .18, Wd - .6, .12, '#7fa9c4');
        if (sport) { rr(-hl + .12, -hw + .06, .3, Wd - .12, .1, shade(colour, .55)); rr(hl * .2, -.28, hl * .7, .14, .05, '#fff'); rr(hl * .2, .14, hl * .7, .14, .05, '#fff'); }
        if (type.id === 'polizei') {
          rr(-hl + .2, -hw + .04, L - .4, .26, .08, '#e8641e'); rr(-hl + .2, hw - .3, L - .4, .26, .08, '#e8641e');
          rr(-.35, -hw + .28, .5, Wd - .56, .1, '#222a');
        }
        if (type.id === 'taxi') { rr(-.4, -.3, .55, .6, .1, '#222'); rr(-.34, -.24, .43, .48, .08, '#ffe36a'); }
      }
      rr(hl - .2, -hw + .2, .17, .46, .05, '#fff6c9'); rr(hl - .2, hw - .66, .17, .46, .05, '#fff6c9');
      rr(-hl + .03, -hw + .2, .17, .46, .05, '#c4302b'); rr(-hl + .03, hw - .66, .17, .46, .05, '#c4302b');
      wheel(hl * .28, -hw - .1, .24, .2); wheel(hl * .28, hw + .1, .24, .2);
    }
    sprites.set(key, c);
    return c;
  }

  function drawVehicle(v, t) {
    const c = sprite(v.type, v.colour), L = v.type.len, Wd = v.type.wid, pad = padOf(v.type);
    if (v.crushed) { // flattened by the tank
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.a); ctx.scale(1.08, 1.2); ctx.globalAlpha = .75;
      ctx.drawImage(c, -(L + pad) / 2, -(Wd + 1) / 2, L + pad, Wd + 1);
      ctx.fillStyle = 'rgba(25,22,20,.55)'; ctx.fillRect(-L / 2, -Wd * .3, L, Wd * .22); ctx.fillRect(-L / 2, Wd * .1, L, Wd * .22);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(v.x + .45, v.y + .55); ctx.rotate(v.a);
    ctx.fillStyle = 'rgba(10,12,25,.32)';
    ctx.beginPath(); ctx.roundRect(-L / 2, -Wd / 2, L, Wd, .5); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(v.x, v.y); ctx.rotate(v.a);
    ctx.drawImage(c, -(L + pad) / 2, -(Wd + 1) / 2, L + pad, Wd + 1);
    if (v.type.bike && (v.driver || v.ai)) { // the rider
      ctx.fillStyle = v.rider || '#f2c230'; ctx.beginPath(); ctx.ellipse(-.05, 0, .3, .46, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = v.type.id === 'motorrad' ? '#1d1f24' : '#e8e4da'; ctx.beginPath(); ctx.arc(.14, 0, .27, 0, TAU); ctx.fill();
      ctx.strokeStyle = v.rider || '#f2c230'; ctx.lineWidth = .13;
      ctx.beginPath(); ctx.moveTo(-.05, -.32); ctx.lineTo(L * .24, -.3); ctx.moveTo(-.05, .32); ctx.lineTo(L * .24, .3); ctx.stroke();
    }
    if (v.hp < 55) {
      ctx.fillStyle = 'rgba(20,18,16,.5)';
      ctx.beginPath(); ctx.ellipse(L * .32, -Wd * .15, .7, .5, .5, 0, TAU); ctx.fill();
      if (v.hp < 30) { ctx.beginPath(); ctx.ellipse(-L * .2, Wd * .2, .9, .55, -.4, 0, TAU); ctx.fill(); }
    }
    if (v.braking) {
      ctx.fillStyle = 'rgba(255,50,40,.8)';
      ctx.fillRect(-L / 2 - .1, -Wd / 2 + .2, .28, .46); ctx.fillRect(-L / 2 - .1, Wd / 2 - .66, .28, .46);
    }
    if (v.siren) {
      const on = (t * 6 | 0) % 2;
      ctx.fillStyle = on ? '#3f7bff' : '#bcd2ff';
      ctx.fillRect(-.3, -Wd / 2 + .35, .42, .5);
      ctx.fillStyle = on ? '#bcd2ff' : '#3f7bff';
      ctx.fillRect(-.3, Wd / 2 - .85, .42, .5);
    }
    ctx.restore();
  }

  function drawPerson(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1.35, 1.35); // slightly larger than life, so people stay readable
    ctx.fillStyle = 'rgba(10,12,25,.3)'; ctx.beginPath(); ctx.arc(.22, .28, .48, 0, TAU); ctx.fill();
    ctx.rotate(p.a);
    if (p.down > 0) {
      ctx.fillStyle = p.shirt; ctx.beginPath(); ctx.ellipse(0, 0, .75, .38, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(.8, 0, .27, 0, TAU); ctx.fill();
    } else {
      const s = Math.sin(p.step) * (p.moving ? .34 : 0);
      ctx.fillStyle = '#2a2f3d'; ctx.fillRect(-.18 + s, -.3, .42, .22); ctx.fillRect(-.18 - s, .08, .42, .22);
      ctx.fillStyle = p.shirt; ctx.beginPath(); ctx.ellipse(0, 0, .3, .55, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8b896'; ctx.beginPath(); ctx.arc(.1 - s * .6, -.5, .13, 0, TAU); ctx.arc(.1 + s * .6, .5, .13, 0, TAU); ctx.fill();
      ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(0, 0, .29, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8b896'; ctx.beginPath(); ctx.arc(.2, 0, .13, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  return { invalidate, canvas, ctx, cam, resize, adapt, quality, baseScale, drawGround, drawTowers, drawHouseSign, house, drawBuildings, drawProps, drawVehicle, drawPerson, props, shade,
    touchDevice, LEAN, tree,
    get vw() { return vw; }, get vh() { return vh; }, get dpr() { return dpr; }, get chunkCount() { return chunks.size; } };
})();
