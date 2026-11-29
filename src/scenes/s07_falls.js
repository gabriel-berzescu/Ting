// Act two, scene seven: THE FALLS. Dusk is beginning.
//
// A waterfall, left unpainted as painters leave falling water: only the rock beside it is ink. In the white of it, if you
// look, a great face is asleep. This is the Dragon Gate: the carp that leaps it becomes a dragon. One small carp means to.
//
//   1. The carp is stranded in a drying puddle. Touch it: the bowl scoops it up with the last of its water.
//   2. Carry it to the pool and pour it in. It tries the falls at once, and fails, and tries, and fails.
//   3. Three frogs sit dried out on three rocks. Water one (the pool is the water; a full bowl does for two frogs) and it
//      wakes, green again, and croaks its note. The frogs that are awake cheer in a rising phrase, and with each new voice
//      the carp gains a ledge and waits there.
//   4. With three voices it clears the gate, and what comes back over the lip is a small, delighted water dragon.
//   5. Touch the dragon: it takes the bowl on its back and swims up the falls into the mist.
//
// Toys: the face in the falls (touched, it opens its eyes and the water slows to look at you); the carved stone that
// remembers the legend; three lily pads that are three drops of the scale; a crab; the cattails; the mud of the puddle;
// the frogs themselves, once awake; the jackdaw on the cliff. No perfect thing here: this scene is all alive.
//
// Icons registered here: gate, frogSing.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, dots, line, quickStroke, ellipsePoly, glow } from '../art/brush.js';
import { mountain, mist, rock, theCircle, water } from '../art/landscape.js';
import { pine as kitPine, grass, fern, moss, reeds } from '../art/plants.js';
import { rng, TAU, clamp, lerp } from '../art/rng.js';
import { Actor, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { Dragon } from '../cast/dragon.js';

const CIRCLE = { x: 330, y: 200, r: 138 };
const POOL = { x: 1170, y: 840, rx: 480, ry: 70 };
const PUDDLE = { x: 330, y: 952 };
const FOOT = { x: 1222, y: 792 }; // where the falls meet the pool
const FACE = { x: 1222, y: 310, gap: 150 };
// where the carp waits: the pool, two ledges, the gate
const LEDGES = [{ x: 1222, y: 806 }, { x: 1120, y: 592 }, { x: 1320, y: 416 }, { x: 1226, y: 150 }];
// the band of bare paper, by its two edges (bottom to top)
const BAND_L = [[1056, 776], [1040, 690], [1062, 612], [1052, 520], [1070, 420], [1048, 300], [1064, 200], [1044, 130], [1052, 40], [1046, -60]];
const BAND_R = [[1380, 776], [1396, 680], [1376, 560], [1392, 470], [1372, 330], [1390, 220], [1404, 130], [1394, 40], [1398, -60]];
const ROCKS = [
  { x: 800, y: 940, w: 156, h: 74 },
  { x: 1150, y: 948, w: 124, h: 58 },
  { x: 1500, y: 942, w: 150, h: 70 },
];
const FROGS = [
  { k: 1.5, tone: 'gong' },
  { k: 1.0, tone: 'zhi' },
  { k: 1.25, tone: 'jue' },
];
const RISING = [0, 2, 1]; // the frogs in order of pitch
const EYE_COL = mix(PAL.indigoPale, PAL.paper, 0.22);

// ------------------------------------------------------------------ pictograms

registerIcon('gate', (c, t = 0) => {
  // two rocks and the white water between them
  c.fillStyle = PAL.inkSoft;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 9, 28);
    c.lineTo(s * 11, -8);
    c.lineTo(s * 17, -26);
    c.lineTo(s * 29, -14);
    c.lineTo(s * 30, 28);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = PAL.water;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  for (const x of [-5, 0, 5]) {
    const k = (t * 1.2 + x * 0.13 + 1) % 1;
    c.beginPath();
    c.moveTo(x, -22 + k * 30);
    c.lineTo(x, -12 + k * 30);
    c.stroke();
  }
});
registerIcon('frogSing', (c) => {
  c.fillStyle = PAL.moss;
  c.beginPath();
  c.ellipse(-4, 10, 22, 14, 0, 0, TAU);
  c.fill();
  for (const x of [-15, 7]) {
    c.beginPath();
    c.arc(x, -5, 8.5, 0, TAU);
    c.fill();
  }
  c.strokeStyle = PAL.ink;
  c.lineWidth = 2.8;
  c.beginPath();
  c.ellipse(-4, 10, 22, 14, 0, 0, TAU);
  c.stroke();
  c.fillStyle = PAL.ink;
  for (const x of [-15, 7]) {
    c.beginPath();
    c.arc(x, -5, 3.2, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#e9ecc0';
  c.beginPath();
  c.ellipse(-4, 17, 11, 7, 0, 0, TAU);
  c.fill();
  c.stroke();
  const g = c.createRadialGradient(20, -18, 1, 20, -18, 11);
  g.addColorStop(0, rgba(PAL.malachite, 1));
  g.addColorStop(1, rgba(PAL.malachite, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(20, -18, 11, 0, TAU);
  c.fill();
});

// ------------------------------------------------------------------ painting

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
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function tracePath(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) c.lineTo(p[0], p[1]);
  c.closePath();
}

function paintFar(g) {
  // the last warmth low in the sky, and the Circle, large now
  glow(g, 260, 560, 760, PAL.rouge, 0.16);
  glow(g, 560, 380, 520, PAL.gamboge, 0.07);
  theCircle(g, CIRCLE.x, CIRCLE.y, CIRCLE.r, { sky: 1, skyColor: PAL.indigo, seed: 5 });
  mountain(g, { peaks: [[90, 250, 230], [470, 190, 210]], baseY: 700, color: PAL.indigoPale, alpha: 0.42, seed: 14, texture: 0.25, shade: 0.35, x1: 800 });
  mist(g, { x: 330, y: 690, w: 1000, h: 90, seed: 3, alpha: 0.85 });
  mountain(g, { peaks: [[-30, 210, 260], [610, 150, 190]], baseY: 800, color: PAL.indigo, alpha: 0.34, seed: 8, texture: 0.4, trees: 0.6, shade: 0.35, x1: 800 });
  mist(g, { x: 330, y: 800, w: 1000, h: 110, seed: 4, alpha: 0.9 });
  // a line of birds going home
  for (let i = 0; i < 5; i++) line(g, [[560 + i * 26, 330 - i * 9 - 4], [566 + i * 26, 334 - i * 9], [573 + i * 26, 329 - i * 9]], { w: 1.8, color: PAL.inkSoft, alpha: 0.7, seed: i, jitter: 0 });
}

function paintWall(g, poly, edge, seed, side) {
  const R = rng(seed * 101);
  const col = mix(PAL.inkSoft, PAL.indigo, 0.3);
  solid(g, poly, '#d9d1c4');
  wash(g, poly, { color: col, alpha: 0.74, spread: 0.005, layers: 12, grain: 0.5, seed });
  // darkest beside the white, so the white sings
  const strip = [...edge, ...edge.map((p) => [p[0] - side * 110, p[1]]).reverse()];
  wash(g, strip, { color: PAL.ink, alpha: 0.4, spread: 0.12, seed: seed + 1, grain: 0.5 });
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const p of poly) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
  }
  for (let i = 0; i < 70; i++) {
    const x = R.r(x0, x1);
    const y = R.r(-30, 760);
    const len = R.r(34, 110);
    if (!inPoly(x, y, poly) || !inPoly(x - len * 0.2, y + len, poly)) continue;
    stroke(g, [[x, y], [x - len * 0.2, y + len * 0.5], [x - len * 0.12, y + len]], { w: R.r(5, 15), color: PAL.ink, alpha: R.r(0.16, 0.42), dry: 0.65, taper: [0.05, 0.6], seed: i + seed * 9, core: 0 });
  }
  stroke(g, edge, { w: 6, color: PAL.ink, alpha: 0.9, dry: 0.4, seed: seed + 2, wobble: 0.9, taper: [0.01, 0.01], tip: [1, 1] });
  // wet streaks down the rock next to the water
  for (let i = 0; i < 9; i++) {
    const k = R.r(0.05, 0.9);
    const j = Math.floor(k * (edge.length - 1));
    const p = edge[j];
    line(g, [[p[0] - side * R.r(8, 40), p[1] - 20], [p[0] - side * R.r(8, 40), p[1] + R.r(40, 110)]], { w: R.r(1.4, 3), color: PAL.ink, alpha: 0.4, seed: i + seed });
  }
}

function paintMid(g) {
  const R = rng(712);
  // the pool, reaching back under the feet of the rock
  const ell = ellipsePoly(POOL.x, POOL.y, POOL.rx, POOL.ry, 40);
  const back = [[690, 842], [700, 776], [1650, 776], [1650, 842]];
  solid(g, back, '#cbd6d6');
  solid(g, ell, '#cbd6d6');
  wash(g, back, { color: PAL.water, alpha: 0.5, spread: 0.01, seed: 2, grain: 0.3 });
  water(g, ell, { color: PAL.water, alpha: 0.5, seed: 3, lines: 26 });
  wash(g, ellipsePoly(POOL.x - 40, POOL.y - 6, 330, 40, 20), { color: PAL.indigo, alpha: 0.36, spread: 0.1, seed: 4, grain: 0.3 });
  // the white comes down into it
  wash(g, [[1070, 776], [1370, 776], [1330, 850], [1230, 868], [1110, 850]], { color: PAL.paperLight, alpha: 0.75, spread: 0.12, seed: 5, grain: 0.2, fade: { from: [0, 780], to: [0, 868], a0: 1, a1: 0 } });

  // the rock on either side: this is what is painted. The water is what is left.
  const silL = [[880, -60], [850, 80], [800, 200], [832, 330], [770, 450], [730, 560], [690, 680], [662, 776]];
  const left = [...silL, [700, 794], [900, 782], ...BAND_L];
  paintWall(g, left, BAND_L, 3, 1);
  stroke(g, silL, { w: 8, color: PAL.ink, alpha: 0.88, dry: 0.5, seed: 31, wobble: 1, taper: [0.02, 0.04] });
  const right = [...BAND_R.slice().reverse(), [1500, 782], [1650, 794], [1968, 806], [1968, -60]];
  paintWall(g, right, BAND_R, 5, -1);
  // the lip of the gate, and the two horns of rock that are its posts
  stroke(g, [[1050, 182], [1140, 164], [1230, 158], [1320, 164], [1400, 180]], { w: 5, color: PAL.inkSoft, alpha: 0.7, dry: 0.5, seed: 7, taper: [0.1, 0.1] });
  for (const [x, s] of [[1046, 1], [1400, -1]]) {
    const horn = [[x - s * 40, 190], [x - s * 30, 90], [x - s * 6, 34], [x + s * 16, 70], [x + s * 22, 150], [x + s * 10, 200]];
    solid(g, horn, '#cfc7ba');
    wash(g, horn, { color: PAL.ink, alpha: 0.72, spread: 0.03, seed: x, grain: 0.5 });
    stroke(g, [horn[1], horn[2], horn[3], horn[4]], { w: 5, color: PAL.ink, alpha: 0.85, dry: 0.4, seed: x + 1 });
    dots(g, x - s * 6, 40, { n: 8, rx: 14, ry: 5, color: PAL.mossDeep, seed: x });
  }
  // green things that live in spray
  for (const [x, y, w] of [[790, 206, 70], [760, 456, 60], [1470, 300, 90], [1600, 520, 110], [900, 640, 80], [1700, 700, 100], [1480, 660, 70]]) {
    stroke(g, [[x - w / 2, y + 3], [x, y - 2], [x + w / 2, y + 4]], { w: 7, color: PAL.ink, alpha: 0.8, dry: 0.4, seed: x });
    dots(g, x, y - 5, { n: 10, rx: w * 0.42, ry: 4, color: PAL.mossDeep, seed: x + 1 });
    dots(g, x + 6, y - 8, { n: 6, rx: w * 0.3, ry: 3, color: PAL.moss, seed: x + 2 });
    if (w > 80) fern(g, x + 10, y - 2, { seed: x, h: 34, n: 4, alpha: 0.8 });
  }
  kitPine(g, 800, 204, 150, { seed: 5, lean: -0.8, crooked: 1.5, spread: 0.55, alpha: 0.9 });
  kitPine(g, 1610, 524, 120, { seed: 9, lean: 0.5, crooked: 1.3, alpha: 0.8 });
  mist(g, { x: 1700, y: 120, w: 600, h: 110, seed: 9, alpha: 0.7 });
  mist(g, { x: 900, y: 60, w: 300, h: 80, seed: 10, alpha: 0.5 });
  // spray where the rock meets the pool
  mist(g, { x: 1222, y: 778, w: 520, h: 60, seed: 11, alpha: 0.9 });
  mist(g, { x: 880, y: 778, w: 420, h: 26, seed: 12, alpha: 0.3 });
  mist(g, { x: 1600, y: 784, w: 420, h: 26, seed: 13, alpha: 0.3 });

  // the near shore
  const shore = [[-60, 884], [280, 890], [560, 896], [692, 868]];
  for (let a = Math.PI; a >= -0.001; a -= Math.PI / 24) shore.push([POOL.x + Math.cos(a) * POOL.rx, POOL.y + Math.sin(a) * POOL.ry]);
  const top = shore.slice();
  top.push([1760, 852], [1968, 846]);
  const poly = [...top, [1968, 1146], [-60, 1146]];
  solid(g, poly, '#e2d6bc');
  wash(g, poly, { color: mix(PAL.clay, PAL.inkMist, 0.4), alpha: 0.5, spread: 0.006, layers: 12, seed: 14, grain: 0.45 });
  wash(g, [[-60, 1000], [500, 1010], [1100, 1040], [1700, 1012], [1968, 1000], [1968, 1146], [-60, 1146]], { color: PAL.mossDeep, alpha: 0.34, spread: 0.06, seed: 15, grain: 0.5 });
  wash(g, [[-60, 900], [300, 906], [300, 950], [-60, 960]], { color: PAL.moss, alpha: 0.36, spread: 0.12, seed: 16, grain: 0.5 });
  wash(g, [[1560, 880], [1968, 866], [1968, 950], [1600, 960]], { color: PAL.moss, alpha: 0.36, spread: 0.12, seed: 17, grain: 0.5 });
  // wet sand along the water's edge
  wash(g, [...top.slice(3, 29), ...top.slice(3, 29).map((p) => [p[0], p[1] + 26]).reverse()], { color: PAL.umber, alpha: 0.2, spread: 0.02, seed: 18, grain: 0.4 });
  stroke(g, top, { w: 6, dry: 0.45, alpha: 0.85, seed: 19, wobble: 0.8, taper: [0.02, 0.05] });
  // the path worn along the shore
  wash(g, [[-60, 968], [300, 962], [700, 970], [1000, 956], [1400, 962], [1760, 968], [1760, 1004], [1400, 998], [1000, 992], [700, 1004], [300, 1000], [-60, 1004]], { color: PAL.paperLight, alpha: 0.45, spread: 0.08, seed: 20, grain: 0.4 });
  // the puddle's bed: mud that has dried and cracked around what water is left
  wash(g, ellipsePoly(PUDDLE.x, PUDDLE.y, 118, 30, 18), { color: PAL.umber, alpha: 0.5, spread: 0.07, seed: 21, grain: 0.5 });
  wash(g, ellipsePoly(PUDDLE.x, PUDDLE.y, 150, 40, 18), { color: PAL.clay, alpha: 0.34, spread: 0.1, seed: 22, grain: 0.5 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + R.r(-0.1, 0.1);
    const r0 = R.r(0.72, 0.9);
    const r1 = R.r(1.05, 1.35);
    line(g, [[PUDDLE.x + Math.cos(a) * 118 * r0, PUDDLE.y + Math.sin(a) * 30 * r0], [PUDDLE.x + Math.cos(a + 0.08) * 118 * (r0 + r1) * 0.5, PUDDLE.y + Math.sin(a + 0.08) * 30 * (r0 + r1) * 0.5], [PUDDLE.x + Math.cos(a) * 118 * r1, PUDDLE.y + Math.sin(a) * 30 * r1]], { w: 1.6, color: PAL.umber, alpha: 0.7, seed: i });
  }
  // the three rocks the frogs chose
  ROCKS.forEach((r, i) => rock(g, r.x, r.y, r.w, r.h, { seed: i * 3 + 4, moss: 0.7, lean: i === 1 ? 0.2 : -0.1 }));
  // other stones, grass, cattails
  rock(g, 640, 918, 70, 30, { seed: 21, moss: 0.4 });
  rock(g, 1668, 902, 90, 44, { seed: 23, moss: 0.8 });
  rock(g, 1860, 930, 150, 90, { seed: 25, moss: 0.6 });
  reeds(g, 96, 898, { n: 9, h: 190, w: 130, seed: 3, heads: 0.9 });
  reeds(g, 1790, 880, { n: 7, h: 150, w: 100, seed: 5, heads: 0.8 });
  for (let i = 0; i < 16; i++) {
    const x = R.r(-40, 1900);
    if (Math.abs(x - PUDDLE.x) < 170) continue;
    grass(g, x, R.r(1010, 1060), { n: R.i(3, 6), h: R.r(14, 30), seed: i, alpha: 0.7 });
  }
  moss(g, 560, 1050, 240, { h: 30, seed: 6 });
  moss(g, 1320, 1056, 280, { h: 30, seed: 7 });
  for (let i = 0; i < 10; i++) dots(g, R.r(40, 1880), R.r(1000, 1090), { n: 8, rx: 60, ry: 10, color: PAL.mossDeep, alpha: [0.2, 0.5], seed: i + 40 });
  for (let i = 0; i < 12; i++) {
    const x = R.r(380, 1800);
    wash(g, ellipsePoly(x, R.r(920, 960), R.r(5, 11), R.r(3, 6), 8), { color: PAL.inkMid, alpha: 0.6, spread: 0.1, layers: 6, seed: i + 70 });
  }
}

function paintNear(g) {
  // the top of the falls is lost in mist
  mist(g, { x: 1222, y: 30, w: 900, h: 120, seed: 3, alpha: 0.95 });
  mist(g, { x: 1222, y: 96, w: 560, h: 60, seed: 4, alpha: 0.6 });
  rock(g, -20, 1130, 320, 140, { seed: 12, color: PAL.inkSoft, alpha: 0.95, moss: 0.6 });
  fern(g, 210, 1124, { seed: 3, h: 150, n: 6, color: PAL.pine, alpha: 0.95 });
  rock(g, 1900, 1136, 360, 150, { seed: 15, color: PAL.inkSoft, alpha: 0.95, moss: 0.5, lean: -0.2 });
  grass(g, 1730, 1104, { n: 9, h: 110, seed: 6, color: PAL.pine, alpha: 0.9 });
  reeds(g, 1640, 1120, { n: 5, h: 170, w: 90, seed: 8, color: PAL.pine, alpha: 0.9, heads: 1 });
}

// ------------------------------------------------------------------ the falling water, and who is asleep in it

class Falls extends Actor {
  constructor(sc) {
    super({ name: 'falls', x: FACE.x, y: FACE.y, z: 90 });
    this.sc = sc;
    this.awake = false;
    this.left = 0;
    this.eye = 0;
    this.mood = 'calm';
    this.flow = 1; // how fast the water falls (it slows to look at you)
    this.ph = 0;
    this._look = [0, 0];
    this._blink = 4;
    this._blinking = 0;
    const R = rng(55);
    this.streaks = [];
    for (let i = 0; i < 34; i++) this.streaks.push({ u: R.f(), v: R.r(360, 640), len: R.r(60, 190), ph: R.r(0, 900), w: R.r(1.6, 4), a: R.r(0.18, 0.42) });
    this.band = [...BAND_L, ...BAND_R.slice().reverse()];
    this.hit = (px, py) => py > 190 && py < 760 && inPoly(px, py, this.band);
    this.onClick = () => this.touched();
  }
  wake(sec = 6, mood = 'calm') {
    this.awake = true;
    this.left = sec;
    this.mood = mood;
  }
  async touched() {
    const s = this.sc;
    const was = this.eye > 0.5;
    this.wake(6);
    if (!was) {
      s.sfx('sigh', { kind: 'well', x: this.x });
      s.voice('well', 'wake', { x: this.x });
    } else s.voice('well', 'chat', { x: this.x });
    s.burst('steam', FOOT.x, FOOT.y - 10, { n: 10, spread: 90 });
  }
  update(dt, s) {
    if (this.awake) {
      this.left -= dt;
      if (this.left <= 0) this.awake = false;
    }
    this.eye += clamp((this.awake ? 1 : 0) - this.eye, -dt * 0.7, dt * 0.9);
    this.flow += ((this.awake ? 0.22 : 1) - this.flow) * Math.min(1, dt * 2);
    this.ph += dt * this.flow;
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.3;
        this._blink = 3 + Math.random() * 5;
      }
    }
    const p = s.game.pointer;
    let lx = 0;
    let ly = 0;
    if (p.seen && this.awake) {
      const dx = p.x - FACE.x;
      const dy = p.y - FACE.y;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 300);
      lx = (dx / d) * m;
      ly = (dy / d) * m;
    }
    this._look[0] += (lx - this._look[0]) * Math.min(1, dt * 2.5);
    this._look[1] += (ly - this._look[1]) * Math.min(1, dt * 2.5);
  }
  draw(ctx, s) {
    const t = s.t;
    ctx.save();
    tracePath(ctx, this.band);
    ctx.clip();
    // threads of falling water: the only marks on the white
    ctx.lineCap = 'round';
    const span = 780;
    for (const k of this.streaks) {
      const yb = 170 + ((this.ph * k.v + k.ph) % span);
      const edge = Math.min(k.u, 1 - k.u);
      const x = 1066 + k.u * 310 + Math.sin(yb * 0.01 + k.ph) * 5;
      ctx.strokeStyle = rgba(edge < 0.14 ? PAL.inkPale : '#8fb0bf', k.a * (edge < 0.14 ? 1.2 : 1) * clamp((yb - 170) / 60));
      ctx.lineWidth = k.w;
      ctx.beginPath();
      ctx.moveTo(x, yb - k.len);
      ctx.lineTo(x + Math.sin((yb + 60) * 0.01 + k.ph) * 2, yb);
      ctx.stroke();
    }
    // the face: two eyes, shut, that you might take for the shadows of water
    const e = this.eye;
    for (const sd of [-1, 1]) {
      const ex = FACE.x + (sd * FACE.gap) / 2;
      if (e < 0.98) {
        ctx.strokeStyle = rgba(PAL.indigo, 0.19 * (1 - e));
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(ex, FACE.y - 22, 44, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
        ctx.strokeStyle = rgba(PAL.indigo, 0.1 * (1 - e));
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ex, FACE.y - 84, 60, Math.PI * 0.32, Math.PI * 0.68);
        ctx.stroke();
      }
    }
    if (e > 0.02) {
      // (one flat pale colour, not a transparency: drawEyes resets the alpha between the two eyes)
      const open = this._blinking > 0 && e > 0.6 ? 0.1 : e;
      drawEyes(ctx, FACE.x, FACE.y, { s: 6.2, gap: FACE.gap / 6.2, open, look: this._look, mood: e > 0.6 ? this.mood : 'calm', color: EYE_COL, glint: PAL.paperLight });
    }
    ctx.restore();
    // spray, breathing at the foot
    for (let i = 0; i < 7; i++) {
      const k = (t * 0.5 + i / 7) % 1;
      const x = FOOT.x + Math.sin(i * 2.4) * 130;
      const r = 40 + k * 60;
      glow(ctx, x, FOOT.y - 6 - k * 26, r, PAL.paperLight, 0.5 * Math.sin(Math.PI * k));
    }
    // rings going out across the pool
    ctx.strokeStyle = rgba(PAL.paperLight, 0.7);
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.3 * (0.4 + 0.6 * this.flow) + i / 3) % 1;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.beginPath();
      ctx.ellipse(FOOT.x, FOOT.y + 24 + k * 16, 90 + k * 250, 10 + k * 34, 0, 0.08, Math.PI - 0.08);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ the carp

