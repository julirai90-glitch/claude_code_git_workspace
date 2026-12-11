// ---------- HUD, menus, maps and input ----------
const $ = id => document.getElementById(id);

const Input = (() => {
  const keys = new Set(), stick = { x: 0, y: 0, id: null }, touch = { brake: false, drift: false, horn: false, boost: false };
  const pad = { x: 0, y: 0, gas: 0, brake: 0, drift: false, horn: false, boost: false, prev: [] };
  let steer = 0;
  const down = (...k) => k.some(c => keys.has(c));

  function car(v) {
    let thr = 0, st = 0, hand = down('Space') || touch.drift || pad.drift;
    const kx = (down('ArrowRight', 'KeyD') ? 1 : 0) - (down('ArrowLeft', 'KeyA') ? 1 : 0);
    const ky = (down('ArrowUp', 'KeyW') ? 1 : 0) - (down('ArrowDown', 'KeyS') ? 1 : 0);
    steer += clamp(kx - steer, -(kx ? .14 : .25), kx ? .14 : .25);
    st = steer; thr = ky;
    const m = Math.hypot(stick.x, stick.y);
    if (m > .18) { // touch: push the stick where you want to drive
      const diff = angDiff(v.a, Math.atan2(stick.y, stick.x)), sp = Ent.forwardSpeed(v);
      if (Math.abs(diff) > 2.5 && sp < 3) { thr = -1; st = -Math.sign(diff) * clamp(Math.PI - Math.abs(diff), 0, 1); }
      else {
        st = clamp(diff * 1.9, -1, 1);
        thr = Math.min(1, m * 1.25);
        if (Math.abs(diff) > 1.1 && sp > 17) thr = -.35;
      }
    }
    if (Math.abs(pad.x) > .15) st = pad.x;
    if (pad.gas > .05 || pad.brake > .05) thr = pad.gas - pad.brake;
    if (touch.brake) thr = -1;
    return { thr, steer: st, hand };
  }
  function walk() {
    let x = (down('ArrowRight', 'KeyD') ? 1 : 0) - (down('ArrowLeft', 'KeyA') ? 1 : 0);
    let y = (down('ArrowDown', 'KeyS') ? 1 : 0) - (down('ArrowUp', 'KeyW') ? 1 : 0);
    if (Math.hypot(stick.x, stick.y) > .18) { x = stick.x; y = stick.y; }
    if (Math.hypot(pad.x, pad.y) > .2) { x = pad.x; y = pad.y; }
    const m = Math.hypot(x, y);
    return m > 1 ? { x: x / m, y: y / m } : { x, y };
  }

  let padBlocked = false; // an embed without allow="gamepad" throws on every call: ask once, then stop
  function pollPad() {
    if (padBlocked || !navigator.getGamepads) return;
    let g;
    try { g = [...navigator.getGamepads()].find(g => g); } catch { padBlocked = true; return; }
    if (!g) return;
    pad.x = Math.abs(g.axes[0]) > .15 ? g.axes[0] : 0;
    pad.y = Math.abs(g.axes[1]) > .15 ? g.axes[1] : 0;
    pad.gas = g.buttons[7] ? g.buttons[7].value : 0;
    pad.brake = g.buttons[6] ? g.buttons[6].value : 0;
    pad.drift = !!(g.buttons[0] && g.buttons[0].pressed);
    pad.horn = !!(g.buttons[2] && g.buttons[2].pressed);
    pad.boost = !!((g.buttons[1] && g.buttons[1].pressed) || (g.buttons[5] && g.buttons[5].pressed));
    const edge = (i, fn) => { const p = !!(g.buttons[i] && g.buttons[i].pressed); if (p && !pad.prev[i]) fn(); pad.prev[i] = p; };
    edge(3, () => UI.action('enter'));
    edge(9, () => UI.action('pause'));
    edge(8, () => UI.action('map'));
  }

  function init() {
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.code === 'Space' && !UI.modalOpen())) e.preventDefault();
      Sound.init();
      if (UI.modalOpen()) { // menus: arrows move between buttons, Enter/Space are left to the browser
        const buttons = [...document.querySelectorAll('#modalbox button')];
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code];
        if (step && buttons.length) {
          const i = buttons.indexOf(document.activeElement);
          buttons[(i + step + buttons.length) % buttons.length].focus();
        }
        if (e.code === 'Escape' || e.code === 'KeyP') UI.action('pause');
        return;
      }
      if (!e.repeat) {
        if (e.code === 'KeyE' || e.code === 'KeyF' || (e.code === 'Enter' && !UI.modalOpen())) UI.action('enter');
        else if (e.code === 'Escape' || e.code === 'KeyP') UI.action('pause');
        else if (e.code === 'KeyM') UI.action('map');
        else if (e.code === 'KeyR') UI.action('radio');
        else if (e.code === 'KeyH') Sound.horn(true);
        else if (e.code === 'KeyV') UI.action('fullscreen');
        else if (e.code === 'KeyK') UI.action('hijack');
        else if (e.code === 'KeyT') UI.action('tune');
      }
      keys.add(e.code);
    });
    addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyH') Sound.horn(false); });
    addEventListener('blur', () => { keys.clear(); Sound.horn(false); });

    const zone = $('stickzone'), base = $('stickbase'), knob = $('stickknob');
    let ox = 0, oy = 0;
    zone.addEventListener('pointerdown', e => {
      Sound.init();
      if (stick.id !== null) return;
      stick.id = e.pointerId; ox = e.clientX; oy = e.clientY;
      zone.setPointerCapture(e.pointerId);
      base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on');
    });
    zone.addEventListener('pointermove', e => {
      if (e.pointerId !== stick.id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const d = Math.hypot(dx, dy), max = 52;
      if (d > max) { dx *= max / d; dy *= max / d; }
      stick.x = dx / max; stick.y = dy / max;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    });
    const end = e => {
      if (e.pointerId !== stick.id) return;
      stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = '';
    };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const [id, key] of [['tbrake', 'brake'], ['tdrift', 'drift'], ['thorn', 'horn'], ['tboost', 'boost']]) {
      const b = $(id);
      const set = v => e => { e.preventDefault(); touch[key] = v; b.classList.toggle('held', v); if (key === 'horn') Sound.horn(v); };
      b.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, set(false));
    }
    $('ttune').addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); UI.action('tune'); });
    $('thijack').addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); UI.action('hijack'); });
    $('tenter').addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); UI.action('enter'); });
    document.addEventListener('contextmenu', e => e.preventDefault());
  }
  return { init, car, walk, pollPad, keys,
    get boost() { return down('ShiftLeft', 'ShiftRight') || touch.boost || pad.boost; },
    get sprint() { return down('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > .92; },
    get horn() { return down('KeyH') || touch.horn || pad.horn; },
    release() { keys.clear(); stick.x = stick.y = 0; touch.brake = touch.drift = touch.boost = false; Sound.horn(false); } };
})();

