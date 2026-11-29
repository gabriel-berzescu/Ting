// Act two, scene six: THE CROOKED PINE. Late afternoon, gold.
//
// A cliff edge, and a great depth of air. Far below lies the valley we came from: the hut, the garden wall, the ford,
// the bamboo; and two marks of the Circle's old kindness, a canal ruled dead straight and a hill that is a perfect cone.
// On the edge stands the Crooked Pine, too twisted for any carpenter and so the only old tree left. Beside it, the stumps
// of the straight ones, and a rusty axe that is sorry.
//
//   1. The pine is dry: its long bough hangs limp down the cliff. Scoop rain from the hollow stump.
//   2. Pour it on the roots. The pine drinks, greens from the roots up, and the bough lifts out over the gorge.
//      The jackdaw with the shard flies across to the far ledge and waits there, shining.
//   3. Walk out along the bough to its tip, which stops high above the far ledge.
//   4. Ring. The thief flies on up the mountain; the clattering of jackdaws comes to the shining sound one by one,
//      and the bough bows a little more under each, down to the far ledge. Step off. Out, up and to the right.
//
// Touch the pine and it wakes (slowly) and thinks its story: straight tree, axe, plank; crooked tree, no axe, birds, shade.
//
// Toys: every jackdaw has a small life and a trick; the nest of shining loot; the stumps remember the trees they were;
// water on the axe's stump grows it a seedling to look after; the pebble on the lip falls a long way and is fetched back;
// the hut far below answers with smoke and a far whistle; the canal and the cone give their pure tones; the river glints;
// a touch on the open air is a gust of wind; a touch on the Circle and Ting looks up and wishes.
//
// Icons registered here: treeStraight, treeCrooked, axe, plank, twoBirds, shade, bough, sprout.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, blot, dots, line, quickStroke, ellipsePoly, glow, makeCanvas, sharp } from '../art/brush.js';
import { mountain, mist, rock, theCircle, birds } from '../art/landscape.js';
import { pine as kitPine, grass, fern, moss } from '../art/plants.js';
import { rng, TAU, clamp, lerp } from '../art/rng.js';
import { Actor, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { PERFECT, perfectPen, cone } from '../cast/perfect.js';

const CIRCLE = { x: 1400, y: 214, r: 116 };
const ROOT = { x: 760, y: 846 }; // the foot of the pine
const FACE = { x: 697, y: 682 }; // where its eyes are
const DRYCOL = mix(PAL.ochre, PAL.umber, 0.45);

// ------------------------------------------------------------------ the long bough, as a curve
// It leaves the foot of the pine at BOUGH0 and is BL long. Its direction at u (0 foot .. 1 tip) is a0 + k * u^1.3:
// a0 turns the whole bough, k bends it. Dry, it hangs down the cliff; watered, it points up and out; each bird bends it.

const BOUGH0 = { x: 806, y: 806 };
const BL = 700;
const BN = 36;
const DRY = { a0: 0.86, k: 0.5 };
const OUT = { a0: -0.4, k: 0.06 };
const PER = { a0: 0.0105, k: 0.074 }; // what one jackdaw does
const FLOCK = 9;
const TING_U = 0.78; // where the bowl stands to ring
const TING_K = 0.05; // the bowl's own weight at the tip
const BNODES = [['b0', 0.04], ['b1', 0.3], ['b2', 0.55], ['tip', TING_U]];
const thick = (u) => 46 - 34 * Math.pow(clamp(u), 0.8);

function boughPts(a0, k, sway = 0) {
  const pts = [];
  let x = BOUGH0.x;
  let y = BOUGH0.y;
  const ds = BL / BN;
  for (let i = 0; i <= BN; i++) {
    const u = i / BN;
    const a = a0 + k * Math.pow(u, 1.3) + sway * u;
    pts.push({ x, y, a, u });
    x += Math.cos(a) * ds;
    y += Math.sin(a) * ds;
  }
  return pts;
}
const FULL = boughPts(OUT.a0 + FLOCK * PER.a0, OUT.k + FLOCK * PER.k + TING_K * TING_U);
/** The lip of the far ledge: just where the tip comes to rest under nine jackdaws and a bowl. */
const LEDGE = { x: Math.round(FULL[BN].x - 24), y: Math.round(FULL[BN].y + 10) };

// the bough's own sprite: painted straight, then bent slice by slice every frame
const BM = 40; // margin before u = 0 (hidden in the root)
const BMR = 70; // margin past the tip (the last needles)
const BH = 250;
const BAY = 165; // the axis of the bough in the sprite
const RES = 2;

// ------------------------------------------------------------------ pictograms

function pen(c, w = 3, color = PAL.ink) {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
function poly(c, pts, close = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) c.closePath();
}
registerIcon('treeStraight', (c) => {
  pen(c, 6, PAL.wood);
  poly(c, [[0, 28], [0, -22]], false);
  c.stroke();
  for (const [y, w] of [[-12, 12], [2, 17], [16, 22]]) {
    c.fillStyle = PAL.pine;
    poly(c, [[0, y - 16], [w, y], [-w, y]]);
    c.fill();
    pen(c, 2.4);
    c.stroke();
  }
});
registerIcon('treeCrooked', (c) => {
  pen(c, 6.5, PAL.woodDark);
  poly(c, [[6, 28], [2, 14], [-12, 6], [-4, -6], [10, -10], [2, -22]], false);
  c.stroke();
  pen(c, 3.5, PAL.woodDark);
  poly(c, [[-12, 6], [-24, 2]], false);
  c.stroke();
  poly(c, [[10, -10], [24, -8]], false);
  c.stroke();
  for (const [x, y, rx] of [[-22, -3, 11], [22, -13, 12], [0, -25, 13]]) {
    c.fillStyle = PAL.pine;
    c.beginPath();
    c.ellipse(x, y, rx, 6.5, 0, 0, TAU);
    c.fill();
    pen(c, 2);
    c.stroke();
  }
});
registerIcon('axe', (c) => {
  pen(c, 6, PAL.wood);
  poly(c, [[-20, 24], [8, -12]], false);
  c.stroke();
  c.fillStyle = PAL.sienna;
  poly(c, [[-2, -18], [14, -26], [28, -8], [14, -2]]);
  c.fill();
  pen(c, 2.6);
  c.stroke();
  pen(c, 2.6, PAL.paperLight);
  poly(c, [[17, -22], [25, -10]], false);
  c.stroke();
});
registerIcon('plank', (c) => {
  for (const dy of [9, -9]) {
    c.fillStyle = PAL.clay;
    poly(c, [[-28, dy + 2], [20, dy - 10], [28, dy - 4], [-20, dy + 8]]);
    c.fill();
    pen(c, 2.6);
    c.stroke();
    pen(c, 1.4, PAL.umber);
    poly(c, [[-18, dy + 2.5], [18, dy - 6.5]], false);
    c.stroke();
  }
});
registerIcon('twoBirds', (c, t = 0) => {
  pen(c, 3.5, PAL.woodDark);
  poly(c, [[-30, 16], [0, 12], [30, 17]], false);
  c.stroke();
  for (const [x, s, ph] of [[-12, 1, 0], [14, -1, 1.6]]) {
    c.save();
    c.translate(x, 10 + Math.max(0, Math.sin(t * 5 + ph)) * -3);
    c.scale(s, 1);
    c.fillStyle = PAL.ink;
    c.beginPath();
    c.ellipse(-2, -9, 11, 8, -0.4, 0, TAU);
    c.fill();
    poly(c, [[-9, -6], [-20, 1], [-15, -8]]);
    c.fill();
    c.fillStyle = '#8f9499';
    c.beginPath();
    c.arc(6, -17, 6.5, 0, TAU);
    c.fill();
    c.fillStyle = PAL.ink;
    c.beginPath();
    c.arc(8, -18, 5, Math.PI * 0.9, Math.PI * 2.3);
    c.fill();
    poly(c, [[11, -19], [18, -16], [11, -14]]);
    c.fill();
    c.fillStyle = '#e8edf0';
    c.beginPath();
    c.arc(8.5, -18, 1.8, 0, TAU);
    c.fill();
    c.restore();
  }
});
registerIcon('shade', (c) => {
  // a crown overhead, its shadow on the ground, and somebody small asleep in it
  c.fillStyle = PAL.pine;
  c.beginPath();
  c.ellipse(0, -18, 28, 10, 0, 0, TAU);
  c.fill();
  pen(c, 2.2);
  c.stroke();
  c.fillStyle = rgba(PAL.ink, 0.22);
  c.beginPath();
  c.ellipse(0, 20, 28, 8, 0, 0, TAU);
  c.fill();
  c.fillStyle = PAL.inkPale;
  c.beginPath();
  c.ellipse(0, 12, 13, 9, 0, 0, TAU);
  c.fill();
  pen(c, 2.2);
  c.stroke();
  for (const x of [-5, 5]) {
    c.beginPath();
    c.arc(x, 10, 3, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
  }
});
registerIcon('bough', (c) => {
  pen(c, 6, PAL.woodDark);
  poly(c, [[-30, 14], [-10, 6], [6, 8], [22, -4]], false);
  c.stroke();
  pen(c, 2.4, PAL.pine);
  for (let i = 0; i < 9; i++) {
    const a = -2.5 + i * 0.36;
    c.beginPath();
    c.moveTo(22, -4);
    c.lineTo(22 + Math.cos(a) * 15, -4 + Math.sin(a) * 15);
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = -2.4 + i * 0.36;
    c.beginPath();
    c.moveTo(-8, 5);
    c.lineTo(-8 + Math.cos(a) * 11, 5 + Math.sin(a) * 11);
    c.stroke();
  }
});
registerIcon('sprout', (c) => {
  pen(c, 3.5, PAL.mossDeep);
  poly(c, [[0, 24], [2, 6], [-2, -6]], false);
  c.stroke();
  c.fillStyle = PAL.moss;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(-2, -6);
    c.bezierCurveTo(s * 10, -26, s * 26, -22, s * 24, -10);
    c.bezierCurveTo(s * 16, -4, s * 6, -2, -2, -6);
    c.fill();
    pen(c, 2.2);
    c.stroke();
  }
  pen(c, 2.6, PAL.umber);
  poly(c, [[-16, 25], [16, 25]], false);
  c.stroke();
});

// ------------------------------------------------------------------ painting: helpers

/** A flat, fully opaque shape, for things that must hide what is behind them. Texture goes on top. */
function solid(g, pts, color) {
  g.save();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.closePath();
  g.fill();
  g.restore();
}

/** A wheel of pine needles. */
function fan(g, x, y, r, seed, o = {}) {
  const { color = PAL.pine, up = -Math.PI / 2, arc = 2.7, alpha = 0.92, thin = 1 } = o;
  const R = rng(seed * 7 + 3);
  const n = Math.max(5, Math.round(clamp(r * 0.55, 8, 22) * thin));
  for (let i = 0; i < n; i++) {
    const a = up - arc / 2 + (arc * (i + R.r(-0.3, 0.3))) / (n - 1);
    const len = r * R.r(0.7, 1.1);
    quickStroke(g, [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: clamp(r * 0.075, 1.4, 3), color, alpha: alpha * R.r(0.6, 1), taper: [0.1, 0.7], tip: [0.8, 0.05], step: 4 });
  }
}
/** Fans [[x, y, r, up], ...] in their dry coat or their green one. */
function needles(g, fans, fresh) {
  for (const [x, y, r, up = -Math.PI / 2] of fans) {
    const seed = Math.round(x * 3 + y);
    const bx = x + Math.cos(up) * r * 0.3;
    const by = y + Math.sin(up) * r * 0.3;
    if (fresh) {
      blot(g, bx, by, r * 1.0, { color: PAL.malachite, alpha: 0.22, spread: 0.3, layers: 6, grain: 0.3, seed, squash: 0.75 });
      fan(g, x, y, r, seed, { up });
    } else {
      blot(g, bx, by, r * 0.9, { color: PAL.ochre, alpha: 0.13, spread: 0.3, layers: 6, grain: 0.3, seed, squash: 0.75 });
      fan(g, x, y, r * 0.9, seed, { up: up + 0.12, arc: 2.2, thin: 0.7, color: DRYCOL, alpha: 0.85 });
    }
  }
}

function paintStump(g, w, h, o = {}) {
  const { seed = 1, hollow = false } = o;
  const R = rng(seed * 11 + 5);
  const cx = w / 2;
  const rx = w * 0.36;
  const ry = rx * 0.3;
  const top = o.top ?? h * 0.36;
  const by = h - 8;
  const body = [[cx - rx, top], [cx - rx - 4, by - 18], [cx - rx - 20, by], [cx + rx + 18, by], [cx + rx + 3, by - 16], [cx + rx, top]];
  solid(g, body, '#5c4a38');
  wash(g, body, { color: PAL.woodDark, alpha: 0.8, spread: 0.02, seed, grain: 0.5 });
  wash(g, [[cx - rx, top], [cx - rx - 4, by - 18], [cx - rx - 20, by], [cx - rx * 0.3, by], [cx - rx * 0.4, top + ry]], { color: PAL.ink, alpha: 0.38, spread: 0.06, seed: seed + 1 });
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7;
    const x = cx - rx + u * 2 * rx;
    line(g, [[x, top + ry * Math.sqrt(1 - (2 * u - 1) ** 2) + 4], [x + R.r(-3, 3), (top + by) / 2], [x + (u - 0.5) * 14, by - 4]], { w: 1.8, color: PAL.ink, alpha: 0.45, seed: seed + i });
  }
  stroke(g, [[cx - rx, by - 20], [cx - rx - 14, by - 6], [cx - rx - 34, by]], { w: 9, color: PAL.woodDark, alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: seed + 3 });
  stroke(g, [[cx + rx, by - 18], [cx + rx + 12, by - 6], [cx + rx + 30, by - 1]], { w: 8, color: PAL.woodDark, alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: seed + 4 });
  // the cut face: pale wood and its rings
  const face = ellipsePoly(cx, top, rx, ry, 20);
  solid(g, face, '#dcc8a0');
  wash(g, face, { color: PAL.clay, alpha: 0.45, spread: 0.03, seed: seed + 5, grain: 0.4 });
  for (const k of [0.78, 0.56, 0.34, 0.14]) {
    const ring = [];
    for (let a = 0; a <= TAU + 0.2; a += 0.4) ring.push([cx + 3 + Math.cos(a) * rx * k, top + 1 + Math.sin(a) * ry * k]);
    line(g, ring, { w: 1.4, color: PAL.umber, alpha: 0.55, seed: seed + k * 10, jitter: 0.8 });
  }
  const rim = [];
  for (let a = 0; a <= TAU + 0.1; a += 0.3) rim.push([cx + Math.cos(a) * rx, top + Math.sin(a) * ry]);
  stroke(g, rim, { w: 3, dry: 0.3, alpha: 0.8, taper: [0.02, 0.02], tip: [1, 1], seed: seed + 6 });
  if (hollow) wash(g, ellipsePoly(cx, top + 1, rx * 0.68, ry * 0.64, 14), { color: PAL.inkSoft, alpha: 0.88, spread: 0.03, seed: seed + 7 });
  dots(g, cx - rx * 0.5, by - 12, { n: 12, rx: rx * 0.5, ry: 8, color: PAL.mossDeep, seed: seed + 2 });
  dots(g, cx + rx * 0.6, top + ry + 8, { n: 6, rx: 14, ry: 6, color: PAL.moss, seed: seed + 3 });
}

