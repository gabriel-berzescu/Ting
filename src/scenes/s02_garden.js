// Act one, scene two: THE GARDEN. Morning.
//
// Ting climbs out of the hut's window into the garden. The way on is a round gate in the garden wall, and a great snail
// is asleep in it, shell plugging the hole. Snails dream of rain.
//
//   1. The stone basin is dry: a frog is stuck in the bamboo spout. Ring near it and the frog pops out; water runs again,
//      the tipping bamboo fills, tips into the basin and knocks back on its stone: tok.
//   2. Scoop water from the basin.
//   3. Pour it on the snail. It wakes and slides aside. The jackdaw on the wall flies on toward the mountain.
//   4. Out through the gate.
//
// Toys: stepping stones that sing the five tones when walked on, a stone lantern that wants a light (it gets one in act four),
// a well with an echo, a bucket, the pine, steam from the window.
//
// This file is also the model for how a scene is written: paint(), setup(), enter(), update(), onRing(), hint(), solve.

import { PAL, rgba, mix, TONE_ORDER } from '../art/palette.js';
import { stroke, wash, blot, dab, dots, line, splatter, quickStroke, ellipsePoly, glow } from '../art/brush.js';
import { mountain, mist, rock, ground, theCircle, birds, puddle } from '../art/landscape.js';
import { pine, bamboo, tree, grass, fern, moss } from '../art/plants.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, Spirit, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';

const GATE = { x: 1610, y: 640, r: 118 };
const SPOUT = { x: 706, y: 716 }; // the open end of the bamboo spout
const PIVOT = { x: 792, y: 792 }; // where the tipping bamboo turns
const BASIN = { x: 700, y: 872 };
const CIRCLE = { x: 1290, y: 168, r: 44 }; // where the Circle hangs in this sky

registerIcon('frog', (c) => {
  c.fillStyle = PAL.moss;
  c.beginPath();
  c.ellipse(0, 8, 24, 15, 0, 0, TAU);
  c.fill();
  for (const x of [-12, 12]) {
    c.beginPath();
    c.arc(x, -8, 9, 0, TAU);
    c.fill();
  }
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(0, 8, 24, 15, 0, 0, TAU);
  c.stroke();
  c.fillStyle = PAL.ink;
  for (const x of [-12, 12]) {
    c.beginPath();
    c.arc(x, -8, 3.6, 0, TAU);
    c.fill();
  }
  c.beginPath();
  c.arc(0, 8, 10, 0.2, Math.PI - 0.2);
  c.stroke();
});
registerIcon('snail', (c) => {
  c.fillStyle = PAL.clay;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-26, 20);
  c.quadraticCurveTo(10, 26, 26, 16);
  c.quadraticCurveTo(30, 6, 22, 2);
  c.lineTo(-10, 10);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAL.ochre;
  c.beginPath();
  c.arc(-6, -2, 18, 0, TAU);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(-6, -2, 9, 0.5, TAU);
  c.stroke();
  c.beginPath();
  c.moveTo(22, 2);
  c.lineTo(26, -12);
  c.moveTo(27, 6);
  c.lineTo(34, -6);
  c.stroke();
});

// ------------------------------------------------------------------ painting

/** A flat, fully opaque shape: for walls that must hide what is behind them. Texture goes on top with wash(). */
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

/** o.circle: false leaves the Circle out of the sky (the night scene hangs the opened one there as an actor). */
function paintFar(g, o = {}) {
  if (o.circle !== false) theCircle(g, CIRCLE.x, CIRCLE.y, CIRCLE.r, { sky: 0.7, seed: 4 });
  mountain(g, { peaks: [[1250, 330, 250], [1570, 250, 220], [900, 210, 250]], baseY: 540, color: PAL.indigoPale, alpha: 0.5, seed: 12, texture: 0.25, shade: 0.3 });
  mountain(g, { peaks: [[560, 190, 260], [1900, 230, 240]], baseY: 560, color: PAL.indigo, alpha: 0.42, seed: 7, texture: 0.4, trees: 0.6 });
  mist(g, { x: 1100, y: 500, w: 2100, h: 110, seed: 3, alpha: 0.9 });
  birds(g, 760, 190, 4, { seed: 5, size: 8 });
  // what is seen through the round gate: a path going up into the light
  const gx = GATE.x;
  wash(g, [[gx - 150, 700], [gx + 150, 690], [gx + 150, 800], [gx - 150, 800]], { color: PAL.moss, alpha: 0.28, spread: 0.1, seed: 8 });
  stroke(g, [[gx - 10, 770], [gx + 20, 720], [gx - 10, 680], [gx + 15, 640]], { w: 16, color: PAL.paperLight, alpha: 0.9, taper: [0, 0.7], seed: 3, grain: 0.1, core: 0 });
  tree(g, gx + 70, 730, 190, { seed: 9, alpha: 0.5, density: 0.8 });
  mist(g, { x: gx, y: 610, w: 420, h: 110, seed: 9, alpha: 0.7 });
}