function drawCarp(ctx, o = {}) {
  const { wag = 0, mouth = 0, mood = 'calm', open = 1, look = [0, 0] } = o;
  const w = Math.sin(wag) * 7;
  ctx.fillStyle = PAL.ember;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  // tail
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-30, -5 + w * 0.3, -41, -14 + w);
  ctx.quadraticCurveTo(-35, w, -41, 14 + w);
  ctx.quadraticCurveTo(-30, 5 + w * 0.3, -20, 0);
  ctx.fill();
  ctx.stroke();
  // back fin
  ctx.beginPath();
  ctx.moveTo(-12, -9);
  ctx.quadraticCurveTo(-2, -24, 10, -11);
  ctx.fill();
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 12.5, 0, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#f6efe2';
  ctx.beginPath();
  ctx.ellipse(-5, 7, 14, 6.5, 0.1, 0, TAU);
  ctx.ellipse(14, -3, 10, 8, -0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 12.5, 0, 0, TAU);
  ctx.stroke();
  // side fin
  ctx.fillStyle = PAL.rouge;
  ctx.beginPath();
  ctx.moveTo(3, 7);
  ctx.quadraticCurveTo(-3, 18 + w * 0.4, -11, 13);
  ctx.quadraticCurveTo(-3, 9, 3, 7);
  ctx.fill();
  // two small barbels: it has dragon in it already
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(23, 4);
  ctx.quadraticCurveTo(27, 9, 25, 13 + w * 0.2);
  ctx.stroke();
  // mouth
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.ellipse(24.5, 1.5, 1.4 + mouth * 1.6, 1.4 + mouth * 3, 0, 0, TAU);
  ctx.fill();
  drawEyes(ctx, 13, -3.5, { s: 0.82, gap: 10.5, open, mood, look });
}

