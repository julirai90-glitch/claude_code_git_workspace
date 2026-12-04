// Usage (from glarus-spiel/): mkdir -p /dev/shm/clip/g && node build/social_clip.js  -> JPEG frames in /dev/shm/clip/g,
// then ffmpeg 2-pass at ~1150 kbit/s to stay under 7 MB (Drive upload limit). Scenes, timings and overlays below.
// 45 s portrait clip in three scenes with hard cuts: old town, drift on the Zaunplatz, police chase.
const fs = require('fs'), path = require('path'), os = require('os');
const { pw } = require(process.cwd() + '/test/lib');
const exe = path.join(os.homedir(), '.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
const FPS = 30, T = 45, ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const SCENES = [['town', 0, 11.5], ['drift', 11.5, 23.5], ['chase', 23.5, 45]];
(async () => {
  const browser = await pw.chromium.launch({ executablePath: exe });
  const page = await (await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })).newPage();
  await page.goto('file://' + process.cwd() + '/index.html#seed=11');
  await page.waitForFunction('window.__game');
  await page.evaluate(() => { window.__manual = true; });
  await page.evaluate(fs.readFileSync('test/autopilot.js', 'utf8'));
  await page.evaluate(T => {
    const g = window.__game, S = g.Game.S, P = g.Places;
    const st = document.createElement('style');
    st.textContent = `#hud,#popups,#say,#flash,#objective,#modal{display:none!important}
      #ov{position:fixed;inset:0;pointer-events:none}
      #ov .logo{position:absolute;left:0;right:0;top:33%;text-align:center;font:900 92px/.86 "Arial Black",system-ui;transform:skewX(-6deg)}
      #ov .logo span{display:block;text-shadow:5px 5px 0 #0a120e;color:#fff}
      #ov .logo span:first-child{color:#ffd23a}
      #ov .tag{position:absolute;left:30px;right:30px;top:55%;text-align:center;color:#fff;font:800 32px/1.25 system-ui;text-shadow:0 2px 8px #000}
      #ov .shade{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(8,14,11,.55),rgba(8,14,11,.85))}`;
    document.head.appendChild(st);
    const ov = document.createElement('div'); ov.id = 'ov';
    ov.innerHTML = '<div class="shade"></div><div class="logo"><span>ZIGER</span><span>KURIER</span></div><div class="tag"></div>';
    document.body.appendChild(ov);
    g.Game.save.story = g.STORY.length; g.Ent.clear();
    g.UI.title(); [...document.querySelectorAll('#modalbox button')].find(b => /^Freie Fahrt/.test(b.childNodes[0].textContent)).click();
    g.Game.save.hints = { wanted: 1, evade: 1, maptour: 1 }; g.Game.save.story = g.STORY.length; g.Render.baseScale = () => 10.5;
    const autopilot = g.Input.car; g.Game.radars.length = 0;
    let car = null, stops = [], si = 0, mode = 'auto';
    const takeCar = (x, y, a, speed) => {
      if (g.Game.player.vehicle) { g.Game.player.vehicle.keep = false; g.Game.player.vehicle.driver = false; g.Game.player.vehicle = null; }
      car = g.Ent.makeVehicle('sport', x, y, a, '#d32f2f'); car.keep = true; car.hp = 1e9;
      g.Game.player.vehicle = car; car.driver = true; car.vx = Math.cos(a) * speed; car.vy = Math.sin(a) * speed;
      g.Render.cam.x = x; g.Render.cam.y = y;
    };
    window.__setup = name => {
      S.heat = 0; S.bust = 0; S.waypoint = null; S.route = null;
      for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) if (g.Ent.vehicles[i].ai && g.Ent.vehicles[i].ai.kind === 'police') g.Ent.vehicles.splice(i, 1);
      if (name === 'town') {
        g.AI.settings.traffic = 35; g.AI.settings.peds = 35; g.Input.car = autopilot; mode = 'auto'; window.__ap.cruise = 24;
        // the free-ride start: on foot in front of the Rathaus, the red car waits nearby; walk over, get in, drive off
        if (g.Game.player.vehicle) { g.Game.player.vehicle.driver = false; g.Game.player.vehicle = null; }
        const p = g.Game.player;
        const parked = g.Ent.vehicles.filter(v => !v.ai && v.colour === '#c8312b').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        mode = 'walk'; car = null;
        const realWalk = g.Input.walk;
        { const a = Math.atan2(p.y - parked.y, p.x - parked.x); for (let k = 0; k < 13; k++) { const nx = p.x + Math.cos(a), ny = p.y + Math.sin(a); if (g.World.insideBuilding(nx, ny)) break; p.x = nx; p.y = ny; } }
        g.Render.cam.x = p.x; g.Render.cam.y = p.y; let wait = 70;
        g.Input.walk = () => { if (wait-- > 0) return { x: 0, y: 0 }; const a = Math.atan2(parked.y - p.y, parked.x - p.x); return { x: Math.cos(a), y: Math.sin(a) }; };
        window.__walkDone = () => {
          g.Input.walk = realWalk; const pp = g.Game.player, c = window.__parked, a = Math.atan2(pp.y - c.y, pp.x - c.x); pp.x = c.x + Math.cos(a) * 1.8; pp.y = c.y + Math.sin(a) * 1.8; g.Game.enterExit(); car = g.Game.player.vehicle; if (car) car.hp = 1e9;
          mode = 'auto'; stops = ['kirche', 'zaun'].map(k => P[k]); si = 0; S.waypoint = stops[0]; S.routeTimer = 0;
        };
        window.__parked = parked;
        // nothing parked in the way between you and the car
        for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) { const v = g.Ent.vehicles[i]; if (v !== parked && !v.ai && segDist2(v.x, v.y, p.x, p.y, parked.x, parked.y) < 16) { if (v.slot) v.slot.used = true; g.Ent.vehicles.splice(i, 1); } }
        stops = [];
      } else if (name === 'drift') {
        const R = { x: 1893, y: 3920 }; // open part of the square just north of the bench ring
        g.AI.settings.traffic = 0; g.AI.settings.peds = 20;
        for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) { const v = g.Ent.vehicles[i]; if (v.ai && v.ai.kind === 'traffic' && Math.hypot(v.x - R.x, v.y - R.y) < 90) g.Ent.vehicles.splice(i, 1); }
        for (const s of g.AI.slots) if (Math.hypot(s.x - R.x, s.y - R.y) < 26) s.used = true;
        for (let i = g.Ent.vehicles.length - 1; i >= 0; i--) { const v = g.Ent.vehicles[i]; if (v !== car && Math.hypot(v.x - R.x, v.y - R.y) < 26) g.Ent.vehicles.splice(i, 1); }
        for (let i = g.Ent.peds.length - 1; i >= 0; i--) { const p = g.Ent.peds[i]; if (Math.hypot(p.x - R.x, p.y - R.y) < 40) g.Ent.peds.splice(i, 1); }
        takeCar(R.x - 8, R.y + 4, -Math.PI / 2, 12);
        mode = 'drift'; let k = 0;
        g.Input.car = v => { k += 1 / 60; // donuts that stay on the square: steer back towards the ring centre when drifting away
          const d = Math.hypot(v.x - R.x, v.y - R.y), toC = Math.atan2(R.y - v.y, R.x - v.x);
          let diff = toC - v.a; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          if (d > 11) return { thr: .7, steer: Math.sign(diff), hand: false };
          return { thr: 1, steer: .55, hand: (k % 2.2) < 1.5 }; };
        stops = [];
      } else if (name === 'chase') {
        g.AI.settings.traffic = 35; g.AI.settings.peds = 30; g.Input.car = autopilot; mode = 'auto'; window.__ap.cruise = 26;
        const n = g.World.snap(1790, 3560), m = g.World.snap(1740, 3420);
        takeCar(n.x, n.y, Math.atan2(m.y - n.y, m.x - n.x), 14);
        stops = ['feuerwehr', 'netstal', 'netstalBhf'].map(k => P[k]);
        S.heat = 60; g.Game.crime(5, 'Raserei');
      }
      si = 0; if (stops[0]) { S.waypoint = stops[0]; S.routeTimer = 0; }
    };
    window.__tick = () => {
      if (mode === 'walk') { const p = g.Game.player, c = window.__parked; if (Math.hypot(c.x - p.x, c.y - p.y) < 3.2) window.__walkDone(); return; }
      if (car) car.hp = 1e9; S.bust = 0; if (stops.length === 2) S.heat = 0;
      if (S.heat > 0 && S.heat < 55 && mode === 'auto' && stops.length === 3) S.heat = 60;
      const f = g.Game.focus(), w = stops[si];
      if (w && Math.hypot(f.x - w.x, f.y - w.y) < 25 && si < stops.length - 1) { si++; S.waypoint = stops[si]; S.routeTimer = 0; }
      if (w && !S.waypoint) { S.waypoint = stops[si]; S.routeTimer = 0; }
    };
    window.__ov = t => {
      const shade = ov.querySelector('.shade'), logo = ov.querySelector('.logo'), tag = ov.querySelector('.tag');
      const intro = Math.max(0, Math.min(1, (2.6 - t) / .6)), outro = Math.max(0, Math.min(1, (t - (T - 3.6)) / .6));
      const a = Math.max(intro, outro);
      shade.style.opacity = a * .9; logo.style.opacity = a; logo.style.transform = `skewX(-6deg) scale(${1 + (1 - a) * .15})`;
      tag.textContent = outro > 0 ? 'Glarus als Videospiel.' : ''; tag.style.opacity = outro;
    };
  }, T);
  let frame = 0;
  for (const [name, a, b] of SCENES) {
    await page.evaluate(name => { window.__setup(name); for (let i = 0; i < (name === 'chase' ? 90 : name === 'town' ? 0 : 20); i++) { window.__tick(); window.__game.advance(1 / 30); } }, name);
    for (; frame < b * FPS; frame++) {
      const t = frame / FPS;
      await page.evaluate(t => { window.__tick(); window.__game.advance(1 / 20); window.__ov(t); }, t);
      if (frame % 150 === 0) console.log(frame, name, await page.evaluate(() => { const g = window.__game, f = g.Game.focus(); return [Math.round(f.x), Math.round(f.y), Math.round(f.speed * 3.6), g.Game.stars(), g.Ent.vehicles.filter(v => v.ai && v.ai.kind === 'police').length].join(' '); }));
      if (!ONLY || ONLY.includes(frame)) await page.screenshot({ path: `/dev/shm/clip/g/${String(frame).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
    }
  }
  await browser.close();
})();
