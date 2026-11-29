// Act three, scene ten: THE SCROLL. Indigo paper, gold line.
//
// The other side of the white. We are the Circle now, and this is what it remembers, kept as a handscroll that unrolls from
// right to left. There is no bowl to walk: the cursor is the Circle's attention. In every picture one thing glows and
// breathes; a touch on it moves the memory on, and when a picture is finished the scroll rolls to the next.
//
//   1. The making.      Hands knot cords; cords become counting rods, an abacus, a loom, a lattice of lights; a circle rises.
//   2. The wishes.      A crooked road, a leaking roof, a sick tree, a muddy stream: each touch makes one perfect, and they cheer.
//                       Then more, faster: a lumpy hill, a rickety bridge, a knotty bamboo, cobbles, a pebble.
//   3. The silence.     The faces in the perfect things close their eyes. Nobody has anything to do. One walks away with a bowl.
//   4. The withdrawal.  The Circle sees. Its light draws back; it goes up the mountain and stays. Moons pass.
//   5. The friend.      A jackdaw brings a broken shining thing. And another. And another.
//   6. The newest.      A blue and white shard; and far below, a room, a shelf, a chipped bowl, a small ring of light.
//
// How it is made. The scroll is a long world (x runs from about 200 to 14600; the story starts at the right end) seen through
// a camera, s.f.cam. Nothing is painted into the engine's three layers: everything is drawn in drawBack.
//   Ink     a picture made of brush strokes that can write itself, stroke after stroke (living things: gold, a little dry)
//   Rule    a picture made of exact polylines that can draw itself (perfect things: pale gold hairline)
//   Thing   a wish: an Ink with a small face, and the Rule it becomes
//   Person  a few brushed lines in several poses
// The story is one long async function, direct(), that waits for touches with ask() / beat().

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, line, makeCanvas, smooth, sharp, glow } from '../art/brush.js';
import { rng, TAU, clamp, noise1, noise2 } from '../art/rng.js';
import { drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';

const G = PAL.gold;
const GP = PAL.goldPale;
const PF = PAL.white; // perfect things are ruled in white, as on the tray of the next scene
const LIGHT = '#6f95da'; // light lying on indigo paper is a paler blue (gold light on blue reads grey); gold is kept for line
const MID = 960;

/** Where the camera rests for each picture (world x of the middle of the screen), and the two ends of the paper. */
const STOP = { start: 14080, making: 13000, wishes: 10700, more: 8600, mountain: 5800, summit: 3700, last: 1400 };
const END_R = 14640;
const END_L = 240;
const VIEW = { l: 0, r: 0 };

registerIcon('halo', (c, t = 0) => {
  // the ring of attention, coming to rest on something
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 30);
  g.addColorStop(0, rgba(PAL.gold, 0.5));
  g.addColorStop(1, rgba(PAL.gold, 0));
  c.fillStyle = g;
  c.fillRect(-32, -32, 64, 64);
  const r = 17 + Math.sin(t * 3) * 2;
  c.lineWidth = 5;
  c.strokeStyle = PAL.ink;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
  c.lineWidth = 2.6;
  c.strokeStyle = PAL.white;
  c.stroke();
});

// ------------------------------------------------------------------ ink that writes itself

/**
 * A picture made of brush strokes, in its own coordinates around (x, y). Strokes are painted when they are first needed
 * and kept in one canvas. set(p) shows the first share p of the writing; write(s, dur) animates that.
 */
class Ink {
  constructor(o = {}) {
    this.x = o.x ?? 0;
    this.y = o.y ?? 0;
    this.z = o.z ?? 10;
    this.alpha = o.alpha ?? 1;
    this.rot = 0;
    this.sx = 1;
    this.sy = 1;
    this.seed = o.seed ?? 1;
    this.color = o.color ?? G;
    this.cap = o.cap ?? 2.4e6;
    this.lap = o.lap ?? 0;
    this.marks = [];
    this.canvas = null;
    this.p = 0;
  }

