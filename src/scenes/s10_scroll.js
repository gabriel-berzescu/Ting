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
import { stroke, line, makeCanvas, smooth, glow } from '../art/brush.js';
import { rng, TAU, clamp, noise1, noise2 } from '../art/rng.js';
import { drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';

const G = PAL.gold;
const GP = PAL.goldPale;
const MID = 960;

/** Where the camera rests for each picture (world x of the middle of the screen), and the two ends of the paper. */
const STOP = { start: 14080, making: 13000, wishes: 10700, more: 8600, mountain: 6000, summit: 3700, last: 1400 };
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
  const col = mix(mix(PAL.white, GP, clamp(warm * 1.6)), PAL.gamboge, clamp(warm - 0.55) * 0.9);
  ctx.save();
  ctx.globalAlpha = C.alpha;
  const lit = C.light + C.pulse * 0.25;
  if (lit > 0.005) glow(ctx, C.x, C.y, C.r * (2.4 + 7 * C.light + C.pulse), col, clamp((0.1 + 0.5 * lit) * breath));
  ctx.fillStyle = rgba(col, 0.05 + 0.12 * clamp(lit));
  ctx.beginPath();
  ctx.arc(C.x, C.y, C.r, 0, TAU);
  ctx.fill();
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
            let b = Math.pow(noise2(i * 0.42 + t * 0.9, j * 0.42 - t * 0.55, 7), 2.6) * 2.4 + Math.pow(noise2(i * 0.9 - t * 1.6, j * 0.9 + 3, 9), 6) * 3;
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
  const hl = put(s, handInk(false), 30);
  const hr = put(s, handInk(false), 30);
  hl.sx = -1;
  Object.assign(hl, { x: M - 150, y: 1240 });
  Object.assign(hr, { x: M + 150, y: 1240 });
  hl.finish();
  hr.finish();
  const cords = put(s, cordsInk(M), 20);
  const T = makeTarget(s, 'making', () => [M - f.cam + MID, 540], 330, null, 430);
  let now = cords; // what lies between the hands
  T.toy = () => {
    s.sfx('tick');
    s.tween(now, { rot: 0.012 }, 0.08).then(() => s.tween(now, { rot: 0 }, 0.3));
  };

  // the hands come, and knot
  await Promise.all([
    cords.write(s, 3.6),
    s.tween(hl, { x: M - 96, y: 640 }, 1.6, ease.out),
    s.tween(hr, { x: M + 84, y: 600 }, 1.9, ease.out),
  ]);
  const knot = async (n = 2) => {
    for (let i = 0; i < n; i++) {
      await Promise.all([s.tween(hl, { x: hl.x + 12, y: hl.y - 8 }, 0.22), s.tween(hr, { x: hr.x - 12, y: hr.y - 6 }, 0.22)]);
      s.sfx('tick');
      await Promise.all([s.tween(hl, { x: hl.x - 12, y: hl.y + 8 }, 0.3), s.tween(hr, { x: hr.x + 12, y: hr.y + 6 }, 0.3)]);
    }
  };
  await knot(2);

  // cords -> rods
  await beat(s, T, async () => {
    const rods = put(s, rodsInk(M), 20);
    now = rods;
    fade(s, cords, 0.9);
    s.tween(hl, { x: M - 330, y: 700 }, 0.8);
    s.tween(hr, { x: M + 316, y: 560 }, 0.8);
    const w = rods.write(s, 2.2);
    for (let i = 0; i < 7; i++) {
      s.sfx('tap', { x: MID - 240 + i * 80 });
      await s.wait(0.3);
    }
    await w;
    await s.wait(0.3);
  });

  // rods -> abacus
  await beat(s, T, async () => {
    const ab = put(s, abacusInk(M), 20);
    fade(s, now, 0.9);
    now = ab;
    s.tween(hl, { x: M - 318, y: 760 }, 0.8);
    s.tween(hr, { x: M + 226, y: 590 }, 0.9);
    const w = ab.write(s, 2.6);
    await s.wait(0.5);
    for (let i = 0; i < 9; i++) {
      s.sfx('clack', { x: MID - 240 + i * 60 });
      await s.wait(0.12 + (i % 3) * 0.1);
    }
    await w;
    // a finger flicks a bead or two
    for (let i = 0; i < 2; i++) {
      await s.tween(hr, { y: hr.y - 16 }, 0.12);
      s.sfx('tick');
      await s.tween(hr, { y: hr.y + 16 }, 0.2);
    }
  });

  // abacus -> loom
  await beat(s, T, async () => {
    const loom = put(s, loomInk(M), 20);
    fade(s, now, 0.9);
    now = loom;
    s.tween(hl, { x: M - 300, y: 640 }, 0.8);
    s.tween(hr, { x: M + 130, y: 600 }, 0.9);
    s.sfx('creak', { dur: 2.4 });
    await loom.write(s, 3);
    // the shuttle is thrown
    for (let i = 0; i < 2; i++) {
      await s.tween(hr, { x: hr.x - 26 }, 0.16);
      s.sfx('knock', { tone: i ? 'jue' : 'gong' });
      await s.tween(hr, { x: hr.x + 26 }, 0.3);
    }
  });

  // loom -> lattice: for the first time, ruled
  const lat = makeLattice(M);
  await beat(s, T, async () => {
    put(s, lat, 20);
    fade(s, now, 1.2);
    now = lat;
    // the hands let go: there is nothing left to hold
    s.tween(hl, { x: M - 420, y: 780 }, 1.6);
    s.tween(hr, { x: M + 420, y: 780 }, 1.6);
    s.sfx('shimmer', { dur: 3, n: 14, tuning: 'pure' });
    await s.tween(lat, { k: 1 }, 2.2, ease.lin);
    await s.tween(lat, { lights: 1 }, 1.4);
    await s.wait(0.5);
  });

  // and out of the lattice, a circle
  await beat(s, T, async () => {
    Object.assign(C, { x: M - f.cam + MID, y: 540, r: 30, k: 0, alpha: 1, light: 0, warm: 0 });
    await s.tween(lat, { gather: 1 }, 1.6);
    s.sfx('pure', { tone: 'gong', dur: 5, attack: 1.2, release: 2.5 });
    await s.tween(C, { k: 1 }, 1.5, ease.io);
    await s.wait(0.5);
    // open hands, come back for the letting go
    const ol = put(s, handInk(true), 30);
    const or = put(s, handInk(true), 30);
    or.sx = -1;
    Object.assign(ol.finish(), { x: M - 150, y: 1100, alpha: 0 });
    Object.assign(or.finish(), { x: M + 150, y: 1100, alpha: 0 });
    fade(s, hl, 0.8);
    fade(s, hr, 0.8);
    s.tween(ol, { alpha: 1, y: 880 }, 1.4, ease.out);
    s.tween(or, { alpha: 1, y: 880 }, 1.4, ease.out);
    s.stinger('wonder');
    s.tween(lat, { gather: 0, lights: 0.45 }, 4);
    s.tween(C, { light: 0.5 }, 4);
    await s.tween(C, { y: 250 }, 4.2, ease.io);
    await s.wait(1.2);
    s.tween(ol, { y: 1000 }, 3);
    s.tween(or, { y: 1000 }, 3);
    retire(s, T);
    s.f.gone.push(lat, ol, or);
  });
}

