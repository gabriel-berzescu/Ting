// Act two, scene five: THE HOLLOW. Afternoon.
//
// An old-growth forest floor, and under it (the bottom third of the picture is the soil, cut open) the mycelium: pale
// threads joining mushroom to mushroom and root to root. It is the forest's own mind: old, slow, shared, underground.
// A touch on any mushroom makes it sing, and a pulse of light runs out along the threads; every mushroom the pulse
// reaches answers in turn.
//
// The way on is up the great trunk on the right, where bracket fungi would make stairs if the network told them to grow.
// But the threads are broken in two places between the Elder (a great fly agaric: genus Amanita) and the trunk.
//
//   1. Touch the Elder. It sneezes (the jackdaw on its cap gets the spores), and its pulse dies at a dry gap.
//   2. Scoop rain from the pool in the hollow stump, pour half of it through the chip on the dry earth: threads creep across.
//   3. The second gap has a hedgehog asleep on it (water runs off it as off an umbrella). Ring: it trots off to sleep
//      under the Elder instead. Pour the other half.
//   4. Touch the Elder: the pulse reaches the trunk, runs up under the bark, and the brackets pop out one by one,
//      each a rising note. Up the stairs, out to the pine.
//
// Planted for scene 14 (the same hollow at night): the perfect square flagstone that severs the threads on the left, the
// fairy ring with its gap (and the tiny cup fungus in the gap), the rain pool, the spider with the dewy web.
//
// The five kinds of mushroom are the five tones, each in its tone's colour: chanterelles gong (yellow), the puffball shang
// (white), the green tuft on the stump jue (green), the Elder zhi (red, and low), the inkcaps yu (blue-black).
//
// Toys: every mushroom; the fairy ring's run of notes that falls into its gap; the cup fungus; the web and its spider;
// the puffball's puff; the inkcaps' drip; the mole and the worm underground; the owl in the trunk; the log; the
// fiddleheads; and the threads themselves, which answer a touch anywhere in the soil.

import { PAL, rgba, mix, TONE_ORDER } from '../art/palette.js';
import { stroke, wash, blot, dab, dots, line, quickStroke, quickBlob, ellipsePoly, glow, smooth } from '../art/brush.js';
import { mist, rock, theCircle } from '../art/landscape.js';
import { fern, grass, moss, mushroom } from '../art/plants.js';
import { rng, noise1, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, Spirit, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { PerfectThing, slab, perfectPen } from '../cast/perfect.js';

// ------------------------------------------------------------------ where things are

const FLOOR = 716; // the line Ting walks
const SKY = { x: 742, y: 166, r: 56 }; // the gap in the canopy, and the Circle in it
const POOL = { x: 292, y: 612, rx: 74, ry: 16 }; // the rain pool in the hollow stump
const WEB = { x: 338, y: 440, r: 72 };
const RING = { x: 610, y: 716, rx: 110, ry: 27, a0: 0.35 }; // the fairy ring; a0 is where its gap is (front right)
const FLAG = { x: 830, y: 750, w: 150, back: 46 }; // the flagstone: (x, y) is the middle of its top front edge
const ELDER = { x: 1040, y: 700 };
const GAP1 = { x: 1296, y: 724 };
const GAP2 = { x: 1482, y: 724 };
const HOGBED = { x: 1132, y: 700 }; // under the Elder's cap
const STAIRS = [[1625, 628], [1738, 546], [1632, 460], [1742, 372], [1640, 284], [1746, 198]];
const STAIR_TONES = [['gong', 0], ['shang', 0], ['jue', 0], ['zhi', 0], ['yu', 0], ['gong', 1]];
const FOX = '#cfe6a8'; // foxfire: what the threads glow with at night

/** The soil is cut open along this line. It is ruled straight where the flagstone meets it. */
const CUT = (x) => {
  const k = clamp((Math.abs(x - FLAG.x) - 78) / 50);
  return 750 + ((noise1(x * 0.012, 7) - 0.5) * 12 + (noise1(x * 0.05, 9) - 0.5) * 5) * k;
};
/** The back edge of the forest floor. */
const BACK = (x) => 656 + (noise1(x * 0.006, 3) - 0.5) * 14;
/** The left edge of the great trunk. */
const trunkL = (y) => 1602 + (716 - y) * 0.022 - 62 * Math.pow(clamp((y - 540) / 180), 2);

const ringPoint = (k) => {
  const a = RING.a0 + (k * TAU) / 10;
  return { x: RING.x + Math.cos(a) * RING.rx, y: RING.y + Math.sin(a) * RING.ry, a };
};
const CUP = ringPoint(0); // the gap, and the cup fungus in it

const FAR_TRUNKS = [
  // x, width, strength, lean
  [236, 40, 0.2, 0.02],
  [560, 54, 0.18, -0.02],
  [948, 36, 0.17, 0],
  [1188, 62, 0.2, 0.03],
  [1446, 44, 0.18, -0.02],
  [66, 120, 0.36, 0.03],
  [470, 86, 0.3, -0.03],
  [1322, 128, 0.34, 0.02],
  [1512, 64, 0.3, 0],
];

// ------------------------------------------------------------------ pictograms

registerIcon('hollow:agaric', (c) => {
  c.fillStyle = PAL.paperLight;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-8, 28);
  c.lineTo(-6, -2);
  c.lineTo(6, -2);
  c.lineTo(8, 28);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAL.cinnabar;
  c.beginPath();
  c.moveTo(-28, 0);
  c.quadraticCurveTo(-26, -30, 0, -30);
  c.quadraticCurveTo(26, -30, 28, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAL.paperLight;
  for (const [x, y, r] of [[-12, -12, 4], [4, -20, 3.4], [14, -9, 3.6], [-2, -6, 2.6]]) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
});
registerIcon('hollow:hog', (c) => {
  c.strokeStyle = PAL.woodDark;
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + 0.1 + (i / 10) * (Math.PI - 0.5);
    c.beginPath();
    c.moveTo(-2 + Math.cos(a) * 14, 12 + Math.sin(a) * 12);
    c.lineTo(-2 + Math.cos(a) * 28, 12 + Math.sin(a) * 27);
    c.stroke();
  }
  c.fillStyle = PAL.umber;
  c.beginPath();
  c.ellipse(-2, 10, 20, 15, 0, Math.PI, TAU);
  c.lineTo(18, 16);
  c.lineTo(-22, 16);
  c.fill();
  c.fillStyle = PAL.clay;
  c.beginPath();
  c.moveTo(12, 0);
  c.quadraticCurveTo(28, 4, 31, 12);
  c.lineTo(12, 16);
  c.closePath();
  c.fill();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(31, 11, 3.2, 0, TAU);
  c.arc(19, 7, 2.2, 0, TAU);
  c.fill();
});
registerIcon('hollow:crack', (c) => {
  c.fillStyle = PAL.clay;
  c.beginPath();
  c.ellipse(0, 6, 28, 16, 0, 0, TAU);
  c.fill();
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-16, -2);
  c.lineTo(-6, 6);
  c.lineTo(-10, 16);
  c.moveTo(-6, 6);
  c.lineTo(8, 2);
  c.lineTo(16, 12);
  c.moveTo(8, 2);
  c.lineTo(12, -6);
  c.stroke();
});
registerIcon('hollow:stairs', (c) => {
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(18, -30);
  c.lineTo(22, 30);
  c.stroke();
  for (const [y, col] of [[18, PAL.umber], [0, PAL.sienna], [-18, PAL.ochre]]) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(4, y, 18, 6, 0, 0, TAU);
    c.fill();
    c.stroke();
  }
});

// ------------------------------------------------------------------ painting: the far wood

/** A flat, fully opaque shape. Texture goes on top with wash(). */
function solid(g, poly, color) {
  g.save();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(poly[0][0], poly[0][1]);
  for (const p of poly) g.lineTo(p[0], p[1]);
  g.closePath();
  g.fill();
  g.restore();
}

/** Where a far trunk's middle is at height y. */
function farTrunkX(tr, y) {
  const t = clamp((y + 60) / 760);
  return tr[0] + tr[3] * (1 - t) * 260 + (noise1(t * 3 + tr[0], tr[1]) - 0.5) * tr[1] * 0.3;
}

function farTrunk(g, tr, i) {
  const [, w, a] = tr;
  const color = a > 0.25 ? PAL.inkSoft : PAL.indigoPale;
  const L = [];
  const Rt = [];
  for (let k = 0; k <= 9; k++) {
    const t = k / 9;
    const y = -60 + 760 * t;
    const flare = Math.pow(t, 7) * w * 0.7;
    const cx = farTrunkX(tr, y);
    L.push([cx - w / 2 - flare, y]);
    Rt.unshift([cx + w * 0.46 + flare * 0.8, y]);
  }
  const fade = { from: [0, 330], to: [0, 690], a0: 1, a1: 0.12 };
  wash(g, [...L, ...Rt], { color, alpha: a, spread: 0.006, layers: 10, seed: i + 3, grain: 0.45, fade });
  wash(g, [...L, ...L.map((p) => [p[0] + w * 0.34, p[1]]).reverse()], { color: PAL.ink, alpha: a * 0.5, spread: 0.01, layers: 8, seed: i + 30, grain: 0.5, fade });
  if (w > 60) {
    const R = rng(i * 13 + 5);
    for (let k = 0; k < 7; k++) {
      const y = R.r(0, 420);
      const x = farTrunkX(tr, y) + R.r(-0.3, 0.3) * w;
      stroke(g, [[x, y], [x + R.r(-5, 5), y + 60], [x + R.r(-6, 6), y + R.r(110, 190)]], { w: R.r(3, 7), color: PAL.ink, alpha: a * R.r(0.4, 0.8), dry: 0.7, taper: [0.2, 0.5], seed: i * 7 + k, core: 0 });
    }
    // a dead bough
    const y = 170 + (i % 3) * 60;
    const x = farTrunkX(tr, y);
    const s = i % 2 ? 1 : -1;
    stroke(g, [[x + s * w * 0.3, y], [x + s * (w * 0.5 + 60), y - 30], [x + s * (w * 0.5 + 130), y - 22]], { w: 9, color, alpha: a * 1.6, dry: 0.5, taper: [0, 0.6], seed: i + 60 });
  }
}