// ------------------------------------------------------------------ painting: the view

function paintSky(g) {
  const R = rng(601);
  // late gold low in the sky
  glow(g, 1150, 520, 900, PAL.gamboge, 0.1);
  glow(g, 300, 500, 700, PAL.rouge, 0.05);
  for (let i = 0; i < 7; i++) {
    const x = R.r(80, 1500);
    const y = R.r(60, 300);
    const len = R.r(160, 420);
    stroke(g, [[x, y], [x + len * 0.5, y - R.r(2, 10)], [x + len, y + R.r(-4, 6)]], { w: R.r(8, 22), color: PAL.goldPale, alpha: 0.22, dry: 0.7, taper: [0.3, 0.5], seed: i + 3, core: 0 });
  }
  theCircle(g, CIRCLE.x, CIRCLE.y, CIRCLE.r, { sky: 0.6, seed: 6 });
  birds(g, 1090, 300, 3, { seed: 8, size: 7, spread: 70 });
}

function paintRanges(g) {
  mountain(g, { peaks: [[180, 170, 230], [560, 215, 250], [1010, 150, 300], [1580, 185, 250]], baseY: 500, color: PAL.indigoPale, alpha: 0.42, seed: 21, texture: 0.2, shade: 0.3 });
  mist(g, { x: 900, y: 502, w: 2300, h: 70, seed: 4, alpha: 0.8 });
  mountain(g, { peaks: [[-20, 150, 240], [840, 100, 230], [1250, 78, 180]], baseY: 545, color: PAL.indigo, alpha: 0.3, seed: 9, texture: 0.3, trees: 0.4, shade: 0.3, steep: 1.2 });
  mist(g, { x: 960, y: 552, w: 2400, h: 56, seed: 5, alpha: 0.85 });
}

const RIVER = [[1500, 556, 0.16], [1390, 572, 0.24], [1446, 594, 0.3], [1310, 610, 0.4], [1180, 644, 0.52], [1000, 676, 0.64], [860, 668, 0.7], [700, 684, 0.8], [520, 672, 0.9], [380, 704, 1], [200, 748, 1.1], [0, 776, 1.2], [-90, 796, 1.2]];
const CANAL = [[884, 590], [1476, 640]];
const CONE = { x: 1092, y: 584, w: 36, h: 50 };
const HUT = { x: 236, y: 644 };

function paintValley(g) {
  const R = rng(606);
  // the plain: patches of field, flatter and paler with distance
  const rows = [[562, 24], [590, 32], [626, 44], [674, 56], [734, 66]];
  rows.forEach(([y, h], r) => {
    let x = -90 + R.r(0, 60);
    while (x < 1700) {
      const w = R.r(90, 230) * (0.6 + r * 0.2);
      const sk = R.r(-30, 30);
      const col = R.pick([PAL.moss, PAL.celadon, PAL.ochre, PAL.malachite, PAL.paperShade, PAL.celadon]);
      wash(g, [[x, y], [x + w, y + R.r(-3, 3)], [x + w + sk, y + h], [x + sk, y + h + R.r(-3, 3)]], { color: col, alpha: R.r(0.08, 0.17) * (0.75 + r * 0.12), spread: 0.04, layers: 8, grain: 0.4, seed: r * 40 + Math.round(x) });
      x += w + R.r(4, 30);
    }
  });
  // low hills that grew as they pleased
  mountain(g, { peaks: [[1250, 34, 60], [1400, 44, 70], [960, 26, 50]], baseY: 596, color: PAL.mossDeep, alpha: 0.26, seed: 31, texture: 0, shade: 0.3, steep: 1.1, rough: 0.5 });
  mountain(g, { peaks: [[90, 46, 90], [330, 30, 70]], baseY: 620, color: PAL.mossDeep, alpha: 0.24, seed: 33, texture: 0, shade: 0.3, steep: 1.1, rough: 0.5 });
  // the river, bare paper with a breath of blue, wandering as rivers do
  stroke(g, RIVER, { w: 24, color: PAL.paperLight, alpha: 0.96, taper: [0, 0], tip: [0.3, 1], grain: 0.1, core: 0, seed: 3, wobble: 0.3 });
  stroke(g, RIVER, { w: 13, color: PAL.waterPale, alpha: 0.5, taper: [0, 0], tip: [0.3, 1], grain: 0.2, core: 0, seed: 4 });
  line(g, RIVER.map((p) => [p[0], p[1] + 12 * p[2], 1]), { w: 1.4, color: PAL.inkMid, alpha: 0.3, seed: 5 });
  // the old kindness: a canal ruled dead straight (a ruler, not a brush) ...
  g.save();
  perfectPen(g);
  const [a, b] = CANAL;
  g.beginPath();
  g.moveTo(a[0], a[1] - 3);
  g.lineTo(b[0], b[1] - 5);
  g.lineTo(b[0], b[1] + 5);
  g.lineTo(a[0], a[1] + 3);
  g.closePath();
  g.fill();
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(a[0], a[1] - 3);
  g.lineTo(b[0], b[1] - 5);
  g.moveTo(a[0], a[1] + 3);
  g.lineTo(b[0], b[1] + 5);
  g.stroke();
  g.restore();
  // ... and a hill that is a perfect cone
  cone(g, CONE.x, CONE.y, CONE.w, CONE.h);
  // the way we came: the hut, the garden wall and its round gate, the ford, the bamboo, the path
  const hx = HUT.x;
  const hy = HUT.y;
  stroke(g, [[hx + 20, hy + 8], [hx + 70, hy + 16], [hx + 120, hy + 28], [hx + 178, hy + 24], [hx + 240, hy + 34], [hx + 330, hy + 62], [hx + 430, hy + 84]], { w: 3.2, color: PAL.paperLight, alpha: 0.9, core: 0, grain: 0.2, seed: 7, taper: [0.05, 0.3] });
  solid(g, [[hx - 15, hy - 8], [hx + 15, hy - 8], [hx + 15, hy + 8], [hx - 15, hy + 8]], '#f1e8d2');
  line(g, [[hx - 15, hy + 8], [hx + 15, hy + 8]], { w: 1.6, alpha: 0.7, seed: 1 });
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    stroke(g, [[hx - 2 + (u - 0.5) * 8, hy - 26], [hx + (u - 0.5) * 30, hy - 14], [hx + (u - 0.5) * 46, hy - 6]], { w: 5, color: mix(PAL.umber, PAL.ink, 0.3), alpha: 0.85, dry: 0.4, taper: [0, 0.4], seed: i + 11 });
  }
  g.fillStyle = PAL.inkWarm;
  g.fillRect(hx - 5, hy - 3, 6, 6);
  stroke(g, [[hx + 18, hy + 2], [hx + 46, hy + 5], [hx + 74, hy + 4]], { w: 6, color: '#efe7d2', alpha: 1, core: 0, grain: 0.1, seed: 2, taper: [0, 0], tip: [1, 1] });
  line(g, [[hx + 18, hy - 2], [hx + 46, hy + 1], [hx + 76, hy]], { w: 2, color: PAL.inkSoft, alpha: 0.8, seed: 3 });
  line(g, ring(hx + 60, hy + 5, 5.5), { w: 1.8, color: PAL.inkSoft, alpha: 0.85, seed: 4 });
  // the stream from the hills, and its ford
  stroke(g, [[hx + 150, hy - 56], [hx + 132, hy - 20], [hx + 150, hy + 20], [hx + 138, hy + 50]], { w: 5, color: PAL.paperLight, alpha: 0.95, core: 0, grain: 0.1, seed: 8, taper: [0.3, 0], tip: [0.2, 1] });
  stroke(g, [[hx + 150, hy - 56], [hx + 132, hy - 20], [hx + 150, hy + 20], [hx + 138, hy + 50]], { w: 2.4, color: PAL.waterPale, alpha: 0.6, core: 0, seed: 9 });
  for (let i = 0; i < 9; i++) {
    const bx = hx + 196 + i * 8 + R.r(-3, 3);
    quickStroke(g, [[bx, hy + 34 + R.r(-3, 3)], [bx + R.r(-2, 2), hy + 8 + R.r(-8, 6)]], { w: 2.2, color: PAL.bambooGreen, alpha: 0.75, taper: [0, 0.4] });
  }
  dots(g, hx + 226, hy + 8, { n: 16, rx: 38, ry: 8, color: PAL.mossDeep, alpha: [0.3, 0.7], size: [1.4, 3], seed: 5 });
  // the old forest at the mountain's foot, right below us
  wash(g, [[430, 760], [800, 744], [1200, 750], [1560, 742], [1560, 830], [430, 830]], { color: PAL.pine, alpha: 0.22, spread: 0.03, seed: 15, grain: 0.5, fade: { from: [0, 744], to: [0, 830], a0: 1, a1: 0 } });
  for (let i = 0; i < 44; i++) {
    const x = 440 + i * 26 + R.r(-10, 10);
    const y = 756 + Math.sin(i * 0.7) * 7 + R.r(-6, 6) + (i % 2) * 16;
    const r = R.r(11, 20);
    wash(g, ellipsePoly(x, y, r, r * 0.7, 9), { color: i % 3 ? PAL.pine : PAL.mossDeep, alpha: R.r(0.2, 0.4), spread: 0.14, layers: 6, seed: i + 60, grain: 0.5 });
    dots(g, x, y - r * 0.3, { n: 5, rx: r * 0.8, ry: r * 0.4, size: [2, 4.5], color: PAL.pine, alpha: [0.25, 0.55], seed: i + 160 });
  }
  mist(g, { x: 1050, y: 806, w: 1400, h: 46, seed: 12, alpha: 0.8 });
  // the depths of the gorge: spur behind spur, going down
  mountain(g, { peaks: [[1010, 150, 150], [1330, 110, 150]], baseY: 1010, color: PAL.indigoPale, alpha: 0.36, seed: 41, texture: 0.3, shade: 0.4, trees: 0.5, steep: 1.7 });
  mist(g, { x: 1180, y: 1000, w: 800, h: 70, seed: 13, alpha: 0.85 });
  mountain(g, { peaks: [[1180, 120, 130], [1440, 90, 120]], baseY: 1130, color: PAL.indigo, alpha: 0.3, seed: 43, texture: 0.3, shade: 0.4, trees: 0.6, steep: 1.7 });
  line(g, [[1120, 1000], [1150, 1040], [1130, 1090]], { w: 2.4, color: PAL.paperLight, alpha: 0.9, seed: 3 });
  mist(g, { x: 1180, y: 1110, w: 800, h: 60, seed: 16, alpha: 0.8 });
  mist(g, { x: 300, y: 800, w: 900, h: 70, seed: 14, alpha: 0.6 });
}

/** A small circle as a line that closes on itself (the garden's round gate, seen from a mountain). */
function ring(x, y, r) {
  const pts = [];
  for (let a = 0; a <= TAU + 0.3; a += 0.5) pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  return pts;
}

// ------------------------------------------------------------------ painting: the two cliffs