function paintWall(g) {
  const R = rng(202);
  // bamboo looking over the wall
  for (let i = 0; i < 6; i++) bamboo(g, 500 + i * 44 + (i % 2) * 16, 640, 360 + ((i * 71) % 130), { seed: i + 20, color: PAL.inkMist, leafColor: PAL.inkMid, alpha: 0.75, lean: -0.04 + i * 0.02 });
  tree(g, 1880, 620, 330, { seed: 14, alpha: 0.6, lean: -0.1 });
  // the wall: old plaster
  const top = (x) => 502 - (x - 430) * 0.02;
  const base = (x) => 772 - (x - 430) * 0.006;
  const wallPoly = [[430, top(430)], [1000, top(1000)], [1990, top(1990)], [1990, base(1990)], [1000, base(1000)], [430, base(430)]];
  solid(g, wallPoly, '#efe7d2');
  wash(g, wallPoly, { color: '#e2d6ba', alpha: 0.5, spread: 0.006, layers: 10, seed: 5, grain: 0.6 });
  wash(g, [[430, top(430) + 8], [1990, top(1990) + 8], [1990, top(1990) + 70], [430, top(430) + 70]], { color: PAL.inkSoft, alpha: 0.3, spread: 0.02, seed: 15, fade: { from: [0, 500], to: [0, 560], a0: 1, a1: 0 } });
  // damp rising from the ground, rain stains from the coping
  wash(g, [[430, 690], [900, 700], [1400, 690], [1990, 696], [1990, base(1990)], [430, base(430)]], { color: PAL.inkPale, alpha: 0.3, spread: 0.05, seed: 6, fade: { from: [0, 770], to: [0, 680], a0: 1, a1: 0 } });
  for (let i = 0; i < 9; i++) {
    const x = R.r(460, 1960);
    const len = R.r(30, 110);
    stroke(g, [[x, top(x) + 22], [x + R.r(-4, 4), top(x) + 22 + len * 0.6], [x + R.r(-6, 6), top(x) + 22 + len]], { w: R.r(6, 16), color: PAL.inkPale, alpha: R.r(0.06, 0.14), dry: 0.6, taper: [0, 0.8], seed: i + 30, core: 0 });
  }
  // a crack or two, a patch where the plaster fell
  line(g, [[980, 560], [996, 610], [984, 650], [1004, 700]], { w: 1.6, alpha: 0.5, seed: 4 });
  // the round gate: cut it out, then ring it with stone
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(GATE.x, GATE.y, GATE.r, 0, TAU);
  g.fill();
  g.restore();
  const ring = [];
  for (let a = -Math.PI / 2; a <= Math.PI * 1.5 + 0.01; a += 0.16) ring.push([GATE.x + Math.cos(a) * (GATE.r + 6), GATE.y + Math.sin(a) * (GATE.r + 6)]);
  stroke(g, ring, { w: 17, color: PAL.inkMid, alpha: 0.8, dry: 0.3, taper: [0.02, 0.02], tip: [0.9, 0.9], seed: 11, wobble: 0.6 });
  stroke(g, ring.map((p) => [GATE.x + (p[0] - GATE.x) * 0.955, GATE.y + (p[1] - GATE.y) * 0.955]), { w: 2.4, alpha: 0.8, taper: [0.02, 0.02], tip: [0.9, 0.9], seed: 12, core: 0 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.1;
    line(g, [[GATE.x + Math.cos(a) * (GATE.r - 2), GATE.y + Math.sin(a) * (GATE.r - 2)], [GATE.x + Math.cos(a) * (GATE.r + 15), GATE.y + Math.sin(a) * (GATE.r + 15)]], { w: 1.6, alpha: 0.55, seed: i });
  }
  // the coping: a dark run of tiles
  const cope = [];
  for (let x = 424; x <= 1996; x += 60) cope.push([x, top(x) - 4 + R.r(-2, 2)]);
  stroke(g, cope, { w: 26, color: PAL.inkSoft, alpha: 0.92, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 13, wobble: 0.4 });
  stroke(g, cope.map((p) => [p[0], p[1] - 12]), { w: 5, alpha: 0.9, dry: 0.4, taper: [0, 0], tip: [1, 1], seed: 14 });
  for (let x = 440; x < 1990; x += 23) {
    const y = top(x) + 10;
    line(g, [[x - 8, y], [x, y + 7], [x + 8, y]], { w: 2, alpha: 0.7, seed: x });
  }
  dots(g, 900, top(900) - 16, { n: 16, rx: 160, ry: 5, color: PAL.mossDeep, seed: 3 });
  dots(g, 1800, top(1800) - 16, { n: 12, rx: 100, ry: 5, color: PAL.mossDeep, seed: 4 });
}

function paintGround(g) {
  const R = rng(303);
  // the garden floor: moss, lighter where feet have passed
  const edge = [[420, 772], [800, 770], [1200, 768], [1600, 766], [1990, 764]];
  wash(g, [...edge, [1990, 1140], [-60, 1140], [-60, 860], [420, 850]], { color: '#b9b98a', alpha: 0.55, spread: 0.012, seed: 2, grain: 0.35 });
  wash(g, [[380, 800], [900, 782], [1500, 780], [1990, 776], [1990, 880], [1300, 860], [700, 868], [380, 880]], { color: PAL.moss, alpha: 0.4, spread: 0.08, seed: 3, grain: 0.5 });
  wash(g, [[-60, 960], [500, 970], [1000, 990], [1600, 965], [1990, 950], [1990, 1140], [-60, 1140]], { color: PAL.mossDeep, alpha: 0.3, spread: 0.08, seed: 4, grain: 0.5, fade: { from: [0, 950], to: [0, 1130], a0: 0.4, a1: 1 } });
  // the worn path
  wash(g, [[250, 890], [520, 880], [900, 895], [1250, 880], [1560, 830], [1700, 790], [1740, 810], [1600, 870], [1280, 930], [900, 945], [520, 935], [250, 940]], { color: PAL.paperLight, alpha: 0.45, spread: 0.1, seed: 5, grain: 0.4 });
  stroke(g, edge, { w: 5, dry: 0.5, alpha: 0.75, seed: 6, wobble: 0.8, taper: [0.02, 0.05] });
  for (let i = 0; i < 26; i++) {
    const x = R.r(440, 1960);
    if (Math.abs(x - GATE.x) < 140) continue;
    grass(g, x, 772 + R.r(-2, 4), { n: R.i(3, 6), h: R.r(14, 30), seed: i, alpha: 0.7 });
  }
  moss(g, 1000, 862, 300, { h: 34, seed: 6 });
  moss(g, 1420, 1000, 260, { h: 40, seed: 7 });
  moss(g, 360, 1010, 240, { h: 36, seed: 8 });
  for (let i = 0; i < 9; i++) dots(g, R.r(100, 1850), R.r(930, 1060), { n: 10, rx: 70, ry: 14, color: PAL.mossDeep, alpha: [0.2, 0.55], seed: i + 40 });
  // stones and green things that only stand about
  rock(g, 914, 874, 92, 40, { seed: 3, moss: 0.6 }); // the stone the tipping bamboo knocks on
  rock(g, 1486, 800, 96, 50, { seed: 8, moss: 1 });
  fern(g, 1760, 792, { seed: 2, h: 60 });
  fern(g, 936, 850, { seed: 5, h: 46 });
  grass(g, 620, 878, { seed: 9, h: 30 });
  grass(g, 1470, 888, { seed: 10, h: 34 });
  // the pine behind the lantern
  pine(g, 1175, 776, 440, { seed: 6, lean: -0.3, crooked: 1.3, spread: 0.5 });
  // the post that holds the spout
  stroke(g, [[600, 866], [602, 780], [598, 690]], { w: 20, color: PAL.bambooGreen, alpha: 0.9, dry: 0.25, taper: [0, 0], tip: [1, 1], seed: 4, wobble: 0.2 });
  line(g, [[590, 780], [600, 777], [611, 780]], { w: 3, alpha: 0.8, seed: 1 });
  stroke(g, [[586, 704], [600, 716], [614, 704]], { w: 4, color: PAL.umber, alpha: 0.9, seed: 2 }); // the binding
  // the fork the tipping bamboo turns on
  for (const dx of [-12, 12]) stroke(g, [[PIVOT.x + dx, 852], [PIVOT.x + dx * 0.9, PIVOT.y - 16]], { w: 7, color: PAL.wood, alpha: 0.95, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: dx + 20 });
}

function paintHut(g) {
  const R = rng(404);
  // plaster wall of the hut, a post, the window Ting climbs out of
  solid(g, [[-60, 190], [432, 236], [432, 846], [-60, 866]], '#f3ecd9');
  wash(g, [[-60, 190], [432, 236], [432, 846], [-60, 866]], { color: '#e4d8bc', alpha: 0.45, spread: 0.005, layers: 10, seed: 3, grain: 0.6 });
  wash(g, [[-60, 700], [432, 690], [432, 846], [-60, 866]], { color: PAL.inkPale, alpha: 0.26, spread: 0.05, seed: 4, fade: { from: [0, 850], to: [0, 690], a0: 1, a1: 0 } });
  // window: dark inside
  wash(g, [[134, 402], [330, 410], [330, 562], [134, 560]], { color: PAL.inkWarm, alpha: 0.86, spread: 0.01, seed: 5, grain: 0.4 });
  g.save();
  g.beginPath();
  g.rect(136, 404, 192, 156);
  g.clip();
  glow(g, 170, 560, 150, PAL.ember, 0.4); // the hearth, somewhere below the window
  // three whole cups on a shelf inside, turned away
  for (const cx of [222, 256, 290]) {
    wash(g, [[cx - 13, 498], [cx - 9, 516], [cx + 9, 516], [cx + 13, 498]], { color: PAL.glaze, alpha: 0.5, spread: 0.03, seed: cx });
    line(g, [[cx - 12, 504], [cx + 12, 504]], { w: 1.6, color: PAL.cobalt, alpha: 0.5, seed: cx });
  }
  line(g, [[200, 518], [316, 519]], { w: 3, color: PAL.wood, alpha: 0.6, seed: 5 });
  g.restore();
  // timbers
  const beam = (pts, w, seed) => stroke(g, pts, { w, color: PAL.woodDark, alpha: 0.94, dry: 0.32, taper: [0, 0], tip: [1, 1], seed, wobble: 0.5 });
  beam([[432, 226], [434, 540], [431, 852]], 30, 7);
  beam([[-60, 640], [200, 646], [432, 650]], 18, 8);
  beam([[124, 398], [340, 406]], 13, 9);
  beam([[128, 396], [130, 566]], 12, 10);
  beam([[336, 404], [334, 570]], 12, 11);
  stroke(g, [[108, 566], [232, 571], [358, 568]], { w: 15, color: PAL.wood, alpha: 0.96, dry: 0.25, taper: [0, 0], tip: [1, 1], seed: 12 }); // the sill
  line(g, [[112, 575], [356, 577]], { w: 2, alpha: 0.6, seed: 2 });
  // the eave: thatch, heavy and dry
  for (let i = 0; i < 46; i++) {
    const u = i / 45;
    const x = -70 + u * 640;
    const y = 96 + u * 150 + R.r(-6, 6);
    stroke(g, [[x, y - 70], [x + 14, y - 20], [x + 22 + R.r(-6, 6), y + 40 + R.r(0, 26)]], { w: R.r(12, 22), color: mix(PAL.umber, PAL.ink, R.r(0.2, 0.6)), alpha: 0.9, dry: R.r(0.3, 0.7), taper: [0, 0.5], tip: [1, 0.2], seed: i + 50 });
  }
  stroke(g, [[-70, 60], [240, 130], [580, 220]], { w: 22, color: PAL.ink, alpha: 0.9, dry: 0.35, taper: [0, 0.1], tip: [1, 0.6], seed: 99 });
  // the veranda board
  wash(g, [[-60, 846], [470, 830], [486, 868], [-60, 892]], { color: PAL.wood, alpha: 0.9, spread: 0.01, seed: 13, grain: 0.4 });
  stroke(g, [[-60, 848], [470, 831]], { w: 4, alpha: 0.85, dry: 0.4, seed: 14 });
  stroke(g, [[-60, 891], [486, 868]], { w: 5, alpha: 0.85, dry: 0.4, seed: 15 });
  for (const x of [80, 250, 400]) line(g, [[x, 842 - x * 0.03], [x + 6, 884 - x * 0.04]], { w: 1.6, alpha: 0.5, seed: x });
  // a pair of straw sandals left by the door
  for (const [sx, sy] of [[60, 906], [108, 914]]) {
    wash(g, ellipsePoly(sx, sy, 30, 10, 10, -0.1), { color: PAL.ochre, alpha: 0.85, spread: 0.05, seed: sx });
    line(g, [[sx - 24, sy], [sx + 26, sy - 2]], { w: 1.6, alpha: 0.6, seed: sx });
    line(g, [[sx - 6, sy - 9], [sx + 12, sy], [sx - 4, sy + 8]], { w: 2.4, color: PAL.indigo, alpha: 0.8, seed: sx + 1 });
  }
}

function paintNear(g) {
  // things close to the eye: a pine bough from the upper right, ferns at the lower corners
  const R = rng(505);
  stroke(g, [[1990, 30], [1820, 60], [1690, 120], [1600, 110]], { w: 26, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.5], seed: 3 });
  stroke(g, [[1860, 54], [1800, 150], [1730, 200]], { w: 12, color: PAL.inkWarm, alpha: 0.95, dry: 0.4, taper: [0, 0.5], seed: 4 });
  for (const [x, y, r] of [[1600, 100, 70], [1690, 130, 80], [1730, 205, 74], [1800, 90, 78], [1900, 80, 84], [1850, 170, 70]]) {
    blot(g, x, y, r * 0.9, { color: PAL.pine, alpha: 0.3, spread: 0.3, seed: x, squash: 0.7 });
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i / 15 - 0.5) * 3.0 + R.r(-0.1, 0.1);
      const len = r * R.r(0.7, 1.1);
      quickStroke(g, [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: 4.4, color: PAL.pine, alpha: R.r(0.75, 1), taper: [0.1, 0.7], tip: [0.8, 0.05] });
    }
  }
  fern(g, 40, 1110, { seed: 3, h: 190, n: 6, color: PAL.pine, alpha: 0.95 });
  fern(g, 1860, 1120, { seed: 5, h: 210, n: 6, color: PAL.pine, alpha: 0.95 });
  grass(g, 1700, 1100, { n: 9, h: 120, seed: 4, color: PAL.pine, alpha: 0.9 });
}

