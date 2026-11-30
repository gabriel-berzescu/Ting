// Act four, scene thirteen: THE DESCENT. Night.
//
// The Circle has opened; the bowl carries its own shard, lit from inside. The little water dragon, who would not climb to the
// summit while the Circle was closed, comes up now, delighted, and carries the bowl down the mountain through the dark:
// past the bell terrace, down the falls, round the crooked pine, out over the valley.
//
// On the way the land passes below, and in it the things the Circle once made perfect, pale and exact in the dark. Where the
// flight comes to one, the dragon circles and waits, and the player (who is the Circle) sings it awake with the gesture learnt
// on the tray: press on the thing, slide to its lost tone, rest there. A cone becomes a hill again, a ruled canal a stream,
// a jointless stalk a bamboo, a sphere a pebble. Nothing can be missed: the dragon waits as long as it takes.
//
// The world is wider than the screen: this scene moves the camera (s.cam) along the way down.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, blot, dots, line, makeCanvas, glow, quickStroke, ellipsePoly, dab } from '../art/brush.js';
import { mountain, mist, rock } from '../art/landscape.js';
import { pine, bamboo, tree, grass, reeds, fern, moss } from '../art/plants.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Spirit } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { Tuner } from '../engine/tune.js';
import { Dragon } from '../cast/dragon.js';
import { Enso } from '../cast/enso.js';
import { PERFECT, perfectPen, sphere, cone, slab } from '../cast/perfect.js';

const WW = 4600; // the world
const WH = 2100;
const K = 0.8; // the world is painted at this scale (it is night, and far below)
const FAR = 0.35; // how much of the camera's travel the far land follows
const FW = 2900;
const FH = 1450;

// the way down, as the middle of the picture travels it. `wait` names the sleepers that must be awake before going on.
const WAY = [
  { x: 3640, y: 540 },
  { x: 3000, y: 770 },
  { x: 2500, y: 980, wait: ['hill', 'canal'] },
  { x: 2000, y: 1190 },
  { x: 1500, y: 1390, wait: ['stalk'] },
  { x: 1150, y: 1480, wait: ['pebble'] },
  { x: 960, y: 1560 },
];
const SPEED = 92; // px a second along the way
const LEDGE = { x: 3960, y: 566 }; // where the bowl waits at the top
const LAND = { x: 700, y: 1896 }; // where it is set down, among the great roots

// ------------------------------------------------------------------ painting the world (in ink; the tint makes it night)

function paintFarLand(g) {
  const R = rng(1301);
  // ranges across the valley
  mountain(g, { peaks: [[500, 300, 300], [1000, 420, 320], [1600, 340, 300], [2300, 460, 360]], baseY: 760, color: PAL.indigoPale, alpha: 0.5, seed: 4, texture: 0.2, shade: 0.3, x0: -100, x1: 3000 });
  mist(g, { x: 1400, y: 720, w: 3200, h: 160, seed: 3, alpha: 0.9 });
  mountain(g, { peaks: [[200, 200, 260], [820, 150, 300], [2000, 240, 320], [2700, 300, 300]], baseY: 900, color: PAL.indigo, alpha: 0.5, seed: 9, texture: 0.4, trees: 0.6, x0: -100, x1: 3000 });
  mist(g, { x: 1300, y: 880, w: 3200, h: 130, seed: 5, alpha: 0.85 });
  // the valley floor
  wash(g, [[-60, 900], [900, 880], [1900, 900], [2960, 880], [2960, 1500], [-60, 1500]], { color: '#b9b98a', alpha: 0.5, spread: 0.01, seed: 6, grain: 0.4 });
  wash(g, [[-60, 1000], [900, 960], [1900, 990], [2960, 960], [2960, 1500], [-60, 1500]], { color: PAL.moss, alpha: 0.35, spread: 0.05, seed: 7, grain: 0.5 });
  // the river, winding down the valley to the left; the ruled stretch in the middle is left out (it is a sleeper)
  const river = (pts, seed) => {
    stroke(g, pts, { w: 22, color: PAL.waterPale, alpha: 0.9, dry: 0.1, taper: [0.1, 0.1], tip: [0.7, 0.7], seed, grain: 0.2, core: 0 });
    line(g, pts, { w: 1.4, color: '#ffffff', alpha: 0.7, seed: seed + 1 });
  };
  river([[2960, 1010], [2700, 1040], [2500, 1000], [2280, 1050], [2080, 1010], [1900, 1036], [1690, 1000], [1500, 1040], [1330, 1030]], 11);
  river([[950, 1064], [820, 1100], [660, 1080], [480, 1130], [300, 1150], [100, 1130], [-60, 1190]], 13);
  // fields, copses, a few roofs: the valley is lived in
  for (let i = 0; i < 26; i++) {
    const x = R.r(0, 2900);
    const y = R.r(960, 1380);
    if (x > 560 && x < 1380 && y < 1120) continue;
    if (R.chance(0.5)) tree(g, x, y, R.r(50, 110), { seed: i + 3, alpha: 0.7, density: 0.7 });
    else dots(g, x, y, { n: 18, rx: R.r(40, 110), ry: 10, color: PAL.mossDeep, alpha: [0.2, 0.6], seed: i });
  }
  for (const [x, y] of [[420, 1210], [470, 1228], [2380, 1190]]) {
    wash(g, [[x - 24, y], [x, y - 22], [x + 24, y], [x + 20, y + 16], [x - 20, y + 16]], { color: PAL.umber, alpha: 0.8, spread: 0.04, seed: x });
  }
  mist(g, { x: 900, y: 1300, w: 2200, h: 150, seed: 15, alpha: 0.6 });
}