const GROUND = [[-60, 914], [160, 902], [380, 886], [600, 864], [760, 842], [852, 826]];
const LIP = [[852, 826], [800, 905], [742, 992], [690, 1070], [640, 1146]]; // the front edge of the plateau
const FACE_OUT = [[852, 826], [908, 872], [886, 948], [912, 1040], [892, 1146]];
function groundY(x) {
  for (let i = 0; i < GROUND.length - 1; i++) {
    const a = GROUND[i];
    const b = GROUND[i + 1];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return GROUND[GROUND.length - 1][1];
}

function paintFarCliff(g) {
  const L = LEDGE;
  const R = rng(707);
  const top = [[L.x, L.y], [L.x + 90, L.y - 8], [L.x + 210, L.y - 26], [L.x + 330, L.y - 64], [1968, L.y - 132]];
  // the wall behind the ledge, going up out of the picture
  const edge = [[L.x + 150, L.y - 20], [L.x + 176, L.y - 130], [L.x + 156, L.y - 236], [L.x + 204, L.y - 330], [L.x + 186, L.y - 436], [L.x + 238, L.y - 540], [L.x + 224, L.y - 650], [L.x + 270, L.y - 780], [L.x + 290, L.y - 900]];
  const wall = [...edge, [1968, -60], [1968, L.y - 132], [L.x + 330, L.y - 64], [L.x + 210, L.y - 26]];
  solid(g, wall, '#e7ddc8');
  const wallCol = mix(PAL.inkMid, PAL.indigo, 0.28);
  wash(g, wall, { color: wallCol, alpha: 0.6, spread: 0.008, layers: 12, grain: 0.5, seed: 3 });
  wash(g, [...edge, ...edge.map((p) => [p[0] + 90, p[1]]).reverse()], { color: PAL.ink, alpha: 0.3, spread: 0.05, seed: 4, grain: 0.5 });
  // the falling water we shall come to: bare paper down the far wall
  const fall = [[1880, -40], [1868, 140], [1886, 330], [1870, 520], [1880, 650]];
  stroke(g, fall, { w: 18, color: PAL.paperLight, alpha: 0.96, core: 0, grain: 0.15, dry: 0.25, taper: [0, 0], tip: [0.6, 1], seed: 6 });
  line(g, fall.map((p) => [p[0] - 10, p[1]]), { w: 1.6, color: PAL.inkSoft, alpha: 0.5, seed: 7 });
  line(g, fall.map((p) => [p[0] + 11, p[1]]), { w: 1.4, color: PAL.inkSoft, alpha: 0.4, seed: 8 });
  // axe-cut strokes: the oldest way to paint a cliff
  for (let i = 0; i < 46; i++) {
    const y = R.r(-20, L.y - 150);
    const k = clamp((L.y - 20 - y) / 900);
    const x0 = L.x + 160 + k * 130;
    const x = R.r(x0, 1850);
    if (Math.abs(x - 1876) < 34) continue;
    const len = R.r(30, 90);
    stroke(g, [[x, y], [x - len * 0.18, y + len * 0.55], [x - len * 0.1, y + len]], { w: R.r(4, 13), color: PAL.inkSoft, alpha: R.r(0.2, 0.5), dry: 0.65, taper: [0.05, 0.6], seed: i + 20, core: 0 });
  }
  stroke(g, edge, { w: 7, dry: 0.5, alpha: 0.85, seed: 9, wobble: 0.9, taper: [0.02, 0.1] });
  line(g, [[L.x + 260, L.y - 420], [L.x + 300, L.y - 330], [L.x + 280, L.y - 250], [L.x + 320, L.y - 160]], { w: 2, alpha: 0.5, seed: 10 });
  // small ledges for small feet, and the crevice where the nest is
  for (const [x, y, w] of [[1722, 612, 74], [1836, 382, 60], [1764, 548, 96]]) {
    stroke(g, [[x - w / 2, y + 2], [x, y - 2], [x + w / 2, y + 3]], { w: 7, color: PAL.inkSoft, alpha: 0.85, dry: 0.4, seed: x });
    dots(g, x, y - 5, { n: 7, rx: w * 0.4, ry: 3, color: PAL.mossDeep, seed: x + 1 });
  }
  wash(g, ellipsePoly(1770, 520, 40, 26, 12), { color: PAL.ink, alpha: 0.72, spread: 0.08, seed: 12 });
  kitPine(g, L.x + 196, L.y - 330, 120, { seed: 4, lean: -0.7, crooked: 1.4, alpha: 0.75, spread: 0.5 });
  kitPine(g, 1930, L.y - 124, 150, { seed: 7, lean: -0.3, crooked: 1.2, alpha: 0.8 });
  mist(g, { x: 1860, y: 190, w: 420, h: 90, seed: 21, alpha: 0.5 });
  mist(g, { x: 1880, y: L.y - 170, w: 300, h: 60, seed: 22, alpha: 0.85 });
  // the ledge and the rock under it, falling away into the mist
  const body = [...top, [1968, 1146], [L.x + 46, 1146], [L.x + 6, L.y + 190], [L.x + 28, L.y + 100], [L.x - 6, L.y + 30]];
  solid(g, body, '#e3d8c0');
  wash(g, body, { color: PAL.inkMid, alpha: 0.74, spread: 0.008, layers: 12, grain: 0.5, seed: 14, fade: { from: [0, L.y], to: [0, 1120], a0: 1, a1: 0.35 } });
  wash(g, [[L.x, L.y], [L.x + 110, L.y + 10], [L.x + 150, L.y + 320], [L.x + 46, 1146], [L.x + 6, L.y + 190], [L.x + 28, L.y + 100], [L.x - 6, L.y + 30]], { color: PAL.ink, alpha: 0.4, spread: 0.05, seed: 15, grain: 0.5, fade: { from: [0, L.y], to: [0, 1120], a0: 1, a1: 0.2 } });
  for (let i = 0; i < 26; i++) {
    const x = R.r(L.x + 30, 1940);
    const y = R.r(L.y + 30, 1060);
    const len = R.r(30, 80);
    stroke(g, [[x, y], [x - len * 0.2, y + len * 0.5], [x - len * 0.1, y + len]], { w: R.r(4, 12), color: PAL.ink, alpha: R.r(0.14, 0.36), dry: 0.65, taper: [0.05, 0.6], seed: i + 80, core: 0 });
  }
  // the top of the ledge catches the light; a path goes on up
  wash(g, [...top, ...top.map((p) => [p[0] + 6, p[1] + 26]).reverse()], { color: PAL.goldPale, alpha: 0.5, spread: 0.03, seed: 16, grain: 0.4 });
  stroke(g, top, { w: 6, dry: 0.45, alpha: 0.88, seed: 17, wobble: 0.8, taper: [0.02, 0.05] });
  stroke(g, [[L.x - 6, L.y + 30], [L.x + 28, L.y + 100], [L.x + 6, L.y + 190], [L.x + 30, L.y + 290]], { w: 7, dry: 0.5, alpha: 0.85, seed: 18, taper: [0.02, 0.5] });
  for (const dx of [40, 130, 250, 372, 440]) grass(g, L.x + dx, L.y - 2 - dx * 0.2 + (dx < 100 ? 0 : 10), { n: 5, h: 22, seed: dx, alpha: 0.75 });
  moss(g, L.x + 250, L.y - 8, 90, { h: 12, seed: 5 });
  dots(g, L.x + 60, L.y + 12, { n: 12, rx: 50, ry: 6, color: PAL.mossDeep, seed: 6 });
}

function paintNearCliff(g) {
  const R = rng(808);
  const topPoly = [...GROUND, ...LIP.slice(1), [-60, 1146]];
  solid(g, topPoly, '#e4d5b2');
  wash(g, topPoly, { color: mix(PAL.clay, PAL.ochre, 0.4), alpha: 0.5, spread: 0.008, layers: 12, seed: 2, grain: 0.45 });
  wash(g, [[-60, 930], [300, 912], [640, 880], [800, 850], [770, 900], [600, 940], [300, 960], [-60, 980]], { color: PAL.moss, alpha: 0.42, spread: 0.08, seed: 3, grain: 0.5 });
  wash(g, [[-60, 1010], [300, 1000], [600, 1020], [700, 1060], [650, 1146], [-60, 1146]], { color: PAL.mossDeep, alpha: 0.36, spread: 0.08, seed: 4, grain: 0.5 });
  // the worn way to the tree
  wash(g, [[-60, 960], [280, 946], [500, 920], [690, 868], [790, 824], [800, 846], [690, 902], [500, 956], [280, 986], [-60, 1000]], { color: PAL.paperLight, alpha: 0.5, spread: 0.08, seed: 5, grain: 0.4 });
  // the face of the cliff, in its own shadow
  const face = [...FACE_OUT, ...LIP.slice().reverse()];
  solid(g, face, '#d9cdb4');
  wash(g, face, { color: PAL.inkMid, alpha: 0.8, spread: 0.008, layers: 12, seed: 6, grain: 0.5 });
  wash(g, face, { color: PAL.ink, alpha: 0.3, spread: 0.03, seed: 7, grain: 0.5, fade: { from: [760, 0], to: [900, 0], a0: 1, a1: 0.2 } });
  for (let i = 0; i < 22; i++) {
    const y = R.r(850, 1130);
    const k = (y - 826) / 320;
    const xl = 852 - k * 212 + 14;
    const x = R.r(xl, 890);
    const len = R.r(28, 70);
    stroke(g, [[x, y], [x - len * 0.22, y + len * 0.5], [x - len * 0.12, y + len]], { w: R.r(4, 12), color: PAL.ink, alpha: R.r(0.2, 0.45), dry: 0.65, taper: [0.05, 0.6], seed: i + 30, core: 0 });
  }
  stroke(g, GROUND, { w: 7, dry: 0.45, alpha: 0.88, seed: 8, wobble: 0.8, taper: [0.02, 0.05] });
  stroke(g, LIP, { w: 6, dry: 0.45, alpha: 0.85, seed: 9, wobble: 0.8, taper: [0.03, 0.03] });
  stroke(g, FACE_OUT, { w: 8, dry: 0.5, alpha: 0.9, seed: 10, wobble: 1, taper: [0.02, 0.04] });
  // long shadows: the light is low
  for (const [x, y, w] of [[110, 928, 150], [380, 928, 190], [236, 882, 110], [566, 904, 170]]) {
    wash(g, [[x - w * 0.4, y - 6], [x + w * 0.2, y - 2], [x - w * 0.5, y + 34], [x - w * 1.3, y + 40]], { color: PAL.indigo, alpha: 0.13, spread: 0.12, seed: x, grain: 0.3 });
  }
  wash(g, [[700, 850], [770, 846], [560, 1000], [380, 1040]], { color: PAL.indigo, alpha: 0.12, spread: 0.12, seed: 44, grain: 0.3 });
  for (let i = 0; i < 20; i++) {
    const x = R.r(-40, 830);
    grass(g, x, groundY(x) + R.r(-1, 4), { n: R.i(3, 6), h: R.r(12, 28), seed: i, alpha: 0.7 });
  }
  rock(g, 44, 944, 150, 76, { seed: 3, moss: 0.8 });
  rock(g, 478, 884, 70, 30, { seed: 5, moss: 0.5 });
  fern(g, 130, 950, { seed: 2, h: 50 });
  grass(g, 520, 990, { seed: 9, h: 30 });
  grass(g, 330, 1030, { seed: 10, h: 34 });
  moss(g, 420, 1060, 260, { h: 34, seed: 7 });
  moss(g, 120, 1040, 200, { h: 30, seed: 8 });
  for (let i = 0; i < 7; i++) dots(g, R.r(40, 620), R.r(940, 1090), { n: 9, rx: 60, ry: 12, color: PAL.mossDeep, alpha: [0.2, 0.5], seed: i + 40 });
  // a little wet earth at the foot of the pine, where the rain would go if there were any
  dots(g, ROOT.x - 40, ROOT.y + 10, { n: 10, rx: 50, ry: 8, color: PAL.umber, alpha: [0.2, 0.5], seed: 71 });
}

function paintNear(g) {
  rock(g, 10, 1126, 330, 150, { seed: 12, color: PAL.inkSoft, alpha: 0.95, moss: 0.6 });
  fern(g, 250, 1120, { seed: 3, h: 150, n: 6, color: PAL.pine, alpha: 0.95 });
  grass(g, 110, 1010, { n: 8, h: 90, seed: 4, color: PAL.pine, alpha: 0.9 });
  rock(g, 1880, 1130, 420, 190, { seed: 15, color: PAL.inkSoft, alpha: 0.95, moss: 0.5, lean: -0.3 });
  grass(g, 1740, 1100, { n: 9, h: 110, seed: 6, color: PAL.pine, alpha: 0.9 });
  fern(g, 1620, 1130, { seed: 7, h: 130, n: 5, color: PAL.pine, alpha: 0.9 });
}

// ------------------------------------------------------------------ the Crooked Pine

const PR = { x: 400, y: 236, w: 640, h: 670 }; // the stage rectangle its sprites cover
const TRUNK = [[762, 848, 1.0], [750, 800, 0.9], [722, 744, 0.86], [694, 684, 1.02], [712, 622, 0.8], [750, 566, 0.66], [768, 512, 0.56], [742, 456, 0.46], [696, 410, 0.36], [664, 362, 0.25], [652, 322, 0.14]];
const BRANCHES = [
  [[750, 566, 1], [822, 552, 0.8], [892, 558, 0.6], [960, 544, 0.35]],
  [[766, 516, 1], [694, 506, 0.85], [612, 514, 0.7], [524, 498, 0.5], [462, 508, 0.3]],
  [[742, 456, 0.75], [806, 436, 0.62], [876, 440, 0.48], [938, 424, 0.3]],
  [[696, 410, 0.7], [622, 394, 0.58], [550, 400, 0.44], [486, 384, 0.28]],
  [[722, 744, 0.55], [660, 728, 0.44], [596, 738, 0.28]],
  [[664, 362, 0.4], [698, 334, 0.3], [716, 298, 0.16]],
];
const PFANS = [
  [828, 540, 36], [880, 542, 40], [930, 532, 38], [966, 536, 32], [884, 516, 28],
  [700, 494, 36], [650, 496, 40], [596, 500, 42], [540, 488, 40], [488, 494, 36], [456, 500, 28], [620, 470, 30], [566, 468, 30],
  [812, 424, 32], [860, 426, 36], [908, 418, 34], [942, 416, 28], [862, 404, 24],
  [630, 382, 32], [580, 386, 36], [530, 380, 34], [484, 374, 28], [560, 362, 24],
  [640, 716, 26], [598, 726, 28],
  [652, 318, 34], [634, 342, 28], [676, 346, 26],
];
const CROWN = [[880, 530, 100, 50], [590, 484, 150, 54], [870, 418, 90, 44], [556, 378, 100, 44], [654, 326, 50, 44], [620, 722, 50, 30]];

function trunkAt(k) {
  const n = TRUNK.length - 1;
  const f = clamp(k) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const a = TRUNK[i];
  const b = TRUNK[i + 1];
  const u = f - i;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function pineCanvas(paint) {
  const c = makeCanvas(PR.w * RES, PR.h * RES);
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.translate(-PR.x, -PR.y);
  paint(g);
  return c;
}

function paintPineWood(g) {
  const R = rng(909);
  // roots gripping the edge
  for (const [pts, w, sd] of [
    [[[748, 826], [706, 848], [660, 858], [622, 870]], 20, 1],
    [[[756, 834], [734, 862], [716, 884]], 16, 2],
    [[[772, 836], [800, 850], [826, 880], [822, 930]], 17, 3],
    [[[770, 840], [778, 868], [764, 900]], 12, 4],
  ]) {
    quickStroke(g, pts, { w: w * 0.8, color: '#57473a', alpha: 1, taper: [0, 0.6] });
    stroke(g, pts, { w, color: PAL.inkWarm, alpha: 0.92, dry: 0.4, taper: [0, 0.6], tip: [1, 0.15], seed: sd + 60, wobble: 0.9 });
  }
  // branches, then the trunk over their feet
  BRANCHES.forEach((b, i) => {
    const w = [22, 24, 20, 19, 20, 20][i];
    quickStroke(g, b, { w: w * 0.75, color: '#57473a', alpha: 1, taper: [0, 0.3] });
    stroke(g, b, { w, color: PAL.inkWarm, alpha: 0.92, dry: 0.36, taper: [0, 0.3], tip: [1, 0.2], seed: i + 70, wobble: 0.9 });
  });
  line(g, [[716, 298], [722, 284], [716, 276]], { w: 2.4, color: PAL.inkWarm, alpha: 0.9, seed: 3 }); // the snag's broken end
  line(g, [[706, 318], [724, 312]], { w: 2, color: PAL.inkWarm, alpha: 0.9, seed: 4 });
  quickStroke(g, TRUNK, { w: 74, color: '#5a4a3b', alpha: 1, taper: [0, 0.1], tip: [1, 0.3] });
  stroke(g, TRUNK, { w: 84, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.1], tip: [1, 0.3], wobble: 1, seed: 5, grain: 0.5 });
  // bark: scales, and the long twist of the grain
  for (let i = 0; i < 46; i++) {
    const k = R.r(0.02, 0.8);
    const [x, y, p] = trunkAt(k);
    const px = x + R.r(-0.36, 0.36) * 84 * p;
    line(g, [[px - 5, y - 4], [px, y + 4], [px + 5, y - 3]], { w: 1.8, color: PAL.paperShade, alpha: 0.5, seed: i });
  }
  for (const off of [-0.22, 0.1, 0.3]) {
    const pts = [];
    for (let k = 0.04; k < 0.72; k += 0.06) {
      const [x, y, p] = trunkAt(k);
      pts.push([x + (off + Math.sin(k * 9 + off * 8) * 0.14) * 84 * p, y]);
    }
    line(g, pts, { w: 2, color: PAL.ink, alpha: 0.55, seed: off * 100 + 40 });
  }
  // a hollow, an old wound healed over, moss where the rain used to run
  wash(g, ellipsePoly(752, 780, 12, 20, 12, -0.3), { color: PAL.ink, alpha: 0.8, spread: 0.08, seed: 8 });
  line(g, ring(752, 780, 16), { w: 2, color: PAL.paperShade, alpha: 0.45, seed: 9 });
  // the face: a patch where the bark fell away long ago
  const patch = ellipsePoly(FACE.x, FACE.y + 2, 37, 32, 16, -0.3);
  solid(g, patch, '#cdb893');
  wash(g, patch, { color: PAL.clay, alpha: 0.5, spread: 0.05, seed: 10, grain: 0.5 });
  wash(g, ellipsePoly(FACE.x - 14, FACE.y + 14, 22, 14, 10, -0.3), { color: PAL.umber, alpha: 0.2, spread: 0.2, seed: 11 });
  const rimP = ellipsePoly(FACE.x, FACE.y + 2, 38, 33, 18, -0.3);
  stroke(g, [...rimP, rimP[0], rimP[1]], { w: 5, color: PAL.ink, alpha: 0.8, dry: 0.45, seed: 12, taper: [0.05, 0.05], tip: [0.6, 0.6] });
  dots(g, 742, 600, { n: 14, rx: 16, ry: 30, color: PAL.mossDeep, seed: 4, flat: false });
  dots(g, 700, 742, { n: 12, rx: 14, ry: 26, color: PAL.mossDeep, seed: 5, flat: false });
  dots(g, 760, 500, { n: 8, rx: 10, ry: 20, color: PAL.moss, seed: 6, flat: false });
  for (const b of BRANCHES.slice(0, 4)) dots(g, b[1][0], b[1][1] - 9, { n: 8, rx: 40, ry: 3, color: PAL.mossDeep, seed: b[1][0] });
}

class Pine extends Actor {
  constructor(sc) {
    super({ name: 'pine', x: ROOT.x, y: ROOT.y, z: 200 });
    this.sc = sc;
    this.wood = pineCanvas(paintPineWood);
    this.dryN = pineCanvas((g) => needles(g, PFANS, false));
    this.freshN = pineCanvas((g) => needles(g, PFANS, true));
    this.fresh = 0; // how far up the sap has come
    this.awake = false;
    this.awakeLeft = 0;
    this.eye = 0;
    this.mood = 'calm';
    this.shudder = 0;
    this.gulp = -1;
    this.wet = 0;
    this.telling = false;
    this._blink = 4;
    this._blinking = 0;
    this._look = [0, 0];
    this.thinkAt = { x: 720, y: 640, bubbleUp: 70 };
    this.hit = (px, py) => {
      for (let i = 0; i < TRUNK.length - 1; i++) {
        const a = TRUNK[i];
        const b = TRUNK[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy));
        if (Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t) < 30 + 26 * a[2]) return true;
      }
      for (const [cx, cy, rx, ry] of CROWN) if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1) return true;
      return false;
    };
    this.onClick = () => this.touched();
  }

  wake(sec = 10) {
    this.awake = true;
    this.awakeLeft = Math.max(this.awakeLeft, sec);
  }

  /** A few needles let go. */
  shed(n = 3) {
    const s = this.sc;
    for (let i = 0; i < n; i++) {
      const c = CROWN[Math.floor(Math.random() * 4)];
      s.burst('leaf', c[0] + (Math.random() - 0.5) * c[2], c[1], { n: 2, spread: 30, color: this.fresh > 0.5 ? PAL.pine : DRYCOL, scale: 0.55 });
    }
  }

  async touched() {
    const s = this.sc;
    const t = s.ting;
    const f = s.f;
    if (this.telling) {
      this.shudder = 0.6;
      return;
    }
    if (!f.watered && t.has('water')) {
      if (!(await s.approach('roots'))) return;
      await s.cut(() => this.drink());
      return;
    }
    const my = s.intent;
    this.telling = true;
    try {
      const was = this.eye > 0.5;
      this.wake(18);
      t.face(FACE.x);
      t.lookAt(FACE.x, FACE.y);
      if (!was) {
        // it takes its time
        s.sfx('creak', { dur: 1.5, pitch: 0.7, x: this.x });
        this.shudder = 0.5;
        await s.wait(0.7);
        s.sfx('yawn', { kind: 'pine', x: this.x });
        this.shed(3);
        await s.wait(1.5);
      } else {
        s.voice('pine', 'chat', { x: this.x });
        this.shudder = 0.4;
        await s.wait(0.5);
      }
      t.lookAt(null);
      if (s.intent !== my) return;
      if (!f.watered && f.toldDry) {
        f.toldDry = false;
        await this.thirst();
        return;
      }
      f.toldDry = true;
      // the straight ones, and what became of them
      for (const st of f.stumps) st.wake(7);
      f.axe.cringe();
      s.voice('pine', 'chat', { x: this.x });
      await s.think(this.thinkAt, ['treeStraight', 'arrow', 'axe', 'arrow', 'plank'], { dur: 4.6, side: 1 });
      if (s.intent !== my) return;
      // and the crooked one
      this.mood = 'happy';
      s.voice('pine', 'happy', { x: this.x });
      for (const d of f.flock) if (d.free && d.home.x < 1000 && d.home.y < 600) d.ruffle(s, Math.random() * 1.5);
      await s.think(this.thinkAt, ['treeCrooked', 'axe', 'no', 'arrow', 'twoBirds', 'shade'], { dur: 5.4, side: 1 });
      this.mood = 'calm';
      if (s.intent !== my) return;
      if (!f.watered) await this.thirst();
    } finally {
      this.telling = false;
      this.mood = 'calm';
    }
  }

  /** Dry: a cough of dust, and the one thing it wants. */
  async thirst() {
    const s = this.sc;
    this.wake(8);
    this.mood = 'sad';
    this.shudder = 1;
    s.voice('pine', 'sad', { x: this.x });
    s.burst('dust', FACE.x + 6, FACE.y + 26, { n: 9, spread: 10, dir: [50, -10] });
    this.shed(4);
    s.f.bough.gust = 0.5;
    await s.think(this.thinkAt, ['drop', 'q'], { dur: 2.6, side: 1 });
    this.mood = 'calm';
  }

  /** Water on the roots. */
  async drink() {
    const s = this.sc;
    const t = s.ting;
    const f = s.f;
    const b = f.bough;
    await t.pourAt(ROOT.x - 40, ROOT.y + 6, { all: true });
    s.burst('drop', ROOT.x - 40, ROOT.y, { n: 12, spread: 30 });
    s.sfx('splash', { x: ROOT.x });
    s.tween(this, { wet: 1 }, 0.6);
    this.wake(40);
    this.mood = 'surprised';
    await s.wait(0.6);
    // three swallows go up the trunk
    for (let i = 0; i < 3; i++) {
      s.sfx('gulp', { kind: 'pine', x: this.x });
      this.gulp = 0;
      await s.tween(this, { gulp: 1 }, 0.55, ease.in);
      this.gulp = -1;
      await s.wait(0.08);
    }
    this.mood = 'happy';
    // the sap rises: green from the roots up, and out along the bough
    s.sfx('rustle', { dur: 2.6, x: this.x });
    s.voice('pine', 'happy', { x: this.x });
    s.tween(b, { fresh: 1 }, 2.8, ease.io);
    await s.tween(this, { fresh: 1 }, 2.6, ease.io);
    f.watered = true;
    s.tween(this, { wet: 0.4 }, 3);
    await s.wait(0.3);
    // and the long bough lifts out of the gorge like an arm after sleep
    s.sfx('creak', { dur: 2.6, pitch: 0.8, x: 1000 });
    s.sfx('yawn', { kind: 'pine', x: this.x });
    this.shudder = 1;
    for (const d of f.flock) if (d.free && d.home.x < 1000) d.ruffle(s, Math.random() * 0.8);
    t.lookAt(1200, 600);
    await s.tween(b, { swing: 1.07 }, 2.4, ease.io);
    s.sfx('whoosh', { dur: 0.8, x: 1300 });
    const tip = b.at(1);
    s.burst('leaf', tip.x - 60, tip.y, { n: 10, spread: 70, color: PAL.pine, scale: 0.6 });
    await s.tween(b, { swing: 0.97 }, 0.5, ease.io);
    await s.tween(b, { swing: 1 }, 0.45, ease.io);
    f.out = true;
    b.enabled = false;
    s.walk.setOpen('bough', true);
    s.stinger('step');
    this.mood = 'calm';
    // the thief has been waiting for exactly this
    const th = f.thief;
    await th.caw(s, 1);
    await th.flyTo(s, LEDGE.x + 150, LEDGE.y - 16, { arc: 150 });
    th.dir = -1;
    th.z = LEDGE.y + 2;
    th.caw(s, 2);
    s.burst('glint', th.x - 26, th.y - 46, { n: 4, spread: 8 });
    s.sfx('glint', { x: th.x });
    t.face(th.x);
    t.lookAt(th.x, th.y - 40);
    await s.think(t, ['shard'], { dur: 1.8 });
    t.lookAt(null);
  }

  update(dt) {
    if (this.awake) {
      this.awakeLeft -= dt;
      if (this.awakeLeft <= 0 && !this.telling) this.awake = false;
    }
    // old eyes open slowly
    this.eye += clamp((this.awake ? 1 : 0) - this.eye, -dt * 0.6, dt * 0.85);
    this.shudder = Math.max(0, this.shudder - dt * 1.1);
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.3;
        this._blink = 3 + Math.random() * 5;
      }
    }
    const p = this.sc.game.pointer;
    let lx = 0;
    let ly = 0;
    if (p.seen && this.awake) {
      const dx = p.x - FACE.x;
      const dy = p.y - FACE.y;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 200);
      lx = (dx / d) * m;
      ly = (dy / d) * m;
    }
    this._look[0] += (lx - this._look[0]) * Math.min(1, dt * 2.5);
    this._look[1] += (ly - this._look[1]) * Math.min(1, dt * 2.5);
  }

  draw(ctx, s) {
    const t = s.t;
    ctx.save();
    ctx.translate(ROOT.x, ROOT.y);
    ctx.rotate(Math.sin(t * 34) * this.shudder * 0.005 + Math.sin(t * 0.6) * 0.0015);
    ctx.translate(-ROOT.x, -ROOT.y);
    if (this.wet > 0.01) {
      ctx.fillStyle = rgba(PAL.umber, 0.34 * this.wet);
      ctx.beginPath();
      ctx.ellipse(ROOT.x - 34, ROOT.y + 14, 92, 20, -0.08, 0, TAU);
      ctx.fill();
    }
    ctx.drawImage(this.wood, PR.x, PR.y, PR.w, PR.h);
    // needles: dry above the line the sap has reached, green below it
    const sapY = lerp(PR.y + PR.h, PR.y - 10, this.fresh);
    if (this.fresh < 0.999) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PR.x, PR.y, PR.w, sapY - PR.y);
      ctx.clip();
      ctx.drawImage(this.dryN, PR.x, PR.y, PR.w, PR.h);
      ctx.restore();
    }
    if (this.fresh > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PR.x, sapY, PR.w, PR.y + PR.h - sapY);
      ctx.clip();
      ctx.drawImage(this.freshN, PR.x, PR.y, PR.w, PR.h);
      ctx.restore();
    }
    // a swallow on its way up
    if (this.gulp >= 0) {
      const [gx, gy, gp] = trunkAt(0.04 + this.gulp * 0.6);
      ctx.fillStyle = rgba(PAL.paperShade, 0.5 * Math.sin(Math.PI * clamp(this.gulp + 0.05)));
      ctx.beginPath();
      ctx.ellipse(gx, gy, 46 * gp, 20, 0, 0, TAU);
      ctx.fill();
    }
    // old man's beard: lichen hanging under the face
    for (let i = 0; i < 7; i++) {
      const bx = FACE.x - 30 + i * 9;
      const by = FACE.y + 28 + Math.sin(i * 1.7) * 5 + (i > 4 ? -6 : 0);
      const len = 26 + ((i * 37) % 30);
      const sw = Math.sin(t * 1.3 + i * 0.8) * (3 + this.shudder * 8) + s.f.bough.gust * 14;
      quickStroke(ctx, [[bx, by], [bx + sw * 0.4 - 2, by + len * 0.5], [bx + sw - 3, by + len]], { w: 3.4, color: i % 2 ? '#b7c2a4' : '#a3b192', alpha: 0.9, taper: [0.05, 0.7], tip: [0.9, 0.1], step: 4 });
    }
    const open = this._blinking > 0 && this.eye > 0.6 ? 0.1 : this.eye;
    drawEyes(ctx, FACE.x, FACE.y, { s: 2.2, gap: 16, open, look: this._look, mood: this.eye > 0.6 ? this.mood : 'calm' });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the bough

