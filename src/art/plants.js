// Things that grow: pine, bamboo, broadleaf trees, grass, reeds, ferns, mushrooms. Painted once into a layer or a sprite. Seeded.

import { rng, noise1, clamp, TAU } from './rng.js';
import { PAL, rgba, mix } from './palette.js';
import { stroke, wash, blot, dab, dots, line, quickStroke, ellipsePoly } from './brush.js';

/**
 * A fan of pine needles: the classic wheel of short strokes around a point, with a faint green breath behind it.
 */
function needleFan(ctx, x, y, r, R, o) {
  const { color = PAL.pine, alpha = 0.85, up = -Math.PI / 2, arc = 2.6, green = 0.5 } = o;
  if (green > 0) blot(ctx, x, y - r * 0.2, r * 1.0, { color: PAL.malachite, alpha: 0.2 * green, spread: 0.3, layers: 8, grain: 0.3, seed: x + y, squash: 0.7 });
  const n = Math.round(clamp(r * 0.55, 7, 20));
  for (let i = 0; i < n; i++) {
    const a = up - arc / 2 + (arc * (i + R.r(-0.3, 0.3))) / (n - 1);
    const len = r * R.r(0.7, 1.1);
    quickStroke(ctx, [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: clamp(r * 0.07, 1.2, 2.6), color, alpha: alpha * R.r(0.6, 1), taper: [0.1, 0.7], tip: [0.8, 0.05], step: 4 });
  }
}

/**
 * A pine. (x, y) is the foot of the trunk, h its height.
 *
 *   lean      -1..1 how much the whole tree leans (default a little)
 *   crooked   0..2 how much the trunk twists (default 1)
 *   spread    how far the branches reach, as a share of h (default 0.45)
 *   fans      size of the needle fans as a share of h (default 0.07)
 *   color     needles (default pine green-black); trunk is ink
 *   alpha     overall strength (use 0.5 for a pine in the middle distance)
 *   bare      0..1 share of branches left without needles (an old tree)
 * Returns { trunk: [[x, y], ...], tips: [[x, y], ...] } (branch ends, to perch things on).
 */