function paintWorld(g) {
  const R = rng(1302);
  // the mountain itself: one dark mass falling from the summit at the upper right to the forest at the lower left
  const ridge = [
    [4660, 380], [4500, 520], [4300, 560], [3900, 566], [3780, 640], [3560, 700], [3400, 760], [3200, 780], [3040, 800],
    [3000, 1040], [2960, 1270], [2760, 1290], [2620, 1060], [2440, 1064], [2360, 1200], [2200, 1420], [2000, 1560],
    [1800, 1660], [1500, 1700], [1300, 1760], [1000, 1790], [800, 1880], [500, 1900], [200, 1930], [-60, 1960],
  ];
  wash(g, [...ridge, [-60, 2200], [4660, 2200]], { color: PAL.inkSoft, alpha: 0.75, spread: 0.004, layers: 10, seed: 3, grain: 0.5 });
  wash(g, [...ridge, [-60, 2200], [4660, 2200]], { color: PAL.indigo, alpha: 0.4, spread: 0.01, seed: 4, grain: 0.5, fade: { from: [0, 500], to: [0, 2100], a0: 0.3, a1: 1 } });
  // crags: dry texture strokes falling down the faces
  for (let i = 0; i < 260; i++) {
    const x = R.r(0, 4600);
    // height of the ridge at x
    let ry = 2000;
    for (let k = 0; k < ridge.length - 1; k++) {
      const a = ridge[k];
      const b = ridge[k + 1];
      if ((a[0] - x) * (b[0] - x) <= 0) ry = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
    }
    const y = ry + R.r(10, 420);
    stroke(g, [[x, y], [x + R.r(-12, 12), y + R.r(30, 110)]], { w: R.r(2, 6), color: PAL.ink, alpha: R.r(0.15, 0.45), dry: 0.6, taper: [0.2, 0.6], seed: i, core: 0 });
  }
  stroke(g, ridge, { w: 8, alpha: 0.85, dry: 0.5, seed: 5, wobble: 1, taper: [0.02, 0.05] });

  // the summit, alive again: a crooked little pine, mossy stones
  pine(g, 4300, 560, 190, { seed: 3, lean: -0.3, crooked: 1.6 });
  rock(g, 4120, 566, 90, 46, { seed: 2, moss: 1 });
  rock(g, 4420, 540, 120, 60, { seed: 5, moss: 1 });
  moss(g, 4040, 566, 160, { h: 12, seed: 2 });
  // the bell terrace on its crag: the little pavilion, the bell, a stair
  const tx = 3470;
  const ty = 742;
  stroke(g, [[tx - 110, ty], [tx + 110, ty - 4]], { w: 10, color: PAL.inkMid, alpha: 0.9, dry: 0.3, seed: 6 });
  for (const dx of [-70, 70]) stroke(g, [[tx + dx, ty - 4], [tx + dx, ty - 120]], { w: 8, color: PAL.woodDark, alpha: 0.95, dry: 0.3, seed: 7 + dx, taper: [0, 0], tip: [1, 1] });
  stroke(g, [[tx - 130, ty - 110], [tx - 60, ty - 146], [tx, ty - 190], [tx + 60, ty - 146], [tx + 130, ty - 110]], { w: 12, color: PAL.inkWarm, alpha: 0.95, dry: 0.35, seed: 8 });
  stroke(g, [[tx - 130, ty - 110], [tx - 150, ty - 122]], { w: 6, color: PAL.inkWarm, alpha: 0.9, seed: 9 });
  stroke(g, [[tx + 130, ty - 110], [tx + 150, ty - 122]], { w: 6, color: PAL.inkWarm, alpha: 0.9, seed: 10 });
  wash(g, [[tx - 24, ty - 30], [tx - 30, ty - 80], [tx, ty - 104], [tx + 30, ty - 80], [tx + 24, ty - 30]], { color: '#5a6a5c', alpha: 0.95, spread: 0.03, seed: 11 });
  stroke(g, [[tx - 24, ty - 30], [tx - 30, ty - 80], [tx, ty - 104], [tx + 30, ty - 80], [tx + 24, ty - 30]], { w: 3.4, alpha: 0.85, seed: 12 });
  for (let i = 0; i < 9; i++) line(g, [[tx + 150 + i * 26, ty - 4 - i * 20], [tx + 176 + i * 26, ty - 4 - i * 20], [tx + 176 + i * 26, ty - 24 - i * 20]], { w: 2.4, alpha: 0.6, seed: i });
  // the falls: unpainted paper down a dark cleft, and a pool
  wash(g, [[2990, 800], [3050, 800], [3064, 1050], [3040, 1262], [2960, 1262], [2976, 1040]], { color: PAL.paperLight, alpha: 0.95, spread: 0.02, seed: 13, grain: 0.1 });
  for (let i = 0; i < 9; i++) line(g, [[2996 + i * 6, 810], [2990 + i * 8, 1030], [2970 + i * 9, 1250]], { w: 1.6, color: PAL.inkPale, alpha: 0.5, seed: i + 20 });
  wash(g, ellipsePoly(2990, 1282, 150, 34, 14), { color: PAL.waterPale, alpha: 0.9, spread: 0.06, seed: 14 });
  mist(g, { x: 3000, y: 1250, w: 420, h: 110, seed: 6, alpha: 0.8 });
  // the stream that leaves the pool and goes down the mountain
  const st = [[2880, 1296], [2700, 1330], [2500, 1420], [2300, 1500], [2060, 1590], [1900, 1680], [1700, 1730], [1400, 1776], [1150, 1800], [900, 1900], [600, 1960], [300, 1990], [-60, 2030]];
  stroke(g, st, { w: 30, color: PAL.waterPale, alpha: 0.9, dry: 0.1, taper: [0.05, 0.02], tip: [0.6, 0.9], seed: 15, grain: 0.2, core: 0 });
  line(g, st, { w: 1.6, color: '#ffffff', alpha: 0.8, seed: 16 });
  // the crooked pine on its cliff, leaning out over the gorge
  pine(g, 2530, 1064, 330, { seed: 6, lean: -0.5, crooked: 1.8, spread: 0.6 });
  rock(g, 2470, 1068, 110, 60, { seed: 9, moss: 0.6 });
  // the bamboo grove (one of them is a sleeper, and is not painted here)
  for (let i = 0; i < 9; i++) {
    const bx = 1440 + i * 44 + (i % 2) * 14;
    if (Math.abs(bx - 1640) < 30) continue;
    bamboo(g, bx, 1702 + (i % 3) * 6, 280 + ((i * 67) % 120), { seed: i + 30, lean: -0.05 + i * 0.012, color: PAL.bambooGreen });
  }
  // pebbles by the stream (one of them is a sleeper)
  for (const [x, y, w] of [[1050, 1812, 70], [1120, 1822, 54], [1250, 1810, 62], [1310, 1800, 48], [990, 1830, 44]]) rock(g, x, y, w, w * 0.55, { seed: x, moss: 0.5, line: 0.8 });
  reeds(g, 1210, 1790, { seed: 4, h: 90 });
  // the old forest: great trunks, the roof of leaves
  for (const [x, w, top] of [[140, 110, 1180], [420, 150, 1080], [900, 120, 1240]]) {
    const h2 = w / 2;
    const trunk = [[x - h2 * 2.2, 1972], [x - h2 * 1.2, 1900], [x - h2, 1700], [x - h2 * 0.8, 1440], [x - h2 * 0.62, top], [x + h2 * 0.62, top], [x + h2 * 0.8, 1440], [x + h2, 1700], [x + h2 * 1.2, 1900], [x + h2 * 2.4, 1976]];
    wash(g, trunk, { color: PAL.inkWarm, alpha: 0.95, spread: 0.012, layers: 12, seed: x, grain: 0.5 });
    wash(g, [[x - h2 * 2.2, 1972], [x - h2 * 1.2, 1900], [x - h2, 1700], [x - h2 * 0.8, 1440], [x - h2 * 0.62, top], [x - h2 * 0.1, top], [x - h2 * 0.2, 1960]], { color: PAL.ink, alpha: 0.4, spread: 0.03, seed: x + 1 });
    for (let i = 0; i < 16; i++) {
      const bx = x + R.r(-0.75, 0.75) * h2;
      const by = R.r(top + 40, 1860);
      line(g, [[bx, by], [bx + R.r(-5, 5), by + R.r(40, 130)]], { w: R.r(1.4, 3), color: R.chance(0.5) ? PAL.inkPale : PAL.ink, alpha: R.r(0.25, 0.55), seed: i + x });
    }
    dots(g, x - h2 * 0.3, 1840, { n: 20, rx: h2 * 0.8, ry: 50, color: PAL.mossDeep, alpha: [0.4, 0.9], seed: x, flat: false });
    // a branch or two, and the roof of leaves in soft layers
    for (const sd of [-1, 1]) stroke(g, [[x + sd * h2 * 0.5, top + 90], [x + sd * 150, top - 10], [x + sd * 290, top - 50]], { w: w * 0.22, color: PAL.inkWarm, alpha: 0.9, dry: 0.4, taper: [0, 0.5], seed: x + sd * 3 });
    for (let i = 0; i < 11; i++) blot(g, x + R.r(-300, 300), top + R.r(-150, 110), R.r(80, 150), { color: i % 3 ? PAL.pine : PAL.mossDeep, alpha: R.r(0.3, 0.55), spread: 0.3, layers: 14, seed: x + i, squash: R.r(0.5, 0.8) });
    for (let i = 0; i < 4; i++) blot(g, x + R.r(-60, 60), top + R.r(-40, 50), R.r(110, 150), { color: PAL.pine, alpha: 0.6, spread: 0.3, layers: 14, seed: x + 40 + i, squash: 0.7 });
    for (let i = 0; i < 60; i++) dab(g, x + R.r(-310, 310), top + R.r(-190, 130), { rot: R.r(0.4, 2.6), len: R.r(18, 40), w: R.r(6, 11), color: PAL.pine, alpha: R.r(0.4, 0.8), seed: i });
  }
  for (let i = 0; i < 16; i++) fern(g, R.r(60, 1000), R.r(1900, 1960), { seed: i, h: R.r(40, 80) });
  moss(g, 700, 1904, 260, { h: 20, seed: 9 });
  // cloud between the heights
  mist(g, { x: 3900, y: 760, w: 1100, h: 150, seed: 7, alpha: 0.85 });
  mist(g, { x: 3300, y: 900, w: 900, h: 130, seed: 8, alpha: 0.8 });
  mist(g, { x: 2300, y: 1320, w: 800, h: 110, seed: 9, alpha: 0.5 });
}