function paintBoughWood(g) {
  const R = rng(1010);
  const ay = (u) => BAY + Math.sin(u * 9.4) * 4 * (1 - u * 0.4) + Math.sin(u * 23) * 1.5;
  const pts = [[2, BAY + 2, 1.05]];
  for (let u = 0; u <= 1.001; u += 0.05) pts.push([BM + u * BL, ay(u), thick(u) / 46]);
  quickStroke(g, pts, { w: 40, color: '#5a4a3b', alpha: 1, taper: [0, 0.04], tip: [1, 0.6] });
  stroke(g, pts, { w: 46, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.04], tip: [1, 0.5], wobble: 0.8, seed: 7, grain: 0.5 });
  for (let i = 0; i < 30; i++) {
    const u = R.r(0.02, 0.9);
    const x = BM + u * BL;
    const y = ay(u) + R.r(-0.3, 0.3) * thick(u);
    line(g, [[x - 4, y - 3], [x + 1, y + 3], [x + 6, y - 2]], { w: 1.6, color: PAL.paperShade, alpha: 0.5, seed: i });
  }
  for (const [u, len, ang] of BTWIGS) {
    const x = BM + u * BL;
    const y = ay(u);
    stroke(g, [[x, y], [x + Math.cos(ang) * len * 0.5 + 3, y + Math.sin(ang) * len * 0.5], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], { w: 7, color: PAL.inkWarm, alpha: 0.92, dry: 0.3, taper: [0, 0.5], tip: [1, 0.3], seed: u * 100 });
  }
  // a stub where a branch broke long ago
  stroke(g, [[BM + 150, ay(0.21) + 8], [BM + 160, ay(0.21) + 26]], { w: 9, color: PAL.inkWarm, alpha: 0.92, dry: 0.3, taper: [0, 0.2], tip: [1, 0.7], seed: 31 });
  dots(g, BM + 120, BAY - 20, { n: 16, rx: 90, ry: 4, color: PAL.mossDeep, seed: 3 });
  dots(g, BM + 380, BAY - 12, { n: 10, rx: 70, ry: 3, color: PAL.mossDeep, seed: 4 });
}
// twigs on the bough: [u, length, direction] in the bough's own frame (up is negative)
const BTWIGS = [[0.3, 50, -1.25], [0.44, 28, 1.25], [0.56, 62, -1.1], [0.66, 40, -1.4], [0.85, 24, 1.1], [1.0, 34, -0.25]];
const BFANS = BTWIGS.map(([u, len, ang]) => [BM + u * BL + Math.cos(ang) * len, BAY + Math.sin(ang) * len, ang > 0 ? 22 : 24 + len * 0.16, ang > 0 ? Math.PI / 2 : ang * 0.4 - Math.PI / 2 + 0.5]).concat([[BM + 0.56 * BL - 20, BAY - 40, 22, -1.9]]);