/** o.circle: false leaves the Circle out of the gap in the canopy (the night scene hangs the opened one there). */
function paintFar(g, o = {}) {
  const R = rng(511);
  // the dim green air of the wood
  wash(g, [[-60, -60], [1980, -60], [1980, 730], [-60, 730]], { color: PAL.pine, alpha: 0.2, spread: 0.004, layers: 6, seed: 1, grain: 0.25, fade: { from: [0, 0], to: [0, 720], a0: 1, a1: 0.2 } });
  // the gap, and what hangs in it
  for (const [r, a] of [[420, 0.5], [300, 0.6], [190, 0.7]]) {
    g.save();
    g.translate(SKY.x, SKY.y + 20);
    g.scale(1.25, 0.8);
    glow(g, 0, 0, r, PAL.paperLight, a);
    g.restore();
  }
  if (o.circle !== false) theCircle(g, SKY.x, SKY.y, SKY.r, { sky: 0.7, seed: 5 });
  FAR_TRUNKS.forEach((tr, i) => {
    if (i === 5) mist(g, { x: 960, y: 520, w: 2200, h: 150, seed: 4, alpha: 0.55 });
    farTrunk(g, tr, i);
  });
  // the canopy: dark overhead, ragged round the gap
  for (let i = 0; i < 44; i++) {
    const x = -40 + i * 46 + R.r(-20, 20);
    const d = Math.abs(x - SKY.x);
    if (d < 215) continue;
    const y = R.r(-30, 70) + (d < 330 ? -30 : 0) + Math.max(0, 60 - Math.abs(d - 500) * 0.2);
    const r = R.r(60, 120);
    blot(g, x, y, r, { color: PAL.pine, alpha: R.r(0.3, 0.5), spread: 0.3, squash: 0.7, seed: i + 70, layers: 8, grain: 0.4 });
    dots(g, x, y + r * 0.3, { n: 26, rx: r * 0.95, ry: r * 0.6, size: [3, 8], color: R.chance(0.5) ? PAL.pine : PAL.inkSoft, alpha: [0.3, 0.75], seed: i + 120 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    if (Math.sin(a) > 0.25) continue;
    dots(g, SKY.x + Math.cos(a) * 250, SKY.y - 30 + Math.sin(a) * 150, { n: 12, rx: 50, ry: 30, size: [2.5, 6], color: PAL.pine, alpha: [0.25, 0.6], seed: i + 200 });
  }
  // shafts of afternoon light through the gap
  if (o.shafts !== false) for (const sh of SHAFTS) wash(g, shaftPoly(sh), { color: PAL.paperLight, alpha: sh[4], spread: 0.012, layers: 10, seed: sh[0], grain: 0.1, fade: { from: [0, 50], to: [0, 700], a0: 0, mid: 1, midAt: 0.22, a1: 0.3 } });
  mist(g, { x: 900, y: 628, w: 2300, h: 120, seed: 3, alpha: 0.9 });
  mist(g, { x: 300, y: 430, w: 900, h: 90, seed: 6, alpha: 0.4 });
}

// top x, top width, bottom x, bottom width, strength
const SHAFTS = [
  [694, 70, 900, 210, 0.5],
  [782, 36, 1236, 110, 0.36],
  [650, 34, 560, 130, 0.36],
];
const shaftPoly = (sh) => [[sh[0], 50], [sh[0] + sh[1], 50], [sh[2] + sh[3], 706], [sh[2], 706]];

// ------------------------------------------------------------------ painting: the floor, the soil, the great trunk

function paintBackGrowth(g) {
  const R = rng(613);
  for (let i = 0; i < 20; i++) {
    const x = -30 + i * 84 + R.r(-30, 30);
    if (x > 1570) continue;
    if (Math.abs(x - POOL.x) < 150 || Math.abs(x - ELDER.x) < 70) continue;
    fern(g, x, BACK(x) + R.r(0, 8), { seed: i + 2, h: R.r(44, 96), n: R.i(4, 6), color: R.chance(0.4) ? PAL.pine : PAL.mossDeep, alpha: R.r(0.55, 0.9) });
  }
  rock(g, 1500, 668, 110, 50, { seed: 5, moss: 1, alpha: 0.6 });
  rock(g, 62, 676, 90, 40, { seed: 8, moss: 1, alpha: 0.6 });
  mushroom(g, 870, 664, 22, { kind: 'brown', seed: 3, alpha: 0.8 });
  mushroom(g, 886, 668, 15, { kind: 'pale', seed: 4, alpha: 0.8, tilt: 0.2 });
  mushroom(g, 1262, 664, 18, { kind: 'pale', seed: 6, alpha: 0.8, tilt: -0.15 });
}

function paintFloor(g, o = {}) {
  const R = rng(617);
  const back = [];
  const front = [];
  for (let x = -60; x <= 1980; x += 40) {
    back.push([x, BACK(x)]);
    front.unshift([x, CUT(x) + 2]);
  }
  const poly = [...back, ...front];
  wash(g, poly, { color: mix(PAL.ochre, PAL.moss, 0.55), alpha: 0.7, spread: 0.006, layers: 12, seed: 2, grain: 0.4 });
  wash(g, poly, { color: PAL.moss, alpha: 0.4, spread: 0.02, seed: 3, grain: 0.55 });
  // shade at the back, under the ferns
  wash(g, [...back, ...back.map((p) => [p[0], p[1] + 44]).reverse()], { color: PAL.mossDeep, alpha: 0.5, spread: 0.03, seed: 4, grain: 0.5, fade: { from: [0, 650], to: [0, 704], a0: 1, a1: 0 } });
  // where feet (and sun) have been
  wash(g, [[-60, 706], [400, 700], [900, 704], [1560, 700], [1560, 732], [900, 736], [400, 734], [-60, 738]], { color: PAL.paperLight, alpha: 0.3, spread: 0.08, seed: 5, grain: 0.4 });
  for (const sh of SHAFTS) blot(g, sh[2] + sh[3] / 2, 712, sh[3] * 0.6, { squash: 0.2, color: PAL.paperLight, alpha: 0.35, spread: 0.2, seed: sh[0] });
  // leaf litter, twigs, moss
  for (let i = 0; i < 30; i++) dots(g, R.r(-40, 1560), R.r(672, 742), { n: 7, rx: 46, ry: 8, size: [1.6, 4], color: R.pick([PAL.umber, PAL.sienna, PAL.ochre, PAL.mossDeep, PAL.mossDeep]), alpha: [0.3, 0.7], seed: i + 20 });
  for (let i = 0; i < 9; i++) {
    const x = R.r(0, 1540);
    const y = R.r(684, 740);
    line(g, [[x, y], [x + R.r(14, 30), y + R.r(-4, 4)], [x + R.r(36, 56), y + R.r(-6, 6)]], { w: 2.2, color: PAL.woodDark, alpha: 0.6, seed: i + 60 });
  }
  moss(g, 230, 706, 150, { h: 16, seed: 6 });
  moss(g, 960, 690, 180, { h: 14, seed: 7 });
  moss(g, 1380, 742, 120, { h: 9, seed: 8 });
  moss(g, 20, 736, 140, { h: 12, seed: 9 });
  // the bed of earth the flagstone lies in
  wash(g, [[FLAG.x - 70, FLAG.y - FLAG.back - 3], [FLAG.x + 70, FLAG.y - FLAG.back - 3], [FLAG.x + 82, FLAG.y + 2], [FLAG.x - 82, FLAG.y + 2]], { color: PAL.umber, alpha: 0.75, spread: 0.02, seed: 10, grain: 0.5 });
  // the dry places (healed by the time of the night scene)
  for (const [G, healed] of [[GAP1, o.healed], [GAP2, o.healed]]) {
    if (healed) {
      greenPatch(g, G);
      continue;
    }
    wash(g, ellipsePoly(G.x, G.y, 64, 15, 14), { color: PAL.clay, alpha: 0.85, spread: 0.06, seed: G.x, grain: 0.5 });
    wash(g, ellipsePoly(G.x, G.y, 46, 9, 12), { color: PAL.paperDark, alpha: 0.6, spread: 0.08, seed: G.x + 1, grain: 0.5 });
    const C = rng(G.x);
    for (let i = 0; i < 7; i++) {
      const x = G.x + C.r(-44, 44);
      const y = G.y + C.r(-8, 8);
      line(g, [[x, y], [x + C.r(-12, 12), y + C.r(-5, 5)], [x + C.r(-22, 22), y + C.r(-8, 8)]], { w: 1.8, alpha: 0.7, seed: i + G.x });
    }
  }
  // the back edge, broken
  for (let i = 0; i < 26; i++) {
    const x = R.r(-40, 1560);
    grass(g, x, BACK(x) + R.r(0, 10), { n: R.i(3, 6), h: R.r(14, 34), seed: i + 90, alpha: 0.7 });
  }
}

/** A dry place, healed: green again. */
function greenPatch(g, G) {
  wash(g, ellipsePoly(G.x, G.y, 66, 16, 14), { color: mix(PAL.moss, PAL.paperLight, 0.25), alpha: 0.9, spread: 0.06, seed: G.x, grain: 0.5 });
  dots(g, G.x, G.y, { n: 16, rx: 54, ry: 10, size: [1.4, 3.4], color: PAL.mossDeep, alpha: [0.35, 0.7], seed: G.x + 1 });
  grass(g, G.x - 40, G.y + 6, { n: 4, h: 14, seed: G.x });
  grass(g, G.x + 44, G.y + 2, { n: 3, h: 12, seed: G.x + 2 });
}

function paintLog(g) {
  const R = rng(621);
  const x0 = 452;
  const x1 = 806;
  const top = (x) => 632 + Math.sin((x - x0) * 0.006) * 5;
  const body = [];
  for (let x = x0; x <= x1; x += 30) body.push([x, top(x)]);
  const poly = [...body, [x1 + 6, 678], [x0, 682]];
  solid(g, poly, mix(PAL.woodDark, PAL.inkMid, 0.25));
  wash(g, poly, { color: PAL.umber, alpha: 0.6, spread: 0.01, seed: 2, grain: 0.7 });
  wash(g, [[x0, 660], [x1, 656], [x1 + 6, 680], [x0, 684]], { color: PAL.ink, alpha: 0.42, spread: 0.03, seed: 3, grain: 0.5 });
  for (let i = 0; i < 12; i++) {
    const x = R.r(x0 + 20, x1 - 60);
    const y = R.r(644, 674);
    stroke(g, [[x, y], [x + 40, y + R.r(-3, 3)], [x + R.r(70, 120), y + R.r(-3, 3)]], { w: R.r(2, 5), alpha: R.r(0.3, 0.6), dry: 0.7, seed: i + 5, core: 0 });
  }
  // the broken, hollow end
  wash(g, ellipsePoly(x0 + 2, 657, 15, 25, 12), { color: PAL.wood, alpha: 0.95, spread: 0.04, seed: 6 });
  wash(g, ellipsePoly(x0 + 3, 658, 9, 17, 12), { color: PAL.ink, alpha: 0.9, spread: 0.05, seed: 7 });
  stroke(g, ellipsePoly(x0 + 2, 657, 15, 25, 14), { w: 3, alpha: 0.8, dry: 0.4, seed: 8 });
  stroke(g, body, { w: 4, alpha: 0.7, dry: 0.5, seed: 9 });
  stroke(g, [[x0 + 4, 682], [600, 681], [x1 + 6, 679]], { w: 5, alpha: 0.8, dry: 0.5, seed: 10 });
  // a thick coat of moss, and small things living on it
  for (let x = x0 + 30; x < x1; x += 62) moss(g, x + R.r(-10, 10), top(x) + 3, R.r(70, 110), { h: R.r(8, 13), seed: x });
  mushroom(g, 560, 634, 20, { kind: 'pale', seed: 2, tilt: -0.2 });
  mushroom(g, 574, 636, 14, { kind: 'pale', seed: 3, tilt: 0.25 });
  mushroom(g, 712, 632, 17, { kind: 'brown', seed: 5, tilt: 0.1 });
  for (const [x, y] of [[640, 664], [662, 668], [520, 668]]) {
    wash(g, ellipsePoly(x, y, 14, 5, 10), { color: PAL.clay, alpha: 0.9, spread: 0.06, seed: x });
    line(g, [[x - 13, y + 2], [x, y + 6], [x + 13, y + 2]], { w: 1.6, alpha: 0.7, seed: x });
  }
  fern(g, 800, 676, { seed: 12, h: 70, n: 6, color: PAL.mossDeep, alpha: 0.95 });
  fern(g, 436, 684, { seed: 14, h: 40, n: 4, color: PAL.mossDeep, alpha: 0.9 });
}

/** A root seen in the cut soil: a tapering pull of the brush with a light flank. */
function root(g, pts, w, seed, color = PAL.wood) {
  stroke(g, pts, { w: w + 5, color: PAL.ink, alpha: 0.75, dry: 0.3, taper: [0, 0.75], tip: [1, 0.06], seed, wobble: 0.7 });
  stroke(g, pts, { w, color, alpha: 0.95, dry: 0.25, taper: [0, 0.75], tip: [1, 0.05], seed: seed + 1, wobble: 0.7, core: 0.2 });
}

function paintSoil(g, o = {}) {
  const R = rng(733);
  const top = [];
  for (let x = -60; x <= 1980; x += 20) top.push([x, CUT(x)]);
  solid(g, [...top, [1980, 1140], [-60, 1140]], mix(PAL.umber, PAL.inkWarm, 0.5));
  // humus dark on top, warmer and paler earth below
  wash(g, [[-60, 850], [1980, 850], [1980, 1140], [-60, 1140]], { color: PAL.umber, alpha: 0.55, spread: 0.02, seed: 2, grain: 0.6, fade: { from: [0, 850], to: [0, 1010], a0: 0, a1: 1 } });
  wash(g, [...top, [1980, 812], [-60, 812]], { color: PAL.ink, alpha: 0.42, spread: 0.008, seed: 3, grain: 0.5, fade: { from: [0, 752], to: [0, 812], a0: 1, a1: 0 } });
  for (let i = 0; i < 10; i++) blot(g, R.r(0, 1900), R.r(890, 1070), R.r(90, 230), { color: R.pick([PAL.sienna, PAL.clay, PAL.woodDark, PAL.ink]), alpha: R.r(0.1, 0.2), squash: R.r(0.18, 0.36), spread: 0.2, seed: i + 10, grain: 0.6 });
  for (let i = 0; i < 30; i++) dots(g, R.r(-40, 1960), R.r(790, 1080), { n: 10, rx: 90, ry: 32, size: [1, 2.8], color: R.pick([PAL.ink, PAL.clay, PAL.inkPale]), alpha: [0.2, 0.5], seed: i + 60 });
  // stones
  for (const [x, y, w, h, sd] of [[150, 1040, 130, 60, 2], [392, 962, 62, 32, 3], [566, 1086, 150, 58, 4], [920, 1070, 112, 52, 5], [1108, 944, 56, 28, 6], [1386, 1084, 150, 62, 7], [1560, 1004, 70, 36, 8], [1812, 1066, 124, 54, 9], [1712, 906, 46, 24, 11]]) {
    rock(g, x, y, w, h, { seed: sd, color: PAL.inkPale, alpha: 0.85, line: 0.8 });
  }
  // the stump's old roots, rotting; the great tree's, alive
  root(g, [[232, 754], [200, 800], [150, 836], [84, 850]], 16, 4, PAL.umber);
  root(g, [[356, 754], [386, 800], [440, 836], [470, 880]], 14, 6, PAL.umber);
  root(g, [[296, 754], [300, 840], [286, 920], [300, 980]], 20, 8, PAL.umber);
  root(g, [[1650, 752], [1668, 860], [1640, 990], [1660, 1100]], 54, 12);
  root(g, [[1570, 752], [1512, 868], [1404, 968], [1250, 1040], [1150, 1090]], 40, 14);
  root(g, [[1770, 752], [1820, 850], [1900, 930], [1990, 960]], 46, 16);
  root(g, [[1512, 868], [1490, 940], [1500, 1010]], 13, 18);
  root(g, [[1404, 968], [1370, 1010], [1310, 1020]], 10, 20);
  root(g, [[1668, 860], [1730, 930], [1750, 1010]], 16, 22);
  root(g, [[1820, 850], [1850, 800], [1900, 790]], 12, 24);
  // the mole's chamber and the worm's run
  wash(g, ellipsePoly(1268, 962, 62, 36, 14), { color: PAL.ink, alpha: 0.78, spread: 0.05, seed: 30, grain: 0.3 });
  stroke(g, [[1212, 966], [1150, 990], [1090, 984]], { w: 26, color: PAL.ink, alpha: 0.6, taper: [0, 0.8], seed: 31, dry: 0.2 });
  stroke(g, [[150, 934], [210, 950], [262, 938], [320, 954]], { w: 17, color: PAL.ink, alpha: 0.55, taper: [0.2, 0.2], tip: [0.7, 0.7], seed: 32 });
  // dry lenses where the threads are broken
  if (!o.healed) {
    for (const G of [GAP1, GAP2]) {
      wash(g, ellipsePoly(G.x, 806, 56, 52, 14), { color: PAL.clay, alpha: 0.5, spread: 0.1, seed: G.x + 2, grain: 0.7 });
      wash(g, [[G.x - 52, CUT(G.x) + 2], [G.x + 52, CUT(G.x) + 2], [G.x + 40, 800], [G.x - 40, 800]], { color: PAL.clay, alpha: 0.42, spread: 0.06, seed: G.x + 3, grain: 0.7 });
      const C = rng(G.x + 9);
      for (let i = 0; i < 6; i++) {
        const x = G.x + C.r(-40, 40);
        const y = C.r(770, 840);
        line(g, [[x, y], [x + C.r(-8, 8), y + 14], [x + C.r(-14, 14), y + C.r(22, 34)]], { w: 1.6, color: PAL.ink, alpha: 0.6, seed: i + G.x });
      }
    }
  }
}

function paintGreatTrunk(g) {
  const R = rng(911);
  const L = [];
  for (let y = -60; y <= 754; y += 22) L.push([trunkL(y), y]);
  const poly = [...L, [1990, 756], [1990, -60]];
  solid(g, poly, mix(PAL.woodDark, PAL.inkMid, 0.34));
  wash(g, poly, { color: PAL.inkWarm, alpha: 0.42, spread: 0.004, layers: 8, seed: 3, grain: 0.75 });
  wash(g, [...L, ...L.map((p) => [p[0] + 110, p[1]]).reverse()], { color: PAL.ink, alpha: 0.42, spread: 0.02, seed: 4, grain: 0.5 });
  wash(g, [[1840, -60], [1990, -60], [1990, 756], [1860, 756]], { color: PAL.ink, alpha: 0.3, spread: 0.03, seed: 5, grain: 0.5 });
  // bark: long dry furrows
  for (let i = 0; i < 52; i++) {
    const x = R.r(1570, 1985);
    const y0 = R.r(-60, 640);
    const len = R.r(110, 360);
    const pts = [];
    for (let k = 0; k <= 4; k++) {
      const y = Math.min(750, y0 + (len * k) / 4);
      pts.push([Math.max(x + (noise1(y * 0.012, i) - 0.5) * 34, trunkL(y) + 8), y]);
    }
    stroke(g, pts, { w: R.r(4, 14), color: R.chance(0.35) ? PAL.inkPale : PAL.ink, alpha: R.r(0.22, 0.5), dry: R.r(0.5, 0.85), taper: [0.2, 0.4], seed: i + 5, grain: 0.6, core: 0 });
  }
  stroke(g, L, { w: 8, alpha: 0.88, dry: 0.45, seed: 7, taper: [0, 0.02], tip: [1, 1], wobble: 0.9 });
  // moss on the weather side and at the foot, lichen higher up
  for (const [x, y, w] of [[1580, 730, 110], [1700, 746, 170], [1880, 742, 160], [1640, 520, 60], [1650, 330, 46]]) moss(g, x, y, w, { h: w * 0.14, seed: x });
  for (let i = 0; i < 9; i++) blot(g, R.r(1640, 1960), R.r(40, 640), R.r(10, 26), { color: PAL.celadon, alpha: 0.22, squash: R.r(0.5, 0.9), spread: 0.25, seed: i + 80, layers: 8 });
  // ivy
  const ivy = [[1990, 700], [1930, 600], [1946, 480], [1900, 380], [1924, 250], [1890, 120]];
  line(g, ivy, { w: 3, color: PAL.pine, alpha: 0.8, seed: 3 });
  const P = smooth(ivy, 34);
  P.forEach((p, i) => dab(g, p[0], p[1], { rot: (i % 2 ? 0.5 : 2.6) + R.r(-0.4, 0.4), len: R.r(16, 26), w: R.r(9, 14), color: i % 3 ? PAL.pine : PAL.mossDeep, alpha: 0.85, seed: i }));
}

function paintEdge(g) {
  const R = rng(947);
  // the lip of the cut: turf hanging over, rootlets below
  for (let x = -50; x < 1560; x += R.r(14, 34)) {
    if (Math.abs(x - FLAG.x) < 84) continue;
    const y = CUT(x);
    if (R.chance(0.6)) grass(g, x, y + 3, { n: R.i(3, 5), h: R.r(8, 20), seed: Math.round(x), alpha: 0.85, spread: 1.2 });
    if (R.chance(0.5)) line(g, [[x, y + 2], [x + R.r(-6, 6), y + R.r(10, 22)], [x + R.r(-10, 10), y + R.r(22, 46)]], { w: 1.4, color: PAL.wood, alpha: 0.5, seed: Math.round(x) });
  }
  let run = [];
  for (let x = -60; x <= 1570; x += 22) {
    if (Math.abs(x - FLAG.x) < 80) {
      if (run.length > 2) stroke(g, run, { w: 5, alpha: 0.8, dry: 0.5, seed: run.length, wobble: 0.9, taper: [0.03, 0.03] });
      run = [];
      continue;
    }
    run.push([x, CUT(x)]);
  }
  stroke(g, run, { w: 5, alpha: 0.8, dry: 0.5, seed: 4, wobble: 0.9, taper: [0.03, 0.03] });
  for (let i = 0; i < 16; i++) {
    const x = R.r(-40, 1540);
    if (Math.abs(x - FLAG.x) < 96) continue;
    dots(g, x, CUT(x) - 1, { n: 8, rx: 34, ry: 4, size: [1.6, 3.6], color: R.chance(0.5) ? PAL.mossDeep : PAL.moss, alpha: [0.5, 0.9], seed: i + 40 });
  }
}

/**
 * The middle distance: floor, fallen log, the soil cut open, the great trunk. o.healed paints the two dry places as they
 * are after act two (the night scene).
 */
function paintMid(g, o = {}) {
  paintBackGrowth(g);
  paintFloor(g, o);
  paintLog(g);
  paintSoil(g, o);
  paintGreatTrunk(g);
  paintEdge(g);
  paintHairs(g, o);
}

function paintNear(g, o = {}) {
  const R = rng(505);
  // close to the eye: a bough across the upper left, leaves at the upper right, a sliver of trunk
  solid(g, [[-60, -60], [16, -60], [26, 400], [14, 760], [-60, 780]], PAL.inkWarm);
  stroke(g, [[20, -60], [28, 300], [18, 640], [8, 770]], { w: 14, color: PAL.ink, alpha: 0.7, dry: 0.5, seed: 3, taper: [0, 0], tip: [1, 1] });
  moss(g, 6, 520, 60, { h: 46, seed: 4 });
  stroke(g, [[-60, 70], [120, 40], [300, 76], [430, 60], [520, 96]], { w: 24, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.6], seed: 5 });
  stroke(g, [[210, 56], [260, 130], [330, 160]], { w: 10, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.5], seed: 6 });
  const leaves = (x, y, r, seed) => {
    blot(g, x, y, r, { color: PAL.pine, alpha: 0.3, spread: 0.3, seed, squash: 0.7, layers: 8 });
    const L = rng(seed);
    for (let i = 0; i < r * 0.5; i++) {
      const a = L.r(TAU);
      const d = Math.sqrt(L.f()) * r;
      dab(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, { rot: Math.PI / 2 + L.r(-0.9, 0.9), len: L.r(16, 30), w: L.r(8, 13), color: L.chance(0.3) ? PAL.mossDeep : PAL.pine, alpha: L.r(0.7, 0.98), seed: i });
    }
  };
  for (const [x, y, r] of [[110, 60, 80], [300, 110, 70], [430, 80, 64], [520, 116, 52], [330, 180, 44], [40, 150, 70]]) leaves(x, y, r, x);
  for (const [x, y, r] of [[1480, 10, 80], [1600, 50, 70], [1720, 14, 76], [1900, 150, 60], [1960, 60, 80]]) leaves(x, y, r, x + 7);
  // the light again, in front of everything: thin
  if (o.shafts !== false) for (const sh of SHAFTS) wash(g, shaftPoly(sh), { color: PAL.paperLight, alpha: sh[4] * 0.32, spread: 0.02, layers: 8, seed: sh[0] + 9, grain: 0, fade: { from: [0, 60], to: [0, 720], a0: 1, a1: 0.5 } });
  void R;
}

// ------------------------------------------------------------------ the mycelium

/**
 * The plan of the net: nodes (knots under each mushroom, where threads gather) and cords between them, each cord a
 * wandering path. `o`: gap1, gap2, joined (the flagstone's cut) say which broken cords have grown together.
 */