// ------------------------------------------------------------------ the things in the garden

function makeStones(s) {
  const xs = [410, 880, 1000, 1150, 1466];
  s.f.stones = xs.map((x, i) => {
    const tone = TONE_ORDER[i];
    const y = 918 - Math.abs(i - 2) * 3 - (i === 4 ? 52 : 0);
    const st = s.spirit({
      name: 'stone' + i,
      x,
      y,
      z: 10 + i, // flat on the ground: always under Ting
      w: 150,
      h: 70,
      ay: 0.72,
      stay: 2.5,
      voice: 'stone',
      eyes: { x: 75, y: 44, s: 1.0, gap: 22 },
      hit: { w: 130, h: 44, ay: 0.6 },
      paint(g, w, h) {
        wash(g, ellipsePoly(w / 2, h * 0.58, w * 0.42, h * 0.26, 12), { color: PAL.inkMid, alpha: 0.72, spread: 0.05, seed: i + 3 });
        wash(g, ellipsePoly(w / 2, h * 0.47, w * 0.4, h * 0.2, 12), { color: PAL.inkPale, alpha: 0.75, spread: 0.05, seed: i + 5 });
        stroke(g, [[w * 0.08, h * 0.58], [w * 0.2, h * 0.76], [w * 0.5, h * 0.84], [w * 0.8, h * 0.76], [w * 0.92, h * 0.58]], { w: 4, dry: 0.4, alpha: 0.8, seed: i + 7 });
        line(g, [[w * 0.1, h * 0.5], [w * 0.3, h * 0.32], [w * 0.6, h * 0.28], [w * 0.88, h * 0.46]], { w: 1.8, alpha: 0.6, seed: i });
        dots(g, w * 0.36 + i * 6, h * 0.36, { n: 9, rx: w * 0.2, ry: 4, color: PAL.mossDeep, seed: i + 1 });
      },
    });
    st.tone = tone;
    st.sing = () => {
      st.wake(2.5);
      st.bounce(0.9);
      s.note('stone', tone, { x: st.x });
      s.puff(st.x, st.y - 30, tone);
    };
    st.onClick = () => st.sing();
    return st;
  });
}