class Carp extends Actor {
  constructor(sc) {
    super({ name: 'carp', x: PUDDLE.x + 6, y: PUDDLE.y - 4, z: PUDDLE.y + 2 });
    this.sc = sc;
    this.st = 'puddle'; // 'puddle' | 'bowl' | 'swim' | 'air' | 'ledge' | 'gone'
    this.k = 1.25;
    this.dir = 1;
    this.rot = 0;
    this.wag = 0;
    this.wagV = 3;
    this.mood = 'sad';
    this.flop = 0;
    this.flopT = 2;
    this.swimA = 2.6;
    this.ledge = 0;
    this.busy = false;
    this.retry = 9;
    this.bubbleUp = 70;
    this.hit = (px, py) => this.st !== 'bowl' && this.st !== 'gone' && Math.hypot(px - this.x, py - this.y) < 46;
    this.onClick = () => this.touched();
  }

  async touched() {
    const s = this.sc;
    const t = s.ting;
    const f = s.f;
    if (this.st === 'puddle') {
      if (!(await s.approach('puddle'))) return;
      await s.cut(async () => {
        t.face(this.x);
        if (!t.empty && !t.has('water')) {
          await t.emote('no');
          return;
        }
        // up it comes, with the last of its puddle
        t.item = null;
        this.st = 'bowl';
        f.puddle = 0;
        await t.scoop(2, 'fish');
        s.voice('carp', 'surprised', { x: t.x });
        await t.emote('yes');
        await s.think(t, ['fish', 'arrow', 'gate'], { dur: 2.4 });
      });
      return;
    }
    if (this.busy || s.busy) return;
    if (this.st === 'swim' || this.st === 'ledge') {
      // it tries again, because somebody is watching
      s.voice('carp', 'chat', { x: this.x });
      await this.attempt(s, 0.5 + Math.random() * 0.2);
    }
  }