export function pine(ctx, x, y, h, o = {}) {
  const { lean = 0.15, crooked = 1, spread = 0.45, fans = 0.07, color = PAL.pine, alpha = 1, bare = 0, seed = 1, green = 0.5, branches = null } = o;
  const R = rng(seed * 31 + 3);
  // the trunk: a wandering line, thick at the foot
  const trunk = [];
  const steps = 9;
  let cx = x;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    cx = x + lean * h * t * t * 0.9 + (noise1(t * 3.1 + seed, seed) - 0.5) * h * 0.22 * crooked * Math.sin(Math.PI * Math.min(1, t * 1.2));
    trunk.push([cx, y - h * t, 1 - t * 0.72]);
  }
  const tw = clamp(h * 0.075, 5, 46);
  stroke(ctx, trunk, { w: tw, color: PAL.inkWarm, alpha: 0.9 * alpha, dry: 0.42, taper: [0, 0.2], tip: [1, 0.3], wobble: 1, seed, grain: 0.5 });
  // bark: little scales
  const scales = Math.round(h / 16);
  for (let i = 0; i < scales; i++) {
    const t = R.r(0.02, 0.8);
    const k = Math.floor(t * steps);
    const p = trunk[k];
    const q = trunk[k + 1];
    const f = t * steps - k;
    const px = p[0] + (q[0] - p[0]) * f + R.r(-0.3, 0.3) * tw * (1 - t * 0.7);
    const py = p[1] + (q[1] - p[1]) * f;
    line(ctx, [[px - 4, py - 3], [px, py + 3], [px + 4, py - 2]], { w: 1.6, color: PAL.paperDark, alpha: 0.5 * alpha, seed: i });
  }
  // roots gripping the ground
  for (const s of [-1, 1]) stroke(ctx, [[x + s * tw * 0.2, y - tw * 0.6], [x + s * tw * 0.9, y - tw * 0.1], [x + s * tw * 1.6, y + tw * 0.15]], { w: tw * 0.4, color: PAL.inkWarm, alpha: 0.8 * alpha, dry: 0.4, seed: seed + s + 5, taper: [0, 0.6] });
  // branches, alternating sides, longest in the middle of the crown
  const tips = [];
  const nb = branches ?? Math.round(clamp(h / 70, 4, 9));
  for (let i = 0; i < nb; i++) {
    const t = 0.38 + (0.6 * i) / (nb - 1 || 1) + R.r(-0.03, 0.03);
    const k = Math.min(steps - 1, Math.floor(t * steps));
    const f = t * steps - k;
    const bx = trunk[k][0] + (trunk[k + 1][0] - trunk[k][0]) * f;
    const by = trunk[k][1] + (trunk[k + 1][1] - trunk[k][1]) * f;
    const side = (i % 2 ? 1 : -1) * (R.chance(0.15) ? -1 : 1);
    const len = h * spread * (0.45 + 0.75 * Math.sin(Math.PI * clamp((t - 0.3) / 0.75))) * R.r(0.75, 1.15);
    const rise = R.r(-0.18, 0.1) * len;
    const pts = [
      [bx, by, 1],
      [bx + side * len * 0.35, by + rise * 0.2 - len * 0.06, 0.8],
      [bx + side * len * 0.7, by + rise * 0.7 + R.r(-6, 6), 0.55],
      [bx + side * len, by + rise + len * 0.05, 0.3],
    ];
    stroke(ctx, pts, { w: tw * 0.36 * (1.1 - t * 0.6), color: PAL.inkWarm, alpha: 0.88 * alpha, dry: 0.35, taper: [0, 0.3], tip: [1, 0.2], seed: seed + i * 7, wobble: 0.8 });
    tips.push([pts[3][0], pts[3][1]]);
    if (R.chance(bare)) continue;
    // needle fans along the branch, bigger toward the end
    const nf = Math.round(clamp(len / (h * fans * 1.3), 2, 6));
    for (let j = 0; j < nf; j++) {
      const u = 0.3 + (0.75 * (j + 0.5)) / nf;
      const a = pts[Math.min(3, Math.floor(u * 3))];
      const b = pts[Math.min(3, Math.floor(u * 3) + 1)];
      const ff = u * 3 - Math.floor(u * 3);
      const fx = a[0] + (b[0] - a[0]) * ff + R.r(-6, 6);
      const fy = a[1] + (b[1] - a[1]) * ff - h * fans * 0.3 + R.r(-4, 4);
      needleFan(ctx, fx, fy, h * fans * R.r(0.8, 1.25), R, { color, alpha: 0.85 * alpha, green, up: -Math.PI / 2 + side * R.r(0, 0.3) });
    }
  }
  // the crown
  const topP = trunk[steps];
  needleFan(ctx, topP[0], topP[1] + h * 0.01, h * fans * 1.1, R, { color, alpha: 0.85 * alpha, green });
  return { trunk: trunk.map((p) => [p[0], p[1]]), tips };
}

/**
 * One bamboo stalk with its leaves. (x, y) is the foot, h the height.
 *
 *   w        stalk width (default by height)       lean: radians from upright (default slight)
 *   color    stalk colour (default bamboo green; use PAL.inkSoft for ink bamboo, PAL.inkMist for far ones)
 *   leaves   0..2 how leafy (default 1)             leafColor (default ink)
 *   alpha    overall strength                        sway: bend of the top, px (default by height)
 * Returns { top: [x, y], nodes: [[x, y], ...] }.
 */