function netPlan(o = {}) {
  const N = {};
  const E = {};
  const node = (id, x, y, more = {}) => (N[id] = { id, x, y, edges: [], hairs: [], flash: 0, hold: 0, ...more });
  const edge = (id, a, b, more = {}) => {
    const A = N[a];
    const B = N[b];
    const raw = smooth([[A.x, A.y], ...(more.via || []), [B.x, B.y]], 6);
    const n = raw.length;
    const wob = more.wob ?? 6;
    const seed = id.length * 31 + A.x + B.y;
    const pts = raw.map((p, i) => {
      const q = raw[Math.min(n - 1, i + 1)];
      const r = raw[Math.max(0, i - 1)];
      const dx = q[0] - r[0];
      const dy = q[1] - r[1];
      const d = Math.hypot(dx, dy) || 1;
      const k = (noise1(i * 0.2, seed) - 0.5) * 2 * wob * Math.sin((Math.PI * i) / (n - 1));
      return [p[0] - (dy / d) * k, p[1] + (dx / d) * k];
    });
    const d = new Float32Array(n);
    for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const e = { id, a, b, pts, d, len: d[n - 1], w: 2.6, grown: 1, stubA: 0.2, stubB: 0.2, hidden: false, slow: 1, hold: 0, twitch: 0, lit: new Float32Array(n), ...more };
    E[id] = e;
    A.edges.push(e);
    B.edges.push(e);
    return e;
  };
  // the part the flagstone has cut off: chanterelles, the stump, the fairy ring
  node('Hs', 104, CUT(104) + 4, { top: true });
  node('H', 128, 826, { knot: 5 });
  node('Ps', 318, CUT(318) + 4, { top: true });
  node('P', 300, 842, { knot: 6 });
  node('Ra', 504, CUT(504) + 6, { top: true });
  node('R', 612, 856, { knot: 6 });
  node('Rb', 716, CUT(716) + 6, { top: true });
  node('D', 458, 986, { knot: 4 });
  node('D2', 652, 1000, { knot: 4 });
  // the Elder's part
  node('Es', 1040, 754, { top: true });
  node('E', 1040, 842, { knot: 9 });
  node('E2', 1004, 990, { knot: 4 });
  node('As', 1205, CUT(1205) + 4, { top: true });
  node('A', 1212, 812, { knot: 5 });
  node('Bs', 1390, CUT(1390) + 4, { top: true });
  node('B', 1392, 824, { knot: 5 });
  node('T', 1580, 826, { knot: 6 });
  node('K', 1196, 1010, { knot: 3 });
  node('B2', 1456, 962, { knot: 3 });
  edge('h', 'Hs', 'H', { wob: 3 });
  edge('hp', 'H', 'P', { via: [[212, 880]] });
  edge('p', 'Ps', 'P', { wob: 3, w: 3.2 });
  edge('pr', 'P', 'R', { via: [[400, 806], [500, 878]] });
  edge('ra', 'Ra', 'R', { via: [[536, 830]], wob: 3 });
  edge('rb', 'R', 'Rb', { via: [[686, 830]], wob: 3 });
  edge('pd', 'P', 'D', { via: [[352, 930]] });
  edge('dd', 'D', 'D2', { via: [[552, 1026]] });
  edge('d2r', 'D2', 'R', { via: [[650, 930]] });
  edge('cutA', 'R', 'E', { via: [[700, 868], [776, 846], [830, 872], [884, 842], [960, 862]], grown: o.joined ? 1 : 0, stubA: 0.245, stubB: 0.265, perfect: true, w: 3 });
  edge('cutB', 'D2', 'E2', { via: [[748, 1016], [830, 972], [916, 1002]], grown: o.joined ? 1 : 0, stubA: 0.21, stubB: 0.21, perfect: true });
  edge('e', 'Es', 'E', { wob: 3, w: 4.4 });
  edge('ee2', 'E', 'E2', { via: [[1014, 916]] });
  edge('ea', 'E', 'A', { via: [[1124, 876]], w: 3 });
  edge('a', 'As', 'A', { wob: 2 });
  edge('gap1', 'A', 'B', { via: [[1300, 842]], grown: o.gap1 ? 1 : 0, w: 3, dry: GAP1 });
  edge('b', 'Bs', 'B', { wob: 2 });
  edge('gap2', 'B', 'T', { via: [[1486, 850]], grown: o.gap2 ? 1 : 0, stubA: 0.22, stubB: 0.2, w: 3, dry: GAP2 });
  edge('e2k', 'E2', 'K', { via: [[1100, 1040]] });
  edge('bb2', 'B', 'B2', { via: [[1410, 900]] });
  // up the great trunk, under the bark: seen only when light runs there
  node('k0', 1612, 744);
  edge('tk', 'T', 'k0', { hidden: true, wob: 3 });
  STAIRS.forEach(([x, y], i) => {
    node('k' + (i + 1), x, y + 8);
    edge('k' + i + 'k', 'k' + i, 'k' + (i + 1), { hidden: true, wob: 12, slow: 0.62, w: 2.2 });
  });
  node('k7', 1716, -70);
  edge('k6k', 'k6', 'k7', { hidden: true, wob: 14, slow: 0.8, w: 2.2 });

  // fine hyphae: fans round each knot, whiskers along each cord
  const R = rng(4242);
  const inStone = (x, y) => Math.abs(x - FLAG.x) < 96 && y < FLAG.y + FLAG.w + 22;
  const hair = (x, y, a, steps, len) => {
    const pts = [[x, y]];
    for (let k = 0; k < steps; k++) {
      a += R.r(-0.55, 0.55);
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
      if (y < CUT(x) + 8) {
        y = CUT(x) + 8;
        a = Math.abs(a) < Math.PI / 2 ? 0.5 : Math.PI - 0.5;
      }
      if (inStone(x, y) || x > 1600 || y > 1076) break;
      pts.push([x, y]);
      if (k === 2 && R.chance(0.4)) hair.fork = [x, y, a + R.r(0.5, 1) * (R.chance(0.5) ? 1 : -1)];
    }
    return pts;
  };
  const grow = (n, x, y, a, steps, len) => {
    hair.fork = null;
    const h = hair(x, y, a, steps, len);
    if (h.length > 1) n.hairs.push(h);
    if (hair.fork) {
      const f = hair.fork;
      hair.fork = null;
      const h2 = hair(f[0], f[1], f[2], Math.max(2, steps - 3), len);
      if (h2.length > 1) n.hairs.push(h2);
    }
  };
  for (const id in N) {
    const n = N[id];
    if (id[0] === 'k') continue;
    const count = n.top ? 7 : 8 + (n.knot || 3) * 1.4;
    for (let i = 0; i < count; i++) {
      const a = n.top ? R.r(0.25, Math.PI - 0.25) : R.r(TAU);
      grow(n, n.x + R.r(-4, 4), n.y + R.r(-3, 3), a, R.i(4, 8), R.r(8, 14));
    }
  }
  for (const id in E) {
    const e = E[id];
    if (e.hidden) continue;
    const n = e.pts.length;
    for (let i = 4; i < n - 3; i += R.i(4, 7)) {
      const t = e.d[i] / e.len;
      if (e.grown < 1 && t > e.stubA - 0.03 && t < 1 - e.stubB + 0.03) continue;
      const p = e.pts[i];
      const q = e.pts[i + 1];
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (R.chance(0.5) ? 1 : -1) * R.r(0.7, 1.5);
      grow(t < 0.5 ? N[e.a] : N[e.b], p[0], p[1], a, R.i(3, 6), R.r(7, 12));
    }
  }
  return { N, E };
}

/** The fine threads, painted once into the soil. The cords themselves are drawn live by the Mycelium (they glow, and grow). */
function paintHairs(g, o = {}) {
  const { N } = netPlan({ gap1: o.healed, gap2: o.healed });
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const id in N) {
    for (const h of N[id].hairs) {
      g.strokeStyle = rgba(PAL.paperLight, 0.2 + ((h.length * 7) % 5) * 0.045);
      g.lineWidth = 0.9 + (h.length % 3) * 0.25;
      g.beginPath();
      g.moveTo(h[0][0], h[0][1]);
      for (const p of h) g.lineTo(p[0], p[1]);
      g.stroke();
    }
  }
  g.restore();
}

/**
 * The net itself, on stage: draws the cords, carries pulses of light along them.
 *
 *   net.wave('Es')                      a pulse out from a node; resolves { reached: [ids], died: [edges] } when it has run out
 *   net.wave({ edge, pos }, { weak })   from a point on a cord (a touch in the soil)
 *   net.onNode(id, wave), net.onDie(edge, x, y, wave)     what happens when a pulse arrives somewhere, or dies at a break
 *   net.heal(id)                        a broken cord grows together (await it)
 *   edge.hold, node.hold = 0..1         light that stays (the night scene)
 */
class Mycelium extends Actor {
  constructor(s, o = {}) {
    super({ name: 'net', z: 30, light: !!o.night });
    this.s = s;
    this.night = !!o.night;
    const { N, E } = netPlan(o);
    this.nodes = N;
    this.E = E;
    this.edges = Object.values(E);
    this.list = Object.values(N);
    for (const n of this.list) {
      if (!n.hairs.length) continue;
      n.path = new Path2D();
      for (const h of n.hairs) {
        n.path.moveTo(h[0][0], h[0][1]);
        for (const p of h) n.path.lineTo(p[0], p[1]);
      }
    }
    this.waves = [];
    this.heads = 0;
    this.lead = null; // where the brightest pulse is now (Ting watches it)
  }

  /** How far a cord reaches from each end: [a1, b0] in px along it. A whole cord gives [len, len]. */
  extent(e) {
    if (e.grown >= 1) return [e.len, e.len];
    const tw = e.twitch * 0.03;
    return [e.len * (e.stubA + tw + (0.5 - e.stubA) * e.grown), e.len * (1 - e.stubB - tw - (0.5 - e.stubB) * e.grown)];
  }