// ------------------------------------------------------------------ the story

async function direct(s) {
  await making(s);
}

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
    f.C = { x: MID, y: 540, r: 30, k: 0, alpha: 1, light: 0, warm: 0, pulse: 0 };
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
    // what glows, glows from behind, and breathes
    for (const T of f.targets) {
      if (T.glow < 0.01) continue;
      const [x, y] = T.pos();
      const b = 0.62 + 0.38 * Math.sin(s.t * 2.1);
      glow(ctx, x, y, T.glowR * (1 + 0.04 * b), T.cold ? PAL.white : GP, (T.cold ? 0.16 : 0.26) * T.glow * (0.55 + 0.45 * b));
    }
    ctx.save();
    ctx.translate(MID - f.cam, 0);
    for (const it of f.world) it.draw(ctx, s);
    ctx.restore();
    drawRays(ctx, s);
    drawCircle(ctx, s);
  },

  hint(s) {
    return s.f.asking.size ? ['halo'] : null;
  },

  hintAnchor(s) {
    const T = s.f.targets.find((t) => t.asking);
    if (!T) return { x: MID, y: 640 };
    const [x, y] = T.pos();
    return { x, y: y + 40 };
  },

  solve: ['making', 'making', 'making', 'making', 'making'].map((name) => async (s) => {
    await s.until(() => s.f.asking.has(name));
    await s.click(name);
  }),
};