  /** Where it rests on ledge i (0 is the pool, under the falls). */
  base(i = this.ledge) {
    return LEDGES[i];
  }

  /** Up the falling water from where it is toward the next ledge: `frac` of the way (1 lands it). */
  async leap(s, frac = 1) {
    const from = this.ledge === 0 ? { x: FOOT.x + (this.x < FOOT.x ? -30 : 30), y: LEDGES[0].y } : this.base();
    const to = LEDGES[this.ledge + 1];
    if (this.st === 'swim') {
      // a run-up
      this.st = 'dash';
      const x0 = this.x;
      const y0 = this.y;
      this.dir = from.x > x0 ? 1 : -1;
      this.wagV = 22;
      await s.run(0.5, (k) => {
        this.x = lerp(x0, from.x, k);
        this.y = lerp(y0, from.y, k);
      }, ease.in);
    }
    this.st = 'air';
    this.z = 140;
    this.wagV = 30;
    s.sfx('splash', { x: from.x, vel: 0.5 });
    s.burst('drop', from.x, from.y - 6, { n: 8, spread: 12, dir: [0, -90] });
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    this.rot = Math.atan2(dy, dx);
    await s.run(
      0.45 + 0.75 * frac,
      (k) => {
        const q = k * frac;
        this.x = from.x + dx * q + Math.sin(k * 10) * 5;
        this.y = from.y + dy * q - Math.sin(Math.PI * q) * 20;
      },
      frac < 1 ? ease.out : ease.io,
    );
    if (frac >= 1) return true;
    // not this time: it swims on the spot with all its heart, and the water wins
    this.mood = 'surprised';
    const x1 = this.x;
    const y1 = this.y;
    s.voice('carp', 'surprised', { x: this.x });
    await s.run(0.8, (k) => {
      this.x = x1 + Math.sin(k * 30) * 4;
      this.y = y1 + k * k * 34;
      if (Math.random() < 0.3) s.burst('drop', this.x, this.y, { n: 1, scale: 0.6 });
    });
    const x2 = this.x;
    const y2 = this.y;
    const r0 = this.rot;
    this.wagV = 6;
    await s.run(0.5, (k) => {
      this.x = lerp(x2, from.x, k);
      this.y = lerp(y2, from.y, k * k);
      this.rot = r0 + k * 5;
    });
    this.rot = 0;
    s.sfx('plop', { x: from.x });
    s.burst('drop', from.x, from.y - 4, { n: 9, spread: 14 });
    s.ripple(from.x, from.y, { r0: 8, r1: 70, squash: 0.3, dur: 0.8, color: PAL.paperLight, width: 2 });
    this.settle();
    this.mood = 'sad';
    return false;
  }

  /** Back to waiting where it belongs. */
  settle() {
    this.wagV = 3;
    this.rot = 0;
    if (this.ledge === 0) {
      this.st = 'swim';
      this.swimA = this.x < FOOT.x ? 2.2 : 0.9;
      this.z = 801;
    } else {
      this.st = 'ledge';
      const b = this.base();
      this.x = b.x;
      this.y = b.y;
      this.z = 140;
    }
  }

  /** A try that fails. */
  async attempt(s, frac) {
    if (this.busy || this.st === 'gone') return;
    this.busy = true;
    try {
      await this.leap(s, frac);
      await s.wait(0.5);
      this.mood = 'calm';
    } finally {
      this.busy = false;
      this.retry = 8 + Math.random() * 5;
    }
  }

  /** A try that lands, one ledge up. */
  async climb(s) {
    this.busy = true;
    try {
      this.mood = 'happy';
      await this.leap(s, 1);
      this.ledge += 1;
      s.f.ledge = this.ledge;
      if (this.ledge >= 3) return;
      this.settle();
      const sh = s.f.shelves[this.ledge - 1];
      sh.dip = 1;
      s.sfx('plop', { x: this.x });
      s.burst('drop', this.x, this.y - 8, { n: 8, spread: 14 });
      s.voice('carp', 'happy', { x: this.x });
      s.stinger('step');
      await s.wait(0.9);
      this.mood = 'calm';
    } finally {
      this.busy = false;
      this.retry = 9 + Math.random() * 5;
    }
  }