  at(e, pos) {
    const d = e.d;
    let i = 1;
    while (i < d.length - 1 && d[i] < pos) i++;
    const k = clamp((pos - d[i - 1]) / (d[i] - d[i - 1] || 1));
    const p = e.pts[i - 1];
    const q = e.pts[i];
    return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, i };
  }

  /** The point of the net nearest to (x, y): { edge, pos, d }. Only where a cord really is. */
  nearest(x, y) {
    let best = null;
    for (const e of this.edges) {
      if (e.hidden) continue;
      const [a1, b0] = this.extent(e);
      for (let i = 0; i < e.pts.length; i++) {
        if (e.grown < 1 && e.d[i] > a1 && e.d[i] < b0) continue;
        const d = Math.hypot(e.pts[i][0] - x, e.pts[i][1] - y);
        if (!best || d < best.d) best = { edge: e, pos: e.d[i], d };
      }
    }
    return best;
  }

  wave(start, o = {}) {
    const w = { heads: [], seen: new Set(), used: new Set(), speed: o.speed ?? 300, range: o.range ?? Infinity, weak: !!o.weak, from: o.from ?? null, reached: [], died: [], tag: o.tag };
    w.done = new Promise((res) => (w.res = res));
    if (typeof start === 'string') this._arrive(w, start, null, 0);
    else {
      w.used.add(start.edge);
      w.heads.push({ e: start.edge, dir: 1, pos: start.pos, gone: 0 }, { e: start.edge, dir: -1, pos: start.pos, gone: 0 });
    }
    this.waves.push(w);
    return w.done;
  }

  _arrive(w, id, from, gone) {
    if (w.seen.has(id)) return;
    w.seen.add(id);
    w.reached.push(id);
    const n = this.nodes[id];
    n.flash = 1;
    if (this.onNode) this.onNode(id, w);
    for (const e of n.edges) {
      if (e === from || w.used.has(e)) continue;
      w.used.add(e);
      w.heads.push({ e, dir: e.a === id ? 1 : -1, pos: e.a === id ? 0 : e.len, gone });
    }
  }

  async heal(id, dur = 2.2) {
    const e = this.E[id];
    await this.s.tween(e, { grown: 1 }, dur, ease.io);
    const m = this.at(e, e.len / 2);
    for (let i = 0; i < e.lit.length; i++) e.lit[i] = Math.max(e.lit[i], 1 - Math.abs(e.d[i] - e.len / 2) / 60);
    return m;
  }

  update(dt) {
    let lead = null;
    for (const w of this.waves) {
      let alive = 0;
      const heads = w.heads;
      for (let hI = 0; hI < heads.length; hI++) {
        const h = heads[hI];
        if (h.dead) continue;
        const e = h.e;
        const step = w.speed * e.slow * dt;
        h.pos += h.dir * step;
        h.gone += step;
        const [a1, b0] = this.extent(e);
        const broken = e.grown < 1;
        const p = this.at(e, clamp(h.pos, 0, e.len));
        h.x = p.x;
        h.y = p.y;
        for (let i = Math.max(0, p.i - 2); i <= Math.min(e.lit.length - 1, p.i + 1); i++) e.lit[i] = 1;
        if (h.gone > w.range) h.dead = true;
        else if (broken && ((h.dir > 0 && h.pos >= a1) || (h.dir < 0 && h.pos <= b0))) {
          h.dead = true;
          e.twitch = 1;
          w.died.push(e);
          if (this.onDie) this.onDie(e, p.x, p.y, w);
        } else if (h.dir > 0 && h.pos >= e.len) {
          h.dead = true;
          this._arrive(w, e.b, e, h.gone);
        } else if (h.dir < 0 && h.pos <= 0) {
          h.dead = true;
          this._arrive(w, e.a, e, h.gone);
        }
        if (!h.dead) {
          alive++;
          if (!w.weak && (!lead || h.gone > lead.gone)) lead = h;
        }
      }
      if (!alive && !heads.some((h) => !h.dead)) {
        w.over = true;
        w.res({ reached: w.reached, died: w.died });
      }
    }
    if (this.waves.some((w) => w.over)) this.waves = this.waves.filter((w) => !w.over);
    this.lead = lead ? { x: lead.x, y: lead.y } : null;
    const k = Math.exp(-dt * 1.5);
    for (const e of this.edges) {
      const lit = e.lit;
      for (let i = 0; i < lit.length; i++) lit[i] *= k;
      if (e.twitch > 0) e.twitch = Math.max(0, e.twitch - dt * 1.2);
    }
    for (const n of this.list) if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 0.9);
  }

  _trace(ctx, e, from, to) {
    const a = this.at(e, from);
    const b = this.at(e, to);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    for (let i = a.i; i < b.i; i++) ctx.lineTo(e.pts[i][0], e.pts[i][1]);
    ctx.lineTo(b.x, b.y);
  }

  draw(ctx) {
    const night = this.night;
    const t = this.s.t;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // the fine threads light up round a knot the pulse has reached
    for (const n of this.list) {
      if (!n.path) continue;
      const a = Math.max(n.flash * 0.7, n.hold * (0.5 + 0.12 * Math.sin(t * 1.3 + n.x * 0.01))) + (night ? 0.1 : 0);
      if (a < 0.02) continue;
      ctx.strokeStyle = rgba(night ? FOX : PAL.goldPale, Math.min(0.9, a));
      ctx.lineWidth = 1.1;
      ctx.stroke(n.path);
    }
    for (const e of this.edges) {
      const [a1, b0] = this.extent(e);
      const whole = e.grown >= 1;
      if (!e.hidden) {
        ctx.strokeStyle = night ? rgba(FOX, 0.34 + 0.3 * e.hold) : rgba(PAL.paperDark, 0.78);
        ctx.lineWidth = e.w;
        if (whole) {
          this._trace(ctx, e, 0, e.len);
          ctx.stroke();
        } else {
          this._trace(ctx, e, 0, a1);
          ctx.stroke();
          this._trace(ctx, e, b0, e.len);
          ctx.stroke();
          // withered ends
          ctx.fillStyle = night ? rgba(FOX, 0.4) : PAL.clay;
          for (const pos of [a1, b0]) {
            const p = this.at(e, pos);
            ctx.beginPath();
            ctx.arc(p.x, p.y, e.w * 0.9, 0, TAU);
            ctx.fill();
          }
        }
      }
      // light on the cord
      const lit = e.lit;
      const n = lit.length;
      let i = 0;
      while (i < n - 1) {
        const inGap = !whole && e.d[i] > a1 && e.d[i] < b0;
        const v = inGap ? 0 : Math.max(lit[i], e.hold * (0.62 + 0.1 * Math.sin(t * 1.7 + i * 0.3 + e.len)));
        const q = Math.round(Math.min(1, v) * 5);
        if (q < 1) {
          i++;
          continue;
        }
        let j = i + 1;
        while (j < n - 1 && Math.round(Math.min(1, Math.max(lit[j], e.hold * 0.62)) * 5) === q && !(!whole && e.d[j] > a1 && e.d[j] < b0)) j++;
        ctx.beginPath();
        ctx.moveTo(e.pts[i][0], e.pts[i][1]);
        for (let k = i + 1; k <= j; k++) ctx.lineTo(e.pts[k][0], e.pts[k][1]);
        const a = q / 5;
        ctx.strokeStyle = rgba(PAL.goldPale, a * 0.3);
        ctx.lineWidth = e.w * 6;
        ctx.stroke();
        ctx.strokeStyle = rgba(PAL.paperLight, a * 0.95);
        ctx.lineWidth = e.w + 1.6 * a;
        ctx.stroke();
        i = j;
      }
    }
    // knots
    for (const n of this.list) {
      if (!n.knot) continue;
      const f = Math.max(n.flash, n.hold);
      if (f > 0.03) glow(ctx, n.x, n.y, n.knot * 5 + 14, PAL.goldPale, 0.55 * f);
      ctx.fillStyle = night ? rgba(FOX, 0.5 + 0.5 * f) : rgba(PAL.paperLight, 0.92);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.knot * 0.62 + f * 1.5, 0, TAU);
      ctx.fill();
    }
    // the pulses themselves
    for (const w of this.waves) {
      for (const h of w.heads) {
        if (h.dead || h.x === undefined) continue;
        const k = w.weak ? 0.6 : 1;
        glow(ctx, h.x, h.y, 54 * k, PAL.goldPale, 0.8);
        glow(ctx, h.x, h.y, 18 * k, PAL.paperLight, 0.95);
        ctx.fillStyle = PAL.paperLight;
        ctx.beginPath();
        ctx.arc(h.x, h.y, 5 * k, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ singers: what every mushroom here can do

/**
 * Make a spirit one of the hollow's voices. It gets a tone, `sing()` (its note, a puff of the tone's colour, a bounce),
 * and `lum` (0..1: how brightly it glows just now; the night scene draws that).
 */
function singer(s, m, o) {
  Object.assign(m, { tone: o.tone, octave: o.octave ?? 0, top: o.top, lum: 0, lum0: 0, glowR: o.glowR ?? 90, glowY: o.glowY ?? o.top * 0.6, kind: o.kind ?? m.name, node: o.node ?? null });
  const tick0 = m.tick;
  m.tick = (dt, sc) => {
    m.lum += (m.lum0 - m.lum) * Math.min(1, dt * 0.8);
    if (tick0) tick0.call(m, dt, sc);
  };
  m.sing = (q = {}) => {
    m.wake(q.stay ?? 3.5);
    m.bounce(q.soft ? 0.45 : 1);
    m.lum = 1;
    if (!q.mute) s.note('mushroom', m.tone, { octave: m.octave + (q.octave ?? 0), x: m.x, vel: q.soft ? 0.55 : 1, dur: q.dur });
    s.puff(m.x + (o.px ?? 0), m.y - m.top, m.tone, { r: q.soft ? 15 : 22, light: !!s.f.night });
    if (o.act) o.act(q);
  };
  if (!m.touch) m.touch = () => touchSinger(s, m);
  m.onClick = () => m.touch();
  s.f.singers.push(m);
  if (m.node) s.f.atNode[m.node] = m;
  return m;
}

/** A touch on a mushroom: it sings, and its pulse goes out into the net. */
function touchSinger(s, m, o = {}) {
  m.sing();
  if (m.node && s.f.net.waves.length < 4) return s.f.net.wave(m.node, { from: m, ...o });
  return null;
}

const capDome = (cx, cy, rx, ry, n = 12, droop = 0) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (Math.PI * i) / n;
    pts.push([cx + Math.cos(a) * rx, cy - Math.sin(a) * ry + droop * Math.pow(Math.abs(Math.cos(a)), 3)]);
  }
  return pts;
};

// ------------------------------------------------------------------ the stump, its pool, the web

function makeStump(s) {
  // sprite coordinates: stage minus (170, 286)
  const stump = s.sprite({
    name: 'pool',
    x: 170,
    y: 706,
    w: 340,
    h: 420,
    ax: 0,
    ay: 1,
    z: 688,
    hit: (px, py) => px > 196 && px < 404 && py > 584 && py < 704,
    paint(g) {
      // the snag: what is left standing of the trunk, and one dead bough arching over
      stroke(g, [[60, 330], [50, 220], [56, 120], [48, 30]], { w: 40, color: PAL.inkWarm, alpha: 0.95, dry: 0.5, taper: [0, 0.5], tip: [1, 0.12], seed: 3, wobble: 1 });
      stroke(g, [[50, 80], [110, 36], [200, 30], [262, 60], [284, 108]], { w: 15, color: PAL.inkWarm, alpha: 0.95, dry: 0.45, taper: [0, 0.6], tip: [1, 0.1], seed: 4 });
      stroke(g, [[200, 30], [236, 14], [262, 16]], { w: 6, color: PAL.inkWarm, alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: 5 });
      for (const [x, y] of [[44, 70], [62, 160], [50, 250]]) line(g, [[x - 8, y], [x, y + 30], [x + 4, y + 70]], { w: 2, color: PAL.paperDark, alpha: 0.4, seed: y });
      dots(g, 52, 28, { n: 9, rx: 14, ry: 6, color: PAL.mossDeep, seed: 3 });
      // the stump: body, roots
      const body = [[28, 328], [20, 380], [6, 414], [60, 408], [122, 416], [180, 408], [236, 414], [222, 380], [216, 328]];
      solid(g, body, mix(PAL.woodDark, PAL.inkMid, 0.3));
      wash(g, body, { color: PAL.umber, alpha: 0.55, spread: 0.01, seed: 6, grain: 0.7 });
      wash(g, [[28, 328], [20, 380], [6, 414], [60, 408], [70, 330]], { color: PAL.ink, alpha: 0.45, spread: 0.05, seed: 7 });
      for (let i = 0; i < 12; i++) {
        const x = 34 + i * 16;
        stroke(g, [[x, 336], [x + ((i * 7) % 5) - 2, 370], [x + ((i * 3) % 7) - 3, 404]], { w: 3 + (i % 3) * 2, alpha: 0.4, dry: 0.7, seed: i + 8, core: 0 });
      }
      stroke(g, [[28, 326], [20, 380], [6, 414]], { w: 6, alpha: 0.85, dry: 0.45, seed: 20 });
      stroke(g, [[216, 326], [222, 380], [236, 414]], { w: 4, alpha: 0.8, dry: 0.5, seed: 21 });
      // the hollow top with its rim
      wash(g, ellipsePoly(122, 326, 96, 23, 18), { color: PAL.wood, alpha: 0.97, spread: 0.015, seed: 22 });
      wash(g, ellipsePoly(122, 328, 78, 17, 18), { color: PAL.ink, alpha: 0.82, spread: 0.02, seed: 23 });
      stroke(g, ellipsePoly(122, 326, 96, 23, 22), { w: 3.4, alpha: 0.85, dry: 0.4, seed: 24, taper: [0.02, 0.02], tip: [1, 1] });
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.08 + i * 0.105);
        line(g, [[122 + Math.cos(a) * 80, 326 + Math.sin(a) * 18], [122 + Math.cos(a) * 95, 326 + Math.sin(a) * 23]], { w: 1.4, alpha: 0.5, seed: i });
      }
      dots(g, 60, 398, { n: 18, rx: 50, ry: 10, color: PAL.mossDeep, seed: 2 });
      dots(g, 200, 400, { n: 12, rx: 30, ry: 9, color: PAL.moss, seed: 3 });
      dots(g, 190, 314, { n: 9, rx: 26, ry: 5, color: PAL.mossDeep, seed: 4 });
      // little shelves on its dark side
      for (const [x, y, r] of [[26, 356, 13], [22, 376, 10]]) {
        wash(g, ellipsePoly(x, y, r, r * 0.34, 10), { color: PAL.clay, alpha: 0.95, spread: 0.05, seed: y });
        line(g, [[x - r, y + 1], [x, y + r * 0.5], [x + r, y + 1]], { w: 1.6, alpha: 0.7, seed: y });
      }
    },
    drawOver(ctx) {
      const t = s.t;
      const yy = 329;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(122, 328, 78, 17, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = rgba(PAL.water, 0.94);
      ctx.beginPath();
      ctx.ellipse(122, yy + 2, 76, 15, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(PAL.waterPale, 0.6);
      ctx.beginPath();
      ctx.ellipse(140, yy + 6, 50, 7, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.paperLight, 0.8);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.28 + i * 0.5) % 1;
        ctx.globalAlpha = (1 - k) * 0.7;
        ctx.beginPath();
        ctx.ellipse(146, yy + 2, 6 + k * 48, 1.5 + k * 9, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
  stump.onClick = async () => {
    if (!(await s.approach('pool'))) return;
    await s.cut(async () => {
      const t = s.ting;
      t.face(POOL.x);
      if (t.empty || (t.has('water') && t.item.level < 2)) {
        await t.scoop(2);
        s.ripple(POOL.x + 30, POOL.y, { r0: 8, r1: 60, squash: 0.22, dur: 0.8, color: PAL.paperLight, width: 2 });
        await t.emote('yes');
      } else if (t.has('water')) {
        await t.pourAt(POOL.x + 40, POOL.y - 6, { all: true });
        s.ripple(POOL.x + 40, POOL.y, { r0: 6, r1: 50, squash: 0.22, dur: 0.7, color: PAL.paperLight, width: 2 });
      }
    });
  };
  s.f.stump = stump;
  return stump;
}

/**
 * The spider's web, hung between the snag, the dead bough and the stump's rim, heavy with dew. `yaw` turns it about its
 * upright (0 faces us). The spider sits at the hub.
 */
class Web extends Actor {
  constructor(s, o = {}) {
    super({ name: 'web', x: WEB.x, y: WEB.y, z: 697, light: !!o.night });
    this.s = s;
    this.night = !!o.night;
    this.yaw = 0;
    this.shakeK = 0;
    this.lit = 0; // the dew, lit from below (night)
    this.sp = { a: 0, r: 0, drop: 0, look: 0, blink: 2, scur: 0 };
    this.anchors = [[228, 386], [300, 322], [452, 394], [398, 596], [246, 566]];
    const R = rng(77);
    this.spokes = 13;
    this.dew = [];
    for (let i = 0; i < 34; i++) this.dew.push({ a: R.r(TAU), r: R.r(0.2, 1) * WEB.r, size: R.r(1.4, 3.2), ph: R.r(TAU), gone: 0 });
    this.hit = (px, py) => Math.hypot(px - this.x, py - this.y) < WEB.r + 14;
    this.bubbleUp = 110;
    this.onClick = (sc, a, p) => this.touched(p);
  }

  /** A point of the web (polar, in its own plane) on the stage. */
  pt(a, r) {
    const sag = (r / WEB.r) * (r / WEB.r) * 3;
    const sh = Math.sin(this.s.t * 38 + r * 0.1) * this.shakeK * 3;
    return [this.x + Math.cos(a) * r * Math.cos(this.yaw) + sh, this.y + Math.sin(a) * r + sag];
  }

  spider() {
    const p = this.pt(this.sp.a, this.sp.r);
    return { x: p[0], y: p[1] + this.sp.drop };
  }

  async touched(p) {
    const s = this.s;
    if (this.busy) return;
    const sp = this.spider();
    if (Math.hypot(p.x - sp.x, p.y - sp.y) < 34) return this.yoyo();
    this.busy = true;
    // the web shakes; dew falls; the spider runs to see who it was
    this.shakeK = 1;
    s.voice('spider', 'surprised', { x: this.x });
    const falling = this.dew.filter((d) => !d.gone).sort((a, b) => Math.abs(this.pt(a.a, a.r)[0] - p.x) - Math.abs(this.pt(b.a, b.r)[0] - p.x)).slice(0, 4);
    falling.forEach((d, i) => this.fall(d, i * 0.12));
    const a = Math.atan2(p.y - this.y, p.x - this.x);
    const r = Math.min(WEB.r * 0.9, Math.hypot(p.x - this.x, p.y - this.y));
    this.sp.a = a;
    await s.tween(this.sp, { r }, 0.35, ease.out);
    this.sp.look = 1;
    await s.wait(0.7);
    this.sp.look = 0;
    await s.tween(this.sp, { r: 0 }, 0.5, ease.io);
    this.busy = false;
  }

  async fall(d, delay) {
    const s = this.s;
    const [x, y] = this.pt(d.a, d.r);
    d.gone = 1;
    await s.wait(delay);
    const inPool = Math.abs(x - POOL.x) < POOL.rx - 6;
    const y1 = inPool ? POOL.y : 700;
    const drop = s.actor({ x, y, z: 698, light: this.night, draw: (ctx) => {
      ctx.fillStyle = rgba(PAL.waterPale, 0.95);
      ctx.beginPath();
      ctx.ellipse(drop.x, drop.y, 2.4, 3.6, 0, 0, TAU);
      ctx.fill();
    } });
    await s.tween(drop, { y: y1 }, 0.16 + Math.sqrt(y1 - y) * 0.022, ease.in);
    s.remove(drop);
    if (inPool) {
      s.note('drop', TONE_ORDER[Math.floor(Math.abs(x * 7) % 5)], { x });
      s.ripple(x, y1, { r0: 2, r1: 26, squash: 0.25, dur: 0.6, color: PAL.paperLight, width: 1.6, light: this.night });
    } else s.sfx('drip', { x });
    await s.wait(5);
    d.gone = 0; // the dew gathers again
  }

  async yoyo() {
    const s = this.s;
    this.busy = true;
    s.voice('spider', 'surprised', { x: this.x });
    await s.tween(this.sp, { drop: 120 }, 0.4, ease.out);
    await s.tween(this.sp, { drop: 84 }, 0.2, ease.io);
    await s.tween(this.sp, { drop: 110 }, 0.2, ease.io);
    this.sp.look = 1;
    await s.wait(0.6);
    s.voice('spider', 'chat', { x: this.x });
    this.sp.look = 0;
    await s.tween(this.sp, { drop: 0 }, 0.8, ease.io);
    this.busy = false;
  }

  /** The spider hauls a guy line and the whole web swings round (the night scene aims a beam with this). */
  async turnTo(yaw) {
    const s = this.s;
    this.busy = true;
    this.sp.a = 0;
    await s.tween(this.sp, { r: WEB.r * 0.96 }, 0.4, ease.out);
    s.voice('spider', 'chat', { x: this.x });
    s.sfx('creak', { x: this.x, dur: 0.5, pitch: 2.2 });
    this.sp.scur = 1;
    await s.tween(this, { yaw }, 0.9, ease.io);
    this.sp.scur = 0;
    this.shakeK = 0.5;
    await s.tween(this.sp, { r: 0 }, 0.4, ease.io);
    this.busy = false;
  }

  update(dt) {
    this.shakeK = Math.max(0, this.shakeK - dt * 1.6);
    this.sp.blink -= dt;
    if (this.sp.blink < -0.12) this.sp.blink = 1.5 + Math.random() * 3;
  }

  draw(ctx) {
    const s = this.s;
    const t = s.t;
    const night = this.night;
    const R = WEB.r;
    const col = night ? PAL.waterPale : PAL.inkSoft;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(col, night ? 0.3 + 0.4 * this.lit : 0.5);
    ctx.lineWidth = 1;
    // guy lines
    const n = this.spokes;
    ctx.beginPath();
    for (const [ax, ay] of this.anchors) {
      const a = Math.atan2(ay - this.y, ax - this.x);
      const p = this.pt(a, R);
      ctx.moveTo(ax, ay);
      ctx.lineTo(p[0], p[1]);
    }
    // spokes
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2;
      const p = this.pt(a, R);
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    // the spiral, sagging between spokes
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let ring = 1; ring <= 7; ring++) {
      const r = (ring / 7) * R * 0.97;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU + 0.2;
        const p = this.pt(a, r);
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else {
          const m = this.pt(a - TAU / n / 2, r * 0.93);
          ctx.quadraticCurveTo(m[0], m[1], p[0], p[1]);
        }
      }
    }
    ctx.stroke();
    // dew
    for (const d of this.dew) {
      if (d.gone) continue;
      const p = this.pt(d.a, d.r);
      const tw = 0.6 + 0.4 * Math.sin(t * 2.2 + d.ph);
      if (night) {
        const k = 0.25 + this.lit * (0.5 + 0.5 * tw);
        if (this.lit > 0.05) glow(ctx, p[0], p[1], d.size * 6, PAL.goldPale, 0.5 * this.lit * tw);
        ctx.fillStyle = rgba(PAL.paperLight, Math.min(1, k));
      } else ctx.fillStyle = rgba(PAL.waterPale, 0.75 + 0.2 * tw);
      ctx.beginPath();
      ctx.arc(p[0], p[1] + 1, d.size, 0, TAU);
      ctx.fill();
      if (!night) {
        ctx.fillStyle = rgba(PAL.paperLight, 0.9 * tw);
        ctx.beginPath();
        ctx.arc(p[0] - d.size * 0.3, p[1] + 1 - d.size * 0.3, d.size * 0.4, 0, TAU);
        ctx.fill();
      }
    }
    // the spider
    const sp = this.spider();
    if (this.sp.drop > 1) {
      const top = this.pt(this.sp.a, this.sp.r);
      ctx.strokeStyle = rgba(col, 0.6);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(top[0], top[1]);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
    }
    ctx.translate(sp.x, sp.y);
    const body = night ? '#3a4660' : PAL.ink;
    ctx.strokeStyle = body;
    ctx.lineWidth = 1.5;
    const wig = this.sp.scur ? Math.sin(t * 40) * 3 : Math.sin(t * 2) * 0.6;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      for (const sd of [-1, 1]) {
        const a = -0.9 + i * 0.6;
        const kx = sd * (9 + Math.cos(a) * 5);
        const ky = Math.sin(a) * 9 - 5 + (i % 2 ? wig : -wig) * 0.5;
        ctx.moveTo(sd * 3, 0);
        ctx.lineTo(kx, ky);
        ctx.lineTo(sd * (15 + Math.cos(a) * 4), Math.sin(a) * 15 + 3 + (i % 2 ? -wig : wig));
      }
    }
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -4, 7.5, 8.5, 0, 0, TAU);
    ctx.ellipse(0, 6, 5.2, 4.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(PAL.gamboge, 0.9);
    ctx.beginPath();
    ctx.ellipse(0, -5, 2.4, 4, 0, 0, TAU);
    ctx.fill();
    if (this.sp.blink > 0) drawEyes(ctx, 0, 6.5, { s: 0.42, gap: 12, color: PAL.paperLight, glint: PAL.ink, look: [0, this.sp.look ? 1 : 0], mood: this.sp.look ? 'surprised' : 'calm' });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the fairy ring, the cup fungus, the flagstone

function makeRing(s) {
  const f = s.f;
  f.ring = [];
  for (let k = 1; k <= 9; k++) {
    const p = ringPoint(k);
    const depth = (Math.sin(p.a) + 1) / 2; // 0 at the back, 1 at the front
    const sc = 0.8 + 0.3 * depth;
    const lean = (k * 37) % 7;
    const m = s.spirit({
      name: 'ring' + k,
      x: p.x,
      y: p.y,
      w: 64,
      h: 60,
      stay: 2.5,
      voice: 'mushroom',
      eyes: { x: 32, y: 27, s: 0.72, gap: 15 },
      hit: { w: 60, h: 62, ay: 0.9 },
      paint(g) {
        const tilt = (lean - 3) * 0.035;
        g.save();
        g.translate(32, 58);
        g.rotate(tilt);
        wash(g, [[-4, 0], [-3, -30], [3, -30], [4, 0]], { color: PAL.paperLight, alpha: 0.96, spread: 0.03, seed: k, layers: 8 });
        line(g, [[-4, 0], [-3, -30]], { w: 1.5, alpha: 0.75, seed: k });
        line(g, [[4, 0], [3, -30]], { w: 1.3, alpha: 0.6, seed: k + 1 });
        const dome = capDome(0, -27, 25, 13, 10, 3);
        wash(g, [...dome, [14, -22], [-14, -22]], { color: PAL.clay, alpha: 0.96, spread: 0.03, seed: k + 2, layers: 12 });
        wash(g, [dome[0], dome[1], dome[2], dome[3], [-6, -30], [-14, -22]], { color: PAL.umber, alpha: 0.35, spread: 0.08, seed: k + 3, layers: 8 });
        blot(g, 2, -38, 6, { color: PAL.sienna, alpha: 0.5, squash: 0.6, seed: k + 4, layers: 6 });
        stroke(g, dome, { w: 2.2, alpha: 0.82, dry: 0.3, seed: k + 5, core: 0, taper: [0.1, 0.1], tip: [0.6, 0.6] });
        line(g, [dome[0], [-12, -22], [12, -22], dome[10]], { w: 1.3, alpha: 0.6, seed: k + 6 });
        g.restore();
      },
    });
    m.k = sc;
    m.tick = function () {
      this.sx *= sc;
      this.sy *= sc;
    };
    singer(s, m, { tone: TONE_ORDER[(k - 1) % 5], octave: k > 5 ? 1 : 0, top: 52 * sc, kind: 'ring', glowR: 50 });
    m.idx = k;
    m.touch = () => ringRun(s, k);
    f.ring.push(m);
  }
  // one voice for the net: when a pulse comes up under the ring, a few of them answer
  f.ringProxy = {
    sing: () => {
      [2, 5, 8].forEach((k, i) => s.clock.wait(i * 0.16).then(() => f.ring[k - 1].sing({ soft: true })));
    },
  };
  f.atNode.R = f.ringProxy;

  // the gap, and the tiny cup fungus that grows in it (a bowl, like somebody we know)
  const cup = s.spirit({
    name: 'elfcup',
    x: CUP.x,
    y: CUP.y + 4,
    w: 60,
    h: 50,
    stay: 3,
    voice: 'cup',
    eyes: { x: 30, y: 35, s: 0.6, gap: 13 },
    hit: { w: 70, h: 64, ay: 0.85 },
    paint(g) {
      dots(g, 30, 47, { n: 10, rx: 20, ry: 3, color: PAL.mossDeep, seed: 3, size: [1.4, 3] });
      wash(g, [[13, 24], [18, 42], [26, 47], [34, 47], [42, 42], [47, 24]], { color: PAL.rouge, alpha: 0.96, spread: 0.03, seed: 4, layers: 10 });
      wash(g, [[13, 24], [18, 42], [26, 47], [26, 26]], { color: PAL.cinnabar, alpha: 0.4, spread: 0.08, seed: 5, layers: 8 });
      wash(g, ellipsePoly(30, 24, 17, 5.5, 12), { color: PAL.cinnabar, alpha: 0.97, spread: 0.02, seed: 6, layers: 10 });
      stroke(g, [[13, 24], [18, 42], [26, 47], [34, 47], [42, 42], [47, 24]], { w: 2, alpha: 0.8, dry: 0.3, seed: 7, core: 0 });
      stroke(g, ellipsePoly(30, 24, 17, 5.5, 14), { w: 1.4, alpha: 0.75, seed: 8, core: 0, taper: [0.02, 0.02], tip: [1, 1] });
    },
    drawOver(ctx) {
      if (cup.holds) return;
      // a raindrop it is keeping
      ctx.fillStyle = rgba(PAL.waterPale, 0.9);
      ctx.beginPath();
      ctx.ellipse(30, 25, 9, 2.6, 0, 0, TAU);
      ctx.fill();
    },
  });
  cup.onClick = async () => {
    cup.poke(s, 'chat');
    s.note('drop', 'zhi', { x: cup.x, octave: 1 });
    s.ripple(cup.x, cup.y - 22, { r0: 2, r1: 20, squash: 0.3, dur: 0.6, color: PAL.paperLight, width: 1.5 });
    const t = s.ting;
    if (!s.busy && !f.cupMet && Math.abs(t.x - cup.x) < 320) {
      f.cupMet = true;
      t.face(cup.x);
      t.lookAt(cup.x, cup.y - 20);
      cup.lookAt(t.x, t.y - 60);
      await s.think(t, ['cup', 'heart'], { dur: 1.8 });
      t.lookAt(null);
      cup.lookAt(null);
    }
  };
  f.cup = cup;
}

/** A touch on one of the ring: the note runs on round the ring, cap to cap, and falls into the gap. */
async function ringRun(s, k) {
  const f = s.f;
  if (f.ringBusy) return;
  f.ringBusy = true;
  for (let i = k; i <= 9; i++) {
    f.ring[i - 1].sing({ soft: i !== k });
    await s.wait(0.17);
  }
  if (f.onRingGap) await f.onRingGap(s);
  else {
    // the place where the tenth should be: nothing. The little cup looks about.
    f.cup.wake(2.5);
    f.cup.wobble(0.8);
    s.puff(CUP.x, CUP.y - 44, null, { dull: true, r: 12 });
  }
  if (s.f.net.waves.length < 4) s.f.net.wave(k > 5 ? 'Rb' : 'Ra', { from: f.ringProxy, weak: !!f.night });
  f.ringBusy = false;
}

function makeFlag(s) {
  const f = s.f;
  const flag = s.add(
    new PerfectThing({
      name: 'flagstone',
      x: FLAG.x,
      y: FLAG.y,
      z: 40,
      tone: 'gong',
      top: FLAG.back + 4,
      hit: { w: FLAG.w, h: FLAG.back + FLAG.w, ay: FLAG.back / (FLAG.back + FLAG.w) },
      shape(ctx) {
        const h = FLAG.w / 2;
        perfectPen(ctx);
        ctx.beginPath();
        ctx.moveTo(-h, 0);
        ctx.lineTo(-h + 11, -FLAG.back);
        ctx.lineTo(h - 11, -FLAG.back);
        ctx.lineTo(h, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        slab(ctx, -h, FLAG.w, FLAG.w, FLAG.w);
      },
    }),
  );
  flag.onClick = async () => {
    flag.touch(s);
    const t = s.ting;
    if (s.busy) return;
    if (t.has('water') && Math.abs(t.x - flag.x) < 340) {
      // water on a perfect thing: it will not soak in
      if (!(await s.approach(t.x < flag.x ? 'ring' : 'flag'))) return;
      await s.cut(async () => {
        await t.pourAt(flag.x + (t.x < flag.x ? -40 : 40), flag.y - 24);
        for (let i = 0; i < 5; i++) pearl(s, flag.x + (i - 2) * 22, flag.y - 22, i % 2 ? 1 : -1);
        s.sfx('pure', { tone: 'gong', octave: 1, x: flag.x, dur: 0.5 });
        await s.wait(0.9);
        await t.emote('think');
      });
    } else if (!f.flagMet) {
      f.flagMet = true;
      await s.think(t, ['cupWhole'], { dur: 1.6 });
    }
  };
  f.flag = flag;
  return flag;
}

/** Water on the flagstone gathers into exact little beads and rolls off the edge. */
function pearl(s, x, y, dir) {
  const a = s.actor({ x, y, z: 60, draw: (ctx) => {
    perfectPen(ctx);
    ctx.fillStyle = PAL.waterPale;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 4.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } });
  (async () => {
    await s.wait(0.2 + Math.abs(x - FLAG.x) * 0.004);
    await s.tween(a, { x: FLAG.x + dir * (FLAG.w / 2 + 14) }, 0.5, ease.in);
    await s.tween(a, { y: y + 30, alpha: 0 }, 0.25, ease.in);
    s.remove(a);
  })();
}

/**
 * What the flagstone is when it is itself again: mossy cobbles in a bed of earth, with ways between them for the
 * threads. Made hidden; `cobbles.tumble(s)` brings them in.
 */
function makeCobbles(s, o = {}) {
  const stones = [
    // x, y (middle), rx, ry, seed
    [36, 70, 30, 22, 2], [92, 62, 26, 20, 3], [136, 76, 22, 18, 4],
    [28, 118, 24, 19, 5], [76, 110, 28, 22, 6], [130, 122, 26, 20, 7],
    [44, 164, 30, 20, 8], [104, 160, 30, 22, 9], [150, 170, 18, 15, 10],
    [50, 30, 26, 11, 11], [108, 26, 30, 12, 12],
  ];
  const cob = s.spirit({
    name: 'cobbles',
    x: FLAG.x,
    y: FLAG.y - 54,
    w: 172,
    h: 200,
    ax: 0.5,
    ay: 0,
    z: 40,
    stay: 4,
    voice: 'stone',
    visible: !!o.shown,
    light: false,
    eyes: [{ x: 36, y: 72, s: 0.8, gap: 17 }, { x: 78, y: 112, s: 0.85, gap: 18 }, { x: 106, y: 162, s: 0.8, gap: 17 }, { x: 130, y: 122, s: 0.7, gap: 15 }, { x: 92, y: 64, s: 0.7, gap: 15 }],
    hit: { w: 160, h: 196, ay: 0.28 },
    paint(g) {
      for (const [x, y, rx, ry, sd] of stones) {
        const poly = ellipsePoly(x, y, rx, ry, 9, sd * 0.4).map((p, i) => [p[0] + ((i * sd * 13) % 7) - 3, p[1] + ((i * sd * 7) % 5) - 2]);
        solid(g, poly, mix(PAL.inkPale, PAL.paperDark, 0.3));
        wash(g, poly, { color: PAL.inkMid, alpha: 0.5, spread: 0.04, seed: sd, grain: 0.6 });
        wash(g, ellipsePoly(x - rx * 0.3, y + ry * 0.3, rx * 0.6, ry * 0.6, 8), { color: PAL.ink, alpha: 0.3, spread: 0.12, seed: sd + 20 });
        stroke(g, [...poly, poly[0]], { w: 3, alpha: 0.8, dry: 0.45, seed: sd + 40, taper: [0.02, 0.02], tip: [1, 1] });
        dots(g, x + 2, y - ry * 0.62, { n: 9, rx: rx * 0.7, ry: ry * 0.22, color: sd % 2 ? PAL.mossDeep : PAL.moss, seed: sd, size: [1.6, 3.6] });
      }
      moss(g, 86, 44, 60, { h: 7, seed: 5 });
    },
  });
  cob.g = o.shown ? 1 : 0;
  cob.tick = function () {
    this.sx *= 0.8 + 0.2 * this.g;
    this.sy *= 0.8 + 0.2 * this.g;
  };
  cob.tumble = async () => {
    cob.visible = true;
    cob.alpha = 0;
    s.tween(cob, { alpha: 1 }, 0.25);
    await s.tween(cob, { g: 1 }, 0.5, ease.back);
    cob.bounce(1.2);
    cob.wake(6);
  };
  cob.onClick = () => {
    cob.poke(s);
    s.note('stone', 'gong', { x: cob.x });
    s.puff(cob.x, cob.y - 10, 'gong', { light: !!s.f.night });
  };
  s.f.cobbles = cob;
  return cob;
}

// ------------------------------------------------------------------ the Elder and the other kinds

function makeElder(s) {
  const f = s.f;
  const W = 380;
  const H = 372;
  const elder = s.spirit({
    name: 'elder',
    x: ELDER.x,
    y: ELDER.y,
    w: W,
    h: H,
    z: 690,
    stay: 7,
    voice: 'elder',
    eyes: { x: 190, y: 205, s: 1.5, gap: 30 },
    hit: (px, py) => {
      const dx = px - ELDER.x;
      const dy = py - (ELDER.y - 235);
      return (dx * dx) / (175 * 175) + (dy * dy) / (112 * 112) < 1 || (Math.abs(dx) < 52 && py > ELDER.y - 240 && py < ELDER.y + 6);
    },
    paint(g) {
      const cx = W / 2;
      const by = H - 6;
      const R = rng(41);
      // the bulb it stands in, ringed with old scales
      wash(g, ellipsePoly(cx, by - 20, 60, 24, 14), { color: PAL.paperLight, alpha: 0.97, spread: 0.03, seed: 1, layers: 10 });
      // the stem
      const stem = [[cx - 46, by - 16], [cx - 36, by - 100], [cx - 29, 178], [cx + 27, 178], [cx + 34, by - 100], [cx + 48, by - 16]];
      wash(g, stem, { color: PAL.paperLight, alpha: 0.98, spread: 0.015, seed: 2, layers: 12, grain: 0.15 });
      wash(g, [[cx - 46, by - 16], [cx - 36, by - 100], [cx - 29, 178], [cx - 10, 178], [cx - 14, by - 100], [cx - 20, by - 10]], { color: PAL.inkPale, alpha: 0.4, spread: 0.06, seed: 3 });
      wash(g, ellipsePoly(cx - 10, by - 14, 50, 14, 12), { color: PAL.inkPale, alpha: 0.3, spread: 0.1, seed: 4 });
      for (const [y, w] of [[by - 34, 52], [by - 46, 47], [by - 58, 43]]) line(g, [[cx - w, y + 3], [cx - w * 0.3, y + 9], [cx + w * 0.4, y + 8], [cx + w, y + 1]], { w: 1.8, color: PAL.inkSoft, alpha: 0.55, seed: y });
      for (let i = 0; i < 9; i++) line(g, [[cx + R.r(-24, 26), R.r(250, 320)], [cx + R.r(-26, 28), R.r(322, 346)]], { w: 1.2, color: PAL.inkPale, alpha: 0.5, seed: i + 30 });
      stroke(g, [[cx - 60, by - 22], [cx - 46, by - 30], [cx - 36, by - 100], [cx - 29, 180]], { w: 4.4, alpha: 0.85, dry: 0.4, seed: 5 });
      stroke(g, [[cx + 60, by - 22], [cx + 48, by - 30], [cx + 34, by - 100], [cx + 27, 180]], { w: 3, alpha: 0.75, dry: 0.45, seed: 6 });
      stroke(g, [[cx - 60, by - 20], [cx - 30, by - 2], [cx + 30, by - 2], [cx + 60, by - 20]], { w: 3.4, alpha: 0.8, dry: 0.5, seed: 7 });
      // the skirt: a ragged collar, worn for a very long time
      const skirt = [[cx - 33, 222], [cx - 62, 252], [cx - 40, 248], [cx - 26, 262], [cx - 6, 250], [cx + 14, 264], [cx + 32, 250], [cx + 58, 256], [cx + 31, 222]];
      wash(g, skirt, { color: PAL.paperLight, alpha: 0.98, spread: 0.02, seed: 8, layers: 12 });
      wash(g, [[cx - 33, 232], [cx - 62, 252], [cx - 40, 248], [cx - 26, 262], [cx - 14, 240]], { color: PAL.inkPale, alpha: 0.35, spread: 0.08, seed: 9 });
      stroke(g, skirt.slice(1, 8), { w: 2.4, alpha: 0.8, dry: 0.3, seed: 10, core: 0 });
      line(g, [[cx - 33, 222], [cx - 62, 252]], { w: 2, alpha: 0.75, seed: 11 });
      line(g, [[cx + 31, 222], [cx + 58, 256]], { w: 1.8, alpha: 0.7, seed: 12 });
      for (const x of [-22, -4, 16]) line(g, [[cx + x, 226], [cx + x * 1.3, 248]], { w: 1.2, color: PAL.inkPale, alpha: 0.6, seed: x + 40 });
      // gills, seen from below the rim
      const rimY = 158;
      wash(g, ellipsePoly(cx, rimY + 6, 160, 24, 18), { color: PAL.paperDark, alpha: 0.95, spread: 0.01, seed: 13, layers: 10 });
      for (let i = 0; i < 34; i++) {
        const a = Math.PI * (0.04 + (i / 33) * 0.92);
        line(g, [[cx + Math.cos(a) * 30, rimY + 10 + Math.sin(a) * 8], [cx + Math.cos(a) * 156, rimY + 6 + Math.sin(a) * 22]], { w: 1.1, color: PAL.inkSoft, alpha: 0.4, seed: i });
      }
      // the cap
      const dome = capDome(cx, rimY, 172, 124, 16, 12);
      const cap = [...dome, [cx + 150, rimY + 18], [cx + 80, rimY + 4], [cx, rimY - 2], [cx - 80, rimY + 4], [cx - 150, rimY + 18]];
      wash(g, cap, { color: PAL.cinnabar, alpha: 0.96, spread: 0.008, seed: 14, layers: 14, grain: 0.3 });
      wash(g, [dome[0], dome[1], dome[2], dome[3], dome[4], dome[5], [cx - 60, 90], [cx - 90, rimY], [cx - 150, rimY + 18]], { color: mix(PAL.cinnabar, PAL.ink, 0.6), alpha: 0.45, spread: 0.06, seed: 15, grain: 0.4 });
      wash(g, ellipsePoly(cx + 52, 84, 60, 30, 12, -0.4), { color: PAL.rouge, alpha: 0.5, spread: 0.2, seed: 16 });
      // warts: the rags of the veil it was born in
      g.fillStyle = rgba(PAL.paperLight, 0.97);
      for (let i = 0; i < 30; i++) {
        const a = R.r(0.16, Math.PI - 0.16);
        const d = Math.sqrt(R.r(0.04, 0.9));
        const wx = cx + Math.cos(a) * 168 * d;
        const wy = rimY - Math.sin(a) * 118 * d + 6;
        const sz = R.r(4, 11) * (1.1 - d * 0.4);
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const b = (k / 6) * TAU;
          const rr = sz * R.r(0.7, 1.2);
          const px = wx + Math.cos(b) * rr * 1.25;
          const py = wy + Math.sin(b) * rr * 0.8;
          if (k) g.lineTo(px, py);
          else g.moveTo(px, py);
        }
        g.closePath();
        g.fill();
      }
      stroke(g, dome, { w: 5, alpha: 0.86, dry: 0.4, seed: 17, taper: [0.06, 0.1], tip: [0.6, 0.5] });
      line(g, [[cx - 172, rimY + 12], [cx - 150, rimY + 19], [cx - 80, rimY + 5], [cx, rimY - 1], [cx + 80, rimY + 5], [cx + 150, rimY + 19], [cx + 172, rimY + 12]], { w: 2.2, alpha: 0.7, seed: 18 });
      // moss at its foot, and a grandchild
      dots(g, cx - 30, by - 4, { n: 22, rx: 70, ry: 6, color: PAL.mossDeep, seed: 3 });
      mushroom(g, cx + 78, by - 2, 30, { kind: 'agaric', seed: 5, open: 0.1, tilt: 0.12 });
    },
  });
  elder.inhale = 0;
  elder.tick = function (dt, sc) {
    this.sy *= 1 + Math.sin(sc.t * 0.9) * 0.005 + this.inhale * 0.06;
    this.sx *= 1 - this.inhale * 0.02;
  };
  singer(s, elder, { tone: 'zhi', octave: -1, top: 380, kind: 'elder', node: 'Es', glowR: 300, glowY: 230 });
  elder.sing = (q = {}) => {
    elder.wake(q.stay ?? 7);
    elder.bounce(q.soft ? 0.3 : 0.6);
    elder.lum = 1;
    if (!q.mute) s.note('mushroom', 'zhi', { octave: -1 + (q.octave ?? 0), x: elder.x, vel: q.soft ? 0.6 : 1, dur: q.dur ?? 1.8 });
    s.puff(elder.x, elder.y - 380, 'zhi', { r: q.soft ? 22 : 34, light: !!f.night });
    s.burst('spore', elder.x, elder.y - 200, { n: q.soft ? 6 : 14, spread: 150, light: !!f.night });
  };
  elder.touch = () => elderTouched(s);
  f.elder = elder;
  return elder;
}

/** The Elder draws a long breath and sneezes its spores. Whoever is sitting on it finds out. */
async function sneeze(s) {
  const f = s.f;
  const e = f.elder;
  const jd = f.jackdaw;
  e.wake(9);
  e.mood = 'surprised';
  s.voice('elder', 'wake', { x: e.x });
  await s.tween(e, { inhale: 1 }, 1.1, ease.io);
  const smart = jd && jd.onElder && f.sneezes >= 1;
  if (smart) jd.flyTo(s, 250, 304, { dur: 0.8, arc: 60 }).then(() => ((jd.onElder = false), jd.caw(s, 2))); // it has learnt
  await s.wait(0.3);
  e.inhale = 0;
  e.bounce(1.8);
  e.mood = 'happy';
  s.voice('elder', 'surprised', { x: e.x });
  s.sfx('whoosh', { x: e.x, dur: 0.5 });
  s.shake(5, 0.35);
  for (const sd of [-1, 1]) s.burst('spore', e.x + sd * 120, e.y - 200, { n: 26, spread: 50, dir: [sd * 90, -70], scale: 1.4, light: !!f.night });
  s.burst('spore', e.x, e.y - 330, { n: 40, spread: 130, dir: [0, -90], scale: 1.5, light: !!f.night });
  f.sneezes = (f.sneezes || 0) + 1;
  if (jd && jd.onElder && !smart) {
    // tossed in a cloud of spores; lands; sneezes too
    const y0 = jd.y;
    jd.pose = 'fly';
    await s.run(0.7, (k) => {
      jd.y = y0 - Math.sin(Math.PI * k) * 110;
      jd.tiltBody = Math.sin(k * 9) * 0.4;
    });
    jd.y = y0;
    jd.tiltBody = 0;
    jd.pose = 'perch';
    jd._qv -= 4;
    await s.wait(0.35);
    for (let i = 0; i < 2; i++) {
      await jd.caw(s, 1);
      s.burst('spore', jd.x + jd.dir * 30, jd.y - 60, { n: 12, spread: 8, dir: [jd.dir * 80, -20] });
      await s.wait(0.18);
    }
    if (s.ting) s.think(s.ting, ['jackdaw', 'shard'], { dur: 1.6 });
  } else await s.wait(0.5);
  e.mood = 'calm';
}

async function elderTouched(s) {
  const f = s.f;
  if (f.elderBusy) return;
  f.elderBusy = true;
  try {
    if (!f.night && (!f.sneezes || (f.jackdaw && f.jackdaw.onElder))) await sneeze(s);
    f.elder.sing();
    f.pulses++;
    const r = await f.net.wave('Es', { from: f.elder });
    if (f.afterElder) await f.afterElder(s, r);
  } finally {
    f.elderBusy = false;
  }
}

function makeMushrooms(s) {
  const f = s.f;
  // chanterelles: three brass funnels by the path. gong.
  const chant = s.spirit({
    name: 'chanterelles',
    x: 104,
    y: 746,
    w: 170,
    h: 120,
    stay: 4,
    mood: 'happy',
    voice: 'mushroom',
    eyes: [{ x: 50, y: 74, s: 0.8, gap: 15 }, { x: 96, y: 56, s: 0.9, gap: 17 }, { x: 136, y: 82, s: 0.7, gap: 13 }],
    hit: { w: 150, h: 104, ay: 0.95 },
    paint(g) {
      const one = (x, by, h, w, sd, tilt) => {
        g.save();
        g.translate(x, by);
        g.rotate(tilt);
        const body = [[-5, 0], [-7, -h * 0.5], [-w / 2, -h], [-w * 0.22, -h * 0.92], [0, -h * 0.98], [w * 0.24, -h * 0.9], [w / 2, -h * 1.03], [8, -h * 0.5], [6, 0]];
        wash(g, body, { color: PAL.gamboge, alpha: 0.97, spread: 0.02, seed: sd, layers: 12 });
        wash(g, [[-5, 0], [-7, -h * 0.5], [-w / 2, -h], [-w * 0.2, -h * 0.8], [-1, -h * 0.4]], { color: PAL.ochre, alpha: 0.5, spread: 0.06, seed: sd + 1 });
        wash(g, ellipsePoly(0, -h, w / 2, h * 0.09, 12), { color: PAL.ochre, alpha: 0.85, spread: 0.03, seed: sd + 2, layers: 10 });
        wash(g, ellipsePoly(0, -h + 2, w * 0.2, h * 0.04, 10), { color: PAL.umber, alpha: 0.7, spread: 0.05, seed: sd + 3, layers: 8 });
        for (let i = -3; i <= 3; i++) line(g, [[i * w * 0.14, -h * 0.9], [i * w * 0.07, -h * 0.55], [i * 1.6, -h * 0.2]], { w: 1.1, color: PAL.sienna, alpha: 0.55, seed: sd + i });
        stroke(g, [[-5, 0], [-7, -h * 0.5], [-w / 2, -h]], { w: 2.8, alpha: 0.82, dry: 0.3, seed: sd + 4, core: 0 });
        stroke(g, [[6, 0], [8, -h * 0.5], [w / 2, -h * 1.03]], { w: 2, alpha: 0.75, dry: 0.3, seed: sd + 5, core: 0 });
        stroke(g, [[-w / 2, -h], [-w * 0.22, -h * 0.92], [0, -h * 0.98], [w * 0.24, -h * 0.9], [w / 2, -h * 1.03]], { w: 1.8, alpha: 0.7, seed: sd + 6, core: 0 });
        g.restore();
      };
      one(136, 114, 56, 50, 11, 0.14);
      one(50, 112, 70, 62, 3, -0.12);
      one(96, 116, 94, 76, 7, 0.03);
      dots(g, 90, 114, { n: 20, rx: 70, ry: 5, color: PAL.mossDeep, seed: 3 });
    },
  });
  singer(s, chant, {
    tone: 'gong',
    top: 124,
    kind: 'chanterelles',
    node: 'Hs',
    px: -8,
    glowR: 130,
    act: (q) => {
      if (q.soft || q.mute) return;
      // a fanfare, as from three small horns
      s.clock.wait(0.14).then(() => s.note('mushroom', 'jue', { x: chant.x, vel: 0.6, dur: 0.4 }));
      s.clock.wait(0.28).then(() => s.note('mushroom', 'gong', { x: chant.x, octave: 1, vel: 0.7, dur: 0.7 }));
      chant.wobble(1);
    },
  });

  // the green tuft at the stump's foot. jue.
  const tuft = s.spirit({
    name: 'tuft',
    x: 428,
    y: 702,
    w: 130,
    h: 110,
    stay: 4,
    voice: 'mushroom',
    eyes: [{ x: 46, y: 36, s: 0.62, gap: 12 }, { x: 78, y: 22, s: 0.7, gap: 13 }, { x: 104, y: 50, s: 0.55, gap: 11 }],
    hit: { w: 116, h: 100, ay: 0.95 },
    paint(g) {
      const one = (x0, x, y, r, sd) => {
        line(g, [[x0, 106], [(x0 + x) / 2 - 6, (106 + y) / 2 + 10], [x, y + r * 0.5]], { w: 2.8, color: PAL.paperLight, alpha: 0.98, seed: sd });
        line(g, [[x0 + 1.5, 106], [(x0 + x) / 2 - 4, (106 + y) / 2 + 10], [x + 1.5, y + r * 0.5]], { w: 1.1, color: PAL.inkSoft, alpha: 0.7, seed: sd + 1 });
        const dome = capDome(x, y + r * 0.55, r, r * 1.15, 10, 2);
        wash(g, [...dome, [x + r * 0.5, y + r * 0.7], [x - r * 0.5, y + r * 0.7]], { color: PAL.malachite, alpha: 0.95, spread: 0.03, seed: sd + 2, layers: 12 });
        wash(g, [dome[0], dome[1], dome[2], dome[3], [x - r * 0.2, y], [x - r * 0.5, y + r * 0.7]], { color: PAL.pine, alpha: 0.45, spread: 0.08, seed: sd + 3, layers: 8 });
        blot(g, x + r * 0.3, y - r * 0.2, r * 0.3, { color: PAL.celadon, alpha: 0.7, seed: sd + 4, layers: 6 });
        stroke(g, dome, { w: 2, alpha: 0.82, dry: 0.3, seed: sd + 5, core: 0, taper: [0.1, 0.1], tip: [0.6, 0.6] });
        line(g, [dome[0], [x, y + r * 0.72], dome[10]], { w: 1.2, alpha: 0.6, seed: sd + 6 });
      };
      one(20, 22, 60, 11, 30);
      one(26, 104, 44, 13, 7);
      one(16, 46, 30, 15, 3);
      one(22, 78, 14, 17, 5);
      one(30, 62, 70, 9, 9);
    },
  });
  singer(s, tuft, { tone: 'jue', top: 104, kind: 'tuft', node: 'Ps', glowR: 110, act: () => tuft.wobble(0.7) });

  // the puffball: fat, pleased with itself. shang.
  const puff = s.spirit({
    name: 'puffball',
    x: 1205,
    y: 746,
    w: 120,
    h: 100,
    stay: 4,
    mood: 'happy',
    voice: 'mushroom',
    eyes: { x: 60, y: 60, s: 1.05, gap: 24 },
    hit: { w: 110, h: 92, ay: 0.96 },
    paint(g) {
      const body = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const sq = Math.sin(a) > 0 ? 0.78 : 1;
        body.push([60 + Math.cos(a) * 46, 56 + Math.sin(a) * 40 * sq]);
      }
      wash(g, body, { color: PAL.paperLight, alpha: 0.98, spread: 0.02, seed: 2, layers: 12, grain: 0.2 });
      wash(g, ellipsePoly(40, 68, 26, 22, 12), { color: PAL.inkPale, alpha: 0.4, spread: 0.15, seed: 3 });
      wash(g, ellipsePoly(60, 82, 40, 9, 12), { color: PAL.clay, alpha: 0.4, spread: 0.1, seed: 4 });
      dots(g, 60, 38, { n: 34, rx: 38, ry: 16, size: [1.2, 2.8], color: PAL.clay, alpha: [0.4, 0.8], seed: 5, flat: false });
      wash(g, ellipsePoly(62, 19, 7, 3.4, 10), { color: PAL.umber, alpha: 0.9, spread: 0.05, seed: 6, layers: 8 });
      stroke(g, [...body.slice(8), ...body.slice(0, 9)], { w: 3.2, alpha: 0.82, dry: 0.35, seed: 7 });
      dots(g, 60, 92, { n: 16, rx: 50, ry: 4, color: PAL.mossDeep, seed: 8 });
    },
  });
  singer(s, puff, {
    tone: 'shang',
    top: 104,
    kind: 'puffball',
    node: 'As',
    glowR: 110,
    act: (q) => {
      if (q.mute) return;
      s.burst('spore', puff.x + 2, puff.y - 84, { n: q.soft ? 7 : 20, spread: 5, dir: [0, -70], color: PAL.clay, light: !!f.night });
      if (!q.soft) {
        s.sfx('pop', { x: puff.x });
        puff.bounce(1.3);
      }
    },
  });

  // the inkcaps: three tall mourners. yu.
  const ink = s.spirit({
    name: 'inkcaps',
    x: 1390,
    y: 694,
    w: 160,
    h: 210,
    stay: 4,
    mood: 'sad',
    voice: 'mushroom',
    eyes: [{ x: 46, y: 70, s: 0.75, gap: 14 }, { x: 88, y: 34, s: 0.85, gap: 16 }, { x: 126, y: 96, s: 0.7, gap: 13 }],
    hit: { w: 140, h: 200, ay: 0.98 },
    paint(g) {
      const one = (x, h, w, sd, tilt) => {
        g.save();
        g.translate(x, 204);
        g.rotate(tilt);
        const bh = h * 0.42;
        wash(g, [[-5, 0], [-4, -h + bh * 0.5], [4, -h + bh * 0.5], [5, 0]], { color: PAL.paperLight, alpha: 0.97, spread: 0.02, seed: sd, layers: 10 });
        line(g, [[-5, 0], [-4, -h + bh * 0.6]], { w: 1.6, alpha: 0.75, seed: sd + 1 });
        line(g, [[5, 0], [4, -h + bh * 0.6]], { w: 1.2, alpha: 0.6, seed: sd + 2 });
        const bell = [[-w / 2 - 2, -h + bh], [-w / 2, -h + bh * 0.5], [-w * 0.34, -h + bh * 0.12], [0, -h], [w * 0.34, -h + bh * 0.12], [w / 2, -h + bh * 0.5], [w / 2 + 2, -h + bh]];
        wash(g, [...bell, [w * 0.2, -h + bh * 0.94], [-w * 0.2, -h + bh * 0.94]], { color: PAL.paperLight, alpha: 0.98, spread: 0.02, seed: sd + 3, layers: 12 });
        wash(g, [[-w / 2 - 2, -h + bh], [-w / 2, -h + bh * 0.62], [w / 2, -h + bh * 0.62], [w / 2 + 2, -h + bh], [w * 0.2, -h + bh * 0.94], [-w * 0.2, -h + bh * 0.94]], { color: PAL.ink, alpha: 0.82, spread: 0.05, seed: sd + 4, fade: { from: [0, -h + bh * 0.55], to: [0, -h + bh], a0: 0, a1: 1 } });
        wash(g, [[-w / 2, -h + bh * 0.5], [-w * 0.34, -h + bh * 0.12], [-w * 0.1, -h + bh * 0.1], [-w * 0.2, -h + bh * 0.6]], { color: PAL.inkPale, alpha: 0.4, spread: 0.08, seed: sd + 5 });
        // shaggy scales, and the ink it weeps
        const S = rng(sd);
        for (let i = 0; i < 12; i++) {
          const sx = S.r(-w * 0.36, w * 0.36);
          const sy = -h + bh * S.r(0.14, 0.72);
          line(g, [[sx, sy], [sx + S.r(-3, 3), sy + 7], [sx + S.r(-5, 5), sy + 11]], { w: 1.6, color: PAL.umber, alpha: 0.6, seed: i + sd });
        }
        for (const dx of [-w * 0.34, w * 0.1, w * 0.4]) stroke(g, [[dx, -h + bh - 2], [dx + 1, -h + bh + S.r(6, 16)]], { w: 3, alpha: 0.9, taper: [0, 0.7], seed: sd + dx });
        stroke(g, bell, { w: 2.2, alpha: 0.82, dry: 0.3, seed: sd + 6, core: 0 });
        g.restore();
      };
      one(126, 128, 30, 5, 0.07);
      one(46, 156, 34, 3, -0.06);
      one(88, 196, 38, 7, 0.01);
      dots(g, 84, 204, { n: 16, rx: 60, ry: 4, color: PAL.mossDeep, seed: 3 });
    },
  });
  singer(s, ink, {
    tone: 'yu',
    top: 214,
    kind: 'inkcaps',
    node: 'Bs',
    glowR: 150,
    glowY: 130,
    act: (q) => {
      ink.wobble(q.soft ? 0.5 : 1.2);
      if (!q.soft && !q.mute) {
        s.burst('ink', ink.x + 8, ink.y - 110, { n: 2, spread: 4, dir: [0, 200], scale: 1.2 });
        s.clock.wait(0.45).then(() => s.sfx('drip', { x: ink.x }));
      }
    },
  });
  Object.assign(f, { chant, tuft, puff, ink });
}

/** A baby fly agaric that comes up where a dry place has healed. */
function makeSprout(s, G, i, shown) {
  const m = s.spirit({
    name: 'sprout' + i,
    x: G.x + (i === 1 ? -8 : 10),
    y: G.y + 4,
    w: 50,
    h: 56,
    stay: 3,
    voice: 'mushroom',
    visible: shown,
    eyes: { x: 25, y: 40, s: 0.6, gap: 11 },
    hit: { w: 64, h: 64, ay: 0.95 },
    paint(g) {
      mushroom(g, 25, 54, 44, { kind: 'agaric', seed: i + 3, open: 0.12 + i * 0.1 });
    },
  });
  m.g = shown ? 1 : 0;
  m.tick = function () {
    this.sx *= this.g;
    this.sy *= this.g;
  };
  singer(s, m, { tone: 'zhi', octave: 1, top: 56, kind: 'sprout', glowR: 60 });
  m.pop = async () => {
    m.visible = true;
    s.sfx('pop', { x: m.x });
    await s.tween(m, { g: 1 }, 0.45, ease.back);
    m.sing();
  };
  return m;
}

// ------------------------------------------------------------------ the hedgehog

class Hedgehog extends Actor {
  constructor(s, o = {}) {
    super({ name: 'hedgehog', x: GAP2.x, y: GAP2.y + 2, dir: -1, ...o });
    this.s = s;
    this.out = 0.3; // 0 a ball, 0.3 asleep with its nose showing, 1 nose and feet out
    this.awake = false;
    this.walking = false;
    this.phase = 0;
    this.shiver = 0;
    this._q = 0;
    this._qv = 0;
    this.blink = 2;
    this.bubbleUp = 96;
    this.body = new Sprite({
      w: 124,
      h: 92,
      ax: 0.5,
      ay: 1,
      paint(g) {
        const R = rng(88);
        const dome = capDome(60, 86, 50, 60, 14);
        wash(g, [...dome, [100, 90], [20, 90]], { color: PAL.woodDark, alpha: 0.97, spread: 0.02, seed: 2, layers: 12 });
        // spines, laid back
        for (let i = 0; i < 150; i++) {
          const a = R.r(0.08, Math.PI - 0.08);
          const d = Math.sqrt(R.r(0.05, 1));
          const x = 60 + Math.cos(a) * 48 * d;
          const y = 86 - Math.sin(a) * 58 * d;
          const dirA = Math.atan2(y - 96, x - 78) + R.r(-0.25, 0.25);
          const len = R.r(9, 16);
          quickStroke(g, [[x, y], [x + Math.cos(dirA) * len * 0.5, y + Math.sin(dirA) * len * 0.5], [x + Math.cos(dirA) * len, y + Math.sin(dirA) * len]], { w: 2.4, color: R.pick([PAL.ink, PAL.umber, PAL.woodDark, PAL.clay]), alpha: R.r(0.7, 1), taper: [0.05, 0.7], tip: [0.9, 0.05] });
        }
        // what it has collected
        mushroom(g, 46, 36, 24, { kind: 'brown', seed: 4, tilt: -0.4 });
        dab(g, 70, 30, { rot: -0.5, len: 22, w: 11, color: PAL.ochre, alpha: 0.95, seed: 2 });
        line(g, [[70, 30], [88, 20]], { w: 1.2, color: PAL.umber, alpha: 0.8, seed: 3 });
      },
    });
    this.hit = (px, py) => Math.abs(px - this.x) < 56 && py > this.y - 84 && py < this.y + 8;
  }

  bounce(k = 1) {
    this._qv -= 4 * k;
  }

  async trotTo(x, y, speed = 150) {
    const s = this.s;
    const x0 = this.x;
    const y0 = this.y;
    const d = Math.hypot(x - x0, y - y0);
    if (Math.abs(x - x0) > 4) this.dir = x > x0 ? 1 : -1;
    this.walking = true;
    let step = 0;
    await s.run(d / speed, (k) => {
      this.x = x0 + (x - x0) * k;
      this.y = y0 + (y - y0) * k;
      if (Math.floor(this.phase / Math.PI) !== step) {
        step = Math.floor(this.phase / Math.PI);
        s.sfx('step', { x: this.x, on: 'soft' });
      }
    });
    this.walking = false;
  }

  update(dt) {
    if (this.walking) this.phase += dt * 22;
    this.shiver = Math.max(0, this.shiver - dt * 1.6);
    this._qv += (-190 * this._q - 12 * this._qv) * dt;
    this._q += this._qv * dt;
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3.5;
    this.z = this.y;
  }

  draw(ctx) {
    const t = this.s.t;
    const o = this.out;
    ctx.save();
    ctx.translate(this.x + Math.sin(t * 46) * 2.5 * this.shiver, this.y);
    ctx.scale(this.dir, 1);
    // feet
    if (o > 0.5) {
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [fx, ph] of [[-28, 0], [-10, Math.PI], [16, 0.5], [32, Math.PI + 0.5]]) {
        const sw = this.walking ? Math.sin(this.phase + ph) * 7 : 0;
        const up = this.walking ? Math.max(0, Math.cos(this.phase + ph)) * 4 : 0;
        ctx.moveTo(fx, -8);
        ctx.lineTo(fx + sw, -up);
      }
      ctx.stroke();
    }
    // the face comes out from under the spines
    if (o > 0.02) {
      const nx = 34 + 30 * o;
      const bob = this.walking ? Math.sin(this.phase * 2) * 1.5 : 0;
      quickBlob(ctx, [[30, -40], [nx - 6, -36 + bob], [nx + 4, -22 + bob], [nx - 2, -12 + bob], [30, -6]], PAL.clay);
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(nx + 3, -22 + bob + Math.sin(t * 9) * 0.6, 4.4, 0, TAU);
      ctx.fill();
      // an ear
      quickBlob(ctx, [[34, -44], [42, -52], [48, -42], [42, -36]], PAL.umber);
      drawEyes(ctx, nx - 12, -30 + bob, { s: 0.85, gap: 0.1, open: o > 0.6 ? (this.blink > 0 ? 1 : 0.1) : 0, mood: this.mood || 'calm' });
    }
    // the ball of spines, breathing
    const br = 1 + Math.sin(t * (this.awake ? 3 : 1.3)) * 0.018;
    ctx.scale(1 - this._q * 0.6, (1 + this._q) * br * (1 - 0.1 * o));
    this.body.draw(ctx);
    ctx.restore();
  }
}

function makeHedgehog(s, o = {}) {
  const f = s.f;
  const hog = s.add(new Hedgehog(s, o.moved ? { x: HOGBED.x, y: HOGBED.y, dir: 1 } : {}));
  hog.onClick = async () => {
    hog.shiver = 1;
    s.voice('hedgehog', 'sleepy', { x: hog.x });
    const t = s.ting;
    if (!f.hogMoved && !s.busy && t.has('water')) {
      // rain on a hedgehog: it is its own umbrella
      if (!(await s.approach('gap2'))) return;
      await s.cut(async () => {
        const pour = t.pourAt(hog.x - 6, hog.y - 76);
        await s.wait(0.5);
        for (const sd of [-1, 1]) s.burst('drop', hog.x + sd * 30, hog.y - 60, { n: 9, spread: 12, dir: [sd * 120, -40] });
        hog.shiver = 1.4;
        hog.bounce(0.6);
        await pour;
        s.voice('hedgehog', 'grumpy', { x: hog.x });
        await s.think(hog, ['zzz'], { dur: 1.6 });
        await t.emote('think');
      });
    } else s.think(hog, ['zzz'], { dur: 1.5 });
  };
  /** It wakes at the ring of the bowl and trots off to sleep somewhere quieter: under the Elder. */
  hog.leave = async () => {
    hog.awake = true;
    hog.bounce(1.6);
    hog.mood = 'surprised';
    s.voice('hedgehog', 'surprised', { x: hog.x });
    await s.tween(hog, { out: 1 }, 0.35, ease.back);
    hog.dir = s.ting.x < hog.x ? -1 : 1;
    await s.wait(0.7);
    hog.mood = 'calm';
    s.voice('hedgehog', 'grumpy', { x: hog.x });
    await hog.trotTo(1440, 690);
    await hog.trotTo(HOGBED.x + 26, HOGBED.y - 6);
    await hog.trotTo(HOGBED.x, HOGBED.y, 60);
    hog.dir = 1;
    s.voice('hedgehog', 'happy', { x: hog.x });
    await s.wait(0.5);
    await s.tween(hog, { out: 0.3 }, 0.6, ease.io);
    hog.awake = false;
    s.think(hog, ['zzz'], { dur: 1.4 });
  };
  f.hog = hog;
  return hog;
}

// ------------------------------------------------------------------ the dry places

function makeGap(s, i, G, healed) {
  const f = s.f;
  const key = 'gap' + i;
  const gap = s.actor({
    name: key,
    x: G.x,
    y: G.y,
    z: 14,
    wet: healed ? 1 : 0,
    bubbleUp: 60,
    hit: (px, py) => Math.abs(px - G.x) < 64 && py > G.y - 22 && py < 866,
    draw(ctx) {
      if (gap.wet <= 0.01 || healed) return;
      // damp spreading down through the dry earth
      const k = gap.wet;
      ctx.save();
      ctx.globalAlpha = 0.5 * Math.min(1, k * 1.4);
      ctx.fillStyle = mix(PAL.umber, PAL.ink, 0.6);
      ctx.beginPath();
      ctx.ellipse(G.x, G.y, 62, 14, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(G.x - 56, CUT(G.x) + 1);
      ctx.lineTo(G.x + 56, CUT(G.x) + 1);
      ctx.quadraticCurveTo(G.x + 70, 760 + 60 * k, G.x + 30 * k, 762 + 104 * k);
      ctx.quadraticCurveTo(G.x, 770 + 112 * k, G.x - 30 * k, 762 + 104 * k);
      ctx.quadraticCurveTo(G.x - 70, 760 + 60 * k, G.x - 56, CUT(G.x) + 1);
      ctx.fill();
      ctx.restore();
    },
  });
  gap.onClick = async () => {
    if (f[key]) return gap.sprout.sing();
    if (i === 2 && !f.hogMoved) return f.hog.onClick();
    const t = s.ting;
    if (!t.has('water')) {
      // dry earth dreams of rain
      s.sfx('tick', { x: G.x });
      s.burst('dust', G.x, G.y, { n: 5, spread: 20 });
      await s.think(gap, ['rain'], { dur: 1.8 });
      return;
    }
    if (!(await s.approach(key))) return;
    await s.cut(async () => {
      await t.pourAt(G.x - 4, G.y - 4);
      s.sfx('splash', { x: G.x });
      await s.tween(gap, { wet: 1 }, 1.3, ease.out);
      await healGap(s, i);
    });
  };
  gap.sprout = makeSprout(s, G, i, healed);
  f[key + 'Actor'] = gap;
  return gap;
}

async function healGap(s, i) {
  const f = s.f;
  const key = 'gap' + i;
  const gap = f[key + 'Actor'];
  s.sfx('rustle', { x: gap.x, dur: 1.6 });
  const m = await f.net.heal(key, 2);
  s.burst('gold', m.x, m.y, { n: 8, spread: 10 });
  s.sfx('glint', { x: m.x });
  f[key] = true;
  f.needElder = true;
  s.paintOn('mid', (g) => greenPatch(g, gap));
  await gap.sprout.pop();
  s.stinger('step');
  s.ting.emote('joy');
}

// ------------------------------------------------------------------ the brackets: stairs, when the forest says so

function makeBrackets(s, grown) {
  const f = s.f;
  f.brackets = STAIRS.map(([x, y], i) => {
    const [tone, oct] = STAIR_TONES[i];
    const sd = i * 5 + 3;
    const b = s.spirit({
      name: 'bracket' + (i + 1),
      x,
      y,
      w: 150,
      h: 66,
      ax: 0.5,
      ay: 22 / 66,
      z: y - 12,
      stay: 3,
      voice: 'mushroom',
      visible: grown,
      eyes: { x: 75, y: 41, s: 0.85, gap: 20 },
      paint(g) {
        // the underside and the thick lip
        wash(g, [[13, 22], [22, 44], [50, 56], [100, 56], [128, 44], [137, 22], [110, 34], [40, 34]], { color: PAL.clay, alpha: 0.98, spread: 0.02, seed: sd, layers: 12 });
        wash(g, [[13, 22], [22, 44], [50, 56], [60, 36]], { color: PAL.umber, alpha: 0.4, spread: 0.08, seed: sd + 1 });
        // the top: bands, like the years in it
        const bands = [[62, 15, PAL.paperLight], [55, 12.5, PAL.ochre], [44, 9.5, PAL.sienna], [31, 6.5, PAL.umber], [17, 3.6, PAL.woodDark]];
        for (const [rx, ry, col] of bands) wash(g, ellipsePoly(75, 22 - (62 - rx) * 0.08, rx, ry, 16), { color: col, alpha: 0.97, spread: 0.012, seed: sd + rx, layers: 10, grain: 0.35 });
        stroke(g, [[13, 22], [22, 44], [50, 56], [100, 56], [128, 44], [137, 22]], { w: 3, alpha: 0.82, dry: 0.4, seed: sd + 2 });
        stroke(g, ellipsePoly(75, 22, 62, 15, 20), { w: 1.8, alpha: 0.7, seed: sd + 3, core: 0, taper: [0.02, 0.02], tip: [1, 1] });
        dots(g, 60 + i * 5, 14, { n: 7, rx: 26, ry: 3, color: PAL.mossDeep, seed: sd, size: [1.4, 3] });
      },
    });
    b.g = grown ? 1 : 0;
    b.tick = function () {
      this.sx *= this.g;
      this.sy *= this.g;
    };
    singer(s, b, { tone, octave: oct, top: 40, kind: 'bracket', glowR: 90, glowY: 0 });
    b.idx = i;
    b.pop = async () => {
      if (b.g > 0) return;
      b.visible = true;
      b.g = 0.01;
      s.sfx('pop', { x: b.x });
      s.burst('dust', b.x, b.y, { n: 6, spread: 30 });
      s.tween(b, { g: 1 }, 0.5, ease.back);
      b.sing();
    };
    b.touch = () => (f.stairs ? f.goUp(s) : b.sing());
    return b;
  });
}

// ------------------------------------------------------------------ small lives

function makeCritters(s, o = {}) {
  const f = s.f;
  // the owl in the great trunk
  const owl = s.spirit({
    name: 'owl',
    x: 1872,
    y: 520,
    w: 96,
    h: 110,
    stay: 5,
    sleepy: !o.night,
    voice: 'owl',
    light: false,
    eyes: { x: 48, y: 52, s: 1.7, gap: 21, color: PAL.gamboge, glint: PAL.ink, hideAsleep: true },
    paint(g) {
      wash(g, ellipsePoly(48, 56, 36, 46, 14), { color: PAL.ink, alpha: 0.92, spread: 0.04, seed: 3 });
      stroke(g, ellipsePoly(48, 56, 38, 48, 16), { w: 6, color: PAL.inkWarm, alpha: 0.9, dry: 0.5, seed: 4, taper: [0.02, 0.02], tip: [1, 1] });
      stroke(g, [[14, 40], [8, 70], [20, 96]], { w: 3, color: PAL.inkPale, alpha: 0.5, dry: 0.6, seed: 5 });
      dots(g, 48, 104, { n: 9, rx: 30, ry: 4, color: PAL.mossDeep, seed: 6 });
    },
    drawOver(ctx) {
      if (owl.open < 0.05) return;
      // what can be seen of it in the dark of its hole
      ctx.save();
      ctx.globalAlpha *= owl.open;
      quickBlob(ctx, [[24, 44], [34, 26], [48, 34], [62, 26], [72, 44], [70, 84], [48, 96], [26, 84]], PAL.woodDark);
      quickBlob(ctx, [[32, 46], [48, 40], [64, 46], [62, 62], [48, 68], [34, 62]], PAL.clay);
      ctx.fillStyle = PAL.ochre;
      ctx.beginPath();
      ctx.moveTo(44, 62);
      ctx.lineTo(48, 72);
      ctx.lineTo(52, 62);
      ctx.fill();
      ctx.restore();
    },
  });
  owl.onClick = () => {
    owl.poke(s, 'chat');
    s.burst('leaf', owl.x, owl.y + 4, { n: 2, spread: 20, color: PAL.umber, scale: 0.7 });
  };
  f.owl = owl;

  // the mole, in its chamber
  const mole = s.spirit({
    name: 'mole',
    x: 1270,
    y: 990,
    w: 110,
    h: 70,
    stay: 4,
    voice: 'mole',
    eyes: { x: 76, y: 36, s: 0.55, gap: 0.1, color: PAL.paperLight, glint: PAL.ink },
    hit: { w: 130, h: 84, ay: 0.9 },
    paint(g) {
      wash(g, [[10, 62], [14, 36], [36, 20], [66, 18], [88, 30], [104, 46], [90, 60], [60, 66]], { color: PAL.inkSoft, alpha: 0.98, spread: 0.03, seed: 3, layers: 12 });
      wash(g, [[10, 62], [14, 36], [36, 20], [50, 40], [40, 62]], { color: PAL.ink, alpha: 0.5, spread: 0.08, seed: 4 });
      wash(g, ellipsePoly(102, 46, 6, 5, 8), { color: PAL.rouge, alpha: 0.97, spread: 0.04, seed: 5, layers: 8 });
      for (const [x, y] of [[84, 62], [40, 64]]) {
        wash(g, ellipsePoly(x, y, 11, 5, 8), { color: PAL.rouge, alpha: 0.92, spread: 0.05, seed: x, layers: 8 });
        for (const d of [-6, 0, 6]) line(g, [[x + d, y], [x + d + 3, y + 6]], { w: 1.4, color: PAL.paperLight, alpha: 0.9, seed: d });
      }
      stroke(g, [[14, 36], [36, 20], [66, 18], [88, 30], [104, 46]], { w: 2.4, color: PAL.inkPale, alpha: 0.5, dry: 0.5, seed: 6 });
    },
  });
  mole.onClick = async () => {
    mole.poke(s);
    if (!mole.dreamt) {
      mole.dreamt = true;
      await s.think(mole, ['hollow:worm'], { dur: 1.6, up: 70 });
      mole.dreamt = false;
    }
  };
  singerless(mole);
  f.mole = mole;

  // the worm, in its run
  const worm = s.actor({
    name: 'worm',
    x: 236,
    y: 944,
    z: 20,
    k: 0,
    hit: { w: 190, h: 60 },
    draw(ctx) {
      const t = s.t;
      const k = worm.k;
      const pts = [];
      const head = 60 + k * 70;
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const x = worm.x - 70 + u * (70 + head - 20 * Math.sin(k * Math.PI));
        pts.push([x, worm.y + 2 + Math.sin(u * 5 + t * (1 + k * 6)) * (2 + 5 * Math.sin(k * Math.PI)) + (x - worm.x) * 0.06]);
      }
      quickStroke(ctx, pts, { w: 11, color: PAL.rouge, alpha: 0.96, taper: [0.2, 0.15], tip: [0.5, 0.8] });
      quickStroke(ctx, pts.slice(6, 9), { w: 12.5, color: PAL.clay, alpha: 0.9, taper: [0.2, 0.2], tip: [0.9, 0.9] });
      const h = pts[10];
      if (k > 0.3) drawEyes(ctx, h[0] - 5, h[1] - 1, { s: 0.5, gap: 0.1, mood: 'surprised' });
    },
  });
  worm.onClick = async () => {
    if (worm.busy) return;
    worm.busy = true;
    s.voice('worm', 'surprised', { x: worm.x });
    await s.tween(worm, { k: 1 }, 0.5, ease.out);
    await s.wait(0.8);
    await s.tween(worm, { k: 0 }, 0.9, ease.io);
    worm.busy = false;
  };
  f.worm = worm;

  // the fallen log: knock on it
  s.actor({
    name: 'log',
    x: 640,
    y: 652,
    z: 5,
    hit: { w: 330, h: 44 },
    onClick: (sc, a, p) => {
      s.sfx('tap', { x: p.x });
      s.burst('dust', p.x, 640, { n: 4, spread: 16, color: PAL.mossDeep });
      beetle(s, p.x);
    },
  });

  // fiddleheads: ferns not yet unrolled, which unroll for a touch
  f.fiddles = [[916, 676, 1], [1560, 700, -1], [20, 690, 1]].map(([x, y, dir], i) => {
    const fd = s.actor({
      name: 'fiddle' + i,
      x,
      y,
      z: y - 20,
      curl: 1,
      hit: { w: 70, h: 110, ay: 1 },
      draw(ctx) {
        for (let j = 0; j < 2; j++) {
          const h = j ? 62 : 86;
          const c = clamp(fd.curl + j * 0.12);
          const pts = [];
          let a = -Math.PI / 2 + dir * (0.12 + j * 0.5);
          let px = fd.x + j * dir * 8;
          let py = fd.y;
          const n = 22;
          for (let q = 0; q <= n; q++) {
            const u = q / n;
            pts.push([px, py, 1 - u * 0.75]);
            a += dir * (0.02 + c * 0.62 * u * u * u * 1.6 + (1 - c) * 0.05 * u);
            const st = (h / n) * (1 - c * 0.45 * u);
            px += Math.cos(a) * st;
            py += Math.sin(a) * st;
            if (q > 4 && q % 2 === 0 && c < 0.9) {
              const len = 13 * (1 - u) * (1 - c);
              for (const sd of [-1, 1]) dab(ctx, px, py, { rot: a + sd * 1.2, len, w: len * 0.4, color: PAL.mossDeep, alpha: 0.9 });
            }
          }
          quickStroke(ctx, pts, { w: 5, color: j ? PAL.mossDeep : PAL.bambooGreen, alpha: 0.96, taper: [0, 0.4], tip: [1, 0.3] });
        }
      },
    });
    fd.onClick = async () => {
      if (fd.busy) return;
      fd.busy = true;
      s.sfx('creak', { x: fd.x, dur: 0.4, pitch: 3 });
      await s.tween(fd, { curl: 0 }, 0.9, ease.out);
      await s.wait(2.2);
      await s.tween(fd, { curl: 1 }, 1.4, ease.io);
      fd.busy = false;
    };
    return fd;
  });
}
function singerless() {}

registerIcon('hollow:worm', (c, t) => {
  c.strokeStyle = PAL.rouge;
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-26, 8);
  c.bezierCurveTo(-10, -18 + Math.sin(t * 5) * 4, 6, 26, 24, -4);
  c.stroke();
});

