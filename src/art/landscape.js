// Land, water and sky, in the manner of ink landscape: mountains that fade into mist, rocks with a dark side, quiet water.
// All painted once into a scene layer. Seeded.

import { rng, noise1, fbm1, clamp, TAU } from './rng.js';
import { PAL, rgba, mix } from './palette.js';
import { stroke, wash, blot, dots, line, ellipsePoly, smoothLoop } from './brush.js';

/**
 * A mountain or a range, darkest at the ridge and thinning into mist below.
 *
 *   peaks    [[x, height, halfWidth], ...]   one entry per summit
 *   baseY    where the foot of the mountain is (the wash has thinned to nothing by here, unless fadeTo says otherwise)
 *   x0, x1   horizontal extent (default: a little beyond the peaks)
 *   color    (default indigo)         alpha (default 0.6)
 *   rough    0..2 cragginess of the ridge (default 1)
 *   steep    how pointed the summits are: 1 gentle hills .. 2.2 needle peaks (default 1.5)
 *   fadeTo   y where the wash has thinned to `foot` (default baseY)       foot: alpha share left at the foot (default 0)
 *   texture  0..1 dry texture strokes down the slopes (default 0.5)
 *   trees    0..1 tiny trees along the ridge (default 0)
 *   shade    0..1 a darker flank on the left of each summit (default 0.4)
 *   seed
 * Returns the ridge as points, should you want to plant something on it.
 */
