// Act one, scene three: THE STREAM. Late morning.
//
// The path from the garden's round gate comes down to a mountain stream and goes on up the far side. There is no bridge
// here (there is one, far down the valley, and it is perfect). An empty bowl floats.
//
//   1. Pluck a broad leaf from the butterbur: it stands in the bowl as a sail.
//   2. The wind is asleep, draped over the willow's bough. It dreams of dandelion fluff. Touch a dandelion clock: the
//      seeds drift up, tickle it, and it sneezes itself awake.
//   3. The wind blows wherever the wooden fish looks. Turn the fish (on its pole on the island) until it looks across.
//   4. Into the water, and over.
//
// Other ways into the water all end back on the near bank, and each is its own small ride:
//   an empty bowl, or a sail without wind: the current carries Ting round the eddy and the eddy puts it ashore;
//   wind from the far side: blown straight back up the bank;
//   wind up or down the stream: the eddy again, slower or much faster;
//   water in the bowl (from the rock pool): it sinks, and walks out along the bottom, bubbling.
//
// Who lives here: the wind, the wooden fish, the butterbur, two dandelions, three turtles who pose as stepping stones,
// two dragonflies, a kingfisher who is not as good at fishing as it thinks, the island, the boulder, a tadpole, reeds,
// the willow, six pebbles that mutter, and among the pebbles one perfect sphere they will not sit next to.
// Far down the valley the stream runs ruled straight for a stretch, under a perfect arc of a bridge.
// The jackdaw is bathing on the island, the shard beside it; it takes the shard across as soon as the bowl comes near.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, blot, dab, dots, line, smooth, quickStroke, quickBlob, ellipsePoly } from '../art/brush.js';
import { mountain, mist, rock, theCircle, birds, water } from '../art/landscape.js';
import { pine, tree, grass, fern, moss } from '../art/plants.js';
import { rng, TAU, clamp, lerp } from '../art/rng.js';
import { Actor, Sprite, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { registerBurst } from '../engine/fx.js';
import { registerItem } from '../cast/ting.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { PerfectThing, PERFECT, perfectPen, sphere } from '../cast/perfect.js';

const CIRCLE = { x: 1470, y: 128, r: 50 };
// the two shores, each from the bottom of the picture up and away to the left, where the stream goes
const NEAR_SHORE = [[826, 1140], [792, 1040], [764, 960], [744, 905], [700, 850], [620, 790], [500, 725], [380, 676], [250, 640], [120, 614], [-60, 600]];
const FAR_SHORE = [[1250, 1140], [1300, 1030], [1335, 950], [1345, 900], [1325, 820], [1240, 750], [1080, 694], [860, 650], [620, 622], [400, 604], [200, 594], [-60, 588]];
const WATER = [...NEAR_SHORE, ...FAR_SHORE.slice().reverse()];
// the middle of the stream with its width: the water runs along this, away from us
const CENTER = [[1030, 1150, 430], [1040, 1010, 500], [1045, 905, 590], [1000, 800, 520], [880, 720, 330], [700, 665, 150], [500, 634, 70], [300, 612, 30], [80, 598, 14]];
const ISLE = { x: 1082, y: 812 };
const VANE = { x: 1070, y: 546 }; // the top of the pole, where the fish turns
const EDDY = { x: 836, y: 788, r: 92 };
const HOP_IN = { x: 818, y: 922 };
const LAND = { x: 1392, y: 910 };
const BOUGH = [[214, 866], [232, 730], [280, 600], [364, 500], [470, 446], [580, 428], [660, 438]];
const BED = { x: 520, y: 420 }; // where the wind sleeps
const SPHERE = { x: 1596, y: 1000, r: 25 };
const REACH = { ax: 684, ay: 490, bx: 902, by: 469 }; // the ruled stretch, far off
const WINDC = mix(PAL.indigoPale, PAL.paperLight, 0.42);
const LEAFC = PAL.bambooGreen;

// The four ways the fish can look. x, y: the way the wind then blows on the picture. yaw: 0 looks right, PI left.
const DIRS = {
  L: { x: -1, y: 0, yaw: Math.PI, st: [1330, 336], k: 1 },
  F: { x: -0.5, y: 0.86, yaw: Math.PI / 2, st: [1210, 262], k: 0.72 },
  R: { x: 1, y: 0, yaw: 0, st: [318, 286], k: 1 },
  B: { x: 0.5, y: -0.86, yaw: -Math.PI / 2, st: [452, 986], k: 1.3 },
};
const ORDER = ['L', 'F', 'R', 'B'];

/** How big Ting is drawn at a height of the picture, out on the water. */
const sAt = (y) => clamp(0.62 + (y - 700) * 0.00177, 0.5, 1.05);

// ------------------------------------------------------------------ pictograms, particles, the sail

function leafPath(c, L, bill = 0) {
  // a broad leaf standing on its stalk at (0, 0); bill bellies it out like a sail (-1 .. 1)
  const k = L / 150;
  const b = bill * 26 * k;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-64 * k + b, -30 * k, -52 * k + b * 1.5, -120 * k, 6 * k - b * 0.4, -150 * k);
  c.bezierCurveTo(58 * k + b * 1.5, -112 * k, 50 * k + b, -34 * k, 0, 0);
}
function drawLeaf(c, L, bill = 0, color = LEAFC, veins = PAL.pine) {
  const k = L / 150;
  const b = bill * 26 * k;
  c.fillStyle = color;
  leafPath(c, L, bill);
  c.fill();
  c.strokeStyle = veins;
  c.lineWidth = Math.max(1, 2.2 * k);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 4 * k);
  c.quadraticCurveTo(-2 * k + b * 1.3, -80 * k, 6 * k - b * 0.4, -148 * k);
  for (const [y, l] of [[-40, 30], [-70, 34], [-100, 26]]) {
    const x = b * 1.1 * (-y / 100);
    c.moveTo(x, y * k);
    c.lineTo(x - l * k, (y - 16) * k);
    c.moveTo(x + k, y * k);
    c.lineTo(x + l * k, (y - 18) * k);
  }
  c.stroke();
}

registerItem('sail', {
  // the butterbur leaf standing in the bowl: it leans and fills with whatever wind there is
  draw(ctx, ting, t) {
    const f = ting.scene.f || {};
    const blow = clamp((f.lean || 0) * ting.dir, -1, 1);
    const flap = Math.sin(t * 13) * 0.03 * Math.abs(blow) + Math.sin(t * 1.3) * 0.05;
    ctx.save();
    ctx.translate(0, -90);
    ctx.rotate(flap + ting.slosh * 0.05 + blow * 0.2);
    drawLeaf(ctx, 150, blow);
    ctx.restore();
  },
});

registerBurst('bubble', { color: PAL.paperLight, a: 0.9, size: [2.5, 6], vy: [-110, -50], vx: [-16, 16], life: [0.5, 1.0], grow: 0.4, grav: -40, drag: 0.5 });

function fishShape(c, len) {
  // a carved wooden fish looking right, about `len` long, centred on (0, 0)
  const k = len / 150;
  c.beginPath();
  c.moveTo(74 * k, 0);
  c.bezierCurveTo(60 * k, -30 * k, 0, -34 * k, -42 * k, -8 * k);
  c.lineTo(-74 * k, -30 * k);
  c.lineTo(-64 * k, 0);
  c.lineTo(-74 * k, 30 * k);
  c.lineTo(-42 * k, 8 * k);
  c.bezierCurveTo(0, 34 * k, 60 * k, 30 * k, 74 * k, 0);
  c.closePath();
}
registerIcon('vane', (c) => {
  c.strokeStyle = PAL.woodDark;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 30);
  c.lineTo(0, -2);
  c.stroke();
  c.save();
  c.translate(0, -8);
  c.fillStyle = PAL.wood;
  fishShape(c, 58);
  c.fill();
  c.strokeStyle = PAL.ink;
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(16, -3, 2.6, 0, TAU);
  c.fill();
  c.restore();
});
registerIcon('dandelion', (c, t = 0) => {
  c.strokeStyle = PAL.mossDeep;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-4, 30);
  c.quadraticCurveTo(-8, 10, -2, -4);
  c.stroke();
  c.strokeStyle = PAL.inkMid;
  c.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    c.beginPath();
    c.moveTo(-2, -6);
    c.lineTo(-2 + Math.cos(a) * 17, -6 + Math.sin(a) * 17);
    c.stroke();
  }
  c.fillStyle = PAL.paperLight;
  c.strokeStyle = PAL.inkSoft;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    c.beginPath();
    c.arc(-2 + Math.cos(a) * 18, -6 + Math.sin(a) * 18, 2.6, 0, TAU);
    c.fill();
    c.stroke();
  }
  // one seed sailing off
  const k = (t * 0.6) % 1;
  c.beginPath();
  c.arc(18 + k * 10, -20 - k * 8, 2.4, 0, TAU);
  c.fill();
  c.stroke();
});
registerIcon('sail', (c) => {
  c.save();
  c.translate(0, 8);
  c.scale(0.78, 0.78);
  c.save();
  c.translate(-2, -8);
  c.scale(0.3, 0.3);
  drawLeaf(c, 150, 0.7);
  c.restore();
  // the bowl, small
  c.fillStyle = PAL.glaze;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-24, -8);
  c.bezierCurveTo(-23, 12, -12, 20, -9, 21);
  c.lineTo(9, 21);
  c.bezierCurveTo(12, 20, 23, 12, 24, -8);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = PAL.cobalt;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-20, 2);
  c.quadraticCurveTo(0, 8, 20, 2);
  c.stroke();
  c.restore();
  // water
  c.strokeStyle = PAL.water;
  c.lineWidth = 3.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-30, 27);
  c.quadraticCurveTo(-20, 21, -10, 27);
  c.quadraticCurveTo(0, 33, 10, 27);
  c.quadraticCurveTo(20, 21, 30, 27);
  c.stroke();
});

// ------------------------------------------------------------------ painting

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

function paintFar(g) {
  theCircle(g, CIRCLE.x, CIRCLE.y, CIRCLE.r, { sky: 0.7, seed: 6 });
  mountain(g, { peaks: [[1530, 372, 330], [1170, 200, 230]], baseY: 600, color: PAL.indigoPale, alpha: 0.5, seed: 21, texture: 0.25, shade: 0.3 });
  mountain(g, { peaks: [[1930, 350, 300]], baseY: 610, color: PAL.indigo, alpha: 0.4, seed: 9, texture: 0.4, trees: 0.6 });
  mountain(g, { peaks: [[130, 160, 300], [560, 96, 280]], baseY: 512, color: PAL.indigoPale, alpha: 0.3, seed: 14, texture: 0.15, shade: 0.2, steep: 1.2 });
  mist(g, { x: 820, y: 516, w: 2300, h: 80, seed: 4, alpha: 0.9 });
  birds(g, 930, 214, 4, { seed: 8, size: 8 });
  // the valley floor, far down: pale fields either side of the stream
  wash(g, [[-60, 540], [400, 520], [900, 478], [1320, 470], [1320, 560], [-60, 590]], { color: PAL.moss, alpha: 0.15, spread: 0.05, seed: 3, grain: 0.4 });
  wash(g, [[300, 528], [620, 506], [760, 520], [420, 552]], { color: PAL.ochre, alpha: 0.1, spread: 0.1, seed: 4 });
  // the stream down there: a pale thread that wanders, then for a stretch does not
  const { ax, ay, bx, by } = REACH;
  stroke(g, [[-60, 568], [160, 560], [380, 548], [520, 526], [620, 504], [ax, ay]], { w: 8, color: PAL.waterPale, alpha: 0.85, taper: [0, 0.3], tip: [1, 0.7], seed: 5, wobble: 0.9, core: 0, grain: 0.2 });
  stroke(g, [[bx, by], [980, 462], [1060, 465], [1150, 456], [1250, 460]], { w: 5, color: PAL.waterPale, alpha: 0.7, taper: [0, 0.6], tip: [1, 0.1], seed: 6, wobble: 0.9, core: 0, grain: 0.2 });
  line(g, [[-60, 573], [160, 565], [380, 553], [520, 531], [620, 509], [ax - 6, ay + 4]], { w: 1.2, color: PAL.indigoPale, alpha: 0.6, seed: 7 });
  // ruled: two hairlines and a flat pale fill, and over it a perfect arc of a bridge (its reflection closes the circle)
  g.save();
  perfectPen(g);
  g.beginPath();
  g.moveTo(ax, ay - 5);
  g.lineTo(bx, by - 4);
  g.lineTo(bx, by + 4);
  g.lineTo(ax, ay + 5);
  g.closePath();
  g.fill();
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(ax, ay - 5);
  g.lineTo(bx, by - 4);
  g.moveTo(ax, ay + 5);
  g.lineTo(bx, by + 4);
  g.stroke();
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  g.translate(mx, my);
  g.rotate(Math.atan2(by - ay, bx - ax));
  g.strokeStyle = rgba(PERFECT.line, 0.45);
  g.beginPath();
  g.arc(0, 0, 21, 0, Math.PI);
  g.stroke();
  g.fillStyle = PERFECT.fill;
  g.strokeStyle = PERFECT.line;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, 0, 23, Math.PI, TAU);
  g.arc(0, 0, 19, TAU, Math.PI, true);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  // what grows beside it leans away
  const R = rng(77);
  for (const [tx, ty, ln] of [[660, 484, -0.5], [644, 494, -0.35], [720, 472, -0.3], [872, 458, 0.35], [932, 458, 0.5], [950, 474, 0.4], [770, 500, -0.2], [826, 494, 0.3]]) {
    const h = R.r(9, 15);
    line(g, [[tx, ty], [tx + ln * h * 0.5, ty - h * 0.6], [tx + ln * h, ty - h]], { w: 1.6, color: PAL.inkSoft, alpha: 0.6, seed: tx });
    dots(g, tx + ln * h, ty - h - 2, { n: 5, rx: 6, ry: 4, size: [1.4, 2.8], color: PAL.inkSoft, alpha: [0.3, 0.6], seed: tx });
  }
  for (const [tx, ty] of [[250, 546], [330, 536], [480, 520], [1100, 452], [1180, 470]]) dots(g, tx, ty, { n: 6, rx: 12, ry: 5, size: [1.6, 3.2], color: PAL.indigo, alpha: [0.2, 0.45], seed: tx });
  mist(g, { x: 560, y: 584, w: 1500, h: 34, seed: 12, alpha: 0.7 });
}

