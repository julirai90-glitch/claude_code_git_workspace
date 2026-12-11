// ---------- train ride between towns: a drawn side view along the real line (skippable) ----------
// Route and stops: TOWN.train (checked against transport.opendata.ch). Landscape is schematic.
const Train = (() => {
  const LEN = 22; // seconds
  let el = null;

  // one parallax ridge, deterministic
  function ridge(seed, n) {
    const q = rng(seed), out = [];
    let h = .5;
    for (let i = 0; i < n; i++) { h = clamp(h + (q() - .5) * .55, .1, 1); out.push(h); }
    return out;
  }
  const FAR = ridge(77, 400), NEAR = ridge(91, 600);

  function ride(opts, onDone) {
    // opts: { from, to, dep, arr, line, platform, stops:[...], legs:[[t0, label], ...], reverse }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el = document.createElement('div');
    el.id = 'trainride';
    el.style.cssText = 'position:fixed;inset:0;z-index:40;background:#0d1512';
    el.innerHTML = `<canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
      <div class="cap" style="position:absolute;left:50%;bottom:max(18px,4vh);transform:translateX(-50%);max-width:92vw;background:rgba(10,16,14,.78);color:#fff;border-radius:12px;padding:10px 16px;font:600 15px system-ui;text-align:center;line-height:1.35"></div>
      <button style="position:absolute;top:12px;right:12px;font:700 14px system-ui;padding:9px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.5);background:rgba(10,16,14,.7);color:#fff">Überspringen ›</button>`;
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), cap = el.querySelector('.cap');
    let W = 0, H = 0, u = 1;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); u = Math.min(H / 600, W / 420); };
    size(); addEventListener('resize', size);
    let done = false, t0 = performance.now(), lastCap = '';
    const finish = () => {
      if (done) return; done = true;
      removeEventListener('resize', size); removeEventListener('keydown', key, true);
      onDone();
    };
    const key = e => { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); finish(); } };
    addEventListener('keydown', key, true);
    el.querySelector('button').onclick = finish;

    // scenery by time (seconds): which landscape the train is passing through
    const legs = opts.reverse
      ? [[0, 'engadin'], [4, 'tunnel'], [6.5, 'albula'], [9.5, 'viaduct'], [15, 'valley'], [18.5, 'town']]
      : [[0, 'town'], [3.5, 'valley'], [7, 'viaduct'], [12.5, 'albula'], [15.5, 'tunnel'], [18, 'engadin']];
    const legAt = t => { let k = legs[0][1]; for (const [s, n] of legs) if (t >= s) k = n; return k; };
    const capAt = t => { let c = ''; for (const [s, text] of opts.captions) if (t >= s) c = text; return c; };

    function frame(now) {
      if (done) return;
      const t = reduce ? Math.min(LEN, (now - t0) / 1000 * 3) : (now - t0) / 1000;
      if (t >= LEN) return finish();
      const tall = H > W * 1.2, uh = tall ? H / 600 : u; // portrait: taller mountains, horizon a bit higher
      const speed = 330 * u, scroll = t * speed, ground = H * (tall ? .6 : .66), trainHead = W * .66;
      const leg = legAt(t), legStart = legs.find(l => l[1] === leg)[0];
      const snow = leg === 'engadin' || leg === 'albula';
      // sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, snow ? '#7fa7c9' : '#8db4cf'); g.addColorStop(1, snow ? '#dfe9f1' : '#cfdbe0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // far mountains, always snowy
      const band = (arr, par, base, amp, col, cap2) => {
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = -40; x <= W + 40; x += 20) {
          const p = (x + scroll * par) / (60 * u), i = Math.floor(p), f = p - i;
          const h = lerp(arr[((i % arr.length) + arr.length) % arr.length], arr[(((i + 1) % arr.length) + arr.length) % arr.length], f);
          ctx.lineTo(x, base - h * amp);
        }
        ctx.lineTo(W + 40, H); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
        if (cap2) { ctx.save(); ctx.clip(); ctx.fillStyle = cap2; ctx.fillRect(0, 0, W, base - amp * .42); ctx.restore(); }
      };
      band(FAR, .08, ground - 60 * uh, 230 * uh, '#8f9fb0', '#f1f5f8');
      band(NEAR, .25, ground - 10 * uh, 150 * uh, snow ? '#9db0bb' : '#6f8a73', snow ? '#eef3f6' : null);
      // ground and scenery of this leg
      const off = (scroll - legStart * speed) * 1; // metres travelled within the leg
      if (leg === 'viaduct') {
        // the gorge opens below the track; stone piers and arches carry it, the cliff with the tunnel waits ahead
        ctx.fillStyle = '#5d6f5c'; ctx.fillRect(0, H * .93, W, H);
        // forward: the viaduct slides in, its far end (the cliff) reaches the train about two seconds before the leg ends;
        // reverse: the tunnel portal passes the engine after a moment and the train rolls out onto the viaduct
        const span = 58 * u, x0 = trainHead + (opts.reverse ? 290 : 865) * u - off;
        ctx.fillStyle = '#7c705f';
        if (opts.reverse) ctx.fillRect(x0 + 5 * span - 2, ground, W - (x0 + 5 * span) + 4, H); // embankment after the viaduct
        else ctx.fillRect(0, ground, Math.max(0, x0 - 1.5 * span + 2), H); // embankment up to the viaduct
        // masonry wall from the deck down into the gorge, then tall round-topped openings between slender piers
        const wx0 = x0 - 1.5 * span, wx1 = x0 + 5 * span, bottom = H * .93;
        ctx.fillStyle = '#a8977e'; ctx.fillRect(wx0, ground, wx1 - wx0, bottom - ground);
        ctx.fillStyle = '#5d6f5c';
        for (let k = 0; k < 6; k++) {
          const a = wx0 + k * span + 7 * u, b = wx0 + (k + 1) * span - 7 * u, r = (b - a) / 2, top = ground + 12 * u + r;
          ctx.beginPath(); ctx.moveTo(a, bottom); ctx.lineTo(a, top); ctx.arc(a + r, top, r, Math.PI, 0); ctx.lineTo(b, bottom); ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(wx0, ground + 8 * u, wx1 - wx0, 3 * u);
        // deck
        ctx.fillStyle = '#9a8a73'; ctx.fillRect(Math.max(0, x0 - 1.5 * span), ground, 6.5 * span, 8 * u);
        opts._cliff = x0 + 5 * span; // where the tunnel portal is (towards St. Moritz)
        opts._exit = wx0; // towards Chur: the train comes out of the rock here
      } else {
        ctx.fillStyle = snow ? '#f2f5f7' : leg === 'town' ? '#9a9784' : '#87957a'; ctx.fillRect(0, ground, W, H - ground);
        if (leg === 'engadin') { // frozen lake below the line
          ctx.fillStyle = '#dce8ef'; ctx.fillRect(0, ground + 40 * u, W, 60 * u);
          ctx.strokeStyle = 'rgba(120,150,170,.35)'; ctx.lineWidth = 1;
          for (let k = 0; k < 6; k++) { const x = ((k * 180 * u - off * .9) % (W + 200)) + W + 200; ctx.beginPath(); ctx.ellipse(x % (W + 200) - 100, ground + 70 * u, 40 * u, 6 * u, 0, 0, TAU); ctx.stroke(); }
        }
        // trees or houses passing by
        const q = rng(leg.length * 31), items = [];
        for (let k = 0; k < 40; k++) items.push({ x: k * 70 * u + q() * 40 * u, h: .6 + q() * .7, house: leg === 'town' || (leg === 'engadin' && q() < .35) });
        for (const it of items) {
          const x = it.x - off * 1.15 + W * .1;
          if (x < -60 || x > W + 60) continue;
          if (it.house) {
            const w = 40 * u * it.h, h = 34 * u * it.h;
            ctx.fillStyle = '#e6dcc6'; ctx.fillRect(x, ground - h, w, h);
            ctx.fillStyle = snow ? '#f6f8fa' : '#8e4436'; ctx.beginPath(); ctx.moveTo(x - 4 * u, ground - h); ctx.lineTo(x + w / 2, ground - h - 16 * u * it.h); ctx.lineTo(x + w + 4 * u, ground - h); ctx.fill();
            ctx.fillStyle = '#3b4650'; ctx.fillRect(x + w * .2, ground - h * .7, w * .18, h * .25); ctx.fillRect(x + w * .6, ground - h * .7, w * .18, h * .25);
          } else {
            const h = 46 * u * it.h;
            ctx.fillStyle = '#2f4a35'; ctx.beginPath(); ctx.moveTo(x, ground - h); ctx.lineTo(x + 13 * u * it.h, ground); ctx.lineTo(x - 13 * u * it.h, ground); ctx.fill();
            if (snow) { ctx.fillStyle = '#f4f7f9'; ctx.beginPath(); ctx.moveTo(x, ground - h); ctx.lineTo(x + 5 * u, ground - h * .65); ctx.lineTo(x - 5 * u, ground - h * .65); ctx.fill(); }
          }
        }
        if (leg === 'town') { ctx.fillStyle = 'rgba(60,60,60,.55)'; ctx.fillRect(0, ground - 60 * u, Math.max(0, W * .5 - off * 1.15), 6 * u); } // platform roof
      }
      // track
      ctx.fillStyle = '#4a4540'; ctx.fillRect(0, ground - 3 * u, W, 4 * u);
      // the train: red RhB-style coaches, head to the right
      const cl = 92 * u, ch = 30 * u;
      for (let k = 0; k < 5; k++) {
        const x = trainHead - (k + 1) * (cl + 3 * u), y = ground - 4 * u - ch + Math.sin(t * 9 + k) * .6 * u;
        ctx.fillStyle = '#c8102e'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, cl, ch, k === 0 ? [4 * u, 12 * u, 3 * u, 3 * u] : 3 * u); else ctx.rect(x, y, cl, ch); ctx.fill();
        ctx.fillStyle = '#1d2a33';
        for (let w = 0; w < (k ? 6 : 2); w++) ctx.fillRect(x + (k ? 8 + w * 14 : 52 + w * 16) * u, y + 7 * u, 10 * u, 9 * u);
        ctx.fillStyle = '#eee'; ctx.fillRect(x, y + ch - 7 * u, cl, 2 * u);
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + 14 * u, y + ch + 2 * u, 4 * u, 0, TAU); ctx.arc(x + cl - 14 * u, y + ch + 2 * u, 4 * u, 0, TAU); ctx.fill();
        if (!k) { ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(x + 30 * u, y); ctx.lineTo(x + 40 * u, y - 10 * u); ctx.lineTo(x + 50 * u, y - 10 * u); ctx.stroke(); }
      }
      // the cliff with the tunnel portal swallows the train at the end of the viaduct
      if (leg === 'viaduct' && !opts.reverse && opts._cliff < W + 200) {
        const cx = opts._cliff;
        ctx.fillStyle = '#6d6a62'; ctx.beginPath(); ctx.moveTo(cx, H); ctx.lineTo(cx, ground - 50 * u); ctx.lineTo(cx + 40 * u, ground - 160 * u); ctx.lineTo(W + 10, ground - 220 * u); ctx.lineTo(W + 10, H); ctx.fill();
        ctx.fillRect(cx, ground - 50 * u, W, 50 * u + 2); // the rock hides the coaches that are already inside
        // portal: stone frame with the dark opening, at the foot of the cliff
        ctx.fillStyle = '#8b8579'; ctx.beginPath(); ctx.moveTo(cx - 20 * u, ground); ctx.lineTo(cx - 20 * u, ground - 34 * u); ctx.arc(cx - 2 * u, ground - 34 * u, 18 * u, Math.PI, 0); ctx.lineTo(cx + 16 * u, ground); ctx.fill();
        ctx.fillStyle = '#0d0d0f'; ctx.beginPath(); ctx.moveTo(cx - 13 * u, ground); ctx.lineTo(cx - 13 * u, ground - 32 * u); ctx.arc(cx - 2 * u, ground - 32 * u, 11 * u, Math.PI, 0); ctx.lineTo(cx + 9 * u, ground); ctx.fill();
      }
      if (leg === 'viaduct' && opts.reverse && opts._exit > -40) { // towards Chur: out of the Landwasser tunnel onto the viaduct
        const cx = opts._exit;
        ctx.fillStyle = '#6d6a62'; ctx.beginPath(); ctx.moveTo(cx, H); ctx.lineTo(cx, ground - 50 * u); ctx.lineTo(cx - 40 * u, ground - 160 * u); ctx.lineTo(-10, ground - 220 * u); ctx.lineTo(-10, H); ctx.fill();
        ctx.fillRect(-10, ground - 50 * u, cx + 10, 50 * u + 2); // hides the coaches still inside
        ctx.fillStyle = '#8b8579'; ctx.beginPath(); ctx.moveTo(cx - 16 * u, ground); ctx.lineTo(cx - 16 * u, ground - 34 * u); ctx.arc(cx + 2 * u, ground - 34 * u, 18 * u, Math.PI, 0); ctx.lineTo(cx + 20 * u, ground); ctx.fill();
        ctx.fillStyle = '#0d0d0f'; ctx.beginPath(); ctx.moveTo(cx - 9 * u, ground); ctx.lineTo(cx - 9 * u, ground - 32 * u); ctx.arc(cx + 2 * u, ground - 32 * u, 11 * u, Math.PI, 0); ctx.lineTo(cx + 13 * u, ground); ctx.fill();
      }
      if (leg === 'tunnel') { // dark, lamps rushing by
        ctx.fillStyle = 'rgba(8,8,10,.94)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffd27a';
        for (let k = 0; k < 12; k++) { const x = ((k * 140 * u - scroll * 2) % (W + 140 * u) + W + 140 * u) % (W + 140 * u); ctx.fillRect(x, ground - 90 * u, 14 * u, 3 * u); }
        ctx.fillStyle = 'rgba(255,230,160,.18)';
        for (let k = 0; k < 5; k++) ctx.fillRect(trainHead - (k + 1) * (cl + 3 * u) + 8 * u, ground - 4 * u - ch + 7 * u, cl - 16 * u, 9 * u);
      }
      // fade in and out
      const a = Math.max(0, 1 - t / .6, (t - (LEN - .9)) / .9);
      if (a > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a)})`; ctx.fillRect(0, 0, W, H); }
      const c = capAt(t);
      if (c !== lastCap) { cap.innerHTML = c; lastCap = c; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  return { ride, LEN };
})();