export function mountain(ctx, o = {}) {
  const { peaks = [[960, 300, 300]], baseY = 800, color = PAL.indigo, alpha = 0.6, rough = 1, steep = 1.5, texture = 0.5, trees = 0, shade = 0.4, seed = 1, foot = 0 } = o;
  const R = rng(seed * 13 + 1);
  const x0 = o.x0 ?? Math.min(...peaks.map((p) => p[0] - p[2] * 2.2));
  const x1 = o.x1 ?? Math.max(...peaks.map((p) => p[0] + p[2] * 2.2));
  const heightAt = (x) => {
    let h = 0;
    for (const [px, ph, pw] of peaks) {
      const u = Math.abs(x - px) / pw;
      h = Math.max(h, ph * Math.exp(-Math.pow(u, steep) * 1.6));
    }
    const env = clamp(h / 60, 0, 1);
    h += (fbm1(x * 0.006 + seed * 3.1, 4, seed) - 0.5) * 90 * rough * env;
    h += (noise1(x * 0.05, seed + 5) - 0.5) * 16 * rough * env;
    return Math.max(0, h);
  };
  const ridge = [];
  for (let x = x0; x <= x1; x += 7) ridge.push([x, baseY - heightAt(x)]);
  let top = Infinity;
  for (const p of ridge) top = Math.min(top, p[1]);
  const fadeTo = o.fadeTo ?? baseY;
  const poly = [...ridge, [x1, baseY + 40], [x0, baseY + 40]];
  wash(ctx, poly, { color, alpha, spread: 0.012, layers: 14, seed: seed + 1, grain: 0.35, fade: { from: [0, top], to: [0, fadeTo], a0: 1, mid: 0.72, midAt: 0.45, a1: foot } });
  // the shaded flank of each summit
  if (shade > 0) {
    for (const [px, ph, pw] of peaks) {
      const pts = [];
      for (let x = px - pw * 0.9; x <= px + pw * 0.08; x += 9) pts.push([x, baseY - heightAt(x)]);
      if (pts.length < 3) continue;
      const peakY = baseY - heightAt(px);
      const fl = [...pts, [px + pw * 0.22, peakY + ph * 0.55], [px - pw * 0.25, peakY + ph * 0.8], [px - pw * 0.8, peakY + ph * 0.9]];
      wash(ctx, fl, { color, alpha: alpha * shade, spread: 0.06, layers: 12, seed: seed + px, grain: 0.4, fade: { from: [0, peakY], to: [0, peakY + ph * 0.95], a0: 1, a1: 0 } });
    }
  }
  // texture strokes following the fall of the slope
  if (texture > 0) {
    const n = Math.round(((x1 - x0) / 26) * texture);
    for (let i = 0; i < n; i++) {
      const x = R.r(x0, x1);
      const h = heightAt(x);
      if (h < 30) continue;
      const slope = (heightAt(x + 12) - heightAt(x - 12)) / 24;
      const y = baseY - h + R.r(4, h * 0.45);
      const len = R.r(18, 60) * clamp(h / 200, 0.4, 1.2);
      const dx = -slope * len * 0.5 + R.r(-6, 6);
      stroke(ctx, [[x, y], [x + dx * 0.5, y + len * 0.5], [x + dx, y + len]], { w: R.r(1.5, 4), color, alpha: alpha * R.r(0.25, 0.6), dry: 0.5, taper: [0.2, 0.6], seed: i + seed * 7, grain: 0.5, core: 0 });
    }
  }
  if (trees > 0) {
    // far trees: small upright ticks gathered in stands, darker than the slope they stand on
    const dark = mix(color, PAL.ink, 0.45);
    let stand = 0;
    ctx.save();
    ctx.strokeStyle = dark;
    ctx.lineCap = 'round';
    for (const p of ridge) {
      if (stand <= 0 && R.chance(trees * 0.07)) stand = R.i(3, 9);
      if (stand <= 0) continue;
      stand--;
      for (let k = 0; k < 2; k++) {
        const h = R.r(5, 13);
        const bx = p[0] + R.r(-3, 3);
        const by = p[1] + R.r(0, 14);
        ctx.globalAlpha = alpha * R.r(0.45, 0.9);
        ctx.lineWidth = R.r(1.6, 3.4);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + R.r(-1, 1), by - h);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  return ridge;
}

/**
 * Mist: a long soft bank of bare paper laid over whatever is there.  mist(ctx, { x, y, w, h, alpha, color, seed })
 * (x, y) is the middle of the bank. Use it to cut the feet off mountains and to part one distance from the next.
 */
export function mist(ctx, o = {}) {
  const { x = 960, y = 600, w = 1400, h = 120, alpha = 0.85, color = PAL.paper, seed = 1 } = o;
  const R = rng(seed * 17 + 3);
  // many soft round breaths of paper colour along the bank, thickest in the middle
  const n = Math.max(6, Math.round(w / (h * 0.55)));
  ctx.save();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const u = (i + R.r(-0.3, 0.3)) / (n - 1);
      const env = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.6);
      const px = x - w / 2 + w * u;
      const py = y + R.r(-0.18, 0.18) * h;
      const r = h * R.r(0.75, 1.3) * (0.5 + 0.5 * env);
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      const a = alpha * 0.55 * env;
      g.addColorStop(0, rgba(color, a));
      g.addColorStop(0.55, rgba(color, a * 0.55));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(R.r(1.5, 2.6), R.r(0.5, 0.75));
      ctx.translate(-px, -py);
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * A rock: a faceted boulder with a lit top and a dark side, outlined with a dry brush.
 *
 *   (x, y) is the middle of its foot; w, h its size.
 *   color (default a warm grey)   alpha (0.7)   moss: 0..1 moss dots on top   lean: -1..1 pushes the top sideways
 *   line: 0..1 strength of the ink outline (default 1)
 * Returns { poly, top: [x, y] } in the same coordinates (poly is handy as a hit shape).
 */
export function rock(ctx, x, y, w, h, o = {}) {
  const { color = PAL.inkMid, alpha = 0.7, moss = 0, lean = 0, seed = 1, line: ln = 1, sides = 7 } = o;
  const R = rng(seed * 19 + 7);
  // a lumpy half-loop from the left foot over the top to the right foot
  const pts = [];
  for (let i = 0; i <= sides; i++) {
    const a = Math.PI - (Math.PI * i) / sides;
    const rr = 1 + R.r(-0.16, 0.16);
    const px = Math.cos(a) * w * 0.5 * rr + lean * w * 0.25 * Math.sin(a);
    const py = -Math.sin(a) * h * rr * (0.9 + 0.1 * Math.sin(a));
    pts.push([x + px, y + py]);
  }
  pts[0][1] = y + R.r(0, 4);
  pts[sides][1] = y + R.r(0, 4);
  const poly = [...pts, [x + w * 0.3, y + h * 0.06], [x - w * 0.3, y + h * 0.07]];
  wash(ctx, poly, { color, alpha: alpha * 0.8, spread: 0.035, layers: 14, seed, grain: 0.45 });
  // dark side: the left and the underside
  const mid = pts[Math.floor(sides * 0.45)];
  const dark = [pts[0], pts[1], pts[2], [mid[0] - w * 0.08, mid[1] + h * 0.35], [x + w * 0.05, y - h * 0.12], [x + w * 0.3, y + h * 0.04], [x - w * 0.3, y + h * 0.06]];
  wash(ctx, dark, { color: mix(color, PAL.ink, 0.5), alpha: alpha * 0.55, spread: 0.07, layers: 12, seed: seed + 2, grain: 0.5 });
  if (ln > 0) {
    // outline: heavy and dry on the dark side, lighter over the top
    stroke(ctx, [pts[0], pts[1], pts[2], pts[3]], { w: 5.5 * ln * clamp(w / 160, 0.5, 1.6), dry: 0.45, seed: seed + 3, taper: [0.1, 0.4], alpha: 0.85 });
    stroke(ctx, pts.slice(2), { w: 3 * ln * clamp(w / 160, 0.5, 1.6), dry: 0.5, seed: seed + 4, taper: [0.3, 0.4], alpha: 0.75 });
    // a crease or two
    const c1 = pts[Math.floor(sides * 0.6)];
    stroke(ctx, [c1, [c1[0] - w * 0.1, c1[1] + h * 0.3], [c1[0] - w * 0.04, c1[1] + h * 0.6]], { w: 2.2 * ln, dry: 0.6, seed: seed + 5, alpha: 0.5, core: 0 });
    if (w > 90) {
      const c2 = pts[Math.floor(sides * 0.3)];
      stroke(ctx, [[c2[0] + w * 0.05, c2[1] + h * 0.1], [c2[0] + w * 0.12, c2[1] + h * 0.4]], { w: 1.8 * ln, dry: 0.6, seed: seed + 6, alpha: 0.4, core: 0 });
    }
  }
  let top = pts[0];
  for (const p of pts) if (p[1] < top[1]) top = p;
  if (moss > 0) {
    dots(ctx, top[0] + w * 0.04, top[1] + h * 0.1, { n: Math.round(6 + w * 0.12 * moss), rx: w * 0.3, ry: h * 0.1, size: [1.6, 4.2], color: PAL.mossDeep, alpha: [0.5, 0.95], seed: seed + 8 });
    dots(ctx, top[0] + w * 0.02, top[1] + h * 0.08, { n: Math.round(4 + w * 0.06 * moss), rx: w * 0.24, ry: h * 0.07, size: [1.4, 3.4], color: PAL.moss, alpha: [0.6, 1], seed: seed + 9 });
  }
  return { poly: poly.map((p) => [p[0] - x, p[1] - y]), top };
}

/**
 * Ground: a brushed edge with a wash beneath it that thins downward.
 *   pts     the line of the ground, left to right
 *   depth   how far below the line the wash reaches (default 160)
 *   color (ochre), alpha (0.3), line: width of the ink edge (default 6; 0 for none)
 */
export function ground(ctx, pts, o = {}) {
  const { depth = 160, color = PAL.ochre, alpha = 0.3, line: lw = 6, seed = 1, dry = 0.5 } = o;
  const a = pts[0];
  const b = pts[pts.length - 1];
  let top = Infinity;
  for (const p of pts) top = Math.min(top, p[1]);
  wash(ctx, [...pts, [b[0], b[1] + depth], [a[0], a[1] + depth]], { color, alpha, spread: 0.02, layers: 12, seed, grain: 0.4, fade: { from: [0, top], to: [0, top + depth], a0: 1, mid: 0.55, a1: 0 } });
  if (lw > 0) stroke(ctx, pts, { w: lw, dry, seed: seed + 1, taper: [0.05, 0.15], wobble: 0.8, alpha: 0.85 });
}

/**
 * Still or slow water inside a polygon: a pale wash and a few thin horizontal lines.
 *   color (water), alpha (0.45), lines: how many ripple lines (default by area), seed
 */
export function water(ctx, poly, o = {}) {
  const { color = PAL.water, alpha = 0.45, seed = 1 } = o;
  const R = rng(seed * 23 + 1);
  wash(ctx, poly, { color, alpha, spread: 0.03, layers: 14, seed, grain: 0.3 });
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of poly) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const n = o.lines ?? Math.round(((x1 - x0) * (y1 - y0)) / 9000);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(poly[0][0], poly[0][1]);
  for (const p of poly) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < n; i++) {
    const y = R.r(y0, y1);
    const k = (y - y0) / (y1 - y0 || 1);
    const len = R.r(30, 120) * (0.5 + k);
    const x = R.r(x0, x1 - len);
    line(ctx, [[x, y], [x + len * 0.5, y + R.r(-2, 2)], [x + len, y]], { w: R.r(1, 2.2), color: R.chance(0.4) ? '#ffffff' : mix(color, PAL.ink, 0.35), alpha: R.r(0.3, 0.7), seed: i + seed });
  }
  ctx.restore();
}