/** A beetle, disturbed, runs along the log and in at its hollow end. */
function beetle(s, x) {
  if (s.f.beetle) return;
  const b = s.actor({ x, y: 632, z: 660, draw: (ctx) => {
    const t = s.t;
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y - 4, 8, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(PAL.azurite, 0.8);
    ctx.beginPath();
    ctx.ellipse(b.x + 1, b.y - 5.4, 5, 2.4, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      const w = Math.sin(t * 50 + i) * 2;
      ctx.moveTo(b.x + i * 4, b.y - 3);
      ctx.lineTo(b.x + i * 5 + w, b.y + 1);
    }
    ctx.stroke();
  } });
  s.f.beetle = b;
  (async () => {
    await s.tween(b, { x: 462 }, Math.abs(x - 462) / 260 + 0.1, ease.in);
    await s.tween(b, { y: 652, alpha: 0 }, 0.15);
    s.remove(b);
    s.f.beetle = null;
  })();
}

// ------------------------------------------------------------------ building the hollow (both scenes do)

/**
 * Put the hollow on stage. o: night (scene 14), gap1, gap2, hogMoved, stairs (what act two left behind).
 * Everything made is in s.f: net, stump, web, ring[], cup, flag, elder, chant, tuft, puff, ink, hog, brackets[], owl, mole,
 * singers[] (every mushroom that can sing), atNode{} (who answers when a pulse reaches a node).
 */
