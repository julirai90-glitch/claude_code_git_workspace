// ---------- sound: everything is synthesised, no audio files ----------
const Sound = (() => {
  let ac = null, master, sfx, music, engine, engGain, engFilter, skidGain, sirenOsc, sirenGain, noiseBuf;
  let enabled = true, station = 1, nextNote = 0, step = 0, hornNodes = null;

  function noise(dur, freq, q, vol, type = 'bandpass', dest = sfx) {
    if (!ac) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t, R() * .5); s.stop(t + dur);
  }
  function tone(freq, dur, vol, type = 'square', when = 0, dest = sfx, glide) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = (when || ac.currentTime);
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + dur + .02);
  }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = enabled ? .8 : 0; master.connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(master);
    music = ac.createGain(); music.gain.value = .5; music.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    engGain = ac.createGain(); engGain.gain.value = 0;
    engFilter = ac.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 500;
    engine = [ac.createOscillator(), ac.createOscillator()];
    engine[0].type = 'sawtooth'; engine[1].type = 'square';
    for (const o of engine) { o.frequency.value = 40; o.connect(engFilter); o.start(); }
    engFilter.connect(engGain).connect(sfx);

    const sk = ac.createBufferSource(), skf = ac.createBiquadFilter();
    sk.buffer = noiseBuf; sk.loop = true; skf.type = 'bandpass'; skf.frequency.value = 1900; skf.Q.value = 5;
    skidGain = ac.createGain(); skidGain.gain.value = 0;
    sk.connect(skf).connect(skidGain).connect(sfx); sk.start();

    sirenOsc = ac.createOscillator(); sirenOsc.type = 'triangle'; sirenGain = ac.createGain(); sirenGain.gain.value = 0;
    sirenOsc.connect(sirenGain).connect(sfx); sirenOsc.start();
    nextNote = ac.currentTime + .1;
  }

  // Three made-up radio stations, generated note by note.
  const STATIONS = [
    { name: 'Radio aus' },
    { name: 'Wiggis Welle', bpm: 112, chords: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]], root: 55, kind: 'laendler' },
    { name: 'Linth Nachtfahrt', bpm: 104, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], root: 57, kind: 'synth' },
    { name: 'Glärnisch Chill', bpm: 78, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-5, -1, 2, 5]], root: 53, kind: 'lofi' },
  ];
  // each town names its own stations (same three styles)
  if (TOWN.radio) TOWN.radio.forEach((n, i) => { STATIONS[i].name = n; });
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const mel = rng(77);
  function playStep(t) {
    const s = STATIONS[station], beat = 60 / s.bpm;
    if (s.kind === 'laendler') { // 3/4 oom-pah-pah with a little tune
      const bar = Math.floor(step / 6), ch = s.chords[bar % 4], i = step % 6;
      if (i === 0) tone(hz(s.root + ch[0] - 12), beat * .7, .16, 'triangle', t, music);
      if (i === 2 || i === 4) for (const n of ch) tone(hz(s.root + n), beat * .3, .04, 'square', t, music);
      if (bar % 8 >= 2 && (i % 2 === 0 || mel() < .35)) tone(hz(s.root + 12 + ch[Math.floor(mel() * 3)] + (mel() < .2 ? 2 : 0)), beat * .42, .07, 'sawtooth', t, music);
      return beat / 2;
    }
    const bar = Math.floor(step / 16), ch = s.chords[bar % 4], i = step % 16, sub = beat / 4;
    if (s.kind === 'synth') {
      if (i % 4 === 0) tone(110, .16, .32, 'sine', t, music, 38);
      if (i === 4 || i === 12) noise(.13, 1800, .8, .12, 'bandpass', music);
      if (i % 2 === 0) tone(hz(s.root + ch[0] - 24 + (i % 4 === 2 ? 12 : 0)), sub * 1.6, .1, 'sawtooth', t, music);
      tone(hz(s.root + ch[i % ch.length] + (i % 8 > 3 ? 12 : 0)), sub * .9, .028, 'square', t, music);
      if (i === 0) for (const n of ch) tone(hz(s.root + n), sub * 15, .022, 'sawtooth', t, music);
    } else {
      if (i === 0 || i === 10) tone(100, .2, .26, 'sine', t, music, 40);
      if (i === 4 || i === 12) noise(.18, 1200, .6, .09, 'bandpass', music);
      if (i % 2 === 0) noise(.03, 7000, 1, .03, 'highpass', music);
      if (i === 0 || i === 7) for (const n of ch) tone(hz(s.root + n), sub * 7, .04, 'sine', t + R() * .02, music);
      if (i === 0 || i === 8) tone(hz(s.root + ch[0] - 24), sub * 6, .13, 'triangle', t, music);
      if (bar % 4 >= 2 && mel() < .22) tone(hz(s.root + 12 + ch[Math.floor(mel() * ch.length)]), sub * 3, .05, 'triangle', t, music);
    }
    return sub;
  }

  let gear = 0;
  // Called every frame with the state of the player's car and nearby sirens.
  function frame(vehicle, sirenDist, playing) {
    if (!ac) return;
    const t = ac.currentTime;
    if (vehicle && playing && !vehicle.dead && !vehicle.type.silent) {
      const sp = Ent.speedOf(vehicle) / vehicle.type.max;
      gear = sp < .22 ? 0 : sp < .45 ? 1 : sp < .7 ? 2 : 3;
      const lo = [0, .18, .4, .64][gear], hi = [.24, .48, .73, 1.05][gear];
      const rev = clamp((sp - lo) / (hi - lo), 0, 1);
      const base = vehicle.type.tank ? 21 : vehicle.type.mass > 1.8 ? 30 : vehicle.type.id === 'motorrad' ? 64 : vehicle.type.id === 'sport' ? 52 : 42;
      const f = base + rev * base * 1.5 + gear * 7;
      engine[0].frequency.setTargetAtTime(f, t, .05);
      engine[1].frequency.setTargetAtTime(f * .503, t, .05);
      engFilter.frequency.setTargetAtTime(280 + rev * 900, t, .1);
      engGain.gain.setTargetAtTime(.045 + rev * .045, t, .1);
    } else { engGain.gain.setTargetAtTime(0, t, .1); skidGain.gain.setTargetAtTime(0, t, .05); }
    const s = playing && sirenDist < 160 ? .07 * (1 - sirenDist / 160) : 0;
    sirenGain.gain.setTargetAtTime(s, t, .1);
    sirenOsc.frequency.setTargetAtTime((t % 1.2) < .6 ? 650 : 870, t, .015);
    music.gain.setTargetAtTime(playing && vehicle && station ? .5 : 0, t, .3);
    if (station && playing && vehicle) {
      if (nextNote < t) nextNote = t + .05;
      while (nextNote < t + .18) { nextNote += playStep(nextNote); step++; }
    }
  }

  return {
    init, frame, STATIONS,
    get station() { return station; },
    setStation(i) { station = i % STATIONS.length; step = 0; return STATIONS[station].name; },
    setEnabled(on) { enabled = on; if (master) master.gain.value = on ? .8 : 0; },
    skid(v) { if (ac) skidGain.gain.setTargetAtTime(v * .16, ac.currentTime, .04); },
    crash(k) { const v = clamp(k / 22, .06, .6); noise(.12 + v * .4, 500, .5, v, 'lowpass'); tone(90, .18, v * .6, 'sine', 0, sfx, 35); },
    door() { noise(.07, 700, 2, .25); },
    shutter() { noise(.04, 3500, 1, .3, 'highpass'); if (ac) setTimeout(() => noise(.05, 2200, 1, .25, 'highpass'), 90); },
    blip() { tone(660, .08, .08); },
    beep(f) { tone(f, .22, .14); },
    pickup() { if (!ac) return; const t = ac.currentTime; tone(784, .09, .1, 'square', t); tone(1175, .16, .1, 'square', t + .08); },
    success() { if (!ac) return; const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, .1, 'square', t + i * .1)); },
    fail() { if (!ac) return; const t = ac.currentTime; [392, 311, 233].forEach((f, i) => tone(f, .3, .1, 'sawtooth', t + i * .16)); },
    alarm() { if (!ac) return; const t = ac.currentTime; tone(880, .12, .09, 'sawtooth', t); tone(880, .12, .09, 'sawtooth', t + .18); },
    horn(on) {
      if (!ac) return;
      if (on && !hornNodes) {
        const g = ac.createGain(); g.gain.value = .09; g.connect(sfx);
        hornNodes = [370, 466].map(f => { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(); return o; });
        hornNodes.g = g;
      } else if (!on && hornNodes) { for (const o of hornNodes) o.stop(); hornNodes.g.disconnect(); hornNodes = null; }
    },
  };
})();