/**
 * The Circle as it hangs in the sky: a perfect white disc. The sky around it is washed a little darker so the white shows
 * (painters call it "clouding the sky to bring out the moon"). Nothing else in the game is drawn with a compass.
 *   r        radius          sky: 0..1 strength of the wash around it (default 0.5)     skyColor (default indigo)
 */
export function theCircle(ctx, x, y, r, o = {}) {
  const { sky = 0.5, skyColor = PAL.inkSoft, seed = 1 } = o;
  if (sky > 0) {
    const R = rng(seed * 61 + 7);
    ctx.save();
    // a graded breath of grey, deepest beside the disc, drifting a little off centre like a real wash
    for (let i = 0; i < 5; i++) {
      const ox = x + R.r(-0.5, 0.5) * r;
      const oy = y + R.r(-0.35, 0.35) * r;
      const rr = r * R.r(2.6, 4.2);
      const g = ctx.createRadialGradient(ox, oy, r * 0.5, ox, oy, rr);
      g.addColorStop(0, rgba(skyColor, 0.085 * sky));
      g.addColorStop(0.4, rgba(skyColor, 0.045 * sky));
      g.addColorStop(1, rgba(skyColor, 0));
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(R.r(1.1, 1.7), R.r(0.75, 1));
      ctx.translate(-ox, -oy);
      ctx.fillRect(ox - rr, oy - rr, rr * 2, rr * 2);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = PAL.white;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba(PAL.inkMid, 0.55);
  ctx.lineWidth = Math.max(0.8, r * 0.012);
  ctx.stroke();
  ctx.restore();
}

/** A few birds far off: small ticks of the brush.  birds(ctx, x, y, n, { spread, size, seed }) */
export function birds(ctx, x, y, n = 5, o = {}) {
  const { spread = 120, size = 10, seed = 1, color = PAL.inkSoft } = o;
  const R = rng(seed * 29 + 5);
  for (let i = 0; i < n; i++) {
    const bx = x + R.r(-spread, spread);
    const by = y + R.r(-spread * 0.4, spread * 0.4);
    const s = size * R.r(0.6, 1.3);
    const up = R.r(0.2, 0.6);
    line(ctx, [[bx - s, by - s * up * 0.3], [bx - s * 0.4, by - s * up], [bx, by], [bx + s * 0.4, by - s * up], [bx + s, by - s * up * 0.3]], { w: 1.8, color, alpha: 0.7, seed: i + seed, jitter: 0 });
  }
}

/** A puddle or a pond's sheen seen flat on the ground: an ellipse of water with a light edge. */
export function puddle(ctx, x, y, rx, ry, o = {}) {
  const { color = PAL.water, alpha = 0.5, seed = 1 } = o;
  blot(ctx, x, y, rx, { squash: ry / rx, color, alpha, spread: 0.08, seed, grain: 0.2 });
  line(ctx, [[x - rx * 0.5, y - ry * 0.2], [x, y - ry * 0.35], [x + rx * 0.4, y - ry * 0.25]], { w: 1.6, color: '#ffffff', alpha: 0.7, seed });
}