const UI = (() => {
  const fmt = (s, tenths) => {
    s = Math.max(0, s);
    const m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (tenths ? r.toFixed(1).padStart(4, '0') : String(Math.floor(r)).padStart(2, '0'));
  };
  let mode = 'title', lastObjective = null, popups = [], lastOnce = {}, street = '', streetT = 0, radioT = 0;

  // ----- overview map image used by the radar and the big map -----
  const OV = .32; // pixels per metre
  let overview = null;
  function buildOverview() {
    const c = document.createElement('canvas');
    c.width = Math.ceil(World.W * OV); c.height = Math.ceil(World.H * OV);
    const g = c.getContext('2d');
    g.scale(OV, OV);
    const winter = TOWN.winter; // snow: cool grey instead of green, so the white roads still read
    g.fillStyle = winter ? '#4d5961' : '#33452f'; g.fillRect(0, 0, World.W, World.H);
    const col = { forest: '#27402a', scrub: '#2e4630', water: '#3f86ad', rock: '#5c5a55', park: '#416a37', pitch: '#3e7455', parking: '#5a5d63', plaza: '#77706a', resid: '#41473c', military: '#5b5e3c', gravel: '#77715f', industry: '#4c4b49', meadow: '#40592f', farm: '#54582f', grass: '#3f5c33' };
    if (winter) Object.assign(col, { park: '#58646b', pitch: '#5b676e', resid: '#535d63', meadow: '#58646b', farm: '#5a666d', grass: '#58646b', scrub: '#3f5148', forest: '#2d4436' });
    col.ice = '#a9bfcc';
    for (const a of World.areas) {
      if (!col[a.l]) continue;
      g.beginPath();
      for (const r of a.rings) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }
      g.fillStyle = col[a.l]; g.fill('evenodd');
    }
    if (World.hills) { // relief on the map, same light as on the street
      const cell = 24, grad = { x: 0, y: 0 };
      for (let y = 0; y < World.H; y += cell) for (let x = 0; x < World.W; x += cell) {
        World.slope(x + cell / 2, y + cell / 2, grad);
        const light = (grad.x + grad.y) * .75;
        g.fillStyle = light < 0 ? `rgba(5,8,25,${Math.min(.55, -light * .75)})` : `rgba(255,240,200,${Math.min(.35, light * .45)})`;
        g.fillRect(x, y, cell + .5, cell + .5);
      }
    }
    const line = (p, w, s) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = s; g.stroke(); };
    g.lineCap = g.lineJoin = 'round';
    for (const w of World.water) line(w.p, Math.max(w.w, 3), '#3f86ad');
    for (const a of World.areas) if (a.l === 'ice') { // rivers run under the frozen lake
      g.beginPath();
      for (const r of a.rings) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }
      g.fillStyle = col.ice; g.fill('evenodd');
    }
    g.fillStyle = '#a79f92';
    for (const b of World.buildings) { const p = b.p; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); }
    for (const r of World.roads) if (r.k <= 4) line(r.p, r.k === 0 ? 11 : r.k <= 2 ? 7.5 : 4.5, r.k === 0 ? '#f0d878' : r.k <= 2 ? '#e4e1d8' : '#b9b6ad');
    for (const r of World.rails) if (r.main) { line(r.p, 4, '#1b1b1e'); g.setLineDash([9, 9]); line(r.p, 2.2, '#ddd'); g.setLineDash([]); }
    overview = c;
  }

  // ----- radar -----
  function drawRadar() {
    const c = $('radar'), g = c.getContext('2d');
    const size = c.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(size * dpr)) c.width = c.height = Math.round(size * dpr);
    const f = Game.focus(), half = size / 2, scale = size / 380; // screen px per metre
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.save();
    g.beginPath(); g.arc(half, half, half, 0, TAU); g.clip();
    g.fillStyle = '#2b3a29'; g.fillRect(0, 0, size, size);
    g.translate(half, half); g.scale(scale, scale); g.translate(-f.x, -f.y);
    g.drawImage(overview, 0, 0, World.W, World.H);
    if (Game.S.route) {
      g.beginPath();
      Game.S.route.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.lineWidth = 4.5 / scale; g.strokeStyle = '#ffd23a'; g.lineJoin = 'round'; g.stroke();
    }
    const dot = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r / scale, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 1.2 / scale; g.strokeStyle = '#111'; g.stroke(); };
    for (const w of Game.garages) dot(w.x, w.y, 3.5, '#5ab8ff');
    const myHome = Game.home();
    if (myHome) dot(myHome.door.x, myHome.door.y, 4.5, '#ff8fd0');
    for (const s of Game.collectibles) if (!Game.save.collected.includes(s.id) && dist(s.x, s.y, f.x, f.y) < 190) dot(s.x, s.y, 3.2, '#a9d65c');
    for (const v of Ent.vehicles) if (v.type.id === 'polizei' && v.ai && v.ai.kind === 'traffic') dot(v.x, v.y, 3.2, '#9db4ff'); // patrols
    for (const v of Ent.vehicles) if (v.ai && v.ai.kind === 'police') dot(v.x, v.y, 4, (Game.S.t * 4 | 0) % 2 ? '#3f7bff' : '#ff5a5a');
    if (Game.S.job && Game.S.job.rivals) for (const v of Game.S.job.rivals) dot(v.x, v.y, 3.5, v.colour);
    for (const t of Game.targets()) {
      if (t.garage) continue;
      let dx = t.x - f.x, dy = t.y - f.y;
      const d = Math.hypot(dx, dy), max = (half - 7) / scale;
      if (d > max) { dx *= max / d; dy *= max / d; }
      dot(f.x + dx, f.y + dy, 5.5, t.way ? '#7fd8ff' : t.offer ? '#ff9d3a' : '#ffd23a');
    }
    g.restore();
    g.save();
    g.translate(half, half); g.rotate(f.vehicle ? f.vehicle.a : Game.player.a);
    g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -5); g.lineTo(-2.5, 0); g.lineTo(-5, 5); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#111'; g.stroke();
    g.restore();
    g.fillStyle = '#fff'; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.fillText('N', half, 12);
  }

  // ----- big map -----
  const view = { x: 0, y: 0, z: .3, pointers: new Map(), moved: 0, pinch: 0 };
  const LANDMARKS = TOWN.landmarks;
  const LABELS = TOWN.mapLabels;
  function openMap() {
    if (mode !== 'play') return;
    mode = 'map'; Input.release();
    if (!TOWN.story) for (const el of document.querySelectorAll('#maplegend span')) if (el.textContent === 'Auftrag') el.remove();
    $('bigmap').hidden = false;
    const f = Game.focus();
    view.x = f.x; view.y = f.y;
    view.z = clamp(Math.min(innerWidth / 1500, innerHeight / 1500), .22, 1);
    $('radar').classList.remove('pulse');
    const h = Game.save.hints || (Game.save.hints = {});
    if (!h.maptour && !(Game.S.job && Game.S.job.type === 'tutorial')) startTour(); else drawMap(); // the tutorial teaches the map itself
  }

  // ----- first visit to the map: a short guided tour of the places that matter -----
  let tour = null;
  function startTour() {
    const f = Game.focus(), near = list => list.slice().sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0];
    const steps = [{ x: f.x, y: f.y, text: 'Der rote Pfeil bist du.' }];
    const g = near(Game.garages);
    if (g) steps.push({ x: g.x, y: g.y, col: '#5ab8ff', text: 'Blau: Werkstatt. Dort anhalten repariert das Fahrzeug, verliert die Polizei und bietet Tuning.' });
    const p = Game.policeStation;
    steps.push({ x: p.x, y: p.y, col: '#3a6bff', text: 'Polizeiposten. Wer erwischt wird, landet hier und zahlt eine Busse. Ab CHF 1000 offenen Bussen ist Game over.' });
    if (Transit.available) { const t = near(Transit.stops()); if (t) steps.push({ x: t.x, y: t.y, col: '#c8ff4a', text: 'Grün: Bushaltestellen nach echtem Fahrplan. Im Spiel das H-Schild antippen zeigt die Abfahrten; mit Ein/Aus steigt man zu.' }); }
    const o = Game.storyMarker();
    if (o) steps.push({ x: o.x, y: o.y, col: '#ff9d3a', text: `Orange: Hier wartet der nächste Auftrag (${o.name}).` });
    const home = Game.home();
    if (home) steps.push({ x: home.door.x, y: home.door.y, col: '#ff8fd0', text: 'Rosa: deine Wohnung. Fahrzeuge parkieren hier, und zuhause verliert dich die Polizei.' });
    steps.push({ x: f.x, y: f.y, z: clamp(Math.min(innerWidth / 1500, innerHeight / 1500), .22, 1), text: 'Tipp irgendwohin auf die Karte: Die gelbe Linie führt dich hin. Mit ✕ gehts zurück ins Spiel.' });
    tour = { steps, i: -1 };
    $('maptour').hidden = false; $('maphint').hidden = true;
    tourStep(1);
  }
  function tourStep(d) {
    tour.i += d;
    const st = tour.steps[tour.i];
    if (!st) return endTour();
    view.x = st.x; view.y = st.y; view.z = st.z || Math.max(view.z, .7);
    $('maptourtext').textContent = st.text;
    $('maptournext').textContent = tour.i === tour.steps.length - 1 ? 'Fertig' : 'Weiter';
    $('maptourstep').textContent = `${tour.i + 1}/${tour.steps.length}`;
    drawMap();
  }
  function endTour() {
    tour = null; $('maptour').hidden = true; $('maphint').hidden = false;
    Game.save.hints.maptour = 1; Game.persist();
    drawMap();
  }
  // keep the map filling the screen: no panning far past its edges
  function clampView() {
    const hw = innerWidth / 2 / view.z, hh = innerHeight / 2 / view.z;
    view.x = hw * 2 >= World.W ? World.W / 2 : clamp(view.x, hw, World.W - hw);
    view.y = hh * 2 >= World.H ? World.H / 2 : clamp(view.y, hh, World.H - hh);
  }
  function drawMap() {
    clampView();
    const c = $('mapcanvas'), g = c.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#1c241d'; g.fillRect(0, 0, w, h);
    const sx = x => (x - view.x) * view.z + w / 2, sy = y => (y - view.y) * view.z + h / 2;
    g.drawImage(overview, sx(0), sy(0), World.W * view.z, World.H * view.z);
    g.textAlign = 'center'; g.lineJoin = 'round';
    const label = (t, x, y, size, col = '#fff') => { g.font = `700 ${size}px system-ui`; g.lineWidth = 3.5; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    if (Game.S.route) {
      g.beginPath(); Game.S.route.forEach(([x, y], i) => i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)));
      g.lineWidth = 4; g.strokeStyle = '#ffd23a'; g.stroke();
    }
    if (view.z > .55) { // street names when zoomed in
      const seen = [];
      for (const r of World.roads) {
        if (!r.n || r.k > 4 || r.p.length < 4) continue;
        const i = Math.floor(r.p.length / 4) * 2;
        const x = sx(r.p[i]), y = sy(r.p[i + 1]);
        if (x < 0 || y < 0 || x > w || y > h || seen.some(s => (s.n === r.n && Math.hypot(s.x - x, s.y - y) < 260) || Math.hypot(s.x - x, s.y - y) < 48)) continue;
        seen.push({ n: r.n, x, y });
        label(r.n, x, y, 11, '#f2efe4');
      }
    } else for (const [n, x, y] of LABELS) label(n, sx(x), sy(y), 18);
    if (view.z > .36) for (const [n, x, y] of LANDMARKS) if (!TOWN.waterLabels.includes(n)) label(n, sx(x), sy(y), 12, '#fff4c9');
    if (view.z > 1.1) for (const z of World.zones) if (z.a < 2e5) label(z.n, sx(z.x), sy(z.y), 10, '#e9d0c4');
    const mark = (x, y, col, r = 7) => { g.beginPath(); g.arc(sx(x), sy(y), r, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke(); };
    if (Transit.available && view.z > .5) for (const t of Transit.stops()) {
      mark(t.x, t.y, '#c8ff4a', 4);
      if (view.z > 1.1) label(t.name, sx(t.x), sy(t.y) + 16, 10, '#e9ffb0');
    }
    const myHome = Game.home();
    if (myHome) { mark(myHome.door.x, myHome.door.y, '#ff8fd0', 8); label('Zuhause', sx(myHome.door.x), sy(myHome.door.y) - 13, 12, '#ffc8e8'); }
    for (const t of Game.garages) { mark(t.x, t.y, '#5ab8ff', 6); if (view.z > .3) label('Werkstatt', sx(t.x), sy(t.y) - 10, 11, '#9fd6ff'); }
    for (const t of Game.targets()) if (!t.garage) {
      mark(t.x, t.y, t.way ? '#7fd8ff' : t.offer ? '#ff9d3a' : '#ffd23a', 9);
      const name = t.name || (t.way ? 'Navi-Ziel' : 'Ziel');
      label(name, sx(t.x), sy(t.y) - 14, 13, '#ffe58a');
    }
    for (const r of Game.radars) { mark(r.x, r.y, '#9aa0a6', 5); if (view.z > .5) label('Radar', sx(r.x), sy(r.y) - 9, 10, '#d8dde2'); }
    { const p = Game.policeStation; mark(p.x, p.y, '#3a6bff', 7); if (view.z > .3) label('Polizei', sx(p.x), sy(p.y) - 11, 11, '#b8c8ff'); }
    if (tour && tour.steps[tour.i]) { // pulse around the place being explained
      const st = tour.steps[tour.i], r = 22 + 6 * Math.sin(performance.now() / 180);
      g.beginPath(); g.arc(sx(st.x), sy(st.y), r, 0, TAU); g.lineWidth = 4; g.strokeStyle = st.col || '#fff'; g.stroke();
      requestAnimationFrame(() => { if (tour && mode === 'map') drawMap(); });
    }
    const f = Game.focus();
    g.save(); g.translate(sx(f.x), sy(f.y)); g.rotate(f.vehicle ? f.vehicle.a : Game.player.a);
    g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -9); g.lineTo(-4, 0); g.lineTo(-9, 9); g.closePath();
    g.fillStyle = '#ff5340'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  }
  function mapEvents() {
    const c = $('mapcanvas');
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId);
      view.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (view.pointers.size === 1) view.moved = 0; else view.moved = 99;
      view.pinch = 0;
    });
    c.addEventListener('pointermove', e => {
      const p = view.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (view.pointers.size === 1) { view.x -= dx / view.z; view.y -= dy / view.z; view.moved += Math.abs(dx) + Math.abs(dy); }
      else {
        const [a, b] = [...view.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (view.pinch) view.z = clamp(view.z * d / view.pinch, .15, 2.2);
        view.pinch = d;
      }
      drawMap();
    });
    const up = e => {
      if (!view.pointers.delete(e.pointerId)) return;
      view.pinch = 0;
      if (e.type === 'pointerup' && view.moved < 8 && !view.pointers.size && !tour) {
        const x = (e.clientX - innerWidth / 2) / view.z + view.x, y = (e.clientY - innerHeight / 2) / view.z + view.y;
        if (Game.S.job && Game.S.job.type === 'streets') return popup('Bei der Strassenkunde gibt es kein Navi.', '#ffd35a');
        Game.S.waypoint = World.snap(clamp(x, 0, World.W), clamp(y, 0, World.H));
        Game.S.routeTimer = 0;
        closeMap();
        popup('Navi-Ziel gesetzt', '#7fd8ff');
      }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); view.z = clamp(view.z * Math.exp(-e.deltaY * .0015), .15, 2.2); drawMap(); }, { passive: false });
    $('mapclose').onclick = () => { if (tour) endTour(); closeMap(); };
    $('maptournext').onclick = () => tourStep(1);
    $('maptourskip').onclick = endTour;
    $('zoomin').onclick = () => { view.z = clamp(view.z * 1.4, .15, 2.2); drawMap(); };
    $('zoomout').onclick = () => { view.z = clamp(view.z / 1.4, .15, 2.2); drawMap(); };
  }
  // until the map has been opened once, the radar pulses and a tip points at it
  function mapNudge() {
    if ((Game.save.hints || {}).maptour) return;
    $('radar').classList.add('pulse');
    setTimeout(() => { if (mode === 'play') say('Tipp', Render.touchDevice ? 'Tipp auf den Radar: Die Karte zeigt, was wo ist.' : 'Klick auf den Radar oder drück M: Die Karte zeigt, was wo ist.'); }, 2500);
  }
  let mapClosedAt = 0;
  function closeMap() { if (mode !== 'map') return; mode = 'play'; mapClosedAt = performance.now(); $('bigmap').hidden = true; }

  // ----- menus -----
  const modal = $('modal');
  let openedAt = 0, lastPress = 0;
  addEventListener('pointerdown', () => { lastPress = performance.now(); }, true);
  function show(html, buttons, cls = '') {
    openedAt = performance.now();
    modal.hidden = false;
    modal.className = cls;
    const box = $('modalbox');
    box.innerHTML = html + '<div class="buttons"></div>';
    const holder = box.querySelector('.buttons');
    buttons.forEach((b, i) => {
      const el = document.createElement('button');
      el.innerHTML = b.label + (b.sub ? `<small>${b.sub}</small>` : '');
      if (b.primary || (i === 0 && !buttons.some(x => x.primary))) el.className = 'primary';
      el.onclick = e => {
        // A dialog can pop up while a driving key is held: ignore keyboard "clicks" for a moment.
        if (mode === 'dialog' && e.detail === 0 && performance.now() - openedAt < 700) return;
        // a tap that opened this menu must not also press a button in it: ignore clicks whose press began before it opened
        if (e.detail > 0 && lastPress < openedAt && openedAt - lastPress < 1000) return;
        Sound.init(); Sound.blip(); b.fn ? b.fn() : resume();
      };
      holder.appendChild(el);
    });
    box.scrollTop = 0;
    const first = box.querySelector('button.primary') || box.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function hideModal() { modal.hidden = true; }
  function resume() { hideModal(); mode = 'play'; document.body.classList.add('playing'); if (document.activeElement) document.activeElement.blur(); }
  function dialog(title, html, buttons) {
    mode = 'dialog'; Input.release(); $('bigmap').hidden = true;
    show(`<h2>${title}</h2><p>${html}</p>`, buttons);
  }

  function title() {
    mode = 'title'; document.body.classList.remove('playing');
    Input.release();
    const s = Game.save, done = s.story >= STORY.length;
    // embedded on a phone: playing means fullscreen, so the article stays scrollable around the frame
    const play = fn => () => { if (embedded && Render.touchDevice && canFullscreen() && !fsElement()) toggleFullscreen(); resume(); fn(); };
    const free = { label: 'Freie Fahrt', sub: TOWN.tanks ? 'Alles fahren, die Stadt erkunden, Nusstorten suchen' : `Autos nehmen, ${TOWN.story ? 'Stadt' : 'Gegend'} erkunden, ${TOWN.collect.short} suchen`,
      fn: play(() => { Game.reset(); Game.welcome(); objective(''); mapNudge(); popup(Render.touchDevice ? 'Knopf «Ein/Aus» zum Einsteigen · Radar antippen: Karte' : 'E: ein- und aussteigen · M: Karte', '#fff'); }) };
    let buttons = TOWN.story ? [
      { label: done ? 'Geschichte nochmals' : s.story ? `Weiterfahren` : 'Los geht’s', sub: done ? `Alle ${STORY.length} Aufträge geschafft` : `Auftrag ${s.story + 1} von ${STORY.length}: ${STORY[s.story].title}`, primary: true,
        fn: () => { Game.reset(); brief(done ? 0 : s.story); } },
      free,
      { label: 'Kurierschicht', sub: 'Echte Adressen gegen die Uhr' + (s.best.courier ? ` · Bestwert CHF ${s.best.courier}` : ''), fn: play(() => { Game.reset(); Game.spawnNear('rathaus', 'limo', '#2f5fae', ''); Game.startCourier(); }) },
      { label: 'Stadtrunde', sub: 'Zeitfahren mit Geist' + (s.best.lap ? ` · Bestzeit ${fmt(s.best.lap, true)}` : ''), fn: play(() => { Game.reset(); Game.startLap(); }) },
      { label: 'Strassenkunde', sub: 'Adressen finden ohne Navi' + (s.best.streets ? ` · Bestzeit ${fmt(s.best.streets)}` : ''), fn: play(() => { Game.reset(); Game.spawnNear('rathaus', 'klein', '#3c7d4f', ''); Game.startStreets(); }) },
    ] : [
      { ...free, primary: true },
      ...(Places.rossboden ? [{ label: 'Start beim Rossboden', sub: 'Direkt zum Waffenplatz', fn: play(() => { Game.reset(Places.rossboden); objective(''); popup('Die Panzer stehen auf dem Areal', '#fff'); }) }] : []),
    ];
    if (TOWN.story && !TOWN.sideModes) buttons = [buttons[0], free, ...(Places.rossboden ? [
      { label: 'Start beim Rossboden', sub: 'Freie Fahrt ab Waffenplatz', fn: play(() => { Game.reset(Places.rossboden); Game.welcome(); objective(''); popup('Die Panzer stehen auf dem Areal', '#fff'); }) }] : [])];
    if (Game.trainOpen()) buttons.splice(2, 0, { label: `Mit dem Zug nach ${TOWN.train.to}`, sub: `${TOWN.train.line}, nächste Abfahrt ${Game.departure().dep}`, fn: () => board('station') });
    buttons.splice(1, 0, { label: 'Tutorial', sub: s.tutorialDone ? 'Schon einmal geschafft' : 'Neu hier? Alle Handgriffe in sieben Schritten', fn: play(() => Game.startTutorial()) });
    buttons.push({ label: 'Steuerung & Infos', fn: () => help(title) });
    const fs = fullscreenButton(title);
    // Embedded on a phone, swipes would fight with the article's scrolling: offer the own tab first.
    if (embedded && Render.touchDevice && !fsElement()) {
      for (const b of buttons) b.primary = false;
      // fullscreen keeps readers on the article page; only browsers without it (iPhone Safari) get the own tab
      if (canFullscreen()) buttons.unshift({ label: 'Im Vollbild spielen', sub: 'Empfohlen auf dem Handy', primary: true, fn: () => { toggleFullscreen(); setTimeout(title, 250); } });
      else buttons.unshift({ label: 'Im eigenen Tab spielen', sub: 'Empfohlen auf dem Handy', primary: true, fn: () => { window.open(location.href, '_blank', 'noopener'); title(); } });
    } else if (fs) buttons.push(fs);
    show(
      `<div class="logo${TOWN.longLogo ? ' long' : ''}"><span>${TOWN.logo[0]}</span><span>${TOWN.logo[1]}</span></div>
       <p class="tag">${TOWN.tagline}</p>`, buttons, 'title');
    const foot = document.createElement('p');
    foot.className = 'foot';
    foot.innerHTML = `CHF ${s.money} · ${TOWN.collect.name} ${s.collected.length}/20 · Karte © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende` + (Transit.available ? ' · Fahrplan: <a href="https://opentransportdata.swiss" target="_blank" rel="noopener">opentransportdata.swiss</a>' : '') + (TOWN.heightNote ? ' · ' + TOWN.heightNote : '');
    $('modalbox').appendChild(foot);
  }

  // ----- full screen (inside an embed it needs allow="fullscreen"; otherwise offer a new tab) -----
  const root = document.documentElement;
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFullscreen = () => !!((root.requestFullscreen && document.fullscreenEnabled) || (root.webkitRequestFullscreen && document.webkitFullscreenEnabled));
  const embedded = (() => { try { return window.self !== window.top; } catch { return true; } })();
  function toggleFullscreen() {
    const done = p => p && p.catch && p.catch(() => popup('Vollbild ist hier nicht erlaubt', '#ffd35a'));
    if (fsElement()) done((document.exitFullscreen || document.webkitExitFullscreen).call(document));
    else if (canFullscreen()) done((root.requestFullscreen || root.webkitRequestFullscreen).call(root));
    else if (embedded) window.open(location.href, '_blank', 'noopener');
  }
  function fullscreenButton(back) {
    if (canFullscreen()) return { label: fsElement() ? 'Vollbild beenden' : 'Vollbild', fn: () => { toggleFullscreen(); setTimeout(back, 250); } };
    if (embedded) return { label: 'In neuem Tab öffnen', sub: 'Für die grosse Ansicht', fn: () => { toggleFullscreen(); back(); } };
    return null;
  }

  // ----- trains between towns -----
  function board(kind) {
    const T = TOWN.train;
    if (kind === 'station') {
      const d = Game.departure();
      return dialog(`${T.line} nach ${T.to}`, `Abfahrt ${d.dep}, Gleis ${T.platform} · an ${d.arr}<br><span class="small">Über ${T.via}. Geld und offene Bussen reisen mit, Fahrzeuge und Wohnung bleiben hier.</span>`,
        [{ label: 'Einsteigen', primary: true, fn: () => ride(0) }, { label: 'Später', sub: 'Frei herumfahren' }]);
    }
    ride(kind === 'next' ? 1 : 0);
  }
  function ride(later) {
    const T = TOWN.train, d = Game.departure(later), wasFs = !!fsElement();
    hideModal(); mode = 'train'; Input.release(); document.body.classList.remove('playing');
    const fill = c => c.replace('{dep}', d.dep).replace('{arr}', d.arr).replace('{line}', T.line).replace('{platform}', T.platform);
    Train.ride({ reverse: T.reverse, captions: T.captions.map(([t, c]) => [t, fill(c)]) }, () => {
      try { sessionStorage.setItem('train-fs', wasFs ? '1' : ''); sessionStorage.setItem('train-arr', String(d.arrAt.getTime())); } catch { /* ignore */ }
      location.href = T.href + (location.protocol === 'file:' ? 'index.html' : '') + '#arrive'; // file:// does not open a folder's index
    });
  }
  // arriving by train from the other town: step off at the station
  function arrive() {
    const T = TOWN.train, s = Game.save;
    let wasFs = false, arr = 0;
    try {
      wasFs = sessionStorage.getItem('train-fs') === '1'; arr = +sessionStorage.getItem('train-arr') || 0;
      sessionStorage.removeItem('train-fs'); sessionStorage.removeItem('train-arr');
    } catch { /* ignore */ }
    if (arr) Clock.at(new Date(arr)); // the clock shows the arrival time
    const t = Clock.now(), hm = `${t.getHours()}.${String(t.getMinutes()).padStart(2, '0')}`;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    Game.reset(Places[T.place]);
    mode = 'dialog';
    show(`<p class="kicker">${T.line} · an ${hm}</p><h2>${T.arrival[0]}</h2><p class="quote">${T.arrival[1]}</p><p class="small">Kontostand CHF ${s.money}${s.debt ? ` · offene Bussen CHF ${s.debt}` : ''}</p>`, [
      { label: 'Aussteigen', primary: true, fn: () => {
        if ((wasFs || (embedded && Render.touchDevice)) && canFullscreen() && !fsElement()) toggleFullscreen();
        resume(); Game.reset(Places[T.place]);
        if (TOWN.story && s.story === 0 && T.morning) { const m = Clock.now(); m.setDate(m.getDate() + 1); m.setHours(8, 30, 0, 0); Clock.at(m); }
        if (TOWN.story && s.story === 0) setTimeout(() => brief(0), 400);
        else popup(TOWN.story && s.story < STORY.length ? 'Der nächste Auftrag wartet (orange auf der Karte)' : `Willkommen zurück in ${TOWN.towns[0]}`, '#fff');
      } },
      { label: 'Zum Hauptmenü', fn: title }]);
  }

  function help(back) {
    setTimeout(() => { // touch players see their own controls first
      const row = [...document.querySelectorAll('#modalbox tr')].find(r => r.cells[0].textContent === 'Touch');
      if (row && Render.touchDevice) row.parentNode.prepend(row);
    });
    const story = TOWN.tanks
      ? `<p><b>Gelände:</b> Bergauf wird es langsamer, sehr steile Hänge sind zu viel. Über den Rhein geht es nur auf Brücken. Am Kartenrand ist Schluss.</p>
         <p><b>Panzer:</b> Stehen auf dem Waffenplatz. Er walzt Autos platt, bricht durch kleine Häuser und watet durch die Plessur. Geschossen wird nicht.</p>`
      : '';
    show(`<h2>Steuerung</h2>
      <table>
      <tr><th>Fahren / Gehen</th><td>Pfeile oder WASD</td></tr>
      <tr><th>Handbremse (Drift)</th><td>Leertaste</td></tr>
      <tr><th>Ein- / Aussteigen</th><td>E oder Enter</td></tr>
      <tr><th>${TOWN.turbo} · zu Fuss rennen</th><td>Shift</td></tr>
      <tr><th>Karte, Navi-Ziel</th><td>M</td></tr>
      <tr><th>Hupe · Radio · Vollbild</th><td>H · R · V</td></tr>
      <tr><th>Einkaufen</th><td>Pause → «Einkaufen»: Wohnung mieten, Fahrzeuge kaufen. In einer blauen Werkstatt: T (Handy: «Tuning»).</td></tr>
      ${Transit.available ? '<tr><th>Linienbus</th><td>Hält er, mit E mitfahren. Nochmals E: aussteigen am nächsten Halt. K: Bus kapern.</td></tr>' : ''}
      <tr><th>Pause</th><td>Esc oder P</td></tr>
      <tr><th>Touch</th><td>Links den Daumen dorthin schieben, wohin du willst. Rechts Turbo, Drift, Bremse, Einsteigen. Karte: auf das Radar tippen.</td></tr>
      <tr><th>Gamepad</th><td>Stick lenkt, Trigger Gas/Bremse, A Drift, B Turbo, Y Einsteigen</td></tr>
      </table>
      <p><b>Fahrzeuge:</b> Autos, Lieferwagen, Bus, Traktor, Velo und Motorrad. Auf zwei Rädern fliegt man bei einem harten Stoss ab und steht wieder auf.</p>
      ${story}
      <p><b>Geld:</b> Wer eine Busse nicht zahlen kann, lässt den Rest anschreiben oder leistet eine Pflichtaufgabe. Offene Bussen werden von späteren Einnahmen abgezogen; solange welche offen sind, kann man nichts kaufen. In der Stadt gilt Tempo 50; wer bei einem der zwei Radarkästen zu schnell ist, wird geblitzt und gesucht (★). Ab CHF 1000 offenen Bussen ist das Spiel vorbei (Game over): Geld, Wohnung und Fahrzeuge sind weg, Aufträge und Fundstücke bleiben. Die Miete fällt jede Viertelstunde Spielzeit an. Zuhause verliert die Polizei deine Spur, wenn sie dich nicht gerade sieht.</p>
      <p><b>${TOWN.turbo}:</b> Drifts und haarscharfe Überholmanöver füllen den grünen Balken.</p>
      <p><b>Polizei:</b> Wer Leute umfährt, jemanden aus dem Fahrzeug holt oder die Polizei rammt, wird gesucht (★). Leere parkierte Fahrzeuge darf man nehmen. Streifenwagen (hellblau auf dem Radar) ahnden auch Blechschäden. Ausser Sicht bleiben – oder in einer blauen <b>Werkstatt</b> anhalten. Zu Fuss verletzt sich in diesem Spiel niemand.</p>
      ${Transit.available ? `<p><b>Busse:</b> Die Linienbusse fahren nach dem echten Fahrplan zur Uhrzeit dieses Geräts (Datenstand ${Transit.version}, Quelle opentransportdata.swiss). Die Strecke zwischen den Haltestellen berechnet das Spiel und kann vom echten Weg abweichen. Feiertage kennt es nicht. Ein Klick oder Tipp auf ein Haltestellen-Schild zeigt die nächsten Abfahrten.</p>` : ''}
      <p class="small">${TOWN.tanks ? 'Figuren, Aufträge und Radiosender sind erfunden; die Panzerstandorte auch.' : 'Figuren, Aufträge und Radiosender sind erfunden.'} Strassen, Gebäude, Adressen und Gewässer: © OpenStreetMap-Mitwirkende (ODbL), Stand ${World.osm.slice(0, 10)}. ${TOWN.heightNote} Gebäudehöhen sind meist geschätzt.${TOWN.ring ? ' Die Landsgemeinde findet am ersten Maisonntag auf dem Zaunplatz statt.' : ''}</p>`,
      [{ label: 'Zurück', primary: true, fn: back }, { label: 'Spielstand löschen', sub: 'Geld, Sammelstücke und Bestzeiten', fn: () => confirmReset(back) }], 'wide');
  }

  function confirmReset(back) {
    show('<h2>Wirklich alles löschen?</h2><p>Der Spielstand auf diesem Gerät geht verloren.</p>',
      [{ label: 'Abbrechen', primary: true, fn: () => help(back) }, { label: 'Löschen', fn: () => { Game.resetSave(); title(); } }]);
  }

  function side() {
    const m = TOWN.sideJob;
    mode = 'dialog'; Input.release();
    show(`<p class="kicker">Nebenauftrag der Redaktion</p><h2>${m.title}</h2><p class="quote">${m.brief}</p><p class="small">${m.who} · Belohnung CHF ${m.reward}</p>`,
      [{ label: 'Mach ich', fn: () => { resume(); Game.startStory(-1); } }, { label: 'Später', sub: 'Frei herumfahren' }]);
  }
  function brief(index) {
    const m = STORY[index];
    mode = 'dialog'; Input.release();
    show(`<p class="kicker">Auftrag ${index + 1} von ${STORY.length}</p><h2>${m.title}</h2><p class="quote">${m.brief}</p><p class="small">${m.who} · Belohnung CHF ${m.reward}</p>`,
      [{ label: 'Los!', fn: () => { resume(); Game.startStory(index); } }, { label: 'Später', sub: 'Frei herumfahren' }]);
    if (index === 0) { // first-timers get the controls right where they press start
      const keys = document.createElement('p');
      keys.className = 'small';
      keys.textContent = Render.touchDevice ? 'Links den Daumen in die Fahrtrichtung schieben. Rechts: Ein/Aus, Turbo, Drift, Bremse.' : 'Pfeile oder WASD fahren · E ein/aus · Leertaste Drift · Shift Turbo · M Karte';
      $('modalbox').insertBefore(keys, $('modalbox').querySelector('.buttons'));
    }
  }

  // ----- shopping: flat, vehicles, fines -----
  function shop(back, note) {
    mode = 'dialog'; Input.release();
    const s = Game.save, h = Game.home(), buttons = [];
    const act = fn => () => { const why = fn(); shop(back, why); };
    if (s.debt > 0) buttons.push({ label: `Offene Bussen begleichen (CHF ${s.debt})`, sub: s.money ? `Du hast CHF ${s.money}` : 'Kein Geld – erst verdienen', fn: act(() => {
      if (!s.money) return 'Kein Geld zum Begleichen.';
      const p = Math.min(s.money, s.debt); s.money -= p; s.debt -= p; Game.persist(); return '';
    }) });
    for (const o of Game.homes) {
      const mine = h && h.i === o.i;
      buttons.push({ label: `${mine ? '🏠 ' : ''}${o.rooms}, ${o.street}`, sub: mine ? `Dein Zuhause · Miete CHF ${o.rent} je Viertelstunde Spielzeit` : `${o.district} · Einzug CHF ${o.rent * 3}, dann CHF ${o.rent} je Viertelstunde Spielzeit`,
        fn: act(() => mine ? 'Das ist schon dein Zuhause.' : Game.rentHome(o.i)) });
    }
    if (h) buttons.push({ label: 'Wohnung kündigen', sub: 'Deine Fahrzeuge warten in der Garage', fn: act(() => { Game.leaveHome(); return 'Gekündigt.'; }) });
    for (const item of Game.SHOP) {
      const n = s.garage.filter(g => g.type === item.type).length;
      buttons.push({ label: `${TYPES[item.type].name} kaufen · CHF ${item.price}`, sub: (n ? `Du hast ${n} · ` : '') + (h ? 'steht dann vor deiner Wohnung' : 'braucht eine Wohnung'),
        fn: act(() => Game.buyVehicle(item.type)) });
    }
    buttons.push({ label: 'Zurück', primary: true, fn: back });
    show(`<h2>Einkaufen</h2><p class="small">Kontostand CHF ${s.money}${s.debt ? ` · <b style="color:#ff8a7a">offene Bussen CHF ${s.debt}</b>` : ''}${h ? ` · Zuhause: ${h.street}` : ''}</p>${note ? `<p style="color:#ffd35a">${note}</p>` : ''}`, buttons, 'wide');
  }
  function tuning(note) {
    const v = Game.S.workshop;
    if (!v) return;
    mode = 'dialog'; Input.release();
    const t = v.tune || { engine: 0, armor: 0, turbo: 0 }, P = Game.TUNING;
    const step = (what, name, effect) => {
      const price = P[what][t[what]];
      return { label: price === undefined ? `${name}: ganz ausgebaut` : `${name} Stufe ${t[what] + 1} · CHF ${price}`, sub: effect,
        fn: () => tuning(price === undefined ? 'Schon ganz ausgebaut.' : Game.tune(v, what)) };
    };
    show(`<h2>Werkstatt · ${v.type.name}</h2><p class="small">Kontostand CHF ${Game.save.money}${v.owned === undefined ? ' · Nicht dein Fahrzeug: Das Tuning bleibt nur, solange du es fährst.' : ' · Dein Fahrzeug: Das Tuning bleibt gespeichert.'}</p>${note ? `<p style="color:#ffd35a">${note}</p>` : ''}`, [
      { label: 'Neu lackieren · CHF 150', sub: 'Nächste Farbe', fn: () => tuning(Game.tune(v, 'paint')) },
      step('engine', 'Motor', 'Mehr Höchsttempo und Beschleunigung'),
      step('armor', 'Panzerung', 'Weniger Schaden bei Unfällen'),
      step('turbo', 'Turbo', 'Stärker und länger'),
      { label: 'Fertig', primary: true },
    ], 'wide');
  }

  function pause() {
    mode = 'pause'; Input.release();
    const job = Game.S.job, s = Game.save;
    const buttons = [{ label: 'Weiter', primary: true }, { label: 'Karte', fn: () => { resume(); openMap(); } }];
    if (job) {
      if (job.type === 'story') buttons.push({ label: 'Auftrag neu starten', fn: () => { resume(); Game.startStory(job.index); } });
      if (job.type === 'tutorial') buttons.push({ label: 'Schritt überspringen', fn: () => { resume(); Game.tutorialNext(); } });
      buttons.push({ label: job.type === 'tutorial' ? 'Tutorial beenden' : 'Auftrag abbrechen', fn: () => { Game.endJob(false, null, true); resume(); } });
    } else if (s.story < STORY.length) buttons.push({ label: 'Nächster Auftrag', sub: STORY[s.story].title, fn: () => brief(s.story) });
    buttons.push({ label: s.sound ? 'Ton: an' : 'Ton: aus', fn: () => { s.sound = !s.sound; Sound.setEnabled(s.sound); Game.persist(); pause(); } });
    buttons.push({ label: 'Radio: ' + Sound.STATIONS[Sound.station].name, fn: () => { action('radio', true); pause(); } });
    buttons.push({ label: 'Einkaufen', sub: 'Wohnung, Fahrzeuge, offene Bussen', fn: () => shop(pause) });
    buttons.push({ label: 'Steuerung & Infos', fn: () => help(pause) });
    const fs = fullscreenButton(pause);
    if (fs) buttons.push(fs);
    buttons.push({ label: 'Hauptmenü', fn: () => { Game.endJob(false, null, true); title(); } });
    show(`<h2>Pause</h2><p class="small">CHF ${s.money} · ${TOWN.collect.name} ${s.collected.length}/20</p>`, buttons);
  }

  function finale(m, reward) {
    mode = 'dialog'; Input.release();
    show(`<p class="kicker">Alle Aufträge geschafft</p><h2>${TOWN.finale.title}</h2><p class="quote">${m.done}</p>
      <p>+ CHF ${reward} · Kontostand CHF ${Game.save.money}<br>${TOWN.collect.name}: ${Game.save.collected.length}/20</p>
      <p class="small">${TOWN.finale.extra}</p>${TOWN.finale.epilogue ? `<div class="paper"><div class="mast">${TOWN.logo.join(' ')}</div><div class="dateline">${TOWN.towns[0]}, am Montag danach</div><h3>${TOWN.finale.epilogue[0]}</h3><p>${TOWN.finale.epilogue[1]}</p></div>` : ''}`,
      [...(TOWN.finale.train && TOWN.train ? [{ label: `Mitfahren nach ${TOWN.train.to}`, primary: true, fn: () => ride(0) }] : []), { label: 'Weiterfahren' }, { label: 'Hauptmenü', fn: title }]);
    confetti = 260;
  }
  let confetti = 0;

  // Easter egg: a front page about what you have really been doing
  function headlines(d) {
    const n = k => d[k] || 0, list = [];
    const plural = (v, one, many) => v === 1 ? one : `${v} ${many}`;
    if (n('tank')) list.push([`Panzer rollt durch ${TOWN.towns[0]}`, 'Wer am Steuer sass, ist offen. Die Redaktion bleibt dran.']);
    if (n('demolished')) list.push([plural(n('demolished'), 'Kleinbau niedergewalzt', 'Kleinbauten niedergewalzt'), 'Verletzt wurde niemand. Die Schuppen äusserten sich nicht.']);
    if (n('crushed')) list.push([plural(n('crushed'), 'Fahrzeug platt wie ein Fladen', 'Fahrzeuge platt wie Fladen'), 'Augenzeugen sprechen von einem «sehr gründlichen» Parkmanöver.']);
    if (n('knocked')) list.push([`Rempler in der Stadt: ${plural(n('knocked'), 'Einmal', 'Mal')} unsanft zu Boden`, 'Alle Betroffenen standen wieder auf und schimpften.']);
    if (n('carjack')) list.push([plural(n('carjack'), 'Fahrzeug kurzerhand ausgeliehen', 'Fahrzeuge kurzerhand ausgeliehen'), 'Eine Rückgabe ist laut den Besitzern nicht in Sicht.']);
    if (n('splash')) list.push(['Lenkperson sucht Abkühlung', `${plural(n('splash'), 'Einmal', 'Mal')} im Wasser. ${TOWN.waterLabels[0] === 'Rhein' ? 'Der Rhein' : 'Die ' + TOWN.waterLabels[0]} blieb gelassen.`]);
    if (n('radar')) list.push([plural(n('radar'), 'Blitzer schlägt einmal zu', 'Mal geblitzt'), 'Die Fotos sind laut Polizei «gestochen scharf».']);
    if (n('busted')) list.push(['Polizei schnappt Verkehrssünder', 'Die Busse wurde gleich vor Ort bezahlt.']);
    if (n('thrown')) list.push(['Zweirad wirft Fahrperson ab', 'Ausser dem Stolz ist nichts verletzt.']);
    if (!list.length) list.push([`Nichts passiert in ${TOWN.towns[0]}`, 'Die Redaktion ist ratlos und füllt die Front mit dem Wetter.'], ['Volontariat hält sich an alle Regeln', 'Kolleginnen und Kollegen sind besorgt.']);
    return list;
  }
  function extrablatt(deeds) {
    const back = mode;
    mode = 'dialog';
    const [lead, ...rest] = headlines(deeds);
    show(`<div class="paper"><div class="mast">Extrablatt</div>
      <div class="dateline">${TOWN.towns[0]}, ${new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Gratis vor ${TOWN.houseSign ? 'der Redaktion' : 'dem Medienhaus'}</div>
      <h3>${lead[0]}</h3><p>${lead[1]}</p>
      ${rest.slice(0, 3).map(([h, t]) => `<h4>${h}</h4><p>${t}</p>`).join('')}</div>`,
      [{ label: 'Weiterfahren' }], 'egg');
    void back;
  }
  function flash() {
    const el = $('flash');
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  }

  // ----- HUD -----
  function objective(html) {
    if (html === lastObjective) return;
    lastObjective = html;
    const el = $('objective');
    el.innerHTML = html; el.hidden = !html;
  }
  let lastTimer = '';
  function timer(sec, countdown) {
    const el = $('timer');
    const txt = sec === null ? '' : fmt(sec, false);
    if (txt !== lastTimer) { lastTimer = txt; el.textContent = txt; el.hidden = !txt; }
    el.classList.toggle('low', !!countdown && sec < 10);
  }
  function popup(text, col) {
    const el = document.createElement('div');
    el.textContent = text; el.style.color = col || '#fff';
    $('popups').appendChild(el);
    popups.push(el);
    if (popups.length > 4) popups.shift().remove();
    setTimeout(() => { el.remove(); popups = popups.filter(p => p !== el); }, 2600);
  }
  function popupOnce(text, col) {
    const now = performance.now();
    if (now - (lastOnce[text] || 0) > 3500) { lastOnce[text] = now; popup(text, col); }
  }
  function big(text) {
    const el = $('big');
    el.textContent = text;
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  }
  function carName(n) { $('carname').textContent = n; }
  let sayT = 0;
  // a fresh start must not show leftovers of the previous scene
  function clearHud() { boardStop = null; $('board').hidden = true; for (const p of popups) p.remove(); popups = []; hudT = 0; street = ''; streetT = 0; lastOnce = {}; }
  function say(who, text) {
    const el = $('say');
    if (!who) { el.hidden = true; return; }
    el.innerHTML = `<b>${who.split(' ').pop()[0]}</b><span><em>${who}</em>${text}</span>`;
    el.hidden = false; sayT = 3 + text.length * .06;
  }

  // Clicking or tapping a stop sign opens its departure board; it closes by ✕, a second tap or driving off.
  let boardStop = null, boardT = 0;
  const shortTown = name => name.replace(new RegExp('^(' + TOWN.towns.join('|') + '), '), '');
  function openBoard(stop) {
    boardStop = stop; boardT = 0;
    $('board').hidden = !stop;
    if (stop) departureBoard(Game.focus());
  }
  function departureBoard(f) {
    if (!boardStop) return;
    if (dist(boardStop.x, boardStop.y, f.x, f.y) > 90) return openBoard(null);
    if (performance.now() - boardT < 500) return;
    boardT = performance.now();
    const list = Transit.departures(boardStop.name);
    $('boardbody').innerHTML = `<b>H ${shortTown(boardStop.name)}</b>` + (list.length
      ? list.map(d => `<div><i>${d.line}</i><span>${shortTown(d.to)}</span><em>${d.wait < 60 ? 'jetzt' : d.wait < 600 ? Math.floor(d.wait / 60) + ' Min' : d.time}</em></div>`).join('')
      : '<div>Zurzeit keine Abfahrten</div>') + '<small>Fahrplan: opentransportdata.swiss</small>';
  }
  function stopTaps() {
    const presses = new Map();
    addEventListener('pointerdown', e => presses.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }), true);
    addEventListener('pointercancel', e => presses.delete(e.pointerId), true);
    addEventListener('pointerup', e => {
      const p = presses.get(e.pointerId);
      presses.delete(e.pointerId);
      // a short tap on the street (also inside the thumb-stick area), not a drag and not a button
      if (!p || mode !== 'play' || !Transit.available || e.target.closest('button, #board, #radar')) return;
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12 || performance.now() - p.t > 450) return;
      const cam = Render.cam;
      let stop = null, best = Render.touchDevice ? 30 : 20; // pixels
      for (const s of Transit.stops()) {
        const d = Math.hypot((s.x - cam.x) * cam.s + Render.vw / 2 - e.clientX, (s.y - cam.y) * cam.s + Render.vh / 2 - e.clientY);
        if (d < Math.max(best, stop ? 0 : 1.6 * cam.s)) { best = d; stop = s; }
      }
      if (stop) openBoard(boardStop && boardStop.x === stop.x && boardStop.y === stop.y ? null : stop);
    }, true);
    $('boardclose').onclick = () => openBoard(null);
  }

  let hudT = 0, cache = {}, radarFor = -1;
  addEventListener('resize', () => { radarFor = -1; });
  const set = (id, prop, val) => { const k = id + prop; if (cache[k] !== val) { cache[k] = val; $(id)[prop] = val; } };
  function frame(dt) {
    hudT -= dt;
    const f = Game.focus(), v = f.vehicle, S = Game.S, n = Game.stars();
    // device time: the buses run on it too
    set('clock', 'textContent', Clock.now().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }));
    set('money', 'textContent', 'CHF ' + Game.save.money);
    // phone portrait: the radar sits below the top-right column, which grows with the debt line and the stars
    const tr = $('topright'), rd = $('radar');
    if (tr.offsetHeight !== radarFor) {
      radarFor = tr.offsetHeight;
      rd.style.top = matchMedia('(pointer:coarse) and (orientation:portrait)').matches ? (tr.offsetTop + tr.offsetHeight + 8) + 'px' : '';
    }
    set('debt', 'textContent', Game.save.debt > 0 ? 'offen CHF ' + Game.save.debt : '');
    document.body.classList.toggle('inworkshop', !!Game.S.workshop);
    set('stars', 'innerHTML', n ? '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i>' : '');
    $('stars').classList.toggle('evading', n > 0 && S.evade > 0);
    set('speedbox', 'hidden', !v);
    if (v) {
      set('speed', 'textContent', String(Math.round(f.speed * 3.6)));
      set('carname', 'textContent', v.type.name);
      $('health').firstElementChild.style.width = Math.max(0, v.hp) + '%';
      $('health').classList.toggle('bad', v.hp < 35);
      $('turbo').firstElementChild.style.width = S.boost * 100 + '%';
      $('turbo').classList.toggle('full', S.boost > .98);
    }
    const cargo = S.job && S.job.step && S.job.step.fragile;
    set('cargo', 'hidden', !cargo);
    if (cargo) {
      set('cargolabel', 'textContent', S.job.step.label || (S.job.step.fragile === 'Gast' ? 'Wohlbefinden Gast' : 'Pastete'));
      $('cargobar').firstElementChild.style.width = S.job.cargo + '%';
    }
    set('skip', 'hidden', !(S.job && S.job.type === 'tutorial'));
    set('bust', 'hidden', !(S.bust > .2));
    departureBoard(f);
    const ride = Game.player.ride;
    const bus = !v && !ride && Game.player.down <= 0 ? Game.nearestLineBus() : null;
    const near = !v && !ride && Game.player.down <= 0 ? bus || Game.nearestCar() : null;
    document.body.classList.toggle('nearbus', !!(bus || ride));
    document.body.classList.toggle('riding', !!ride);
    set('ride', 'hidden', !ride);
    if (ride && ride.ai) {
      const g = ride.ai.g, i = ride.ai.at >= 0 ? ride.ai.at : Math.min(ride.ai.next, g.names.length - 1);
      set('ride', 'innerHTML', `<b><i>${ride.ai.line}</i> ${shortTown(ride.ai.to)}</b><span>${ride.ai.at >= 0 ? 'Halt' : 'Nächster Halt'}: ${shortTown(g.names[i])}</span><small>${S.stopRequested ? 'Halt verlangt' : (Render.touchDevice ? '«Ein/Aus»' : 'E') + ': aussteigen'}</small>`);
    }
    set('hint', 'textContent', !near ? '' : bus
      ? (bus.ai.dwell > 0 ? (Render.touchDevice ? 'Mitfahren' : 'E – mitfahren') : 'Hält an der Haltestelle') + ' · Linie ' + bus.ai.line + (Render.touchDevice ? '' : ' · K kapern')
      : (Render.touchDevice ? 'Einsteigen' : 'E – einsteigen') + ' · ' + near.type.name);
    document.body.classList.toggle('onfoot', !v);
    if (hudT <= 0) {
      hudT = .08;
      drawRadar();
      const s = World.streetName(f.x, f.y);
      if (s && s !== street) { street = s; streetT = 3.5; set('street', 'innerHTML', `${s}<small>${World.district(f.x, f.y)}</small>`); }
      else if (!s) { street = ''; streetT = Math.min(streetT, .2); } // no named street here: drop the old banner
    }
    streetT -= dt; radioT -= dt;
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').hidden = true;
    $('street').classList.toggle('on', streetT > 0 && !Game.player.ride && !(Render.touchDevice && $('hint').textContent));
    $('radio').classList.toggle('on', radioT > 0);
  }

  function action(name, silent) {
    if (name === 'radio') {
      Sound.init();
      const next = (Sound.station + 1) % Sound.STATIONS.length;
      const label = Sound.setStation(next);
      Game.save.radio = next; Game.persist();
      if (!silent) { $('radio').textContent = '♪ ' + label; radioT = 2.5; }
      return;
    }
    if (name === 'fullscreen') { toggleFullscreen(); return; }
    if (name === 'hijack') { if (mode === 'play') Game.hijack(); return; }
    if (name === 'tune') { if (mode === 'play') tuning(); return; }
    if (name === 'enter') { if (mode === 'play') Game.enterExit(); return; }
    if (name === 'map') { if (mode === 'map') closeMap(); else openMap(); return; }
    if (name === 'pause') {
      if (mode === 'play') pause();
      else if (mode === 'pause') resume();
      else if (mode === 'map') closeMap();
    }
  }

  function init() {
    buildOverview();
    mapEvents();
    stopTaps();
    $('pausebtn').onclick = () => action('pause');
    $('skip').onclick = () => { if (mode === 'play') Game.tutorialNext(); $('skip').blur(); };
    $('fsbtn').onclick = () => toggleFullscreen();
    $('fsbtn').hidden = !canFullscreen() && !embedded;
    const fsChanged = () => {
      $('fsbtn').textContent = fsElement() ? '⤡' : '⛶'; setTimeout(Render.resize, 100);
      document.body.classList.toggle('inline', embedded && !fsElement());
      // leaving fullscreen inside an article on a phone: stop, so the page can be scrolled again
      if (!fsElement() && embedded && Render.touchDevice && mode === 'play') pause();
    };
    document.body.classList.toggle('inline', embedded);
    document.addEventListener('fullscreenchange', fsChanged);
    document.addEventListener('webkitfullscreenchange', fsChanged);
    // A tap that closed the map can still arrive as a click on the radar underneath: ignore it.
    $('radar').onclick = () => { if (performance.now() - mapClosedAt > 600) openMap(); };
    addEventListener('resize', () => { if (mode === 'map') drawMap(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
  }

  return { board, arrive, shop, tuning, extrablatt, side, flash, clearHud, LANDMARKS, init, title, brief, dialog, finale, objective, timer, popup, popupOnce, big, carName, say, frame, action, openMap, closeMap, fmt, resume, pause,
    get mode() { return mode; }, modalOpen: () => !modal.hidden,
    takeConfetti() { const c = confetti; confetti = 0; return c; } };
})();