function boughCanvas(paint) {
  const c = makeCanvas((BM + BL + BMR) * RES, BH * RES);
  const g = c.getContext('2d');
  g.scale(RES, RES);
  paint(g);
  return c;
}

class Bough extends Actor {
  constructor(sc) {
    super({ name: 'bough', x: BOUGH0.x, y: BOUGH0.y, z: 300 });
    this.sc = sc;
    this.wood = boughCanvas(paintBoughWood);
    this.dryN = boughCanvas((g) => needles(g, BFANS, false));
    this.freshN = boughCanvas((g) => needles(g, BFANS, true));
    // the knuckle of root that hides where the bough begins
    this.knR = { x: 740, y: 760, w: 150, h: 120 };
    this.knuckle = makeCanvas(this.knR.w * RES, this.knR.h * RES);
    const kg = this.knuckle.getContext('2d');
    kg.scale(RES, RES);
    kg.translate(-this.knR.x, -this.knR.y);
    for (const [pts, w, sd] of [
      [[[770, 790], [800, 800], [826, 822], [836, 852]], 18, 1],
      [[[766, 806], [790, 826], [800, 856]], 14, 2],
    ]) {
      quickStroke(kg, pts, { w: w * 0.8, color: '#57473a', alpha: 1, taper: [0, 0.5] });
      stroke(kg, pts, { w, color: PAL.inkWarm, alpha: 0.94, dry: 0.4, taper: [0, 0.5], tip: [1, 0.2], seed: sd + 20, wobble: 0.9 });
    }
    dots(kg, 800, 794, { n: 9, rx: 24, ry: 5, color: PAL.mossDeep, seed: 9 });
    this.swing = 0; // 0 hanging dry .. 1 out over the gorge
    this.fresh = 0;
    this.load = 0; // jackdaws aboard (sprung)
    this.loadV = 0;
    this.loadTo = 0;
    this.tingU = 0;
    this.gust = 0;
    this.pts = boughPts(DRY.a0, DRY.k);
    this.hit = (px, py) => {
      for (let i = 0; i < BN; i += 2) if (Math.hypot(px - this.pts[i].x, py - this.pts[i].y) < 52) return true;
      return false;
    };
    this.onClick = () => this.touchedDry();
  }

  /** Dry and hanging: it rattles, and the pine dreams of rain. */
  async touchedDry() {
    const s = this.sc;
    this.gust = 1;
    s.sfx('rustle', { dur: 0.8, x: 900 });
    const p = this.at(0.3);
    s.burst('leaf', p.x, p.y, { n: 5, spread: 40, color: DRYCOL, scale: 0.55 });
    s.burst('dust', p.x, p.y, { n: 4, spread: 30 });
    const pine = s.f.pine;
    if (!pine.telling && !s.busy) {
      pine.wake(5);
      await s.think(pine.thinkAt, ['drop', 'q'], { dur: 2.2, side: 1 });
    }
  }

  at(u) {
    const f = clamp(u) * BN;
    const i = Math.min(BN - 1, Math.floor(f));
    const a = this.pts[i];
    const b = this.pts[i + 1];
    const k = f - i;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: a.a };
  }
  /** A point on the upper side of the bough (where feet go), or with side = -1 the under side. */
  top(u, side = 1) {
    const p = this.at(u);
    const h = (thick(u) / 2 - 3) * side;
    return { x: p.x + Math.sin(p.a) * h, y: p.y - Math.cos(p.a) * h, a: p.a };
  }
  uAtX(x) {
    const P = this.pts;
    if (x <= P[0].x) return 0;
    for (let i = 0; i < BN; i++) if (x <= P[i + 1].x) return (i + (x - P[i].x) / (P[i + 1].x - P[i].x || 1)) / BN;
    return 1;
  }

  update(dt, s) {
    this.loadV += (-(this.load - this.loadTo) * 70 - this.loadV * 6.5) * dt;
    this.load += this.loadV * dt;
    this.gust = Math.max(0, this.gust - dt * 0.9);
    const sw = this.swing;
    const a0 = lerp(DRY.a0, OUT.a0, sw) + this.load * PER.a0;
    const k = lerp(DRY.k, OUT.k, sw) + this.load * PER.k + this.tingU * TING_K;
    const sway = Math.sin(s.t * 0.9) * 0.006 + Math.sin(s.t * 6.5) * 0.03 * this.gust;
    this.pts = boughPts(a0, k, sway);
  }

  draw(ctx) {
    const P = this.pts;
    const ds = BL / BN;
    const H = BH * RES;
    for (let i = 0; i < BN; i++) {
      const u = i / BN;
      const sx = i === 0 ? 0 : BM + u * BL;
      const w = ds + (i === 0 ? BM : 0) + (i === BN - 1 ? BMR : 2);
      const dx = i === 0 ? -BM : 0;
      ctx.save();
      ctx.translate(P[i].x, P[i].y);
      ctx.rotate(P[i].a);
      ctx.drawImage(u < this.fresh ? this.freshN : this.dryN, sx * RES, 0, w * RES, H, dx, -BAY, w, BH);
      ctx.drawImage(this.wood, sx * RES, 0, w * RES, H, dx, -BAY, w, BH);
      ctx.restore();
    }
    const k = this.knR;
    ctx.drawImage(this.knuckle, k.x, k.y, k.w, k.h);
  }
}

// ------------------------------------------------------------------ the clattering of jackdaws

const TREASURES = [
  (c) => {
    // a cash coin
    c.fillStyle = PAL.gold;
    c.beginPath();
    c.arc(3, 2, 6.5, 0, TAU);
    c.fill();
    c.fillStyle = PAL.ink;
    c.fillRect(1, 0, 4, 4);
  },
  (c) => {
    // a little bell
    c.fillStyle = PAL.gamboge;
    c.beginPath();
    c.arc(3, 5, 6, Math.PI, 0);
    c.lineTo(10, 10);
    c.lineTo(-4, 10);
    c.closePath();
    c.fill();
    c.fillStyle = PAL.ink;
    c.beginPath();
    c.arc(3, 11, 1.8, 0, TAU);
    c.fill();
  },
  (c) => {
    // a key
    c.strokeStyle = PAL.inkPale;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(3, 4, 4, 0, TAU);
    c.moveTo(3, 8);
    c.lineTo(3, 19);
    c.lineTo(7, 19);
    c.moveTo(3, 15);
    c.lineTo(6, 15);
    c.stroke();
  },
  (c) => {
    // a spoon
    c.fillStyle = '#c9cdd0';
    c.beginPath();
    c.ellipse(3, 4, 4.5, 6, 0, 0, TAU);
    c.fill();
    c.fillRect(2, 9, 2.4, 12);
  },
  (c) => {
    // a button
    c.fillStyle = PAL.rouge;
    c.beginPath();
    c.arc(3, 3, 6, 0, TAU);
    c.fill();
    c.fillStyle = PAL.ink;
    c.beginPath();
    c.arc(1.5, 2, 1, 0, TAU);
    c.arc(4.5, 4, 1, 0, TAU);
    c.fill();
  },
];
const PEBBLE_IN_BEAK = (c) => {
  c.fillStyle = PAL.inkMid;
  c.beginPath();
  c.ellipse(4, 3, 9, 6.5, 0.2, 0, TAU);
  c.fill();
};

class Daw extends Jackdaw {
  constructor(o) {
    super(o);
    this.home = { x: o.x, y: o.y, dir: o.dir ?? 1, z: o.z, s: o.s ?? 1 };
    this.boughS = Math.min(this.home.s, 0.7);
    this.on = 'home'; // 'home' | 'going' | 'bough'
    this.slot = null;
    this.flip = 0;
    this.lifeBusy = false;
    this.lt = 1.5 + Math.random() * (o.gap ? o.gap[1] : 6);
  }
  get free() {
    return this.on === 'home' && !this.lifeBusy && this.pose === 'perch';
  }
  update(dt, scene) {
    super.update(dt);
    if (this.life && this.free && !scene.f.calling) {
      this.lt -= dt;
      if (this.lt <= 0) {
        const g = this.gap || [4, 9];
        this.lt = g[0] + Math.random() * (g[1] - g[0]);
        this.act(scene, this.life);
      }
    }
  }
  /** Do one thing, and be busy while doing it. */
  async act(scene, fn) {
    if (this.lifeBusy) return;
    this.lifeBusy = true;
    try {
      await fn(this, scene);
    } finally {
      this.lifeBusy = false;
    }
  }
  /** Feathers up, and maybe a word. */
  async ruffle(scene, delay = 0) {
    if (delay) await scene.wait(delay);
    this._qv += 3;
    if (Math.random() < 0.6) await this.caw(scene, 1);
  }
  /** Fly to a place that may be moving (a bough that bows): target() gives it afresh every frame. */
  async flyOn(scene, target, o = {}) {
    const x0 = this.x;
    const y0 = this.y;
    const p = target();
    const d = Math.hypot(p.x - x0, p.y - y0);
    const dur = o.dur ?? clamp(d / 560, 0.8, 2.1);
    const arc = o.arc ?? Math.min(150, d * 0.22);
    if (Math.abs(p.x - x0) > 6) this.dir = p.x > x0 ? 1 : -1;
    this._qv += 3;
    await scene.wait(0.1);
    this.pose = 'fly';
    scene.sfx('flap', { x: this.x });
    await scene.run(
      dur,
      (k, raw) => {
        const q = target();
        this.x = x0 + (q.x - x0) * k;
        this.y = y0 + (q.y - y0) * k - Math.sin(Math.PI * raw) * arc;
        this.tiltBody = Math.cos(Math.PI * raw) * -0.25;
      },
      ease.io,
    );
    this.tiltBody = 0;
    this.pose = 'perch';
    this._qv -= 4;
  }
  draw(ctx, scene) {
    if (!this.rot) return super.draw(ctx, scene);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.translate(-this.x, -this.y);
    super.draw(ctx, scene);
    ctx.restore();
  }
}

// where each of the nine lands: u along the bough; `under` hangs upside down; `rim` sits on the bowl
const SLOTS = [{ u: 0.88 }, { u: 0.935 }, { u: 0.66 }, { u: 0.995 }, { u: 0.59 }, { u: 0.95, under: true }, { u: 0.52 }, { u: 0.45 }, { rim: true }];