export function bamboo(ctx, x, y, h, o = {}) {
  const { lean = 0.03, color = PAL.bambooGreen, leaves = 1, leafColor = PAL.ink, alpha = 1, seed = 1 } = o;
  const R = rng(seed * 37 + 9);
  const w = o.w ?? clamp(h * 0.03, 4, 34);
  const sway = o.sway ?? h * 0.06 * R.r(-1, 1);
  const segs = Math.max(3, Math.round(h / (w * 5.5 + 26)));
  const at = (t) => [x + Math.sin(lean) * h * t + sway * t * t, y - Math.cos(lean) * h * t];
  const nodes = [];
  let t0 = 0;
  for (let i = 0; i < segs; i++) {
    // segments lengthen toward the middle, then shorten
    const t1 = i === segs - 1 ? 1 : t0 + (1 / segs) * (0.8 + 0.4 * Math.sin((Math.PI * (i + 0.5)) / segs)) * (1 - t0 * 0.08);
    const a = at(t0 + 0.004);
    const b = at(Math.min(1, t1) - 0.004);
    const ww = w * (1 - 0.45 * t0);
    // each segment is one pull of a flat brush: blunt both ends, a little wider at the joints
    stroke(ctx, [[a[0], a[1], 1.12], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.93], [b[0], b[1], 1.1]], { w: ww, color, alpha: 0.82 * alpha, taper: [0.04, 0.04], tip: [0.9, 0.9], dry: 0.22, wobble: 0.15, bleed: 0.25, seed: seed + i, core: 0.4, step: 4 });
    // the joint: a short dark tick
    if (i > 0) line(ctx, [[a[0] - ww * 0.62, a[1] + 1], [a[0], a[1] - 1.5], [a[0] + ww * 0.62, a[1] + 1]], { w: clamp(ww * 0.22, 1.2, 4), color: mix(color, PAL.ink, 0.65), alpha: 0.85 * alpha, seed: seed + i });
    nodes.push(a);
    t0 = Math.min(1, t1);
    if (t0 >= 1) break;
  }
  // leaves: from the upper joints, twigs with a few leaves each, hanging like the strokes of the character 个
  if (leaves > 0) {
    for (let i = Math.floor(nodes.length * 0.35); i < nodes.length; i++) {
      const n = nodes[i];
      const groups = R.i(1, 2);
      for (let gI = 0; gI < groups; gI++) {
        if (!R.chance(0.8 * leaves)) continue;
        const side = R.chance(0.5) ? 1 : -1;
        const tl = w * R.r(3, 7) + 20;
        const tx = n[0] + side * tl;
        const ty = n[1] - tl * R.r(0.15, 0.5);
        line(ctx, [n, [(n[0] + tx) / 2, (n[1] + ty) / 2 - 4], [tx, ty]], { w: 1.6, color: mix(color, PAL.ink, 0.5), alpha: 0.8 * alpha, seed: seed + i * 3 + gI });
        const nl = R.i(3, 5);
        for (let l = 0; l < nl; l++) {
          const a = Math.PI / 2 + side * 0.3 + (l - (nl - 1) / 2) * R.r(0.38, 0.55);
          const len = clamp(w * 4.2, 26, 120) * R.r(0.7, 1.15) * (l === Math.floor(nl / 2) ? 1.15 : 1);
          dab(ctx, tx + R.r(-3, 3), ty, { rot: a, len, w: len * 0.16, color: leafColor, alpha: alpha * R.r(0.55, 0.92), bend: side * len * 0.06, seed: seed + i + l });
        }
      }
    }
  }
  return { top: at(1), nodes };
}

/**
 * A broadleaf tree: forked trunk and branches, foliage as clustered dots of the brush.
 *   foliage  colour of the leaf dots (default ink soft)     density 0..2      spread: crown width as a share of h (0.5)
 *   green    a wash of colour behind the crown (pass a colour, or null)
 */
