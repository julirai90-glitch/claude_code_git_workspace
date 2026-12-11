'use strict';
// ---------- core utilities ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// "#seed=7" in the address makes a session reproducible (used by the tests)
const SEED = typeof location === 'object' && (location.hash.match(/seed=(\d+)/) || [])[1];
const R = rng(SEED ? +SEED : Date.now() & 0xffffff);
const pick = (arr, r = R) => arr[Math.floor(r() * arr.length)];

// Spatial hash for items with a bounding box.
class Grid {
  constructor(cell) { this.cell = cell; this.map = new Map(); this.stamp = 0; }
  key(i, j) { return i * 100003 + j; }
  add(item, x0, y0, x1, y1) {
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++)
      for (let j = Math.floor(y0 / c); j <= Math.floor(y1 / c); j++) {
        const k = this.key(i, j);
        let a = this.map.get(k);
        if (!a) this.map.set(k, a = []);
        a.push(item);
      }
  }
  query(x0, y0, x1, y1, out = []) {
    const c = this.cell, s = ++this.stamp;
    out.length = 0;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++)
      for (let j = Math.floor(y0 / c); j <= Math.floor(y1 / c); j++) {
        const a = this.map.get(this.key(i, j));
        if (a) for (const it of a) if (it._s !== s) { it._s = s; out.push(it); }
      }
    return out;
  }
}

// Closest point on segment; returns squared distance and stores point in SEG.
const SEG = { x: 0, y: 0, t: 0 };
function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  SEG.t = t; SEG.x = ax + dx * t; SEG.y = ay + dy * t;
  return (px - SEG.x) ** 2 + (py - SEG.y) ** 2;
}

function inRing(px, py, p) { // p = flat [x0,y0,x1,y1,...]
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if ((p[i + 1] > py) !== (p[j + 1] > py) &&
      px < (p[j] - p[i]) * (py - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
  }
  return inside;
}

function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  const d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

// Binary heap for A*.
class Heap {
  constructor() { this.a = []; }
  push(id, f) {
    const a = this.a; let i = a.length; a.push([f, id]);
    while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= f) break; a[i] = a[p]; i = p; }
    a[i] = [f, id];
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
        if (a[c][0] >= last[0]) break;
        a[i] = a[c]; i = c;
      }
      a[i] = last;
    }
    return top && top[1];
  }
  get size() { return this.a.length; }
}

// Game clock: device time plus an offset. Catching a train moves it so the real departure minute falls when the
// countdown ends; arriving sets it to the arrival time. Kept for the browser session (also across the town pages).
const Clock = (() => {
  let off = 0;
  try { off = +sessionStorage.getItem('clock-offset') || 0; } catch { /* ignore */ }
  const set = ms => { off = ms; try { sessionStorage.setItem('clock-offset', String(ms)); } catch { /* ignore */ } };
  return { now: () => new Date(Date.now() + off), at: date => set(date.getTime() - Date.now()) };
})();