function makeWaterWorks(s) {
  // the basin: a hollowed stone
  const basin = s.sprite({
    name: 'basin',
    x: BASIN.x,
    y: BASIN.y + 24,
    w: 230,
    h: 120,
    ay: 0.86,
    hit: { w: 200, h: 90, ay: 0.8 },
    paint(g, w, h) {
      wash(g, [[18, 44], [40, 100], [190, 102], [212, 44]], { color: PAL.inkMid, alpha: 0.8, spread: 0.04, seed: 3 });
      wash(g, [[18, 44], [30, 86], [70, 100], [60, 50]], { color: PAL.ink, alpha: 0.3, spread: 0.1, seed: 4 });
      wash(g, ellipsePoly(w / 2, 44, 97, 21, 16), { color: PAL.inkPale, alpha: 0.95, spread: 0.02, seed: 5 });
      wash(g, ellipsePoly(w / 2, 46, 76, 14, 16), { color: PAL.inkSoft, alpha: 0.75, spread: 0.03, seed: 6 }); // the hollow
      stroke(g, [[16, 44], [34, 96], [80, 106], [150, 106], [196, 96], [214, 44]], { w: 5, dry: 0.4, seed: 7, alpha: 0.85 });
      const rim = [];
      for (let a = 0; a <= TAU + 0.1; a += 0.3) rim.push([w / 2 + Math.cos(a) * 98, 44 + Math.sin(a) * 21]);
      stroke(g, rim, { w: 3, dry: 0.3, seed: 8, alpha: 0.8, taper: [0.02, 0.02], tip: [1, 1] });
      dots(g, 60, 88, { n: 14, rx: 40, ry: 10, color: PAL.mossDeep, seed: 2 });
      dots(g, 180, 80, { n: 8, rx: 20, ry: 12, color: PAL.moss, seed: 3 });
    },
    drawOver(ctx) {
      const lv = s.f.level;
      if (lv <= 0.01) return;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(115, 46, 76, 14, 0, 0, TAU);
      ctx.clip();
      const yy = 56 - 10 * lv;
      ctx.fillStyle = rgba(PAL.water, 0.92);
      ctx.beginPath();
      ctx.ellipse(115, yy, 70 + 6 * lv, 12, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.75);
      ctx.lineWidth = 1.6;
      const t = s.t;
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.5 + i * 0.5) % 1;
        ctx.globalAlpha = (1 - k) * 0.8;
        ctx.beginPath();
        ctx.ellipse(98, yy, 10 + k * 46, 2 + k * 8, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
  basin.onClick = async () => {
    if (!(await s.approach('basin'))) return;
    await s.cut(async () => {
      const t = s.ting;
      t.face(BASIN.x);
      if (s.f.level < 0.3) {
        // dry
        t.lookAt(BASIN.x, BASIN.y - 30);
        await t.emote('sad');
        t.lookAt(null);
        await s.think(t, ['drop', 'q']);
      } else if (t.empty) {
        await t.scoop(2);
        s.f.level = Math.max(0.3, s.f.level - 0.25);
        await t.emote('yes');
      } else if (t.has('water')) {
        await t.pourAt(BASIN.x, BASIN.y - 26, { all: true });
        s.f.level = Math.min(1, s.f.level + 0.25);
      }
    });
  };

  // the spout: a length of bamboo, and for now a frog in it
  const spout = s.sprite({
    name: 'spout',
    x: 600,
    y: 708,
    w: 150,
    h: 60,
    ax: 0.1,
    ay: 0.5,
    z: 700,
    hit: { w: 150, h: 60, ax: 0.1, ay: 0.5 },
    paint(g, w, h) {
      stroke(g, [[6, 26], [70, 29], [118, 33]], { w: 24, color: PAL.bambooGreen, alpha: 0.95, dry: 0.2, taper: [0, 0], tip: [1, 1], seed: 3, wobble: 0.2 });
      line(g, [[58, 17], [61, 30], [58, 42]], { w: 3, color: PAL.pine, alpha: 0.85, seed: 1 });
      wash(g, ellipsePoly(120, 33, 6, 12, 10), { color: PAL.ink, alpha: 0.9, spread: 0.03, seed: 4 }); // the dark mouth
      line(g, [[8, 15], [116, 21]], { w: 1.6, color: '#dfe8c8', alpha: 0.7, seed: 2 });
    },
    drawOver(ctx) {
      if (!s.f.frogIn) return;
      // two worried eyes in the dark of the pipe, and a bulge
      const b = spout.blink > 0 ? 0.1 : 1;
      drawEyes(ctx, 119, 33, { s: 0.8, gap: 0.1, open: b, color: PAL.gamboge, glint: PAL.ink });
      ctx.fillStyle = PAL.gamboge;
      ctx.beginPath();
      ctx.ellipse(119, 28, 3.2, 3.2 * b, 0, 0, TAU);
      ctx.ellipse(120, 38, 3.2, 3.2 * b, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(120.4, 28, 1.3 * b, 0, TAU);
      ctx.arc(121.2, 38, 1.3 * b, 0, TAU);
      ctx.fill();
    },
  });
  spout.blink = 0;
  spout.wob = 0;
  spout.update = (dt) => {
    spout.blink -= dt;
    if (spout.blink < -3) spout.blink = 0.14;
    spout.wob = Math.max(0, spout.wob - dt * 1.8);
    spout.rot = Math.sin(s.t * 46) * 0.035 * spout.wob;
  };
  spout.onClick = async () => {
    spout.wob = 1;
    if (s.f.frogIn) {
      s.voice('frog', 'grumpy', { x: spout.x, muffled: true });
      s.puff(SPOUT.x, SPOUT.y - 20, null, { dull: true });
    } else s.sfx('knock', { tone: 'jue', x: spout.x });
  };

  // the tipping bamboo (the "deer scarer"): fills at the mouth, tips, pours, falls back on its stone
  const tip = s.sprite({
    name: 'tipper',
    x: PIVOT.x,
    y: PIVOT.y,
    w: 220,
    h: 50,
    ax: 0.42,
    ay: 0.5,
    z: 860,
    hit: { w: 200, h: 70, ax: 0.42, ay: 0.5 },
    paint(g, w, h) {
      stroke(g, [[8, 25], [100, 25], [212, 25]], { w: 26, color: PAL.bambooGreen, alpha: 0.96, dry: 0.2, taper: [0, 0], tip: [1, 1], seed: 5, wobble: 0.15 });
      line(g, [[72, 12], [75, 25], [72, 38]], { w: 3, color: PAL.pine, alpha: 0.85, seed: 1 });
      line(g, [[150, 12], [153, 25], [150, 38]], { w: 3, color: PAL.pine, alpha: 0.85, seed: 2 });
      // the mouth, cut at a slant
      wash(g, [[2, 14], [20, 12], [10, 38], [0, 36]], { color: PAL.ink, alpha: 0.85, spread: 0.03, seed: 3 });
      line(g, [[20, 13], [200, 15]], { w: 1.6, color: '#dfe8c8', alpha: 0.7, seed: 3 });
    },
  });
  tip.rest = 0.38; // mouth up under the spout, tail down on its stone
  tip.rot = tip.rest;
  tip.fill = 0;
  tip.phase = 'wait';
  tip.onClick = async () => {
    if (tip.phase !== 'wait') return;
    // a push: it rocks and knocks
    tip.phase = 'push';
    await s.tween(tip, { rot: tip.rest - 0.22 }, 0.18, ease.out);
    await s.tween(tip, { rot: tip.rest }, 0.16, ease.in);
    tok(s);
    tip.phase = 'wait';
  };
  s.f.tip = tip;

  // the frog, once it is out
  const frog = s.spirit({
    name: 'frog',
    x: SPOUT.x,
    y: SPOUT.y,
    w: 80,
    h: 60,
    z: 870,
    sleepy: false,
    voice: 'frog',
    visible: false,
    eyes: [{ x: 28, y: 20, s: 0.9, gap: 0.1 }, { x: 52, y: 20, s: 0.9, gap: 0.1 }],
    paint(g, w, h) {
      wash(g, ellipsePoly(40, 40, 30, 17, 12), { color: PAL.moss, alpha: 0.95, spread: 0.04, seed: 3 });
      wash(g, ellipsePoly(40, 46, 22, 9, 10), { color: '#dfe2b0', alpha: 0.9, spread: 0.05, seed: 4 });
      for (const x of [28, 52]) wash(g, ellipsePoly(x, 22, 11, 11, 10), { color: PAL.moss, alpha: 0.98, spread: 0.03, seed: x });
      stroke(g, [[10, 42], [18, 56], [40, 59], [62, 56], [70, 42]], { w: 3, alpha: 0.8, seed: 5 });
      stroke(g, [[12, 50], [2, 57], [14, 58]], { w: 3, alpha: 0.8, seed: 6 });
      stroke(g, [[68, 50], [78, 57], [66, 58]], { w: 3, alpha: 0.8, seed: 7 });
      line(g, [[28, 40], [40, 44], [52, 40]], { w: 2, alpha: 0.7, seed: 1 });
      dots(g, 40, 34, { n: 5, rx: 16, ry: 5, color: PAL.mossDeep, seed: 2, size: [1.4, 2.6] });
    },
  });
  frog.onClick = async () => {
    frog.poke(s, 'happy');
    const y0 = frog.y;
    await s.run(0.3, (k) => (frog.y = y0 - Math.sin(Math.PI * k) * 26));
    frog.y = y0;
  };
  s.f.frog = frog;
}

function tok(s) {
  s.sfx('tok', { x: PIVOT.x + 110, big: true });
  s.ripple(PIVOT.x + 112, 834, { r0: 6, r1: 40, dur: 0.4, color: PAL.inkSoft, width: 2 });
  if (!s.f.frogIn && s.f.frog.visible) {
    s.f.frog.bounce(0.6);
    s.voice('frog', 'chat', { x: s.f.frog.x });
  }
}

function makeLantern(s) {
  const lantern = s.spirit({
    name: 'lantern',
    x: 1010,
    y: 862,
    w: 220,
    h: 330,
    stay: 2.2,
    mood: 'grumpy',
    voice: 'lantern',
    eyes: { x: 110, y: 118, s: 1.25, gap: 30 },
    hit: { w: 150, h: 300, ay: 1 },
    paint(g, w, h) {
      const cx = w / 2;
      const stone = (poly, seed, a = 0.8) => wash(g, poly, { color: PAL.inkMid, alpha: a, spread: 0.03, seed, grain: 0.5 });
      stone([[cx - 62, 326], [cx - 54, 296], [cx + 54, 296], [cx + 62, 326]], 1); // foot
      stone([[cx - 20, 298], [cx - 16, 184], [cx + 16, 184], [cx + 20, 298]], 2); // post
      stone([[cx - 48, 186], [cx - 56, 168], [cx + 56, 168], [cx + 48, 186]], 3); // table
      stone([[cx - 40, 168], [cx - 40, 96], [cx + 40, 96], [cx + 40, 168]], 4, 0.72); // the light box
      wash(g, [[cx - 14, 132], [cx + 14, 132], [cx + 14, 162], [cx - 14, 162]], { color: PAL.ink, alpha: 0.85, spread: 0.04, seed: 5 }); // its window (a mouth)
      stone([[cx - 92, 98], [cx - 60, 62], [cx, 46], [cx + 60, 62], [cx + 92, 98], [cx + 70, 104], [cx - 70, 104]], 6, 0.85); // roof
      stone([[cx - 10, 48], [cx - 12, 26], [cx, 12], [cx + 12, 26], [cx + 10, 48]], 7); // jewel
      wash(g, [[cx - 62, 326], [cx - 54, 296], [cx - 20, 298], [cx - 16, 184], [cx - 48, 186], [cx - 56, 168], [cx - 40, 168], [cx - 40, 104], [cx - 26, 104], [cx - 24, 300]], { color: PAL.ink, alpha: 0.24, spread: 0.04, seed: 8 });
      stroke(g, [[cx - 92, 98], [cx - 60, 62], [cx, 46], [cx + 60, 62], [cx + 92, 98]], { w: 5, dry: 0.4, seed: 9, alpha: 0.85 });
      stroke(g, [[cx - 94, 99], [cx - 70, 106], [cx + 70, 106], [cx + 94, 99]], { w: 3.4, dry: 0.4, seed: 10, alpha: 0.8 });
      stroke(g, [[cx - 40, 104], [cx - 40, 168]], { w: 3.4, dry: 0.4, seed: 11, alpha: 0.8 });
      stroke(g, [[cx + 40, 104], [cx + 40, 168]], { w: 3, dry: 0.4, seed: 12, alpha: 0.75 });
      stroke(g, [[cx - 20, 186], [cx - 22, 296]], { w: 3.4, dry: 0.4, seed: 13, alpha: 0.8 });
      stroke(g, [[cx + 20, 186], [cx + 22, 296]], { w: 3, dry: 0.4, seed: 14, alpha: 0.75 });
      stroke(g, [[cx - 64, 327], [cx + 64, 327]], { w: 4, dry: 0.5, seed: 15, alpha: 0.8 });
      dots(g, cx - 20, 58, { n: 22, rx: 56, ry: 9, color: PAL.mossDeep, seed: 4 });
      dots(g, cx + 6, 172, { n: 10, rx: 40, ry: 4, color: PAL.moss, seed: 5 });
      dots(g, cx, 300, { n: 14, rx: 50, ry: 5, color: PAL.mossDeep, seed: 6 });
    },
  });
  lantern.onClick = async () => {
    lantern.poke(s, 'grumpy');
    if (!s.f.lanternAsked) {
      s.f.lanternAsked = true;
      await s.think(lantern, ['flame', 'q'], { up: 330 });
    }
  };
}

function makeWell(s) {
  const well = s.spirit({
    name: 'well',
    x: 1340,
    y: 866,
    w: 280,
    h: 390,
    stay: 4,
    voice: 'well',
    eyes: { x: 140, y: 318, s: 1.2, gap: 34, color: PAL.goldPale, glint: PAL.ink, hideAsleep: true },
    hit: { w: 240, h: 150, ay: 1 },
    paint(g, w, h) {
      const cx = w / 2;
      // posts and a little roof
      for (const dx of [-98, 98]) stroke(g, [[cx + dx, 350], [cx + dx * 0.98, 200], [cx + dx * 0.96, 70]], { w: 13, color: PAL.woodDark, alpha: 0.94, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: dx + 100 });
      stroke(g, [[cx - 104, 96], [cx + 104, 96]], { w: 10, color: PAL.woodDark, alpha: 0.94, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 4 });
      for (let i = 0; i < 20; i++) {
        const u = i / 19;
        const x = cx - 130 + u * 260;
        const peak = 30 + Math.abs(u - 0.5) * 70;
        stroke(g, [[cx + (x - cx) * 0.3, peak - 6], [x, peak + 36], [x + (u - 0.5) * 14, peak + 62]], { w: 13, color: mix(PAL.umber, PAL.ink, 0.25 + ((i * 7) % 5) * 0.08), alpha: 0.9, dry: 0.5, taper: [0, 0.5], tip: [1, 0.25], seed: i + 3 });
      }
      // the curb: a ring of stone
      wash(g, [[cx - 104, 312], [cx - 96, 380], [cx + 96, 380], [cx + 104, 312]], { color: PAL.inkMid, alpha: 0.82, spread: 0.03, seed: 5, grain: 0.5 });
      wash(g, [[cx - 104, 312], [cx - 96, 380], [cx - 40, 384], [cx - 50, 318]], { color: PAL.ink, alpha: 0.28, spread: 0.08, seed: 6 });
      wash(g, ellipsePoly(cx, 312, 104, 26, 16), { color: PAL.inkPale, alpha: 0.96, spread: 0.02, seed: 7 });
      wash(g, ellipsePoly(cx, 316, 80, 17, 16), { color: PAL.ink, alpha: 0.9, spread: 0.02, seed: 8 }); // the dark
      stroke(g, [[cx - 106, 312], [cx - 96, 378], [cx - 40, 388], [cx + 40, 388], [cx + 96, 378], [cx + 106, 312]], { w: 5, dry: 0.4, seed: 9, alpha: 0.85 });
      for (const x of [-60, -10, 44]) line(g, [[cx + x, 342], [cx + x + 3, 384]], { w: 1.8, alpha: 0.5, seed: x + 70 });
      line(g, [[cx - 100, 356], [cx + 100, 356]], { w: 1.6, alpha: 0.4, seed: 3 });
      dots(g, cx - 50, 372, { n: 20, rx: 50, ry: 10, color: PAL.mossDeep, seed: 3 });
      dots(g, cx + 70, 330, { n: 10, rx: 24, ry: 14, color: PAL.moss, seed: 4 });
    },
  });
  well.onClick = async () => {
    if (!(await s.approach('well'))) return;
    await s.cut(async () => {
      s.ting.face(well.x);
      s.ting.lookAt(well.x, well.y - 60);
      well.poke(s, 'chat');
      await s.wait(0.9);
      s.ting.lookAt(null);
    });
  };
  // the bucket on its rope
  const bucket = s.sprite({
    name: 'bucket',
    x: 1340,
    y: 578,
    w: 90,
    h: 250,
    ay: 0,
    z: 870,
    hit: { w: 80, h: 90, ay: -1.75 },
    paint(g, w, h) {
      line(g, [[45, 0], [44, 90], [46, 170]], { w: 3, color: PAL.umber, alpha: 0.9, seed: 1 });
      stroke(g, [[20, 196], [45, 168], [70, 196]], { w: 3, color: PAL.umber, alpha: 0.9, seed: 2 });
      wash(g, [[16, 194], [22, 244], [68, 244], [74, 194]], { color: PAL.wood, alpha: 0.95, spread: 0.02, seed: 3, grain: 0.4 });
      stroke(g, [[16, 194], [22, 244], [68, 244], [74, 194]], { w: 3.4, dry: 0.3, seed: 4, alpha: 0.85, step: 2 });
      line(g, [[18, 208], [72, 208]], { w: 3, color: PAL.inkSoft, alpha: 0.8, seed: 5 });
      line(g, [[21, 232], [69, 232]], { w: 3, color: PAL.inkSoft, alpha: 0.8, seed: 6 });
      line(g, [[15, 194], [75, 194]], { w: 2.4, alpha: 0.85, seed: 7 });
    },
  });
  bucket.sw = 0;
  bucket.swv = 0;
  bucket.update = (dt) => {
    bucket.swv += (-16 * bucket.sw - 0.9 * bucket.swv) * dt;
    bucket.sw += bucket.swv * dt;
    bucket.rot = bucket.sw;
  };
  bucket.onClick = () => {
    bucket.swv += 1.3 * (Math.random() < 0.5 ? -1 : 1);
    s.sfx('creak', { x: bucket.x });
  };
  s.f.well = well;
}

class Snail extends Actor {
  constructor(s) {
    super({ name: 'snail', x: GATE.x, y: GATE.y + 104, z: 780 });
    this.s = s;
    this.out = 0; // 0 tucked in, 1 stretched out
    this.breath = 0;
    this.shake = 0;
    this.awake = false;
    this.look = 0;
    this.trail = [];
    this.shell = new Sprite({
      w: 250,
      h: 250,
      ax: 0.5,
      ay: 0.5,
      paint(g, w, h) {
        const c = w / 2;
        wash(g, ellipsePoly(c, c, 108, 104, 18), { color: PAL.clay, alpha: 0.96, spread: 0.02, seed: 3, grain: 0.4 });
        wash(g, ellipsePoly(c - 26, c + 18, 70, 66, 14), { color: PAL.umber, alpha: 0.32, spread: 0.12, seed: 4 });
        wash(g, ellipsePoly(c + 30, c - 34, 34, 28, 12), { color: PAL.paperLight, alpha: 0.5, spread: 0.2, seed: 5 });
        // the coil
        const sp = [];
        for (let a = 0; a < TAU * 2.6; a += 0.22) {
          const r = 6 + a * 6.1;
          sp.push([c + 6 + Math.cos(a + 1.2) * r, c + 2 + Math.sin(a + 1.2) * r, 0.5 + a / 14]);
        }
        stroke(g, sp, { w: 8, color: PAL.umber, alpha: 0.9, dry: 0.45, taper: [0.05, 0.1], tip: [0.4, 0.9], seed: 6 });
        const rim = [];
        for (let a = 0; a <= TAU + 0.05; a += 0.2) rim.push([c + Math.cos(a) * 108, c + Math.sin(a) * 104]);
        stroke(g, rim, { w: 5.5, alpha: 0.88, dry: 0.4, taper: [0.02, 0.02], tip: [1, 1], seed: 7 });
        // growth lines
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * TAU;
          line(g, [[c + Math.cos(a) * 80, c + Math.sin(a) * 78], [c + Math.cos(a + 0.05) * 104, c + Math.sin(a + 0.05) * 100]], { w: 1.4, alpha: 0.35, seed: i });
        }
        dots(g, c - 30, c - 76, { n: 14, rx: 50, ry: 10, color: PAL.mossDeep, seed: 3 });
      },
    });
    this.hit = (px, py) => Math.hypot(px - this.x, py - (this.y - 104)) < 122;
    this.bubbleUp = 250;
    this.onClick = () => this.touched();
  }

  async touched() {
    const s = this.s;
    if (this.awake) {
      this.shake = 0.6;
      s.voice('snail', 'happy', { x: this.x });
      return;
    }
    const t = s.ting;
    if (t.has('water')) {
      if (!(await s.approach('gate'))) return;
      await s.cut(() => this.rained());
    } else {
      // asleep: it shivers, and dreams
      this.shake = 1;
      s.voice('snail', 'sleepy', { x: this.x });
      await s.think(this, ['rain']);
    }
  }

  async rained() {
    const s = this.s;
    const t = s.ting;
    await t.pourAt(this.x - 30, this.y - 190, { all: true });
    s.burst('drop', this.x - 20, this.y - 190, { n: 14, spread: 40 });
    this.shake = 1;
    s.sfx('splash', { x: this.x });
    await s.wait(0.5);
    // it comes out
    s.voice('snail', 'wake', { x: this.x });
    await s.tween(this, { out: 1 }, 1.3, ease.io);
    this.awake = true;
    this.look = 1;
    await s.wait(0.3);
    s.voice('snail', 'happy', { x: this.x });
    await s.think(this, ['rain', 'heart'], { dur: 2.2 });
    this.look = 0;
    // and slides aside, out of the gate, leaving its silver trail
    s.sfx('slide', { x: this.x });
    const x0 = this.x;
    const y0 = this.y;
    s.stinger('step');
    await s.run(
      4.2,
      (k) => {
        this.x = x0 + 204 * k;
        this.y = y0 + 44 * ease.io(Math.min(1, k * 1.6));
        if (!this.trail.length || this.x - this.trail[this.trail.length - 1][0] > 9) this.trail.push([this.x - 40, this.y + 2]);
      },
      ease.io,
    );
    this.z = 800;
    openGate(s);
  }

  update(dt) {
    this.breath += dt;
    this.shake = Math.max(0, this.shake - dt * 1.5);
  }

  draw(ctx) {
    const s = this.s;
    const t = s.t;
    // the trail
    if (this.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = rgba('#ffffff', 0.55);
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this.trail[0][0], this.trail[0][1]);
      for (const p of this.trail) ctx.lineTo(p[0], p[1]);
      ctx.stroke();
      ctx.strokeStyle = rgba(PAL.waterPale, 0.5);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(this.x + Math.sin(t * 50) * 3 * this.shake, this.y);
    // the foot and head
    const o = this.out;
    if (o > 0.01) {
      const len = 104 * o;
      ctx.fillStyle = '#d9c7a0';
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-96, -8);
      ctx.quadraticCurveTo(-30, 10, 40 + len, 4);
      ctx.quadraticCurveTo(64 + len, 0, 62 + len, -22 * o);
      ctx.quadraticCurveTo(56 + len, -44 * o, 30 + len, -40 * o);
      ctx.quadraticCurveTo(10 + len * 0.4, -30, -60, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // eye stalks
      const hx = 40 + len;
      const hy = -38 * o;
      const wave = Math.sin(t * 2.2) * 0.12;
      for (const [dx, a] of [[-6, -0.25 + wave], [14, 0.25 - wave]]) {
        const ex = hx + dx + Math.sin(a) * 46 * o;
        const ey = hy - Math.cos(a) * 46 * o;
        ctx.beginPath();
        ctx.moveTo(hx + dx, hy + 4);
        ctx.quadraticCurveTo(hx + dx + Math.sin(a) * 10, hy - 20 * o, ex, ey);
        ctx.stroke();
        ctx.fillStyle = PAL.paperLight;
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAL.ink;
        ctx.beginPath();
        ctx.arc(ex + (this.look ? -2.5 : 1.5), ey + 1, 3.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#d9c7a0';
      }
      // a small content mouth
      ctx.beginPath();
      ctx.arc(hx + 10, hy + 16, 6, 0.3, Math.PI - 0.6);
      ctx.stroke();
    }
    // the shell, breathing
    const b = 1 + Math.sin(this.breath * (this.awake ? 2 : 1.1)) * 0.012;
    ctx.translate(0, -104);
    ctx.scale(b, b);
    this.shell.draw(ctx);
    if (!this.awake && o < 0.5) {
      // asleep in its doorway: two closed eyes drawn on the shell's lip
      drawEyes(ctx, 4, 64, { s: 1.5, gap: 34, open: 0 });
    }
    ctx.restore();
  }
}

function openGate(s) {
  s.f.gateOpen = true;
  s.walk.setOpen('through', true);
  s.get('gateway').enabled = true;
  // the jackdaw has seen enough
  const jd = s.f.jackdaw;
  (async () => {
    await jd.caw(s, 2);
    await jd.flyTo(s, GATE.x + 40, GATE.y - 190, { dur: 0.7 });
    await jd.caw(s, 1);
    await jd.flyTo(s, 2040, 230, { land: false, dur: 1.4, arc: 120 });
    s.remove(jd);
  })();
  s.stinger('solve');
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'garden',
  act: 1,

  paint(P) {
    paintFar(P.far);
    paintWall(P.mid);
    paintGround(P.mid);
    paintHut(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    s.f.level = 0;
    s.f.frogIn = true;
    s.f.gateOpen = false;

    s.setWalk({
      nodes: {
        sill: [232, 566, 0.7],
        under: [300, 908, 1],
        basin: [540, 903, 1],
        mid: [900, 918, 1.02],
        lantern: [1090, 912, 1],
        well: [1185, 904, 0.98],
        gate: [1516, 850, 0.9],
        out: [1608, 772, 0.74],
      },
      edges: [
        ['under', 'basin'],
        ['basin', 'mid'],
        ['mid', 'lantern'],
        ['lantern', 'well'],
        ['well', 'gate'],
        ['gate', 'out', { id: 'through', open: false }],
      ],
    });

    makeStones(s);
    makeWaterWorks(s);
    makeLantern(s);
    makeWell(s);
    const snail = s.add(new Snail(s));
    s.f.snail = snail;

    // the way out, once the snail has moved
    s.actor({
      name: 'gateway',
      x: GATE.x,
      y: GATE.y,
      z: 760,
      enabled: false,
      cursor: 'walk',
      hit: { r: GATE.r },
      onClick: async () => {
        if (!(await s.approach('out'))) return;
        s.exit('stream');
      },
    });

    // the pine drops a few needles when shaken; the window lets out the kettle's steam
    s.actor({
      name: 'pine',
      x: 1100,
      y: 520,
      z: 5,
      hit: { w: 420, h: 260 },
      onClick: (sc, a, p) => {
        s.sfx('rustle', { x: p.x });
        s.burst('leaf', p.x, p.y, { n: 7, spread: 40, color: PAL.pine, scale: 0.6 });
      },
    });
    s.actor({
      name: 'window',
      x: 232,
      y: 480,
      z: 6,
      hit: { w: 190, h: 150 },
      onClick: () => {
        s.sfx('whistle', { x: 232, soft: true });
        s.burst('steam', 250, 470, { n: 9, spread: 30, dir: [40, -10] });
      },
    });

    const jd = s.add(new Jackdaw({ x: 1420, y: 479, dir: -1, carry: 'shard', z: 790 }));
    jd.onClick = async () => {
      await jd.caw(s, 1);
      const nx = clamp(jd.x + (Math.random() < 0.5 ? -70 : 70), 1140, 1480);
      await jd.hopTo(s, nx, 479 - (nx - 1420) * 0.02);
      if (s.ting && !s.busy) s.think(s.ting, ['shard']);
    };
    s.f.jackdaw = jd;

    s.placeTing('sill');
    s.ambience({ birds: 0.55, wind: 0.15 });
    s.music({ mode: 'gong', mood: 'morning', density: 0.35 });
  },

  async enter(s) {
    const t = s.ting;
    t.dir = 1;
    await s.wait(0.7);
    await s.f.jackdaw.caw(s, 2);
    t.lookAt(1420, 430);
    await t.emote('startle');
    await s.think(t, ['jackdaw', 'shard']);
    t.lookAt(null);
    await t.hopTo(300, 908, { h: 60, dur: 0.62, node: 'under' });
  },

  update(s, dt) {
    // the tipping bamboo
    const tip = s.f.tip;
    const flowing = !s.f.frogIn;
    if (flowing && tip.phase === 'wait') {
      tip.fill += dt / 2.8;
      if (tip.fill >= 1) {
        tip.phase = 'tip';
        (async () => {
          await s.tween(tip, { rot: -0.62 }, 0.42, ease.in);
          s.sfx('pour', { x: BASIN.x, short: true });
          s.burst('drop', BASIN.x - 6, BASIN.y - 22, { n: 8, spread: 18 });
          await s.tween(s.f, { level: Math.min(1, s.f.level + 0.34) }, 0.5);
          tip.fill = 0;
          await s.tween(tip, { rot: tip.rest }, 0.34, ease.in);
          tok(s);
          tip.phase = 'wait';
        })();
      }
    }
    // stones sing under Ting's feet
    const t = s.ting;
    for (const st of s.f.stones) {
      const on = Math.abs(t.x - st.x) < 34 && Math.abs(t.y - st.y) < 40;
      if (on && !st._on && t.walking) st.sing();
      st._on = on;
    }
  },

  drawBack(ctx, s) {},

  drawFront(ctx, s) {
    // running water: from the spout into the tipping bamboo, and a thread out of the basin when it is full
    if (!s.f.frogIn) {
      const tip = s.f.tip;
      const t = s.t;
      const mouthY = PIVOT.y - Math.sin(tip.rot) * 84;
      const endY = tip.phase === 'wait' ? mouthY - 4 : BASIN.y - 24;
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const u = i / 6;
        pts.push([SPOUT.x + 2 + u * u * 6 + Math.sin(t * 20 + i) * 0.6, SPOUT.y + 6 + (endY - SPOUT.y - 6) * u]);
      }
      quickStroke(ctx, pts, { w: 5, color: PAL.water, alpha: 0.9, taper: [0.1, 0.1], tip: [0.7, 0.7] });
      quickStroke(ctx, pts, { w: 1.6, color: '#f4fbff', alpha: 0.85, taper: [0.1, 0.1], tip: [0.7, 0.7] });
    }
  },

  // The bowl rang. Near the spout, the ring shakes the frog loose. Near the well, the well answers.
  async onRing(s, tone) {
    const t = s.ting;
    if (s.f.frogIn) {
      const spout = s.get('spout');
      const near = Math.abs(t.x - 600) < 330;
      spout.wob = near ? 1.6 : 0.6;
      spout.blink = 0.3;
      if (!near) {
        s.voice('frog', 'surprised', { x: spout.x, muffled: true });
        return;
      }
      await s.wait(0.25);
      s.f.frogIn = false;
      s.sfx('pop', { x: SPOUT.x });
      s.burst('drop', SPOUT.x, SPOUT.y, { n: 10, spread: 8, dir: [80, -60] });
      const frog = s.f.frog;
      frog.visible = true;
      frog.x = SPOUT.x;
      frog.y = SPOUT.y + 20;
      s.voice('frog', 'surprised', { x: frog.x });
      const x1 = BASIN.x + 96;
      const y1 = BASIN.y - 20;
      await s.run(0.62, (k) => {
        frog.x = SPOUT.x + (x1 - SPOUT.x) * k;
        frog.y = SPOUT.y + 20 + (y1 - SPOUT.y - 20) * k - Math.sin(Math.PI * k) * 150;
        frog.rot = frog.baseRot = k * TAU;
      });
      frog.baseRot = 0;
      frog.bounce(1.4);
      s.sfx('plop', { x: frog.x });
      await s.wait(0.4);
      s.voice('frog', 'happy', { x: frog.x });
      s.stinger('step');
      t.lookAt(frog.x, frog.y - 30);
      await t.emote('joy');
      t.lookAt(null);
      return;
    }
    const well = s.f.well;
    if (Math.abs(t.x - well.x) < 240 && tone) {
      well.wake(4);
      await s.wait(0.5);
      s.sfx('ting', { tone, octave: -1, x: well.x, far: true });
      s.ripple(well.x, well.y - 74, { r0: 30, r1: 110, squash: 0.25, dur: 1.2, color: PAL.inkSoft, width: 2 });
      s.puff(well.x, well.y - 100, tone, { r: 30 });
    }
  },

  hint(s) {
    if (s.f.gateOpen) return ['cup', 'arrow', 'mountain'];
    if (s.f.frogIn) return ['ring', 'arrow', 'frog'];
    if (s.ting.has('water')) return ['cupWater', 'arrow', 'snail'];
    return ['drop', 'arrow', 'cup'];
  },

  solve: [
    async (s) => {
      await s.walkTo('basin');
      await s.ring();
      await s.until(() => s.f.level > 0.3);
    },
    async (s) => s.click('basin'),
    async (s) => {
      await s.click('snail');
      await s.until(() => s.f.gateOpen);
    },
    async (s) => s.click('gateway'),
  ],
};

/**
 * The garden's parts, for scene 15 (the same garden at night). Paint with the same functions; build the same things with
 * the makers (they read their state from s.f: frogIn, level, and so on); `Snail` is the snail.
 */
export const GARDEN = { GATE, SPOUT, PIVOT, BASIN, CIRCLE, paintFar, paintWall, paintGround, paintHut, paintNear, makeStones, makeWaterWorks, makeLantern, makeWell, Snail, tok, openGate };