function paintLand(g) {
  const R = rng(311);
  // ---- the far bank: a long low shore on the left, a hill going up on the right
  const hill = [[-60, 576], [300, 582], [700, 596], [1000, 594], [1200, 572], [1400, 536], [1600, 492], [1800, 450], [1990, 420]];
  const farLand = [...hill, [1990, 1140], ...FAR_SHORE];
  wash(g, farLand, { color: '#c3c198', alpha: 0.5, spread: 0.008, layers: 12, seed: 2, grain: 0.4 });
  wash(g, [[1180, 600], [1400, 560], [1640, 512], [1990, 440], [1990, 760], [1500, 760], [1280, 700]], { color: PAL.moss, alpha: 0.26, spread: 0.07, seed: 3, grain: 0.5 });
  wash(g, [[1345, 900], [1325, 820], [1250, 756], [1500, 800], [1990, 790], [1990, 1140], [1250, 1140], [1300, 1030]], { color: '#b9b98a', alpha: 0.42, spread: 0.02, seed: 4, grain: 0.4 });
  wash(g, [[1500, 1010], [1990, 980], [1990, 1140], [1420, 1140]], { color: PAL.mossDeep, alpha: 0.2, spread: 0.08, seed: 5, grain: 0.5 });
  stroke(g, hill.slice(3), { w: 3.4, color: PAL.inkSoft, alpha: 0.5, dry: 0.6, seed: 6, wobble: 0.9, taper: [0.2, 0.1] });
  for (let i = 0; i < 16; i++) {
    const x = R.r(1120, 1960);
    const y = 594 - (x - 1000) * 0.178 + R.r(-4, 3);
    grass(g, x, y, { n: R.i(3, 5), h: R.r(10, 20), seed: i + 60, alpha: 0.5, color: PAL.inkSoft });
  }
  tree(g, 1310, 566, 150, { seed: 12, alpha: 0.4, density: 0.8 });
  tree(g, 1238, 574, 96, { seed: 15, alpha: 0.3, density: 0.7 });
  pine(g, 1872, 452, 250, { seed: 4, alpha: 0.5, lean: -0.25, crooked: 1.4, spread: 0.5 });
  mist(g, { x: 1500, y: 640, w: 900, h: 70, seed: 15, alpha: 0.5 });
  // the path on the far side, up and out to the right
  wash(g, [[1352, 892], [1500, 884], [1640, 880], [1740, 852], [1850, 812], [1990, 760], [1990, 830], [1880, 870], [1760, 908], [1640, 938], [1480, 944], [1350, 938]], { color: PAL.paperLight, alpha: 0.5, spread: 0.08, seed: 7, grain: 0.4 });
  // ---- the water: mostly bare paper, a breath of colour, darker under the far bank
  water(g, WATER, { color: PAL.waterPale, alpha: 0.36, seed: 5, lines: 0 });
  wash(g, [[1345, 900], [1325, 820], [1240, 750], [1080, 694], [860, 650], [620, 622], [400, 604], [400, 616], [620, 640], [850, 676], [1050, 730], [1190, 800], [1250, 900], [1240, 1140], [1250, 1140], [1300, 1030], [1335, 950]], { color: PAL.water, alpha: 0.24, spread: 0.02, seed: 8, grain: 0.3 });
  wash(g, [[826, 1140], [792, 1040], [764, 960], [760, 940], [860, 990], [900, 1140]], { color: PAL.water, alpha: 0.16, spread: 0.06, seed: 9 });
  // ---- the near bank
  const nearLand = [...NEAR_SHORE, [-60, 1140]];
  wash(g, nearLand, { color: '#b9b98a', alpha: 0.55, spread: 0.008, layers: 12, seed: 10, grain: 0.35 });
  wash(g, [[-60, 700], [240, 690], [520, 760], [700, 860], [740, 905], [-60, 880]], { color: PAL.moss, alpha: 0.34, spread: 0.06, seed: 11, grain: 0.5 });
  wash(g, [[-60, 990], [400, 1000], [780, 1010], [826, 1140], [-60, 1140]], { color: PAL.mossDeep, alpha: 0.28, spread: 0.07, seed: 12, grain: 0.5, fade: { from: [0, 980], to: [0, 1130], a0: 0.4, a1: 1 } });
  // the path from the gate down to the water
  wash(g, [[-60, 884], [200, 880], [480, 886], [690, 884], [744, 905], [762, 956], [600, 966], [300, 956], [-60, 960]], { color: PAL.paperLight, alpha: 0.5, spread: 0.08, seed: 13, grain: 0.4 });
  // the edges of the water: heavy and near at the ford, thin and pale far up
  stroke(g, NEAR_SHORE.slice(0, 6), { w: 6, dry: 0.5, alpha: 0.8, seed: 14, wobble: 0.9, taper: [0.02, 0.2] });
  stroke(g, NEAR_SHORE.slice(5), { w: 3, dry: 0.6, alpha: 0.5, seed: 15, wobble: 0.9, taper: [0.1, 0.5], color: PAL.inkSoft });
  stroke(g, FAR_SHORE.slice(0, 6), { w: 6, dry: 0.5, alpha: 0.8, seed: 16, wobble: 0.9, taper: [0.02, 0.2] });
  stroke(g, FAR_SHORE.slice(5), { w: 3, dry: 0.6, alpha: 0.5, seed: 17, wobble: 0.9, taper: [0.1, 0.5], color: PAL.inkSoft });
  // gravel where the path meets the water, on both sides
  dots(g, 720, 932, { n: 36, rx: 60, ry: 30, size: [1.6, 4.4], color: PAL.inkMid, alpha: [0.25, 0.6], seed: 18 });
  dots(g, 1390, 936, { n: 40, rx: 70, ry: 34, size: [1.6, 4.6], color: PAL.inkMid, alpha: [0.25, 0.6], seed: 19 });
  dots(g, 1560, 990, { n: 46, rx: 170, ry: 50, size: [1.4, 3.6], color: PAL.inkMid, alpha: [0.2, 0.5], seed: 20 });
  for (let i = 0; i < 10; i++) dots(g, R.r(60, 700), R.r(960, 1070), { n: 10, rx: 70, ry: 14, color: PAL.mossDeep, alpha: [0.2, 0.55], seed: i + 40 });
  for (let i = 0; i < 5; i++) dots(g, R.r(1400, 1900), R.r(1030, 1090), { n: 10, rx: 70, ry: 14, color: PAL.mossDeep, alpha: [0.2, 0.5], seed: i + 80 });
  moss(g, 330, 1030, 280, { h: 36, seed: 6 });
  moss(g, 1790, 1046, 230, { h: 30, seed: 7 });
  // a few flowers in the grass
  for (const [fx, fy] of [[64, 870], [398, 862], [618, 846], [150, 1004], [1486, 866], [1700, 960], [1866, 902]]) {
    grass(g, fx, fy + 6, { n: 4, h: 16, seed: fx, alpha: 0.7 });
    dots(g, fx, fy - 8, { n: 3, rx: 7, ry: 4, size: [2.4, 3.6], color: PAL.gamboge, alpha: [0.8, 1], seed: fx });
  }
  for (let i = 0; i < 12; i++) {
    const u = R.f();
    const x = lerp(140, 680, u);
    const y = lerp(650, 835, u * u) + R.r(-6, 30);
    grass(g, x, y, { n: R.i(3, 5), h: R.r(10, 22) * (0.6 + u * 0.6), seed: i + 20, alpha: 0.55 });
  }
}

function paintGate(g) {
  // the garden wall and its round gate, at the left edge: where we came from
  const wall = [[-60, 596], [112, 610], [112, 858], [-60, 872]];
  solid(g, wall, '#efe7d2');
  wash(g, wall, { color: '#e2d6ba', alpha: 0.5, spread: 0.006, layers: 10, seed: 5, grain: 0.6 });
  wash(g, [[-60, 780], [112, 776], [112, 858], [-60, 872]], { color: PAL.inkPale, alpha: 0.3, spread: 0.05, seed: 6, fade: { from: [0, 866], to: [0, 770], a0: 1, a1: 0 } });
  // the gate: we see its right half, and through it the garden's green and the snail that moved aside
  g.save();
  g.beginPath();
  g.arc(-8, 744, 92, 0, TAU);
  g.clip();
  g.fillStyle = PAL.paper;
  g.fillRect(-110, 640, 220, 220);
  wash(g, [[-110, 760], [100, 756], [100, 850], [-110, 850]], { color: PAL.moss, alpha: 0.4, spread: 0.05, seed: 7 });
  wash(g, ellipsePoly(-58, 772, 66, 64, 14), { color: PAL.clay, alpha: 0.95, spread: 0.03, seed: 8, grain: 0.4 });
  const sp = [];
  for (let a = 0; a < TAU * 2.2; a += 0.25) sp.push([-56 + Math.cos(a + 1) * (4 + a * 4.4), 772 + Math.sin(a + 1) * (4 + a * 4.4)]);
  stroke(g, sp, { w: 5, color: PAL.umber, alpha: 0.9, dry: 0.4, seed: 9, taper: [0.05, 0.1], tip: [0.4, 0.9] });
  g.restore();
  const ring = [];
  for (let a = -1.5; a <= 1.5; a += 0.15) ring.push([-8 + Math.cos(a) * 97, 744 + Math.sin(a) * 97]);
  stroke(g, ring, { w: 14, color: PAL.inkMid, alpha: 0.8, dry: 0.3, taper: [0.02, 0.02], tip: [0.9, 0.9], seed: 11, wobble: 0.6 });
  // coping and the end of the wall
  stroke(g, [[-60, 590], [30, 598], [118, 606]], { w: 24, color: PAL.inkSoft, alpha: 0.92, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 13, wobble: 0.4 });
  for (let x = -40; x < 118; x += 22) line(g, [[x - 8, 616 + x * 0.08], [x, 623 + x * 0.08], [x + 8, 616 + x * 0.08]], { w: 2, alpha: 0.7, seed: x + 100 });
  stroke(g, [[114, 604], [116, 730], [113, 860]], { w: 7, color: PAL.inkSoft, alpha: 0.8, dry: 0.4, seed: 14, taper: [0, 0], tip: [1, 1] });
  dots(g, 30, 584, { n: 12, rx: 70, ry: 5, color: PAL.mossDeep, seed: 3 });
  // the snail's silver trail runs out through the gate a little way
  stroke(g, [[20, 852], [70, 868], [128, 884], [170, 890]], { w: 8, color: PAL.paperLight, alpha: 0.7, seed: 15, taper: [0.1, 0.6], core: 0, grain: 0.1 });
}

function paintWillow(g) {
  // an old willow leaning out toward the water. Its hanging twigs are alive (see Willow), the wood is painted here.
  const wd = (pts, w, seed, o = {}) => stroke(g, pts, { w, color: PAL.inkWarm, alpha: 0.92, dry: 0.42, taper: [0, 0.25], tip: [1, 0.3], wobble: 1, seed, grain: 0.5, ...o });
  wd(BOUGH.map((p, i) => [p[0], p[1], 1 - i * 0.12]), 46, 3);
  wd([[280, 600, 1], [258, 480, 0.8], [292, 384, 0.6], [368, 330, 0.35]], 22, 4);
  wd([[364, 500, 1], [414, 408, 0.8], [492, 340, 0.55], [596, 312, 0.3]], 20, 5);
  wd([[258, 480, 1], [204, 400, 0.7], [170, 340, 0.4]], 13, 6);
  wd([[214, 866], [170, 872], [132, 886]], 16, 7, { taper: [0, 0.7] });
  wd([[214, 866], [262, 874], [300, 890]], 16, 8, { taper: [0, 0.7] });
  // bark, a hollow, moss on the weather side
  const R = rng(91);
  for (let i = 0; i < 22; i++) {
    const t = R.r(0.02, 0.5);
    const k = Math.floor(t * 6);
    const p = BOUGH[k];
    const q = BOUGH[k + 1];
    const f = t * 6 - k;
    const px = p[0] + (q[0] - p[0]) * f + R.r(-13, 13);
    const py = p[1] + (q[1] - p[1]) * f;
    line(g, [[px - 4, py - 4], [px + 1, py + 3], [px + 5, py - 3]], { w: 1.6, color: PAL.paperDark, alpha: 0.5, seed: i });
  }
  wash(g, ellipsePoly(238, 700, 9, 15, 10, 0.15), { color: PAL.ink, alpha: 0.85, spread: 0.06, seed: 9 });
  dots(g, 226, 760, { n: 18, rx: 16, ry: 60, size: [1.6, 3.6], color: PAL.mossDeep, alpha: [0.4, 0.8], seed: 4, flat: false });
  dots(g, 420, 462, { n: 12, rx: 50, ry: 6, color: PAL.mossDeep, seed: 5 });
  grass(g, 180, 872, { n: 6, h: 24, seed: 3 });
  grass(g, 268, 884, { n: 5, h: 20, seed: 4 });
}

function paintIsleWater(g) {
  // the pole of the weathervane, and the water parting round the island and round the kingfisher's snag
  stroke(g, [[VANE.x + 2, ISLE.y - 48], [VANE.x + 3, 660], [VANE.x, VANE.y + 4]], { w: 9, color: PAL.woodDark, alpha: 0.95, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 4, wobble: 0.3 });
  stroke(g, [[VANE.x - 12, ISLE.y - 86], [VANE.x + 2, ISLE.y - 96], [VANE.x + 16, ISLE.y - 86]], { w: 4, color: PAL.umber, alpha: 0.9, seed: 5 });
  for (const [x, y, w] of [[ISLE.x - 20, ISLE.y + 10, 150], [ISLE.x + 30, ISLE.y + 18, 110], [1326, 896, 36]]) {
    line(g, [[x - w, y - 3], [x - w * 0.3, y + 3], [x + w * 0.4, y + 4], [x + w, y - 2]], { w: 1.8, color: '#ffffff', alpha: 0.8, seed: x, jitter: 0 });
    line(g, [[x - w * 0.8, y + 8], [x, y + 12], [x + w * 0.8, y + 7]], { w: 1.4, color: mix(PAL.water, PAL.ink, 0.3), alpha: 0.5, seed: x + 1, jitter: 0 });
  }
  // the snag the kingfisher fishes from, leaning out from the far bank
  stroke(g, [[1356, 890], [1330, 820], [1294, 752], [1262, 712], [1246, 704]], { w: 11, color: PAL.inkWarm, alpha: 0.92, dry: 0.45, taper: [0, 0.4], tip: [1, 0.3], seed: 6, wobble: 0.9 });
  stroke(g, [[1310, 780], [1336, 746], [1350, 716]], { w: 5, color: PAL.inkWarm, alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: 7 });
  grass(g, 1366, 892, { n: 6, h: 26, seed: 8 });
  // far-bank furniture: a second rock, a fern, a thin tree by the path
  fern(g, 1760, 850, { seed: 2, h: 50 });
  fern(g, 1470, 864, { seed: 6, h: 40 });
  tree(g, 1948, 800, 330, { seed: 21, alpha: 0.7, lean: -0.12, density: 1.1 });
}

function paintNear(g) {
  // close to the eye: a mossed rock and blades of iris at the lower left, fern and grass at the lower right
  const R = rng(515);
  rock(g, 70, 1130, 330, 120, { color: PAL.inkSoft, alpha: 0.95, seed: 7, moss: 1 });
  for (let i = 0; i < 9; i++) {
    const x = 210 + i * 17 + R.r(-6, 6);
    const lean = R.r(-0.3, 0.5);
    const h = R.r(120, 230);
    quickStroke(g, [[x, 1130], [x + lean * h * 0.3, 1130 - h * 0.6], [x + lean * h, 1130 - h]], { w: R.r(9, 15), color: PAL.pine, alpha: R.r(0.85, 1), taper: [0.02, 0.7], tip: [0.8, 0.02] });
  }
  fern(g, 1872, 1128, { seed: 5, h: 200, n: 6, color: PAL.pine, alpha: 0.95 });
  grass(g, 1706, 1112, { n: 9, h: 110, seed: 4, color: PAL.pine, alpha: 0.9 });
  grass(g, 1250, 1122, { n: 6, h: 60, seed: 9, color: PAL.pine, alpha: 0.85 });
}

// ------------------------------------------------------------------ the water: current, eddy, things adrift

function makePath(pts, step = 8) {
  const P = smooth(pts, step);
  const len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = len[len.length - 1];
  return {
    total,
    at(k) {
      const d = clamp(k, 0, 1) * total;
      let i = 1;
      while (i < P.length - 1 && len[i] < d) i++;
      const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
      const a = P[i - 1];
      const b = P[i];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, b[0] - a[0], b[1] - a[1]];
    },
  };
}