  update(dt, s) {
    this.wag += dt * this.wagV;
    if (this.st === 'puddle') {
      this.flopT -= dt;
      this.flop = Math.max(0, this.flop - dt * 2.4);
      if (this.flopT <= 0) {
        this.flopT = 1.6 + Math.random() * 2.4;
        this.flop = 1;
        this.wagV = 16;
        s.sfx('plop', { x: this.x, vel: 0.3 });
        s.burst('drop', this.x, this.y - 4, { n: 2, spread: 10, scale: 0.7 });
      }
      this.wagV += (2.5 - this.wagV) * Math.min(1, dt * 2);
    } else if (this.st === 'swim') {
      this.swimA += dt * 0.42;
      const px = this.x;
      this.x = POOL.x - 40 + Math.cos(this.swimA) * 250;
      this.y = POOL.y + 4 + Math.sin(this.swimA) * 24;
      if (Math.abs(this.x - px) > 0.01) this.dir = this.x > px ? 1 : -1;
      this.z = 801;
    }
    // it does not give up
    if ((this.st === 'swim' || this.st === 'ledge') && !this.busy && !s.busy && s.f.tried && !s.f.encouraging) {
      this.retry -= dt;
      if (this.retry <= 0) this.attempt(s, 0.3 + Math.random() * 0.3);
    }
  }

