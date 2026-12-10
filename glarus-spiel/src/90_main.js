// ---------- frame composition and main loop ----------
(() => {
  const { ctx, cam } = Render;
  const confetti = [];
  let last = performance.now(), time = 0, titleT = 0;

  function cameraUpdate(dt) {
    if (UI.mode === 'title') { // slow flight over the old town behind the menu
      titleT += dt;
      const T = TOWN.title;
      cam.x = T.x + Math.sin(titleT * .045) * T.rx; cam.y = T.y + Math.cos(titleT * .031) * T.ry;
      cam.s = Render.baseScale() * .72;
      return;
    }
    const f = Game.focus();
    cam.fx = f.x; cam.fy = f.y;
    const lead = f.vehicle || f.riding ? .48 : 0;
    const tx = f.x + clamp(f.vx * lead, -Render.vw * .22 / cam.s, Render.vw * .22 / cam.s);
    const ty = f.y + clamp(f.vy * lead, -Render.vh * .2 / cam.s, Render.vh * .2 / cam.s);
    const k = 1 - Math.exp(-5 * dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    if (Math.abs(f.x - cam.x) > 120 || Math.abs(f.y - cam.y) > 120) { cam.x = f.x; cam.y = f.y; }
    const want = Render.baseScale() * (f.vehicle ? 1.04 - clamp(f.speed / 48, 0, 1) * .36 - (Game.S.boosting ? .07 : 0) : f.riding ? .95 : 1.65);
    cam.s += (want - cam.s) * (1 - Math.exp(-1.6 * dt));
  }

  function drawRoute() {
    const r = Game.S.route;
    if (!r || r.length < 2) return;
    ctx.beginPath();
    r.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,210,50,.38)'; ctx.stroke();
    ctx.setLineDash([.1, 4]); ctx.lineDashOffset = -time * 9; ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(255,240,170,.9)'; ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }

  function ring(x, y, r, col) {
    const p = (time * 1.4) % 1;
    ctx.lineWidth = .55; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1 - p;
    ctx.beginPath(); ctx.arc(x, y, r * (.4 + p * 1.1), 0, TAU); ctx.stroke();
    ctx.globalAlpha = .22; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The Landsgemeinde ring on the Zaunplatz is set up once the benches have arrived (position approximate).
  const RING = TOWN.ring;
  const benchesUp = () => { const job = Game.S.job; return Game.save.story > 4 || !!(job && job.type === 'story' && job.def.finale); };
  World.setBenches(benchesUp);
  // people sitting on the benches (fixed seats, chosen once)
  const crowd = [];
  if (RING) {
    const q = rng(1291);
    for (let i = 0; i < 70; i++) {
      const ring = Math.floor(q() * 6), r = 10 + ring * 3 + .9, quarter = Math.floor(q() * 4);
      const a = quarter * Math.PI / 2 + .15 + q() * (Math.PI / 2 - .3);
      crowd.push({ x: RING.x + Math.cos(a) * r, y: RING.y + Math.sin(a) * r, a: a + Math.PI, shirt: pick(['#c8312b', '#2f5fae', '#3c7d4f', '#e9b923', '#555', '#8a5cc2', '#f2f2f2'], q), hair: pick(['#2b1d14', '#6b4a2b', '#c9a66b', '#888', '#111'], q), step: 0, moving: false, down: 0 });
    }
  }
  function drawRingBenches() {
    if (!RING) return;
    const benches = benchesUp();
    if (!benches || Math.abs(RING.x - cam.x) > 200 || Math.abs(RING.y - cam.y) > 200) return;
    ctx.fillStyle = 'rgba(196,170,120,.45)'; ctx.beginPath(); ctx.arc(RING.x, RING.y, 27, 0, TAU); ctx.fill();
    ctx.lineCap = 'butt';
    for (let ring = 0; ring < 6; ring++) {
      const r = 10 + ring * 3;
      ctx.lineWidth = 1.1; ctx.strokeStyle = ring % 2 ? '#9a6a3c' : '#b07d48';
      for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(RING.x, RING.y, r, q * Math.PI / 2 + .09, (q + 1) * Math.PI / 2 - .09); ctx.stroke(); }
    }
    for (const p of crowd) Render.drawPerson(p);
    ctx.fillStyle = '#7d5530'; ctx.fillRect(RING.x - 3.4, RING.y - 2, 6.8, 4);
    ctx.fillStyle = '#c8312b'; ctx.fillRect(RING.x - 3.4, RING.y - 2, 6.8, .7);
    for (let i = 0; i < 12; i++) { // Glarus flags around the ring (red field, St Fridolin as a small dark figure with staff)
      const a = i / 12 * TAU, x = RING.x + Math.cos(a) * 29, y = RING.y + Math.sin(a) * 29, w = Math.sin(time * 4 + i) * .25;
      ctx.fillStyle = '#555'; ctx.fillRect(x - .12, y - .12, .24, .24);
      ctx.fillStyle = '#c8312b'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2.4, y + w); ctx.lineTo(x + 2.4, y + 1.5 + w); ctx.lineTo(x, y + 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.moveTo(x + 1.05, y + .45 + w / 2); ctx.lineTo(x + 1.45, y + 1.32 + w / 2); ctx.lineTo(x + .65, y + 1.32 + w / 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 1.05, y + .38 + w / 2, .2, 0, TAU); ctx.fill();
      ctx.fillRect(x + 1.55, y + .25 + w / 2, .09, 1.05);
      ctx.fillStyle = '#e8c247'; ctx.beginPath(); ctx.arc(x + 1.05, y + .38 + w / 2, .3, Math.PI, TAU); ctx.lineWidth = .07; ctx.strokeStyle = '#e8c247'; ctx.stroke();
    }
  }

  function drawLandmarks() {
    ctx.textAlign = 'center'; ctx.font = '700 13px system-ui'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    for (const [name, x, y] of UI.LANDMARKS) {
      if (name === 'Medienhaus' && Render.house) continue; // it carries its own roof sign
      const px = (x - cam.x) * cam.s + Render.vw / 2, py = (y - cam.y) * cam.s + Render.vh / 2;
      if (px < -80 || px > Render.vw + 80 || py < -20 || py > Render.vh + 20) continue;
      ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(name, px, py);
      ctx.fillStyle = TOWN.waterLabels.includes(name) ? '#bfe6ff' : '#fff4c9'; ctx.fillText(name, px, py);
    }
    // named parts of the military grounds, as on the map
    ctx.font = '600 11px system-ui';
    for (const z of World.zones) {
      if (z.a > 2e5) continue;
      const px = (z.x - cam.x) * cam.s + Render.vw / 2, py = (z.y - cam.y) * cam.s + Render.vh / 2;
      if (px < -80 || px > Render.vw + 80 || py < -20 || py > Render.vh + 20) continue;
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(z.n, px, py); ctx.fillStyle = '#e9d0c4'; ctx.fillText(z.n, px, py);
    }
    if (TOWN.edgeMarkers) {
      const f = Game.focus(), near = Math.min(f.x, f.y, World.W - f.x, World.H - f.y);
      if (near < 45) UI.popupOnce('Ende der Karte', '#ffd35a');
    }
  }

  const named = new Grid(64);
  for (const r of World.roads) {
    if (!r.n || r.k > 4) continue;
    for (let i = 0; i + 2 < r.p.length; i += 2) {
      const len = dist(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]);
      if (len < 14) continue;
      let a = Math.atan2(r.p[i + 3] - r.p[i + 1], r.p[i + 2] - r.p[i]);
      if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI;
      const s = { x: (r.p[i] + r.p[i + 2]) / 2, y: (r.p[i + 1] + r.p[i + 3]) / 2, a, len, n: r.n };
      named.add(s, s.x, s.y, s.x, s.y);
    }
  }
  const namedBuf = [];
  function drawStreetNames(x0, y0, x1, y1) {
    named.query(x0, y0, x1, y1, namedBuf).sort((a, b) => b.len - a.len);
    ctx.save();
    ctx.font = `700 ${clamp(cam.s * 1.5, 9, 15)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const placed = [], d = Render.dpr, vw = Render.vw, vh = Render.vh, base = ctx.getTransform();
    for (const s of namedBuf) {
      const px = (s.x - cam.x) * cam.s + vw / 2, py = (s.y - cam.y) * cam.s + vh / 2;
      if (px < 0 || px > vw || py < 0 || py > vh || placed.some(p => (p.n === s.n && dist(p.x, p.y, px, py) < 520) || dist(p.x, p.y, px, py) < 90)) continue;
      if (ctx.measureText(s.n).width > s.len * cam.s * 1.25) continue;
      placed.push({ x: px, y: py, n: s.n });
      ctx.setTransform(d, 0, 0, d, px * d, py * d); ctx.rotate(s.a);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillText(s.n, 0, 0);
    }
    ctx.setTransform(base);
    ctx.restore();
  }

  // bus stops on the street, line numbers on the buses
  function drawStops(x0, y0, x1, y1) {
    if (!Transit.available) return;
    for (const s of Transit.stops()) {
      if (s.x < x0 - 3 || s.x > x1 + 3 || s.y < y0 - 3 || s.y > y1 + 3) continue;
      ctx.fillStyle = '#f2d11b'; ctx.beginPath(); ctx.arc(s.x, s.y, 1.15, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2f6b33'; ctx.lineWidth = .3; ctx.stroke();
      ctx.fillStyle = '#1f4d24'; ctx.fillRect(s.x - .55, s.y - .65, .24, 1.3); ctx.fillRect(s.x + .31, s.y - .65, .24, 1.3); ctx.fillRect(s.x - .4, s.y - .12, .8, .24);
    }
  }
  function drawBusLabels() {
    const f = Game.focus();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tag = (text, x, y, bg, fg, size) => {
      ctx.font = `800 ${size}px system-ui`;
      const w = ctx.measureText(text).width + 10;
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * .75, w, size * 1.5, 4); ctx.fill();
      ctx.fillStyle = fg; ctx.fillText(text, x, y + .5);
    };
    for (const v of Ent.vehicles) {
      if (!v.ai || v.ai.kind !== 'linie') continue;
      const x = (v.x - cam.x) * cam.s + Render.vw / 2, y = (v.y - cam.y) * cam.s + Render.vh / 2;
      if (x < -60 || x > Render.vw + 60 || y < -40 || y > Render.vh + 40) continue;
      const near = dist(v.x, v.y, f.x, f.y) < 28;
      tag(near ? `${v.ai.line}  ${v.ai.to}` : v.ai.line, x, y - 2.4 * cam.s, '#12351a', '#fff', 12);
    }
    if (Transit.available) for (const s of Transit.stops()) {
      if (dist(s.x, s.y, f.x, f.y) > 45) continue;
      tag(s.name, (s.x - cam.x) * cam.s + Render.vw / 2, (s.y - cam.y) * cam.s + Render.vh / 2 + 2.2 * cam.s, 'rgba(15,25,18,.75)', '#e9ffb0', 11);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawGroundMarkers() {
    for (const g of Game.garages) {
      if (Math.abs(g.x - cam.x) > 200 || Math.abs(g.y - cam.y) > 200) continue;
      ring(g.x, g.y, 7, '#53b4ff');
    }
    for (const r of Game.radars) { // a grey speed camera box on a post
      if (Math.abs(r.x - cam.x) > 200 || Math.abs(r.y - cam.y) > 200) continue;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(r.x - .6, r.y - .3, 1.6, 1.6);
      ctx.fillStyle = '#5d6166'; ctx.fillRect(r.x - .8, r.y - .8, 1.6, 1.6);
      ctx.fillStyle = '#f2c230'; ctx.fillRect(r.x - .8, r.y - .8, 1.6, .35);
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(r.x, r.y + .1, .35, 0, TAU); ctx.fill();
    }
    const myHome = Game.home();
    if (myHome && Math.abs(myHome.door.x - cam.x) < 200 && Math.abs(myHome.door.y - cam.y) < 200) ring(myHome.door.x, myHome.door.y, 4, '#ff8fd0');
    for (const t of Game.targets()) if (!t.garage) ring(t.x, t.y, t.way ? 4 : t.offer ? 4.5 : 6, t.way ? '#7fd8ff' : t.offer ? '#ff9d3a' : '#ffd23a');
    // hidden Zigerstöckli: the little green cone
    for (const c of Game.collectibles) {
      if (Game.save.collected.includes(c.id) || Math.abs(c.x - cam.x) > 200 || Math.abs(c.y - cam.y) > 200) continue;
      const bob = Math.sin(time * 3 + c.id) * .25;
      ctx.fillStyle = 'rgba(255,255,190,.35)'; ctx.beginPath(); ctx.arc(c.x, c.y, 1.9 + bob, 0, TAU); ctx.fill();
      if (TOWN.collect.shape === 'hufeisen') { // a horseshoe
        ctx.strokeStyle = '#6d6f73'; ctx.lineWidth = .42; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(c.x, c.y + bob, .75, Math.PI * .85, Math.PI * 2.15); ctx.stroke();
        ctx.strokeStyle = '#c9ccd1'; ctx.lineWidth = .14; ctx.beginPath(); ctx.arc(c.x, c.y + bob - .05, .75, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        continue;
      }
      if (TOWN.collect.shape === 'torte') { // a nut cake
        ctx.fillStyle = '#b07a35'; ctx.beginPath(); ctx.arc(c.x, c.y + bob, 1, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d9a552'; ctx.beginPath(); ctx.arc(c.x, c.y - .18 + bob, .82, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#a56d2c'; ctx.lineWidth = .12; ctx.beginPath(); ctx.moveTo(c.x - .55, c.y - .4 + bob); ctx.lineTo(c.x + .55, c.y + .05 + bob); ctx.moveTo(c.x + .55, c.y - .4 + bob); ctx.lineTo(c.x - .55, c.y + .05 + bob); ctx.stroke();
        continue;
      }
      ctx.fillStyle = '#7d8c4e'; ctx.beginPath(); ctx.moveTo(c.x - 1, c.y + .8); ctx.lineTo(c.x - .55, c.y - 1 + bob); ctx.lineTo(c.x + .55, c.y - 1 + bob); ctx.lineTo(c.x + 1, c.y + .8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a9b874'; ctx.beginPath(); ctx.ellipse(c.x, c.y - 1 + bob, .55, .25, 0, 0, TAU); ctx.fill();
    }
  }

  function drawTrain() {
    for (const c of Ent.train.st.cars) {
      if (Math.abs(c.x - cam.x) > 200 || Math.abs(c.y - cam.y) > 200) continue;
      ctx.save(); ctx.translate(c.x + .8, c.y + 1); ctx.rotate(c.a);
      ctx.fillStyle = 'rgba(10,12,25,.3)'; ctx.fillRect(-c.len / 2, -c.wid / 2, c.len, c.wid); ctx.restore();
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = '#b8322c'; ctx.beginPath(); ctx.roundRect(-c.len / 2, -c.wid / 2, c.len, c.wid, c.lead ? 1.1 : .4); ctx.fill();
      ctx.fillStyle = '#e8e6e0'; ctx.fillRect(-c.len / 2 + .8, -c.wid / 2 + .45, c.len - 1.6, c.wid - .9);
      ctx.fillStyle = '#9aa0a6'; for (let x = -c.len / 2 + 2; x < c.len / 2 - 2; x += 3.2) ctx.fillRect(x, -.5, 1.6, 1);
      ctx.fillStyle = '#2b3d4f'; ctx.fillRect(-c.len / 2 + 1, -c.wid / 2 + .14, c.len - 2, .3); ctx.fillRect(-c.len / 2 + 1, c.wid / 2 - .44, c.len - 2, .3);
      ctx.restore();
    }
  }

  function drawGhost() {
    const job = Game.S.job;
    if (!job || job.type !== 'lap' || !job.ghost || job.count > 0) return;
    const i = Math.floor(job.raceT / .2), a = job.ghost[i], b = job.ghost[i + 1];
    if (!a || !b) return;
    const t = job.raceT / .2 - i;
    ctx.globalAlpha = .38;
    Render.drawVehicle({ type: TYPES.sport, colour: '#bfefff', x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), a: a[2], hp: 100 }, time);
    ctx.globalAlpha = 1;
  }

  // night: darken everything, then add light back where lamps and headlights are
  const tmpRoads = [];
  function drawNight(x0, y0, x1, y1) {
    const n = Game.S.tod;
    if (n < .02 || UI.mode === 'title') return;
    ctx.globalCompositeOperation = 'multiply';
    const dusk = Math.max(0, 1 - Math.abs(n - .4) * 2.4);
    ctx.fillStyle = `rgb(${255 - n * 185 + dusk * 20 | 0},${255 - n * 170 - dusk * 30 | 0},${255 - n * 112 - dusk * 80 | 0})`;
    ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    if (n > .3) {
      ctx.globalCompositeOperation = 'lighter';
      const glow = (x, y, r, rgb, a) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const k = (n - .3) / .7;
      const seen = new Set();
      let lamps = 0;
      for (const s of World.roadGrid.query(x0, y0, x1, y1, tmpRoads)) {
        if (s.r.k > 2 || lamps > 70) continue;
        const key = Math.round((s.ax + s.bx) / 52) + ',' + Math.round((s.ay + s.by) / 52);
        if (seen.has(key)) continue;
        seen.add(key); lamps++;
        glow((s.ax + s.bx) / 2, (s.ay + s.by) / 2, 13, '255,190,100', .22 * k);
      }
      for (const v of Ent.vehicles) {
        if (v.x < x0 - 30 || v.x > x1 + 30 || v.y < y0 - 30 || v.y > y1 + 30 || v.dead || (!v.driver && !v.ai)) continue;
        const c = Math.cos(v.a), s = Math.sin(v.a), fx = v.x + c * v.type.len / 2, fy = v.y + s * v.type.len / 2;
        // three nested cones give the beam a soft edge
        const g = ctx.createRadialGradient(fx, fy, .5, fx, fy, 19);
        g.addColorStop(0, `rgba(255,236,185,${.17 * k})`); g.addColorStop(1, 'rgba(255,236,185,0)');
        ctx.fillStyle = g;
        for (const spread of [.5, .36, .2]) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.arc(fx, fy, 19, v.a - spread, v.a + spread); ctx.closePath(); ctx.fill(); }
        glow(v.x - c * v.type.len / 2, v.y - s * v.type.len / 2, 3.2, '255,40,30', .45 * k);
        if (v.siren) glow(v.x, v.y, 16, (time * 6 | 0) % 2 ? '60,110,255' : '120,170,255', .5);
      }
      if (!Game.player.vehicle) glow(Game.player.x, Game.player.y, 8, '255,230,180', .3 * k);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Areas taken by controls and read-outs; direction arrows must stay clear of them.
  const UI_IDS = ['tenter', 'tdrift', 'tbrake', 'thorn', 'tboost', 'stickbase', 'radar', 'speedbox', 'topright', 'topleft'];
  let uiRects = [], uiAge = 0;
  const arrows = [];
  function controlRects() {
    if (uiAge-- > 0) return uiRects;
    uiAge = 20;
    uiRects = UI_IDS.map(id => document.getElementById(id).getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    return uiRects;
  }
  // the arrow plus its distance label underneath
  // ... and of other arrows already placed this frame
  const blocked = (x, y) => controlRects().some(r => x + 26 > r.left && x - 26 < r.right && y + 34 > r.top && y - 18 < r.bottom)
    || arrows.some(([ax, ay]) => Math.abs(ax - x) < 50 && Math.abs(ay - y) < 48);

  function drawScreenSpace() {
    arrows.length = 0;
    const vw = Render.vw, vh = Render.vh;
    ctx.setTransform(Render.dpr, 0, 0, Render.dpr, 0, 0);
    const playing = UI.mode !== 'title';
    if (playing) {
      drawLandmarks();
      drawBusLabels();
      const sx = x => (x - cam.x) * cam.s + vw / 2, sy = y => (y - cam.y) * cam.s + vh / 2;
      // arrows to targets outside the screen
      const f = Game.focus();
      const list = Game.targets();
      // wanted: small blue arrows to the two nearest workshops (stopping there loses the police)
      const job = Game.S.job;
      if (Game.stars() > 0 && f.vehicle && !(job && job.step && job.step.k === 'escape'))
        list.push(...Game.garages.slice().sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y)).slice(0, 2).map(g => ({ x: g.x, y: g.y, shop: true })));
      for (const t of list) {
        if (t.garage) continue;
        const x = sx(t.x), y = sy(t.y);
        if (x > 30 && x < vw - 30 && y > 90 && y < vh - 30) {
          if (t.shop) continue; // the blue ring on the ground is visible anyway
          const h = 46 + Math.sin(time * 5) * 6;
          ctx.fillStyle = t.way ? '#7fd8ff' : t.offer ? '#ff9d3a' : '#ffd23a'; ctx.strokeStyle = '#151515'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x, y - h + 24); ctx.lineTo(x - 11, y - h + 6); ctx.lineTo(x + 11, y - h + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
          continue;
        }
        const a = Math.atan2(y - vh / 2, x - vw / 2);
        const rx = vw / 2 - 46, ry = Math.max(60, vh / 2 - (Render.touchDevice && vh > vw ? 175 : 110));
        const k = Math.min(rx / Math.abs(Math.cos(a) || 1e-6), ry / Math.abs(Math.sin(a) || 1e-6));
        let px = vw / 2 + Math.cos(a) * k, py = vh / 2 + Math.sin(a) * k;
        if (blocked(px, py)) {
          // stay at the edge and dodge up or down; only if that fails, move towards the middle
          let free = null;
          for (let d = 8; d <= 160 && free === null; d += 8) for (const y of [py - d, py + d]) if (free === null && y > 40 && y < vh - 40 && !blocked(px, y)) free = y;
          if (free !== null) py = free;
          else for (let q = k - 8; q > 70 && blocked(px, py); q -= 8) { px = vw / 2 + Math.cos(a) * q; py = vh / 2 + Math.sin(a) * q; }
        }
        arrows.push([px, py]);
        ctx.save(); ctx.translate(px, py);
        if (t.shop) ctx.scale(.72, .72);
        ctx.font = '700 12px system-ui'; ctx.textAlign = 'center';
        const label = (t.shop ? 'Werkstatt ' : '') + Math.round(dist(f.x, f.y, t.x, t.y) / 10) * 10 + ' m';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(label, 0, 27); ctx.fillStyle = '#fff'; ctx.fillText(label, 0, 27);
        ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath();
        ctx.fillStyle = t.shop ? '#5ab8ff' : t.way ? '#7fd8ff' : t.offer ? '#ff9d3a' : '#ffd23a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#151515'; ctx.stroke();
        ctx.restore();
      }
      // name the fountain you are standing at
      for (const o of Render.props.query(f.x - 9, f.y - 9, f.x + 9, f.y + 9, [])) {
        if (o.kind !== 'fountain' || dist(o.x, o.y, f.x, f.y) > 9) continue;
        ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)';
        const name = o.n || 'Brunnen';
        ctx.strokeText(name, sx(o.x), sy(o.y) + 2.4 * cam.s + 10); ctx.fillStyle = '#d6f1ff'; ctx.fillText(name, sx(o.x), sy(o.y) + 2.4 * cam.s + 10);
      }
      // marker above the walking player so he is never lost
      if (!Game.player.vehicle && !Game.player.ride) {
        const x = sx(Game.player.x), y = sy(Game.player.y) - 26 - Math.sin(time * 4) * 3;
        ctx.fillStyle = '#ff5340'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x - 7, y - 2); ctx.lineTo(x + 7, y - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    // confetti for the finale
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.col; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
    }
  }

  function render() {
    const vw = Render.vw, vh = Render.vh, s = cam.s, k = s * Render.dpr;
    const shx = cam.shake ? (R() - .5) * cam.shake * 9 : 0, shy = cam.shake ? (R() - .5) * cam.shake * 9 : 0;
    ctx.setTransform(k, 0, 0, k, (vw / 2 - cam.x * s + shx) * Render.dpr, (vh / 2 - cam.y * s + shy) * Render.dpr);
    const x0 = cam.x - vw / 2 / s - 1, y0 = cam.y - vh / 2 / s - 1, x1 = cam.x + vw / 2 / s + 1, y1 = cam.y + vh / 2 / s + 1;
    Render.drawGround(x0, y0, x1, y1);
    // skid marks
    ctx.lineWidth = .3; ctx.strokeStyle = 'rgba(20,20,22,.36)'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const m of Ent.skids) if (m.x0 > x0 - 4 && m.x0 < x1 + 4 && m.y0 > y0 - 4 && m.y0 < y1 + 4) { ctx.moveTo(m.x0, m.y0); ctx.lineTo(m.x1, m.y1); }
    ctx.stroke();
    drawStreetNames(x0, y0, x1, y1);
    drawStops(x0, y0, x1, y1);
    drawRingBenches();
    if (UI.mode !== 'title') { drawRoute(); drawGroundMarkers(); }
    const inView = (o, p = 8) => o.x > x0 - p && o.x < x1 + p && o.y > y0 - p && o.y < y1 + p;
    for (const p of Ent.peds) if (inView(p)) Render.drawPerson(p);
    for (const p of Game.officers) if (inView(p)) Render.drawPerson(p);
    if (!Game.player.vehicle && !Game.player.ride && UI.mode !== 'title') Render.drawPerson(Game.player);
    drawGhost();
    const own = Game.player.vehicle || Game.player.ride;
    if (own && UI.mode !== 'title') {
      ctx.save(); ctx.translate(own.x, own.y); ctx.rotate(own.a);
      for (const [grow, alpha] of [[1.1, .12], [.6, .2], [.25, .55]]) {
        ctx.beginPath(); ctx.roundRect(-own.type.len / 2 - grow, -own.type.wid / 2 - grow, own.type.len + grow * 2, own.type.wid + grow * 2, 1 + grow);
        ctx.lineWidth = .3; ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.stroke();
      }
      ctx.restore();
    }
    for (const v of Ent.vehicles) if (inView(v)) Render.drawVehicle(v, time);
    drawTrain();
    Render.drawProps(x0, y0, x1, y1, time);
    Render.drawBuildings(x0, y0, x1, y1, Game.S.tod > .55 && UI.mode !== 'title');
    Render.drawTowers();
    Render.drawHouseSign();
    for (const p of Ent.particles) {
      ctx.globalAlpha = clamp(p.life * 2.5, 0, 1);
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawNight(x0, y0, x1, y1);
    drawScreenSpace();
  }

  function step(dt) {
    time += dt;
    Input.pollPad();
    const mode = UI.mode;
    if (mode === 'play') Game.update(dt, Input);
    else if (mode === 'title') { // keep the town alive behind the menu
      const f = { x: cam.x, y: cam.y, vehicle: null };
      AI.populate(dt, f, false);
      const obstacles = { vehicles: Ent.vehicles, peds: Ent.peds, player: null };
      for (const v of Ent.vehicles) if (v.ai && v.ai.kind === 'traffic') { AI.updateTraffic(v, dt, obstacles); v.x += v.vx * dt; v.y += v.vy * dt; }
      for (const p of Ent.peds) Ent.updatePed(p, dt, Ent.vehicles);
      Ent.train.update(dt); Ent.updateEffects(dt);
    }
    cam.shake = Math.max(0, cam.shake - dt * 4);
    cameraUpdate(dt);
    const n = UI.takeConfetti();
    for (let i = 0; i < n; i++) confetti.push({ x: R() * Render.vw, y: -R() * Render.vh, vx: (R() - .5) * 60, vy: 80 + R() * 120, r: R() * 6, col: pick(['#e5342b', '#ffffff', '#ffd23a', '#3f86ad', '#3c8a3f']) });
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 5;
      if (c.y > Render.vh + 20) confetti.splice(i, 1);
    }
  }

  function present() {
    render();
    document.body.classList.toggle('playing', UI.mode === 'play');
    if (UI.mode !== 'title') UI.frame(1 / 60);
    let siren = 999;
    const f = Game.focus();
    for (const v of Ent.vehicles) if (v.siren) siren = Math.min(siren, dist(v.x, v.y, f.x, f.y));
    Sound.frame(Game.player.vehicle, siren, UI.mode === 'play');
  }

  function loop(now) {
    let dt = Math.min(.1, (now - last) / 1000);
    last = now;
    if (window.__manual) return requestAnimationFrame(loop); // tests step the simulation themselves
    if (UI.mode === 'play') Render.adapt(dt);
    // never step further than 1/45 s at once, so physics stays stable on slow devices
    const n = Math.max(1, Math.ceil(dt * 45 - .05));
    for (let i = 0; i < n; i++) step(dt / n);
    present();
    requestAnimationFrame(loop);
  }

  function boot() {
    Render.resize();
    addEventListener('resize', Render.resize);
    Input.init();
    UI.init();
    Sound.setEnabled(Game.save.sound);
    Sound.setStation(Game.save.radio);
    Game.reset();
    cam.x = TOWN.title.x; cam.y = TOWN.title.y;
    AI.populate(1, { x: cam.x, y: cam.y }, true);
    if (TOWN.train && location.hash.includes('arrive')) UI.arrive(); else UI.title();
    $('loading').remove();
    window.__game = { Transit, arrows, Game, World, Ent, AI, UI, Render, Input, Places, STORY,
      // deterministic stepping for automated tests
      advance(seconds) { for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60); present(); } };
    requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
  }
  boot();
})();