class Flow extends Actor {
  constructor(sc) {
    super({ name: 'flow', z: 2 });
    this.sc = sc;
    this.path = makePath(CENTER, 10);
    const R = rng(606);
    this.streaks = [];
    for (let i = 0; i < 26; i++) this.streaks.push({ u: R.r(0.1, 0.9), v: R.f(), sp: R.r(0.7, 1.3), len: R.r(0.018, 0.04), pale: R.chance(0.6) });
    this.drift = [];
    for (let i = 0; i < 3; i++) this.drift.push({ u: R.r(0.25, 0.75), v: R.f(), sp: R.r(0.8, 1.1), rot: R.r(TAU), col: i === 1 ? PAL.ochre : PAL.bambooGreen });
  }
  place(u, v) {
    const p = this.path.at(v);
    const d = Math.hypot(p[3], p[4]) || 1;
    return [p[0] + (-p[4] / d) * p[2] * (u - 0.5) * 0.8, p[1] + (p[3] / d) * p[2] * (u - 0.5) * 0.25, p[2]];
  }
  update(dt) {
    for (const k of this.streaks) {
      k.v += (dt * k.sp * 0.085) / (0.35 + k.v * 1.3);
      if (k.v > 1) k.v = 0;
    }
    for (const k of this.drift) {
      k.v += (dt * k.sp * 0.07) / (0.35 + k.v * 1.3);
      k.rot += dt * 0.6;
      if (k.v > 0.97) k.v = 0;
    }
  }
  draw(ctx) {
    const t = this.sc.t;
    ctx.save();
    ctx.lineCap = 'round';
    for (const k of this.streaks) {
      const a = this.place(k.u, k.v);
      const b = this.place(k.u, Math.min(1, k.v + k.len));
      const far = clamp(a[2] / 500, 0.08, 1);
      const fade = Math.sin(Math.PI * clamp(k.v * 1.04)) * (0.25 + 0.75 * far);
      ctx.globalAlpha = fade * (k.pale ? 0.85 : 0.4);
      ctx.strokeStyle = k.pale ? '#ffffff' : mix(PAL.water, PAL.ink, 0.25);
      ctx.lineWidth = 0.8 + 1.5 * far;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) / 2 + Math.sin(t * 2 + k.u * 30) * 3 * far, (a[1] + b[1]) / 2, b[0], b[1]);
      ctx.stroke();
    }
    // leaves riding the current: they show which way it goes
    for (const k of this.drift) {
      const a = this.place(k.u, k.v);
      const far = clamp(a[2] / 500, 0.1, 1);
      ctx.globalAlpha = 0.9 * Math.sin(Math.PI * clamp(k.v * 1.03));
      ctx.fillStyle = k.col;
      ctx.beginPath();
      ctx.ellipse(a[0], a[1], 11 * far, 4.2 * far, k.rot, 0, TAU);
      ctx.fill();
    }
    // the eddy: three brushed arms going round
    ctx.globalAlpha = 1;
    const spin = this.sc.f.eddySpin || 1;
    for (let arm = 0; arm < 3; arm++) {
      const pts = [];
      for (let th = 0.2; th <= 3.3; th += 0.3) {
        const r = 12 + th * 25;
        const a = th - t * 1.1 * spin + arm * 2.094;
        pts.push([EDDY.x + Math.cos(a) * r, EDDY.y + Math.sin(a) * r * 0.34]);
      }
      quickStroke(ctx, pts, { w: 3.2, color: arm === 1 ? mix(PAL.water, PAL.ink, 0.2) : '#ffffff', alpha: arm === 1 ? 0.45 : 0.8, taper: [0.2, 0.5], tip: [0.3, 0.05] });
    }
    ctx.restore();
  }
}

/** While Ting is in the water it is drawn by this: cut off at the waterline, with rings round it and its legs kicking below. */
class Floater extends Actor {
  constructor(sc) {
    super({ name: 'floater' });
    this.sc = sc;
  }
  get depth() {
    return this.sc.ting ? this.sc.ting.y + 0.5 : 0;
  }
  draw(ctx, s) {
    const f = s.f.float;
    const t = s.ting;
    if (!f || !t) return;
    const k = t.s;
    const wl = t.y - 31 * k;
    const tt = s.t;
    const bob = Math.sin(tt * 2.3) * 2.4 * k * (f.bob ?? 1);
    ctx.save();
    if (f.under > 0) {
      // sunk: a pale ghost under the surface
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.translate(Math.sin(tt * 5) * 2, 20 * k);
      t.visible = true;
      t.draw(ctx, s);
      t.visible = false;
      ctx.restore();
    } else {
      // the legs, seen through the water
      ctx.save();
      ctx.globalAlpha = 0.28;
      for (const side of [-1, 1]) {
        const ph = tt * (f.kick ?? 7) + (side > 0 ? 0 : Math.PI);
        const hx = t.x + side * 9 * k * t.dir;
        const tuck = f.tuck ?? 0;
        const kx = hx + (Math.sin(ph) * 9 * (1 - tuck) + 3) * k * t.dir;
        const ky = wl + (12 - tuck * 6) * k;
        const fx = hx + (Math.sin(ph - 0.9) * 14 * (1 - tuck) - 4 * tuck) * k * t.dir;
        const fy = wl + (24 - tuck * 14 + Math.cos(ph) * 3) * k;
        quickStroke(ctx, [[hx, wl + 2], [kx, ky], [fx, fy]], { w: 3.4 * k, taper: [0.1, 0.1], tip: [0.8, 0.7], step: 3 });
      }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(t.x - 400, wl - 700, 800, 700);
      ctx.clip();
      ctx.translate(0, bob + (f.sink || 0) * 96 * k);
      t.visible = true;
      t.draw(ctx, s);
      t.visible = false;
      ctx.restore();
    }
    // rings on the water round the hull
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const p = (tt * 0.6 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - p) * (f.under > 0 ? 0.5 : 0.85);
      ctx.strokeStyle = i ? mix(PAL.water, PAL.ink, 0.25) : '#ffffff';
      ctx.lineWidth = 2 * k;
      ctx.beginPath();
      ctx.ellipse(t.x, wl + 2, (50 + p * 34) * k, (9 + p * 7) * k, 0, f.under > 0 ? 0 : Math.PI * 0.04, f.under > 0 ? TAU : Math.PI * 0.96);
      ctx.stroke();
    }
    if (f.wake > 0) {
      // under sail: a bow wave and a wake
      ctx.globalAlpha = 0.8 * f.wake;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(t.x + 56 * t.dir, wl + 2);
        ctx.quadraticCurveTo(t.x - 20 * t.dir, wl + 2 + sgn * 9, t.x - (120 + Math.sin(tt * 6) * 10) * t.dir, wl + 2 + sgn * 20);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

async function arcHop(s, x, y, o = {}) {
  const t = s.ting;
  const { h = 70, dur = 0.46 } = o;
  const x0 = t.x;
  const y0 = t.y;
  const s0 = t.s;
  const s1 = o.s ?? sAt(y);
  t.halt();
  t.face(x);
  t._qv += 3;
  await s.wait(0.12);
  s.sfx('hop', { x: t.x });
  await s.run(dur, (k) => {
    t.x = x0 + (x - x0) * k;
    t.y = y0 + (y - y0) * k;
    t.s = s0 + (s1 - s0) * k;
    t.lift = Math.sin(Math.PI * k) * h;
  });
  t.lift = 0;
}

function splash(s, x, y, big = 1) {
  s.sfx(big > 0.8 ? 'plop' : 'drip', { x });
  s.burst('drop', x, y, { n: Math.round(12 * big), spread: 24 * big });
  s.ripple(x, y, { r0: 16, r1: 110 * big, squash: 0.3, dur: 0.9, color: PAL.paperLight, width: 3 });
  s.ripple(x, y, { r0: 8, r1: 70 * big, squash: 0.3, dur: 0.7, color: mix(PAL.water, PAL.ink, 0.2), width: 1.6 });
}

/** Ting comes ashore from the water onto a node of the walk net. */
async function ashore(s, node, o = {}) {
  const t = s.ting;
  const n = s.walk.node(node);
  s.f.float.tuck = 1;
  await arcHop(s, n.x, n.y, { h: o.h ?? 60, s: n.s, dur: o.dur ?? 0.42 });
  s.f.float = null;
  t.visible = true;
  t.lean = 0;
  t.place(s.walk.at(node));
  t.bounce(1.2);
  s.sfx('tok', { x: t.x });
  s.burst('drop', t.x, t.y - 30, { n: 8, spread: 26 });
}

async function hopIn(s) {
  const t = s.ting;
  s.f.inWater = true;
  await arcHop(s, HOP_IN.x, HOP_IN.y, { h: 74, dur: 0.5, s: 1 });
  s.f.float = { sink: 0.5, bob: 1, tuck: 0, kick: 7, wake: 0, under: 0 };
  t.visible = false;
  splash(s, t.x, t.y - 28);
  for (const tu of s.f.turtles) tu.peek(2.5);
}

/** The jackdaw has seen enough of the bowl coming near: it takes the shard across. */
function jackdawFlees(s) {
  const jd = s.f.jackdaw;
  if (s.f.jdFled) return;
  s.f.jdFled = true;
  (async () => {
    s.f.shardOnRock.visible = false;
    jd.carry = 'shard';
    s.burst('glint', jd.x + 20, jd.y - 50, { n: 4, spread: 10 });
    await jd.caw(s, 2);
    await jd.flyTo(s, 1642, 652, { dur: 1.1, arc: 150 });
    jd.dir = -1;
    jd.z = 835;
    s.f.boulder.wake(3);
    s.f.boulder.bounce(0.5);
    await jd.caw(s, 1);
  })();
}

// what happens in the water, one small ride each

async function floatDelight(s) {
  // the first time: it floats! Let that be wonderful for a moment.
  const t = s.ting;
  const f = s.f.float;
  t.mood = 'surprised';
  await s.tween(f, { sink: 0 }, 0.9, ease.elastic);
  if (s.f.floated) {
    t.mood = 'calm';
    return;
  }
  s.f.floated = true;
  s.stinger('wonder');
  t.lookAt(t.x + 40, t.y + 40);
  await s.wait(0.5);
  t.mood = 'happy';
  t.lookAt(null);
  s.f.flies[0].ride = true;
  // a slow turn on the spot, legs going like anything
  f.kick = 13;
  for (const d of [-1, 1, -1, 1]) {
    await s.tween(t, { lean: 0.1 * d }, 0.26, ease.io);
    t.dir = d;
    s.ripple(t.x, t.y - 30, { r0: 40, r1: 110, squash: 0.3, dur: 0.8, color: PAL.paperLight, width: 2 });
    s.sfx('drip', { x: t.x });
  }
  await s.tween(t, { lean: 0 }, 0.2);
  f.kick = 7;
  s.voice('cup', 'laugh', { x: t.x });
  await s.wait(0.5);
  t.mood = 'calm';
}

async function eddyRide(s, speed = 1) {
  const t = s.ting;
  const f = s.f.float;
  // the current takes it: out, up the stream, toward the island
  const out = makePath([[t.x, t.y, 0], [900, 892, 0], [972, 846, 0], [982, 806, 0], [EDDY.x + EDDY.r, EDDY.y - 8, 0]], 6);
  t.dir = 1;
  t.lookAt(1170, 760);
  await s.run(
    3.0 / speed,
    (k) => {
      const p = out.at(k);
      t.x = p[0];
      t.y = p[1];
      t.s = sAt(t.y);
      t.lean = Math.sin(s.t * 2.2) * 0.04;
      if (k > 0.45) jackdawFlees(s);
    },
    ease.io,
  );
  // and the eddy has it: round, and round, and round
  t.lookAt(null);
  t.mood = 'surprised';
  f.tuck = 1;
  f.bob = 0.3;
  s.f.eddySpin = 2.4 * speed;
  s.sfx('whoosh', { x: t.x, dur: 2.2 / speed });
  const turns = speed > 1.3 ? 3.25 : 2.25;
  let last = 0;
  await s.run(
    (2.9 / speed) * (turns / 2.25),
    (k) => {
      const a = -0.1 - k * turns * TAU;
      const r = EDDY.r * (1 - 0.72 * k);
      t.x = EDDY.x + Math.cos(a) * r;
      t.y = EDDY.y + 31 * sAt(EDDY.y) + Math.sin(a) * r * 0.34;
      t.s = sAt(t.y);
      t.dir = Math.sin(a) > 0 ? 1 : -1;
      t.lean = Math.sin(s.t * 11) * 0.09;
      if (k - last > 0.12) {
        last = k;
        s.burst('drop', t.x, t.y - 30 * t.s, { n: 3, spread: 12, scale: 0.8 });
      }
    },
    ease.in,
  );
  // ... and out, onto the bank it started from
  s.f.eddySpin = 1;
  s.sfx('pop', { x: t.x });
  splash(s, t.x, t.y - 26, 0.7);
  await ashore(s, 'eddy', { h: 110, dur: 0.6 });
  // dizzy
  t.mood = 'surprised';
  s.burst('glint', t.x, t.y - 120 * t.s, { n: 6, spread: 30, color: PAL.gold });
  await s.run(1.3, (k) => {
    t.lean = Math.sin(k * 21) * 0.22 * (1 - k);
    t.dir = Math.sin(k * 21) > 0 ? 1 : -1;
  });
  t.lean = 0;
  t.dir = 1;
  t.mood = 'calm';
}

async function blownBack(s) {
  // wind from the far side: the sail fills the wrong way before the feet are even wet
  const t = s.ting;
  s.f.inWater = true;
  await arcHop(s, HOP_IN.x - 30, HOP_IN.y, { h: 80, dur: 0.5, s: 1 });
  s.f.float = { sink: 0.3, bob: 1, tuck: 0, kick: 12, wake: 0, under: 0 };
  t.visible = false;
  splash(s, t.x, t.y - 28, 0.8);
  t.mood = 'surprised';
  s.f.gale = 1;
  s.sfx('whoosh', { x: t.x, dur: 1 });
  await s.tween(s.f.float, { sink: 0 }, 0.3);
  await s.run(0.5, (k) => {
    t.x = HOP_IN.x - 30 - 30 * k;
    t.lean = -0.25 * k;
  });
  const n = s.walk.node('pool');
  await arcHop(s, n.x, n.y, { h: 130, dur: 0.6, s: n.s });
  s.f.float = null;
  t.visible = true;
  t.place(s.walk.at('pool'));
  s.sfx('tok', { x: t.x });
  // it lands sitting down
  t.bounce(1.6);
  await s.run(0.9, (k) => (t.lean = -0.25 * (1 - k) + Math.sin(k * 14) * 0.1 * (1 - k)));
  t.lean = 0;
  s.f.gale = 0;
  t.mood = 'calm';
  t.face(VANE.x);
  t.lookAt(VANE.x, VANE.y);
  await t.emote('no');
  await s.wait(0.3);
  t.lookAt(null);
}

async function sinkWalk(s) {
  // a full bowl does not float. It goes down, and walks, and comes back up where it went in.
  const t = s.ting;
  const f = s.f.float;
  t.mood = 'surprised';
  s.sfx('gulp', { kind: 'cup', x: t.x });
  await s.tween(f, { sink: 1 }, 0.8, ease.in);
  s.burst('bubble', t.x, t.y - 40, { n: 10, spread: 22 });
  s.sfx('scoop', { x: t.x });
  f.under = 1;
  f.sink = 0;
  t.mood = 'calm';
  t.walking = true;
  let last = 0;
  const walk = async (x1, y1, dur) => {
    const x0 = t.x;
    const y0 = t.y;
    t.face(x1);
    await s.run(dur, (k) => {
      t.x = x0 + (x1 - x0) * k;
      t.y = y0 + (y1 - y0) * k;
      if (s.t - last > 0.22) {
        last = s.t;
        s.burst('bubble', t.x + t.dir * 20, t.y - 44, { n: 2, spread: 10 });
        s.sfx('drip', { x: t.x });
      }
    });
  };
  await walk(960, 934, 2.2);
  // nobody down here but a turtle's feet
  t.walking = false;
  s.f.turtles[0].peek(3);
  await s.wait(0.5);
  s.burst('bubble', t.x, t.y - 44, { n: 7, spread: 16 });
  await s.wait(0.4);
  t.walking = true;
  await walk(HOP_IN.x - 10, HOP_IN.y, 2.4);
  t.walking = false;
  f.under = 0;
  f.sink = 1;
  await s.tween(f, { sink: 0.2 }, 0.4, ease.out);
  splash(s, t.x, t.y - 28, 0.8);
  await ashore(s, 'shore', { h: 50 });
  // it comes out as full as it went in
  t._sloshV += 7;
  s.burst('drop', t.x, t.y - 60, { n: 12, spread: 34 });
  t.lookAt(t.x + 10, t.y - 60);
  await t.emote('sad');
  t.lookAt(null);
  await s.think(t, ['cupWater', 'no'], { dur: 2 });
}

async function sailAcross(s) {
  const t = s.ting;
  const f = s.f.float;
  t.dir = 1;
  t.mood = 'happy';
  s.f.gale = 1;
  s.sfx('whoosh', { x: t.x, dur: 2.4 });
  s.stinger('step');
  s.f.flies[1].ride = true;
  await s.tween(f, { wake: 1 }, 0.4);
  f.tuck = 1;
  const way = makePath([[t.x, t.y, 0], [980, 936, 0], [1160, 932, 0], [1318, 918, 0]], 6);
  let last = 0;
  await s.run(
    4.0,
    (k) => {
      const p = way.at(k);
      t.x = p[0];
      t.y = p[1];
      t.lean = 0.07 + Math.sin(s.t * 3) * 0.025;
      if (k > 0.15) jackdawFlees(s);
      for (const tu of s.f.turtles) if (Math.abs(tu.x - t.x) < 150) tu.peek(2.2, t);
      if (k - last > 0.05) {
        last = k;
        s.burst('drop', t.x + 54, t.y - 30, { n: 2, spread: 6, dir: [80, -40], scale: 0.8 });
      }
    },
    ease.io,
  );
  s.f.gale = 0;
  await s.tween(f, { wake: 0 }, 0.2);
  await ashore(s, 'land', { h: 70 });
  // the wind wants its toy back: it takes the leaf, and that is fair
  const rim = t.rim;
  t.clear();
  s.f.flies[1].ride = false;
  s.f.flies[0].ride = false;
  s.add(new LeafKite(s, rim.x, rim.y - 60));
  s.sfx('rustle', { x: t.x });
  t.lookAt(rim.x + 200, rim.y - 300);
  s.f.crossed = true;
  s.f.inWater = false;
  s.get('far').enabled = false;
  s.get('exit').enabled = true;
  await t.emote('joy');
  t.lookAt(null);
  s.stinger('solve');
  // the jackdaw, of course, is already leaving
  const jd = s.f.jackdaw;
  jackdawFlees(s);
  (async () => {
    await s.wait(1.2);
    await jd.caw(s, 2);
    await jd.flyTo(s, 2060, 420, { land: false, dur: 1.5, arc: 130 });
    s.remove(jd);
  })();
  // and here, among the pebbles, is something the bowl has never seen
  await s.wait(0.4);
  await admire(s);
}

async function admire(s) {
  const t = s.ting;
  if (!(await t.goTo('peb', { cancel: () => false }))) return;
  t.face(SPHERE.x + 60);
  t.lookAt(SPHERE.x, SPHERE.y - 20);
  await s.wait(0.5);
  s.f.sphere.pulse = 0.7;
  await s.think(t, ['cupWhole'], { dur: 2.4 });
  t.lookAt(null);
}

/** Ting wants to cross. Everything that can happen in the water starts here. */
async function tryCross(s) {
  if (s.f.crossed) return;
  if (!(await s.approach('shore'))) return;
  await s.cut(async () => {
    const t = s.ting;
    const w = s.f.wind;
    const sail = t.has('sail');
    if (sail && w.awake && w.dir === 'L') {
      await blownBack(s);
      s.f.inWater = false;
      return;
    }
    await hopIn(s);
    if (t.has('water')) {
      await sinkWalk(s);
      s.f.inWater = false;
      return;
    }
    await floatDelight(s);
    if (sail && w.awake && w.dir === 'R') return sailAcross(s);
    if (sail && w.awake && w.dir === 'F') {
      // wind against the current: for a moment the bowl hangs exactly where it is, sailing hard and going nowhere
      s.f.gale = 1;
      s.f.float.wake = 0.6;
      t.dir = -1;
      await s.run(1.6, () => (t.lean = -0.08 + Math.sin(s.t * 9) * 0.03));
      s.f.float.wake = 0;
      s.f.gale = 0;
      t.dir = 1;
    }
    const fast = sail && w.awake && w.dir === 'B';
    if (fast) s.f.gale = 1;
    await eddyRide(s, fast ? 1.9 : 1);
    s.f.gale = 0;
    s.f.inWater = false;
    if (sail && !w.awake) {
      // the sail hangs. Ting looks up at it.
      t.lookAt(t.x, t.y - 300);
      await t.emote('sad');
      t.lookAt(null);
    } else if (!sail) {
      t.lookAt(1500, 800);
      await s.wait(0.6);
      t.lookAt(null);
    }
  });
}

// ------------------------------------------------------------------ the wind

class Wind extends Actor {
  constructor(sc) {
    super({ name: 'wind', x: BED.x, y: BED.y, z: 8600 });
    this.sc = sc;
    this.awake = false;
    this.waking = false;
    this.k = 1; // size
    this.face = [-1, 0]; // which way it blows
    this.body = [1, 0]; // which way its tail streams
    this.open = 0;
    this.stir = 0;
    this.rear = 0;
    this.puff = 0;
    this.loop = 0;
    this.gusts = [];
    this._spawn = 0;
    this._blink = 2;
    this.bubbleUp = 70;
    this.hit = (px, py) => Math.hypot(px - this.x, py - this.y) < (this.awake ? 70 * this.k : 86);
    this.onClick = () => this.touched();
  }

  async touched() {
    const s = this.sc;
    if (this.waking) return;
    if (this.awake) {
      // a loop the loop, because it can
      if (this.loop > 0) return;
      s.voice('wind', 'laugh', { x: this.x });
      this.loop = 1;
      for (let i = 0; i < 5; i++) this.gust(true);
      return;
    }
    // asleep: it stirs, yawns a small breeze, and dreams of something to blow on
    this.stir = 1;
    s.sfx('yawn', { kind: 'wind', x: this.x });
    this.gust(true, 0.5);
    s.f.willow.shake = 0.6;
    await s.think(this, ['dandelion'], { dur: 2.4 });
  }

  /** One brushed line of moving air. */
  gust(fromSelf = false, k = 1) {
    const f = this.sc.f;
    const d = this.awake ? DIRS[f.wind.dir] : DIRS[f.vaneDir];
    const R = Math.random;
    let x;
    let y;
    if (fromSelf) {
      x = this.x + d.x * 40 + (R() - 0.5) * 50;
      y = this.y + d.y * 40 + (R() - 0.5) * 60;
    } else if (d.y === 0) {
      x = d.x > 0 ? -150 + R() * 1000 : 2070 - R() * 1000;
      y = 230 + R() * 690;
    } else {
      x = 200 + R() * 1600;
      y = d.y > 0 ? 180 + R() * 300 : 1100 - R() * 300;
    }
    this.gusts.push({ x, y, dx: d.x, dy: d.y, len: (170 + R() * 230) * k, age: 0, life: 1.5 + R() * 0.8, sp: (430 + R() * 230) * k, curl: R() < 0.5 ? 1 : -1, r: 10 + R() * 12 });
  }

  /** The dandelion fluff has reached its nose. */
  async sneeze() {
    const s = this.sc;
    if (this.awake || this.waking) return;
    this.waking = true;
    s.sfx('sneeze', { kind: 'wind', x: this.x });
    this.stir = 1;
    for (let i = 0; i < 2; i++) {
      await s.tween(this, { rear: 0.5 + i * 0.5 }, 0.2, ease.out);
      await s.wait(0.08);
      await s.tween(this, { rear: 0.2 }, 0.1);
    }
    await s.tween(this, { rear: 1.2 }, 0.22, ease.out);
    await s.wait(0.12);
    // CHOO
    this.rear = -0.6;
    this.awake = true;
    s.f.wind.awake = true;
    s.f.wind.dir = s.f.vaneDir;
    this.face = [DIRS[s.f.vaneDir].x, DIRS[s.f.vaneDir].y];
    s.f.gale = 1;
    s.shake(5, 0.4);
    s.sfx('whoosh', { x: this.x, dur: 1.2 });
    for (let i = 0; i < 9; i++) this.gust(true, 1.3);
    s.burst('leaf', BED.x, BED.y + 40, { n: 14, spread: 120, dir: [DIRS[s.f.vaneDir].x * 260, -40], color: PAL.moss });
    s.f.willow.shake = 1.5;
    this.open = 1;
    await s.tween(this, { rear: 0 }, 0.5, ease.out);
    s.voice('wind', 'wake', { x: this.x });
    s.stinger('step');
    s.ambience({ stream: 0.6, birds: 0.3, wind: 0.5 });
    this.waking = false;
    await s.wait(0.5);
    s.f.gale = 0;
    if (s.ting && !s.busy) {
      s.ting.lookAt(this.x, this.y);
      await s.wait(0.8);
      s.ting.lookAt(null);
    }
  }

  update(dt, s) {
    const f = s.f;
    this.stir = Math.max(0, this.stir - dt * 0.7);
    this.puff = Math.max(0, this.puff - dt * 2.5);
    this._blink -= dt;
    if (this._blink < -0.12) this._blink = 1.5 + Math.random() * 4;
    for (const g of this.gusts) {
      g.age += dt;
      g.x += g.dx * g.sp * dt;
      g.y += g.dy * g.sp * dt;
    }
    if (this.gusts.length && this.gusts[0].age > this.gusts[0].life) this.gusts = this.gusts.filter((g) => g.age < g.life);
    if (!this.awake) {
      this.x = BED.x;
      this.y = BED.y;
      this.open += ((this.stir > 0.4 ? 0.6 : 0) - this.open) * Math.min(1, dt * 6);
      return;
    }
    // awake: it keeps upwind of the picture and blows where the fish looks
    const want = DIRS[f.vaneDir];
    const tt = s.t;
    let tx = want.st[0] + Math.sin(tt * 1.1) * 46;
    let ty = want.st[1] + Math.sin(tt * 2.2) * 20;
    if (this.loop > 0) {
      this.loop = Math.max(0, this.loop - dt * 1.1);
      const a = (1 - this.loop) * TAU;
      tx += Math.sin(a) * 120 * -want.x || Math.sin(a) * 120;
      ty -= (1 - Math.cos(a)) * 90;
    }
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    const sp = Math.min(d * 3.2, 900);
    const vx = d > 1 ? (dx / d) * sp : 0;
    const vy = d > 1 ? (dy / d) * sp : 0;
    this.x += vx * dt;
    this.y += vy * dt;
    this.k += (want.k - this.k) * Math.min(1, dt * 2);
    if (d < 90 && f.wind.dir !== f.vaneDir && this.loop <= 0) {
      // arrived: now the wind turns
      f.wind.dir = f.vaneDir;
      s.sfx('whoosh', { x: this.x, dur: 0.9 });
      for (let i = 0; i < 5; i++) this.gust(true);
    }
    const blow = DIRS[f.wind.dir];
    const moving = sp > 200;
    const fx = moving ? vx / sp : blow.x;
    const fy = moving ? vy / sp : blow.y;
    this.face[0] += (fx - this.face[0]) * Math.min(1, dt * 6);
    this.face[1] += (fy - this.face[1]) * Math.min(1, dt * 6);
    const bx = -(this.face[0] * 0.7 + (vx / 900) * 0.6);
    const by = -(this.face[1] * 0.7 + (vy / 900) * 0.6);
    this.body[0] += (bx - this.body[0]) * Math.min(1, dt * 4);
    this.body[1] += (by - this.body[1]) * Math.min(1, dt * 4);
    // breath
    this._spawn -= dt * (1 + (f.gale || 0) * 2.5);
    if (this._spawn <= 0 && !moving) {
      this._spawn = 0.16 + Math.random() * 0.16;
      this.gust(Math.random() < 0.3);
      this.puff = 1;
    }
  }

  draw(ctx, s) {
    const t = s.t;
    // the gusts
    for (const g of this.gusts) {
      const k = g.age / g.life;
      const a = Math.sin(Math.PI * k) * 0.6;
      const px = -g.dy;
      const py = g.dx;
      const wv = g.curl * g.len * 0.045;
      const pts = [[g.x - g.dx * g.len, g.y - g.dy * g.len, 0.5], [g.x - g.dx * g.len * 0.7 - px * wv, g.y - g.dy * g.len * 0.7 - py * wv, 0.9], [g.x - g.dx * g.len * 0.35 + px * wv, g.y - g.dy * g.len * 0.35 + py * wv, 1], [g.x, g.y, 1]];
      // the curl at its head
      const cx = g.x + px * g.r * g.curl;
      const cy = g.y + py * g.r * g.curl;
      const a0 = Math.atan2(g.y - cy, g.x - cx);
      for (let i = 1; i <= 6; i++) {
        const aa = a0 + i * 0.75 * g.curl;
        const rr = g.r * (1 - i * 0.09);
        pts.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 1 - i * 0.1]);
      }
      quickStroke(ctx, pts, { w: 6, color: PAL.inkSoft, alpha: a, taper: [0.35, 0.3], tip: [0.05, 0.2], step: 6 });
    }
    if (this.awake) this.drawAwake(ctx, t);
    else this.drawAsleep(ctx, t);
  }