  draw(ctx, s) {
    if (this.st === 'bowl' || this.st === 'gone') return;
    const t = s.t;
    const k = this.k;
    ctx.save();
    if (this.st === 'puddle') {
      ctx.translate(this.x, this.y - this.flop * 16 * Math.sin(this.flop * Math.PI));
      ctx.rotate(-0.1 + Math.sin(this.flop * 9) * 0.3 * this.flop);
      ctx.scale(k, k);
      drawCarp(ctx, { wag: this.wag, mouth: 0.5 + 0.5 * Math.sin(t * 5), mood: 'sad' });
      // what water it has left laps at its belly
      ctx.fillStyle = rgba(PAL.water, 0.55);
      ctx.beginPath();
      ctx.ellipse(0, 12, 34, 5, 0, 0, TAU);
      ctx.fill();
    } else if (this.st === 'swim' || this.st === 'dash') {
      ctx.translate(this.x, this.y);
      ctx.scale(k * this.dir, k);
      drawCarp(ctx, { wag: this.wag, mood: this.mood, look: [0.4, -0.8] });
      // half under
      ctx.fillStyle = rgba(PAL.water, 0.62);
      ctx.beginPath();
      ctx.ellipse(-4, 12, 42, 10, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.paperLight, 0.8);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-4, 4, 40 + Math.sin(t * 3) * 3, 5, 0, Math.PI * 0.05, Math.PI * 0.95);
      ctx.stroke();
    } else if (this.st === 'air') {
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.scale(k, Math.cos(this.rot) < 0 ? -k : k);
      drawCarp(ctx, { wag: this.wag, mood: this.mood, mouth: this.mood === 'surprised' ? 1 : 0 });
    } else if (this.st === 'ledge') {
      // head and shoulders out of its little basin, looking up
      ctx.beginPath();
      ctx.rect(this.x - 70, this.y - 96, 140, 100);
      ctx.clip();
      ctx.translate(this.x, this.y - 8);
      ctx.rotate(-1.15 + Math.sin(t * 2) * 0.05);
      ctx.scale(k, this.ledge === 1 ? k : -k);
      drawCarp(ctx, { wag: this.wag, mood: this.mood, look: [0.8, 0] });
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ frogs

function paintFrog(g, k, wet) {
  g.save();
  g.scale(k, k);
  const body = wet ? PAL.moss : '#c8b48e';
  const belly = wet ? '#dfe2b0' : '#ddceac';
  wash(g, ellipsePoly(40, 40, 30, 17, 12), { color: body, alpha: 0.96, spread: 0.04, seed: 3 });
  wash(g, ellipsePoly(40, 46, 22, 9, 10), { color: belly, alpha: 0.9, spread: 0.05, seed: 4 });
  for (const x of [28, 52]) wash(g, ellipsePoly(x, 22, 11, 11, 10), { color: body, alpha: 0.98, spread: 0.03, seed: x });
  stroke(g, [[10, 42], [18, 56], [40, 59], [62, 56], [70, 42]], { w: 3, alpha: 0.8, seed: 5 });
  stroke(g, [[12, 50], [2, 57], [14, 58]], { w: 3, alpha: 0.8, seed: 6 });
  stroke(g, [[68, 50], [78, 57], [66, 58]], { w: 3, alpha: 0.8, seed: 7 });
  if (wet) {
    dots(g, 40, 34, { n: 6, rx: 16, ry: 5, color: PAL.mossDeep, seed: 2, size: [1.4, 2.6] });
  } else {
    // dried right out: dusty, and cracked like the mud
    for (const pts of [[[30, 30], [36, 38], [32, 46]], [[48, 30], [52, 40], [46, 44]], [[20, 40], [26, 46]], [[58, 38], [62, 48]]]) line(g, pts, { w: 1.2, color: PAL.umber, alpha: 0.8, seed: pts[0][0] });
  }
  g.restore();
}

function makeFrogs(s) {
  const f = s.f;
  f.frogs = FROGS.map((d, i) => {
    const r = ROCKS[i];
    const k = d.k;
    const fr = s.spirit({
      name: 'frog' + i,
      x: r.x + (i === 1 ? 6 : -4),
      y: r.y - r.h * 0.84,
      z: r.y + 1,
      w: 80 * k,
      h: 60 * k,
      stay: 3,
      voice: 'frog',
      eyes: [{ x: 28 * k, y: 20 * k, s: 0.9 * k, gap: 0.1 }, { x: 52 * k, y: 20 * k, s: 0.9 * k, gap: 0.1 }],
      hit: { w: Math.max(110, r.w), h: 60 * k + r.h, ay: 0.55 },
      paint(g) {
        paintFrog(g, k, false);
      },
      drawUnder(ctx) {
        // the throat, when it sings
        if (fr.sac < 0.02) return;
        ctx.fillStyle = '#eef0c6';
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(40 * k, 50 * k, 20 * k * fr.sac, 15 * k * fr.sac, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      },
    });
    fr.tone = d.tone;
    fr.wet = false;
    fr.sac = 0;
    fr.idx = i;
    fr.onClick = () => frogTouched(s, fr);
    return fr;
  });
}

/** One croak, on its own note. */
async function croak(s, fr, o = {}) {
  fr.wake(4);
  s.tween(fr, { sac: 1 }, 0.1, ease.out);
  s.note('frog', fr.tone, { x: fr.x, vel: o.soft ? 0.5 : 1 });
  s.puff(fr.x, fr.y - fr.h - 6, fr.tone, { r: 16 + 5 * FROGS[fr.idx].k });
  fr.bounce(o.soft ? 0.5 : 1);
  await s.wait(o.gap ?? 0.3);
  s.tween(fr, { sac: 0 }, 0.16);
}

/** Everybody awake, lowest first: the cheer. */
async function cheer(s, o = {}) {
  const f = s.f;
  for (const i of RISING) if (f.frogs[i].wet) await croak(s, f.frogs[i], o);
  await s.wait(0.15);
}

/** While there are more voices than ledges gained, the carp climbs. */
async function encourage(s) {
  const f = s.f;
  if (f.encouraging) return;
  f.encouraging = true;
  try {
    while (f.tried && f.ledge < f.awake && f.ledge < 3) {
      const carp = f.carp;
      await s.until(() => !carp.busy);
      for (const fr of f.frogs) if (fr.wet) fr.lookAt(carp.x, carp.y);
      await cheer(s);
      await carp.climb(s);
      if (f.ledge >= 3) await becomeDragon(s);
    }
  } finally {
    for (const fr of f.frogs) fr.lookAt(null);
    f.encouraging = false;
  }
}

async function frogTouched(s, fr) {
  const f = s.f;
  const t = s.ting;
  const r = ROCKS[fr.idx];
  if (fr.wet) {
    if (!s.busy) croak(s, fr);
    return;
  }
  if (!t.has('water')) {
    // dry as a leaf: it rattles, and dreams
    fr.wobble(1.2);
    s.sfx('rustle', { dur: 0.3, x: fr.x });
    s.burst('dust', fr.x, fr.y - 20, { n: 3, spread: 16 });
    if (t.has('fish') && !s.busy) {
      t.face(fr.x);
      t.emote('no');
    }
    await s.think(fr, ['rain'], { dur: 2 });
    return;
  }
  if (!(await s.approach('f' + fr.idx))) return;
  await s.cut(async () => {
    await t.pourAt(r.x - 6, fr.y - fr.h * 0.5);
    s.burst('drop', fr.x, fr.y - fr.h * 0.5, { n: 12, spread: 24 });
    s.sfx('splash', { x: fr.x, vel: 0.5 });
    await s.wait(0.25);
    // green again
    fr.wet = true;
    fr.repaint((g) => paintFrog(g, FROGS[fr.idx].k, true));
    fr.sleepy = false;
    fr.awake = true;
    fr.mood = 'surprised';
    fr.bounce(1.6);
    s.voice('frog', 'wake', { x: fr.x });
    await s.wait(0.7);
    fr.mood = 'happy';
    await croak(s, fr, { gap: 0.45 });
    f.awake += 1;
    await s.wait(0.3);
    fr.mood = 'calm';
    if (f.tried) await encourage(s);
    else {
      // awake, and nobody to cheer for
      await cheer(s, { soft: true });
      await s.think(fr, ['fish', 'q'], { dur: 2 });
    }
  });
}

// ------------------------------------------------------------------ the dragon

async function becomeDragon(s) {
  const f = s.f;
  const t = s.ting;
  const carp = f.carp;
  const gate = LEDGES[3];
  // through the gate and into the mist
  await s.run(0.4, (k) => {
    carp.y = gate.y - k * 90;
  });
  carp.st = 'gone';
  s.sfx('splash', { x: gate.x });
  s.burst('drop', gate.x, gate.y - 20, { n: 22, spread: 50, dir: [0, -80] });
  s.burst('steam', gate.x, gate.y - 20, { n: 14, spread: 110 });
  f.falls.wake(12, 'surprised');
  const jd = f.jackdaw;
  (async () => {
    await jd.caw(s, 2);
    await jd.flyTo(s, 560, -80, { land: false, dur: 1.5, arc: 60 });
    s.remove(jd);
  })();
  t.lookAt(gate.x, gate.y);
  t.mood = 'surprised';
  for (const fr of f.frogs) {
    fr.lookAt(gate.x, gate.y);
    fr.mood = 'surprised';
  }
  await s.wait(1.5); // nothing. Only the water.
  s.sfx('shimmer', { dur: 2, n: 9, x: gate.x });
  s.burst('gold', gate.x, gate.y - 10, { n: 16, spread: 70 });
  const dr = s.add(new Dragon({ x: gate.x, y: gate.y - 70, s: 0.9, dir: -1, z: 6000 }));
  dr.tuck();
  f.dragon = dr;
  // a new face looks over the lip
  await dr.flyTo(s, gate.x - 10, gate.y + 30, { dur: 0.8, wave: 0, sound: false });
  dr.mood = 'surprised';
  await s.wait(0.5);
  await dr.say(s, 'surprised');
  await s.wait(0.4);
  dr.mood = 'happy';
  f.falls.mood = 'happy';
  s.stinger('wonder');
  // down the falls like a ribbon, to show everybody
  await dr.flyPath(s, [[1110, 300], [1330, 440], [1120, 600], [1290, 730], [1380, 820]], { dur: 2.6 });
  await dr.happy(s);
  for (const fr of f.frogs) {
    fr.mood = 'happy';
    fr.lookAt(null);
  }
  cheer(s);
  t.mood = 'calm';
  // and to the bowl that carried it
  const hx = clamp(t.x + (t.x > 1300 ? -210 : 210), 260, 1700);
  await dr.flyTo(s, hx, t.y - 200, { arc: -60 });
  dr.lookAt(t.x, t.y - 60);
  t.face(dr.x);
  t.lookAt(dr.x, dr.y);
  await dr.say(s, 'happy');
  await t.emote('joy');
  t.lookAt(null);
  for (const fr of f.frogs) fr.mood = 'calm';
  f.dragonReady = true;
  dr.cursor = 'walk';
  dr.onClick = () => ride(s);
  s.stinger('solve');
}

/** Up the falls on the dragon's back, into the mist. */
async function ride(s) {
  const f = s.f;
  if (f.riding || s.busy) return;
  f.riding = true;
  await s.cut(async () => {
    const t = s.ting;
    const dr = f.dragon;
    t.halt();
    const side = dr.x > t.x ? 1 : -1;
    dr.lookAt(null);
    await dr.flyTo(s, t.x + side * 150, t.y - 40, { dur: 0.9, wave: 8, sound: false });
    await dr.flyTo(s, t.x - side * 120, t.y - 30, { dur: 0.9, wave: 0, sound: false });
    const p = dr.seat;
    await t.hopTo(p.x, p.y, { h: 90, dur: 0.5, s: 0.72 });
    dr.carry(t);
    t.mood = 'happy';
    await dr.happy(s);
    f.falls.wake(10, 'happy');
    for (const fr of f.frogs) if (fr.wet) fr.mood = 'happy';
    cheer(s);
    await dr.flyPath(s, [[1330, 780], [1140, 610], [1320, 430], [1160, 260], [1230, 100], [1220, -360]], { dur: 3.8, ease: ease.in });
    s.exit('terrace');
  });
}

// ------------------------------------------------------------------ the small things

class Crab extends Actor {
  constructor(sc) {
    super({ name: 'crab', x: 606, y: 1022, hit: { r: 42, y: -16 } });
    this.sc = sc;
    this.spots = [606, 1250, 1680, 420];
    this.i = 0;
    this.moving = false;
    this.claw = 0;
    this.ph = 0;
    this.onClick = () => this.scuttle();
  }
  async scuttle() {
    if (this.moving) return;
    const s = this.sc;
    this.moving = true;
    this.claw = 1;
    s.sfx('clack', { x: this.x, vel: 0.4 });
    await s.wait(0.25);
    this.i = (this.i + 1) % this.spots.length;
    const x1 = this.spots[this.i];
    const d = Math.abs(x1 - this.x);
    let tick = 0;
    await s.run(d / 640, () => {
      tick++;
      if (tick % 6 === 0) s.sfx('tick', { x: this.x });
    });
    this.moving = false;
  }
  update(dt) {
    const x1 = this.spots[this.i];
    if (this.moving && Math.abs(x1 - this.x) > 2) {
      this.x += Math.sign(x1 - this.x) * Math.min(Math.abs(x1 - this.x), 640 * dt);
      this.ph += dt * 30;
    }
    this.claw = Math.max(0, this.claw - dt * 0.7);
  }
  draw(ctx, s) {
    const t = s.t;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = Math.sin(this.ph + i * 2 + (sd > 0 ? 1 : 0)) * 5;
        ctx.beginPath();
        ctx.moveTo(sd * 14, -10 + i * 3);
        ctx.lineTo(sd * (26 + i * 3) + a, -16 + i * 4);
        ctx.lineTo(sd * (30 + i * 4) + a, -2);
        ctx.stroke();
      }
      // claws: up when it means it
      const up = this.claw;
      const cx = sd * (24 + up * 4);
      const cy = -22 - up * 16;
      ctx.beginPath();
      ctx.moveTo(sd * 14, -16);
      ctx.lineTo(cx, cy + 6);
      ctx.stroke();
      ctx.fillStyle = PAL.sienna;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, -Math.PI / 2 + 0.35 + up * 0.35, Math.PI * 1.5 - 0.35 - up * 0.35);
      ctx.lineTo(cx, cy);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = PAL.sienna;
    ctx.beginPath();
    ctx.ellipse(0, -13, 21, 13, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rgba(PAL.rouge, 0.7);
    ctx.beginPath();
    ctx.ellipse(3, -17, 12, 5, 0, 0, TAU);
    ctx.fill();
    // eyes on stalks
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sd * 7, -24);
      ctx.lineTo(sd * 8, -33);
      ctx.stroke();
    }
    drawEyes(ctx, 0, -36, { s: 0.7, gap: 23, look: [Math.sin(t * 0.7) * 0.8, 0], mood: this.claw > 0.3 ? 'grumpy' : 'calm' });
    ctx.restore();
  }
}