function buildHollow(s, o = {}) {
  const f = s.f;
  Object.assign(f, { night: !!o.night, singers: [], atNode: {}, pulses: 0, gap1: !!o.gap1, gap2: !!o.gap2, hogMoved: !!o.hogMoved, stairs: !!o.stairs, joined: !!o.joined });
  s.setWalk({
    nodes: {
      off: [-110, 722, 1],
      path: [182, 720, 1],
      pool: [458, 716, 1],
      ring: [600, 716, 1],
      flag: [940, 716, 1],
      gap1: [1214, 716, 1],
      gap2: [1396, 716, 1],
      trunk: [1496, 716, 1],
    },
    edges: [
      ['off', 'path', { id: 'entry' }],
      ['path', 'pool'],
      ['pool', 'ring'],
      ['ring', 'flag'],
      ['flag', 'gap1'],
      ['gap1', 'gap2'],
      ['gap2', 'trunk', { id: 'pastHog', open: !!o.hogMoved }],
    ],
  });
  const net = s.add(new Mycelium(s, o));
  f.net = net;
  net.onNode = (id, w) => {
    const m = f.atNode[id];
    if (m && m !== w.from) m.sing({ soft: true });
    if (id[0] === 'k' && id !== 'k0' && id !== 'k7' && !w.weak) {
      const b = f.brackets[Number(id[1]) - 1];
      if (b.g > 0) b.sing({ soft: true });
      else b.pop();
      if (id === 'k6' && !f.stairs && f.onStairs) f.onStairs(s);
    }
  };
  makeStump(s);
  f.web = s.add(new Web(s, o));
  makeRing(s);
  makeFlag(s);
  makeElder(s);
  makeMushrooms(s);
  makeHedgehog(s, { moved: o.hogMoved });
  makeGap(s, 1, GAP1, !!o.gap1);
  makeGap(s, 2, GAP2, !!o.gap2);
  makeBrackets(s, !!o.stairs);
  makeCritters(s, o);
  return f;
}