export function tree(ctx, x, y, h, o = {}) {
  const { foliage = PAL.inkSoft, density = 1, spread = 0.5, green = PAL.moss, alpha = 1, seed = 1, lean = 0 } = o;
  const R = rng(seed * 41 + 11);
  const tips = [];
  const branch = (bx, by, ang, len, wd, depth) => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    const mx = (bx + ex) / 2 + R.r(-0.12, 0.12) * len;
    const my = (by + ey) / 2 + R.r(-0.06, 0.06) * len;
    stroke(ctx, [[bx, by], [mx, my], [ex, ey]], { w: wd, color: PAL.inkWarm, alpha: 0.88 * alpha, dry: 0.4, taper: [0, 0.25], tip: [1, 0.45], seed: seed + depth * 13 + Math.round(bx), wobble: 0.9 });
    if (depth <= 0 || len < h * 0.07) {
      tips.push([ex, ey]);
      return;
    }
    const kids = R.i(2, 3);
    for (let i = 0; i < kids; i++) {
      const a = ang + (i - (kids - 1) / 2) * R.r(0.5, 0.85) + R.r(-0.15, 0.15);
      branch(ex, ey, a * 0.85 + (-Math.PI / 2) * 0.15, len * R.r(0.6, 0.78), wd * 0.6, depth - 1);
    }
  };
  branch(x, y, -Math.PI / 2 + lean, h * 0.38, clamp(h * 0.06, 4, 40), 3);
  let cx = 0;
  let cy = 0;
  for (const t of tips) {
    cx += t[0];
    cy += t[1];
  }
  cx /= tips.length || 1;
  cy /= tips.length || 1;
  if (green) for (const t of tips) if (R.chance(0.7)) blot(ctx, t[0] + R.r(-10, 10), t[1] + R.r(-8, 8), h * R.r(0.07, 0.13), { color: green, alpha: 0.2 * alpha, spread: 0.3, layers: 8, seed: seed + Math.round(t[0] + t[1]), grain: 0.4, squash: R.r(0.6, 0.9) });
  for (const t of tips) {
    dots(ctx, t[0], t[1], { n: Math.round(16 * density), rx: h * 0.085, ry: h * 0.06, size: [h * 0.008 + 1, h * 0.02 + 2], color: foliage, alpha: [0.35 * alpha, 0.85 * alpha], seed: seed + Math.round(t[0]) });
  }
  return { tips, crown: [cx, cy] };
}

/**
 * A tuft of grass: thin blades fanning from one spot.  grass(ctx, x, y, { n, h, spread, color, alpha, seed })
 */
export function grass(ctx, x, y, o = {}) {
  const { n = 7, h = 34, spread = 0.9, color = PAL.mossDeep, alpha = 0.85, seed = 1 } = o;
  const R = rng(seed * 43 + 13);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1 || 1) - 0.5) * spread * 2 + R.r(-0.12, 0.12);
    const len = h * R.r(0.55, 1.1);
    const bend = R.r(-0.5, 0.5) + (a + Math.PI / 2) * 0.6;
    const mx = x + Math.cos(a) * len * 0.55;
    const my = y + Math.sin(a) * len * 0.55;
    const ex = x + Math.cos(a + bend * 0.5) * len;
    const ey = y + Math.sin(a + bend * 0.5) * len + Math.abs(bend) * len * 0.15;
    quickStroke(ctx, [[x + R.r(-3, 3), y], [mx, my], [ex, ey]], { w: clamp(h * 0.07, 1.4, 4), color, alpha: alpha * R.r(0.6, 1), taper: [0.05, 0.75], tip: [0.9, 0.02], step: 4 });
  }
}

/** A stand of reeds: tall thin stems with a few long leaves and seed heads.  reeds(ctx, x, y, { n, h, w, color, seed }) */
export function reeds(ctx, x, y, o = {}) {
  const { n = 6, h = 120, w = 60, color = PAL.mossDeep, alpha = 0.85, seed = 1, heads = 0.6 } = o;
  const R = rng(seed * 47 + 17);
  for (let i = 0; i < n; i++) {
    const bx = x + R.r(-w / 2, w / 2);
    const len = h * R.r(0.6, 1.1);
    const lean = R.r(-0.22, 0.22);
    const tx = bx + Math.sin(lean) * len;
    const ty = y - Math.cos(lean) * len;
    quickStroke(ctx, [[bx, y], [(bx + tx) / 2 + lean * 6, (y + ty) / 2], [tx, ty]], { w: 2.6, color, alpha: alpha * R.r(0.6, 1), taper: [0.02, 0.5], tip: [1, 0.1], step: 5 });
    // a long leaf breaking away from the stem
    const u = R.r(0.3, 0.7);
    const lx = bx + (tx - bx) * u;
    const ly = y + (ty - y) * u;
    const s = R.chance(0.5) ? 1 : -1;
    dab(ctx, lx, ly, { rot: -Math.PI / 2 + s * R.r(0.5, 1.1), len: len * R.r(0.25, 0.45), w: 5, color, alpha: alpha * 0.8, bend: s * 8, seed: i });
    if (R.chance(heads)) dab(ctx, tx, ty + 4, { rot: -Math.PI / 2 + lean, len: R.r(14, 26), w: R.r(5, 8), color: PAL.umber, alpha: alpha * 0.8, seed: i + 3 });
  }
}