  drawAsleep(ctx, t) {
    // draped over the bough like a cat: a soft pale body, a tail hanging in a curl, breathing
    const b = Math.sin(t * 1.3);
    const st = this.stir;
    ctx.save();
    ctx.translate(BED.x, BED.y);
    // the tail
    const tail = [[58, 8, 1], [78, 30, 0.9], [84, 64 + b * 2, 0.75], [76, 96 + b * 3, 0.6]];
    for (let i = 0; i <= 7; i++) {
      const a = 1.2 + i * 0.7;
      const r = 20 - i * 2.4;
      tail.push([76 - 18 + Math.cos(a) * r + st * Math.sin(t * 20) * 3, 104 + b * 3 + Math.sin(a) * r, 0.55 - i * 0.05]);
    }
    quickStroke(ctx, tail, { w: 22, color: WINDC, alpha: 0.85, taper: [0.02, 0.3], tip: [0.9, 0.1] });
    // the body, rising and falling
    quickBlob(ctx, [[-62, 10], [-50, -22 - b * 2], [-10, -34 - b * 3], [40, -26 - b * 2], [66, -2], [56, 16], [0, 20], [-40, 20]], WINDC, 0.92);
    quickBlob(ctx, [[-40, -6], [-10, -24 - b * 3], [30, -18 - b * 2], [40, -2], [0, 6]], PAL.paperLight, 0.5);
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.55);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58, 12);
    ctx.quadraticCurveTo(-56, -22 - b * 2, -12, -34 - b * 3);
    ctx.quadraticCurveTo(44, -32 - b * 2, 64, -4);
    ctx.stroke();
    // the head, resting on the wood
    const hx = -44 + this.rear * -8;
    const hy = -6 - this.rear * 26;
    quickBlob(ctx, [[hx - 30, hy + 4], [hx - 22, hy - 22], [hx + 6, hy - 28], [hx + 30, hy - 10], [hx + 26, hy + 16], [hx - 8, hy + 22]], WINDC, 1);
    ctx.beginPath();
    ctx.ellipse(hx, hy - 2, 30, 25, -0.1, Math.PI * 0.75, Math.PI * 1.95);
    ctx.stroke();
    drawEyes(ctx, hx - 4, hy - 2, { s: 1.15, gap: 20, open: this.open, mood: this.rear > 0.3 ? 'surprised' : 'calm', look: [-0.5, 0.4] });
    if (this.rear > 0.3) {
      ctx.fillStyle = PAL.inkSoft;
      ctx.beginPath();
      ctx.ellipse(hx - 6, hy + 12, 4 + this.rear * 3, 3 + this.rear * 4, 0, 0, TAU);
      ctx.fill();
    }
    // its sleep, going up in small curls
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.32 + i * 0.5) % 1;
      const zx = hx - 34 - k * 34 + Math.sin(k * 9) * 6;
      const zy = hy - 10 - k * 60;
      ctx.globalAlpha = Math.sin(Math.PI * k) * 0.6 * (1 - st);
      ctx.beginPath();
      ctx.arc(zx, zy, 5 + k * 6, 0.5, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawAwake(ctx, t) {
    const k = this.k;
    const fx = this.face[0];
    const fy = this.face[1];
    let bx = this.body[0];
    let by = this.body[1];
    const bl = Math.hypot(bx, by) || 1;
    bx /= bl;
    by /= bl;
    const px = -by;
    const py = bx;
    // a long streamer of a body, three brushed bands, waving
    for (const [off, w, col, a] of [[0, 34, WINDC, 0.9], [9, 12, PAL.paperLight, 0.6], [-11, 7, PAL.indigoPale, 0.45]]) {
      const pts = [];
      for (let i = 0; i <= 11; i++) {
        const d = i * 20 * k;
        const wv = Math.sin(t * 5.5 - i * 0.62) * (2 + i * 2.2) * k + off * k * (1 - i / 14);
        pts.push([this.x + bx * d + px * wv, this.y + by * d + py * wv, 1 - i * 0.07]);
      }
      // a curl at the end of the tail
      const e = pts[pts.length - 1];
      for (let i = 1; i <= 5; i++) {
        const a2 = Math.atan2(by, bx) + i * 0.9;
        pts.push([e[0] + Math.cos(a2) * 12 * k * (1 - i * 0.12) + bx * 6 * k, e[1] + Math.sin(a2) * 12 * k * (1 - i * 0.12) + by * 6 * k, 0.25]);
      }
      quickStroke(ctx, pts, { w: w * k, color: col, alpha: a, taper: [0.02, 0.5], tip: [0.9, 0.1], step: 6 });
    }
    // the head: round, cheeks full when it blows
    const pf = this.puff * 0.12;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(k, k);
    const r = 32 * (1 + pf);
    quickBlob(ctx, ellipsePoly(0, 0, r, r * 0.94, 10), WINDC, 1);
    quickBlob(ctx, ellipsePoly(-6, -8, r * 0.62, r * 0.5, 8), PAL.paperLight, 0.5);
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.6);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.atan2(-by, -bx) + 2.2, Math.atan2(-by, -bx) + TAU - 2.2 + 3.2);
    ctx.stroke();
    const blink = this._blink < 0 ? 0.1 : 1;
    drawEyes(ctx, fx * 9, fy * 6 - 4, { s: 1.25, gap: 22, open: blink, look: [fx, fy], mood: this.loop > 0 ? 'happy' : 'calm' });
    // the mouth, pursed to blow
    ctx.fillStyle = PAL.inkSoft;
    ctx.beginPath();
    ctx.ellipse(fx * 20, 13 + fy * 8, 3.4 + this.puff * 2.4, 3.4 + this.puff * 2.4, 0, 0, TAU);
    ctx.fill();
    // cheeks
    ctx.fillStyle = rgba(PAL.rouge, 0.28);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sgn * 19 + fx * 5, 9 + fy * 4, 7, 5, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The leaf, once the wind has it: it loops about the sky for the rest of the scene. */
