// The brush: ink strokes and washes on a 2D canvas.
//
// Two families:
//   stroke / wash / blot / dab / dots / line   painted once into a layer when a scene is built (slow is fine, texture matters)
//   quickStroke / quickBlob                    drawn every frame for things that move (fast, no texture pass)
//
// All take a 2D context first and respect its current transform. All are seeded: same arguments, same marks.

import { rng, noise1, clamp, TAU } from './rng.js';
import { PAL, rgba } from './palette.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// ------------------------------------------------------------------ helpers

/**
 * A smooth curve through points. pts: [[x, y] or [x, y, pressure], ...] -> dense [[x, y, pressure], ...] about `step` px apart.
 */
export function smooth(pts, step = 3) {
  const P = pts.map((p) => [p[0], p[1], p[2] ?? 1]);
  if (P.length < 2) return P;
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a, b, c, e) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), p1[2] + (p2[2] - p1[2]) * t]);
    }
  }
  out.push(P[P.length - 1].slice());
  return out;
}

/** Points along a closed loop through pts (smooth), about `step` px apart. Good for organic polygons. */
export function smoothLoop(pts, step = 6) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const m = Math.max(1, Math.ceil(d / step));
    for (let k = 0; k < m; k++) {
      const t = k / m;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (a, b, c, e) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (-a + 3 * b - 3 * c + e) * t3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

/**
 * Keep the corners. Strokes and lines are smoothed, which rounds a rectangle into a blob; pass the points through sharp()
 * first and the brush turns each corner crisply:  stroke(g, sharp([[0, 0], [100, 0], [100, 60]]), {...})
 */
export function sharp(pts, r = 4) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const r1 = Math.min(r, d1 / 3);
    const r2 = Math.min(r, d2 / 3);
    out.push([b[0] + ((a[0] - b[0]) * r1) / d1, b[1] + ((a[1] - b[1]) * r1) / d1], b, [b[0] + ((c[0] - b[0]) * r2) / d2, b[1] + ((c[1] - b[1]) * r2) / d2]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** An ellipse as a polygon (for wash). */
export function ellipsePoly(cx, cy, rx, ry, n = 24, rot = 0) {
  const out = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

let _scratch = null;
function scratchFor(ctx) {
  const c = ctx.canvas;
  if (!_scratch || _scratch.width < c.width || _scratch.height < c.height) {
    _scratch = makeCanvas(Math.max(c.width, _scratch ? _scratch.width : 0), Math.max(c.height, _scratch ? _scratch.height : 0));
  }
  return _scratch;
}

let _grain = null;
/** A tile of speckle used to bite tiny holes into ink, the way paper tooth does. */
function grainPattern(ctx) {
  if (!_grain) {
    const S = 256;
    const c = makeCanvas(S, S);
    const g = c.getContext('2d');
    const img = g.createImageData(S, S);
    const R = rng(4242);
    for (let i = 0; i < S * S; i++) {
      const x = i % S;
      const y = (i / S) | 0;
      // fine speckle, gathered into soft clumps
      const clump = noise1(x * 0.09 + noise1(y * 0.11, 3) * 4, 1) * noise1(y * 0.09 + noise1(x * 0.07, 5) * 4, 2);
      const v = Math.pow(R.f(), 2.2) * (0.35 + 1.6 * clump);
      img.data[i * 4 + 3] = clamp(v, 0, 1) * 255;
    }
    g.putImageData(img, 0, 0);
    _grain = c;
  }
  return ctx.createPattern(_grain, 'repeat');
}

/** Device-space bounding box of points under the context's transform, padded. */
function deviceBox(ctx, pts, pad) {
  const m = ctx.getTransform();
  const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    const x = m.a * p[0] + m.c * p[1] + m.e;
    const y = m.b * p[0] + m.d * p[1] + m.f;
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  const P = pad * sc + 3;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const bx = Math.max(0, Math.floor(x0 - P));
  const by = Math.max(0, Math.floor(y0 - P));
  const bw = Math.min(W, Math.ceil(x1 + P)) - bx;
  const bh = Math.min(H, Math.ceil(y1 + P)) - by;
  return { m, bx, by, bw, bh, sc };
}

/** Run `paint(sctx)` on a scratch layer under ctx's transform, then lay the result onto ctx at `alpha` (so overlaps inside one mark do not double up). */
function viaScratch(ctx, pts, pad, alpha, paint, blend) {
  const box = deviceBox(ctx, pts, pad);
  if (box.bw <= 0 || box.bh <= 0) return;
  const sc = scratchFor(ctx);
  const s = sc.getContext('2d');
  s.save();
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-over';
  s.globalAlpha = 1;
  s.clearRect(box.bx, box.by, box.bw, box.bh);
  s.setTransform(box.m);
  paint(s, box);
  s.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  if (blend) ctx.globalCompositeOperation = blend;
  ctx.drawImage(sc, box.bx, box.by, box.bw, box.bh, box.bx, box.by, box.bw, box.bh);
  ctx.restore();
}

function biteGrain(s, box, amount) {
  if (amount <= 0) return;
  s.save();
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'destination-out';
  s.globalAlpha = clamp(amount, 0, 1);
  s.fillStyle = grainPattern(s);
  s.fillRect(box.bx, box.by, box.bw, box.bh);
  s.restore();
}

// ------------------------------------------------------------------ stroke

/** Geometry of a brush stroke: centre line samples, half widths, edges. */
function ribbon(pts, o) {
  const { w = 8, taper = [0.12, 0.3], tip = [0.4, 0.04], wobble = 0.5, jitter = 0, seed = 1, bleed = 0.5 } = o;
  const P = smooth(pts, o.step ?? 2.5);
  const n = P.length;
  const len = new Float32Array(n);
  for (let i = 1; i < n; i++) len[i] = len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const total = len[n - 1] || 1;
  const half = new Float32Array(n);
  const L = [];
  const Rt = [];
  const C = [];
  const s1 = (seed * 131) | 0;
  for (let i = 0; i < n; i++) {
    const t = len[i] / total;
    // taper: ease from tip[0] to 1 over the first taper[0], from 1 to tip[1] over the last taper[1]
    let k = 1;
    if (taper[0] > 0 && t < taper[0]) {
      const u = t / taper[0];
      k = tip[0] + (1 - tip[0]) * Math.sin((u * Math.PI) / 2);
    }
    if (taper[1] > 0 && t > 1 - taper[1]) {
      const u = (1 - t) / taper[1];
      k = Math.min(k, tip[1] + (1 - tip[1]) * Math.pow(Math.sin((u * Math.PI) / 2), 0.8));
    }
    k *= P[i][2];
    k *= 1 + (noise1(len[i] * 0.035, s1) - 0.5) * 0.5 * wobble;
    half[i] = Math.max(0.25, w * 0.5 * k);
    // direction
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const nx = -dy;
    const ny = dx;
    let cx = P[i][0];
    let cy = P[i][1];
    if (jitter) {
      const j = (noise1(len[i] * 0.02, s1 + 9) - 0.5) * 2 * jitter;
      cx += nx * j;
      cy += ny * j;
    }
    const e1 = (noise1(len[i] * 0.21, s1 + 3) - 0.5) * bleed * Math.sqrt(w);
    const e2 = (noise1(len[i] * 0.21, s1 + 5) - 0.5) * bleed * Math.sqrt(w);
    C.push([cx, cy, nx, ny]);
    L.push([cx + nx * (half[i] + e1), cy + ny * (half[i] + e1)]);
    Rt.push([cx - nx * (half[i] + e2), cy - ny * (half[i] + e2)]);
  }
  return { C, L, Rt, half, len, total, n };
}

function fillRibbon(c, g, inset = 0) {
  c.beginPath();
  const { C, half, n } = g;
  if (inset === 0) {
    c.moveTo(g.L[0][0], g.L[0][1]);
    for (let i = 1; i < n; i++) c.lineTo(g.L[i][0], g.L[i][1]);
    for (let i = n - 1; i >= 0; i--) c.lineTo(g.Rt[i][0], g.Rt[i][1]);
  } else {
    for (let i = 0; i < n; i++) {
      const h = half[i] * (1 - inset);
      const x = C[i][0] + C[i][2] * h;
      const y = C[i][1] + C[i][3] * h;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    for (let i = n - 1; i >= 0; i--) {
      const h = half[i] * (1 - inset);
      c.lineTo(C[i][0] - C[i][2] * h, C[i][1] - C[i][3] * h);
    }
  }
  c.closePath();
  c.fill();
}

/**
 * An ink stroke through pts.
 *
 *   w        widest width in px (default 8)
 *   color    (default ink)        alpha  (default 0.88)
 *   taper    [in, out] share of the length over which the stroke swells and thins (default [0.12, 0.3])
 *   tip      [start, end] width at the very ends as a share of w: 0 a point, 1 blunt (default [0.4, 0.04])
 *   dry      0..1 how dry the brush is: streaks of bare paper, more toward the end (default 0)
 *   wobble   0..1 unevenness of the width (default 0.5)
 *   jitter   px of slow sideways wander of the hand (default 0)
 *   bleed    roughness of the edge (default 0.5)
 *   grain    0..1 how much the paper's tooth shows through (default 0.35)
 *   core     0..1 a darker core down the middle, like a loaded brush (default 0.3)
 *   seed
 * A point may carry pressure as a third number: [x, y, 0.6].
 */
export function stroke(ctx, pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const { w = 8, color = PAL.ink, alpha = 0.88, dry = 0, grain = 0.35, core = 0.3, seed = 1 } = o;
  const g = ribbon(pts, o);
  const all = g.L.concat(g.Rt);
  viaScratch(ctx, all, 2, alpha, (s, box) => {
    s.fillStyle = color;
    fillRibbon(s, g);
    if (dry > 0) {
      // bristles that ran out of ink leave streaks of paper
      s.globalCompositeOperation = 'destination-out';
      s.lineCap = 'butt';
      const count = Math.round(clamp(w / 1.6, 5, 36));
      const R = rng(seed * 7 + 11);
      for (let b = 0; b < count; b++) {
        const u = -1 + (2 * (b + 0.5)) / count;
        const lean = R.r(-0.25, 0.25) + (Math.abs(u) > 0.7 ? 0.12 : 0); // edges dry first
        const sb = (seed * 31 + b * 13) | 0;
        let open = false;
        s.lineWidth = Math.max(0.6, (w / count) * R.r(0.5, 1.4));
        s.globalAlpha = R.r(0.3, 0.95);
        for (let i = 0; i < g.n; i++) {
          const t = g.len[i] / g.total;
          const dryness = dry * (0.25 + 1.0 * t) + lean * dry;
          // long streaks (a bristle stays dry for a while), frayed a little at their ends
          const gap = noise1(g.len[i] * 0.014 + b * 7.3, sb) * 0.85 + noise1(g.len[i] * 0.16, sb + 1) * 0.15 < dryness;
          const x = g.C[i][0] + g.C[i][2] * g.half[i] * u;
          const y = g.C[i][1] + g.C[i][3] * g.half[i] * u;
          if (gap) {
            if (!open) {
              s.beginPath();
              s.moveTo(x, y);
              open = true;
            } else s.lineTo(x, y);
          } else if (open) {
            s.stroke();
            open = false;
          }
        }
        if (open) s.stroke();
      }
      s.globalAlpha = 1;
      s.globalCompositeOperation = 'source-over';
    }
    biteGrain(s, box, grain * (0.6 + dry));
  });
  if (core > 0 && w > 3) {
    // the loaded heart of the stroke, a little darker
    ctx.save();
    ctx.globalAlpha = alpha * core * 0.5;
    ctx.fillStyle = color;
    fillRibbon(ctx, g, 0.45);
    ctx.restore();
  }
}

/** A thin, slightly unsteady contour line. Shorthand for a narrow stroke. */
export function line(ctx, pts, o = {}) {
  stroke(ctx, pts, { w: 2.4, taper: [0.1, 0.2], tip: [0.5, 0.2], core: 0, grain: 0.25, jitter: 0.6, alpha: 0.85, ...o });
}

/**
 * A stroke for things that move: drawn directly, every frame if need be. No dryness or grain. Same options as stroke otherwise.
 */
export function quickStroke(ctx, pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const g = ribbon(pts, { step: 5, bleed: 0, wobble: 0.2, ...o });
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 0.9;
  ctx.fillStyle = o.color ?? PAL.ink;
  fillRibbon(ctx, g);
  ctx.restore();
}

// ------------------------------------------------------------------ wash

function deformPoly(poly, soft, depth, spread, R) {
  // Tyler Hobbs's watercolour trick: displace the midpoint of every edge, recursively. `soft[i]` scales how loose each edge is.
  let pts = poly;
  let sf = soft;
  for (let d = 0; d < depth; d++) {
    const np = [];
    const ns = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const sa = sf[i];
      const sb = sf[(i + 1) % n];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const s = (sa + sb) * 0.5;
      const mag = R.g() * len * spread * s;
      const ang = Math.atan2(dy, dx) + Math.PI / 2 + R.g() * 0.6;
      np.push(a, [(a[0] + b[0]) / 2 + Math.cos(ang) * mag, (a[1] + b[1]) / 2 + Math.sin(ang) * mag]);
      ns.push(sa, s * R.r(0.75, 1.15));
    }
    pts = np;
    sf = ns;
  }
  return { pts, soft: sf };
}

function fillPoly(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fill();
}

/**
 * A watercolour wash filling a polygon: many thin layers, each with a slightly different edge, so the middle is even and the edge soft.
 *
 *   color, alpha   (alpha is what the middle reaches; default 0.5)
 *   layers         (default 22; more is smoother)
 *   spread         0..0.5 how far the edge wanders, as a share of edge length (default 0.12). 0.03 is crisp, 0.3 is fog.
 *   soft           [min, max] per-corner looseness (default [0.4, 1.6]): some edges stay crisp, others feather
 *   grain          0..1 paper tooth (default 0.3)
 *   edge           0..1 a darker rim where the puddle dried (default 0)
 *   fade           { from: [x, y], to: [x, y], a0: 1, a1: 0 }  the wash thins from `from` to `to` (mountains into mist)
 *   seed
 */
export function wash(ctx, poly, o = {}) {
  if (!poly || poly.length < 3) return;
  const { color = PAL.ink, alpha = 0.5, layers = 22, spread = 0.12, soft = [0.4, 1.6], grain = 0.3, edge = 0, fade = null, seed = 1, blend = null } = o;
  const R = rng(seed * 3 + 5);
  const sf0 = poly.map(() => R.r(soft[0], soft[1]));
  const base = deformPoly(poly, sf0, 2, spread * 0.7, R);
  // Paint the layers strongly on the scratch sheet and lay the sheet down thinly. Many layers each at a tiny alpha get
  // rounded by the canvas's 8 bits and come out the wrong colour (a pale ochre turned pink, a pale gold turned grey).
  const want = clamp(alpha, 0, 0.995);
  const body = Math.max(want, 0.6);
  const a = 1 - Math.pow(1 - body, 1 / layers);
  // generous pad: edges wander
  let maxEdge = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    maxEdge = Math.max(maxEdge, Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  viaScratch(
    ctx,
    poly,
    maxEdge * spread * 3 + 12,
    want / body,
    (s, box) => {
      s.fillStyle = color;
      s.globalAlpha = a;
      for (let l = 0; l < layers; l++) {
        const d = deformPoly(base.pts, base.soft, 2, spread, R);
        fillPoly(s, d.pts);
      }
      if (edge > 0) {
        s.globalAlpha = edge * body * 0.5;
        s.strokeStyle = color;
        s.lineWidth = 1.6;
        s.lineJoin = 'round';
        s.beginPath();
        const e = base.pts;
        s.moveTo(e[0][0], e[0][1]);
        for (let i = 1; i < e.length; i++) s.lineTo(e[i][0], e[i][1]);
        s.closePath();
        s.stroke();
      }
      s.globalAlpha = 1;
      if (fade) {
        const gr = s.createLinearGradient(fade.from[0], fade.from[1], fade.to[0], fade.to[1]);
        const a0 = fade.a0 ?? 1;
        const a1 = fade.a1 ?? 0;
        gr.addColorStop(0, `rgba(0,0,0,${a0})`);
        if (fade.mid !== undefined) gr.addColorStop(fade.midAt ?? 0.5, `rgba(0,0,0,${fade.mid})`);
        gr.addColorStop(1, `rgba(0,0,0,${a1})`);
        s.globalCompositeOperation = 'destination-in';
        s.fillStyle = gr;
        // filled in the layer's own coordinates, so the fade follows the context's transform (a sprite's scale, a mirror)
        let fx0 = Infinity;
        let fy0 = Infinity;
        let fx1 = -Infinity;
        let fy1 = -Infinity;
        for (const p of poly) {
          fx0 = Math.min(fx0, p[0]);
          fy0 = Math.min(fy0, p[1]);
          fx1 = Math.max(fx1, p[0]);
          fy1 = Math.max(fy1, p[1]);
        }
        const fp = maxEdge * spread * 3 + 40;
        s.fillRect(fx0 - fp, fy0 - fp, fx1 - fx0 + fp * 2, fy1 - fy0 + fp * 2);
        s.globalCompositeOperation = 'source-over';
      }
      biteGrain(s, box, grain);
    },
    blend,
  );
}

/** A round wash: blot(ctx, x, y, r, opts). `squash` flattens it (ry = r * squash). Options as wash. */
export function blot(ctx, x, y, r, o = {}) {
  wash(ctx, ellipsePoly(x, y, r, r * (o.squash ?? 1), o.sides ?? 14, o.rot ?? 0), { spread: 0.18, ...o });
}

/**
 * A soft glow or a soft shade: a radial gradient from `alpha` in the middle to nothing at r. Cheap enough for every frame.
 */
export function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.5, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

// ------------------------------------------------------------------ small marks

/**
 * One touch of the brush tip: a short leaf-shaped mark at (x, y) pointing along `rot`.
 *   len (default 14), w (default 6), color, alpha, fast: true draws without the texture pass (for hundreds of leaves)
 */
export function dab(ctx, x, y, o = {}) {
  const { len = 14, w = 6, rot = 0, color = PAL.ink, alpha = 0.85, fast = true, bend = 0, seed = 1 } = o;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const mx = x + c * len * 0.5 - s * bend;
  const my = y + s * len * 0.5 + c * bend;
  const pts = [
    [x, y],
    [mx, my],
    [x + c * len, y + s * len],
  ];
  const opt = { w, color, alpha, taper: [0.35, 0.6], tip: [0.25, 0.02], wobble: 0.3, bleed: 0.3, core: 0, seed, step: 2 };
  if (fast) quickStroke(ctx, pts, opt);
  else stroke(ctx, pts, { ...opt, grain: 0.3 });
}

/**
 * Moss dots and pepper dots (dian): `n` small blunt dabs scattered in an ellipse.
 *   rx, ry, size [min, max], color, alpha [min, max], seed, flat: true keeps them horizontal like classic moss dots
 */
export function dots(ctx, x, y, o = {}) {
  const { n = 12, rx = 30, ry = 12, size = [2, 5], color = PAL.ink, alpha = [0.5, 0.9], seed = 1, flat = true } = o;
  const R = rng(seed * 5 + 1);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = R.r(TAU);
    const d = Math.sqrt(R.f());
    const px = x + Math.cos(a) * rx * d;
    const py = y + Math.sin(a) * ry * d;
    const r = R.r(size[0], size[1]);
    ctx.globalAlpha = R.r(alpha[0], alpha[1]);
    ctx.beginPath();
    ctx.ellipse(px, py, r * R.r(1.0, 1.7), r * R.r(0.6, 1.0), flat ? R.r(-0.3, 0.3) : R.r(TAU), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Flecks thrown from the brush: `n` tiny dots around (x, y) within r, denser near the middle. */
export function splatter(ctx, x, y, r, n = 20, o = {}) {
  const { color = PAL.ink, alpha = 0.6, size = [0.6, 2.4], seed = 1 } = o;
  const R = rng(seed * 9 + 2);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = R.r(TAU);
    const d = Math.pow(R.f(), 1.6) * r;
    ctx.globalAlpha = alpha * R.r(0.4, 1);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R.r(size[0], size[1]), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A soft-edged flat shape for things that move (a body, a shadow). Direct fill, no texture: quickBlob(ctx, pts, color, alpha).
 * pts is a closed loop of a few points; it is smoothed.
 */
export function quickBlob(ctx, pts, color = PAL.ink, alpha = 1) {
  const P = smoothLoop(pts, 5);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  fillPoly(ctx, P);
  ctx.restore();
}

/** Trace a smooth closed loop as the current path (then fill, stroke or clip yourself). */
export function loopPath(ctx, pts, step = 5) {
  const P = smoothLoop(pts, step);
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath();
}

/** Trace a smooth open curve as the current path. */
export function curvePath(ctx, pts, step = 5) {
  const P = smooth(pts, step);
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
}