function slotPoint(s, d) {
  const sl = d.slot;
  const b = s.f.bough;
  if (sl.rim) {
    const t = s.ting;
    return { x: t.x - t.dir * 24 * t.s, y: t.y - (93 + t.lift) * t.s };
  }
  if (!sl.under || d.flip <= 0) return b.top(sl.u);
  const a = b.top(sl.u);
  const c = b.top(sl.u, -1);
  return { x: lerp(a.x, c.x, d.flip), y: lerp(a.y, c.y, d.flip) };
}

const LIVES = {
  caller: async (d, s) => {
    await d.caw(s, Math.random() < 0.5 ? 1 : 2);
    const o = s.f.daws.answerer;
    if (o.free) {
      await s.wait(0.3);
      await o.act(s, (x) => x.caw(s, 1));
    }
  },
  hop: async (d, s) => {
    await d.hopTo(s, d.x, d.y, { h: 14 });
    if (Math.random() < 0.5) d.dir *= -1;
  },
  preen: async (d, s) => {
    for (let i = 0; i < 3; i++) {
      await s.tween(d, { lurch: 1.5, beak: 0.3 }, 0.18);
      await s.wait(0.12);
      await s.tween(d, { lurch: 0, beak: 0 }, 0.16);
    }
    d._qv += 2.5;
  },
  watch: async (d, s) => {
    d.dir *= -1;
    d._qv += 1.5;
    if (Math.random() < 0.3) await d.caw(s, 1);
  },
  peck: async (d, s) => {
    const x = clamp(d.home.x + (Math.random() - 0.5) * 110, 640, 720);
    await d.hopTo(s, x, groundY(x) + 12);
    for (let i = 0; i < 2; i++) {
      await s.tween(d, { lurch: 2.2 }, 0.12);
      await s.tween(d, { lurch: 0 }, 0.14);
    }
  },
  glide: async (d, s) => {
    const to = d.x > 1200 ? d.alt : d.home;
    await d.flyTo(s, to.x, to.y, { arc: 120, dur: 2.0 });
    d.dir = to.dir ?? 1;
  },
  treasure: (d, s) => showTreasure(s),
  startle: async (d, s) => {
    await d.hopTo(s, d.x, d.y, { h: 30 });
    await d.caw(s, 2);
    d._qv += 3;
  },
};

/** The nest's keeper takes out one shining thing, shows it, and puts it back. */
async function showTreasure(s) {
  const d = s.f.daws.nester;
  const n = s.f.nest;
  if (d.on !== 'home' || d.showing) {
    n.wobble = 1;
    s.sfx('clink', { x: n.x });
    s.burst('glint', n.x, n.y - 14, { n: 3, spread: 16 });
    return;
  }
  d.showing = true;
  d.dir = 1;
  await s.tween(d, { lurch: 2 }, 0.16);
  d.carry = TREASURES[(s.f.treasureI = ((s.f.treasureI ?? -1) + 1) % TREASURES.length)];
  s.sfx('clink', { x: n.x });
  await s.tween(d, { lurch: 0 }, 0.18);
  d.dir = -1;
  d._qv += 2;
  s.burst('glint', d.x - 20, d.y - 40, { n: 4, spread: 10 });
  if (s.f.treasureI === 1) s.sfx('chime', { tone: 'zhi', x: d.x });
  else s.sfx('glint', { x: d.x });
  await s.wait(1.5);
  d.dir = 1;
  await s.tween(d, { lurch: 2 }, 0.16);
  d.carry = null;
  s.sfx('clink', { x: n.x });
  n.wobble = 0.6;
  await s.tween(d, { lurch: 0 }, 0.18);
  d.showing = false;
}

function makeDaws(s) {
  const f = s.f;
  const defs = [
    // name, x, y, s, dir, life, gap, trick
    ['pecker', 684, groundY(684) + 12, 0.88, -1, 'peck', [3, 7], 'startle'],
    ['caller', 900, 549, 0.76, 1, 'caller', [5, 10], 'hop'],
    ['sitter', 0, 0, 0.8, 1, 'hop', [5, 11], 'startle'],
    ['answerer', 520, 388, 0.6, 1, 'hop', [7, 14], 'startle'],
    ['preener', 566, 506, 0.72, -1, 'preen', [4, 9], 'hop'],
    ['lookout', 717, 292, 0.52, 1, 'watch', [2.5, 5], 'startle'],
    ['sleepy', 1722, 606, 0.58, -1, null, null, 'startle'],
    ['nester', 1736, 544, 0.6, 1, 'treasure', [9, 16], 'treasure'],
    ['glider', 1836, 376, 0.5, -1, 'glide', [9, 15], 'glide'],
  ];
  f.daws = {};
  f.flock = [];
  for (const [name, x, y, sc, dir, life, gap, trick] of defs) {
    const d = s.add(new Daw({ name: 'daw:' + name, x, y, s: sc, dir, z: name === 'pecker' ? null : y < 620 && x < 1100 ? 310 : y + 4 }));
    d.life = life ? LIVES[life] : null;
    d.gap = gap;
    d.trick = LIVES[trick];
    d.onClick = async () => {
      if (d.on === 'bough') {
        f.bough.loadV += 1.2;
        d._qv += 3;
        s.voice('jackdaw', 'chat', { x: d.x });
        return;
      }
      if (!d.free) return;
      await d.act(s, async () => {
        await d.caw(s, 1);
        await d.trick(d, s);
      });
    };
    f.daws[name] = d;
    f.flock.push(d);
  }
  f.daws.glider.alt = { x: 852, y: 431, dir: 1 };
  // the one with the shard: among them for now
  const th = s.add(new Jackdaw({ x: 934, y: 421, s: 0.8, dir: 1, carry: 'shard', z: 312 }));
  th.onClick = async () => {
    await th.caw(s, 1);
    await th.hopTo(s, th.x, th.y, { h: 20 });
    if (!s.busy) s.think(s.ting, ['shard'], { dur: 1.8 });
  };
  f.thief = th;
}

/** One jackdaw goes to its place on the bough. Resolves when it has landed. */
async function sendToBough(s, d, i) {
  const b = s.f.bough;
  await s.until(() => !d.lifeBusy && d.pose === 'perch');
  d.on = 'going';
  d.slot = SLOTS[i];
  d.rot = 0;
  d.flip = 0;
  d.carry = null;
  d.caw(s, 1);
  d.z = d.slot.rim ? 9000 : 330 + i;
  s.tween(d, { s: d.slot.rim ? 0.46 : d.boughS }, 0.9);
  await d.flyOn(s, () => slotPoint(s, d));
  d.on = 'bough';
  d.dir = d.slot.rim ? s.ting.dir : d.slot.u > TING_U ? -1 : 1;
  b.loadTo += 1;
  b.loadV += 1.6;
  s.sfx('creak', { dur: 0.45, pitch: 0.9 + i * 0.07, x: d.x });
  s.ting._sloshV += 2.5;
  d.caw(s, 1);
  if (d.slot.under) {
    // this one prefers the world the other way up
    await s.wait(0.25);
    await s.tween(d, { flip: 1, rot: Math.PI }, 0.4, ease.io);
  }
}

/** They all go home at once, and the bough springs back. */
function flockHome(s) {
  const b = s.f.bough;
  s.sfx('flutter', { dur: 1.8, x: 1300 });
  for (const d of s.f.flock) {
    if (d.on !== 'bough') continue;
    d.on = 'going';
    (async () => {
      await s.wait(Math.random() * 0.4);
      d.rot = 0;
      d.flip = 0;
      d.slot = null;
      b.loadTo = Math.max(0, b.loadTo - 1);
      s.tween(d, { s: d.home.s }, 0.9);
      await d.flyTo(s, d.home.x, d.home.y, { arc: 100 + Math.random() * 90 });
      d.dir = d.home.dir;
      d.z = d.home.z;
      d.on = 'home';
    })();
  }
  b.loadV -= 5;
  b.gust = 1;
}

/** The ring at the tip: the whole clattering comes, one by one. */
async function callFlock(s) {
  const f = s.f;
  const t = s.ting;
  const b = f.bough;
  f.calling = true;
  // the thief has had its fun
  const th = f.thief;
  if (!th.gone) {
    th.gone = true;
    (async () => {
      await th.caw(s, 2);
      await th.flyTo(s, 2050, 330, { land: false, dur: 1.6, arc: 180 });
      s.remove(th);
    })();
    t.lookAt(1800, 500);
    await s.wait(0.9);
  }
  const order = ['pecker', 'caller', 'sitter', 'answerer', 'preener', 'lookout', 'sleepy', 'nester', 'glider'].map((n) => f.daws[n]);
  const landings = [];
  let gap = 1.05;
  t.mood = 'surprised';
  for (let i = 0; i < order.length; i++) {
    const d = order[i];
    t.lookAt(d.x, d.y);
    landings.push(sendToBough(s, d, i));
    if (i === 3) t.mood = 'happy';
    await s.wait(gap);
    gap = Math.max(0.5, gap - 0.09);
  }
  await Promise.all(landings);
  t.lookAt(null);
  await s.wait(0.5);
  // the smallest looks into the bowl
  const small = order[8];
  await s.tween(small, { lurch: 2.2 }, 0.2);
  await s.wait(0.5);
  await s.tween(small, { lurch: 0 }, 0.2);
  small.caw(s, 1);
  await s.wait(0.5);
  // the tip rests on the far ledge
  s.sfx('tok', { x: LEDGE.x });
  s.burst('dust', LEDGE.x + 20, LEDGE.y, { n: 6, spread: 14 });
  s.stinger('solve');
  t.mood = 'calm';
  await s.wait(0.4);
  // off hops the smallest, and off hops the bowl
  small.on = 'going';
  small.z = 9000;
  (async () => {
    b.loadTo -= 1;
    s.tween(small, { s: small.home.s }, 0.9);
    await small.flyTo(s, small.home.x, small.home.y, { arc: 140 });
    small.dir = small.home.dir;
    small.z = small.home.z;
    small.on = 'home';
  })();
  await s.wait(0.25);
  f.hopping = true;
  const far = s.walk.node('far');
  await t.hopTo(far.x, far.y, { h: 80, dur: 0.6, node: 'far' });
  f.hopping = false;
  f.crossed = true;
  s.walk.setOpen('bough', false);
  s.get('onward').enabled = true;
  await s.wait(0.3);
  flockHome(s);
  t.face(1200);
  t.lookAt(1200, 500);
  await s.wait(0.5);
  await t.emote('joy');
  t.lookAt(null);
  s.f.pine.wake(8);
  s.f.pine.mood = 'happy';
  s.voice('pine', 'happy', { x: ROOT.x });
  f.calling = false;
}

/** A ring out on the bough but short of the tip: one of them comes to look, and shows where they like to sit. */
async function scout(s) {
  const d = s.f.daws.caller.free ? s.f.daws.caller : s.f.flock.find((x) => x.free);
  if (!d) return;
  const b = s.f.bough;
  d.lifeBusy = true;
  d.slot = { u: 0.995 };
  d.z = 340;
  await d.caw(s, 1);
  await d.flyOn(s, () => slotPoint(s, d));
  d.on = 'bough';
  d.dir = -1;
  b.loadTo += 1;
  b.loadV += 1.6;
  s.sfx('creak', { dur: 0.45, x: d.x });
  await d.caw(s, 2);
  await s.wait(1.3);
  d.on = 'going';
  d.slot = null;
  b.loadTo -= 1;
  b.loadV -= 1.5;
  await d.flyTo(s, d.home.x, d.home.y, { arc: 120 });
  d.dir = d.home.dir;
  d.z = d.home.z;
  d.on = 'home';
  d.lifeBusy = false;
}

// ------------------------------------------------------------------ stumps, axe, pebble, nest, cairn, the far things