/** A touch in the soil: the nearest thread carries a small pulse a little way. */
function touchSoil(s, x, y) {
  if (y < CUT(x) + 6 || x > 1600) return false;
  const net = s.f.net;
  const n = net.nearest(x, y);
  if (n && n.d < 48 && net.waves.length < 5) {
    net.wave({ edge: n.edge, pos: n.pos }, { weak: true, range: 280, speed: 250 });
    s.sfx('glint', { x });
  } else {
    s.burst('dust', x, y, { n: 4, spread: 8, color: PAL.clay, light: !!s.f.night });
    s.sfx('tick', { x });
  }
  return true;
}

/** Ting goes up the brackets, one hop to a stair, and each stair sings. */
async function climb(s) {
  const t = s.ting;
  for (let i = 0; i < STAIRS.length; i++) {
    const [x, y] = STAIRS[i];
    await t.hopTo(x, y, { h: 46, dur: 0.4 });
    s.f.brackets[i].sing();
  }
  await s.wait(0.25);
  await t.hopTo(1716, -130, { h: 60, dur: 0.5 });
}

// ------------------------------------------------------------------ the scene

/** Dust and spores in the shafts of light. */
function drawMotes(ctx, s) {
  const t = s.t;
  ctx.save();
  ctx.fillStyle = PAL.paperLight;
  for (let i = 0; i < 46; i++) {
    const sh = SHAFTS[i % 3];
    const u = (i * 0.137 + t * (0.012 + (i % 5) * 0.004)) % 1;
    const v = (i * 0.61803) % 1;
    const x = sh[0] + sh[1] * v + (sh[2] + sh[3] * v - sh[0] - sh[1] * v) * u + Math.sin(t * 0.7 + i) * 9;
    const y = 80 + u * 610;
    ctx.globalAlpha = (0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1))) * Math.sin(Math.PI * u);
    ctx.beginPath();
    ctx.arc(x, y, 1.1 + (i % 3) * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export default {
  id: 'hollow',
  act: 2,

  paint(P) {
    paintFar(P.far);
    paintMid(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    const f = buildHollow(s, {});
    f.needElder = true;

    // a pulse that reaches a break dies there
    f.net.onDie = (e, x, y, w) => {
      if (w.weak) return;
      s.burst('dust', x, y, { n: 5, spread: 6, color: e.perfect ? PAL.inkMist : PAL.clay });
      if (e.perfect) {
        if (e.id === 'cutA') {
          s.sfx('pure', { tone: 'gong', x: FLAG.x, dur: 0.4, vel: 0.5 });
          f.flag.pulse = 0.7;
        }
        return;
      }
      s.sfx('tick', { x });
      s.puff(e.dry.x, e.dry.y - 20, null, { dull: true, r: 16 });
      if (e.id === 'gap2' && !f.hogMoved) {
        f.hog.shiver = 1;
        f.seenHog = true;
      }
      if (e.id === 'gap1') f.seenGap = true;
    };
    f.afterElder = async (sc, r) => {
      f.needElder = false;
      const died = r.died.find((e) => e.dry);
      if (died && !f.stairs) {
        const who = died.id === 'gap2' && !f.hogMoved ? f.hog : f[died.id + 'Actor'];
        s.voice('elder', 'sad', { x: f.elder.x });
        await s.think(who, died.id === 'gap2' && !f.hogMoved ? ['zzz'] : ['rain'], { dur: 1.7 });
      }
    };
    f.onStairs = async () => {
      f.stairs = true;
      s.get('up').enabled = true;
      s.stinger('solve');
      s.ting.lookAt(1700, 300);
      s.ting.emote('joy').then(() => s.ting.lookAt(null));
      const jd = f.jackdaw;
      if (jd) {
        await s.wait(0.5);
        await jd.caw(s, 2);
        await jd.flyTo(s, STAIRS[5][0], STAIRS[5][1], { dur: 1.3, arc: 120 });
        await jd.caw(s, 1);
        await jd.flyTo(s, 1990, -60, { land: false, dur: 0.9, arc: 40 });
        s.remove(jd);
        f.jackdaw = null;
      }
    };
    f.goUp = async () => {
      if (!(await s.approach('trunk'))) return;
      await s.cut(async () => {
        await climb(s);
        s.exit('pine');
      });
    };
    s.actor({
      name: 'up',
      x: 1700,
      y: 80,
      z: 3,
      enabled: false,
      cursor: 'walk',
      hit: { w: 260, h: 240, ay: 0.3 },
      onClick: () => f.goUp(s),
    });
    // the great trunk answers a knock
    s.actor({
      name: 'trunk',
      x: 1790,
      y: 380,
      z: 2,
      hit: (px, py) => px > trunkL(py) + 6 && py < 740,
      onClick: (sc, a, p) => {
        s.sfx('tap', { x: p.x });
        s.burst('dust', p.x, p.y, { n: 3, spread: 10, color: PAL.umber });
      },
    });

    const jd = s.add(new Jackdaw({ x: ELDER.x + 22, y: ELDER.y - 340, dir: -1, carry: 'shard', z: 692 }));
    jd.onElder = true;
    jd.onClick = async () => {
      await jd.caw(s, 1);
      if (jd.onElder) {
        const nx = clamp(jd.x + (Math.random() < 0.5 ? -56 : 56), ELDER.x - 70, ELDER.x + 90);
        await jd.hopTo(s, nx, ELDER.y - 340 + Math.pow((nx - ELDER.x) / 172, 2) * 60);
        f.elder.wake(3);
        f.elder.lookAt(jd.x, jd.y - 200);
        s.clock.wait(1.5).then(() => f.elder.lookAt(null));
      }
      if (s.ting && !s.busy) s.think(s.ting, ['shard']);
    };
    f.jackdaw = jd;

    s.placeTing('off', { item: null });
    s.ambience({ birds: 0.35, leaves: 0.3, drips: 0.35 });
    s.space?.('forest');
    s.music({ mode: 'jue', mood: 'afternoon', density: 0.25 });
  },

  async enter(s) {
    const t = s.ting;
    const f = s.f;
    await t.goTo('path', { cancel: () => false });
    s.walk.setOpen('entry', false);
    await s.wait(0.3);
    await f.jackdaw.caw(s, 2);
    t.lookAt(f.jackdaw.x, f.jackdaw.y);
    await t.emote('startle');
    await s.think(t, ['jackdaw', 'shard']);
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    const t = s.ting;
    // the bowl watches the light go by under its feet
    if (!s.busy && !t.walking) {
      if (f.net.lead) {
        t.lookAt(f.net.lead.x, f.net.lead.y);
        f.watching = true;
      } else if (f.watching) {
        t.lookAt(null);
        f.watching = false;
      }
    }
    // the ring ducks as the bowl steps through it
    for (const m of f.ring) {
      const on = Math.abs(t.x - m.x) < 30 && t.walking;
      if (on && !m._on) {
        m.wake(1.5);
        m.bounce(0.8);
      }
      m._on = on;
    }
    // a drop from the web, now and then
    f.dripT = (f.dripT ?? 4) - dt;
    if (f.dripT < 0) {
      f.dripT = 5 + Math.random() * 6;
      const d = f.web.dew.find((q) => !q.gone && Math.abs(f.web.pt(q.a, q.r)[0] - POOL.x) < POOL.rx - 10 && Math.sin(q.a) > 0.3);
      if (d && !f.web.busy) f.web.fall(d, 0);
    }
  },

  drawFront(ctx, s) {
    drawMotes(ctx, s);
  },

  onGround(s, x, y) {
    return touchSoil(s, x, y);
  },

  async onRing(s, tone) {
    const f = s.f;
    const t = s.ting;
    // whoever is near stirs
    for (const m of f.singers) if (m.visible && Math.hypot(m.x - t.x, m.y - t.y) < 190) m.wake(2.5);
    if (!f.hogMoved && Math.abs(t.x - f.hog.x) < 300) {
      await f.hog.leave();
      f.hogMoved = true;
      s.walk.setOpen('pastHog', true);
      s.stinger('step');
      return;
    }
    if (!f.hogMoved) {
      f.hog.shiver = 0.6;
      return;
    }
    if (tone && Math.abs(t.x - f.elder.x) < 260 && !f.elderBusy) {
      // the Elder hums the bowl's note back, an octave under
      await s.wait(0.3);
      f.elder.wake(4);
      s.note('mushroom', tone, { octave: -1, x: f.elder.x, vel: 0.6 });
      s.puff(f.elder.x, f.elder.y - 380, tone, { r: 26 });
    }
  },

  hint(s) {
    const f = s.f;
    const t = s.ting;
    if (f.stairs) return ['cup', 'arrow', 'hollow:stairs'];
    if (f.needElder) return ['hollow:agaric', 'sparkle'];
    if (f.gap1 && !f.hogMoved) return ['ring', 'arrow', 'hollow:hog'];
    if (t.has('water')) return ['cupWater', 'arrow', 'hollow:crack'];
    return ['drop', 'arrow', 'cup'];
  },

  solve: [
    async (s) => {
      await s.until(() => !s.busy);
      await s.click('elder');
    },
    async (s) => s.click('pool'),
    async (s) => {
      await s.click('gap1');
      await s.until(() => s.f.gap1);
    },
    async (s) => s.click('elder'),
    async (s) => {
      await s.walkTo('gap2');
      await s.ring();
      await s.until(() => s.f.hogMoved);
    },
    async (s) => {
      await s.click('gap2');
      await s.until(() => s.f.gap2);
    },
    async (s) => {
      await s.click('elder');
      await s.until(() => s.f.stairs);
    },
    async (s) => s.click('up'),
  ],
};

/**
 * The hollow's parts, for scene 14 (the same hollow at night). Paint with paintFar(g, { circle: false }),
 * paintMid(g, { healed: true }), paintNear(g); put everything on stage with buildHollow(s, { night: true, gap1: true, ... }).
 */
export const HOLLOW = {
  FLOOR, SKY, POOL, WEB, RING, FLAG, ELDER, GAP1, GAP2, HOGBED, STAIRS, CUP, FAR_TRUNKS, SHAFTS, FOX,
  CUT, trunkL, ringPoint, farTrunkX, shaftPoly,
  paintFar, paintMid, paintNear, buildHollow, Mycelium, Web, Hedgehog, makeCobbles, touchSoil, touchSinger, singer, sneeze, climb, ringRun, solid,
};