class LeafKite extends Actor {
  constructor(sc, x, y) {
    super({ name: 'leafkite', x, y, z: 8500 });
    this.sc = sc;
    this.t0 = sc.t;
    this.rot = 0;
  }
  update(dt, s) {
    const w = s.f.windActor;
    const a = (s.t - this.t0) * 1.7;
    const tx = w.x + w.face[0] * 150 + Math.cos(a) * 80;
    const ty = w.y + w.face[1] * 90 + Math.sin(a * 1.3) * 46 + 20;
    this.x += (tx - this.x) * Math.min(1, dt * 1.6);
    this.y += (ty - this.y) * Math.min(1, dt * 1.6);
    this.rot = Math.sin(a * 2.1) * 0.9 + 1.2;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.scale(0.62, 0.62);
    ctx.translate(0, 75);
    drawLeaf(ctx, 150, Math.sin(this.rot * 3) * 0.6);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the wooden fish

class Vane extends Actor {
  constructor(sc) {
    super({ name: 'vane', x: VANE.x, y: VANE.y, z: 815 });
    this.sc = sc;
    this.yaw = DIRS.L.yaw;
    this.turning = false;
    this.awakeT = 0;
    this.open = 0;
    this.knock = 0;
    this._blink = 3;
    this.bubbleUp = 60;
    this.hit = { w: 200, h: 110, ay: 0.62 };
    this.side = new Sprite({
      w: 180,
      h: 84,
      ax: 0.5,
      ay: 0.5,
      paint(g, w, h) {
        g.save();
        g.translate(w / 2, h / 2);
        g.fillStyle = PAL.wood;
        fishShape(g, 160);
        g.fill();
        g.save();
        fishShape(g, 160);
        g.clip();
        wash(g, [[-90, 4], [90, 4], [90, 44], [-90, 44]], { color: PAL.woodDark, alpha: 0.45, spread: 0.06, seed: 3, grain: 0.5 });
        wash(g, [[20, -40], [90, -40], [90, 0], [30, 0]], { color: PAL.paperLight, alpha: 0.3, spread: 0.1, seed: 4 });
        // scales, carved; a faded red on the fins and gill
        for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) line(g, [[-34 + i * 15 + r * 7, -16 + r * 13], [-27 + i * 15 + r * 7, -8 + r * 13], [-34 + i * 15 + r * 7, 0 + r * 13]], { w: 1.8, color: PAL.woodDark, alpha: 0.7, seed: i + r * 9 });
        wash(g, [[-84, -34], [-44, -10], [-62, 0], [-44, 10], [-84, 34]], { color: PAL.cinnabar, alpha: 0.42, spread: 0.05, seed: 5, grain: 0.6 });
        g.restore();
        line(g, [[40, -22], [34, 0], [40, 22]], { w: 2.6, color: PAL.cinnabar, alpha: 0.6, seed: 6 });
        const out = [];
        for (const [x, y] of [[74, 0], [58, -22], [20, -32], [-20, -22], [-42, -8], [-74, -30], [-64, 0], [-74, 30], [-42, 8], [-20, 22], [20, 32], [58, 22], [74, 0]]) out.push([x * 1.066, y * 1.066]);
        stroke(g, out, { w: 3.6, dry: 0.3, alpha: 0.9, seed: 7, taper: [0.02, 0.02], tip: [0.9, 0.9], step: 2, core: 0 });
        line(g, [[66, 8], [56, 10]], { w: 2.4, alpha: 0.8, seed: 8 });
        g.restore();
      },
    });
    this.onClick = () => this.turn();
  }

  async turn() {
    const s = this.sc;
    this.awakeT = 5;
    if (this.turning) return;
    this.turning = true;
    const i = (ORDER.indexOf(s.f.vaneDir) + 1) % 4;
    s.sfx('creak', { x: this.x, dur: 0.6, pitch: 1.5 });
    await s.tween(this, { yaw: this.yaw - Math.PI / 2 }, 0.7, ease.back);
    s.f.vaneDir = ORDER[i];
    this.yaw = DIRS[ORDER[i]].yaw;
    s.sfx('tap', { x: this.x });
    s.voice('ladle', s.f.wind.awake ? 'yes' : 'chat', { x: this.x });
    this.knock = 1;
    this.turning = false;
  }

  update(dt) {
    this.awakeT -= dt;
    this.open += ((this.awakeT > 0 ? 1 : 0) - this.open) * Math.min(1, dt * 10);
    this.knock = Math.max(0, this.knock - dt * 2.5);
    this._blink -= dt;
    if (this._blink < -0.12) this._blink = 2 + Math.random() * 4;
  }

  draw(ctx, s) {
    const t = s.t;
    const c = Math.cos(this.yaw);
    const sn = Math.sin(this.yaw);
    const blowing = s.f.wind.awake ? 1 : 0;
    const wag = Math.sin(t * 9) * 0.04 * blowing + Math.sin(t * 40) * 0.05 * this.knock;
    ctx.save();
    ctx.translate(this.x, this.y - 30);
    // the iron pin it turns on
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.rotate(wag);
    const open = this._blink < 0 && this.open > 0.5 ? 0.1 : this.open;
    if (Math.abs(c) > 0.22) {
      ctx.save();
      ctx.scale(c, 1);
      this.side.draw(ctx);
      ctx.restore();
      // two eyes on the one side we see, as children draw fish
      if (Math.abs(c) > 0.6) drawEyes(ctx, c * 50, -8, { s: 0.95, gap: 15, open, look: [c, 0.2] });
    } else {
      // end on: a round wooden face (or, from behind, a tail)
      ctx.fillStyle = PAL.wood;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3;
      if (sn > 0) {
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sgn * 24, 0);
          ctx.lineTo(sgn * 44, -8);
          ctx.lineTo(sgn * 40, 12);
          ctx.closePath();
          ctx.fillStyle = mix(PAL.wood, PAL.cinnabar, 0.4);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = PAL.wood;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 33, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        drawEyes(ctx, 0, -8, { s: 1.05, gap: 26, open, look: [0, 0.3] });
        ctx.beginPath();
        ctx.ellipse(0, 12, 5, 6, 0, 0, TAU);
        ctx.fillStyle = PAL.woodDark;
        ctx.fill();
      } else {
        ctx.fillStyle = mix(PAL.wood, PAL.cinnabar, 0.4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -36);
        ctx.lineTo(10, -36);
        ctx.closePath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, 36);
        ctx.lineTo(10, 36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAL.wood;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 29, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(0, 20);
        ctx.strokeStyle = PAL.woodDark;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ green things that lean when the wind blows

class Reeds extends Actor {
  constructor(sc, o) {
    super({ z: o.y, ...o });
    this.sc = sc;
    const R = rng(o.seed * 7 + 3);
    this.stems = [];
    for (let i = 0; i < o.n; i++) this.stems.push({ dx: R.r(-o.w / 2, o.w / 2), h: o.h * R.r(0.6, 1.1), lean: R.r(-0.16, 0.16), head: R.chance(0.6), ph: R.r(TAU), u: R.r(0.3, 0.7), sd: R.chance(0.5) ? 1 : -1, hl: R.r(16, 28) * (o.h / 150) });
    this.stems.sort((a, b) => a.h - b.h);
    this.shake = 0;
    this.k = o.k ?? 1;
    this.hit = { w: o.w + 50, h: o.h * 0.95, ay: 1 };
    this.onClick = (s, a, p) => {
      this.shake = 1;
      s.sfx('rustle', { x: this.x, dur: 0.8 });
      s.burst('spore', p.x, this.y - o.h * 0.8, { n: 8, spread: 24, dir: [(s.f.lean || 0) * 90, -10] });
      if (this.dweller) this.dweller();
    };
  }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 1.3);
  }
  draw(ctx, s) {
    const L = s.f.lean || 0;
    const t = s.t;
    for (const st of this.stems) {
      const sw = st.lean + L * 0.5 + Math.sin(t * 1.5 + st.ph) * (0.025 + 0.06 * Math.abs(L)) + Math.sin(t * 31 + st.ph) * 0.05 * this.shake;
      const bx = this.x + st.dx;
      const tx = bx + Math.sin(sw) * st.h;
      const ty = this.y - Math.cos(sw) * st.h;
      const mx = (bx + tx) / 2 - sw * st.h * 0.1;
      const my = (this.y + ty) / 2;
      quickStroke(ctx, [[bx, this.y], [mx, my], [tx, ty]], { w: 3 * this.k, color: PAL.mossDeep, alpha: 0.9, taper: [0.02, 0.5], tip: [1, 0.15], step: 6 });
      // a long leaf breaking away from the stem
      const lx = bx + (mx - bx) * st.u * 2;
      const ly = this.y + (my - this.y) * st.u * 2;
      const la = -Math.PI / 2 + st.sd * 0.8 + sw * 1.6;
      const ll = st.h * 0.36;
      quickStroke(ctx, [[lx, ly], [lx + Math.cos(la) * ll * 0.5, ly + Math.sin(la) * ll * 0.5 - 3], [lx + Math.cos(la + st.sd * 0.5) * ll, ly + Math.sin(la + st.sd * 0.5) * ll]], { w: 5 * this.k, color: PAL.mossDeep, alpha: 0.75, taper: [0.2, 0.7], tip: [0.3, 0.02], step: 6 });
      if (st.head) quickStroke(ctx, [[tx - Math.sin(sw) * st.hl, ty + Math.cos(sw) * st.hl], [tx, ty]], { w: 7.5 * this.k, color: PAL.umber, alpha: 0.9, taper: [0.25, 0.3], tip: [0.5, 0.4], step: 4 });
    }
  }
}

class Tufts extends Actor {
  // small grass along the path: it only leans
  constructor(sc, list) {
    super({ name: 'tufts', z: 3 });
    this.sc = sc;
    const R = rng(818);
    this.blades = [];
    for (const [x, y, h] of list) for (let i = 0; i < 6; i++) this.blades.push({ x: x + R.r(-9, 9), y, h: h * R.r(0.55, 1.1), a: (i / 5 - 0.5) * 1.5 + R.r(-0.1, 0.1), ph: R.r(TAU) });
  }
  draw(ctx, s) {
    const L = s.f.lean || 0;
    const t = s.t;
    for (const b of this.blades) {
      const a = b.a + L * 0.7 + Math.sin(t * 2 + b.ph) * (0.04 + 0.08 * Math.abs(L));
      const ex = b.x + Math.sin(a) * b.h;
      const ey = b.y - Math.cos(a) * b.h * (1 - Math.abs(a) * 0.12);
      quickStroke(ctx, [[b.x, b.y], [b.x + Math.sin(a * 0.5) * b.h * 0.55, b.y - b.h * 0.55], [ex, ey]], { w: 3, color: PAL.mossDeep, alpha: 0.8, taper: [0.05, 0.75], tip: [0.9, 0.02], step: 6 });
    }
  }
}

class Willow extends Actor {
  // the willow's hanging twigs
  constructor(sc) {
    super({ name: 'willow', x: 430, y: 520, z: 880 });
    this.sc = sc;
    this.shake = 0;
    const R = rng(1212);
    this.strands = [];
    const from = (pts, n, l0, l1) => {
      const P = makePath(pts.map((p) => [p[0], p[1], 0]), 6);
      for (let i = 0; i < n; i++) {
        const p = P.at((i + R.r(0.1, 0.9)) / n);
        this.strands.push({ x: p[0], y: p[1] + 4, len: R.r(l0, l1), ph: R.r(TAU), w: R.r(1.8, 2.8) });
      }
    };
    from(BOUGH.slice(3), 9, 120, 230);
    from([[258, 480], [292, 384], [368, 330]], 5, 130, 220);
    from([[414, 408], [492, 340], [596, 312]], 7, 110, 210);
    from([[258, 480], [204, 400], [170, 340]], 4, 120, 200);
    this.hit = (px, py) => px > 150 && px < 680 && py > 300 && py < 660 && !(Math.hypot(px - BED.x, py - BED.y) < 90);
    this.onClick = (s, a, p) => {
      this.shake = 1;
      s.sfx('rustle', { x: p.x, dur: 1 });
      s.burst('leaf', p.x, p.y, { n: 6, spread: 40, color: PAL.moss, scale: 0.7, dir: [(s.f.lean || 0) * 120, 0] });
    };
  }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 0.9);
  }
  draw(ctx, s) {
    const L = s.f.lean || 0;
    const t = s.t;
    ctx.save();
    for (const st of this.strands) {
      const pts = [];
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const sw = (L * 0.62 + Math.sin(t * 1.2 + st.ph + u * 2.2) * (0.05 + 0.1 * Math.abs(L)) + Math.sin(t * 9 + st.ph + u * 5) * 0.12 * this.shake) * Math.pow(u, 1.4);
        pts.push([st.x + Math.sin(sw) * st.len * u * 1.1, st.y + st.len * u * (1 - Math.abs(sw) * 0.22)]);
      }
      quickStroke(ctx, pts, { w: st.w, color: PAL.mossDeep, alpha: 0.8, taper: [0.02, 0.4], tip: [1, 0.2], step: 8 });
      // leaves down the twig, in pairs
      ctx.fillStyle = PAL.moss;
      for (let i = 1; i <= n; i++) {
        const p = pts[i];
        const q = pts[i - 1];
        const a = Math.atan2(p[1] - q[1], p[0] - q[0]);
        for (const sd of [-1, 1]) {
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(p[0] + Math.cos(a + sd * 0.9) * 7, p[1] + Math.sin(a + sd * 0.9) * 7, 9, 2.6, a + sd * 0.55, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

class Butterbur extends Actor {
  // the broad-leaved plant by the path. One of its leaves is exactly the size of a sail.
  constructor(sc) {
    super({ name: 'plant', x: 486, y: 902 });
    this.sc = sc;
    this.leaves = [
      { a: -0.95, L: 104, st: 34, g: 1, c: mix(LEAFC, PAL.moss, 0.35) },
      { a: 0.9, L: 112, st: 40, g: 1, c: mix(LEAFC, PAL.pine, 0.2) },
      { a: -0.42, L: 132, st: 56, g: 1, c: LEAFC },
      { a: 0.44, L: 126, st: 62, g: 1, c: mix(LEAFC, PAL.moss, 0.2) },
      { a: 0.02, L: 150, st: 74, g: 1, c: LEAFC, pick: true },
    ];
    this.open = 0;
    this.awakeT = 0;
    this.q = 0;
    this.qv = 0;
    this.flower = 0;
    this._blink = 2;
    this.bubbleUp = 250;
    this.hit = { w: 250, h: 240, ay: 1 };
    this.onClick = () => this.touched();
  }
  async touched() {
    const s = this.sc;
    const t = s.ting;
    this.awakeT = 4;
    if (s.f.crossed || s.f.inWater) {
      this.qv -= 3;
      s.voice('mushroom', 'chat', { x: this.x });
      return;
    }
    if (!(await s.approach('plant'))) return;
    await s.cut(async () => {
      t.face(this.x);
      const big = this.leaves[4];
      if (t.has('water')) {
        // a drink. It grows a flower for it.
        await t.pourAt(this.x - 20, this.y - 16, { all: true });
        this.qv -= 4;
        s.voice('mushroom', 'happy', { x: this.x });
        if (this.flower < 1) await s.tween(this, { flower: 1 }, 1.2, ease.out);
        return;
      }
      if (t.has('sail')) {
        this.qv -= 2;
        s.voice('mushroom', 'laugh', { x: this.x });
        await t.emote('yes');
        return;
      }
      if (big.g < 0.95) {
        // still growing back
        this.qv -= 2;
        s.voice('mushroom', 'no', { x: this.x });
        await t.emote('think');
        return;
      }
      // pluck it: a tug, a snap, and the plant looks at its stalk
      t.lookAt(this.x, this.y - 200);
      await s.tween(t, { lean: 0.3 }, 0.2, ease.out);
      await s.tween(this, { q: -0.12 }, 0.25, ease.out);
      s.sfx('pop', { x: this.x });
      this.qv += 5;
      big.g = 0;
      s.voice('mushroom', 'surprised', { x: this.x });
      t.item = { kind: 'sail' };
      t.bounce(0.9);
      await s.tween(t, { lean: 0 }, 0.25, ease.back);
      t.lookAt(null);
      await t.emote('joy');
      s.voice('mushroom', 'happy', { x: this.x });
    });
  }
  update(dt) {
    this.awakeT -= dt;
    this.open += ((this.awakeT > 0 ? 1 : 0) - this.open) * Math.min(1, dt * 10);
    this.qv += (-150 * this.q - 9 * this.qv) * dt;
    this.q += this.qv * dt;
    const big = this.leaves[4];
    if (big.g < 1) big.g = Math.min(1, big.g + dt / 7); // it grows another: nothing here can be lost
    this._blink -= dt;
    if (this._blink < -0.12) this._blink = 2 + Math.random() * 4;
  }
  draw(ctx, s) {
    const L = s.f.lean || 0;
    const t = s.t;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(1 - this.q * 0.5, 1 + this.q);
    // the flower it grows when watered
    if (this.flower > 0.01) {
      const fh = 196 * this.flower;
      const fx = 34 + L * 30;
      quickStroke(ctx, [[10, -6], [26, -fh * 0.5], [fx, -fh]], { w: 4, color: PAL.mossDeep, alpha: 0.9, taper: [0, 0.2], tip: [1, 0.6] });
      ctx.fillStyle = PAL.paperLight;
      ctx.strokeStyle = rgba(PAL.inkSoft, 0.7);
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + t * 0.2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 10 * this.flower, -fh + Math.sin(a) * 9 * this.flower, 7 * this.flower, 5 * this.flower, a, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = PAL.gamboge;
      ctx.beginPath();
      ctx.arc(fx, -fh, 6 * this.flower, 0, TAU);
      ctx.fill();
    }
    for (const lf of this.leaves) {
      const g = lf.g;
      const a = lf.a + L * 0.3 + Math.sin(t * 1.4 + lf.a * 5) * (0.02 + 0.05 * Math.abs(L));
      const sx = Math.sin(a) * lf.st;
      const sy = -Math.cos(a) * lf.st;
      quickStroke(ctx, [[0, -4], [sx * 0.5, sy * 0.55], [sx, sy]], { w: 6, color: mix(LEAFC, PAL.pine, 0.4), alpha: 0.95, taper: [0, 0.2], tip: [1, 0.6], step: 5 });
      if (g < 0.02) {
        // the fresh break, pale
        ctx.fillStyle = PAL.paperLight;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.4, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a * 1.15 + (1 - g) * 0.5);
      drawLeaf(ctx, lf.L * (0.25 + 0.75 * g), clamp(L * 0.7 + (1 - g) * 0.8, -1, 1), g < 1 ? mix(lf.c, PAL.moss, 0.5 * (1 - g)) : lf.c);
      ctx.restore();
    }
    // the root it all comes from, and its face
    ctx.fillStyle = PAL.clay;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -2, 34, 20, 0, Math.PI, TAU);
    ctx.lineTo(34, 2);
    ctx.lineTo(-34, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -2, 34, 20, 0, Math.PI * 1.02, TAU * 0.99);
    ctx.stroke();
    drawEyes(ctx, 0, -8, { s: 0.95, gap: 22, open: this._blink < 0 && this.open > 0.5 ? 0.1 : this.open, mood: this.leaves[4].g < 0.3 ? 'surprised' : 'calm' });
    ctx.restore();
  }
}

/** Dandelion seeds on the air. With `to` they drift to that point (the sleeping wind's nose); otherwise the wind has them. */
class Fluff extends Actor {
  constructor(sc, x, y, to) {
    super({ name: 'fluff', z: 8400 });
    this.sc = sc;
    this.to = to;
    this.seeds = [];
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU;
      this.seeds.push({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 40, ph: Math.random() * TAU, age: 0, life: 4.5 + Math.random() * 2, lag: 0.6 + Math.random() * 0.9 });
    }
    this.arrived = 0;
  }
  update(dt, s) {
    const f = s.f;
    let alive = 0;
    for (const p of this.seeds) {
      p.age += dt;
      if (p.age > p.life) continue;
      alive++;
      const d = Math.max(0, 1 - 1.6 * dt);
      p.vx *= d;
      p.vy *= d;
      if (this.to && !f.wind.awake) {
        // lazily upward, toward a nose
        const k = clamp((p.age - 0.3) / p.lag);
        const dx = this.to.x - p.x;
        const dy = this.to.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        p.vx += (dx / dist) * 260 * k * dt + Math.sin(p.age * 3 + p.ph) * 40 * dt;
        p.vy += (dy / dist) * 260 * k * dt + Math.cos(p.age * 2.3 + p.ph) * 30 * dt;
        if (dist < 30 && p.age < p.life - 0.3) {
          p.life = p.age + 0.3;
          this.arrived++;
        }
      } else {
        const w = DIRS[f.wind.awake ? f.wind.dir : 'R'];
        const pw = f.wind.awake ? 420 : 30;
        p.vx += w.x * pw * dt + Math.sin(p.age * 3 + p.ph) * 60 * dt;
        p.vy += (w.y * pw - 40) * dt + Math.cos(p.age * 2.3 + p.ph) * 40 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (!alive) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.seeds) {
      if (p.age > p.life) continue;
      const a = Math.min(1, (p.life - p.age) / 0.3) * 0.9;
      const tilt = Math.sin(p.age * 3 + p.ph) * 0.4 + clamp(p.vx / 300, -0.8, 0.8);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(tilt);
      ctx.globalAlpha = a;
      ctx.strokeStyle = PAL.inkMid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(0, -2);
      for (const d of [-0.9, -0.3, 0.3, 0.9]) {
        ctx.moveTo(0, -2);
        ctx.lineTo(Math.sin(d) * 8, -2 - Math.cos(d) * 8);
      }
      ctx.stroke();
      ctx.fillStyle = PAL.paperLight;
      ctx.beginPath();
      ctx.arc(0, -8, 3, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.umber;
      ctx.beginPath();
      ctx.ellipse(0, 10, 1.4, 2.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

class Dandelion extends Actor {
  constructor(sc, name, x, y, h) {
    super({ name, x, y, h });
    this.sc = sc;
    this.full = 1;
    this.shake = 0;
    this.hit = { w: 90, h: h + 46, ay: 1 };
    this.onClick = () => this.blow();
  }
  blow() {
    const s = this.sc;
    this.shake = 1;
    if (this.full < 0.9) {
      s.sfx('tick', { x: this.x });
      return;
    }
    this.full = 0;
    s.sfx('pop', { x: this.x });
    s.voice('firefly', 'laugh', { x: this.x });
    const w = s.f.windActor;
    const head = this.head(s);
    const fl = s.add(new Fluff(s, head[0], head[1], w.awake ? null : { x: BED.x - 52, y: BED.y - 4 }));
    if (!w.awake) {
      // the seeds find the sleeper's nose
      (async () => {
        await s.until(() => fl.arrived >= 3 || fl.dead);
        if (fl.arrived >= 3) w.sneeze();
      })();
    }
  }
  head(s) {
    const L = s.f.lean || 0;
    const sw = L * 0.4 + Math.sin(s.t * 1.7 + this.x) * 0.03 + Math.sin(s.t * 28) * 0.06 * this.shake;
    return [this.x + Math.sin(sw) * this.h, this.y - Math.cos(sw) * this.h, sw];
  }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 1.6);
    if (this.full < 1) this.full = Math.min(1, this.full + dt / 6);
  }
  draw(ctx, s) {
    const [hx, hy, sw] = this.head(s);
    quickStroke(ctx, [[this.x, this.y], [this.x + Math.sin(sw * 0.4) * this.h * 0.5 - 4, this.y - this.h * 0.5], [hx, hy]], { w: 3.2, color: PAL.mossDeep, alpha: 0.9, taper: [0, 0.2], tip: [1, 0.7], step: 6 });
    // leaves at the foot, toothed
    for (const sd of [-1, 1]) quickStroke(ctx, [[this.x, this.y], [this.x + sd * 16, this.y - 9], [this.x + sd * 34, this.y - 3]], { w: 7, color: PAL.mossDeep, alpha: 0.85, taper: [0.1, 0.6], tip: [0.4, 0.05], step: 6 });
    ctx.save();
    ctx.translate(hx, hy);
    const g = ease.out(clamp(this.full));
    ctx.fillStyle = PAL.umber;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
    if (g > 0.03) {
      // the clock
      const r = 23 * g;
      ctx.fillStyle = rgba(PAL.paperLight, 0.75 * g);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.inkMid, 0.75);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.2;
        ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.fillStyle = PAL.paperLight;
      ctx.strokeStyle = rgba(PAL.inkSoft, 0.8);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1), 2.8 * g, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ who lives in and by the water

class Turtle extends Actor {
  constructor(sc, i, x, y, k, dir) {
    super({ name: 'turtle' + i, x, y, z: y + 20 });
    this.sc = sc;
    this.k = k;
    this.dirn = dir;
    this.out = 0;
    this.want = 0;
    this.awakeT = 0;
    this.nextPeek = 5 + i * 3.7;
    this.kick = 0;
    this.ph = i * 2.1;
    this.look = null;
    this._blink = 2;
    this.home = x;
    this.bubbleUp = 90;
    this.shell = new Sprite({
      w: 150,
      h: 84,
      ax: 0.5,
      ay: 0.8,
      paint(g, w, h) {
        // a stepping stone, to all appearances: flat grey dome, lit top, moss
        wash(g, ellipsePoly(w / 2, h * 0.62, w * 0.44, h * 0.3, 14), { color: PAL.inkMid, alpha: 0.8, spread: 0.04, seed: i + 3 });
        wash(g, ellipsePoly(w / 2, h * 0.5, w * 0.41, h * 0.24, 14), { color: PAL.inkPale, alpha: 0.8, spread: 0.04, seed: i + 5 });
        // (the scutes are there, if you look)
        for (const [x0, x1] of [[0.3, 0.38], [0.5, 0.5], [0.7, 0.62]]) line(g, [[w * x0, h * 0.34], [w * x1, h * 0.62]], { w: 1.4, alpha: 0.32, seed: i + x0 * 10 });
        line(g, [[w * 0.2, h * 0.5], [w * 0.5, h * 0.42], [w * 0.8, h * 0.5]], { w: 1.4, alpha: 0.3, seed: i + 7 });
        stroke(g, [[w * 0.06, h * 0.64], [w * 0.2, h * 0.36], [w * 0.5, h * 0.26], [w * 0.8, h * 0.36], [w * 0.94, h * 0.64]], { w: 3.6, dry: 0.4, alpha: 0.75, seed: i + 9 });
        dots(g, w * 0.42 + i * 8, h * 0.36, { n: 11, rx: w * 0.22, ry: 5, color: PAL.mossDeep, seed: i + 1 });
        dots(g, w * 0.56, h * 0.33, { n: 5, rx: w * 0.14, ry: 3, color: PAL.moss, seed: i + 2 });
      },
    });
    this.hit = { w: 140 * k, h: 84 * k, ay: 0.8 };
    this.onClick = () => this.poke();
  }
  poke() {
    const s = this.sc;
    s.voice('turtle', this.awakeT > 0 ? 'chat' : 'wake', { x: this.x });
    this.awakeT = 4.5;
    this.kick = 1;
    this.look = null;
    s.ripple(this.x, this.y, { r0: 30, r1: 120 * this.k, squash: 0.3, dur: 0.9, color: PAL.paperLight, width: 2.4 });
    s.sfx('drip', { x: this.x });
  }
  /** Put its head out for a while, perhaps to watch somebody. */
  peek(sec, who = null) {
    this.awakeT = Math.max(this.awakeT, sec);
    this.look = who;
  }
  update(dt, s) {
    this.awakeT -= dt;
    this.nextPeek -= dt;
    if (this.nextPeek <= 0) {
      // now and then one of them forgets it is a stone
      this.nextPeek = 9 + Math.random() * 9;
      if (this.awakeT <= 0) this.awakeT = 1.3;
    }
    this.want = this.awakeT > 0 ? 1 : 0;
    this.out += (this.want - this.out) * Math.min(1, dt * (this.want ? 7 : 3.5));
    this.kick = Math.max(0, this.kick - dt * 0.5);
    this._blink -= dt;
    if (this._blink < -0.12) this._blink = 1.5 + Math.random() * 3;
    // paddles about a little when poked, drifts home after
    if (this.kick > 0.05) this.x += this.dirn * 26 * this.kick * dt;
    else this.x += (this.home - this.x) * Math.min(1, dt * 0.4);
  }
  draw(ctx, s) {
    const t = s.t;
    const k = this.k;
    const o = this.out;
    const bob = Math.sin(t * 1.6 + this.ph) * 2;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.scale(k, k);
    // rings where it sits in the water
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('#ffffff', 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 78 + Math.sin(t * 1.6 + this.ph) * 3, 13, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = rgba(mix(PAL.water, PAL.ink, 0.3), 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 9, 92, 15, 0, 0.5, Math.PI - 0.5);
    ctx.stroke();
    const skin = '#8f9b62';
    if (o > 0.03) {
      // flippers
      const pk = this.kick > 0.05 ? Math.sin(t * 9) * 0.5 : Math.sin(t * 1.6) * 0.12;
      ctx.fillStyle = skin;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.2;
      for (const sd of [-1, 1]) {
        ctx.save();
        ctx.translate(sd * 44, -4);
        ctx.rotate(sd * (0.5 + pk) * o);
        ctx.beginPath();
        ctx.ellipse(sd * 20 * o, 0, 19 * o, 7, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // the neck and head, coming out of the front of the stone
      const d = this.dirn;
      const nx = d * (52 + 34 * o);
      const ny = -16 - 18 * o;
      ctx.beginPath();
      ctx.moveTo(d * 44, -2);
      ctx.quadraticCurveTo(d * (56 + 12 * o), -4, nx - d * 6, ny + 12);
      ctx.lineTo(nx - d * 14, ny - 2);
      ctx.quadraticCurveTo(d * 46, -18, d * 36, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(nx, ny, 17, 13.5, d * -0.2, 0, TAU);
      ctx.fill();
      ctx.stroke();
      let lk = [d * 0.4, 0];
      if (this.look) {
        const dx = this.look.x - this.x;
        const dy = this.look.y - 60 - this.y;
        const dd = Math.hypot(dx, dy) || 1;
        lk = [dx / dd, dy / dd];
      }
      drawEyes(ctx, nx + d * 2, ny - 2, { s: 0.85, gap: 15, open: this._blink < 0 ? 0.1 : Math.min(1, o * 1.4), look: lk });
    }
    this.shell.draw(ctx);
    ctx.restore();
  }
}

class Dragonfly extends Actor {
  constructor(sc, i, x, y, color) {
    super({ name: 'dragonfly' + i, x, y, z: 8300 });
    this.sc = sc;
    this.home = [x, y];
    this.color = color;
    this.dirn = 1;
    this.hop = 0;
    this.tx = x;
    this.ty = y;
    this.dart = 0;
    this.ride = false;
    this.ph = i * 1.9;
    this.hit = { r: 46 };
    this.onClick = () => {
      // they fly in straight lines and square corners
      this.dart = 4;
      sc.sfx('flutter', { x: this.x, dur: 0.5 });
    };
  }
  update(dt, s) {
    this.hop -= dt;
    let hx = this.home[0];
    let hy = this.home[1];
    const t = s.ting;
    if (this.ride && t) {
      // it rides on the bowl
      hx = t.x + (t.has('sail') ? -6 * t.dir : -50 * t.dir) * t.s;
      hy = t.y - (t.has('sail') ? 246 : 108) * t.s;
      this.tx = hx;
      this.ty = hy;
    } else if (this.hop <= 0) {
      this.hop = this.dart > 0 ? 0.16 : 0.9 + Math.random() * 1.6;
      const r = this.dart > 0 ? 170 : 46;
      if (this.dart > 0) this.dart--;
      if (Math.random() < 0.5) this.tx = hx + (Math.random() - 0.5) * 2 * r;
      else this.ty = hy + (Math.random() - 0.5) * r;
    }
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    if (Math.abs(dx) > 3) this.dirn = dx > 0 ? 1 : -1;
    const k = Math.min(1, dt * (this.ride ? 9 : 12));
    this.x += dx * k;
    this.y += dy * k;
  }
  draw(ctx, s) {
    const t = s.t;
    ctx.save();
    ctx.translate(this.x, this.y + Math.sin(t * 5 + this.ph) * 2);
    ctx.scale(this.dirn, 1);
    // wings: a blur of four
    const f = Math.sin(t * 60 + this.ph);
    ctx.fillStyle = rgba(PAL.paperLight, 0.75);
    ctx.strokeStyle = rgba(PAL.inkSoft, 0.5);
    ctx.lineWidth = 1;
    for (const [a, l] of [[-1.1 + f * 0.25, 30], [-1.9 - f * 0.25, 27], [-1.3 - f * 0.2, 26], [-2.1 + f * 0.2, 24]]) {
      ctx.save();
      ctx.translate(4, -2);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(l * 0.5, 0, l * 0.5, 4.2, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    quickStroke(ctx, [[14, -1], [0, 0], [-16, 1], [-34, 3]], { w: 5, color: this.color, alpha: 1, taper: [0.1, 0.5], tip: [0.7, 0.3], step: 5 });
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(16, -2, 4.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

class Kingfisher extends Actor {
  constructor(sc) {
    super({ name: 'kingfisher', x: 1248, y: 702, z: 890 });
    this.sc = sc;
    this.perch = [1248, 702];
    this.busy = false;
    this.pose = 'sit';
    this.dirn = -1;
    this.bobT = 0;
    this.nod = 0;
    this.beak = 0;
    this.catch = null;
    this.hat = 0;
    this.n = 0;
    this._blink = 2;
    this.bubbleUp = 90;
    this.hit = (px, py) => Math.hypot(px - this.x, py - (this.y - 30)) < 56;
    this.onClick = () => this.dive();
  }
  async dive() {
    const s = this.sc;
    if (this.busy) return;
    this.busy = true;
    const kinds = ['fish', 'nothing', 'weed'];
    const kind = kinds[this.n++ % 3];
    s.voice('spider', 'chat', { x: this.x });
    // a look, a bob, and down
    for (let i = 0; i < 2; i++) {
      await s.tween(this, { nod: 1 }, 0.1);
      await s.tween(this, { nod: 0 }, 0.12);
    }
    this.pose = 'dive';
    const wx = 1206;
    const wy = 846;
    const [x0, y0] = this.perch;
    await s.run(0.32, (k) => {
      this.x = x0 + (wx - x0) * k;
      this.y = y0 + (wy - y0) * k * k;
    });
    this.visible = false;
    splash(s, wx, wy, 0.8);
    await s.wait(kind === 'nothing' ? 1.1 : 0.6);
    this.visible = true;
    this.catch = kind === 'nothing' ? null : kind;
    this.hat = kind === 'weed' ? 1 : 0;
    if (kind === 'weed') this.catch = null;
    splash(s, wx, wy, 0.5);
    this.pose = 'fly';
    await s.run(0.5, (k) => {
      this.x = wx + (x0 - wx) * k;
      this.y = wy + (y0 - wy) * k - Math.sin(Math.PI * k) * 60;
    });
    this.pose = 'sit';
    this.x = x0;
    this.y = y0;
    s.burst('drop', this.x, this.y - 30, { n: 6, spread: 14 });
    await s.wait(0.3);
    if (kind === 'fish') {
      // down in one
      await s.tween(this, { nod: -1 }, 0.14);
      this.catch = null;
      s.sfx('gulp', { kind: 'spider', x: this.x });
      await s.tween(this, { nod: 0 }, 0.3);
      s.voice('spider', 'happy', { x: this.x });
    } else if (kind === 'nothing') {
      // it meant to do that
      s.voice('spider', 'no', { x: this.x });
      for (let i = 0; i < 2; i++) {
        this.dirn = 1;
        await s.wait(0.14);
        this.dirn = -1;
        await s.wait(0.14);
      }
      s.burst('drop', this.x, this.y - 30, { n: 8, spread: 20 });
    } else {
      // a hat of water weed
      await s.wait(0.6);
      s.voice('spider', 'sad', { x: this.x });
      await s.wait(0.5);
      for (let i = 0; i < 3; i++) {
        await s.tween(this, { nod: 0.8 }, 0.07);
        await s.tween(this, { nod: -0.4 }, 0.07);
      }
      this.nod = 0;
      this.hat = 0;
      s.burst('leaf', this.x, this.y - 60, { n: 3, spread: 8, color: PAL.mossDeep, scale: 0.7 });
    }
    this.busy = false;
  }
  update(dt) {
    this.bobT += dt;
    this._blink -= dt;
    if (this._blink < -0.1) this._blink = 1.5 + Math.random() * 3;
  }
  draw(ctx, s) {
    const t = s.t;
    const back = PAL.azurite;
    const belly = mix(PAL.ember, PAL.ochre, 0.35);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.dirn, 1);
    if (this.pose === 'dive') ctx.rotate(0.9);
    if (this.pose === 'fly') ctx.rotate(-0.4);
    const idle = this.pose === 'sit' ? Math.max(0, Math.sin(this.bobT * 0.9)) ** 8 * 4 : 0;
    ctx.translate(0, idle);
    // tail and feet
    if (this.pose === 'sit') {
      ctx.strokeStyle = PAL.cinnabar;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -8);
      ctx.lineTo(-3, 1);
      ctx.moveTo(4, -8);
      ctx.lineTo(4, 1);
      ctx.stroke();
    }
    quickBlob(ctx, [[-10, -22], [-28, -12], [-34, -4], [-22, -6], [-8, -10]], back);
    // body
    quickBlob(ctx, [[-14, -34], [-4, -44], [12, -36], [14, -18], [4, -6], [-10, -8], [-16, -20]], belly);
    // wing
    if (this.pose === 'sit') quickBlob(ctx, [[-16, -38], [-4, -44], [4, -34], [-2, -18], [-20, -8], [-22, -24]], back);
    else {
      const f = Math.sin(t * 40) * (this.pose === 'fly' ? 1 : 0.2);
      quickBlob(ctx, [[-10, -34], [2, -36], [-6 - f * 6, -66 - f * 10], [-26, -60 - f * 16], [-20, -36]], back);
    }
    // head: big, with a white throat and a dagger of a beak
    ctx.save();
    ctx.translate(8, -44);
    ctx.rotate(this.nod * 0.5);
    quickBlob(ctx, [[-14, 2], [-10, -14], [6, -17], [17, -6], [12, 8], [-4, 10]], back);
    quickBlob(ctx, [[4, 2], [14, 0], [12, 8], [2, 10]], PAL.paperLight);
    quickBlob(ctx, [[2, -4], [12, -6], [10, 1], [3, 2]], belly);
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(46, -1);
    ctx.lineTo(14, 3);
    ctx.closePath();
    ctx.fill();
    if (this.catch === 'fish') {
      // small, silver, surprised
      ctx.save();
      ctx.translate(44, 1);
      ctx.rotate(1.3 + Math.sin(t * 22) * 0.2);
      ctx.fillStyle = PAL.inkPale;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 4.4, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(-17, -5);
      ctx.lineTo(-17, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(6, -1, 1.3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // the eye
    if (this._blink < 0) {
      ctx.strokeStyle = PAL.paperLight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(3, -7);
      ctx.lineTo(9, -7);
      ctx.stroke();
    } else {
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(6, -7, 3.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -8, 1.1, 0, TAU);
      ctx.fill();
    }
    if (this.hat > 0) {
      // water weed, worn with what dignity it can
      for (const [dx, l] of [[-10, 26], [-2, 34], [7, 22]]) quickStroke(ctx, [[dx, -16], [dx - 2, -16 + l * 0.5], [dx + Math.sin(t * 3 + dx) * 3, -16 + l]], { w: 4.4, color: PAL.mossDeep, alpha: 0.95, taper: [0, 0.5], tip: [1, 0.2], step: 4 });
      quickStroke(ctx, [[-14, -15], [0, -19], [12, -14]], { w: 5, color: PAL.mossDeep, alpha: 0.95, step: 4 });
    }
    ctx.restore();
    ctx.restore();
  }
}

function makePebbles(s) {
  // six on the far bank. None of them will sit next to the perfect one.
  const cols = [PAL.inkPale, PAL.clay, PAL.inkMid, PAL.paperDark, PAL.inkPale, mix(PAL.clay, PAL.inkMid, 0.5)];
  const at = [[1480, 992, 78], [1518, 1046, 66], [1626, 1070, 84], [1714, 1040, 70], [1716, 980, 62], [1668, 936, 74]];
  s.f.pebbles = at.map(([x, y, w], i) => {
    const h = w * 0.72;
    const away = Math.atan2(y - SPHERE.y, x - SPHERE.x);
    const p = s.spirit({
      name: 'pebble' + i,
      x,
      y,
      w,
      h,
      ay: 0.9,
      stay: 3,
      voice: 'pebble',
      mood: i % 3 === 0 ? 'grumpy' : 'calm',
      eyes: { x: w / 2, y: h * 0.52, s: 0.8, gap: 16 },
      hit: { w: Math.max(w, 64), h: Math.max(h, 60), ay: 0.86 },
      paint(g) {
        wash(g, ellipsePoly(w / 2, h * 0.6, w * 0.42, h * 0.32, 12), { color: cols[i], alpha: 0.95, spread: 0.05, seed: i + 3, grain: 0.4 });
        wash(g, ellipsePoly(w * 0.4, h * 0.7, w * 0.3, h * 0.18, 10), { color: PAL.ink, alpha: 0.22, spread: 0.1, seed: i + 5 });
        stroke(g, [[w * 0.08, h * 0.62], [w * 0.2, h * 0.86], [w * 0.5, h * 0.93], [w * 0.8, h * 0.86], [w * 0.92, h * 0.62]], { w: 3, dry: 0.4, alpha: 0.8, seed: i + 7 });
        line(g, [[w * 0.1, h * 0.54], [w * 0.3, h * 0.32], [w * 0.62, h * 0.28], [w * 0.9, h * 0.5]], { w: 1.6, alpha: 0.6, seed: i });
        if (i % 2) dots(g, w * 0.5, h * 0.34, { n: 4, rx: w * 0.16, ry: 3, color: PAL.mossDeep, seed: i + 1, size: [1.2, 2.4] });
      },
    });
    p.rot = p.baseRot = Math.cos(away) * 0.12; // leaning away from it
    p.home = [x, y];
    p.away = away;
    p.onClick = () => {
      p.poke(s, p.awake ? 'chat' : 'grumpy');
      p.wobble(0.8);
      // the others have opinions
      for (const q of s.f.pebbles) {
        if (q === p || Math.hypot(q.x - p.x, q.y - p.y) > 150) continue;
        (async () => {
          await s.wait(0.25 + Math.random() * 0.3);
          q.wake(2);
          q.wobble(0.5);
          s.voice('pebble', 'chat', { x: q.x, pitch: 0.8 + Math.random() * 0.5 });
        })();
      }
    };
    return p;
  });

  const sph = s.add(
    new PerfectThing({
      name: 'sphere',
      x: SPHERE.x,
      y: SPHERE.y,
      tone: 'yu',
      top: SPHERE.r * 2 + 6,
      hit: { r: SPHERE.r + 12, y: -SPHERE.r },
      shape(ctx) {
        sphere(ctx, 0, -SPHERE.r, SPHERE.r);
      },
    }),
  );
  sph.onClick = async () => {
    sph.touch(s);
    // the pebbles shuffle off a little further, and come back when they think nobody is looking
    for (const p of s.f.pebbles) {
      p.wake(3.5);
      p.mood = 'surprised';
      s.tween(p, { x: p.home[0] + Math.cos(p.away) * 16, y: p.home[1] + Math.sin(p.away) * 7 }, 0.25, ease.out);
    }
    s.sfx('roll', { x: SPHERE.x, dur: 0.5 });
    if (s.f.crossed && !s.busy) {
      s.intent++;
      const my = s.intent;
      if (await s.ting.goTo('peb', { cancel: () => s.intent !== my })) await s.cut(() => admire(s));
    }
    await s.wait(2.6);
    for (const p of s.f.pebbles) {
      p.mood = p.name === 'pebble0' || p.name === 'pebble3' ? 'grumpy' : 'calm';
      s.tween(p, { x: p.home[0], y: p.home[1] }, 1.6, ease.io);
    }
  };
  s.f.sphere = sph;
}

function makePool(s) {
  // a hollow rock on the near bank that keeps a little of the stream, and one tadpole
  const pool = s.sprite({
    name: 'pool',
    x: 664,
    y: 1004,
    w: 200,
    h: 96,
    ay: 0.8,
    z: 1004,
    hit: { w: 180, h: 84, ay: 0.78 },
    paint(g, w, h) {
      wash(g, ellipsePoly(w / 2, h * 0.56, w * 0.46, h * 0.36, 14), { color: PAL.inkMid, alpha: 0.82, spread: 0.04, seed: 3, grain: 0.5 });
      wash(g, ellipsePoly(w * 0.34, h * 0.7, w * 0.26, h * 0.2, 10), { color: PAL.ink, alpha: 0.26, spread: 0.1, seed: 4 });
      wash(g, ellipsePoly(w / 2, h * 0.44, w * 0.4, h * 0.25, 14), { color: PAL.inkPale, alpha: 0.9, spread: 0.03, seed: 5 });
      wash(g, ellipsePoly(w / 2, h * 0.45, w * 0.31, h * 0.17, 14), { color: PAL.water, alpha: 0.95, spread: 0.03, seed: 6, grain: 0.1 });
      stroke(g, [[w * 0.04, h * 0.56], [w * 0.14, h * 0.84], [w * 0.5, h * 0.94], [w * 0.86, h * 0.84], [w * 0.96, h * 0.56]], { w: 4.4, dry: 0.4, alpha: 0.85, seed: 7 });
      const rim = [];
      for (let a = 0; a <= TAU + 0.1; a += 0.3) rim.push([w / 2 + Math.cos(a) * w * 0.4, h * 0.44 + Math.sin(a) * h * 0.25]);
      stroke(g, rim, { w: 2.4, dry: 0.3, alpha: 0.7, seed: 8, taper: [0.02, 0.02], tip: [1, 1] });
      dots(g, w * 0.26, h * 0.78, { n: 14, rx: w * 0.2, ry: 8, color: PAL.mossDeep, seed: 2 });
      dots(g, w * 0.8, h * 0.6, { n: 7, rx: 14, ry: 10, color: PAL.moss, seed: 3 });
    },
    drawOver(ctx) {
      // the sky in it, and the tadpole going round
      const t = s.t;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(100, 43, 62, 16, 0, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = rgba('#ffffff', 0.75);
      ctx.lineWidth = 1.6;
      const k = (t * 0.4) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(86, 43, 8 + k * 44, 2 + k * 10, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      const a = t * (0.9 + pool.scare * 4);
      const tx = 100 + Math.cos(a) * 36;
      const ty = 44 + Math.sin(a) * 8;
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 5.4, 4, a + Math.PI / 2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      const b = a - 0.35;
      ctx.quadraticCurveTo(100 + Math.cos(b) * (36 + Math.sin(t * 16) * 4), 44 + Math.sin(b) * 8, 100 + Math.cos(b - 0.3) * 36, 44 + Math.sin(b - 0.3) * 8);
      ctx.stroke();
      ctx.restore();
    },
  });
  pool.scare = 0;
  pool.update = (dt) => (pool.scare = Math.max(0, pool.scare - dt * 0.6));
  pool.onClick = async () => {
    pool.scare = 1;
    if (s.f.crossed || s.f.inWater) {
      s.sfx('drip', { x: pool.x });
      s.ripple(pool.x, pool.y - 34, { r0: 6, r1: 50, squash: 0.3, dur: 0.6, color: PAL.paperLight, width: 2 });
      return;
    }
    if (!(await s.approach('pool'))) return;
    await s.cut(async () => {
      const t = s.ting;
      t.face(pool.x + 40);
      if (t.empty) {
        await t.scoop(2);
        await t.emote('yes');
      } else if (t.has('water')) {
        await t.pourAt(pool.x, pool.y - 34, { all: true });
        s.sfx('splash', { x: pool.x });
      } else {
        // there is a leaf in the way
        s.sfx('drip', { x: pool.x });
        await t.emote('no');
      }
    });
  };
}

function makeStones(s) {
  // the island in the stream: old, mossed, holding up the pole
  const isle = s.spirit({
    name: 'isle',
    x: ISLE.x,
    y: ISLE.y + 12,
    w: 300,
    h: 96,
    ay: 0.9,
    z: 806,
    stay: 3,
    voice: 'stone',
    eyes: { x: 120, y: 56, s: 1.1, gap: 26 },
    hit: { w: 270, h: 70, ay: 0.9 },
    paint(g, w, h) {
      rock(g, 130, h - 12, 240, 62, { seed: 5, moss: 1 });
      rock(g, 242, h - 10, 104, 30, { seed: 7, moss: 0.5 });
      // the shallow where a bird can bathe
      wash(g, ellipsePoly(236, h - 26, 34, 7, 12), { color: PAL.water, alpha: 0.75, spread: 0.06, seed: 9 });
      line(g, [[212, h - 28], [236, h - 31], [258, h - 27]], { w: 1.4, color: '#ffffff', alpha: 0.8, seed: 3 });
    },
  });
  s.f.isle = isle;
  // the boulder on the far bank the jackdaw will sit on
  const boulder = s.spirit({
    name: 'boulder',
    x: 1640,
    y: 836,
    w: 300,
    h: 220,
    ay: 0.95,
    z: 830,
    stay: 3.5,
    voice: 'stone',
    mood: 'grumpy',
    eyes: { x: 150, y: 120, s: 1.5, gap: 34 },
    hit: { w: 240, h: 180, ay: 0.95 },
    paint(g, w, h) {
      rock(g, w / 2, h - 12, 256, 184, { seed: 3, moss: 1, lean: 0.1 });
      dots(g, 90, h - 30, { n: 16, rx: 60, ry: 12, color: PAL.mossDeep, seed: 4 });
    },
  });
  s.f.boulder = boulder;
  s.spirit({
    name: 'rock2',
    x: 1838,
    y: 858,
    w: 200,
    h: 120,
    ay: 0.94,
    z: 840,
    stay: 3,
    voice: 'stone',
    eyes: { x: 104, y: 70, s: 1.0, gap: 24 },
    hit: { w: 170, h: 96, ay: 0.94 },
    paint(g, w, h) {
      rock(g, w / 2, h - 8, 170, 96, { seed: 12, moss: 0.8 });
    },
  });
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'stream',
  act: 1,

  paint(P) {
    paintFar(P.far);
    paintLand(P.mid);
    paintGate(P.mid);
    paintWillow(P.mid);
    paintIsleWater(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    s.f.crossed = false;
    s.f.inWater = false;
    s.f.floated = false;
    s.f.float = null;
    s.f.lean = 0;
    s.f.gale = 0;
    s.f.eddySpin = 1;
    s.f.vaneDir = 'L';
    s.f.wind = { awake: false, dir: 'L' };
    s.f.jdFled = false;

    s.setWalk({
      nodes: {
        in: [-80, 918, 1],
        a: [150, 920, 1],
        plant: [356, 918, 1],
        pool: [596, 928, 1],
        shore: [722, 914, 1],
        eddy: [640, 848, 0.88],
        land: [LAND.x, LAND.y, 1],
        peb: [1560, 916, 1],
        up: [1742, 880, 0.9],
        out: [1930, 800, 0.78],
      },
      edges: [
        ['in', 'a', { id: 'entry' }],
        ['a', 'plant'],
        ['plant', 'pool'],
        ['pool', 'shore'],
        ['shore', 'eddy'],
        ['pool', 'eddy'],
        ['land', 'peb'],
        ['peb', 'up'],
        ['up', 'out'],
      ],
    });

    // the water and the far bank: a touch on either means "I want to be over there"
    s.actor({ name: 'water', x: 0, y: 0, z: 1, hit: { poly: WATER }, onClick: () => (s.f.crossed ? farewell(s) : tryCross(s)) });
    s.actor({ name: 'far', x: 0, y: 0, z: 1, hit: { poly: [[1345, 900], [1325, 820], [1240, 750], [1300, 600], [1990, 430], [1990, 1140], [1250, 1140], [1300, 1030], [1335, 950]] }, onClick: () => tryCross(s) });
    s.actor({
      name: 'exit',
      x: 1880,
      y: 770,
      z: 4,
      enabled: false,
      cursor: 'walk',
      hit: { w: 200, h: 260 },
      onClick: async () => {
        if (!(await s.approach('out'))) return;
        s.exit('bamboo');
      },
    });
    // far down the valley, the ruled stretch and its bridge: touched, it gives what perfect things give
    s.actor({
      name: 'reach',
      x: (REACH.ax + REACH.bx) / 2,
      y: (REACH.ay + REACH.by) / 2 - 6,
      z: 3,
      hit: { w: 250, h: 72 },
      onClick: (sc, a, p) => {
        s.sfx('pure', { tone: 'shang', x: a.x, far: true });
        s.puff(a.x + s._par[0] * 22, a.y - 26, null, { dull: true, r: 12, rise: 30 });
      },
    });
    // the garden gate: somebody is still awake in there
    s.actor({
      name: 'gate',
      x: 30,
      y: 740,
      z: 3,
      hit: { w: 170, h: 250 },
      onClick: () => {
        s.voice('snail', 'happy', { x: 30 });
        s.f.snailPeek = 2.4;
      },
    });
    s.f.snailPeek = 0;
    s.actor({
      name: 'pine',
      x: 1850,
      y: 330,
      z: 3,
      hit: { w: 220, h: 300 },
      onClick: (sc, a, p) => {
        s.sfx('rustle', { x: p.x });
        s.burst('leaf', p.x, p.y, { n: 6, spread: 30, color: PAL.pine, scale: 0.5, dir: [(s.f.lean || 0) * 120, 0] });
      },
    });
    s.actor({
      name: 'snailEyes',
      z: 4,
      update: (dt) => (s.f.snailPeek = Math.max(0, s.f.snailPeek - dt)),
      draw: (ctx) => {
        const k = clamp(Math.min(s.f.snailPeek, 2.4 - s.f.snailPeek) * 4);
        if (k <= 0) return;
        ctx.save();
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const [dx, a] of [[0, -0.2], [20, 0.25]]) {
          const bx = 22 + dx;
          const by = 760;
          const ex = bx + Math.sin(a + Math.sin(s.t * 3 + dx) * 0.15) * 50 * k;
          const ey = by - 50 * k;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx, by - 26 * k, ex, ey);
          ctx.stroke();
          ctx.fillStyle = PAL.paperLight;
          ctx.beginPath();
          ctx.arc(ex, ey, 8, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = PAL.ink;
          ctx.beginPath();
          ctx.arc(ex + 2.5, ey + 1, 3.2, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      },
    });

    s.add(new Flow(s));
    s.add(new Floater(s));
    s.add(new Tufts(s, [[86, 912, 26], [262, 962, 30], [420, 876, 22], [556, 968, 28], [690, 872, 24], [1452, 950, 26], [1660, 902, 22], [1806, 934, 28], [1530, 872, 20]]));
    s.f.willow = s.add(new Willow(s));
    s.add(new Reeds(s, { name: 'reedsNear', x: 770, y: 872, w: 64, h: 190, n: 8, seed: 3 }));
    s.add(new Reeds(s, { name: 'reedsBack', x: 548, y: 762, w: 110, h: 130, n: 9, seed: 5, k: 0.8 }));
    s.add(new Reeds(s, { name: 'reedsFar', x: 1404, y: 872, w: 90, h: 170, n: 8, seed: 8 }));
    s.add(new Reeds(s, { name: 'reedsUp', x: 1150, y: 708, w: 130, h: 96, n: 9, seed: 11, k: 0.7 }));
    s.add(new Butterbur(s));
    s.add(new Dandelion(s, 'dandelion', 250, 900, 92));
    s.add(new Dandelion(s, 'dandelion2', 606, 876, 78));
    makeStones(s);
    makePool(s);
    makePebbles(s);
    s.f.vane = s.add(new Vane(s));
    s.f.windActor = s.add(new Wind(s));
    s.f.turtles = [s.add(new Turtle(s, 0, 884, 1024, 1, 1)), s.add(new Turtle(s, 1, 1024, 1050, 1.08, -1)), s.add(new Turtle(s, 2, 1160, 1018, 0.94, 1))];
    s.f.flies = [s.add(new Dragonfly(s, 0, 870, 760, PAL.rouge)), s.add(new Dragonfly(s, 1, 1420, 690, PAL.malachite))];
    s.add(new Kingfisher(s));

    // the jackdaw, bathing in the island's shallow, and the shard put down where it can keep an eye on it
    s.f.shardOnRock = s.actor({
      name: 'shardOnRock',
      x: ISLE.x + 62,
      y: ISLE.y - 44,
      z: 811,
      hit: { r: 34 },
      draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(-0.5);
        ctx.fillStyle = PAL.glaze;
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-7, -9);
        ctx.lineTo(8, -7);
        ctx.lineTo(10, 3);
        ctx.lineTo(0, 11);
        ctx.lineTo(-8, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = PAL.cobalt;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-5, -4);
        ctx.lineTo(7, -1);
        ctx.stroke();
        const g = Math.max(0, Math.sin(s.t * 2.3)) ** 6;
        ctx.strokeStyle = rgba(PAL.gold, g);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(14 * g - 14 + 14, -14);
        ctx.moveTo(0, -24 - 4 * g);
        ctx.lineTo(0, -6);
        ctx.stroke();
        ctx.restore();
      },
      onClick: async () => {
        // mine, says the jackdaw
        const jd = s.f.jackdaw;
        await jd.caw(s, 1);
        if (s.ting && !s.busy) s.think(s.ting, ['shard']);
      },
    });
    const jd = s.add(new Jackdaw({ x: ISLE.x + 132, y: ISLE.y - 22, dir: -1, carry: null, z: 812 }));
    jd.pokes = 0;
    jd.onClick = async () => {
      if (!s.f.jdFled) {
        // shakes the water off, mostly onto whoever is looking
        bathe(s, 1.6);
        await jd.caw(s, 1);
        if (++jd.pokes >= 3) jackdawFlees(s);
        return;
      }
      await jd.caw(s, 1);
      const nx = clamp(jd.x + (Math.random() < 0.5 ? -44 : 44), 1590, 1690);
      await jd.hopTo(s, nx, 652 + Math.abs(nx - 1642) * 0.12);
      if (s.ting && !s.busy) s.think(s.ting, ['shard']);
    };
    s.f.jackdaw = jd;
    s.f.bathT = 1.2;

    s.placeTing('in', { item: null });
    s.game.audio?.space?.('open');
    s.ambience({ stream: 0.6, birds: 0.4, wind: 0.08 });
    s.music({ mode: 'zhi', mood: 'walk', density: 0.3 });
  },

  async enter(s) {
    const t = s.ting;
    await t.goTo('a', { cancel: () => false });
    s.walk.setOpen('entry', false);
    t.place(s.walk.at('a'));
    await s.wait(0.3);
    bathe(s, 1.4);
    await s.wait(0.5);
    await s.f.jackdaw.caw(s, 1);
    t.lookAt(ISLE.x + 120, ISLE.y - 60);
    await t.emote('startle');
    await s.think(t, ['jackdaw', 'shard']);
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    // how far everything leans: with the wind, harder in a gust
    const w = f.wind;
    const d = DIRS[w.dir];
    const target = w.awake ? (d.y === 0 ? d.x : d.x * 1.1) * (0.62 + 0.38 * Math.sin(s.t * 0.9) ** 2 + f.gale * 0.5) : 0;
    f.lean += (target - f.lean) * Math.min(1, dt * 2.2);
    if (s.ting) s.ting.bubbleUp = s.ting.has('sail') ? 262 : 128; // thoughts go above the sail
    // the jackdaw's bath
    if (!f.jdFled) {
      f.bathT -= dt;
      if (f.bathT <= 0) {
        f.bathT = 2.2 + Math.random() * 2.4;
        bathe(s, 1);
      }
    }
    // a dragonfly likes the fish's nose when nothing else is going on
    const fl = f.flies[0];
    if (!fl.ride) fl.home = f.wind.awake ? [870, 740] : [VANE.x + Math.cos(f.vane.yaw) * 96, VANE.y - 62];
  },

  async onRing(s, tone) {
    const t = s.ting;
    // the turtles forget themselves, the pebbles hop, the sleeper's tail twitches
    for (const tu of s.f.turtles) if (Math.abs(tu.x - t.x) < 520) tu.peek(3, t);
    for (const p of s.f.pebbles) {
      if (Math.hypot(p.x - t.x, p.y - t.y) > 340) continue;
      p.wake(3);
      p.bounce(0.9);
    }
    const w = s.f.windActor;
    if (!w.awake && t.x < 760) {
      w.stir = 1;
      s.f.willow.shake = 0.4;
    }
    if (!s.f.jdFled) s.f.jackdaw.caw(s, 1);
    if (Math.hypot(SPHERE.x - t.x, SPHERE.y - t.y) < 260 && tone) {
      // the sphere has nothing to say to that
      await s.wait(0.3);
      s.puff(SPHERE.x, SPHERE.y - 70, null, { dull: true });
    }
  },

  hint(s) {
    const t = s.ting;
    if (s.f.crossed) return ['cup', 'arrow', 'mountain'];
    if (t.has('water')) return ['cupWater', 'no'];
    if (!t.has('sail')) return ['leaf', 'arrow', 'cup'];
    if (!s.f.wind.awake) return ['dandelion', 'arrow', 'wind'];
    if (s.f.vaneDir !== 'R') return ['vane', 'arrow', 'mountain'];
    return ['sail', 'arrow', 'mountain'];
  },

  solve: [
    async (s) => s.click('plant'),
    async (s) => {
      await s.click('dandelion');
      await s.until(() => s.f.wind.awake && !s.f.windActor.waking);
    },
    async (s) => {
      await s.click('vane');
      await s.until(() => !s.f.vane.turning);
      await s.click('vane');
      await s.until(() => !s.f.vane.turning && s.f.wind.dir === 'R');
    },
    async (s) => {
      await s.click('water');
      await s.until(() => s.f.crossed && !s.busy);
    },
    async (s) => s.click('exit'),
  ],
};

/** The jackdaw's bath: a dip, a shudder, water everywhere. */
function bathe(s, k = 1) {
  const jd = s.f.jackdaw;
  if (!jd || jd.dead || s.f.jdFled) return;
  jd._qv += 4 * k;
  (async () => {
    await s.run(0.5, (u) => (jd.lurch = Math.sin(u * Math.PI * 4) * 0.8 * k));
    jd.lurch = 0;
  })();
  s.burst('drop', jd.x - 6, jd.y - 30, { n: Math.round(9 * k), spread: 22 });
  s.ripple(jd.x - 20, jd.y - 4, { r0: 10, r1: 60, squash: 0.25, dur: 0.7, color: PAL.paperLight, width: 2 });
  s.sfx('drip', { x: jd.x });
}

/** Touching the water once across: there is no going back just now, and no wish to. */
async function farewell(s) {
  if (s.busy) return;
  const t = s.ting;
  t.face(1900);
  await s.think(t, ['arrow', 'mountain'], { dur: 1.8 });
}