function makeStumps(s) {
  const f = s.f;
  // the hollow stump that keeps the rain
  const rain = s.spirit({
    name: 'rainstump',
    x: 380,
    y: 934,
    w: 200,
    h: 130,
    stay: 3,
    voice: 'pine',
    eyes: { x: 104, y: 86, s: 1.25, gap: 26, color: PAL.paperLight, glint: PAL.ink },
    hit: { w: 190, h: 120, ay: 1 },
    paint(g, w, h) {
      paintStump(g, w, h, { seed: 3, hollow: true });
    },
    drawOver(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(100, 48, 49, 13.8, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = rgba(PAL.water, 0.94);
      ctx.beginPath();
      ctx.ellipse(100, 50, 50, 12, 0, 0, TAU);
      ctx.fill();
      // the sky in it
      ctx.fillStyle = rgba(PAL.goldPale, 0.5);
      ctx.beginPath();
      ctx.ellipse(86, 47, 22, 4, -0.1, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.7);
      ctx.lineWidth = 1.5;
      const k = (s.t * 0.4) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(112, 51, 6 + k * 34, 1.5 + k * 8, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    },
  });
  rain.onClick = async () => {
    if (!(await s.approach('stump'))) return;
    await s.cut(async () => {
      const t = s.ting;
      t.face(rain.x);
      if (t.empty) {
        await t.scoop(2);
        rain.poke(s, 'happy');
        await t.emote('yes');
      } else if (t.has('water')) {
        await t.pourAt(rain.x - 10, rain.y - 84, { all: true });
        s.sfx('plop', { x: rain.x });
        rain.poke(s, 'chat');
      }
    });
  };
  // the ghost of a straight tree, lent to whichever stump is remembering
  const gw = 260;
  const gh = 720;
  const gc = makeCanvas(gw, gh);
  const gg = gc.getContext('2d');
  kitPine(gg, gw / 2, gh - 4, gh - 30, { seed: 5, lean: 0, crooked: 0.06, spread: 0.3, color: PAL.indigo, green: 0, alpha: 0.8, branches: 9 });
  const ghost = s.actor({
    name: 'ghost',
    x: 0,
    y: 0,
    z: 150,
    alpha: 0,
    draw(ctx) {
      if (this.alpha <= 0.003) return;
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.translate(this.x, this.y);
      ctx.scale(this.k * this.flipX, this.k);
      ctx.drawImage(gc, -gw / 2, -gh, gw, gh);
      ctx.restore();
    },
  });
  ghost.k = 1;
  ghost.flipX = 1;
  let ghostId = 0;
  const remember = async (st, k, flipX) => {
    const my = ++ghostId;
    st.poke(s, 'sad');
    s.sfx('sigh', { kind: 'pine', x: st.x });
    ghost.x = st.x;
    ghost.y = st.y - st.h * 0.6;
    ghost.k = k;
    ghost.flipX = flipX;
    ghost.alpha = 0;
    await s.tween(ghost, { alpha: 0.3 }, 0.8);
    if (my !== ghostId) return;
    await s.wait(1.6);
    if (my !== ghostId) return;
    await s.tween(ghost, { alpha: 0 }, 1.2);
  };
  const mk = (name, x, y, w, h, seed, k, flipX) => {
    const st = s.spirit({
      name,
      x,
      y,
      w,
      h,
      stay: 4,
      mood: 'sad',
      voice: 'pine',
      eyes: { x: w * 0.52, y: h * 0.66, s: w / 150, gap: 24, color: PAL.paperLight, glint: PAL.ink },
      paint(g) {
        paintStump(g, w, h, { seed });
      },
    });
    st.onClick = () => remember(st, k, flipX);
    return st;
  };
  f.stumps = [mk('stumpA', 110, 934, 150, 100, 5, 1.0, 1), mk('stumpB', 236, 888, 110, 76, 8, 0.8, -1)];
}

function makeAxe(s) {
  const f = s.f;
  const AX = { x: 566, y: 910 };
  s.sprite({
    name: 'axestump',
    x: AX.x,
    y: AX.y,
    w: 170,
    h: 110,
    hit: { w: 150, h: 76, ay: 1 },
    paint(g, w, h) {
      paintStump(g, w, h, { seed: 12 });
    },
    onClick: () => axe.onClick(),
  });
  // the axe: bitten into the wood forty years ago and never fetched
  const axe = s.spirit({
    name: 'axe',
    x: AX.x + 6,
    y: AX.y - 64,
    z: AX.y + 1,
    w: 200,
    h: 170,
    ax: 0.7,
    ay: 0.9,
    stay: 5,
    mood: 'sad',
    voice: 'axe',
    eyes: { x: 131, y: 124, s: 0.95, gap: 15 },
    hit: { poly: [[-140, -116], [-126, -92], [-30, -40], [-22, 6], [20, 4], [14, -70], [-124, -124]] },
    paint(g) {
      // the handle, grey with weather
      stroke(g, sharp([[160, 113], [124, 100], [70, 77], [14, 50]]), { w: 12, color: PAL.wood, alpha: 0.97, dry: 0.3, taper: [0, 0.03], tip: [1, 1], seed: 3, wobble: 0.3 });
      line(g, [[118, 96], [70, 72], [18, 46]], { w: 1.6, color: PAL.paperShade, alpha: 0.6, seed: 4 });
      // the head: a wedge of rust, its edge sunk in the wood
      const head = [[110, 152], [157, 150], [147, 118], [142, 90], [117, 86], [117, 118]];
      solid(g, head, '#8f5a3a');
      wash(g, head, { color: PAL.sienna, alpha: 0.7, spread: 0.03, seed: 5, grain: 0.6 });
      wash(g, [[110, 152], [117, 118], [117, 86], [125, 88], [127, 120], [126, 152]], { color: PAL.umber, alpha: 0.55, spread: 0.06, seed: 6 });
      dots(g, 132, 112, { n: 16, rx: 14, ry: 22, color: PAL.ochre, alpha: [0.4, 0.9], size: [1, 2.6], seed: 7, flat: false });
      dots(g, 136, 138, { n: 8, rx: 10, ry: 10, color: PAL.umber, alpha: [0.4, 0.8], size: [1, 2.4], seed: 8, flat: false });
      stroke(g, sharp([...head, head[0]]), { w: 3.2, alpha: 0.88, dry: 0.3, seed: 9, taper: [0.02, 0.02], tip: [1, 1] });
      line(g, [[114, 148], [153, 147]], { w: 1.6, color: PAL.paperLight, alpha: 0.7, seed: 10 }); // what is left of the edge
    },
  });
  axe.cringe = () => {
    axe.wake(7);
    axe.wobble(1.6);
    s.voice('axe', 'sad', { x: axe.x });
  };
  // its seedling, if somebody is kind
  const sprout = s.sprite({
    name: 'sprout',
    x: AX.x - 72,
    y: AX.y - 2,
    z: AX.y + 2,
    w: 70,
    h: 90,
    sx: 0,
    sy: 0,
    visible: false,
    hit: { w: 60, h: 80, ay: 1 },
    paint(g) {
      stroke(g, [[34, 88], [38, 66], [30, 46], [36, 30]], { w: 5, color: PAL.inkWarm, alpha: 0.9, taper: [0, 0.4], seed: 2 });
      needles(g, [[36, 30, 22], [30, 50, 13, -2.6], [39, 62, 12, -0.6]], true);
    },
    onClick: () => {
      sprout.sw = 1;
      s.sfx('rustle', { dur: 0.4, x: sprout.x });
      axe.poke(s, 'happy');
    },
  });
  sprout.sw = 0;
  sprout.update = (dt) => {
    sprout.sw = Math.max(0, sprout.sw - dt * 1.4);
    sprout.rot = Math.sin(s.t * 1.4) * 0.03 + Math.sin(s.t * 22) * 0.1 * sprout.sw;
  };
  axe.onClick = async () => {
    const t = s.ting;
    if (t.has('water') && !f.sprouted) {
      if (!(await s.approach('axe'))) return;
      await s.cut(async () => {
        await t.pourAt(AX.x - 70, AX.y - 4, { all: true });
        s.burst('drop', AX.x - 70, AX.y - 8, { n: 8, spread: 14 });
        await s.wait(0.3);
        f.sprouted = true;
        sprout.visible = true;
        s.sfx('pop', { x: sprout.x });
        await s.tween(sprout, { sx: 1, sy: 1 }, 0.9, ease.elastic);
        axe.mood = 'surprised';
        axe.wake(8);
        axe._lookAt = [axe.x - 300, axe.y + 200];
        await s.wait(0.7);
        axe.mood = 'happy';
        axe.wobble(1);
        s.voice('axe', 'happy', { x: axe.x });
        await s.think(axe, ['sprout', 'heart'], { dur: 2.4, up: 170 });
        axe._lookAt = null;
      });
      return;
    }
    // it would leave if it could
    axe.wake();
    s.sfx('creak', { dur: 0.5, pitch: 1.5, x: axe.x });
    const sit = f.daws.sitter;
    if (sit.free) sit.act(s, (d) => d.hopTo(s, d.x, d.y, { h: 34, dur: 0.5 }));
    await s.tween(axe, { baseRot: -0.14 }, 0.22, ease.out);
    await s.tween(axe, { baseRot: 0.03 }, 0.12, ease.in);
    await s.tween(axe, { baseRot: 0 }, 0.1);
    s.sfx('tap', { x: axe.x });
    if (f.sprouted) {
      s.voice('axe', 'happy', { x: axe.x });
      return;
    }
    s.voice('axe', 'sad', { x: axe.x });
    s.burst('drop', axe.x - 6, axe.y - 16, { n: 1, spread: 2, dir: [0, 120], scale: 0.8 });
    if (!s.busy) await s.think(axe, f.axeAsked ? ['sprout', 'q'] : ['treeStraight', 'heart'], { dur: 2.2, up: 170 });
    f.axeAsked = !f.axeAsked;
  };
  f.axe = axe;
  // the jackdaw that likes the handle
  const sit = f.daws.sitter;
  sit.x = sit.home.x = AX.x - 112;
  sit.y = sit.home.y = AX.y - 172;
  sit.z = sit.home.z = AX.y + 3;
}

function makePebble(s) {
  const P0 = { x: 752, y: 986 };
  const peb = s.spirit({
    name: 'pebble',
    x: P0.x,
    y: P0.y,
    w: 76,
    h: 56,
    stay: 3,
    voice: 'pebble',
    eyes: { x: 38, y: 34, s: 0.95, gap: 17 },
    hit: { r: 38, y: -22 },
    paint(g, w, h) {
      wash(g, ellipsePoly(w / 2, h * 0.62, w * 0.4, h * 0.32, 12), { color: PAL.inkMid, alpha: 0.9, spread: 0.05, seed: 3 });
      wash(g, ellipsePoly(w / 2 + 4, h * 0.5, w * 0.3, h * 0.2, 12), { color: PAL.inkMist, alpha: 0.8, spread: 0.08, seed: 5 });
      stroke(g, [[8, 34], [14, 48], [38, 53], [62, 48], [68, 34]], { w: 3.4, dry: 0.4, alpha: 0.8, seed: 7 });
      line(g, [[10, 30], [24, 18], [46, 15], [66, 28]], { w: 1.8, alpha: 0.6, seed: 2 });
    },
  });
  peb.onClick = async () => {
    if (peb.gone) return;
    peb.gone = true;
    peb.poke(s, 'surprised');
    peb.mood = 'surprised';
    await s.wait(0.45);
    // over it goes
    s.voice('pebble', 'surprised', { x: peb.x });
    await s.run(1.15, (k) => {
      peb.x = P0.x + 50 * k + 50 * k * k;
      peb.y = P0.y + 30 * k + 300 * k * k;
      peb.baseRot = k * 9;
    });
    peb.visible = false;
    await s.wait(2.0); // it is a long way down
    s.sfx('tok', { x: 900, vel: 0.25, far: true });
    s.ripple(868, 1066, { r0: 3, r1: 22, dur: 0.9, color: PAL.inkPale, width: 1.5, squash: 0.4 });
    await s.wait(0.7);
    const back = async () => {
      peb.x = P0.x;
      peb.y = P0.y;
      peb.baseRot = 0;
      peb.visible = true;
      peb.mood = 'happy';
      peb.wake(4);
      peb.bounce(1.4);
      s.sfx('tok', { x: P0.x });
      s.voice('pebble', 'happy', { x: P0.x });
      await s.wait(1.5);
      peb.mood = 'calm';
      peb.gone = false;
    };
    const d = s.f.daws.pecker;
    if (!d.free || s.f.calling) {
      // nobody to fetch it: it climbs back by itself, somehow
      await s.wait(1.2);
      peb.x = P0.x + 30;
      peb.y = P0.y + 90;
      peb.visible = true;
      await s.run(0.5, (k) => {
        peb.x = P0.x + 30 * (1 - k);
        peb.y = P0.y + 90 * (1 - k) - Math.sin(Math.PI * k) * 50;
      });
      return back();
    }
    await d.act(s, async () => {
      d.z = 9000;
      await d.caw(s, 1);
      await d.flyTo(s, P0.x + 70, P0.y - 20, { arc: 60 });
      await s.tween(d, { lurch: 1.6 }, 0.2);
      await s.wait(0.4);
      d.lurch = 0;
      await d.flyTo(s, 900, 1180, { land: false, arc: -30, dur: 0.7 });
      await s.wait(1.1);
      d.carry = PEBBLE_IN_BEAK;
      await d.flyTo(s, P0.x + 44, P0.y + 4, { arc: 40, dur: 0.9 });
      d.dir = -1;
      await s.tween(d, { lurch: 1.5 }, 0.15);
      d.carry = null;
      d.lurch = 0;
      await back();
      await d.caw(s, 1);
      await d.flyTo(s, d.home.x, d.home.y, { arc: 80 });
      d.z = d.home.z;
      d.dir = d.home.dir;
    });
  };
}

function makeFarSide(s) {
  const f = s.f;
  const L = LEDGE;
  // the nest in its crevice: twigs, and everything that ever shone
  const nest = s.sprite({
    name: 'nest',
    x: 1778,
    y: 550,
    z: 548,
    w: 110,
    h: 60,
    hit: { w: 110, h: 70, ay: 0.8 },
    paint(g, w, h) {
      const R = rng(77);
      wash(g, ellipsePoly(w / 2, h * 0.7, w * 0.42, h * 0.24, 12), { color: PAL.umber, alpha: 0.85, spread: 0.06, seed: 3 });
      for (let i = 0; i < 26; i++) {
        const x = R.r(8, w - 8);
        const y = h * 0.72 + R.r(-8, 9);
        const a = R.r(-0.5, 0.5);
        const l = R.r(14, 30);
        line(g, [[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { w: R.r(1.4, 2.6), color: R.chance(0.5) ? PAL.woodDark : PAL.wood, alpha: 0.9, seed: i });
      }
      // the loot
      g.fillStyle = PAL.gold;
      g.beginPath();
      g.arc(40, 34, 5, 0, TAU);
      g.fill();
      g.fillStyle = PAL.rouge;
      g.beginPath();
      g.arc(70, 36, 4.4, 0, TAU);
      g.fill();
      g.fillStyle = '#c9cdd0';
      g.beginPath();
      g.ellipse(56, 31, 4, 6, 0.5, 0, TAU);
      g.fill();
      g.fillStyle = PAL.gamboge;
      g.beginPath();
      g.arc(84, 33, 3.6, 0, TAU);
      g.fill();
    },
    drawOver(ctx) {
      // it winks at the sun
      const k = (s.t * 0.7) % 3;
      const i = Math.floor((s.t * 0.7) / 3) % 4;
      if (k < 0.5) {
        const [x, y] = [[40, 34], [56, 30], [70, 36], [84, 33]][i];
        const r = Math.sin((k / 0.5) * Math.PI) * 9;
        ctx.strokeStyle = PAL.paperLight;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r);
        ctx.lineTo(x, y + r);
        ctx.stroke();
      }
    },
    onClick: () => showTreasure(s),
  });
  nest.wobble = 0;
  nest.update = (dt) => {
    nest.wobble = Math.max(0, nest.wobble - dt * 2);
    nest.rot = Math.sin(s.t * 30) * 0.04 * nest.wobble;
  };
  f.nest = nest;
  // a cairn somebody built to mark the way
  const cairn = s.spirit({
    name: 'cairn',
    x: L.x + 286,
    y: L.y - 40,
    w: 80,
    h: 100,
    stay: 3,
    voice: 'stone',
    eyes: { x: 41, y: 26, s: 0.8, gap: 14 },
    hit: { w: 76, h: 100, ay: 1 },
    paint(g, w, h) {
      for (const [y, rx, ry, sd] of [[86, 30, 12, 1], [64, 23, 10, 2], [46, 17, 8, 3], [28, 13, 9, 4]]) {
        wash(g, ellipsePoly(w / 2 + (sd % 2 ? 2 : -3), y, rx, ry, 12), { color: PAL.inkMid, alpha: 0.9, spread: 0.05, seed: sd });
        wash(g, ellipsePoly(w / 2 + 4, y - ry * 0.3, rx * 0.7, ry * 0.5, 10), { color: PAL.inkMist, alpha: 0.7, spread: 0.08, seed: sd + 9 });
        stroke(g, [[w / 2 - rx, y], [w / 2 - rx * 0.6, y + ry], [w / 2 + rx * 0.6, y + ry], [w / 2 + rx, y]], { w: 2.6, dry: 0.4, alpha: 0.8, seed: sd + 4 });
      }
      dots(g, w / 2 - 6, 80, { n: 6, rx: 16, ry: 3, color: PAL.mossDeep, seed: 2 });
    },
  });
  cairn.onClick = () => {
    cairn.poke(s);
    cairn.wobble(1.5);
    s.sfx('clack', { x: cairn.x });
  };
  // the way on
  s.actor({
    name: 'onward',
    x: 1850,
    y: L.y - 190,
    z: 20,
    enabled: false,
    cursor: 'walk',
    hit: { w: 240, h: 300 },
    onClick: async () => {
      if (!(await s.approach('out'))) return;
      s.exit('falls');
    },
  });
}

function makeView(s) {
  const par = () => [s._par[0] * 22, s._par[1] * 10];
  // the hut, far below: somebody is home
  s.actor({
    name: 'hut',
    x: HUT.x + 10,
    y: HUT.y - 4,
    z: 3,
    hit: { r: 46 },
    onClick: () => {
      s.f.smoke = 1;
      s.sfx('whistle', { dur: 1.1, soft: true, far: true, vel: 0.3, x: HUT.x });
      const t = s.ting;
      if (!s.busy && !t.walking) {
        t.face(HUT.x);
        t.lookAt(HUT.x, HUT.y);
        s.wait(1.6).then(() => t.lookAt(null));
      }
    },
  });
  // what the Circle made, long ago: touched, each gives its one pure tone and nothing more
  const pure = (name, tone, x, y, hit, outline) => {
    const a = s.actor({
      name,
      x,
      y,
      z: 4,
      hit,
      pulse: 0,
      onClick: () => {
        a.pulse = 1;
        s.sfx('pure', { tone, x, dur: 1.4 });
        s.puff(x, y - 40, null, { dull: true });
        const t = s.ting;
        if (!s.busy && !t.walking) {
          t.face(x);
          t.lookAt(x, y);
          s.wait(1.4).then(() => t.lookAt(null));
        }
      },
      update(dt) {
        this.pulse = Math.max(0, this.pulse - dt * 1.2);
      },
      draw(ctx) {
        if (this.pulse <= 0.01) return;
        const [ox, oy] = par();
        ctx.save();
        ctx.translate(ox, oy);
        ctx.strokeStyle = rgba('#ffffff', this.pulse);
        ctx.shadowColor = rgba('#fff6d8', this.pulse);
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.2;
        outline(ctx);
        ctx.stroke();
        ctx.restore();
      },
    });
    return a;
  };
  pure('cone', 'shang', CONE.x, CONE.y - 26, { r: 46 }, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(CONE.x - CONE.w, CONE.y);
    ctx.lineTo(CONE.x, CONE.y - CONE.h);
    ctx.lineTo(CONE.x + CONE.w, CONE.y);
    ctx.closePath();
  });
  const [ca, cb] = CANAL;
  pure('canal', 'yu', (ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2, (px, py) => px > ca[0] && px < cb[0] && Math.abs(py - (ca[1] + ((cb[1] - ca[1]) * (px - ca[0])) / (cb[0] - ca[0]))) < 30, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(ca[0], ca[1] - 3);
    ctx.lineTo(cb[0], cb[1] - 5);
    ctx.lineTo(cb[0], cb[1] + 5);
    ctx.lineTo(ca[0], ca[1] + 3);
    ctx.closePath();
  });
  // the river only glints
  s.actor({
    name: 'river',
    x: 0,
    y: 0,
    z: 2,
    hit: (px, py) => {
      for (let i = 0; i < RIVER.length - 1; i++) {
        const a = RIVER[i];
        const b = RIVER[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy));
        if (Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t) < 30) return true;
      }
      return false;
    },
    onClick: (sc, a, p) => {
      s.burst('glint', p.x, p.y, { n: 6, spread: 40 });
      s.sfx('shimmer', { dur: 1.2, n: 5, x: p.x });
    },
  });
}