// ------------------------------------------------------------------ the sleepers

// A perfected thing in the landscape, and what it is when it wakes. The pale exact shape is drawn as light (it shows in the
// dark); the living thing is an ordinary Spirit under the night.
const SLEEPERS = [
  {
    name: 'hill', far: [770, 990], tone: 'shang', voice: 'stone', top: 170, r: 120, w: 340, h: 220, eyes: { x: 170, y: 150, s: 1.3, gap: 34 },
    perfect(c) {
      cone(c, 0, 0, 130, 170);
    },
    paint(g, w, h) {
      const top = [[10, 214], [50, 150], [110, 100], [164, 62], [214, 96], [276, 150], [330, 214]];
      wash(g, top, { color: PAL.moss, alpha: 0.85, spread: 0.03, seed: 2, grain: 0.5 });
      wash(g, [[10, 214], [50, 150], [110, 100], [140, 130], [110, 214]], { color: PAL.mossDeep, alpha: 0.5, spread: 0.08, seed: 3 });
      stroke(g, top, { w: 4.5, dry: 0.45, seed: 4, alpha: 0.8 });
      tree(g, 176, 70, 70, { seed: 3, density: 0.8 });
      tree(g, 232, 120, 50, { seed: 5, density: 0.7 });
      dots(g, 120, 160, { n: 16, rx: 70, ry: 18, color: PAL.mossDeep, seed: 2 });
      line(g, [[80, 214], [120, 170], [110, 130], [150, 100]], { w: 1.8, color: PAL.paperLight, alpha: 0.7, seed: 6 });
    },
  },
  {
    name: 'canal', far: [1140, 1056], tone: 'yu', voice: 'well', top: 60, r: 110, w: 420, h: 130, eyes: { x: 210, y: 76, s: 1.1, gap: 30, color: PAL.indigo },
    perfect(c) {
      perfectPen(c);
      c.beginPath();
      c.moveTo(-190, 4);
      c.lineTo(190, -24);
      c.lineTo(190, -8);
      c.lineTo(-190, 20);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(0, -2, 34, Math.PI * 1.05, Math.PI * 1.95);
      c.stroke();
      c.beginPath();
      c.arc(0, -2, 26, Math.PI * 1.05, Math.PI * 1.95);
      c.stroke();
    },
    paint(g, w, h) {
      const pts = [[10, 86], [70, 104], [130, 70], [210, 92], [290, 58], [350, 80], [410, 52]];
      stroke(g, pts, { w: 26, color: PAL.waterPale, alpha: 0.95, dry: 0.1, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 2, grain: 0.2, core: 0 });
      line(g, pts, { w: 1.6, color: '#ffffff', alpha: 0.8, seed: 3 });
      reeds(g, 120, 78, { seed: 2, h: 44, n: 4, w: 30 });
      reeds(g, 330, 62, { seed: 3, h: 40, n: 4, w: 30 });
      // a small wooden bridge, none too straight
      stroke(g, [[166, 98], [206, 58], [258, 72]], { w: 6, color: PAL.wood, alpha: 0.95, dry: 0.3, seed: 4 });
      for (const x of [176, 250]) line(g, [[x, 84], [x + 2, 104]], { w: 2.4, color: PAL.woodDark, seed: x });
    },
  },
  {
    name: 'stalk', at: [1640, 1706], tone: 'zhi', voice: 'bamboo', top: 340, r: 70, w: 200, h: 380, eyes: { x: 100, y: 250, s: 1, gap: 22 },
    perfect(c) {
      slab(c, -8, 0, 16, 340);
    },
    paint(g, w, h) {
      bamboo(g, 100, 378, 350, { seed: 12, lean: 0.02, leaves: 1.2 });
    },
  },
  {
    name: 'pebble', at: [1186, 1826], tone: 'yu', voice: 'pebble', top: 56, r: 60, w: 110, h: 80, eyes: { x: 55, y: 52, s: 0.9, gap: 20 },
    perfect(c) {
      sphere(c, 0, -28, 28);
    },
    paint(g, w, h) {
      rock(g, 55, 76, 84, 50, { seed: 7, moss: 1 });
    },
  },
];