/** A fern: arching fronds of paired leaflets.  fern(ctx, x, y, { n, h, color, seed }) */
export function fern(ctx, x, y, o = {}) {
  const { n = 5, h = 70, color = PAL.mossDeep, alpha = 0.85, seed = 1 } = o;
  const R = rng(seed * 53 + 19);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1 || 1) - 0.5) * 2.2 + R.r(-0.1, 0.1);
    const len = h * R.r(0.7, 1.1);
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const droop = t * t * len * 0.35;
      pts.push([x + Math.cos(a) * len * t, y + Math.sin(a) * len * t + droop]);
    }
    quickStroke(ctx, pts, { w: 2, color, alpha: alpha * 0.9, taper: [0.05, 0.5], step: 5 });
    for (let k = 1; k < 8; k++) {
      const p = pts[k];
      const q = pts[k + 1];
      const dir = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const ll = len * 0.2 * (1 - k / 9);
      for (const s of [-1, 1]) dab(ctx, p[0], p[1], { rot: dir + s * 1.15, len: ll, w: ll * 0.34, color, alpha: alpha * R.r(0.55, 0.9), seed: k + i });
    }
  }
}

/**
 * A mushroom. (x, y) is the foot of the stem, s the height in px.
 *   kind   'agaric' (red cap, white warts: the fly agaric) | 'brown' | 'pale' | 'ink' (a tall inkcap) | 'blue' | 'gold'
 *   tilt   radians      open: 0 a closed button .. 1 a flat open cap (default 0.6)
 * Returns { cap: [x, y] (middle of the cap), capW, capH }.
 */