function makeSmallThings(s) {
  const f = s.f;
  // the two ledges, each with a basin a carp could rest in
  f.shelves = [
    { x: 1046, y: 600, dir: 1 },
    { x: 1398, y: 424, dir: -1 },
  ].map((d, i) => {
    const sh = s.sprite({
      name: 'shelf' + i,
      x: d.x,
      y: d.y,
      z: 130,
      w: 140,
      h: 64,
      ax: 0,
      ay: 0.3,
      sx: d.dir,
      hit: { w: 1, h: 1 },
      paint(g, w, h) {
        const p = [[0, 6], [60, 12], [118, 16], [136, 26], [110, 44], [50, 52], [0, 58]];
        solid(g, p, '#bfb7aa');
        wash(g, p, { color: PAL.inkSoft, alpha: 0.82, spread: 0.03, seed: 3 + i, grain: 0.5 });
        wash(g, [[0, 30], [110, 40], [50, 54], [0, 58]], { color: PAL.ink, alpha: 0.4, spread: 0.06, seed: 5 + i });
        stroke(g, [[0, 6], [60, 12], [118, 16], [136, 26]], { w: 4, color: PAL.ink, alpha: 0.85, dry: 0.4, seed: 7 + i });
        stroke(g, [[136, 26], [110, 44], [50, 52], [0, 58]], { w: 5, color: PAL.ink, alpha: 0.85, dry: 0.45, seed: 8 + i });
        wash(g, ellipsePoly(78, 18, 30, 6, 12), { color: PAL.waterPale, alpha: 0.9, spread: 0.04, seed: 9 });
        dots(g, 30, 8, { n: 7, rx: 22, ry: 3, color: PAL.mossDeep, seed: 2 + i });
      },
    });
    sh.onClick = null;
    sh.dip = 0;
    sh.update = (dt) => {
      sh.dip = Math.max(0, sh.dip - dt * 2.4);
      sh.rot = Math.sin(sh.dip * 9) * 0.03 * sh.dip * d.dir;
    };
    return sh;
  });

  // the puddle: what is left of it
  const puddle = s.actor({
    name: 'puddle',
    x: PUDDLE.x,
    y: PUDDLE.y,
    z: 20,
    hit: { w: 230, h: 66 },
    draw(ctx) {
      const lv = f.puddle;
      if (lv > 0.02) {
        ctx.fillStyle = rgba(PAL.water, 0.85);
        ctx.beginPath();
        ctx.ellipse(PUDDLE.x + 4, PUDDLE.y + 2, 62 * lv, 13 * lv, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba(PAL.paperLight, 0.8);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(PUDDLE.x - 8, PUDDLE.y, 30 * lv, 5 * lv, 0, Math.PI, Math.PI * 1.8);
        ctx.stroke();
      }
    },
    onClick: (sc, a, p) => {
      if (f.carp.st === 'puddle') return f.carp.touched();
      // mud
      s.sfx('pop', { x: p.x });
      s.sfx('plop', { x: p.x, vel: 0.3 });
      s.burst('ink', p.x, p.y, { n: 4, spread: 6, color: PAL.umber, scale: 0.8 });
      s.ripple(p.x, p.y, { r0: 3, r1: 20, squash: 0.35, dur: 0.5, color: PAL.umber, width: 2 });
    },
  });
  void puddle;

  // the pool: where the water is
  s.actor({
    name: 'pool',
    x: POOL.x,
    y: POOL.y,
    z: 10,
    hit: (px, py) => ((px - POOL.x) / POOL.rx) ** 2 + ((py - POOL.y) / POOL.ry) ** 2 < 1 || (px > 700 && px < 1650 && py > 776 && py < POOL.y),
    onClick: async () => {
      if (!(await s.approach('pool'))) return;
      await s.cut(async () => {
        const t = s.ting;
        const px = 1010;
        const py = 892;
        t.face(px);
        if (t.has('fish')) return release(s, px, py);
        if (t.empty) {
          await t.scoop(2);
          await t.emote('yes');
        } else if (t.has('water')) {
          await t.pourAt(px, py, { all: true });
          s.sfx('plop', { x: px });
          s.ripple(px, py, { r0: 6, r1: 50, squash: 0.3, dur: 0.7, color: PAL.paperLight, width: 2 });
        }
      });
    },
  });

  // a stone somebody carved, long ago, with what happens here
  const stele = s.spirit({
    name: 'stele',
    x: 548,
    y: 916,
    w: 96,
    h: 150,
    stay: 5,
    voice: 'stone',
    eyes: { x: 48, y: 112, s: 1.0, gap: 20 },
    paint(g, w, h) {
      const p = [[14, 146], [12, 40], [24, 14], [48, 4], [72, 14], [84, 40], [84, 146]];
      solid(g, p, '#c9c2b4');
      wash(g, p, { color: PAL.inkMid, alpha: 0.78, spread: 0.02, seed: 3, grain: 0.5 });
      wash(g, [[14, 146], [12, 40], [24, 14], [36, 10], [30, 146]], { color: PAL.ink, alpha: 0.3, spread: 0.06, seed: 4 });
      stroke(g, [[14, 146], [12, 40], [24, 14], [48, 4], [72, 14], [84, 40], [84, 146]], { w: 4.5, dry: 0.4, alpha: 0.85, seed: 5 });
      // the carving: a fish going up, and above it something long with whiskers
      const cut = { w: 1.8, color: PAL.paperLight, alpha: 0.75 };
      line(g, [[40, 86], [48, 76], [58, 70], [54, 82], [44, 90], [40, 86]], { ...cut, seed: 1 });
      line(g, [[40, 86], [33, 92], [38, 96]], { ...cut, seed: 2 });
      for (const x of [36, 48, 60]) line(g, [[x, 62], [x, 50]], { ...cut, alpha: 0.5, seed: x });
      line(g, [[34, 40], [46, 30], [56, 36], [64, 26], [56, 20], [44, 22]], { ...cut, seed: 3 });
      line(g, [[44, 22], [38, 18]], { ...cut, seed: 4 });
      dots(g, 30, 18, { n: 9, rx: 16, ry: 6, color: PAL.mossDeep, seed: 3 });
      dots(g, 60, 140, { n: 12, rx: 26, ry: 6, color: PAL.mossDeep, seed: 4 });
      dots(g, 70, 60, { n: 5, rx: 8, ry: 14, color: PAL.moss, seed: 5, flat: false });
    },
  });
  stele.onClick = async () => {
    stele.poke(s);
    await s.think(stele, ['fish', 'arrow', 'gate', 'arrow', 'dragon'], { dur: 4.6 });
  };

  // three lily pads: three drops of the scale
  [[900, 866, 'gong', 0.3], [1004, 852, 'jue', -0.2], [1372, 874, 'yu', 0.1]].forEach(([x, y, tone, rot], i) => {
    const pad = s.sprite({
      name: 'pad' + i,
      x,
      y,
      z: 790,
      w: 96,
      h: 40,
      ay: 0.5,
      hit: { w: 96, h: 60 },
      paint(g, w, h) {
        const p = [];
        for (let a = 0.35; a < TAU - 0.1; a += 0.3) p.push([w / 2 + Math.cos(a + rot) * 40, h / 2 + Math.sin(a + rot) * 13]);
        p.push([w / 2, h / 2]);
        wash(g, p, { color: PAL.malachite, alpha: 0.8, spread: 0.03, seed: i + 3 });
        wash(g, p.slice(0, 8), { color: PAL.pine, alpha: 0.3, spread: 0.1, seed: i + 5 });
        stroke(g, [...p, p[0]], { w: 2, alpha: 0.7, seed: i + 7, taper: [0.02, 0.02], tip: [1, 1] });
        if (i === 1) {
          // one has a bud
          wash(g, ellipsePoly(w / 2 + 8, h / 2 - 8, 6, 9, 8), { color: PAL.rouge, alpha: 0.85, spread: 0.06, seed: 9 });
        }
      },
      onClick: () => {
        pad.dip = 1;
        s.note('drop', tone, { x });
        s.puff(x, y - 26, tone, { r: 15 });
        s.ripple(x, y + 2, { r0: 20, r1: 80, squash: 0.3, dur: 0.9, color: PAL.paperLight, width: 2 });
      },
    });
    pad.dip = 0;
    pad.update = (dt) => {
      pad.dip = Math.max(0, pad.dip - dt * 1.6);
      pad.y = y + Math.sin(pad.dip * 10) * 4 * pad.dip + Math.sin(s.t * 1.1 + i * 2) * 1.2;
    };
  });

  s.add(new Crab(s));

  // cattails: they let their fluff go
  for (const [x, y, w, h] of [[96, 800, 170, 220], [1790, 800, 130, 180]]) {
    s.actor({
      name: 'cattails',
      x,
      y,
      z: 15,
      hit: { w, h },
      onClick: (sc, a, p) => {
        s.sfx('rustle', { dur: 0.6, x });
        s.burst('spore', p.x, p.y - 20, { n: 14, spread: 30, dir: [30, -20], color: PAL.paperLight, scale: 1.4 });
      },
    });
  }
}

/** Into the pool with it. Then it sees the falls. */
async function release(s, px, py) {
  const f = s.f;
  const t = s.ting;
  const carp = f.carp;
  const c0 = t.chipPoint;
  t.pourAt(px, py, { all: true });
  await s.wait(0.5);
  carp.st = 'air';
  carp.mood = 'surprised';
  carp.wagV = 20;
  carp.z = 2000;
  carp.rot = 0.6;
  await s.run(0.5, (k) => {
    carp.x = lerp(c0.x + 20, px, k);
    carp.y = lerp(c0.y, py, k * k) - Math.sin(Math.PI * k) * 30;
    carp.rot = 0.2 + k * 1.1;
  });
  s.sfx('plop', { x: px });
  s.burst('drop', px, py, { n: 10, spread: 12 });
  s.ripple(px, py, { r0: 8, r1: 80, squash: 0.3, dur: 0.9, color: PAL.paperLight, width: 2 });
  carp.ledge = 0;
  carp.x = px;
  carp.y = py;
  carp.settle();
  carp.swimA = 2.9;
  carp.mood = 'happy';
  carp.wagV = 10;
  s.voice('carp', 'happy', { x: px });
  await s.wait(1.8);
  // it has heard about this place
  carp.wagV = 3;
  carp.mood = 'calm';
  await s.think(carp, ['gate', 'arrow', 'dragon'], { dur: 2.6 });
  t.lookAt(FOOT.x, 500);
  carp.busy = true;
  await carp.leap(s, 0.62);
  await s.wait(0.5);
  await carp.leap(s, 0.4);
  carp.busy = false;
  await s.wait(0.4);
  t.lookAt(null);
  s.voice('carp', 'sad', { x: carp.x });
  f.tried = true;
  await t.emote('sad');
  // the frogs that are awake already know what to do
  await encourage(s);
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'falls',
  act: 2,
  tint: { color: '#cdb3cf', alpha: 0.3 },

  paint(P) {
    paintFar(P.far);
    paintMid(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    const f = s.f;
    f.puddle = 1;
    f.tried = false;
    f.awake = 0;
    f.ledge = 0;
    f.encouraging = false;
    f.dragon = null;
    f.dragonReady = false;
    f.riding = false;

    s.setWalk({
      nodes: {
        in: [70, 992, 1],
        puddle: [216, 996, 1],
        stele: [470, 990, 1],
        f0: [688, 990, 1],
        pool: [960, 950, 0.97],
        f1: [1046, 986, 1],
        f2: [1392, 984, 1],
        end: [1720, 990, 1],
      },
      edges: [
        ['in', 'puddle'],
        ['puddle', 'stele'],
        ['stele', 'f0'],
        ['f0', 'pool'],
        ['pool', 'f1'],
        ['f1', 'f2'],
        ['f2', 'end'],
      ],
    });

    f.falls = s.add(new Falls(s));
    makeSmallThings(s);
    makeFrogs(s);
    f.carp = s.add(new Carp(s));

    // the thief, having a drink of spray
    const jd = s.add(new Jackdaw({ x: 792, y: 197, s: 0.7, dir: 1, carry: 'shard', z: 300 }));
    jd.onClick = async () => {
      await jd.caw(s, 1);
      await jd.hopTo(s, jd.x, jd.y, { h: 18 });
      if (!s.busy) s.think(s.ting, ['shard'], { dur: 1.8 });
    };
    f.jackdaw = jd;

    s.placeTing('in', { item: null });
    s.ambience({ falls: 0.6, frogs: 0.15, crickets: 0.15 });
    s.music({ mode: 'yu', mood: 'dusk', density: 0.3 });
    s.game.audio?.space?.('open');
  },

  async enter(s) {
    const t = s.ting;
    const f = s.f;
    t.dir = 1;
    await s.wait(0.5);
    await t.goTo({ x: 150, y: 993 }, { cancel: () => false });
    t.lookAt(FOOT.x, 400);
    await s.wait(1.0);
    await f.jackdaw.caw(s, 1);
    t.lookAt(f.jackdaw.x, f.jackdaw.y);
    await s.wait(0.6);
    // and something small, nearer, in trouble
    f.carp.flopT = 0;
    await s.wait(0.5);
    t.lookAt(f.carp.x, f.carp.y);
    await t.emote('startle');
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    // the dragon keeps an eye on its friend
    if (f.dragonReady && !f.riding) f.dragon.lookAt(s.ting.x, s.ting.y - 60);
    // the frogs sing a little to themselves
    if (f.awake > 0 && !s.busy && !f.encouraging) {
      f.singT = (f.singT ?? 7) - dt;
      if (f.singT <= 0) {
        f.singT = 8 + Math.random() * 7;
        cheer(s, { soft: true });
      }
    }
  },

  async onRing(s, tone) {
    const f = s.f;
    const t = s.ting;
    // a ring wakes what is near, a little
    if (Math.abs(t.x - 548) < 220) f.falls && s.get('stele').wake(3);
    for (const fr of f.frogs) {
      if (Math.abs(t.x - fr.x) > 260) continue;
      if (fr.wet) {
        await s.wait(0.2);
        await croak(s, fr, { soft: true });
      } else fr.wobble(0.8);
    }
    if (f.carp.st === 'puddle' && Math.abs(t.x - PUDDLE.x) < 260) f.carp.flopT = 0;
    if (tone && t.x > 800 && t.x < 1600) f.falls.wake(3);
  },

  hint(s) {
    const f = s.f;
    const t = s.ting;
    if (f.dragonReady) return ['cup', 'arrow', 'dragon'];
    if (f.carp.st === 'puddle') return ['cup', 'arrow', 'fish'];
    if (t.has('fish')) return ['fish', 'arrow', 'gate'];
    if (t.has('water')) return ['cupWater', 'arrow', 'frogSing'];
    return ['drop', 'arrow', 'cup'];
  },

  solve: [
    async (s) => s.click('carp'),
    async (s) => {
      await s.click('pool');
      await s.until(() => s.f.tried);
    },
    async (s) => {
      await s.click('pool');
      await s.click('frog0');
      await s.until(() => s.f.ledge >= 1);
    },
    async (s) => {
      await s.click('frog2');
      await s.until(() => s.f.ledge >= 2);
    },
    async (s) => {
      await s.click('pool');
      await s.click('frog1');
      await s.until(() => s.f.dragonReady);
    },
    async (s) => s.click('dragon'),
  ],
};