class Sleeper extends Actor {
  constructor(s, spec) {
    super({ name: spec.name, light: true, z: 5000, tone: spec.tone, top: spec.top });
    this.s = s;
    this.spec = spec;
    this.alive = false;
    this.k = 0; // 0 perfect .. 1 gone
    this.flash = 0;
    this.pulse = 0;
    this.hit = { r: spec.r, y: -spec.top * 0.45 };
    this.bubbleUp = spec.top + 40;
    this.living = s.spirit({
      name: spec.name + 'Alive',
      w: spec.w,
      h: spec.h,
      z: 20,
      alpha: 0,
      visible: false,
      stay: 6,
      voice: spec.voice,
      mood: 'happy',
      eyes: spec.eyes,
      paint: spec.paint,
    });
    if (spec.far) {
      // far things are drawn by drawBack, between the far land and the mountain (which may hide them)
      this.living.drawFar = this.living.draw;
      this.living.draw = () => {};
    }
    this.place();
    this.onClick = () => {
      if (this.alive) return this.living.poke(s, 'happy');
      this.flash = 1;
      s.sfx('pure', { tone: spec.tone, x: this.x - s.cam.x });
      s.puff(this.x, this.y - spec.top, null, { dull: true });
      s.f.tuner.nudge(this, 2.6);
    };
  }
  /** Far things drift with the far land; near ones stay where they are. */
  place() {
    const sp = this.spec;
    const c = this.s.cam;
    if (sp.far) {
      this.x = sp.far[0] + c.x * (1 - FAR);
      this.y = sp.far[1] + c.y * (1 - FAR);
    } else {
      this.x = sp.at[0];
      this.y = sp.at[1];
    }
    this.living.x = this.x;
    this.living.y = this.y;
  }
  wake() {
    const s = this.s;
    this.alive = true;
    this.flash = 1;
    const l = this.living;
    l.visible = true;
    s.tween(l, { alpha: 1 }, 0.5);
    l.wake(7);
    l.bounce(1.4);
    s.sfx('unperfect', { x: this.x - s.cam.x });
    s.voice(this.spec.voice, 'wake', { x: this.x - s.cam.x });
    s.puff(this.x, this.y - this.spec.top, this.spec.tone, { light: true });
    s.burst('gold', this.x, this.y - this.spec.top * 0.5, { n: 18, spread: 50, light: true });
    s.stinger('step');
    s.f.enso.pulse(0.8);
  }
  update(dt) {
    this.place();
    this.k += ((this.alive ? 1 : 0) - this.k) * Math.min(1, dt * 4);
    this.flash = Math.max(0, this.flash - dt * 1.4);
    this.pulse += dt;
    this.enabled = true;
  }
  /** The pale exact shape. Near things draw it as light; far things have it drawn for them under the night. */
  drawShape(ctx, strength = 0.92) {
    if (this.k >= 0.98) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha *= (1 - this.k) * strength;
    this.spec.perfect(ctx);
    ctx.restore();
  }
  draw(ctx) {
    const sp = this.spec;
    if (!sp.far) this.drawShape(ctx);
    ctx.save();
    ctx.translate(this.x, this.y);
    // pale, exact, a little luminous: it does not belong to the night
    if (this.k < 0.98) glow(ctx, 0, -sp.top * 0.5, sp.top * 0.9 + 40, '#cfe0f0', (1 - this.k) * (sp.far ? 0.1 : 0.16 + 0.05 * Math.sin(this.pulse * 1.3)));
    if (this.flash > 0.01) glow(ctx, 0, -sp.top * 0.5, sp.top + 60, this.alive ? PAL.goldPale : PAL.white, 0.6 * this.flash);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the flight

function wayLength(i) {
  return Math.hypot(WAY[i + 1].x - WAY[i].x, WAY[i + 1].y - WAY[i].y);
}

function drawWorld(ctx, s) {
  const c = s.cam;
  ctx.drawImage(s.f.farCanvas, Math.round(-c.x * FAR), Math.round(-c.y * FAR));
  ctx.save();
  ctx.translate(-c.x, -c.y);
  for (const sl of s.f.sleepers) {
    if (!sl.spec.far) continue;
    if (sl.living.visible) sl.living.drawFar(ctx, s);
    sl.drawShape(ctx, 1);
  }
  ctx.restore();
  ctx.drawImage(s.f.worldCanvas, -c.x, -c.y, WW, WH);
}

export default {
  id: 'descent',
  act: 4,
  tint: { color: '#22365e', alpha: 0.78 },

  paint(P, s) {
    const far = makeCanvas(FW, FH);
    paintFarLand(far.getContext('2d'));
    s.f.farCanvas = far;
    const world = makeCanvas(WW * K, WH * K);
    const g = world.getContext('2d');
    g.scale(K, K);
    paintWorld(g);
    s.f.worldCanvas = world;
    // a few stars, in the way of a painting: pale dots high on the sheet
    const R = rng(77);
    const f = P.far;
    for (let i = 0; i < 70; i++) {
      f.fillStyle = rgba(PAL.paperLight, R.r(0.25, 0.8));
      f.beginPath();
      f.arc(R.r(-40, 1960), R.r(-40, 620), R.r(0.8, 2.2), 0, TAU);
      f.fill();
    }
  },

  setup(s) {
    s.f.i = 0; // which stretch of the way
    s.f.u = 0; // how far along it
    s.f.flying = false;
    s.f.holdAt = -1; // index of the waypoint we are waiting at, or -1
    s.f.holdT = 0;
    s.f.landed = false;
    s.cam.x = WAY[0].x - 960;
    s.cam.y = WAY[0].y - 540;

    s.setWalk({
      nodes: { top: [LEDGE.x, LEDGE.y, 0.8], land: [LAND.x, LAND.y, 0.9], off: [-80, 1950, 0.9] },
      edges: [['land', 'off']],
    });
    s.placeTing('top', { item: { kind: 'shard' } });
    s.ting.dir = -1;

    // the opened Circle: far ahead and above, wherever we look from
    const enso = s.add(new Enso({ r: 54, z: 1 }));
    enso.update = function (dt) {
      Enso.prototype.update.call(this, dt);
      this.x = s.cam.x + 330 + s.cam.x * 0.01;
      this.y = s.cam.y + 170 - s.cam.y * 0.03;
    };
    enso.onClick = () => {
      enso.pulse(1);
      s.note('bowl', 'gong', { soft: true });
    };
    s.f.enso = enso;

    s.f.sleepers = SLEEPERS.map((spec) => s.add(new Sleeper(s, spec)));
    s.f.tuner = new Tuner(s, {
      find: (x, y) => {
        let best = null;
        let bd = Infinity;
        for (const sl of s.f.sleepers) {
          if (sl.alive) continue;
          const d = Math.hypot(x - sl.x, y - (sl.y - sl.spec.top * 0.45));
          if (d < sl.spec.r + 20 && d < bd) {
            bd = d;
            best = sl;
          }
        }
        return best;
      },
      onWake: (sl) => sl.wake(),
    });

    const dr = s.add(new Dragon({ x: 3200, y: 980, s: 1.25, dir: 1, z: 6000, light: true, glow: 0.7 }));
    dr.onClick = () => {
      if (!s.busy) dr.say(s, 'happy');
    };
    s.f.dragon = dr;

    // the hut's window, far below in the valley: somebody has left a light on
    s.actor({
      light: true,
      z: 2,
      update() {
        this.x = 440 + s.cam.x * (1 - FAR);
        this.y = 1206 + s.cam.y * (1 - FAR);
      },
      draw(ctx) {
        const a = clamp((s.cam.x - 700) / 500);
        if (a <= 0) return;
        ctx.globalAlpha = a;
        glow(ctx, this.x, this.y, 30, PAL.ember, 0.7 + 0.2 * Math.sin(s.t * 3));
        ctx.fillStyle = PAL.gamboge;
        ctx.fillRect(this.x - 3, this.y - 3, 6, 6);
        ctx.globalAlpha = 1;
      },
    });
    // fireflies among the great trees, at the end of the way
    for (let i = 0; i < 12; i++) {
      const fx = 120 + ((i * 197) % 900);
      const fy = 1500 + ((i * 131) % 380);
      const ph = i * 1.7;
      s.actor({
        light: true,
        z: 7000,
        draw(ctx) {
          const x = fx + Math.sin(s.t * 0.6 + ph) * 30;
          const y = fy + Math.sin(s.t * 0.9 + ph * 2) * 18;
          const f = 0.5 + 0.5 * Math.sin(s.t * 2.2 + ph);
          glow(ctx, x, y, 26, '#d8e86a', 0.5 * f);
          ctx.fillStyle = rgba('#f4ffb0', 0.5 + 0.5 * f);
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, TAU);
          ctx.fill();
        },
      });
    }

    s.ambience({ night: 0.4, heights: 0.4, wind: 0.3 });
    s.music({ mode: 'yu', mood: 'night', density: 0.25 });
    s.space('heights');
  },

  async enter(s) {
    const t = s.ting;
    const dr = s.f.dragon;
    await s.wait(1.2);
    t.lookAt(t.x - 300, t.y + 200);
    // up through the cloud comes somebody who would not come before
    await dr.flyPath(s, [[3400, 840], [3640, 600], [LEDGE.x - 210, LEDGE.y - 150]], { speed: 520 });
    await dr.happy(s);
    t.lookAt(null);
    await t.emote('joy');
    await dr.flyTo(s, LEDGE.x - 150, LEDGE.y - 96, { dur: 0.9 });
    const seat = dr.seat;
    await t.hopTo(seat.x, seat.y, { h: 80, dur: 0.5 });
    dr.carry(t);
    await dr.say(s, 'happy');
    s.f.flying = true;
  },

  update(s, dt) {
    const dr = s.f.dragon;
    if (s.f.flying && !s.f.landed) {
      const here = WAY[s.f.i];
      const next = WAY[s.f.i + 1];
      // waiting at a place where something sleeps?
      const need = here.wait && s.f.u === 0 ? here.wait.filter((n) => !s.f.sleepers.find((sl) => sl.name === n).alive) : [];
      if (need.length) {
        if (s.f.holdAt !== s.f.i) {
          s.f.holdAt = s.f.i;
          s.f.holdT = 0;
        }
        s.f.holdT += dt;
        // show how, now and then
        // its staff appears by itself: there is always something on the screen to touch
        if (!s.f.tuner.demo && s.f.holdT > 1.2) s.f.tuner.select(s.f.sleepers.find((sl) => sl.name === need[0]));
      } else if (next) {
        s.f.holdAt = -1;
        s.f.u += (SPEED * dt) / wayLength(s.f.i);
        if (s.f.u >= 1) {
          s.f.u = 0;
          s.f.i++;
        }
      } else if (!s.f.landing) {
        s.f.landing = true;
        this.land(s);
      }
      const a = WAY[s.f.i];
      const b = WAY[s.f.i + 1] || a;
      const cx = a.x + (b.x - a.x) * s.f.u;
      const cy = a.y + (b.y - a.y) * s.f.u;
      s.cam.x = clamp(cx - 960, 0, WW - 1920);
      s.cam.y = clamp(cy - 540, 0, WH - 1080);
      if (!s.f.landing) {
        // the dragon swims ahead of the middle of the picture; where we wait, it circles
        const t = s.t;
        const circling = need.length > 0;
        const tx = cx + (circling ? Math.cos(t * 0.9) * 230 : -40 + Math.sin(t * 0.5) * 50) + 120;
        const ty = cy + (circling ? Math.sin(t * 0.9) * 90 - 150 : -110 + Math.sin(t * 0.9) * 34);
        const k = Math.min(1, dt * 2.2);
        dr.x += (tx - dr.x) * k;
        dr.y += (ty - dr.y) * k;
      }
    }
    if (s.f.tuner) s.f.tuner.update(dt);
  },

  async land(s) {
    const dr = s.f.dragon;
    const t = s.ting;
    await s.cut(async () => {
      await dr.flyPath(s, [[dr.x - 160, dr.y + 80], [LAND.x + 380, LAND.y - 330], [LAND.x + 130, LAND.y - 170]], { speed: 420 });
      await s.wait(0.3);
      dr.release();
      await t.hopTo(LAND.x, LAND.y, { h: 70, dur: 0.55, node: 'land' });
      s.f.landed = true;
      t.lookAt(dr.x, dr.y);
      await dr.happy(s);
      await t.emote('yes');
      t.lookAt(null);
      await dr.flyTo(s, LAND.x + 300, LAND.y - 40, { dur: 1.2 });
      await dr.coil(s);
      s.music({ mode: 'jue', mood: 'forest', density: 0.2 });
      await s.think(t, ['moon', 'arrow', 'heart'], { dur: 2.6 });
      await t.goTo('off', {});
      s.exit('greeting');
    });
  },

  onPress(s, x, y) {
    return s.f.tuner.press(x, y);
  },
  onHoldStart(s, x, y) {
    if (!s.busy) s.f.tuner.begin(x, y);
  },
  onHoldEnd(s) {
    s.f.tuner.end();
  },
  onDrag(s) {
    if (s.busy || s.f.tuner.active) return;
    s.f.tuner.begin(s.game.pointer.downX, s.game.pointer.downY);
  },
  onDragEnd(s) {
    s.f.tuner.end();
  },
  onGround() {
    return true; // nobody walks here: we are in the air
  },

  drawBack(ctx, s) {
    drawWorld(ctx, s);
  },
  drawFront(ctx, s) {
    s.f.tuner.draw(ctx);
  },

  hintAnchor(s) {
    const sl = s.f.sleepers.find((x) => !x.alive && x.x - s.cam.x > 60 && x.x - s.cam.x < 1860 && x.y - s.cam.y > 100 && x.y - s.cam.y < 1040);
    if (sl) return { x: sl.x, y: sl.y, bubbleUp: sl.spec.top + 190 };
    return { x: s.f.dragon.x, y: s.f.dragon.y, bubbleUp: 140 };
  },
  hint(s) {
    const sl = s.f.sleepers.find((x) => !x.alive && x.x - s.cam.x > 60 && x.x - s.cam.x < 1860 && x.y - s.cam.y > 100 && x.y - s.cam.y < 1040);
    return sl ? ['tune'] : null;
  },

  solve: [
    async (s) => {
      const get = (n) => s.f.sleepers.find((sl) => sl.name === n);
      await s.until(() => s.f.holdAt === 2 && !s.busy);
      await s.f.tuner.solve(get('hill'));
      await s.wait(0.4);
      await s.f.tuner.solve(get('canal'));
    },
    async (s) => {
      const get = (n) => s.f.sleepers.find((sl) => sl.name === n);
      await s.until(() => s.f.holdAt === 4);
      await s.f.tuner.solve(get('stalk'));
    },
    async (s) => {
      const get = (n) => s.f.sleepers.find((sl) => sl.name === n);
      await s.until(() => s.f.holdAt === 5);
      await s.f.tuner.solve(get('pebble'));
      await s.until(() => s.leaving);
    },
  ],
};