export function mushroom(ctx, x, y, s, o = {}) {
  const { kind = 'brown', tilt = 0, open = 0.6, seed = 1, alpha = 1 } = o;
  const R = rng(seed * 59 + 23);
  const caps = { agaric: PAL.cinnabar, brown: PAL.sienna, pale: PAL.clay, ink: PAL.inkMid, blue: PAL.indigoPale, gold: PAL.gamboge };
  const capCol = caps[kind] || kind;
  const stemH = s * (kind === 'ink' ? 0.78 : 0.62);
  const stemW = s * (kind === 'ink' ? 0.11 : 0.17);
  const capW = s * (kind === 'ink' ? 0.32 : 0.5 + 0.5 * open);
  const capH = s * (kind === 'ink' ? 0.5 : 0.48 - 0.2 * open);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // stem
  const bulge = stemW * 0.75;
  wash(ctx, [[-bulge, 0], [-stemW * 0.5, -stemH * 0.3], [-stemW * 0.42, -stemH], [stemW * 0.42, -stemH], [stemW * 0.5, -stemH * 0.3], [bulge, 0]], { color: PAL.paperLight, alpha: 0.95 * alpha, spread: 0.03, layers: 8, grain: 0.15, seed });
  line(ctx, [[-bulge, 0], [-stemW * 0.5, -stemH * 0.35], [-stemW * 0.42, -stemH]], { w: clamp(s * 0.025, 1.2, 3.5), alpha: 0.8 * alpha, seed: seed + 1 });
  line(ctx, [[bulge, 0], [stemW * 0.5, -stemH * 0.35], [stemW * 0.42, -stemH]], { w: clamp(s * 0.02, 1, 3), alpha: 0.7 * alpha, seed: seed + 2 });
  if (kind === 'agaric') line(ctx, [[-stemW * 0.6, -stemH * 0.72], [0, -stemH * 0.66], [stemW * 0.6, -stemH * 0.72]], { w: clamp(s * 0.03, 1.4, 4), color: PAL.inkPale, alpha: 0.8 * alpha, seed: seed + 3 });
  // cap: a dome over the top of the stem
  const cy = -stemH;
  const dome = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - (Math.PI * i) / 12;
    dome.push([Math.cos(a) * capW * 0.5, cy - Math.sin(a) * capH * (kind === 'ink' ? 1 : 0.95 + 0.05 * Math.sin(a))]);
  }
  const under = kind === 'ink' ? [[capW * 0.42, cy + capH * 0.2], [-capW * 0.42, cy + capH * 0.2]] : [[capW * 0.3, cy + capH * 0.16], [-capW * 0.3, cy + capH * 0.16]];
  wash(ctx, [...dome, ...under], { color: capCol, alpha: 0.9 * alpha, spread: 0.03, layers: 12, grain: 0.3, seed: seed + 4 });
  // the dark side of the cap and its rim
  wash(ctx, [dome[0], dome[1], dome[2], dome[3], [-capW * 0.1, cy - capH * 0.3], [-capW * 0.3, cy + capH * 0.1]], { color: mix(capCol, PAL.ink, 0.55), alpha: 0.4 * alpha, spread: 0.08, layers: 8, grain: 0.3, seed: seed + 5 });
  stroke(ctx, dome, { w: clamp(s * 0.03, 1.4, 4.5), alpha: 0.82 * alpha, dry: 0.3, taper: [0.15, 0.15], tip: [0.5, 0.5], seed: seed + 6, core: 0 });
  line(ctx, [dome[0], ...under.slice().reverse(), dome[12]], { w: clamp(s * 0.02, 1, 3), alpha: 0.7 * alpha, seed: seed + 7 });
  if (kind === 'agaric') {
    // warts
    ctx.fillStyle = rgba(PAL.paperLight, 0.95 * alpha);
    const n = Math.round(clamp(s / 9, 5, 14));
    for (let i = 0; i < n; i++) {
      const a = R.r(0.25, Math.PI - 0.25);
      const d = R.r(0.25, 0.86);
      const wx = Math.cos(a) * capW * 0.5 * d;
      const wy = cy - Math.sin(a) * capH * d * 0.92;
      ctx.beginPath();
      ctx.ellipse(wx, wy, s * R.r(0.018, 0.04), s * R.r(0.014, 0.028), R.r(TAU), 0, TAU);
      ctx.fill();
    }
  } else if (kind === 'ink') {
    for (let i = 0; i < 5; i++) line(ctx, [[-capW * 0.3 + i * capW * 0.15, cy - capH * 0.7], [-capW * 0.36 + i * capW * 0.18, cy + capH * 0.15]], { w: 1.2, alpha: 0.4 * alpha, seed: seed + i });
  }
  ctx.restore();
  const c = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const lx = 0;
  const ly = cy - capH * 0.45;
  return { cap: [x + lx * c - ly * sn, y + lx * sn + ly * c], capW, capH };
}

/** A cushion of moss on the ground or on a stone.  moss(ctx, x, y, w, { h, seed }) */
export function moss(ctx, x, y, w, o = {}) {
  const { h = w * 0.22, seed = 1, alpha = 1 } = o;
  wash(ctx, ellipsePoly(x, y, w * 0.5, h, 12), { color: PAL.moss, alpha: 0.55 * alpha, spread: 0.14, layers: 12, grain: 0.5, seed });
  dots(ctx, x, y, { n: Math.round(w * 0.35), rx: w * 0.46, ry: h * 0.8, size: [1.4, 3.6], color: PAL.mossDeep, alpha: [0.4 * alpha, 0.9 * alpha], seed: seed + 1 });
  dots(ctx, x, y - h * 0.2, { n: Math.round(w * 0.15), rx: w * 0.4, ry: h * 0.6, size: [1.2, 2.6], color: '#9fb35a', alpha: [0.5 * alpha, 0.9 * alpha], seed: seed + 2 });
}