  _push(kind, pts, o, w) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let len = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[0] < x0) x0 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[0] > x1) x1 = p[0];
      if (p[1] > y1) y1 = p[1];
      if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    }
    const pad = w * 0.75 + 6;
    this.marks.push({ kind, pts, o, x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad, hw: w * 0.62 + 4, cost: (len + 26) * (o.slow ?? 1), k: 0 });
    return this;
  }

  /** A brush stroke. Options as brush.js stroke(); gold and a little dry unless told otherwise. */
  stroke(pts, o = {}) {
    const oo = { w: 6, color: this.color, alpha: 0.92, dry: 0.3, seed: this.seed * 13 + this.marks.length, ...o };
    return this._push('stroke', pts, oo, oo.w);
  }

  /** A thin line. */
  line(pts, o = {}) {
    const oo = { w: 2.4, color: this.color, alpha: 0.9, seed: this.seed * 13 + this.marks.length, ...o };
    return this._push('line', pts, oo, oo.w + 1.5);
  }

  /** A touch of the brush tip. */
  dot(x, y, r = 3, o = {}) {
    return this.stroke([[x - r * 0.8, y - r * 0.1], [x + r * 0.8, y + r * 0.1]], { w: r * 2, taper: [0.5, 0.5], tip: [0.3, 0.3], dry: 0, wobble: 0.8, step: 1, grain: 0.2, ...o });
  }

  /** A ring drawn by hand: it wanders a little and does not quite meet itself. */
  loop(cx, cy, rx, ry, o = {}) {
    const sd = this.seed * 7 + this.marks.length;
    const a0 = o.from ?? -1.9;
    const gap = o.gap ?? 0.3;
    const n = Math.max(8, Math.round((rx + ry) / 4));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (TAU - gap);
      const k = 1 + (noise1(i * 0.6, sd) - 0.5) * (o.rough ?? 0.14);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return (o.w ?? 2.4) > 3 ? this.stroke(pts, { taper: [0.05, 0.15], tip: [0.7, 0.4], ...o }) : this.line(pts, o);
  }

  /** Anything else, painted by fn(g) inside the box; it fades in when written. */
  paint(fn, x0, y0, x1, y1) {
    return this._push('fn', [[x0, y0], [x1, y1]], { fn }, 0);
  }

  _ready() {
    if (this.canvas) return;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const m of this.marks) {
      if (m.x0 < x0) x0 = m.x0;
      if (m.y0 < y0) y0 = m.y0;
      if (m.x1 > x1) x1 = m.x1;
      if (m.y1 > y1) y1 = m.y1;
    }
    if (!this.marks.length) {
      x0 = y0 = 0;
      x1 = y1 = 2;
    }
    this.bx = Math.floor(x0);
    this.by = Math.floor(y0);
    this.bw = Math.ceil(x1) - this.bx;
    this.bh = Math.ceil(y1) - this.by;
    this.res = Math.min(2, Math.sqrt(this.cap / (this.bw * this.bh)));
    this.canvas = makeCanvas(this.bw * this.res, this.bh * this.res);
    this.g = this.canvas.getContext('2d');
    let t = 0;
    let end = 1;
    for (const m of this.marks) {
      m.a = t;
      m.b = t + m.cost;
      end = Math.max(end, m.b);
      t += m.cost * (1 - this.lap);
    }
    this.total = end;
  }

  _paint(g, m) {
    if (m.kind === 'stroke') stroke(g, m.pts, m.o);
    else if (m.kind === 'line') line(g, m.pts, m.o);
    else m.o.fn(g);
  }

  _begin(m) {
    const r = this.res;
    const tx = Math.floor((m.x0 - this.bx) * r);
    const ty = Math.floor((m.y0 - this.by) * r);
    const c = makeCanvas(Math.ceil((m.x1 - this.bx) * r) - tx + 1, Math.ceil((m.y1 - this.by) * r) - ty + 1);
    const g = c.getContext('2d');
    g.setTransform(r, 0, 0, r, -this.bx * r - tx, -this.by * r - ty);
    this._paint(g, m);
    m.temp = c;
    m.tx = tx;
    m.ty = ty;
    if (m.kind !== 'fn') {
      const P = smooth(m.pts, 3);
      let d = 0;
      for (let i = 0; i < P.length; i++) {
        if (i) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        P[i][3] = d;
      }
      m.path = P;
      m.len = d || 1;
    }
  }

  _stamp(m) {
    const g = this.g;
    const r = this.res;
    if (m.temp) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(m.temp, m.tx, m.ty);
      m.temp = null;
      m.path = null;
    } else {
      g.setTransform(r, 0, 0, r, -this.bx * r, -this.by * r);
      this._paint(g, m);
    }
    m.k = 1;
    m.done = true;
  }

  /** Show the first share p (0..1) of the writing. */
  set(p) {
    this._ready();
    this.p = p;
    const at = p * this.total;
    for (const m of this.marks) {
      if (m.done) continue;
      if (p >= 1 || at >= m.b) this._stamp(m);
      else if (at > m.a) {
        if (!m.temp) this._begin(m);
        m.k = (at - m.a) / (m.b - m.a);
      }
    }
    return this;
  }

  finish() {
    return this.set(1);
  }

  write(s, dur, e = ease.lin) {
    this._ready();
    return s.run(dur, (k) => this.set(k), e);
  }

  draw(ctx) {
    if (!this.canvas || this.alpha <= 0.003) return;
    const plain = !this.rot && this.sx === 1 && this.sy === 1;
    if (plain && (this.x + this.bx + this.bw < VIEW.l || this.x + this.bx > VIEW.r)) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.rot) ctx.rotate(this.rot);
    if (!plain) ctx.scale(this.sx, this.sy);
    ctx.globalAlpha *= this.alpha;
    ctx.drawImage(this.canvas, this.bx, this.by, this.bw, this.bh);
    if (this.p < 1) {
      const r = this.res;
      for (const m of this.marks) {
        if (!m.temp) continue;
        const x = this.bx + m.tx / r;
        const y = this.by + m.ty / r;
        ctx.save();
        if (m.path) {
          // the stroke so far: a window that runs along its path
          const upto = m.k * m.len;
          const hw = m.hw;
          ctx.beginPath();
          for (let i = 0; i < m.path.length && m.path[i][3] <= upto; i++) ctx.rect(m.path[i][0] - hw, m.path[i][1] - hw, hw * 2, hw * 2);
          ctx.clip();
        } else ctx.globalAlpha *= m.k;
        ctx.drawImage(m.temp, x, y, m.temp.width / r, m.temp.height / r);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

/** The point a share u of the way along a curve through pts. */
function along(pts, u) {
  const P = smooth(pts, 4);
  return P[Math.round(clamp(u) * (P.length - 1))];
}

// ------------------------------------------------------------------ ruled lines that draw themselves

/** A picture made of exact polylines: what a thing looks like once it is perfect. */
class Rule {
  constructor() {
    this.paths = [];
    this.fills = [];
    this.len = 0;
  }
  poly(pts, close = false) {
    const p = close ? [...pts, pts[0]] : pts;
    let len = 0;
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    this.paths.push({ p, len });
    this.len += len;
    return this;
  }
  seg(x1, y1, x2, y2) {
    return this.poly([[x1, y1], [x2, y2]]);
  }
  arc(cx, cy, r, a0 = 0, a1 = TAU, ry = r) {
    const n = Math.max(12, Math.ceil((Math.abs(a1 - a0) * r) / 5));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
    }
    return this.poly(pts);
  }
  /** A flat pale fill, a (0..1) as strong as it gets. */
  fill(pts, a = 0.07) {
    this.fills.push({ pts, a });
    return this;
  }
  draw(ctx, k, o = {}) {
    if (k <= 0) return;
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    ctx.fillStyle = o.color ?? GP;
    for (const f of this.fills) {
      ctx.globalAlpha = f.a * clamp(k * 1.5 - 0.5) * (o.alpha ?? 1);
      ctx.beginPath();
      ctx.moveTo(f.pts[0][0], f.pts[0][1]);
      for (const p of f.pts) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = (o.alpha ?? 1) * 0.95;
    ctx.strokeStyle = o.color ?? GP;
    ctx.lineWidth = o.w ?? 1.6;
    let left = k * this.len;
    ctx.beginPath();
    for (const { p, len } of this.paths) {
      if (left <= 0) break;
      ctx.moveTo(p[0][0], p[0][1]);
      if (left >= len) for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      else {
        let d = left;
        for (let i = 1; i < p.length; i++) {
          const sl = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
          if (d >= sl) ctx.lineTo(p[i][0], p[i][1]);
          else {
            const u = d / (sl || 1);
            ctx.lineTo(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u);
            break;
          }
          d -= sl;
        }
      }
      left -= len;
    }
    ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the world, the camera, touches

function put(s, item, z) {
  if (z !== undefined) item.z = z;
  s.f.world.push(item);
  s.f.world.sort((a, b) => (a.z ?? 10) - (b.z ?? 10));
  return item;
}

function drop(s, ...items) {
  s.f.world = s.f.world.filter((it) => !items.includes(it));
}

/** Fade something out and take it off the paper. */
async function fade(s, item, dur = 0.7) {
  await s.tween(item, { alpha: 0 }, dur, ease.out);
  drop(s, item);
}

/** Roll the scroll on until the camera rests at world x `to`. */
async function roll(s, to, dur, e = ease.io) {
  s.sfx('rustle', { dur: Math.min(4.5, dur) });
  await s.tween(s.f, { cam: to }, dur, e);
}

/**
 * Something that can be touched. pos() gives its place on the screen. While it asks, it glows and a touch answers the
 * story; otherwise a touch calls toy(s).
 */
function makeTarget(s, name, pos, r, toy, glowR) {
  const T = { name, pos, r, toy, glowR: glowR ?? r * 1.5, asking: false, glow: 0, cold: false, free: false, res: null };
  T.actor = s.actor({
    name,
    z: 100,
    hit: (px, py) => {
      const [x, y] = T.pos();
      return Math.hypot(px - x, py - y) < T.r;
    },
    onClick: () => {
      if (T.asking) {
        T.asking = false;
        s.f.asking.delete(name);
        if (!T.free) s.busy++;
        const res = T.res;
        T.res = null;
        if (res) res();
      } else if (T.toy) T.toy(s, T);
    },
  });
  s.f.targets.push(T);
  return T;
}

function retire(s, T) {
  T.asking = false;
  s.f.asking.delete(T.name);
  s.remove(T.actor);
  s.f.targets = s.f.targets.filter((t) => t !== T);
}

/** Let a target glow and wait for the touch. Unless o.free, the scene is held busy from the touch on: call s.busy-- when done (beat does). */
function ask(s, T, o = {}) {
  T.asking = true;
  T.free = !!o.free;
  T.cold = !!o.cold;
  s.f.asking.add(T.name);
  return new Promise((res) => (T.res = res));
}

/** Wait for a touch on T, then play fn as a cut. */
async function beat(s, T, fn, o) {
  await ask(s, T, o);
  try {
    await fn();
  } finally {
    s.busy--;
  }
}

/** The pure tone of a perfect thing, seen: one exact ring, opening. */
function pureRing(s, x, y, r = 40) {
  s.ripple(x, y, { r0: r * 0.6, r1: r * 2.4, dur: 1.5, color: GP, width: 1.4 });
}

// ------------------------------------------------------------------ the paper's edges

let LEAF = null;
/** Sprinkled gold leaf for the top and bottom margins: a strip that repeats. */
function leaf() {
  if (LEAF) return LEAF;
  const w = 2048;
  const h = 150;
  LEAF = [0, 1].map((n) => {
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    const R = rng(77 + n * 13);
    for (let i = 0; i < 520; i++) {
      const x = R.r(w);
      const y = Math.pow(R.f(), 2.4) * h; // thick at the edge, thinning into the picture
      const big = R.chance(0.1);
      const sz = big ? R.r(3, 7) : R.r(0.8, 2.6);
      const a = (big ? R.r(0.35, 0.8) : R.r(0.2, 0.6)) * (1 - y / h);
      g.fillStyle = rgba(R.pick([G, GP, '#b08a3a']), a);
      for (const dx of [0, -w, w]) {
        g.save();
        g.translate(x + dx, y);
        g.rotate(R.r(TAU));
        g.fillRect(-sz / 2, -sz / 2, sz, sz * R.r(0.5, 1));
        g.restore();
      }
    }
    return c;
  });
  return LEAF;
}

function drawMargins(ctx, s) {
  const cam = s.f.cam;
  const L = leaf();
  const x0 = Math.max(END_L, cam - MID - 10); // world x of what is seen of the paper
  const x1 = Math.min(END_R, cam + MID + 10);
  ctx.save();
  ctx.translate(MID - cam, 0);
  // the table beyond the ends of the paper: darker
  ctx.fillStyle = rgba(PAL.nightDeep, 0.62);
  if (cam + MID > END_R) ctx.fillRect(END_R, -60, cam + MID - END_R + 60, 1200);
  if (cam - MID < END_L) ctx.fillRect(cam - MID - 60, -60, END_L - (cam - MID) + 60, 1200);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, -60, x1 - x0, 1200);
  ctx.clip();
  const a = s.f.marginK;
  ctx.globalAlpha = a;
  for (let i = Math.floor(x0 / 2048); i * 2048 < x1; i++) {
    const c = L[((i % 2) + 2) % 2];
    ctx.drawImage(c, i * 2048, 0);
    ctx.save();
    ctx.translate(i * 2048 + 2048, 1080);
    ctx.scale(-1, -1);
    ctx.drawImage(L[1 - (((i % 2) + 2) % 2)], 0, 0);
    ctx.restore();
  }
  // ruled margins, as on a sutra
  ctx.strokeStyle = rgba(GP, 0.62);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const y of [70.5, 77.5, 1002.5, 1009.5]) {
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
  }
  ctx.stroke();
  ctx.restore();
  // the roller at each end
  for (const [ex, dir] of [[END_R, 1], [END_L, -1]]) {
    if (ex < cam - MID - 80 || ex > cam + MID + 80) continue;
    const gr = ctx.createLinearGradient(ex, 0, ex + dir * 34, 0);
    gr.addColorStop(0, rgba(PAL.nightPale, 0.9));
    gr.addColorStop(0.45, rgba(PAL.night, 1));
    gr.addColorStop(1, rgba(PAL.nightDeep, 1));
    ctx.fillStyle = gr;
    ctx.fillRect(Math.min(ex, ex + dir * 34), 14, 34, 1052);
    ctx.strokeStyle = rgba(GP, 0.8);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(Math.min(ex, ex + dir * 34) + 0.5, 14.5, 34, 1052);
    ctx.fillStyle = rgba(G, 0.85);
    for (const y of [2, 1066]) ctx.fillRect(Math.min(ex, ex + dir * 34) + 7, y, 20, 12);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ the Circle, as it remembers itself

function drawCircle(ctx, s) {
  const C = s.f.C;
  if (C.k <= 0 || C.alpha <= 0) return;
  const t = s.t;
  const breath = 0.9 + 0.1 * Math.sin(t * 0.9);
  const warm = clamp(C.warm);
  ctx.save();
  ctx.globalAlpha = C.alpha;
  const lit = C.light + C.pulse * 0.25;
  // its light on the paper is a cold, pale blue
  if (lit > 0.005) glow(ctx, C.x, C.y, C.r * (2.4 + 7 * C.light + C.pulse), '#a9c0ee', clamp((0.1 + 0.5 * lit) * breath));
  ctx.fillStyle = rgba(PAL.white, 0.05 + 0.12 * clamp(lit));
  ctx.beginPath();
  ctx.arc(C.x, C.y, C.r, 0, TAU);
  ctx.fill();
  if (warm > 0.01) {
    // warmth is something else: gold, and inside the ring
    const g = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, C.r);
    g.addColorStop(0, rgba(PAL.gamboge, 0.85 * warm * breath));
    g.addColorStop(0.7, rgba(G, 0.5 * warm));
    g.addColorStop(1, rgba(G, 0.12 * warm));
    ctx.fillStyle = g;
    ctx.fill();
    glow(ctx, C.x, C.y, C.r * (1.5 + warm), PAL.gamboge, 0.2 * warm * breath);
  }
  ctx.strokeStyle = PAL.white;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(C.x, C.y, C.r, Math.PI / 2, Math.PI / 2 + TAU * clamp(C.k));
  ctx.stroke();
  ctx.restore();
}

/** A hairline of light from the Circle to a point: the touch that perfects. */
async function ray(s, x, y, dur = 0.5) {
  const r = { x, y, a: 0 };
  s.f.rays.push(r);
  await s.tween(r, { a: 1 }, dur * 0.3, ease.out);
  s.tween(r, { a: 0 }, dur * 1.6, ease.in).then(() => (s.f.rays = s.f.rays.filter((q) => q !== r)));
}

function drawRays(ctx, s) {
  const C = s.f.C;
  for (const r of s.f.rays) {
    if (r.a <= 0.01) continue;
    const [x, y] = r.world ? [r.x - s.f.cam + MID, r.y] : [r.x, r.y];
    const d = Math.hypot(x - C.x, y - C.y) || 1;
    ctx.save();
    ctx.strokeStyle = rgba(PAL.white, 0.85 * r.a);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(C.x + ((x - C.x) / d) * C.r, C.y + ((y - C.y) / d) * C.r);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ 1. the making

/** Knotted cords: a count kept on string. */
function cordsInk(M) {
  const k = new Ink({ x: M, y: 540, seed: 11 });
  const R = rng(1101);
  k.stroke([[-318, -152], [-160, -140], [0, -135], [160, -141], [318, -154]], { w: 9, dry: 0.4, taper: [0.04, 0.06], tip: [0.7, 0.6] });
  for (let i = 0; i < 10; i++) {
    const x = -262 + i * 58 + R.r(-9, 9);
    const y0 = -136 - Math.pow(x / 318, 2) * 16;
    const L = R.r(150, 310);
    const pts = [[x, y0 - 5], [x + R.r(-7, 7), y0 + L * 0.3], [x + R.r(-11, 11), y0 + L * 0.65], [x + R.r(-9, 9), y0 + L]];
    k.stroke(pts, { w: 3.6, dry: 0.25, taper: [0.02, 0.2], tip: [0.9, 0.3], wobble: 0.8 });
    k.dot(x, y0 - 3, 4.4);
    const n = R.i(1, 4);
    for (let j = 0; j < n; j++) {
      const p = along(pts, R.r(0.22, 0.93));
      k.dot(p[0], p[1], R.r(3.8, 5.8));
    }
    if (i === 3 || i === 7) {
      // a cord tied to a cord
      const p = along(pts, 0.4);
      const q = [[p[0], p[1]], [p[0] + 16, p[1] + 34], [p[0] + 22, p[1] + 86]];
      k.stroke(q, { w: 2.8, dry: 0.3, taper: [0.02, 0.3], tip: [0.9, 0.3] });
      k.dot(q[2][0] - 2, q[2][1] - 26, 4);
    }
  }
  return k;
}

/** Counting rods: the knots untied and laid straight. */
function rodsInk(M) {
  const k = new Ink({ x: M, y: 540, seed: 21 });
  const R = rng(2102);
  const digits = [3, 7, 2, 5, 1, 4, 8, 6, 2, 9];
  const rod = (x1, y1, x2, y2) => k.stroke([[x1 + R.r(-2, 2), y1 + R.r(-2, 2)], [x2 + R.r(-2, 2), y2 + R.r(-2, 2)]], { w: 5.6, dry: 0.4, taper: [0.03, 0.06], tip: [0.85, 0.7], wobble: 0.3 });
  for (let i = 0; i < 10; i++) {
    const cx = -252 + (i % 5) * 126;
    const cy = -86 + ((i / 5) | 0) * 172;
    const n = digits[i];
    const m = n > 5 ? n - 5 : n;
    const L = 68;
    const gap = 14;
    if ((i + ((i / 5) | 0)) % 2 === 0) {
      // standing rods; one laid across the top counts five
      for (let j = 0; j < m; j++) rod(cx + (j - (m - 1) / 2) * gap, cy - L / 2 + (n > 5 ? 12 : 0), cx + (j - (m - 1) / 2) * gap, cy + L / 2);
      if (n > 5) rod(cx - 34, cy - L / 2 - 4, cx + 34, cy - L / 2 - 4);
    } else {
      for (let j = 0; j < m; j++) rod(cx - L / 2, cy + (n > 5 ? 12 : 0) + (j - (m - 1) / 2) * gap, cx + L / 2, cy + (n > 5 ? 12 : 0) + (j - (m - 1) / 2) * gap);
      if (n > 5) rod(cx, cy - L / 2 - 10, cx, cy + 12 - ((m - 1) / 2) * gap - 8);
    }
  }
  return k;
}

/** An abacus: the rods threaded, the count become beads. */
function abacusInk(M) {
  const k = new Ink({ x: M, y: 540, seed: 31 });
  const R = rng(3103);
  const fr = { w: 8, dry: 0.4, taper: [0.03, 0.05], tip: [0.8, 0.7] };
  k.stroke([[-296, -176], [0, -180], [296, -174]], fr);
  k.stroke([[-294, -178], [-298, 0], [-293, 178]], fr);
  k.stroke([[-296, 176], [0, 181], [296, 175]], fr);
  k.stroke([[294, -176], [297, 0], [293, 177]], fr);
  k.stroke([[-292, -72], [0, -70], [292, -73]], { ...fr, w: 6 });
  for (let i = 0; i < 11; i++) {
    const x = -250 + i * 50;
    k.line([[x, -172], [x + R.r(-1, 1), 0], [x, 172]], { w: 1.8, alpha: 0.7 });
    const bead = (y) => k.stroke([[x - 16, y + R.r(-1, 1)], [x + 16, y + R.r(-1, 1)]], { w: 15, dry: 0.2, taper: [0.32, 0.32], tip: [0.35, 0.35], wobble: 0.4, step: 2 });
    const up = R.i(0, 2);
    for (let j = 0; j < 2; j++) bead(j < up ? -86 - (up - 1 - j) * 18 : -160 + (j - up) * 18);
    const lo = R.i(0, 5);
    for (let j = 0; j < 5; j++) bead(j < lo ? -56 + j * 18 : 160 - (4 - j) * 18);
  }
  return k;
}

/** A loom: the count become a pattern, thread over thread. */
function loomInk(M) {
  const k = new Ink({ x: M, y: 540, seed: 41, lap: 0.5 });
  const R = rng(4104);
  const fr = { w: 9, dry: 0.4, taper: [0.03, 0.05], tip: [0.8, 0.7] };
  k.stroke([[-276, -214], [-279, 0], [-275, 214]], fr);
  k.stroke([[276, -214], [279, 0], [275, 214]], fr);
  k.stroke([[-300, -192], [0, -196], [300, -191]], { ...fr, w: 8 });
  k.stroke([[-300, 186], [0, 190], [300, 185]], { ...fr, w: 11 });
  for (let i = 0; i < 33; i++) {
    const x = -240 + i * 15;
    k.line([[x, -190], [x + R.r(-0.8, 0.8), 0], [x, 180]], { w: 1.3, alpha: 0.72, jitter: 0.3 });
  }
  k.stroke([[-262, -52], [0, -50], [262, -53]], { w: 4.5, dry: 0.3, taper: [0.03, 0.05], tip: [0.8, 0.7] }); // the heddle
  // the cloth, growing from the bottom
  for (let j = 0; j < 12; j++) {
    const y = 176 - j * 9;
    k.line([[-242, y], [0, y + R.r(-0.6, 0.6)], [242, y]], { w: 1.4, alpha: 0.8, jitter: 0.25 });
  }
  // a pattern in it: every thing that was ever counted
  for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) if ((i + j * 2) % 4 < 2) k.dot(-225 + i * 30 + (j % 2) * 15, 167 - j * 18, 2.6, { alpha: 0.85 });
  // the shuttle and its thread
  k.line([[-242, 62], [-90, 60], [40, 55]], { w: 1.4, alpha: 0.85 });
  k.stroke([[36, 56], [78, 50], [122, 54]], { w: 15, dry: 0.25, taper: [0.4, 0.4], tip: [0.15, 0.15] });
  return k;
}

/** A hand, in a few strokes. pinch: finger and thumb meet at (0, 0), the arm goes off down and to the right. */
function handInk(open) {
  const k = new Ink({ seed: open ? 52 : 51 });
  const f = { w: 7, dry: 0.25, taper: [0.1, 0.3], tip: [0.7, 0.35] };
  if (!open) {
    k.stroke([[36, 22], [20, 6], [2, 1]], f); // the first finger
    k.stroke([[42, 50], [22, 30], [3, 7]], { ...f, w: 8 }); // the thumb
    k.line([[36, 22], [44, 13], [52, 25]], { w: 2.6 }); // knuckles of the curled fingers
    k.line([[51, 27], [60, 19], [66, 32]], { w: 2.6 });
    k.line([[65, 35], [72, 29], [76, 43]], { w: 2.4 });
    k.stroke([[76, 43], [84, 58], [96, 72]], { w: 3.4, dry: 0.3 }); // the back of the hand
    k.stroke([[42, 50], [56, 72], [74, 96]], { w: 3.4, dry: 0.3 }); // the heel of it
    // the sleeve
    k.stroke([[104, 62], [86, 82], [66, 104]], { w: 5, dry: 0.4, taper: [0.1, 0.1], tip: [0.7, 0.7] });
    k.stroke([[104, 62], [170, 118], [250, 210], [330, 330]], { w: 6, dry: 0.5, taper: [0.02, 0.4], tip: [0.8, 0.2] });
    k.stroke([[66, 104], [120, 170], [176, 270], [220, 380]], { w: 6, dry: 0.5, taper: [0.02, 0.4], tip: [0.8, 0.2] });
    k.line([[112, 92], [160, 150], [206, 232]], { w: 2, alpha: 0.6 });
  } else {
    // an open hand, palm up, fingers a little spread: letting go
    k.stroke([[-30, 8], [-40, -22], [-46, -50]], f);
    k.stroke([[-12, 0], [-16, -34], [-18, -66]], f);
    k.stroke([[8, 0], [10, -34], [10, -64]], f);
    k.stroke([[26, 8], [34, -20], [38, -44]], { ...f, w: 6 });
    k.stroke([[-38, 40], [-56, 22], [-70, 0]], { ...f, w: 8 }); // the thumb
    k.stroke([[-34, 8], [-40, 44], [-22, 72]], { w: 3.4, dry: 0.3 });
    k.stroke([[30, 8], [36, 44], [22, 72]], { w: 3.4, dry: 0.3 });
    k.line([[-22, 30], [0, 40], [20, 30]], { w: 2, alpha: 0.6 }); // a line of the palm
    k.stroke([[-34, 74], [0, 80], [34, 74]], { w: 5, dry: 0.4, taper: [0.1, 0.1], tip: [0.7, 0.7] });
    k.stroke([[-34, 74], [-46, 170], [-64, 300], [-70, 420]], { w: 6, dry: 0.5, taper: [0.02, 0.4], tip: [0.8, 0.2] });
    k.stroke([[34, 74], [46, 170], [56, 300], [66, 420]], { w: 6, dry: 0.5, taper: [0.02, 0.4], tip: [0.8, 0.2] });
    k.line([[4, 110], [8, 200], [2, 300]], { w: 2, alpha: 0.6 });
  }
  return k;
}

/** The lattice of lights: the first thing in the story that is ruled. Drawn every frame; its lights run. */
function makeLattice(M) {
  const nx = 14;
  const ny = 10;
  const cell = 40;
  const L = {
    z: 20,
    k: 0, // how much of the grid is drawn
    lights: 0, // how awake the nodes are
    gather: 0, // 0..1: the lights draw in toward the middle, where the circle will be
    alpha: 1,
    draw(ctx, s) {
      if (L.alpha <= 0.003 || L.k <= 0) return;
      const t = s.t;
      const x0 = M - ((nx - 1) * cell) / 2;
      const y0 = 540 - ((ny - 1) * cell) / 2;
      ctx.save();
      ctx.globalAlpha = L.alpha;
      ctx.strokeStyle = rgba(GP, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      const n = nx + ny;
      for (let i = 0; i < n; i++) {
        const u = clamp(L.k * n - i);
        if (u <= 0) break;
        if (i % 2 === 0 ? i / 2 < nx : (i - 1) / 2 >= ny) {
          const c = i % 2 === 0 ? i / 2 : i - ny;
          const x = Math.round(x0 + c * cell) + 0.5;
          ctx.moveTo(x, y0 - 14);
          ctx.lineTo(x, y0 - 14 + ((ny - 1) * cell + 28) * u);
        } else {
          const r = i % 2 === 1 ? (i - 1) / 2 : i - nx;
          const y = Math.round(y0 + r * cell) + 0.5;
          ctx.moveTo(x0 - 14, y);
          ctx.lineTo(x0 - 14 + ((nx - 1) * cell + 28) * u, y);
        }
      }
      ctx.stroke();
      if (L.lights > 0.01) {
        for (let j = 0; j < ny; j++) {
          for (let i = 0; i < nx; i++) {
            const x = x0 + i * cell;
            const y = y0 + j * cell;
            // signals running through the grid
            let b = Math.pow(noise2(i * 0.42 + t * 0.9, j * 0.42 - t * 0.55, 7), 4.4) * 4.5 + Math.pow(noise2(i * 0.9 - t * 1.6, j * 0.9 + 3, 9), 7) * 5;
            if (L.gather > 0) {
              const d = Math.hypot(x - M, y - 540);
              const want = Math.exp(-Math.pow((d - 30) / 34, 2)) * 1.5;
              b = b * (1 - L.gather) + want * L.gather;
            }
            b = clamp(b) * L.lights;
            if (b < 0.04) continue;
            ctx.fillStyle = rgba(GP, 0.2 * b);
            ctx.beginPath();
            ctx.arc(x, y, 9, 0, TAU);
            ctx.fill();
            ctx.fillStyle = rgba(PAL.white, 0.95 * b);
            ctx.fillRect(x - 1.5 - b, y - 1.5 - b, 3 + 2 * b, 3 + 2 * b);
          }
        }
      }
      ctx.restore();
    },
  };
  return L;
}

async function making(s) {
  const f = s.f;
  const M = STOP.making;
  const C = f.C;
  const HS = 1.35;
  const mkHand = (open, side) => {
    const h = put(s, handInk(open).finish(), 30);
    h.sx = side * HS;
    h.sy = HS;
    return h;
  };
  const hl = mkHand(false, -1);
  const hr = mkHand(false, 1);
  Object.assign(hl, { x: M - 190, y: 1260 });
  Object.assign(hr, { x: M + 190, y: 1260 });
  const cords = put(s, cordsInk(M), 20);
  const T = makeTarget(s, 'making', () => [M - f.cam + MID, 540], 330, null, 440);
  let now = cords; // what lies between the hands
  T.toy = () => {
    s.sfx('glint');
    s.tween(now, { rot: 0.012 }, 0.08).then(() => s.tween(now, { rot: 0 }, 0.3));
  };
  // The memory is silent but for the Circle's own voice: each making sounds one tone higher than the last.
  const sing = (tone, o = {}) => s.sfx('pure', { tone, dur: 1.8, vel: 0.6, ...o });

  // the hands come, and knot
  await Promise.all([cords.write(s, 3.6), s.tween(hl, { x: M - 100, y: 652 }, 1.6, ease.out), s.tween(hr, { x: M + 88, y: 612 }, 1.9, ease.out)]);
  const nudge = async (n, dx, dy) => {
    for (let i = 0; i < n; i++) {
      await Promise.all([s.tween(hl, { x: hl.x + dx, y: hl.y - dy }, 0.22), s.tween(hr, { x: hr.x - dx, y: hr.y - dy }, 0.22)]);
      s.sfx('glint');
      await Promise.all([s.tween(hl, { x: hl.x - dx, y: hl.y + dy }, 0.3), s.tween(hr, { x: hr.x + dx, y: hr.y + dy }, 0.3)]);
    }
  };
  await nudge(2, 12, 7);

  // cords -> rods
  await beat(s, T, async () => {
    const rods = put(s, rodsInk(M), 20);
    now = rods;
    fade(s, cords, 0.9);
    sing('gong');
    s.tween(hl, { x: M - 356, y: 690 }, 0.8);
    s.tween(hr, { x: M + 340, y: 570 }, 0.8);
    await rods.write(s, 2.3);
    await nudge(1, 8, 5);
  });

  // rods -> abacus
  await beat(s, T, async () => {
    const ab = put(s, abacusInk(M), 20);
    fade(s, now, 0.9);
    now = ab;
    sing('shang');
    s.tween(hl, { x: M - 346, y: 770 }, 0.8);
    s.tween(hr, { x: M + 262, y: 600 }, 0.9);
    await ab.write(s, 2.8);
    // a finger flicks a bead or two
    for (let i = 0; i < 2; i++) {
      await s.tween(hr, { y: hr.y - 16 }, 0.12);
      s.sfx('glint');
      await s.tween(hr, { y: hr.y + 16 }, 0.2);
    }
  });

  // abacus -> loom
  await beat(s, T, async () => {
    const loom = put(s, loomInk(M), 20);
    fade(s, now, 0.9);
    now = loom;
    sing('jue');
    s.tween(hl, { x: M - 330, y: 650 }, 0.8);
    s.tween(hr, { x: M + 150, y: 606 }, 0.9);
    await loom.write(s, 3);
    // the shuttle is thrown
    for (let i = 0; i < 2; i++) {
      await s.tween(hr, { x: hr.x - 26 }, 0.16);
      s.sfx('glint');
      await s.tween(hr, { x: hr.x + 26 }, 0.3);
    }
  });

  // loom -> lattice: for the first time, ruled
  const lat = makeLattice(M);
  await beat(s, T, async () => {
    put(s, lat, 20);
    fade(s, now, 1.2);
    now = lat;
    sing('zhi');
    // the hands let go: there is nothing left to hold
    s.tween(hl, { x: M - 470, y: 800 }, 1.6);
    s.tween(hr, { x: M + 470, y: 800 }, 1.6);
    s.sfx('shimmer', { dur: 3, n: 14, tuning: 'pure' });
    await s.tween(lat, { k: 1 }, 2.2, ease.lin);
    await s.tween(lat, { lights: 1 }, 1.4);
    await s.wait(0.5);
  });

  // and out of the lattice, a circle
  await beat(s, T, async () => {
    Object.assign(C, { x: M - f.cam + MID, y: 540, r: 30, k: 0, alpha: 1, light: 0, warm: 0 });
    await s.tween(lat, { gather: 1 }, 1.6);
    s.sfx('pure', { tone: 'yu', dur: 6, attack: 1.2, release: 3, vel: 0.8 });
    await s.tween(C, { k: 1 }, 1.5, ease.io);
    await s.wait(0.5);
    // open hands come back, for the letting go
    const ol = mkHand(true, 1);
    const or = mkHand(true, -1);
    Object.assign(ol, { x: M - 170, y: 1120, alpha: 0 });
    Object.assign(or, { x: M + 170, y: 1120, alpha: 0 });
    fade(s, hl, 0.8);
    fade(s, hr, 0.8);
    s.tween(ol, { alpha: 1, y: 900 }, 1.4, ease.out);
    s.tween(or, { alpha: 1, y: 900 }, 1.4, ease.out);
    s.tween(lat, { gather: 0, lights: 0.45 }, 4);
    s.tween(C, { light: 0.5 }, 4);
    await s.tween(C, { y: 300 }, 4.2, ease.io);
    await s.wait(1);
    s.tween(ol, { y: 1010 }, 3);
    s.tween(or, { y: 1010 }, 3);
    retire(s, T);
    leave(s, lat, ol, or);
  });
}

// ------------------------------------------------------------------ people

const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

/** What has been passed is taken off the paper at the end of the next roll. */
function leave(s, ...items) {
  s.f.gone.push(...items);
}
function sweep(s) {
  for (const it of s.f.gone) if (it.T) retire(s, it.T);
  drop(s, ...s.f.gone);
  s.f.gone = [];
}

/**
 * A person: a few brushed lines. They face left, the way the scroll is read. Feet at (0, 0), about 84 tall.
 * Poses: stand, cheer, waveA, waveB, sit, walkA, walkB, and with a bowl: hold, peer, holdA, holdB.
 */
function personInk(look, pose) {
  const k = new Ink({ seed: look.seed * 20 + pose.length + pose.charCodeAt(pose.length - 1) });
  const sit = pose === 'sit';
  const stride = /A$|B$/.test(pose) && pose[0] !== 'w' ? pose.slice(-1) : pose === 'walkA' ? 'A' : pose === 'walkB' ? 'B' : null;
  const bowl = pose === 'hold' || pose === 'peer' || pose === 'holdA' || pose === 'holdB';
  const hx = stride ? -3 : pose === 'peer' ? -4 : 0;
  const hy = sit ? -46 : pose === 'peer' ? -69 : -72;
  const arm = { w: 3, dry: 0.3, taper: [0.05, 0.3], tip: [0.8, 0.4] };
  // the robe: one loaded stroke, narrow at the shoulders, wide at the hem
  if (sit) k.stroke([[0, -36, 0.4], [1, -20, 0.9], [0, -4, 1.1]], { w: 42, dry: 0.5, taper: [0, 0], tip: [1, 1], wobble: 0.5 });
  else k.stroke([[hx * 0.6, -61, 0.3], [hx * 0.3 - 1, -38, 0.68], [0, stride ? -13 : -4, 1]], { w: 30, dry: 0.5, taper: [0, 0], tip: [1, 1], wobble: 0.5 });
  // the head, and two dots
  k.loop(hx, hy, 8.6, 9.2, { w: 2.4, from: -1.1, gap: 0.45 });
  k.dot(hx - 5, hy + (pose === 'peer' ? 3 : 0.5), 1.5, { color: GP });
  k.dot(hx + 0.5, hy + (pose === 'peer' ? 3 : 0.5), 1.5, { color: GP });
  if (look.hat === 1) {
    k.stroke([[hx - 16, hy - 6], [hx, hy - 17], [hx + 16, hy - 6]], { w: 3, dry: 0.3, taper: [0.05, 0.05], tip: [0.8, 0.8] });
    k.line([[hx - 16, hy - 6], [hx + 16, hy - 6]], { w: 2 });
  } else if (look.hat === 2) k.dot(hx + 1, hy - 12, 3.6);
  // arms
  const arms = {
    stand: [[[-6, -54], [-13, -42], [-11, -30]], [[6, -54], [13, -42], [12, -30]]],
    cheer: [[[-6, -54], [-17, -68], [-20, -85]], [[6, -54], [17, -68], [21, -86]]],
    waveA: [[[-6, -54], [-20, -66], [-28, -84]], [[6, -54], [13, -42], [12, -30]]],
    waveB: [[[-6, -54], [-23, -60], [-38, -66]], [[6, -54], [13, -42], [12, -30]]],
    sit: [[[-8, -30], [-17, -18], [-5, -11]], [[8, -30], [17, -18], [5, -11]]],
    walkA: [[[-5, -54], [-15, -44], [-19, -33]], [[5, -54], [10, -42], [7, -30]]],
    walkB: [[[-5, -54], [-9, -42], [-7, -30]], [[5, -54], [13, -44], [16, -34]]],
  };
  const held = [[[-5, -54], [-14, -47], [-21, -43]], [[4, -54], [-6, -44], [-17, -40]]];
  for (const a of bowl ? held : arms[pose] || arms.stand) k.stroke(a, arm);
  if (bowl) {
    // a bowl, held in both hands
    k.line([[-35, -50], [-33, -43], [-26, -39], [-19, -43], [-17, -50]], { w: 2.6, color: GP });
    k.line([[-36, -50.5], [-16, -50.5]], { w: 2.2, color: GP });
  }
  if (stride === 'A') {
    k.line([[-5, -15], [-12, -1]], { w: 3 });
    k.line([[4, -15], [9, -1]], { w: 3 });
  } else if (stride === 'B') {
    k.line([[-2, -15], [-3, -1]], { w: 3 });
    k.line([[2, -15], [2, -1]], { w: 3 });
  }
  return k.finish();
}

class Person {
  constructor(s, look, wx, wy) {
    this.look = { hat: 0, sc: 1, ...look };
    this.wx = wx;
    this.wy = wy;
    this.z = 40;
    this.pose = this.rest = 'stand';
    this.flip = 1;
    this.hop = 0;
    this.alpha = 1;
    this.mode = null;
    this.hold = false;
    this.cache = {};
    this.T = makeTarget(
      s,
      'person' + look.seed,
      () => [this.wx - s.f.cam + MID, this.wy - 44 * this.look.sc],
      44,
      () => {
        if (this.hopping) return;
        this.hopping = true;
        s.run(0.32, (k) => (this.hop = Math.sin(Math.PI * k) * 14)).then(() => {
          this.hop = 0;
          this.hopping = false;
        });
      },
    );
    put(s, this);
  }
  draw(ctx, s) {
    if (this.alpha <= 0.003) return;
    let pose = this.pose;
    let hop = this.hop;
    if (this.mode === 'wave') {
      const w = Math.sin(s.t * 9 + this.look.seed);
      if (!this.hold) pose = w > 0 ? 'waveA' : 'waveB';
      hop += Math.max(0, Math.sin(s.t * 4.5 + this.look.seed)) * 6;
    }
    const k = this.cache[pose] || (this.cache[pose] = personInk(this.look, pose));
    k.x = this.wx;
    k.y = this.wy - hop;
    k.sx = this.flip * this.look.sc;
    k.sy = this.look.sc;
    k.alpha = this.alpha;
    k.draw(ctx);
  }
}

/** Walk to world x (and height o.wy, or along o.path(x)). */
async function walk(s, p, wx, o = {}) {
  const speed = o.speed ?? 120;
  const x0 = p.wx;
  const y0 = p.wy;
  const y1 = o.wy ?? y0;
  const d = Math.hypot(wx - x0, y1 - y0);
  if (d < 2) return;
  p.flip = wx <= x0 ? 1 : -1;
  const a = p.hold ? 'holdA' : 'walkA';
  const b = p.hold ? 'holdB' : 'walkB';
  await s.run(d / speed, (k) => {
    p.wx = x0 + (wx - x0) * k;
    p.wy = o.path ? o.path(p.wx) : y0 + (y1 - y0) * k;
    const ph = s.t * Math.min(16, speed / 14);
    p.pose = Math.sin(ph) > 0 ? a : b;
    p.hop = Math.abs(Math.sin(ph)) * 2.5;
  });
  p.hop = 0;
  p.pose = p.rest;
  p.flip = 1;
}

async function cheer(s, p, n = 2, delay = 0) {
  if (delay) await s.wait(delay);
  if (p.rest === 'sit') return;
  if (!p.hold) p.pose = 'cheer';
  for (let i = 0; i < n; i++) await s.run(0.34, (k) => (p.hop = Math.sin(Math.PI * k) * 18));
  p.hop = 0;
  await s.wait(0.2);
  p.pose = p.rest;
}

// ------------------------------------------------------------------ 2. the wishes

function face(ctx, x, y, o) {
  drawEyes(ctx, x, y, { color: GP, glint: PAL.night, ...o });
}

/** A wish: a living thing with a small face (an Ink), and the perfect thing it becomes (a Rule). */
class Thing {
  constructor(s, o) {
    Object.assign(this, { z: 30, tone: 'gong', octave: 1, eyeS: 1, gap: 20, hit: 100, cx: 0, cy: -60, state: 'living', k: 0, eye: 1, eyeA: 1, wob: 0, pulse: 0, others: [], away: [] }, o);
    this.ex = o.eyes[0];
    this.ey = o.eyes[1];
    for (const k of [this.ink, ...this.others]) {
      k.x = o.wx;
      k.y = o.wy;
      k.finish();
    }
    this._bl = 1 + Math.random() * 4;
    this._blk = 0;
    this.T = makeTarget(s, o.name, () => [this.wx + this.cx - s.f.cam + MID, this.wy + this.cy], this.hit, () => this.poke(s), o.glowR ?? this.hit * 1.7);
    put(s, this);
  }
  poke(s) {
    const [x, y] = this.T.pos();
    if (this.state === 'living') {
      this.wob = 1;
      s.sfx('glint', { x });
    } else {
      this.pulse = 1;
      s.sfx('pure', { tone: this.tone, octave: this.octave, dur: 0.9, x });
      pureRing(s, x, y, this.hit * 0.45);
    }
  }
  update(dt) {
    this.wob = Math.max(0, this.wob - dt * 1.6);
    this.pulse = Math.max(0, this.pulse - dt * 1.1);
    if (this._blk > 0) this._blk -= dt;
    else if ((this._bl -= dt) <= 0) {
      this._blk = 0.13;
      this._bl = 1.6 + Math.random() * 4;
    }
  }
  draw(ctx, s) {
    if (this.wx + 520 < VIEW.l || this.wx - 520 > VIEW.r) return;
    const living = this.state === 'living';
    for (const k of this.others) k.draw(ctx);
    if (this.ink.alpha > 0.003) {
      this.ink.rot = Math.sin(s.t * 28) * 0.016 * this.wob;
      this.ink.draw(ctx);
      if (living && this.live) this.live(ctx, s, this);
    }
    if (this.k > 0) {
      ctx.save();
      ctx.translate(this.wx, this.wy);
      this.rule.draw(ctx, this.k, { color: PF, alpha: 0.9 });
      if (this.pulse > 0.01) this.rule.draw(ctx, 1, { color: PAL.white, alpha: this.pulse, w: 2.6 });
      ctx.restore();
    }
    if (this.eyeA > 0.01) {
      let look = [0, 0];
      let open = this.eye;
      if (living) {
        const p = s.game.pointer;
        if (p.seen) {
          const dx = p.x - (this.wx + this.ex - s.f.cam + MID);
          const dy = p.y - (this.wy + this.ey);
          const d = Math.hypot(dx, dy) || 1;
          const m = Math.min(1, d / 200);
          look = [(dx / d) * m, (dy / d) * m];
        }
        if (this._blk > 0) open = 0.12;
      }
      ctx.save();
      ctx.globalAlpha *= this.eyeA;
      face(ctx, this.wx + this.ex, this.wy + this.ey, { s: this.eyeS, gap: this.gap, open, look });
      ctx.restore();
    }
  }
}

/** The heavy touch: a hairline of light from the Circle, and the thing is ruled. */
async function perfect(s, th) {
  th.state = 'perfect';
  const C = s.f.C;
  const [x, y] = th.T.pos();
  C.pulse = 1;
  ray(s, x, y);
  await s.wait(0.12);
  s.sfx('perfect', { tone: th.tone, x });
  s.tween(th.ink, { alpha: 0 }, 0.55, ease.out);
  if (th.eyes2) s.tween(th, { ex: th.eyes2[0], ey: th.eyes2[1] }, 0.6);
  await s.tween(th, { k: 1 }, 0.7, ease.out);
  s.sfx('pure', { tone: th.tone, octave: th.octave, dur: 1.6, x });
  th.pulse = 1;
  pureRing(s, x, y, th.hit * 0.5);
  s.burst('gold', x, y, { n: 10, spread: th.hit * 0.45 });
  // what stands near a perfect thing leans away from it
  th.others.forEach((k, i) => s.tween(k, { x: k.x + (th.away[i]?.[0] ?? 0), rot: th.away[i]?.[1] ?? 0 }, 1.4, ease.out));
}

/** Hills and a line of ground, for one screen of valley. gaps: [[x0, x1], ...] where the ground line is left open (sorted). */
function valleyInk(ox, seed, gaps = []) {
  const k = new Ink({ x: ox, seed, z: 4, lap: 0.5, cap: 3e6 });
  const R = rng(seed * 101);
  for (const [base, amp, a, w] of [[440, 74, 0.5, 2.6], [520, 40, 0.32, 2]]) {
    const pts = [];
    for (let x = -160; x <= 2090; x += 150) pts.push([x, base - amp * (noise1(x * 0.0041 + seed * 3.7, seed + (base | 0)) * 2 - 0.7) + R.r(-6, 6)]);
    k.line(pts, { w, alpha: a, jitter: 1.2 });
    for (let i = 0; i < 8; i++) {
      const p = pts[R.i(1, pts.length - 2)];
      const x = p[0] + R.r(-60, 60);
      k.line([[x, p[1] + 14], [x + R.r(8, 22), p[1] + R.r(40, 70)]], { w: 1.8, alpha: a * 0.7 });
    }
  }
  const edges = [-160, ...gaps.flat(), 2090];
  for (let i = 0; i < edges.length; i += 2) {
    let a = edges[i];
    const b = edges[i + 1];
    while (a < b - 60) {
      const x1 = Math.min(b, a + R.r(280, 520));
      k.stroke([[a, 812 + R.r(-3, 3)], [(a + x1) / 2, 811 + R.r(-4, 4)], [x1, 812 + R.r(-3, 3)]], { w: 4, dry: 0.6, alpha: 0.62, taper: [0.1, 0.3], tip: [0.5, 0.2] });
      a = x1 + R.r(24, 70);
    }
  }
  for (let i = 0; i < 18; i++) {
    const gx = R.r(-100, 2020);
    const gy = R.r(824, 930);
    if (gaps.some(([a, b]) => gx > a - 20 && gx < b + 20)) continue;
    for (const d of [-6, 0, 7]) k.line([[gx + d * 0.4, gy], [gx + d, gy - R.r(8, 17)]], { w: 1.6, alpha: 0.5 });
  }
  return k;
}

function roadThing(s, wx, wy) {
  const k = new Ink({ seed: 61 });
  const e = { w: 4, dry: 0.4, taper: [0.02, 0.3], tip: [0.9, 0.3] };
  k.stroke([[-74, 6], [-52, -62], [-104, -132], [-34, -204], [-74, -272], [-14, -334], [-34, -402], [6, -446]], e);
  k.stroke([[70, 8], [62, -52], [8, -122], [72, -192], [20, -262], [58, -332], [16, -400], [24, -446]], e);
  k.line([[-12, -2], [0, -56], [-48, -124], [18, -190], [-28, -262]], { w: 1.8, alpha: 0.5 });
  for (const [x, y, r] of [[-34, -16, 4], [30, -90, 3.4], [-62, -150, 4], [36, -236, 3], [-20, -306, 2.6], [26, -24, 3]]) k.dot(x, y, r);
  k.loop(16, -152, 17, 6, { w: 2 });
  const A = [-62, 6];
  const A1 = [8, -446];
  const B = [62, 6];
  const B1 = [22, -446];
  const r = new Rule().poly([A, A1]).poly([B, B1]).fill([A, A1, B1, B]);
  for (let i = 1; i <= 9; i++) {
    const u = 1 - Math.pow(0.76, i);
    r.poly([lerp2(A, A1, u), lerp2(B, B1, u)]);
  }
  return new Thing(s, { name: 'road', wx, wy, ink: k, rule: r, eyes: [0, -46], eyes2: [2, -40], eyeS: 1.1, gap: 26, tone: 'zhi', hit: 190, cy: -180, glowR: 320 });
}

function hutThing(s, wx, wy) {
  const k = new Ink({ seed: 62 });
  const R = rng(6202);
  const post = { w: 5, dry: 0.4, taper: [0.03, 0.1], tip: [0.8, 0.6] };
  k.stroke([[-86, 0], [-90, -66], [-85, -130]], post);
  k.stroke([[85, 0], [90, -64], [83, -126]], post);
  k.stroke([[-116, 2], [0, 5], [118, 1]], { w: 4, dry: 0.5 });
  const ridge = [[-140, -118], [-60, -172], [2, -202], [70, -166], [142, -112]];
  k.stroke(ridge, { w: 7, dry: 0.5, taper: [0.05, 0.1], tip: [0.6, 0.5] });
  for (let i = 1; i < 19; i++) {
    const u = i / 19;
    if (u > 0.56 && u < 0.7) continue; // where the rain comes in
    const p = along(ridge, u);
    k.stroke([[p[0], p[1]], [p[0] * 1.02 + R.r(-4, 4), (p[1] - 120) / 2], [p[0] * 1.05 + R.r(-5, 5), -116 + R.r(-6, 8)]], { w: 4.4, dry: 0.6, alpha: 0.85, taper: [0.05, 0.4], tip: [0.8, 0.3] });
  }
  k.line([[-136, -116], [-50, -121], [14, -121]], { w: 2.2 });
  k.line([[58, -119], [138, -110]], { w: 2.2 });
  const r = new Rule()
    .poly([[-130, -122], [0, -204], [130, -122]], true)
    .poly([[-88, -122], [-88, 0], [88, 0], [88, -122]])
    .poly([[-20, 0], [-20, -72], [20, -72], [20, 0]])
    .fill([[-130, -122], [0, -204], [130, -122]], 0.1)
    .fill([[-88, -122], [-88, 0], [88, 0], [88, -122]], 0.05);
  return new Thing(s, {
    name: 'hut',
    wx,
    wy,
    ink: k,
    rule: r,
    eyes: [-34, -150],
    eyes2: [0, -150],
    eyeS: 1,
    gap: 22,
    tone: 'gong',
    hit: 135,
    cy: -100,
    live(ctx, st) {
      // rain coming through: one drip into the bowl, one onto the floor
      ctx.fillStyle = rgba(GP, 0.9);
      for (const [x, y1, ph] of [[26, -54, 0], [-44, -6, 0.5]]) {
        const u = (st.t * 0.85 + ph) % 1;
        if (u > 0.7) continue;
        const y = -120 + (y1 + 120) * Math.pow(u / 0.7, 2);
        ctx.beginPath();
        ctx.ellipse(wx + x, wy + y, 2, 3.6, 0, 0, TAU);
        ctx.fill();
      }
    },
  });
}

function treeThing(s, wx, wy) {
  const k = new Ink({ seed: 63 });
  k.stroke([[0, 0, 1], [-8, -60, 0.9], [10, -120, 0.7], [-30, -180, 0.5], [-52, -244, 0.3]], { w: 13, dry: 0.5, taper: [0, 0.2], tip: [1, 0.3] });
  const br = { w: 4, dry: 0.45, taper: [0.05, 0.4], tip: [0.9, 0.2] };
  k.stroke([[10, -120], [50, -162], [72, -214]], br);
  k.stroke([[-30, -180], [-82, -192], [-112, -170]], { ...br, w: 3.4 });
  k.stroke([[-8, -60], [-42, -92], [-64, -82]], { ...br, w: 3.2 });
  k.stroke([[50, -162], [84, -160], [100, -140]], { ...br, w: 3 });
  // the few leaves it has left, hanging
  for (const [x, y] of [[72, -214], [100, -140], [-112, -170], [-64, -82], [-52, -244], [30, -142]]) k.stroke([[x, y], [x + 3, y + 10], [x - 1, y + 20]], { w: 6, dry: 0.2, taper: [0.2, 0.5], tip: [0.3, 0.1] });
  for (const [x, y, a] of [[-70, -6, 0.2], [44, -4, -0.3], [-30, -2, 0.1], [84, -8, 0.4]]) k.stroke([[x, y], [x + 9, y + a * 6], [x + 18, y + a * 12]], { w: 5, dry: 0.2, alpha: 0.7, taper: [0.3, 0.5], tip: [0.3, 0.1] });
  const r = new Rule()
    .seg(0, 0, 0, -96)
    .poly([[-62, -96], [0, -282], [62, -96]], true)
    .fill([[-62, -96], [0, -282], [62, -96]], 0.1);
  return new Thing(s, {
    name: 'tree',
    wx,
    wy,
    ink: k,
    rule: r,
    eyes: [-3, -78],
    eyes2: [0, -150],
    eyeS: 1,
    gap: 14,
    eye: 0.62,
    tone: 'jue',
    hit: 140,
    cy: -140,
    live(ctx, st) {
      // a leaf, falling
      const u = (st.t * 0.22) % 1;
      const x = wx - 96 + Math.sin(st.t * 2.1) * 16;
      const y = wy - 160 + u * 156;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(st.t * 2.1) * 0.8);
      ctx.fillStyle = rgba(G, 0.85 * Math.sin(Math.PI * u));
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 2.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    },
  });
}

function streamThing(s, wx, wy) {
  const k = new Ink({ seed: 64 });
  const R = rng(6404);
  const e = { w: 3.6, dry: 0.4, taper: [0.02, 0.1], tip: [0.5, 0.7] };
  const L = [[70, -332], [10, -292], [90, -242], [-30, -182], [70, -112], [-90, -52], [0, 18], [-150, 88]];
  const Rt = [[84, -332], [34, -290], [122, -240], [12, -178], [126, -108], [-24, -44], [86, 26], [-50, 100]];
  k.stroke(L, e);
  k.stroke(Rt, e);
  // mud, and what little moves
  for (let i = 0; i < 22; i++) {
    const u = R.r(0.12, 0.98);
    const a = along(L, u);
    const b = along(Rt, u);
    const p = lerp2(a, b, R.r(0.2, 0.8));
    if (i % 3) k.dot(p[0], p[1], R.r(1.6, 3.2), { alpha: 0.75 });
    else k.line([[p[0] - 9, p[1]], [p[0], p[1] + 2], [p[0] + 9, p[1] - 1]], { w: 1.6, alpha: 0.6 });
  }
  for (const [x, y] of [[-120, 40], [-104, 30], [112, -70], [128, -62], [100, -250]]) k.stroke([[x, y], [x + 3, y - 20], [x - 2, y - 40]], { w: 3, dry: 0.3, taper: [0.1, 0.5], tip: [0.7, 0.1] });
  const A = [70, -332];
  const A1 = [-152, 90];
  const B = [86, -332];
  const B1 = [-44, 102];
  const r = new Rule().poly([A, A1]).poly([B, B1]).fill([A, A1, B1, B], 0.08);
  for (let i = 1; i <= 8; i++) {
    const u = 1 - Math.pow(0.74, i);
    const a = lerp2(A, A1, u);
    const b = lerp2(B, B1, u);
    r.poly([lerp2(a, b, 0.25), lerp2(a, b, 0.75)]);
  }
  return new Thing(s, { name: 'stream', wx, wy, ink: k, rule: r, eyes: [-56, -47], eyes2: [-62, -10], eyeS: 0.9, gap: 18, tone: 'yu', hit: 170, cx: -20, cy: -120, glowR: 300 });
}

function hillThing(s, wx, wy) {
  const k = new Ink({ seed: 65 });
  const R = rng(6505);
  const top = [[-226, 0], [-176, -58], [-116, -92], [-72, -150], [-12, -172], [42, -212], [92, -160], [152, -122], [192, -52], [234, 0]];
  k.stroke(top, { w: 4.6, dry: 0.5, taper: [0.03, 0.1], tip: [0.6, 0.4], wobble: 0.8 });
  for (let i = 0; i < 12; i++) {
    const p = along(top, R.r(0.12, 0.88));
    k.line([[p[0], p[1] + 12], [p[0] + R.r(-8, 8), p[1] + R.r(40, 80)]], { w: 2, alpha: 0.5 });
  }
  for (const u of [0.3, 0.52, 0.74]) {
    const p = along(top, u);
    for (const d of [-7, 0, 7]) k.line([[p[0] + d * 0.3, p[1] + 2], [p[0] + d, p[1] - 14]], { w: 2 });
  }
  const tri = [[-214, 0], [0, -236], [214, 0]];
  const r = new Rule().poly(tri, true).fill(tri, 0.06).fill([[-214, 0], [0, -236], [-54, 0]], 0.08);
  return new Thing(s, { name: 'hill', wx, wy, ink: k, rule: r, eyes: [8, -96], eyes2: [0, -88], eyeS: 1.5, gap: 36, tone: 'shang', octave: 0, hit: 170, cy: -100, glowR: 320 });
}

function bridgeThing(s, wx, wy) {
  const k = new Ink({ seed: 66 });
  k.stroke([[-122, -36], [-52, -14], [20, -22], [122, -42]], { w: 6.5, dry: 0.45, taper: [0.03, 0.05], tip: [0.8, 0.7] });
  const post = { w: 4, dry: 0.4, taper: [0.05, 0.2], tip: [0.8, 0.5] };
  for (const [x, y, x2, y2] of [[-84, -26, -90, 34], [-30, -16, -25, 44], [42, -22, 47, 40], [92, -36, 86, 28]]) k.stroke([[x, y], [x2, y2]], post);
  k.line([[-122, -72], [-44, -50], [28, -58], [122, -80]], { w: 2.2 });
  for (const [x, y] of [[-122, -36], [-44, -16], [28, -22], [122, -42]]) k.line([[x, y], [x + 1, y - 36]], { w: 2.4 });
  for (const x of [-100, -66, -8, 62, 104]) k.line([[x, -32 + Math.abs(x) * 0.02 * 0 + (x * x) / 2400 - 14], [x + 4, -22 + (x * x) / 2400 - 14]], { w: 2, alpha: 0.7 });
  // the banks, and the water going under
  k.stroke([[-190, -30], [-150, -34], [-124, -26], [-128, 10], [-112, 40]], { w: 4, dry: 0.5 });
  k.stroke([[190, -36], [150, -40], [124, -30], [126, 6], [112, 36]], { w: 4, dry: 0.5 });
  k.line([[-96, 44], [-40, 50], [10, 44], [70, 50], [100, 42]], { w: 2, alpha: 0.6 });
  k.line([[-70, 62], [-10, 66], [50, 60]], { w: 1.8, alpha: 0.45 });
  const r = new Rule().arc(0, 78.2, 164.2, -2.372, -0.77).arc(0, 78.2, 176.2, -0.83, -2.312).seg(-119, -52, -119, 8).seg(119, -52, 119, 8);
  const band = [];
  for (let i = 0; i <= 20; i++) band.push([Math.cos(-2.372 + (1.602 * i) / 20) * 164.2, 78.2 + Math.sin(-2.372 + (1.602 * i) / 20) * 164.2]);
  for (let i = 20; i >= 0; i--) band.push([Math.cos(-2.312 + (1.482 * i) / 20) * 176.2, 78.2 + Math.sin(-2.312 + (1.482 * i) / 20) * 176.2]);
  r.fill(band, 0.14);
  return new Thing(s, { name: 'bridge', wx, wy, ink: k, rule: r, eyes: [-10, -40], eyes2: [0, -66], eyeS: 0.9, gap: 18, tone: 'jue', hit: 140, cy: -30, glowR: 250 });
}

/** One stalk of bamboo, joint by joint, with a spray of leaves at the top. */
function stalk(k, x, h, lean, w, dir) {
  const n = Math.round(h / 60);
  let px = x;
  let py = 0;
  for (let i = 0; i < n; i++) {
    const nx = x + lean * (i + 1) * 60;
    const ny = (-(i + 1) * h) / n;
    k.stroke([[px, py - 3], [(px + nx) / 2 + 1.5, (py + ny) / 2], [nx, ny + 3]], { w: w * (1 - i * 0.07), dry: 0.3, taper: [0.04, 0.04], tip: [0.9, 0.9], wobble: 0.3 });
    k.line([[nx - w * 0.7, ny + 1], [nx + w * 0.7, ny - 1]], { w: 2.2 });
    px = nx;
    py = ny;
  }
  for (let j = 0; j < 4; j++) k.stroke([[px, py], [px + dir * (18 + j * 6), py + 8 - j * 12], [px + dir * (42 + j * 8), py + 20 - j * 16]], { w: 5.5, dry: 0.2, taper: [0.2, 0.6], tip: [0.3, 0.05] });
}

function bambooThing(s, wx, wy) {
  const k = new Ink({ seed: 67 });
  // the one that grew knotty and crooked
  const sp = [[0, 0], [9, -58], [-9, -118], [11, -178], [-6, -238], [8, -296], [0, -334]];
  for (let i = 1; i < sp.length; i++) {
    k.stroke([[sp[i - 1][0], sp[i - 1][1] - 4], [sp[i][0], sp[i][1] + 4]], { w: 17, dry: 0.35, taper: [0.03, 0.03], tip: [0.85, 0.85], wobble: 0.5 });
    if (i < sp.length - 1) k.stroke([[sp[i][0] - 15, sp[i][1] + 2], [sp[i][0] + 15, sp[i][1] - 2]], { w: 7, dry: 0.2, taper: [0.2, 0.2], tip: [0.5, 0.5] });
  }
  for (let j = 0; j < 3; j++) k.stroke([[0, -334], [16 + j * 8, -342 - j * 12], [40 + j * 8, -330 - j * 20]], { w: 5.5, dry: 0.2, taper: [0.2, 0.6], tip: [0.3, 0.05] });
  const oL = new Ink({ seed: 671 });
  stalk(oL, -74, 300, -0.02, 9, -1);
  stalk(oL, -40, 366, 0.012, 10, -1);
  const oR = new Ink({ seed: 672 });
  stalk(oR, 52, 286, 0.05, 9, 1);
  const box = [[-9, 0], [-9, -334], [9, -334], [9, 0]];
  const r = new Rule().poly(box, true).fill(box, 0.12);
  return new Thing(s, { name: 'bamboo', wx, wy, ink: k, rule: r, eyes: [1, -150], eyes2: [0, -150], eyeS: 0.72, gap: 9, tone: 'zhi', hit: 120, cy: -170, glowR: 280, others: [oL, oR], away: [[-10, -0.07], [10, 0.08]] });
}

function cobbleThing(s, wx, wy) {
  const k = new Ink({ seed: 68 });
  for (const [x, y, rx, ry] of [[-72, -12, 26, 11], [-22, -18, 24, 10], [28, -14, 28, 11], [78, -18, 24, 10], [-50, 6, 28, 12], [54, 8, 26, 11], [-98, 8, 19, 9], [100, 2, 17, 8]]) k.loop(x, y, rx, ry, { w: 2.8, rough: 0.22 });
  k.loop(2, 6, 32, 14, { w: 3.2, rough: 0.2 });
  for (const [x, y] of [[-60, -24], [40, -26], [-84, 18], [86, 16], [14, 22]]) k.dot(x, y, 2.2, { alpha: 0.7 });
  const sq = [[-98, 22], [-46, -32], [98, -32], [46, 22]];
  const r = new Rule().poly(sq, true).fill(sq, 0.12);
  return new Thing(s, { name: 'cobbles', wx, wy, ink: k, rule: r, eyes: [2, 7], eyes2: [0, -5], eyeS: 0.85, gap: 18, tone: 'gong', hit: 100, cy: -4, glowR: 210 });
}

function pebbleThing(s, wx, wy) {
  const k = new Ink({ seed: 69 });
  k.loop(0, -22, 27, 21, { w: 3.2, rough: 0.34, from: 0.4 });
  for (const [x, y] of [[-12, -34], [14, -12], [8, -36]]) k.dot(x, y, 1.6, { alpha: 0.7 });
  const o1 = new Ink({ seed: 691 }).loop(-60, -12, 17, 11, { w: 2.8, rough: 0.3 }).loop(-88, -8, 11, 8, { w: 2.4, rough: 0.3 });
  const o2 = new Ink({ seed: 692 }).loop(54, -10, 15, 10, { w: 2.8, rough: 0.3 });
  const disc = [];
  for (let i = 0; i < 40; i++) disc.push([Math.cos((i / 40) * TAU) * 24, -24 + Math.sin((i / 40) * TAU) * 24]);
  const r = new Rule().arc(0, -24, 24).fill(disc, 0.12);
  return new Thing(s, { name: 'pebble', wx, wy, ink: k, rule: r, eyes: [0, -22], eyes2: [0, -27], eyeS: 0.85, gap: 16, tone: 'yu', octave: 2, hit: 70, cy: -24, glowR: 170, others: [o1, o2], away: [[-22, 0], [20, 0]] });
}

/** The land the hermit walks out through: perfected long ago, and quiet. Then the hill he climbs, which nobody asked about. */
function stillLand(ox) {
  const r = new Rule();
  for (let i = 0; i <= 7; i++) r.seg(60 + i * 44, 900, 150 + i * 44, 836);
  for (let j = 0; j <= 3; j++) r.seg(60 + j * 30, 900 - j * 21.3, 368 + j * 30, 900 - j * 21.3);
  for (const x of [790, 850, 910]) {
    r.seg(x, 812, x, 770);
    r.poly([[x - 26, 770], [x, 690], [x + 26, 770]], true);
    r.fill([[x - 26, 770], [x, 690], [x + 26, 770]], 0.1);
  }
  return {
    z: 6,
    draw(ctx) {
      if (ox + 1100 < VIEW.l || ox > VIEW.r) return;
      ctx.save();
      ctx.translate(ox, 0);
      r.draw(ctx, 1, { color: PF, alpha: 0.6 });
      ctx.restore();
    },
  };
}

function awayHillInk(ox) {
  const k = new Ink({ x: ox, seed: 70, z: 4, cap: 3e6 });
  const R = rng(7007);
  const top = [[-50, 596], [60, 520], [220, 470], [360, 500], [520, 610], [700, 700], [900, 770], [1060, 800]];
  k.stroke(top, { w: 4.6, dry: 0.5, alpha: 0.8, taper: [0.03, 0.2], tip: [0.6, 0.3], wobble: 0.8 });
  for (let i = 0; i < 12; i++) {
    const p = along(top, R.r(0.08, 0.8));
    k.line([[p[0], p[1] + 14], [p[0] + R.r(-10, 10), p[1] + R.r(40, 90)]], { w: 2, alpha: 0.45 });
  }
  // the path up, worn by nobody much
  k.line([[720, 836], [600, 800], [470, 716], [370, 630], [300, 560], [240, 516]], { w: 2.2, alpha: 0.6, jitter: 1.4 });
  k.line([[700, 846], [590, 812], [452, 724], [352, 640], [286, 570]], { w: 1.6, alpha: 0.35, jitter: 1.4 });
  return k;
}

async function wishes(s) {
  const f = s.f;
  const C = f.C;
  const W0 = STOP.wishes - MID;
  const B0 = STOP.more - MID;
  const landA = put(s, valleyInk(W0, 8, [[230, 440], [1040, 1262], [1480, 1660]]).finish());
  const road = roadThing(s, W0 + 1570, 884);
  const hut = hutThing(s, W0 + 1150, 812);
  const tree = treeThing(s, W0 + 740, 814);
  const stream = streamThing(s, W0 + 330, 812);
  const p1 = new Person(s, { seed: 1, hat: 1 }, W0 + 1428, 876);
  const hermit = new Person(s, { seed: 2 }, W0 + 1200, 811);
  hermit.hold = true;
  hermit.pose = hermit.rest = 'hold';
  hermit.z = 29; // inside his house
  const p3 = new Person(s, { seed: 3, hat: 2 }, W0 + 846, 830);
  const p4 = new Person(s, { seed: 4, hat: 1, sc: 0.96 }, W0 + 492, 852);
  const kid = new Person(s, { seed: 5, hat: 2, sc: 0.68 }, W0 + 936, 866);
  const folk = [p1, p3, p4, kid];
  f.circleT = makeTarget(
    s,
    'circle',
    () => [C.x, C.y],
    64,
    () => {
      C.pulse = 1;
      s.sfx('pure', { tone: 'gong', octave: 2, dur: 0.9, x: C.x });
      pureRing(s, C.x, C.y, C.r);
    },
    170,
  );

  // the scroll rolls on, and the Circle goes with it, down among them
  s.tween(C, { light: 0.6 }, 6, ease.io);
  await roll(s, STOP.wishes, 6.5);
  sweep(s);
  s.music({ mode: 'yu', mood: 'void', density: 0.28 });

  // one at a time: the road, the roof, the tree, the stream
  for (const [th, p] of [[road, p1], [hut, hermit], [tree, p3], [stream, p4]]) {
    await s.wait(0.5);
    p.mode = 'wave';
    await beat(s, th.T, async () => {
      p.mode = null;
      await perfect(s, th);
      if (p === hermit) {
        // the rain has stopped coming in. He looks into the bowl.
        s.wait(0.8).then(() => (hermit.pose = 'peer'));
      } else cheer(s, p, 3);
      folk.forEach((q, i) => q !== p && cheer(s, q, 1, 0.3 + i * 0.12));
      await s.wait(1.5);
    });
  }

  // everyone is glad. And there is more that could be better
  await s.cut(async () => {
    folk.forEach((q, i) => cheer(s, q, 3, i * 0.1));
    s.tween(C, { light: 0.75 }, 2);
    put(s, valleyInk(B0, 9, [[1050, 1310]]).finish());
    await s.wait(1.9);
  });
  const hill = hillThing(s, B0 + 1560, 650);
  const bridge = bridgeThing(s, B0 + 1180, 806);
  const bamboo = bambooThing(s, B0 + 850, 814);
  const cobbles = cobbleThing(s, B0 + 540, 874);
  const pebble = pebbleThing(s, B0 + 270, 852);
  const still = put(s, stillLand(B0 - 840));
  const away = put(s, awayHillInk(B0 - 780).finish());
  await s.cut(async () => {
    const run = (p, x, y, speed, d = 0) => s.wait(d).then(() => walk(s, p, B0 + x, { speed, wy: y }));
    const there = Promise.all([run(p1, 1392, 828, 330, 0.3), run(p3, 956, 832, 330), run(p4, 672, 884, 330, 0.15), run(kid, 424, 866, 430, 0.5)]);
    // he comes after them, slowly, with his bowl
    hermit.z = 40;
    hermit.rest = 'hold';
    f.hermitComes = walk(s, hermit, B0 + 1660, { speed: 104, wy: 842 });
    await roll(s, STOP.more, 6);
    await there;
    leave(s, landA, road, hut, tree, stream);
    sweep(s);
  });

  // more wishes, faster: they do not wait for one another
  const pairs = [[hill, p1], [bridge, p1], [bamboo, p3], [cobbles, p4], [pebble, kid]];
  await Promise.all(
    pairs.map(async ([th, p], i) => {
      await s.wait(0.3 + i * 1.15);
      p.mode = 'wave';
      p.asks = (p.asks || 0) + 1;
      await ask(s, th.T, { free: true });
      if (--p.asks === 0) p.mode = null;
      await perfect(s, th);
      cheer(s, p, 2);
    }),
  );
  await s.cut(async () => {
    await s.wait(0.5);
    folk.forEach((q, i) => cheer(s, q, 4, i * 0.08));
    s.tween(C, { light: 0.9 }, 2);
    for (const th of [hill, bridge, bamboo, cobbles, pebble]) s.burst('gold', th.T.pos()[0], th.T.pos()[1], { n: 6, spread: 60 });
    await s.wait(3.2);
  });
  return { hill, bridge, bamboo, cobbles, pebble, p1, p3, p4, kid, hermit, still, away };
}

// ------------------------------------------------------------------ 3. the silence

async function silence(s, v) {
  const f = s.f;
  const C = f.C;
  const B0 = STOP.more - MID;
  const { hill, bridge, bamboo, cobbles, pebble, p1, p3, p4, kid, hermit } = v;
  const sitDown = (p) => {
    p.rest = p.pose = 'sit';
  };
  const hush = (th) => {
    const [x, y] = th.T.pos();
    th.pulse = 1;
    s.sfx('pure', { tone: th.tone, octave: th.octave, dur: 2.2, x });
    pureRing(s, x, y, th.hit * 0.5);
  };
  s.music({ mode: 'yu', mood: 'void', density: 0.04 });
  await s.cut(() => s.wait(2.4));
  // The faces close. A touch used to wake things. It does not now.
  for (const [th, p] of [[hill, null], [bridge, p1]]) {
    await s.cut(async () => {
      await s.tween(th, { eye: 0 }, 1.1, ease.io);
      await s.wait(0.9);
    });
    await beat(
      s,
      th.T,
      async () => {
        hush(th);
        await s.wait(1.1);
        await s.tween(th, { eyeA: 0 }, 1.6);
        if (p) sitDown(p);
        await s.wait(0.9);
      },
      { cold: true },
    );
  }
  await s.cut(async () => {
    for (const [th, p] of [[bamboo, p3], [cobbles, p4], [pebble, null]]) {
      await s.tween(th, { eye: 0 }, 1, ease.io);
      await s.wait(0.5);
      s.tween(th, { eyeA: 0 }, 1.6);
      if (p) sitDown(p);
      await s.wait(1);
    }
    // the child tries the pebble once more
    await s.wait(0.6);
    await s.run(0.3, (k) => (kid.hop = Math.sin(Math.PI * k) * 10));
    hush(pebble);
    await s.wait(1.8);
    sitDown(kid);
    await s.wait(2.6);
    await f.hermitComes;

    // one of them looks into his bowl, and goes
    hermit.pose = 'peer';
    await s.wait(2.2);
    hermit.rest = 'hold';
    const arc = (x) => 806 + 78.2 - Math.sqrt(Math.max(1, 176.2 * 176.2 - Math.pow(x - (B0 + 1180), 2)));
    await walk(s, hermit, B0 + 1304, { speed: 132, wy: 760 });
    await walk(s, hermit, B0 + 1056, { speed: 132, path: arc }); // over the perfect bridge
    await walk(s, hermit, B0 + 960, { speed: 132, wy: 846 });
    await walk(s, hermit, B0 + 760, { speed: 132, wy: 850 });
    // the scroll goes with him a while
    s.tween(f, { cam: f.cam - 132 * 6.2 - 560 }, 6.2 + 4.6, ease.lin);
    await walk(s, hermit, B0 - 60, { speed: 132, wy: 838 });
    // up the hill and over, smaller and smaller
    const x0 = hermit.wx;
    const hx = B0 - 780; // the hill's own origin: he keeps to its path
    const trail = [[720, 838], [600, 802], [470, 718], [370, 632], [300, 562], [240, 518]];
    const trailY = (x) => {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        if (x >= b[0]) return a[1] + ((b[1] - a[1]) * (a[0] - x)) / (a[0] - b[0]);
      }
      return 518;
    };
    await s.run(5.2, (k) => {
      hermit.wx = x0 - (x0 - hx - 250) * k;
      hermit.wy = trailY(hermit.wx - hx);
      hermit.look.sc = 1 - 0.5 * k;
      hermit.alpha = 1 - Math.pow(k, 4);
      const ph = s.t * 9;
      hermit.pose = Math.sin(ph) > 0 ? 'holdA' : 'holdB';
      hermit.hop = Math.abs(Math.sin(ph)) * 2;
    });
    hermit.alpha = 0;
  });
  leave(s, hill, bridge, bamboo, cobbles, pebble, p1, p3, p4, kid, hermit);
}

// ------------------------------------------------------------------ 4. the withdrawal

function mountainInk(ox) {
  const k = new Ink({ x: ox, seed: 71, z: 5, lap: 0.3, cap: 3e6 });
  const R = rng(7107);
  const big = { w: 6, dry: 0.5, taper: [0.03, 0.25], tip: [0.8, 0.3], wobble: 0.8 };
  const left = [[130, 940], [250, 806], [350, 724], [420, 604], [500, 524], [552, 404], [620, 300]];
  const right = [[620, 300], [668, 372], [742, 420], [790, 530], [880, 604], [960, 724], [1080, 806], [1190, 910]];
  k.stroke(left.slice().reverse(), big);
  k.stroke(right, big);
  k.stroke([[420, 604], [470, 646], [500, 724], [566, 796]], { ...big, w: 4 });
  k.stroke([[742, 420], [718, 500], [762, 584], [738, 690]], { ...big, w: 4 });
  k.stroke([[552, 404], [590, 470], [574, 560]], { ...big, w: 3 });
  k.stroke([[-100, 830], [30, 716], [120, 650], [196, 706], [250, 806]], { ...big, w: 4, alpha: 0.7 });
  k.stroke([[1080, 806], [1240, 724], [1360, 764], [1500, 700], [1660, 764], [1820, 720], [2040, 776]], { ...big, w: 3.4, alpha: 0.55 });
  for (let i = 0; i < 30; i++) {
    const onLeft = i % 2 === 0;
    const p = along(onLeft ? left : right, onLeft ? R.r(0.15, 0.95) : R.r(0.05, 0.85));
    const dx = onLeft ? R.r(14, 44) : -R.r(10, 40);
    k.stroke([[p[0] + dx * 0.4, p[1] + 16], [p[0] + dx, p[1] + R.r(60, 110)]], { w: 2.6, dry: 0.6, alpha: 0.5, taper: [0.05, 0.5], tip: [0.8, 0.2] });
  }
  // small pines on the shoulder
  for (const [x, y] of [[430, 598], [452, 622], [806, 536], [900, 612]]) {
    k.line([[x, y], [x + 1, y - 22]], { w: 2 });
    for (const d of [-8, 0, 8]) k.line([[x - 8, y - 10 + d * 0.5], [x + 1, y - 16 + d * 0.5], [x + 9, y - 10 + d * 0.5]], { w: 1.6, alpha: 0.8 });
  }
  // mist across its feet
  for (const [x, y, w] of [[180, 884, 420], [660, 846, 380], [1180, 868, 520], [-80, 930, 300], [1500, 826, 360]]) k.line([[x, y], [x + w * 0.5, y - 5], [x + w, y + 2]], { w: 1.6, alpha: 0.34, jitter: 1.2 });
  return k;
}

function moonInk(p) {
  const r = 21;
  const k = new Ink({ seed: 90 + Math.round(p * 16) });
  k.loop(0, 0, r, r, { w: 1.4, alpha: 0.4, gap: 0.1, rough: 0.05 });
  k.paint(
    (g) => {
      g.save();
      let q = p;
      if (p > 0.5) {
        g.scale(-1, 1);
        q = 1 - p;
      }
      const tx = r * Math.cos(TAU * q);
      g.beginPath();
      g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      if (tx >= 0) g.ellipse(0, 0, Math.max(0.01, tx), r, 0, Math.PI / 2, -Math.PI / 2, true);
      else g.ellipse(0, 0, -tx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
      g.clip();
      for (let i = 0; i < 5; i++) stroke(g, [[-r - 2, -r + 4 + i * 9], [0, -r + 5 + i * 9], [r + 2, -r + 4 + i * 9]], { w: 11, color: GP, alpha: 0.95, dry: 0.3, seed: i + 3 + Math.round(p * 16), taper: [0, 0], tip: [1, 1] });
      g.restore();
    },
    -r - 2,
    -r - 2,
    r + 2,
    r + 2,
  );
  return k.finish();
}

/** Moons going over, right to left, each a little further through its month. */
function makeSky(ox) {
  const inks = [];
  const sky = {
    z: 3,
    list: [],
    pass(s, p, dur, a = 1) {
      sky.list.push({ t0: s.t, dur, q: Math.floor((((p % 1) + 1) % 1) * 16), a });
    },
    draw(ctx, s) {
      for (const m of sky.list) {
        const u = (s.t - m.t0) / m.dur;
        if (u < 0 || u >= 1) continue;
        const k = inks[m.q] || (inks[m.q] = moonInk((m.q + 0.5) / 16));
        k.x = ox + 2050 - 2180 * u;
        k.y = 112 + 250 * Math.pow(2 * u - 1, 2);
        k.rot = -0.5 + u;
        k.alpha = Math.pow(Math.sin(Math.PI * u), 0.5) * m.a;
        k.draw(ctx);
      }
      if (sky.list.length > 40) sky.list = sky.list.filter((m) => s.t - m.t0 < m.dur);
    },
  };
  return sky;
}

/** A small roof far below, and its smoke. Somebody lives there. */
function farHut(wx, wy) {
  const k = new Ink({ x: wx, y: wy, seed: 72 });
  k.stroke([[-17, -12], [0, -24], [17, -12]], { w: 3, dry: 0.3, taper: [0.1, 0.1], tip: [0.7, 0.7] });
  k.line([[-11, -12], [-11, 0]], { w: 2 });
  k.line([[11, -12], [11, 0]], { w: 2 });
  k.line([[-16, 0], [16, 0]], { w: 1.8, alpha: 0.7 });
  return {
    z: 8,
    ink: k,
    smoke: 0,
    alpha: 1,
    draw(ctx, s) {
      k.alpha = this.alpha;
      k.draw(ctx);
      if (this.smoke <= 0.01) return;
      ctx.save();
      ctx.strokeStyle = rgba(G, 0.55 * this.smoke * this.alpha);
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const x = wx + 5 + Math.sin(u * 5 + s.t * 0.9) * 7 * u + u * 10;
        const y = wy - 24 - u * 66 * this.smoke;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    },
  };
}

async function withdrawal(s, v) {
  const f = s.f;
  const C = f.C;
  const T0 = STOP.mountain - MID;
  const mt = put(s, mountainInk(T0).finish());
  const sky = put(s, makeSky(T0));
  const home = put(s, farHut(T0 + 1330, 884));
  home.ink.set(0);
  await s.cut(async () => {
    await roll(s, STOP.mountain, 6.5);
    sweep(s);
    await s.wait(1.2);
  });
  // The Circle sees.
  await beat(s, f.circleT, async () => {
    // its light draws back
    s.sfx('pure', { tone: 'gong', octave: 0, dur: 5, vel: 0.5, attack: 0.6, release: 3 });
    s.tween(C, { y: 430 }, 5, ease.io);
    await s.tween(C, { light: 0 }, 4.2, ease.io);
    await s.wait(2);
    // and it goes up, where it can touch nothing, and stays
    const x0 = C.x;
    const y0 = C.y;
    await s.run(
      9,
      (k) => {
        C.x = x0 + (620 - x0) * (1 - Math.pow(1 - k, 1.6));
        C.y = y0 + (208 - y0) * k;
      },
      ease.io,
    );
    await s.wait(2.4);
    // moons pass over
    let p = 0.08;
    for (const [gap, dur] of [[4.4, 7.4], [3.4, 5.8], [2.6, 4.6], [2, 3.6]]) {
      sky.pass(s, p, dur);
      p += 0.11;
      await s.wait(gap);
    }
    s.wait(1.5).then(async () => {
      await home.ink.write(s, 1.6);
      s.tween(home, { smoke: 1 }, 4);
    });
    for (let i = 0; i < 18; i++) {
      sky.pass(s, p, 2.3 - i * 0.04);
      p += 0.13;
      await s.wait(Math.max(0.22, 1.25 * Math.pow(0.8, i)));
    }
    for (const [gap, dur] of [[0.9, 3], [1.7, 4.4], [5.6, 7]]) {
      sky.pass(s, p, dur);
      p += 0.13;
      await s.wait(gap);
    }
  });
  leave(s, mt, sky, home, v.still, v.away);
}

// ------------------------------------------------------------------ 5. the friend

function summitInk(ox) {
  const k = new Ink({ x: ox, seed: 73, z: 5, lap: 0.3, cap: 3e6 });
  const R = rng(7307);
  const big = { w: 6, dry: 0.5, taper: [0.03, 0.25], tip: [0.8, 0.3], wobble: 0.8 };
  k.stroke([[596, 776], [700, 768], [960, 772], [1220, 766], [1348, 774]], { w: 5, dry: 0.45, taper: [0.03, 0.05], tip: [0.6, 0.6] });
  k.line([[664, 712], [820, 704], [1100, 706], [1296, 714]], { w: 2, alpha: 0.5 });
  k.line([[596, 776], [664, 712]], { w: 2, alpha: 0.5 });
  k.line([[1348, 774], [1296, 714]], { w: 2, alpha: 0.5 });
  k.stroke([[596, 776], [548, 842], [520, 900], [452, 968], [430, 1040], [360, 1110]], big);
  k.stroke([[520, 900], [592, 934], [624, 1010]], { ...big, w: 4 });
  k.stroke([[1348, 774], [1420, 836], [1436, 910], [1516, 962], [1540, 1040], [1620, 1110]], big);
  k.stroke([[1436, 910], [1378, 952], [1352, 1036]], { ...big, w: 4 });
  for (let i = 0; i < 14; i++) {
    const x = R.r(640, 1320);
    const y = R.r(800, 880);
    k.stroke([[x, y], [x + R.r(-10, 10), y + R.r(50, 130)]], { w: 2.6, dry: 0.6, alpha: 0.5, taper: [0.05, 0.5], tip: [0.8, 0.2] });
  }
  // a pine that has always leaned out here
  k.stroke([[1312, 770, 1], [1350, 724, 0.8], [1338, 680, 0.6], [1392, 648, 0.45], [1440, 660, 0.3]], { w: 9, dry: 0.5, taper: [0, 0.2], tip: [1, 0.3] });
  k.stroke([[1338, 680], [1300, 650], [1286, 622]], { w: 3.4, dry: 0.4, taper: [0.05, 0.4], tip: [0.9, 0.2] });
  for (const [x, y] of [[1440, 660], [1286, 622], [1396, 646]]) for (let j = 0; j < 9; j++) k.line([[x, y], [x + Math.cos(-2.7 + j * 0.3) * 26, y + Math.sin(-2.7 + j * 0.3) * 24]], { w: 1.8, alpha: 0.85 });
  // other peaks, far below
  for (const [x, y, h, a] of [[120, 1004, 90, 0.4], [1812, 992, 100, 0.4]]) k.stroke([[x - h, y + h * 0.9], [x - h * 0.3, y + h * 0.2], [x, y], [x + h * 0.4, y + h * 0.3], [x + h, y + h * 0.9]], { w: 3.2, dry: 0.5, alpha: a, taper: [0.2, 0.3], tip: [0.3, 0.2] });
  for (const [x, y, w] of [[60, 930, 420], [1520, 900, 440], [-140, 1010, 300], [1640, 1016, 360]]) k.line([[x, y], [x + w * 0.5, y - 5], [x + w, y + 2]], { w: 1.6, alpha: 0.32, jitter: 1.2 });
  return k;
}

/** The jackdaw, in gold line. It faces left. pose: 'perch' (feet at 0, 0), 'up', 'down' (flying, wings raised or lowered). */
function dawInk(pose) {
  const k = new Ink({ seed: pose.length + 74 });
  const ln = { w: 3.2, dry: 0.25, taper: [0.05, 0.2], tip: [0.7, 0.4] };
  if (pose === 'perch') {
    k.stroke([[-31, -68], [-21, -79], [-8, -77], [3, -65], [15, -51], [31, -35], [47, -19], [66, -6]], ln);
    k.stroke([[-31, -57], [-30, -44], [-22, -28], [-6, -18], [12, -14], [30, -12], [48, -9], [66, -6]], ln);
    k.line(sharp([[-31, -68], [-52, -61], [-31, -57]]), { w: 2.8 });
    k.line([[-8, -58], [8, -50], [22, -37], [40, -19]], { w: 2.2 });
    k.line([[-13, -47], [2, -34], [20, -24], [40, -19]], { w: 2 });
    k.line([[40, -19], [68, -1]], { w: 2.2 });
    for (const [x, y] of [[-12, -76], [-6, -72], [-3, -66], [-13, -69]]) k.line([[x, y], [x + 5, y + 8]], { w: 1.8, color: GP }); // the grey nape
    k.line([[-4, -17], [-6, -2]], { w: 2.4 });
    k.line([[-15, 0], [2, 0]], { w: 2.2 });
    k.line([[9, -14], [9, -2]], { w: 2.4 });
    k.line([[0, 0], [17, 0]], { w: 2.2 });
    k.dot(-22, -67, 3.4, { color: GP });
  } else {
    k.stroke([[-34, -35], [-20, -43], [0, -41], [24, -35], [48, -31], [68, -31]], ln);
    k.stroke([[-34, -27], [-18, -20], [4, -18], [26, -22], [48, -27], [68, -31]], ln);
    k.loop(-39, -33, 10.5, 10, { w: 2.8, from: 0.6, gap: 0.5 });
    k.line(sharp([[-48, -37], [-64, -32], [-48, -28]]), { w: 2.8 });
    for (const [x, y] of [[-33, -41], [-29, -38]]) k.line([[x, y], [x + 4, y + 7]], { w: 1.8, color: GP });
    k.dot(-42, -35, 3, { color: GP });
    k.line([[18, -21], [32, -15]], { w: 2 });
    const sg = pose === 'up' ? 1 : -1;
    const y0 = pose === 'up' ? -40 : -21;
    const wing = [[-12, y0], [-20, y0 - sg * 32], [-8, y0 - sg * 60], [10, y0 - sg * 66], [24, y0 - sg * 46], [22, y0 - sg * 18], [16, y0]];
    k.stroke(wing, ln);
    for (const [x1, x2, y2] of [[-2, -14, 62], [6, 0, 70], [14, 14, 64]]) k.line([[x1, y0 - sg * 30], [x2, y0 - sg * y2]], { w: 1.8, alpha: 0.8 });
  }
  return k.finish();
}

class Daw {
  constructor(wx, wy) {
    Object.assign(this, { wx, wy, z: 47, pose: 'fly', flip: 1, carry: null, hop: 0, tilt: 0, alpha: 1, sc: 1.12 });
    this.inks = { perch: dawInk('perch'), up: dawInk('up'), down: dawInk('down') };
  }
  /** Where the tip of the beak is, in the world. */
  beak() {
    const b = this.pose === 'perch' ? [-52, -60] : [-64, -32];
    return [this.wx + this.flip * this.sc * b[0], this.wy - this.hop + this.sc * b[1]];
  }
  update() {
    if (!this.carry) return;
    const [x, y] = this.beak();
    this.carry.wx = x;
    this.carry.wy = y + 18;
  }
  draw(ctx, s) {
    const k = this.inks[this.pose === 'perch' ? 'perch' : Math.sin(s.t * 17) > 0 ? 'up' : 'down'];
    k.x = this.wx;
    k.y = this.wy - this.hop;
    k.sx = this.flip * this.sc;
    k.sy = this.sc;
    k.rot = this.tilt * this.flip;
    k.alpha = this.alpha;
    k.draw(ctx);
  }
}

async function dawFly(s, d, wx, wy, dur, arc = 90, land = true) {
  const x0 = d.wx;
  const y0 = d.wy;
  d.flip = wx < x0 ? 1 : -1;
  d.pose = 'fly';
  let last = -1;
  await s.run(
    dur,
    (k, raw) => {
      d.wx = x0 + (wx - x0) * k;
      d.wy = y0 + (wy - y0) * k - Math.sin(Math.PI * raw) * arc;
      if (raw - last > 0.3 / dur) {
        last = raw;
        s.sfx('flap', { x: d.wx - s.f.cam + MID });
      }
    },
    ease.io,
  );
  if (land) d.pose = 'perch';
}

async function dawCaw(s, d, n = 1) {
  for (let i = 0; i < n; i++) {
    s.voice('jackdaw', 'chat', { x: d.wx - s.f.cam + MID });
    await s.run(0.1, (k) => {
      d.tilt = -0.22 * k;
      d.hop = 5 * k;
    });
    await s.wait(0.07);
    await s.run(0.14, (k) => {
      d.tilt = -0.22 * (1 - k);
      d.hop = 5 * (1 - k);
    });
    if (i < n - 1) await s.wait(0.12);
  }
}

/** The broken shining things. Each: what it looks like, and where its face is. Feet at (0, 0). */
const GIFTS = {
  mirror: { eyes: [0, -10], draw: (k) => k.line(sharp([[-14, -2], [-18, -22], [-2, -35], [16, -25], [12, -4], [-14, -2]]), { w: 2.6 }).line([[-10, -20], [-1, -29]], { w: 1.6, alpha: 0.7 }).line([[4, -24], [10, -20]], { w: 1.6, alpha: 0.7 }) },
  coin: { eyes: [0, -9], draw: (k) => k.loop(0, -16, 14.5, 14.5, { w: 2.8, rough: 0.08 }).line(sharp([[-4, -25], [4, -25], [4, -17], [-4, -17], [-4, -25]], 1.5), { w: 1.8 }) },
  key: { eyes: [-10, -21], draw: (k) => k.loop(-10, -21, 10, 10, { w: 2.8, rough: 0.08 }).stroke([[-2, -15], [9, -9], [22, -3]], { w: 3.2, dry: 0.2 }).line([[12, -7], [9, 0]], { w: 2.2 }).line([[19, -4], [16, 3]], { w: 2.2 }) },
  spoon: { eyes: [-7, -21], draw: (k) => k.loop(-7, -21, 10.5, 13, { w: 2.8, rough: 0.08 }).stroke([[-1, -10], [8, -6], [14, -15], [25, -2]], { w: 3.2, dry: 0.2 }) },
  bell: { eyes: [0, -17], draw: (k) => k.stroke([[-14, -4], [-13, -17], [-6, -28], [6, -28], [13, -17], [14, -4]], { w: 2.8, dry: 0.2, taper: [0.05, 0.05], tip: [0.8, 0.8] }).line([[-17, -3], [17, -3]], { w: 2.2 }).line([[0, -3], [0, -8]], { w: 2 }).loop(0, -32, 3, 3, { w: 1.8 }) },
  cog: {
    eyes: [0, -16],
    draw: (k) => {
      k.loop(0, -16, 11, 11, { w: 2.8, rough: 0.08 });
      for (let i = 0; i < 8; i++) if (i !== 2) k.line([[Math.cos(i * 0.785) * 11, -16 + Math.sin(i * 0.785) * 11], [Math.cos(i * 0.785) * 17, -16 + Math.sin(i * 0.785) * 17]], { w: 3 });
    },
  },
  bead: { eyes: [0, -11], draw: (k) => k.loop(0, -11, 10, 10, { w: 2.8, rough: 0.08 }).line([[-5, -17], [-1, -19]], { w: 1.6, alpha: 0.7 }) },
  lens: { eyes: [0, -14], draw: (k) => k.loop(0, -15, 13.5, 13.5, { w: 2.6, rough: 0.06 }).line([[12, -21], [25, -31], [30, -25]], { w: 2.2 }).line([[-7, -24], [-2, -27]], { w: 1.6, alpha: 0.7 }) },
  thimble: { eyes: [0, -11], draw: (k) => k.line(sharp([[-10, -2], [-7, -24], [7, -24], [10, -2], [-10, -2]]), { w: 2.6 }).line([[-6, -27], [0, -30], [6, -27]], { w: 2 }).dot(-3, -20, 1.2).dot(3, -20, 1.2) },
  shard: {
    eyes: [-1, -12],
    ink: true,
    draw: (k) =>
      k.paint(
        (g) => {
          // Ting's missing piece: glaze, a line of cobalt, raw clay where it broke
          const poly = [[-13, -3], [-17, -24], [3, -31], [15, -15], [7, -2]];
          g.beginPath();
          poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.closePath();
          g.fillStyle = PAL.glaze;
          g.fill();
          g.lineJoin = 'round';
          g.strokeStyle = PAL.biscuit;
          g.lineWidth = 2.2;
          g.stroke();
          stroke(g, [[-16, -20], [-6, -22], [5, -26]], { w: 3.4, color: PAL.cobalt, alpha: 0.95, dry: 0.15, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 4 });
          stroke(g, [[-15, -15], [-4, -17], [8, -21]], { w: 1.6, color: PAL.cobalt, alpha: 0.9, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 5 });
        },
        -20,
        -34,
        18,
        2,
      ),
  },
};

const GS = 1.3; // how large the gifts are drawn

class Gift {
  constructor(s, kind, name) {
    const sp = GIFTS[kind];
    const k = new Ink({ seed: 80 + kind.length * 3 + kind.charCodeAt(0), color: GP });
    sp.draw(k);
    Object.assign(this, { kind, sp, ink: k.finish(), wx: 0, wy: 0, z: 46, eye: 0, hop: 0, tw: Math.random() * 9, name });
    this._bl = 2 + Math.random() * 3;
    this._blk = 0;
    this.T = null;
    this.s = s;
    put(s, this);
  }
  /** Set down: now it can be touched. */
  rest(s) {
    this.T = makeTarget(s, this.name, () => [this.wx - s.f.cam + MID, this.wy - 20], 38, () => this.poke(s), 90);
  }
  poke(s) {
    this.wake(s);
    s.sfx('clink', { x: this.wx - s.f.cam + MID });
  }
  wake(s) {
    this.eye = 1;
    s.run(0.3, (k) => (this.hop = Math.sin(Math.PI * k) * 9)).then(() => (this.hop = 0));
  }
  update(dt) {
    if (this._blk > 0) this._blk -= dt;
    else if ((this._bl -= dt) <= 0) {
      this._blk = 0.12;
      this._bl = 1.5 + Math.random() * 4;
    }
  }
  draw(ctx, s) {
    const k = this.ink;
    k.x = this.wx;
    k.y = this.wy - this.hop;
    k.sx = k.sy = GS;
    k.draw(ctx);
    const e = [this.sp.eyes[0] * GS, this.sp.eyes[1] * GS];
    const open = this.eye > 0.5 && this._blk > 0 ? 0.12 : this.eye;
    drawEyes(ctx, this.wx + e[0], this.wy - this.hop + e[1], this.sp.ink ? { s: 0.62, gap: 9, open } : { s: 0.62, gap: 9, open, color: GP, glint: PAL.night });
    // it shines, now and then
    const g = Math.pow(Math.max(0, Math.sin(s.t * 1.3 + this.tw)), 12);
    if (g > 0.02) {
      ctx.save();
      ctx.strokeStyle = rgba(PAL.white, g);
      ctx.lineWidth = 1.2;
      const x = this.wx + 12;
      const y = this.wy - this.hop - 40;
      ctx.beginPath();
      ctx.moveTo(x - 7 * g, y);
      ctx.lineTo(x + 7 * g, y);
      ctx.moveTo(x, y - 7 * g);
      ctx.lineTo(x, y + 7 * g);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** The jackdaw comes in from the left with a gift, sets it down at (x, y), says so, and is off again. q: how hurried (1 = unhurried). */
async function bring(s, daw, g, x, y, q = 1, stay = false) {
  const U0 = STOP.summit - MID;
  Object.assign(daw, { wx: U0 - 120, wy: 360 + (x % 97), pose: 'fly', carry: g, alpha: 1, tilt: 0 });
  await dawFly(s, daw, U0 + 1224, 770, 2.4 * q, 120);
  daw.flip = 1;
  daw.hop = 0;
  if (q > 0.8) await s.wait(0.6);
  await s.run(0.14, (k) => (daw.tilt = -0.3 * k));
  daw.carry = null;
  const x0 = g.wx;
  const y0 = g.wy;
  const d = Math.abs(x - x0);
  s.run(0.2, (k) => (daw.tilt = -0.3 * (1 - k)));
  await s.run(0.26 + d / 900, (k) => {
    g.wx = x0 + (x - x0) * k;
    g.wy = y0 + (y - y0) * k - Math.sin(Math.PI * k) * (26 + d * 0.14);
  });
  g.wx = x;
  g.wy = y;
  g.rest(s);
  s.sfx('clink', { x: x - s.f.cam + MID });
  s.run(0.24, (k) => (g.hop = Math.sin(Math.PI * k) * 5)).then(() => (g.hop = 0));
  await dawCaw(s, daw, q > 0.8 ? 2 : 1);
  if (stay) return;
  if (q > 0.8) await s.wait(0.6);
  dawFly(s, daw, U0 - 160, 300, 1.9 * q + 0.3, 60, false);
}

async function friend(s) {
  const f = s.f;
  const C = f.C;
  const U0 = STOP.summit - MID;
  const top = put(s, summitInk(U0).finish());
  const sky = put(s, makeSky(U0));
  await s.cut(async () => {
    s.tween(C, { x: 930, y: 520, r: 42 }, 7, ease.io);
    await roll(s, STOP.summit, 7);
    sweep(s);
    await s.wait(2.6);
  });
  const daw = put(s, new Daw(U0 - 120, 400));
  // it is not afraid of being looked at
  daw.T = makeTarget(
    s,
    'jackdaw',
    () => [daw.wx - f.cam + MID, daw.wy - 44],
    50,
    () => {
      if (daw.pose !== 'perch' || daw.cawing) return;
      daw.cawing = true;
      dawCaw(s, daw, 1).then(() => (daw.cawing = false));
    },
  );
  s.music({ mode: 'yu', mood: 'void', density: 0.15 });
  const slots = [[1086, 754], [1008, 754], [930, 754], [852, 756], [774, 756], [1047, 730], [969, 730], [891, 730], [813, 732]];
  const kinds = ['mirror', 'coin', 'key', 'spoon', 'bell', 'cog', 'bead', 'lens', 'thimble'];
  const gifts = [];
  const warm = (g, by) => {
    C.pulse = 1;
    s.tween(C, { warm: Math.min(1, C.warm + by), light: Math.min(0.3, C.light + 0.03) }, 1.2);
  };
  // the first three: it leaves one, and the Circle looks
  for (let i = 0; i < 3; i++) {
    const g = new Gift(s, kinds[i], 'gift' + i);
    gifts.push(g);
    await s.cut(() => bring(s, daw, g, U0 + slots[i][0], slots[i][1], i ? 0.8 : 1));
    await beat(s, g.T, async () => {
      // a look, and nothing more. The thing wakes
      warm(g, 0.13);
      g.wake(s);
      s.sfx('glint', { x: g.wx - f.cam + MID });
      s.burst('gold', g.wx - f.cam + MID, g.wy - 18, { n: 5, spread: 16 });
      await s.wait(i === 0 ? 2.6 : 1.5);
    });
  }
  // and comes again. And again. Years of it
  await s.cut(async () => {
    let p = 0.2;
    const months = s.every(() => {
      if (!(f.moonT > s.t)) {
        sky.pass(s, p, 2.4, 0.7);
        p += 0.13;
        f.moonT = s.t + 0.55;
      }
    });
    for (let i = 3; i < kinds.length; i++) {
      const g = new Gift(s, kinds[i], 'gift' + i);
      gifts.push(g);
      const q = Math.max(0.36, 0.7 - (i - 3) * 0.08);
      await bring(s, daw, g, U0 + slots[i][0], slots[i][1], q, i === kinds.length - 1);
      s.wait(0.3).then(() => {
        warm(g, 0.08);
        g.wake(s);
      });
      await s.wait(1.7 * q + 0.5);
    }
    months();
    // it stays a while this time
    daw.flip = -1;
    await s.wait(1.2);
    await dawCaw(s, daw, 1);
    await s.wait(2.4);
    dawFly(s, daw, U0 - 160, 300, 2.2, 60, false);
    await s.wait(3.4);
  });
  return { top, sky, daw, gifts };
}

// ------------------------------------------------------------------ 6. the newest shard, and the first touch

const pr = (u, v, h = 0) => [420 + u - v * 0.55, 470 + u * 0.22 + v * 0.5 - h];

/** The mountain's side going down and down from the summit, with what Ting will pass on its way up. */
function flankInk(ox) {
  const k = new Ink({ x: ox, seed: 75, z: 4, cap: 3e6 });
  const R = rng(7507);
  const ridge = [[2470, 372], [2240, 468], [2050, 520], [1900, 612], [1700, 664], [1520, 742], [1340, 782], [1190, 824]];
  k.stroke(ridge, { w: 5, dry: 0.5, taper: [0.03, 0.2], tip: [0.8, 0.3], wobble: 0.8 });
  k.stroke([[2470, 560], [2200, 644], [1960, 700], [1700, 784], [1500, 834]], { w: 3.4, dry: 0.5, alpha: 0.5, taper: [0.03, 0.3], tip: [0.8, 0.3] });
  for (let i = 0; i < 16; i++) {
    const p = along(ridge, R.r(0.05, 0.9));
    k.stroke([[p[0] + 8, p[1] + 14], [p[0] + R.r(16, 40), p[1] + R.r(50, 100)]], { w: 2.4, dry: 0.6, alpha: 0.45, taper: [0.05, 0.5], tip: [0.8, 0.2] });
  }
  // a crooked pine
  k.stroke([[1706, 662, 1], [1694, 632, 0.8], [1712, 606, 0.6], [1698, 584, 0.4]], { w: 5, dry: 0.4, taper: [0, 0.2], tip: [1, 0.4] });
  k.stroke([[1712, 606], [1736, 596], [1750, 580]], { w: 2.4, dry: 0.3 });
  for (const [x, y] of [[1698, 584], [1750, 580]]) for (let j = 0; j < 7; j++) k.line([[x, y], [x + Math.cos(-2.6 + j * 0.34) * 17, y + Math.sin(-2.6 + j * 0.34) * 15]], { w: 1.6, alpha: 0.85 });
  // falls
  for (const d of [0, 7, 14]) k.line([[1990 + d, 592 + d * 0.5], [1989 + d, 640], [1992 + d, 690]], { w: 1.5, alpha: 0.7 });
  // bamboo
  stalk(k, 1392, 70, 0.02, 3.4, 1);
  stalk(k, 1408, 56, 0.06, 3, 1);
  for (const [x, y, w] of [[1500, 900, 420], [2000, 800, 380], [1760, 470, 300]]) k.line([[x, y], [x + w * 0.5, y - 5], [x + w, y + 2]], { w: 1.6, alpha: 0.32, jitter: 1.2 });
  k.stroke([[40, 852], [150, 846], [232, 850]], { w: 4, dry: 0.6, alpha: 0.6, taper: [0.1, 0.3], tip: [0.5, 0.2] });
  k.stroke([[860, 834], [1010, 826], [1190, 824]], { w: 4, dry: 0.6, alpha: 0.6, taper: [0.1, 0.3], tip: [0.5, 0.2] });
  return k;
}

/** A small room, seen from above with its roof lifted away, as the old scrolls show rooms. */
function roomInk(ox) {
  const k = new Ink({ x: ox, seed: 76, z: 6, lap: 0.25 });
  const R = rng(7607);
  const beam = { w: 5, dry: 0.4, taper: [0.02, 0.04], tip: [0.85, 0.8], wobble: 0.4 };
  const thin = { w: 2.2, alpha: 0.85 };
  const L = (a, b, o = thin) => k.line([a, lerp2(a, b, 0.5), b], o);
  const S = (a, b, o = beam) => k.stroke([a, lerp2(a, b, 0.5), b], o);
  const quad = (g, pts, col) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fill();
  };
  // lamplight: the floor and the two walls are a paler blue than the night outside
  k.paint(
    (g) => {
      quad(g, [pr(0, 0), pr(620, 0), pr(620, 360), pr(0, 360)], rgba('#3c5c92', 0.5));
      quad(g, [pr(0, 0), pr(620, 0), pr(620, 0, 200), pr(0, 0, 200)], rgba('#3c5c92', 0.3));
      quad(g, [pr(0, 0), pr(0, 360), pr(0, 360, 200), pr(0, 0, 200)], rgba('#3c5c92', 0.2));
    },
    218,
    266,
    1044,
    790,
  );
  // the floor
  S(pr(0, 0), pr(620, 0), { ...beam, w: 3.4 });
  S(pr(0, 0), pr(0, 360), { ...beam, w: 3.4 });
  L(pr(0, 360), pr(620, 360));
  L(pr(620, 0), pr(620, 360));
  for (const v of [120, 240]) L(pr(0, v), pr(620, v), { w: 1.5, alpha: 0.35 });
  // the two walls that are left standing
  S(pr(0, 0, 0), pr(0, 0, 200));
  S(pr(620, 0, 0), pr(620, 0, 200));
  S(pr(0, 360, 0), pr(0, 360, 200));
  S(pr(0, 0, 200), pr(620, 0, 200), { ...beam, w: 6 });
  S(pr(0, 0, 200), pr(0, 360, 200), { ...beam, w: 6 });
  // what is left of the thatch along their tops
  for (let i = 0; i < 20; i++) {
    const p = pr(i * 32 + R.r(-6, 6), 0, 202);
    k.stroke([p, [p[0] + R.r(4, 12), p[1] - R.r(16, 30)]], { w: 4, dry: 0.6, alpha: 0.7, taper: [0.05, 0.5], tip: [0.8, 0.2] });
  }
  for (let i = 0; i < 11; i++) {
    const p = pr(0, i * 34 + 10, 202);
    k.stroke([p, [p[0] - R.r(8, 16), p[1] - R.r(12, 24)]], { w: 4, dry: 0.6, alpha: 0.7, taper: [0.05, 0.5], tip: [0.8, 0.2] });
  }
  // a window in the left wall
  k.line(sharp([pr(0, 130, 160), pr(0, 250, 160), pr(0, 250, 84), pr(0, 130, 84), pr(0, 130, 160)]), thin);
  L(pr(0, 190, 160), pr(0, 190, 84), { w: 1.6, alpha: 0.6 });
  S(pr(-6, 122, 82), pr(-6, 258, 82), { ...beam, w: 3.4 });
  // a hanging scroll on the back wall: a mountain, and something round over it
  k.line(sharp([pr(56, 0, 182), pr(118, 0, 182), pr(118, 0, 62), pr(56, 0, 62), pr(56, 0, 182)]), thin);
  k.line([pr(62, 0, 84), pr(80, 0, 112), pr(90, 0, 100), pr(104, 0, 126), pr(112, 0, 92)], { w: 1.6, alpha: 0.8 });
  const c0 = pr(88, 0, 152);
  k.loop(c0[0], c0[1], 7, 7, { w: 1.6, rough: 0.05 });
  // the shelf, high on the back wall, where retired things are put
  k.line(sharp([pr(170, 0, 105), pr(480, 0, 105), pr(480, 38, 105), pr(170, 38, 105), pr(170, 0, 105)]), { w: 2.4 });
  S(pr(170, 38, 105), pr(480, 38, 105), { ...beam, w: 4 });
  L(pr(190, 38, 103), pr(190, 6, 76), { w: 2 });
  L(pr(460, 38, 103), pr(460, 6, 76), { w: 2 });
  // a cracked jar
  const j = pr(222, 19, 105);
  k.stroke([[j[0] - 12, j[1] - 44], [j[0] - 22, j[1] - 26], [j[0] - 16, j[1] - 4], [j[0], j[1]], [j[0] + 16, j[1] - 4], [j[0] + 22, j[1] - 26], [j[0] + 12, j[1] - 44]], { w: 3, dry: 0.3, taper: [0.05, 0.05], tip: [0.8, 0.8] });
  k.loop(j[0], j[1] - 46, 12, 4.5, { w: 2, rough: 0.05 });
  k.line([[j[0] + 4, j[1] - 40], [j[0] - 3, j[1] - 28], [j[0] + 5, j[1] - 18]], { w: 1.5, alpha: 0.8 });
  // a teapot without its lid
  const t = pr(428, 19, 105);
  k.loop(t[0], t[1] - 19, 23, 18, { w: 3, rough: 0.08, from: -1.2, gap: 0.5 });
  k.loop(t[0], t[1] - 37, 9, 3.4, { w: 1.8, rough: 0.05 });
  k.stroke([[t[0] + 21, t[1] - 18], [t[0] + 34, t[1] - 24], [t[0] + 40, t[1] - 36]], { w: 3, dry: 0.3 });
  k.stroke([[t[0] - 21, t[1] - 28], [t[0] - 36, t[1] - 24], [t[0] - 22, t[1] - 10]], { w: 2.6, dry: 0.3 });
  // a ladle on its nail
  const l0 = pr(556, 0, 160);
  k.line([l0, [l0[0] + 1, l0[1] + 56]], { w: 2.2 });
  k.loop(l0[0] + 1, l0[1] + 64, 9, 8, { w: 2.4, rough: 0.1 });
  // the low table, and the bowls that are still in use
  k.line(sharp([pr(300, 190, 44), pr(540, 190, 44), pr(540, 270, 44), pr(300, 270, 44), pr(300, 190, 44)]), { w: 2.6 });
  for (const [u, v] of [[300, 270], [540, 270], [540, 190]]) L(pr(u, v, 44), pr(u, v, 0), { w: 2.4 });
  for (const u of [340, 396, 508]) {
    const c = pr(u, 230, 44);
    k.loop(c[0], c[1] - 16, 13, 5, { w: 2, rough: 0.05 });
    k.line([[c[0] - 13, c[1] - 15], [c[0] - 9, c[1] - 4], [c[0], c[1] - 1], [c[0] + 9, c[1] - 4], [c[0] + 13, c[1] - 15]], { w: 2.2 });
  }
  // the stove, and the kettle on it
  const st = pr(104, 262, 0);
  k.loop(st[0], st[1] - 48, 36, 14, { w: 2.6, rough: 0.06 });
  k.stroke([[st[0] - 36, st[1] - 47], [st[0] - 39, st[1] - 20], [st[0] - 34, st[1] + 2]], { w: 3.2, dry: 0.4 });
  k.stroke([[st[0] + 36, st[1] - 47], [st[0] + 39, st[1] - 20], [st[0] + 34, st[1] + 2]], { w: 3.2, dry: 0.4 });
  k.line([[st[0] - 34, st[1] + 2], [st[0], st[1] + 12], [st[0] + 34, st[1] + 2]], { w: 2.4 });
  k.line([[st[0] - 12, st[1] + 6], [st[0] - 12, st[1] - 14], [st[0], st[1] - 22], [st[0] + 12, st[1] - 14], [st[0] + 12, st[1] + 6]], { w: 2 });
  k.loop(st[0], st[1] - 66, 21, 15, { w: 2.8, rough: 0.08, from: -1.0, gap: 0.6 });
  k.stroke([[st[0] + 19, st[1] - 66], [st[0] + 31, st[1] - 72], [st[0] + 35, st[1] - 82]], { w: 2.6, dry: 0.3 });
  k.line([[st[0] - 13, st[1] - 78], [st[0], st[1] - 94], [st[0] + 13, st[1] - 78]], { w: 2 });
  return k;
}

/** The chipped bowl on its shelf, seen from a little above. Foot at (0, 0). The one thing here that is not gold. */
function makeBowl(wx, wy) {
  const W = 150;
  const H = 130;
  const res = 3;
  const c = makeCanvas(W * res, H * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  g.translate(75, 118);
  const RX = 50;
  const RY = 19;
  const CY = -66;
  const rim = (th) => [RX * Math.cos(th), CY + RY * Math.sin(th)];
  // the inside, seen through the mouth
  const ig = g.createLinearGradient(0, CY - RY, 0, CY + RY);
  ig.addColorStop(0, '#aeb2ac');
  ig.addColorStop(0.7, '#dcdacd');
  ig.addColorStop(1, '#ecebe0');
  g.fillStyle = ig;
  g.beginPath();
  g.ellipse(0, CY, RX, RY, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#c4c6bc';
  g.beginPath();
  g.moveTo(...rim(1.2));
  g.lineTo(27, -37);
  g.lineTo(...rim(0.66));
  g.fill();
  // the outside
  const body = () => {
    g.beginPath();
    g.moveTo(-RX, CY);
    for (let th = Math.PI; th >= 1.2; th -= 0.06) g.lineTo(...rim(th));
    g.lineTo(21, -44);
    g.lineTo(27, -36);
    g.lineTo(32, -45);
    for (let th = 0.66; th >= 0; th -= 0.06) g.lineTo(...rim(th));
    g.lineTo(RX, CY);
    g.bezierCurveTo(49, -40, 34, -14, 18, -11);
    g.lineTo(15, -2);
    g.lineTo(-15, -2);
    g.lineTo(-18, -11);
    g.bezierCurveTo(-34, -14, -49, -40, -RX, CY);
    g.closePath();
  };
  g.fillStyle = PAL.glaze;
  body();
  g.fill();
  g.save();
  body();
  g.clip();
  const sh = g.createLinearGradient(-RX, 0, RX, 0);
  sh.addColorStop(0, rgba(PAL.indigoPale, 0.5));
  sh.addColorStop(0.4, rgba(PAL.indigoPale, 0));
  g.fillStyle = sh;
  g.fillRect(-60, -90, 120, 100);
  const band = (dy, k) => {
    const p = [];
    for (let th = Math.PI; th >= -0.001; th -= Math.PI / 8) p.push([RX * k * Math.cos(th), CY + RY * k * Math.sin(th) + dy]);
    return p;
  };
  stroke(g, band(8, 0.985), { w: 4, color: PAL.cobalt, alpha: 0.92, taper: [0.05, 0.05], tip: [0.7, 0.7], dry: 0.18, seed: 11 });
  stroke(g, band(14.5, 0.95), { w: 1.7, color: PAL.cobalt, alpha: 0.85, taper: [0.05, 0.05], tip: [0.7, 0.7], seed: 12 });
  stroke(g, [[-26, -17], [-10, -14], [0, -13.5], [10, -14], [26, -17]], { w: 2.4, color: PAL.cobalt, alpha: 0.9, taper: [0.05, 0.05], tip: [0.7, 0.7], dry: 0.15, seed: 13 });
  g.restore();
  // ink: the rim, front and back, and the foot
  const arc = (a0, a1) => {
    const p = [];
    const n = 14;
    for (let i = 0; i <= n; i++) p.push(rim(a0 + ((a1 - a0) * i) / n));
    return p;
  };
  stroke(g, arc(Math.PI, TAU), { w: 2, taper: [0.05, 0.05], tip: [0.8, 0.8], grain: 0.1, core: 0, seed: 3 });
  stroke(g, arc(Math.PI, 1.2), { w: 2.4, taper: [0.05, 0.05], tip: [0.8, 0.8], grain: 0.1, core: 0, seed: 4 });
  stroke(g, arc(0.66, 0), { w: 2.4, taper: [0.05, 0.05], tip: [0.8, 0.8], grain: 0.1, core: 0, seed: 5 });
  stroke(g, [[-18, -11], [-15, -2], [15, -2], [18, -11]], { w: 2.4, taper: [0.05, 0.05], tip: [0.8, 0.8], grain: 0.1, core: 0, seed: 6, step: 1 });
  // the chip
  const chip = [rim(1.2), [21, -44], [27, -36], [32, -45], rim(0.66)];
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = PAL.biscuit;
  g.lineWidth = 3.4;
  g.beginPath();
  chip.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + 1) : g.moveTo(p[0], p[1] + 1)));
  g.stroke();
  g.strokeStyle = PAL.ink;
  g.lineWidth = 1.3;
  g.beginPath();
  chip.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.stroke();
  const B = {
    z: 50,
    wx,
    wy,
    alpha: 0,
    eye: 0,
    look: 0,
    q: 0,
    qv: 0,
    blink: 0,
    ringK: 0,
    update(dt) {
      B.qv += (-170 * B.q - 11 * B.qv) * dt;
      B.q += B.qv * dt;
      if (B.ringK > 0) B.ringK = Math.max(0, B.ringK - dt * 0.6);
      B.blink -= dt;
      if (B.blink < -3.4) B.blink = 0.13;
    },
    draw(ctx, s) {
      if (B.alpha <= 0.003) return;
      ctx.save();
      ctx.globalAlpha = B.alpha;
      ctx.translate(B.wx, B.wy);
      const ring = B.ringK > 0 ? Math.sin(s.t * 95) * 0.02 * B.ringK : 0;
      ctx.scale(1 - B.q * 0.7 + ring, 1 + B.q - ring);
      ctx.drawImage(c, -75, -118, W, H);
      const open = B.eye > 0.5 && B.blink > 0 ? 0.12 : B.eye;
      drawEyes(ctx, -2, -30, { s: 1.12, gap: 24, open, look: [0.15 * B.look, -0.8 * B.look] });
      ctx.restore();
    },
  };
  return B;
}

async function newest(s, v) {
  const f = s.f;
  const C = f.C;
  const U0 = STOP.summit - MID;
  const Z0 = STOP.last - MID;
  const { daw, gifts } = v;
  const shard = new Gift(s, 'shard', 'shard');
  await s.cut(async () => {
    await bring(s, daw, shard, U0 + 1150, 772, 1, true);
    await s.wait(0.5);
  });
  const flank = put(s, flankInk(Z0).finish());
  const room = put(s, roomInk(Z0));
  room.set(0);
  const bp = pr(318, 19, 105);
  const bowl = put(s, makeBowl(Z0 + bp[0], bp[1]));
  f.bowl = bowl;
  await beat(s, shard.T, async () => {
    s.tween(C, { warm: 1, light: 0.34 }, 1.6);
    C.pulse = 1;
    shard.wake(s);
    s.sfx('glint', { x: MID });
    s.burst('gold', shard.wx - f.cam + MID, shard.wy - 18, { n: 6, spread: 16 });
    await s.wait(1.2);
    daw.flip = -1;
    await dawCaw(s, daw, 1);
    await s.wait(1.6);
    // Where did this one come from? The Circle looks down, a long way
    f.thread = { k: 0, a: 1, x: bowl.wx, y: bowl.wy - 66 };
    s.tween(f.thread, { k: 1 }, 12.5, ease.io);
    s.tween(C, { x: 1500, y: 236, r: 30 }, 8.5, ease.io);
    s.wait(4.4).then(() => room.write(s, 6.6));
    await roll(s, STOP.last, 8.5);
    leave(s, v.top, v.sky, daw, shard, ...gifts);
    sweep(s);
    await s.wait(2.6);
    await s.tween(bowl, { alpha: 1 }, 1.6);
    await s.wait(1.6);
  });
  // The first touch of the game.
  const T = makeTarget(s, 'bowl', () => [bowl.wx - f.cam + MID, bowl.wy - 44], 78, null, 150);
  await beat(s, T, async () => {
    const x = bowl.wx - f.cam + MID;
    const y = bowl.wy - 66;
    s.sfx('ting', { tone: 'zhi', x });
    bowl.eye = 1;
    bowl.blink = 0;
    bowl.qv = -3.4;
    bowl.ringK = 1;
    C.pulse = 1;
    s.ripple(x, y, { r0: 16, r1: 150, dur: 1.6, color: GP, width: 2 });
    s.ripple(x, y, { r0: 16, r1: 80, dur: 1.1, color: PAL.white, width: 1.4 });
    await s.wait(0.5);
    await s.tween(bowl, { look: 1 }, 0.5);
    await s.wait(4.2);
    s.exit('tray');
  });
}

function drawThread(ctx, s) {
  const th = s.f.thread;
  if (!th || th.a <= 0.01) return;
  const C = s.f.C;
  const tx = th.x - s.f.cam + MID;
  const ty = th.y;
  const d = Math.hypot(tx - C.x, ty - C.y) || 1;
  const x0 = C.x + ((tx - C.x) / d) * C.r;
  const y0 = C.y + ((ty - C.y) / d) * C.r;
  const x = x0 + (tx - x0) * th.k;
  const y = y0 + (ty - y0) * th.k;
  const R = 16;
  ctx.save();
  ctx.globalAlpha = th.a;
  // the hairline of attention
  ctx.strokeStyle = rgba(PAL.white, 0.5);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x - ((tx - C.x) / d) * R, y - ((ty - C.y) / d) * R);
  ctx.stroke();
  // and where it comes to rest: a small ring of light
  const pulse = s.f.bowl ? s.f.bowl.ringK : 0;
  glow(ctx, x, y, 60 + 30 * pulse, LIGHT, 0.3 + 0.3 * pulse);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = PAL.white;
  ctx.beginPath();
  ctx.arc(x, y, R + Math.sin(s.t * 3) * 0.8, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = G;
  ctx.beginPath();
  ctx.arc(x, y, R + 1.8 + Math.sin(s.t * 3) * 0.8, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ the story

async function direct(s) {
  await making(s);
  const v = await wishes(s);
  await silence(s, v);
  await withdrawal(s, v);
  const w = await friend(s);
  await newest(s, w);
}

const tap = (name) => async (s) => {
  await s.until(() => s.f.asking.has(name));
  await s.click(name);
};

export default {
  id: 'scroll',
  act: 3,
  paper: 'indigo',
  cursor: 'halo',
  parallax: 0,

  setup(s) {
    const f = s.f;
    f.cam = STOP.start;
    f.world = [];
    f.targets = [];
    f.asking = new Set();
    f.rays = [];
    f.gone = [];
    f.marginK = 1;
    f.thread = null;
    f.C = { x: MID, y: 540, r: 30, k: 0, alpha: 1, light: 0, warm: 0, pulse: 0 };
    s.space?.('void');
    s.ambience({ void: 0.5 });
    s.music({ mode: 'yu', mood: 'void', density: 0.15 });
  },

  async enter(s) {
    await s.wait(1.4);
    roll(s, STOP.making, 4.6);
    await s.wait(2.4);
    direct(s).catch((e) => console.error(e));
    await s.wait(2.2);
  },

  update(s, dt) {
    const f = s.f;
    for (const T of f.targets) {
      T.glow += ((T.asking ? 1 : 0) - T.glow) * Math.min(1, dt * 2.5);
      const [x, y] = T.pos();
      T.actor.x = x;
      T.actor.y = y;
    }
    for (const it of f.world) if (it.update) it.update(dt, s);
    if (f.C.pulse > 0) f.C.pulse = Math.max(0, f.C.pulse - dt * 0.7);
  },

  drawBack(ctx, s) {
    const f = s.f;
    VIEW.l = f.cam - MID - 80;
    VIEW.r = f.cam + MID + 80;
    drawMargins(ctx, s);
    // what glows, glows from behind, and breathes; a few motes of gold turn about it
    for (const T of f.targets) {
      if (T.glow < 0.01) continue;
      const [x, y] = T.pos();
      const b = 0.5 + 0.5 * Math.sin(s.t * 2.1);
      glow(ctx, x, y, T.glowR * (1 + 0.05 * b), T.cold ? '#aab6cc' : LIGHT, (T.cold ? 0.24 : 0.5) * T.glow * (0.55 + 0.45 * b));
      // and a ring opens from it, slowly, again and again: here
      ctx.save();
      ctx.strokeStyle = T.cold ? PAL.white : GP;
      ctx.lineWidth = 1.4;
      for (const ph of [0, 0.5]) {
        const u = (s.t * 0.36 + ph) % 1;
        ctx.globalAlpha = Math.sin(Math.PI * u) * (T.cold ? 0.28 : 0.5) * T.glow;
        ctx.beginPath();
        ctx.arc(x, y, T.glowR * (0.28 + 0.6 * u), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(MID - f.cam, 0);
    for (const it of f.world) it.draw(ctx, s);
    ctx.restore();
    drawRays(ctx, s);
    drawThread(ctx, s);
    drawCircle(ctx, s);
  },

  hint(s) {
    return s.f.asking.size ? ['halo'] : null;
  },

  hintAnchor(s) {
    const T = s.f.targets.find((t) => t.asking);
    if (!T) return { x: MID, y: 640 };
    const [x, y] = T.pos();
    return { x, y: y + 60 };
  },

  solve: [
    ...['making', 'making', 'making', 'making', 'making', 'road', 'hut', 'tree', 'stream', 'hill', 'bridge', 'bamboo', 'cobbles', 'pebble', 'hill', 'bridge', 'circle', 'gift0', 'gift1', 'gift2', 'shard'].map(tap),
    async (s) => {
      await tap('bowl')(s);
      await s.until(() => s.leaving);
    },
  ],
};