/** A touch on the open air: wind. */
function gust(s, x, y) {
  const f = s.f;
  s.sfx('whoosh', { dur: 1.3, x });
  f.bough.gust = 1;
  f.pine.shudder = Math.max(f.pine.shudder, 0.5);
  f.pine.shed(2);
  f.wind = 1;
  s.burst('leaf', x, y, { n: 4, spread: 60, color: f.watered ? PAL.pine : DRYCOL, scale: 0.5, dir: [140, -10] });
  for (const d of f.flock) if (d.free && Math.random() < 0.6) d._qv += 2 + Math.random() * 2;
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'pine',
  act: 2,
  tint: { color: '#fbe0a6', alpha: 0.16 },

  paint(P) {
    paintSky(P.far);
    paintRanges(P.far);
    paintValley(P.far);
    paintFarCliff(P.mid);
    paintNearCliff(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    const f = s.f;
    f.watered = false;
    f.out = false;
    f.crossed = false;
    f.calling = false;
    f.hopping = false;
    f.toldDry = false;
    f.smoke = 0;
    f.wind = 0;

    const pine = s.add(new Pine(s));
    const bough = s.add(new Bough(s));
    f.pine = pine;
    f.bough = bough;

    const nodes = {
      in: [70, 978, 1],
      stump: [250, 968, 1],
      axe: [452, 950, 0.97],
      roots: [672, 888, 0.9],
      foot: [782, 830, 0.86],
      far: [LEDGE.x + 96, LEDGE.y - 2, 0.8],
      out: [LEDGE.x + 380, LEDGE.y - 78, 0.7],
    };
    const out = boughPts(OUT.a0, OUT.k);
    for (const [name, u] of BNODES) {
      const p = out[Math.round(u * BN)];
      nodes[name] = [p.x, p.y - 20, 0.84 - 0.05 * u];
    }
    s.setWalk({
      nodes,
      edges: [
        ['in', 'stump'],
        ['stump', 'axe'],
        ['axe', 'roots'],
        ['roots', 'foot'],
        ['foot', 'b0', { id: 'bough', open: false }],
        ['b0', 'b1', { id: 'bough', open: false }],
        ['b1', 'b2', { id: 'bough', open: false }],
        ['b2', 'tip', { id: 'bough', open: false }],
        ['far', 'out', { id: 'farside', open: false }],
      ],
    });

    makeDaws(s);
    makeStumps(s);
    makeAxe(s);
    makePebble(s);
    makeFarSide(s);
    makeView(s);

    // the roots: the place to pour
    s.actor({ name: 'roots', x: ROOT.x - 30, y: ROOT.y + 6, z: 210, hit: { w: 230, h: 90 }, onClick: () => pine.touched() });

    // mist that drifts in the gorge and along the far hills
    const mc = makeCanvas(900, 220);
    mist(mc.getContext('2d'), { x: 450, y: 110, w: 800, h: 80, seed: 3, alpha: 0.8 });
    f.mist = mc;

    s.placeTing('in', { item: null });
    s.ambience({ heights: 0.5, jackdaws: 0.45, wind: 0.2 });
    s.music({ mode: 'shang', mood: 'height', density: 0.3 });
    s.game.audio?.space?.('heights');
  },

  async enter(s) {
    const t = s.ting;
    const f = s.f;
    t.dir = 1;
    await s.wait(0.5);
    await t.goTo({ x: 190, y: 968 }, { cancel: () => false });
    // the whole valley, all at once
    t.lookAt(900, 600);
    await s.wait(1.1);
    await f.thief.caw(s, 2);
    t.lookAt(f.thief.x, f.thief.y - 30);
    await t.emote('startle');
    for (const n of ['caller', 'answerer', 'lookout', 'sitter']) {
      f.daws[n].act(s, (d) => d.caw(s, 1));
      await s.wait(0.16);
    }
    await s.think(t, ['jackdaw', 'shard'], { dur: 2.2 });
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    const b = f.bough;
    const t = s.ting;
    f.smoke = Math.max(0, f.smoke - dt * 0.25);
    f.wind = Math.max(0, f.wind - dt * 0.5);
    // the bough carries the bowl, and feels its weight
    const onB = f.out && !f.crossed && !f.hopping && t.x > b.pts[2].x - 4;
    const want = onB ? b.uAtX(t.x) : 0;
    b.tingU += (want - b.tingU) * Math.min(1, dt * 6);
    for (const [name, u] of BNODES) {
      const p = b.top(u);
      const n = s.walk.nodes[name];
      n.x = p.x;
      n.y = p.y;
    }
    if (onB) t.y = b.top(b.uAtX(t.x)).y;
    // and the birds that have come
    for (const d of f.flock) {
      if (d.on !== 'bough' || !d.slot) continue;
      const p = slotPoint(s, d);
      d.x = p.x;
      d.y = p.y;
    }
    // a needle lets go now and then
    f.shedT = (f.shedT ?? 4) - dt;
    if (f.shedT <= 0) {
      f.shedT = 3 + Math.random() * 5;
      f.pine.shed(1);
    }
  },

  drawBack(ctx, s) {
    const f = s.f;
    const t = s.t;
    const ox = s._par[0] * 22;
    const oy = s._par[1] * 10;
    // the hut's smoke: a thread, and more when somebody looks
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.22 + i / 5) % 1;
      const r = 2.5 + k * (5 + f.smoke * 7);
      ctx.fillStyle = rgba(PAL.inkMid, (1 - k) * (0.22 + 0.4 * f.smoke));
      ctx.beginPath();
      ctx.arc(HUT.x + 8 + ox + Math.sin(k * 5 + i) * 4 + k * 16, HUT.y - 28 + oy - k * (34 + f.smoke * 24), r, 0, TAU);
      ctx.fill();
    }
    // mist, slowly
    const w = 3200;
    for (const [y, sp, a, ph] of [[660, 7, 0.5, 0], [470, 4, 0.5, 1300], [770, 11, 0.6, 2100]]) {
      const x = ((t * (sp + f.wind * 60) + ph) % w) - 900;
      ctx.globalAlpha = a;
      ctx.drawImage(f.mist, x, y - 110);
      ctx.globalAlpha = 1;
    }
  },

  // The bowl rang. At the tip of the bough, the jackdaws come to it. Anywhere else, they are only curious.
  async onRing(s, tone) {
    const f = s.f;
    const t = s.ting;
    const b = f.bough;
    if (f.crossed) {
      for (const d of f.flock) if (d.free && Math.random() < 0.5) d.ruffle(s, Math.random());
      return;
    }
    const onB = f.out && t.x > b.pts[2].x;
    if (onB && b.uAtX(t.x) > TING_U - 0.07) return callFlock(s);
    if (onB) return scout(s);
    // on the cliff: heads turn; the old things nearby stir
    for (const d of f.flock) {
      if (!d.free) continue;
      d.dir = t.x > d.x ? 1 : -1;
      if (Math.random() < 0.4) d.ruffle(s, Math.random() * 0.8);
    }
    if (Math.abs(t.x - 600) < 170) {
      f.axe.wake(4);
      f.axe.wobble(1);
      if (tone) s.sfx('chime', { tone, octave: -1, x: f.axe.x, vel: 0.4 });
    }
    if (t.x > 560) f.pine.wake(6);
    for (const st of f.stumps) if (Math.abs(t.x - st.x) < 220) st.wake(3);
    if (f.out && !f.rangOnce) {
      f.rangOnce = true;
      await s.wait(0.4);
      await s.think(t, ['bough', 'q'], { dur: 2 });
    }
  },

  onGround(s, x, y) {
    const f = s.f;
    const t = s.ting;
    if (Math.hypot(x - CIRCLE.x, y - CIRCLE.y) < CIRCLE.r + 8) {
      // the bowl looks up, and wishes
      if (!t.walking) {
        t.face(CIRCLE.x);
        t.lookAt(CIRCLE.x, CIRCLE.y);
        s.think(t, ['cupWhole'], { dur: 2 }).then(() => t.lookAt(null));
      }
      return true;
    }
    if (!f.crossed && x > LEDGE.x - 10 && y > LEDGE.y - 140) {
      // the far side: so near
      if (!t.walking) {
        t.face(x);
        t.emote('think');
      }
      return true;
    }
    const p = s.walk.closest(x, y, t.pos);
    if (!p || p.dist > 230) {
      gust(s, x, y);
      return true;
    }
    return false;
  },

  hint(s) {
    const f = s.f;
    const t = s.ting;
    if (f.crossed) return ['cup', 'arrow', 'mountain'];
    if (f.out) return t.x > f.bough.pts[2].x && f.bough.uAtX(t.x) > TING_U - 0.07 ? ['ring', 'arrow', 'jackdaw'] : ['cup', 'arrow', 'bough'];
    if (t.has('water')) return ['cupWater', 'arrow', 'treeCrooked'];
    return ['drop', 'arrow', 'cup'];
  },

  solve: [
    async (s) => s.click('rainstump'),
    async (s) => {
      await s.click('roots');
      await s.until(() => s.f.out);
    },
    async (s) => s.walkTo('tip'),
    async (s) => {
      await s.ring();
      await s.until(() => s.f.crossed && !s.f.calling);
    },
    async (s) => s.click('onward'),
  ],
};
