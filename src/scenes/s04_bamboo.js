// Act one, scene four: THE BAMBOO. Noon, green light, wind in the leaves.
//
// A grove. The way on is shut: four tall bamboos have fallen asleep leaning on each other across the path, and they
// dream of a song. An oriole sings it: four notes, jue zhi yu zhi (green, red, blue, red), which hang in the air as four
// rings at four heights. Five thick stalks can be knocked, each a tone:
//
//      gong (yellow)   jue (green)   the perfect one (dead)   the cut one (white: shang)   yu (blue)
//
// There is no red. The perfect stalk in the middle was the grove's zhi once; it has no joints now and no voice. But the cut
// stalk is a vessel: with water in it, it sounds higher. So:
//
//   1. Stand under the old rock's dripping nose until the bowl is full (touch the rock and it squeezes the drops out faster).
//   2. Pour through the chip into the cut stalk (from the stepping rock). The little frog who lives down in it floats up
//      to the top, delighted, and the stalk's voice is zhi.
//   3. Knock the phrase: jue, zhi, yu, zhi. Each right note fills a ring and opens one sleeper's eye.
//   4. The oriole and the grove sing it together, the sleepers yawn and stand up straight, and the path is open.
//
// The puzzle works by colour alone: every note is a puff of its colour, and a higher note rises higher.
// A wrong note lets the rings go pale again, kindly, and the oriole sings the phrase once more.
// The bowl's own ring does not count: bamboo answers bamboo. (The oriole does answer it, to be polite.)
//
// Also here: the jackdaw on a broken stalk, who mimics the song and is very bad at it; three bamboo shoots that grow when
// touched; a cricket under a heap of leaves; the stepping rock; shafts of light with dust in them.

import { PAL, rgba, mix, TONES } from '../art/palette.js';
import { stroke, wash, blot, dab, dots, line, quickStroke, quickBlob, ellipsePoly } from '../art/brush.js';
import { mist, rock, theCircle } from '../art/landscape.js';
import { bamboo, grass, fern, moss } from '../art/plants.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { PerfectThing, PERFECT, perfectPen } from '../cast/perfect.js';

const CIRCLE = { x: 1318, y: 158, r: 54 };
const GROUND = 890;
const PHRASE = ['jue', 'zhi', 'yu', 'zhi'];
const DEG = { gong: 0, shang: 1, jue: 2, zhi: 3, yu: 4 };
const PERFECT_X = 965;
const CUT = { x: 1210, top: 722, w: 78 };
const ROCK = { x: 1108, top: 800 };
const DRIP = { x: 344, y: 646 }; // the tip of the old rock's nose
const PERCH = { x: 1292, y: 476 };
const STUB = { x: 1492, y: 560 }; // the broken stalk the jackdaw sits on
const ringAt = (i) => ({ x: 1030 + i * 47, y: 604 - (DEG[PHRASE[i]] - 2) * 44 });

const GREEN = PAL.bambooGreen;
const STALKS = [
  { name: 'gong', x: 560, tone: 'gong', lean: -0.075, w: 74, col: mix(GREEN, PAL.gamboge, 0.2), seed: 3, seg: 200, twigs: [[2, -1, 96], [3, 1, 80]] },
  { name: 'jue', x: 770, tone: 'jue', lean: -0.042, w: 66, col: GREEN, seed: 7, seg: 176, twigs: [[3, -1, 88]] },
  { name: 'yu', x: 1404, tone: 'yu', lean: 0.045, w: 58, col: mix(GREEN, PAL.pine, 0.4), seed: 11, seg: 158, twigs: [[4, 1, 90], [3, -1, 60]] },
];
const LEANERS = [
  { x: 1540, rot: 0.36, up: -0.07, w: 50, seed: 21, col: mix(GREEN, PAL.ochre, 0.25) },
  { x: 1612, rot: 0.56, up: -0.035, w: 44, seed: 23, col: mix(GREEN, PAL.moss, 0.3) },
  { x: 1800, rot: -0.2, up: 0.04, w: 48, seed: 25, col: mix(GREEN, PAL.ochre, 0.15) },
  { x: 1900, rot: -0.42, up: 0.085, w: 42, seed: 27, col: mix(GREEN, PAL.pine, 0.2) },
];

registerIcon('stump', (c) => {
  // the cut stalk: a short length of bamboo, open at the top
  c.fillStyle = GREEN;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-15, -14);
  c.lineTo(-17, 28);
  c.lineTo(17, 28);
  c.lineTo(15, -18);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-17, 8);
  c.lineTo(17, 6);
  c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.ellipse(0, -16, 15, 6, -0.12, 0, TAU);
  c.fill();
  c.strokeStyle = PAL.paperLight;
  c.lineWidth = 2;
  c.stroke();
});

// ------------------------------------------------------------------ painting

/** A thick culm, straight up from yFoot to yTop: one pull of a flat brush per joint. Returns the joints' heights. */
function culm(g, x, yFoot, yTop, w, o = {}) {
  const { color = GREEN, seed = 1, seg = 190, alpha = 0.96, first = 0.7 } = o;
  const R = rng(seed * 13 + 5);
  let y = yFoot;
  let i = 0;
  let len = seg * first;
  const joints = [];
  while (y > yTop + 1) {
    const y1 = Math.max(yTop, y - len);
    stroke(g, [[x, y - 2, 1.05], [x, (y + y1) / 2, 0.95], [x, y1 + 2, 1.05]], { w, color, alpha, taper: [0.015, 0.015], tip: [0.96, 0.96], dry: 0.14, wobble: 0.12, bleed: 0.3, seed: seed + i, core: 0.3, step: 6, grain: 0.3 });
    stroke(g, [[x - w * 0.33, y - 4], [x - w * 0.33, y1 + 4]], { w: w * 0.27, color: mix(color, PAL.ink, 0.55), alpha: 0.36 * alpha, taper: [0.05, 0.05], tip: [0.8, 0.8], dry: 0.35, seed: seed + i + 40, core: 0, step: 6 });
    stroke(g, [[x + w * 0.16, y - 8], [x + w * 0.16, y1 + 8]], { w: w * 0.13, color: '#e3ecc9', alpha: 0.5 * alpha, taper: [0.1, 0.1], tip: [0.5, 0.5], dry: 0.5, seed: seed + i + 80, core: 0, step: 6 });
    if (y1 > yTop) joints.push(y1);
    y = y1;
    i++;
    len = seg * R.r(0.88, 1.14);
  }
  for (const jy of joints) {
    line(g, [[x - w * 0.56, jy + 2], [x, jy - 2], [x + w * 0.56, jy + 2]], { w: Math.max(2, w * 0.075), color: mix(color, PAL.ink, 0.7), alpha: 0.9, seed: jy, jitter: 0 });
    line(g, [[x - w * 0.5, jy + 8], [x, jy + 5], [x + w * 0.5, jy + 8]], { w: Math.max(1.4, w * 0.04), color: '#e8eed6', alpha: 0.7, seed: jy + 1, jitter: 0 });
  }
  return joints;
}

/** A twig with a hand of leaves, the way they hang in ink bamboo. */
function twig(g, x, y, side, len, o = {}) {
  const { color = PAL.pine, alpha = 0.9, seed = 1, n = 5, leaf = 72 } = o;
  const R = rng(seed * 7 + 1);
  const tx = x + side * len;
  const ty = y - len * 0.34;
  line(g, [[x, y], [(x + tx) / 2, (y + ty) / 2 - 5], [tx, ty]], { w: 2.4, color: mix(GREEN, PAL.ink, 0.5), alpha, seed });
  for (let l = 0; l < n; l++) {
    const a = Math.PI / 2 + side * 0.35 + (l - (n - 1) / 2) * R.r(0.4, 0.56);
    const L = leaf * R.r(0.7, 1.15);
    dab(g, tx + R.r(-3, 3), ty, { rot: a, len: L, w: L * 0.17, color, alpha: alpha * R.r(0.62, 0.95), bend: side * L * 0.06, seed: seed + l });
  }
}

/** A spray of big leaves hanging from a point: for the canopy close to the eye. */
function spray(g, x, y, o = {}) {
  const { n = 7, leaf = 190, color = PAL.pine, alpha = 0.94, seed = 1, dir = Math.PI / 2, fan = 1.5 } = o;
  const R = rng(seed * 11 + 3);
  for (let l = 0; l < n; l++) {
    const a = dir + (l / (n - 1) - 0.5) * fan + R.r(-0.1, 0.1);
    const L = leaf * R.r(0.65, 1.1);
    dab(g, x + R.r(-14, 14), y + R.r(-8, 8), { rot: a, len: L, w: L * 0.17, color: mix(color, PAL.ink, R.r(0, 0.35)), alpha: alpha * R.r(0.8, 1), bend: R.r(-0.08, 0.08) * L, seed: seed + l });
  }
}

function paintFar(g) {
  const R = rng(404);
  // green air, and one opening in the roof of leaves where the Circle looks in
  wash(g, [[-60, -60], [1980, -60], [1980, 1140], [-60, 1140]], { color: PAL.celadon, alpha: 0.34, spread: 0.01, layers: 6, seed: 1, grain: 0.3 });
  wash(g, [[-60, -60], [1980, -60], [1980, 420], [-60, 520]], { color: PAL.malachite, alpha: 0.13, spread: 0.05, layers: 8, seed: 2, grain: 0.4, fade: { from: [0, 0], to: [0, 520], a0: 1, a1: 0 } });
  blot(g, CIRCLE.x, CIRCLE.y + 10, 250, { color: PAL.paperLight, alpha: 0.9, spread: 0.3, seed: 2, squash: 0.85, grain: 0.1 });
  theCircle(g, CIRCLE.x, CIRCLE.y, CIRCLE.r, { sky: 0.3, seed: 3 });
  // the far ranks: pale, many, lost in mist at the foot
  for (let i = 0; i < 24; i++) {
    const x = -50 + i * 86 + R.r(-30, 30);
    if (Math.abs(x - CIRCLE.x) < 150) continue;
    bamboo(g, x, R.r(820, 860), R.r(960, 1120), { w: R.r(8, 15), color: mix(PAL.celadon, PAL.inkMist, R.r(0.15, 0.55)), leafColor: mix(PAL.celadon, PAL.inkSoft, 0.45), alpha: R.r(0.36, 0.6), leaves: 0.8, lean: R.r(-0.04, 0.04), seed: i + 100 });
  }
  mist(g, { x: 960, y: 740, w: 2300, h: 210, alpha: 0.78, seed: 5 });
  mist(g, { x: 620, y: 430, w: 1500, h: 150, alpha: 0.4, seed: 6 });
  for (let i = 0; i < 11; i++) {
    const x = 10 + i * 184 + R.r(-50, 50);
    if (Math.abs(x - CIRCLE.x) < 120) continue;
    bamboo(g, x, R.r(856, 876), R.r(1010, 1150), { w: R.r(15, 23), color: mix(GREEN, PAL.celadon, 0.5), leafColor: mix(PAL.pine, PAL.celadon, 0.4), alpha: 0.7, leaves: 1, lean: R.r(-0.03, 0.03), seed: i + 200 });
  }
  mist(g, { x: 960, y: 846, w: 2300, h: 96, alpha: 0.66, seed: 7 });
}

function paintGround(g) {
  const R = rng(505);
  const edge = [[-60, 874], [400, 880], [900, 884], [1400, 878], [1980, 872]];
  wash(g, [...edge, [1980, 1140], [-60, 1140]], { color: '#b3b683', alpha: 0.62, spread: 0.008, layers: 12, seed: 2, grain: 0.35 });
  wash(g, [[-60, 980], [600, 992], [1300, 986], [1980, 972], [1980, 1140], [-60, 1140]], { color: PAL.mossDeep, alpha: 0.3, spread: 0.07, seed: 3, grain: 0.5, fade: { from: [0, 970], to: [0, 1130], a0: 0.4, a1: 1 } });
  // the path: trodden leaves, paler
  wash(g, [[-60, 900], [500, 904], [1000, 910], [1500, 904], [1980, 894], [1980, 950], [1500, 960], [1000, 968], [500, 960], [-60, 954]], { color: PAL.paperLight, alpha: 0.46, spread: 0.07, seed: 4, grain: 0.4 });
  stroke(g, edge, { w: 4.4, dry: 0.55, alpha: 0.6, seed: 5, wobble: 0.9, taper: [0.02, 0.05], color: PAL.inkSoft });
  // fallen leaves everywhere
  const cols = [PAL.ochre, PAL.clay, PAL.umber, PAL.moss, PAL.paperDark];
  for (let i = 0; i < 110; i++) {
    const x = R.r(-40, 1960);
    const y = R.r(892, 1090);
    dab(g, x, y, { rot: R.r(-0.5, 0.5) + (R.chance(0.5) ? Math.PI : 0), len: R.r(14, 30), w: R.r(4, 7), color: R.pick(cols), alpha: R.r(0.35, 0.75), seed: i });
  }
  moss(g, 640, 1040, 260, { h: 32, seed: 6 });
  moss(g, 1560, 1030, 300, { h: 34, seed: 7 });
  for (let i = 0; i < 8; i++) dots(g, R.r(100, 1850), R.r(970, 1070), { n: 10, rx: 70, ry: 14, color: PAL.mossDeep, alpha: [0.2, 0.5], seed: i + 40 });
  // nothing lies near the foot of the perfect one: a bare pale round
  wash(g, ellipsePoly(PERFECT_X, GROUND + 14, 112, 26, 16), { color: PAL.paperLight, alpha: 0.85, spread: 0.05, seed: 9, grain: 0.15 });
  // the puddle under the dripping rock
  blot(g, DRIP.x, 922, 54, { squash: 0.3, color: PAL.water, alpha: 0.62, spread: 0.08, seed: 8, grain: 0.2 });
  line(g, [[DRIP.x - 28, 918], [DRIP.x, 914], [DRIP.x + 22, 917]], { w: 1.6, color: '#ffffff', alpha: 0.7, seed: 8 });
  for (const [x, y, h] of [[452, 884, 26], [682, 888, 22], [1330, 884, 24], [868, 890, 18], [1500, 882, 22]]) grass(g, x, y, { n: 5, h, seed: x, alpha: 0.75 });
  fern(g, 1338, 886, { seed: 4, h: 40 });
}

function paintStands(g) {
  // the stalks of the middle distance, and two that matter: the arching young one the oriole sits on, the broken one the jackdaw likes
  const R = rng(606);
  for (const [x, w] of [[446, 26], [652, 20], [864, 24], [1700, 22], [1770, 28]]) {
    bamboo(g, x, R.r(868, 880), R.r(1010, 1100), { w, color: mix(GREEN, PAL.celadon, 0.2), leafColor: mix(PAL.pine, PAL.celadon, 0.15), alpha: 0.82, leaves: 1, lean: R.r(-0.03, 0.03), seed: x });
  }
  // the young culm: up behind the cut stalk and over in an arch
  const arch = [[1322, 884, 1], [1326, 720, 0.9], [1318, 580, 0.8], [1296, 492, 0.7], [1256, 444, 0.55], [1212, 426, 0.4]];
  stroke(g, arch, { w: 13, color: mix(GREEN, PAL.moss, 0.4), alpha: 0.95, dry: 0.2, taper: [0, 0.3], tip: [1, 0.4], seed: 3, wobble: 0.2 });
  for (const [x, y] of [[1325, 760], [1322, 640], [1310, 540], [1280, 466]]) line(g, [[x - 8, y + 1], [x, y - 1], [x + 8, y + 1]], { w: 2.2, color: mix(GREEN, PAL.ink, 0.6), alpha: 0.85, seed: y });
  twig(g, 1214, 426, -1, 34, { seed: 5, leaf: 62, n: 4 });
  twig(g, 1310, 540, 1, 44, { seed: 6, leaf: 56, n: 4 });
  // the broken one: dead, straw-coloured, snapped off jagged
  const dead = mix(PAL.clay, PAL.inkPale, 0.35);
  culm(g, STUB.x, 884, STUB.y + 4, 36, { color: dead, seed: 31, seg: 120, alpha: 0.95 });
  g.save();
  g.fillStyle = dead;
  g.strokeStyle = rgba(PAL.ink, 0.7);
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(STUB.x - 18, STUB.y + 8);
  g.lineTo(STUB.x - 14, STUB.y - 22);
  g.lineTo(STUB.x - 6, STUB.y + 2);
  g.lineTo(STUB.x + 2, STUB.y - 12);
  g.lineTo(STUB.x + 8, STUB.y + 4);
  g.lineTo(STUB.x + 16, STUB.y - 30);
  g.lineTo(STUB.x + 18, STUB.y + 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  dots(g, STUB.x - 6, 800, { n: 9, rx: 12, ry: 50, color: PAL.mossDeep, alpha: [0.4, 0.8], seed: 3, flat: false, size: [1.6, 3.4] });
}

function paintNear(g) {
  // the roof of leaves, close to the eye and dark; it stays clear of the opening where the Circle is
  for (const [x, y, n, leaf, dir, seed] of [[40, -30, 8, 230, 1.2, 1], [330, -50, 7, 200, 1.6, 2], [650, -70, 6, 170, 1.4, 3], [1010, -70, 7, 190, 1.75, 4], [1500, -80, 6, 170, 1.3, 5], [1760, -60, 7, 210, 1.5, 6], [1950, 40, 7, 220, 2.2, 7]]) {
    stroke(g, [[x - Math.cos(dir) * 140, y - Math.sin(dir) * 60 - 40], [x, y]], { w: 6, color: PAL.inkWarm, alpha: 0.9, dry: 0.3, taper: [0, 0.4], seed });
    spray(g, x, y, { n, leaf, dir, seed, fan: 1.7 });
  }
  spray(g, -40, 470, { n: 5, leaf: 190, dir: 0.4, seed: 8, fan: 1.2 });
  // dwarf bamboo in the bottom corners
  spray(g, 60, 1130, { n: 8, leaf: 150, dir: -1.2, seed: 9, fan: 2.0 });
  spray(g, 1840, 1130, { n: 9, leaf: 160, dir: -1.9, seed: 10, fan: 2.0 });
  spray(g, 1400, 1150, { n: 5, leaf: 100, dir: -1.6, seed: 11, fan: 1.6, alpha: 0.85 });
}

// ------------------------------------------------------------------ the five that can be knocked

function alongStalk(st, py) {
  // the middle of a leaning stalk at a height of the picture
  return st.x + Math.sin(st.baseRot ?? st.rot ?? 0) * (GROUND - py);
}

/** Knock on a stalk: its tone, its colour, its sway. */
function knock(s, st, p, o = {}) {
  const tone = st.tone();
  const y = clamp(p ? p.y : 660, 400, 770);
  const x = alongStalk(st, y);
  st.wake(3.5);
  st.wobble(p && p.x > x ? -1 : 1);
  s.note('bamboo', tone, { x: st.x });
  s.ripple(x, y, { r0: 8, r1: 46, dur: 0.4, color: PAL.inkSoft, width: 2 });
  s.puff(x, y - 20, tone, { light: true, r: 23, rise: 34 + DEG[tone] * 32 });
  const t = s.ting;
  if (t && !s.busy) {
    t.bounce(0.3);
    t.face(x);
  }
  if (!o.quiet) heard(s, tone, st);
  return tone;
}

/** The grove keeps count of how much of the song it has heard. */
function heard(s, tone, st) {
  const f = s.f;
  if (f.open) return;
  const song = f.song;
  if (tone === PHRASE[f.prog]) {
    song.fill[f.prog] = 1;
    song.pop[f.prog] = 1;
    f.leaners[f.prog].stir(true);
    f.prog++;
    f.misses = 0;
    if (f.prog === 4) celebrate(s);
    return;
  }
  // not the song. The rings let go of their colour, the sleepers sink back, and the oriole, patiently, sings it again.
  const had = f.prog;
  f.prog = 0;
  for (let i = 0; i < 4; i++) {
    if (song.fill[i]) s.burst('leaf', ringAt(i).x, ringAt(i).y, { n: 2, spread: 6, color: TONES[PHRASE[i]].color, scale: 0.6, light: true });
    song.fill[i] = 0;
    f.leaners[i].stir(false);
  }
  if (tone === PHRASE[0]) {
    f.prog = 1;
    song.fill[0] = 1;
    song.pop[0] = 1;
    f.leaners[0].stir(true);
  }
  if (st === f.cut && !f.cut.filled) {
    // the cut one knows it was too low. It would like a drink.
    f.cut.mood = 'sad';
    if (f.cutAsks++ % 3 === 0) s.think(f.cut, ['drop'], { dur: 2 });
  }
  if (had > 0 || ++f.misses >= 3) {
    f.misses = 0;
    const tok = ++f.singTok;
    (async () => {
      await s.wait(0.9);
      if (tok !== f.singTok || f.open || s.busy) return;
      f.oriole.shake();
      await s.wait(0.5);
      if (tok !== f.singTok || f.open) return;
      sing(s);
    })();
  }
}

/** The oriole's phrase: four notes, four colours, four heights. With `along`, the grove knocks itself in time. */
async function sing(s, o = {}) {
  const f = s.f;
  if (f.singing) return;
  f.singing = true;
  f.singTok++;
  const b = f.oriole;
  f.song.show = 1;
  for (let i = 0; i < 4; i++) {
    const tone = PHRASE[i];
    const r = ringAt(i);
    b.note();
    s.note('oriole', tone, { x: b.x });
    s.puff(r.x, r.y + 4, tone, { light: true, r: 19, rise: 12, dur: 1.3 });
    f.song.flash[i] = 1;
    if (o.along) {
      const st = tone === 'zhi' ? f.cut : f.stalks[tone];
      st.wake(4);
      st.wobble(i % 2 ? 1 : -1);
      s.note('bamboo', tone, { x: st.x });
      s.puff(alongStalk(st, 640), 620, tone, { light: true, r: 23, rise: 34 + DEG[tone] * 32 });
      f.song.fill[i] = 1;
      f.song.pop[i] = 1;
    }
    await s.wait(o.along ? 0.52 : 0.44);
  }
  await s.wait(0.3);
  f.singing = false;
}

/** The jackdaw has a go. */
async function mimic(s) {
  const f = s.f;
  const jd = f.jackdaw;
  if (f.mimicking || !jd || jd.dead) return;
  f.mimicking = true;
  const off = [10, -34, 26, -8];
  for (let i = 0; i < 4; i++) {
    s.puff(jd.x - 40 - i * 34, jd.y - 110 + off[i], null, { dull: true, light: true, r: 15 + (i % 2) * 5, rise: 40 });
    await jd.caw(s, 1);
    await s.wait(i === 2 ? 0.24 : 0.06);
  }
  // the oriole would rather not comment
  await s.wait(0.2);
  f.oriole.huff();
  f.mimicking = false;
}

function makeStalks(s) {
  s.f.stalks = {};
  for (const d of STALKS) {
    const W = 300;
    const H = 1040;
    const st = s.spirit({
      name: d.name,
      x: d.x,
      y: GROUND,
      w: W,
      h: H,
      ay: 1,
      z: GROUND - 6,
      res: 1.5,
      stay: 3.5,
      voice: 'bamboo',
      eyes: { x: W / 2, y: H - 300, s: 1.5, gap: 30 },
      paint(g, w, h) {
        const joints = culm(g, w / 2, h - 2, -10, d.w, { color: d.col, seed: d.seed, seg: d.seg });
        for (const [ji, side, len] of d.twigs) if (joints[ji]) twig(g, w / 2 + side * d.w * 0.42, joints[ji], side, len, { seed: ji + d.seed });
        // the face sits in the middle of the second length
        this.eyes.y = (joints[0] + joints[1]) / 2;
        dots(g, w / 2 - 8, h - 14, { n: 12, rx: d.w * 0.6, ry: 9, color: PAL.mossDeep, seed: d.seed });
      },
    });
    st.rot = st.baseRot = d.lean;
    st.tone = () => d.tone;
    st.hit = (px, py) => py < GROUND + 6 && py > 40 && Math.abs(px - alongStalk(st, py)) < d.w * 0.5 + 16;
    st.onClick = (sc, a, p) => knock(s, st, p);
    s.f.stalks[d.name] = st;
  }

  // the perfect one: no joints, no lean, no voice
  const pf = s.add(
    new PerfectThing({
      name: 'perfect',
      x: PERFECT_X,
      y: GROUND + 2,
      z: GROUND - 6,
      tone: 'zhi',
      top: 300,
      hit: { w: 84, h: 900, ay: 1 },
      shape(ctx) {
        perfectPen(ctx);
        ctx.fillRect(-31, -1000, 62, 1000);
        ctx.fillStyle = PERFECT.shade;
        ctx.fillRect(-31, -1000, 17, 1000);
        ctx.beginPath();
        ctx.moveTo(-31, -1000);
        ctx.lineTo(-31, 0);
        ctx.lineTo(31, 0);
        ctx.lineTo(31, -1000);
        ctx.stroke();
      },
    }),
  );
  pf.onClick = (sc, a, p) => {
    const y = clamp(p ? p.y : 660, 400, 770);
    pf.pulse = 1;
    s.sfx('tick', { x: pf.x });
    s.puff(pf.x, y, null, { dull: true, light: true });
    // its neighbours draw back a little further
    s.f.stalks.jue.wobble(-0.7);
    s.f.cut.wobble(0.7);
    s.f.stalks.jue.wake(2);
    s.f.cut.wake(2);
    heard(s, null, pf);
  };
  s.f.perfect = pf;
}

function makeCut(s) {
  // the cut stalk: a vessel. Somebody small lives at the bottom of it.
  const W = 260;
  const H = 300;
  const cx = W / 2;
  const topY = H - (GROUND - CUT.top);
  const cut = s.spirit({
    name: 'cut',
    x: CUT.x,
    y: GROUND,
    w: W,
    h: H,
    ay: 1,
    z: GROUND - 4,
    stay: 3.5,
    voice: 'bamboo',
    eyes: { x: cx, y: H - 52, s: 1.4, gap: 28 },
    hit: { w: 110, h: 200, ay: 1 },
    paint(g, w, h) {
      culm(g, cx, h - 2, topY + 6, CUT.w, { color: mix(GREEN, PAL.moss, 0.2), seed: 15, seg: 150, first: 0.62 });
      // the cut, a little aslant: pale wood round a dark hollow
      wash(g, ellipsePoly(cx, topY + 6, CUT.w * 0.52, 14, 16, -0.1), { color: '#e6e2c4', alpha: 0.98, spread: 0.02, seed: 3, grain: 0.2 });
      wash(g, ellipsePoly(cx, topY + 7, CUT.w * 0.4, 9.5, 16, -0.1), { color: PAL.ink, alpha: 0.9, spread: 0.02, seed: 4 });
      const rim = [];
      for (let a = 0; a <= TAU + 0.1; a += 0.3) rim.push([cx + Math.cos(a) * CUT.w * 0.52 * Math.cos(0.1) + Math.sin(a) * 14 * Math.sin(0.1), topY + 6 - Math.cos(a) * CUT.w * 0.52 * Math.sin(0.1) + Math.sin(a) * 14 * Math.cos(0.1)]);
      stroke(g, rim, { w: 2.4, alpha: 0.8, dry: 0.2, seed: 5, taper: [0.02, 0.02], tip: [1, 1], core: 0 });
      // it is alive all the same: one twig, with leaves
      twig(g, cx + CUT.w * 0.42, h - 96, 1, 56, { seed: 9, leaf: 58, n: 4 });
      dots(g, cx - 6, h - 12, { n: 12, rx: 44, ry: 8, color: PAL.mossDeep, seed: 6 });
    },
    drawOver(ctx) {
      const t = s.t;
      const lv = cut.level;
      const my = topY + 7;
      if (lv < 0.5) {
        // two eyes down in the dark
        const b = (t * 0.7) % 4 < 0.12 ? 0.1 : 1;
        ctx.fillStyle = PAL.gamboge;
        for (const dx of [-7, 7]) {
          ctx.beginPath();
          ctx.ellipse(cx + dx + cut.peer * 3, my + 2, 3.2, 3.2 * b, 0, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = PAL.ink;
        for (const dx of [-7, 7]) {
          ctx.beginPath();
          ctx.arc(cx + dx + cut.peer * 4, my + 2, 1.3 * b, 0, TAU);
          ctx.fill();
        }
      }
      if (lv > 0.02) {
        // water, up to the brim
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, my, CUT.w * 0.4, 9.5, -0.1, 0, TAU);
        ctx.clip();
        ctx.fillStyle = rgba(PAL.water, 0.95);
        ctx.fillRect(cx - 40, my + 12 - 24 * lv, 80, 40);
        ctx.strokeStyle = rgba('#ffffff', 0.8);
        ctx.lineWidth = 1.5;
        const k = (t * 0.5) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.ellipse(cx - 6, my, 6 + k * 24, 2 + k * 6, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      if (cut.frog > 0.02) {
        // and on the water, in its new pond at the top of the world, the frog
        const fy = my + 16 - 22 * cut.frog - cut.hop * 26;
        const q = 1 + cut.croak * 0.18;
        ctx.save();
        ctx.translate(cx + 4, fy);
        ctx.fillStyle = PAL.rouge;
        ctx.beginPath();
        ctx.ellipse(0, 4, 12 * q, 7 * q + cut.croak * 4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = PAL.moss;
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 10.5, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        for (const dx of [-8, 8]) {
          ctx.beginPath();
          ctx.arc(dx, -8, 6, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        drawEyes(ctx, 0, -8, { s: 0.62, gap: 26, open: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, mood: cut.croak > 0.3 ? 'happy' : 'calm' });
        ctx.beginPath();
        ctx.moveTo(-16, 4);
        ctx.lineTo(-22, 9);
        ctx.moveTo(16, 4);
        ctx.lineTo(22, 9);
        ctx.stroke();
        ctx.restore();
      }
    },
  });
  cut.rot = cut.baseRot = 0.04;
  cut.filled = false;
  cut.level = 0;
  cut.frog = 0;
  cut.hop = 0;
  cut.croak = 0;
  cut.peer = 0;
  cut.tone = () => (cut.filled ? 'zhi' : 'shang');
  cut.tick = (dt) => {
    cut.croak = Math.max(0, cut.croak - dt * 2.2);
    cut.peer = Math.sin(s.t * 0.6);
    if (cut.mood === 'sad' && !cut.awake) cut.mood = 'calm';
  };
  cut.onClick = async (sc, a, p) => {
    const t = s.ting;
    if (!cut.filled && t.has('water')) return pourIn(s);
    knock(s, cut, p);
    if (cut.filled) {
      // the frog sings along
      cut.croak = 1;
      s.note('frog', 'zhi', { x: cut.x });
      s.run(0.3, (k) => (cut.hop = Math.sin(Math.PI * k)));
    }
  };
  s.f.cut = cut;

  // the stepping rock beside it
  const rk = s.spirit({
    name: 'rock',
    x: ROCK.x,
    y: GROUND + 14,
    w: 170,
    h: 130,
    ay: 0.96,
    z: GROUND + 4,
    stay: 3,
    voice: 'stone',
    eyes: { x: 84, y: 76, s: 1.15, gap: 26 },
    hit: { w: 140, h: 104, ay: 0.96 },
    paint(g, w, h) {
      rock(g, w / 2, h - 6, 140, 100, { seed: 9, moss: 1, sides: 6 });
      // a flat top, worn by small feet
      wash(g, ellipsePoly(w / 2 + 2, 30, 46, 9, 12), { color: PAL.inkPale, alpha: 0.7, spread: 0.06, seed: 3 });
    },
  });
  s.f.rock = rk;
}

async function hop(s, x, y, o = {}) {
  const t = s.ting;
  const { h = 70, dur = 0.44 } = o;
  const x0 = t.x;
  const y0 = t.y;
  t.halt();
  t.face(x);
  t._qv += 3;
  await s.wait(0.12);
  s.sfx('hop', { x: t.x });
  await s.run(dur, (k) => {
    t.x = x0 + (x - x0) * k;
    t.y = y0 + (y - y0) * k;
    t.lift = Math.sin(Math.PI * k) * h;
  });
  t.lift = 0;
  t.bounce(1.1);
  s.sfx('tok', { x: t.x });
}

/** Pouring into the cut stalk through the chip: a small event. */
async function pourIn(s) {
  if (!(await s.approach('rockfoot'))) return;
  await s.cut(async () => {
    const t = s.ting;
    const cut = s.f.cut;
    const rk = s.f.rock;
    t.z = GROUND + 8;
    await hop(s, ROCK.x, ROCK.top, { h: 96, dur: 0.5 });
    rk.wake(6);
    rk.bounce(0.5);
    s.voice('stone', 'chat', { x: rk.x });
    t.face(CUT.x);
    cut.wake(8);
    cut.mood = 'surprised';
    await s.wait(0.25);
    // through the chip, a thin exact stream, straight down the middle of the hollow
    s.sfx('fill', { x: cut.x, dur: 1.3 });
    const pouring = t.pourAt(CUT.x - 4, CUT.top + 8, { all: true });
    await s.wait(0.5);
    s.tween(cut, { level: 1 }, 0.9, ease.out);
    await pouring;
    cut.filled = true;
    // up comes the lodger
    s.sfx('pop', { x: cut.x });
    await s.tween(cut, { frog: 1 }, 0.3, ease.back);
    s.burst('drop', CUT.x, CUT.top, { n: 8, spread: 16 });
    s.voice('frog', 'surprised', { x: cut.x });
    cut.bounce(0.3);
    await s.wait(0.6);
    cut.croak = 1;
    s.voice('frog', 'happy', { x: cut.x });
    cut.mood = 'happy';
    await s.wait(0.6);
    // and the stalk tries its new voice
    knock(s, cut, { x: CUT.x + 30, y: 760 }, { quiet: true });
    cut.croak = 1;
    s.note('frog', 'zhi', { x: cut.x });
    s.stinger('step');
    await t.emote('joy');
    await hop(s, s.walk.node('rockfoot').x, s.walk.node('rockfoot').y, { h: 50 });
    t.z = null;
    t.place(s.walk.at('rockfoot'));
    cut.mood = 'calm';
    await s.wait(0.3);
    await sing(s);
  });
}

// ------------------------------------------------------------------ the sleepers across the path

function makeLeaners(s) {
  s.f.leaners = LEANERS.map((d, i) => {
    const W = 170;
    const H = 1000;
    const L = s.spirit({
      name: 'leaner' + i,
      x: d.x,
      y: GROUND - 2,
      w: W,
      h: H,
      ay: 1,
      z: GROUND - 12 + i,
      res: 1.5,
      stay: 3,
      voice: 'bamboo',
      mood: 'calm',
      eyes: { x: W / 2, y: H - 400, s: 1.25, gap: 24 },
      paint(g, w, h) {
        const joints = culm(g, w / 2, h - 2, -10, d.w, { color: d.col, seed: d.seed, seg: 150 });
        const k = 2 + (i % 2);
        this.eyes.y = (joints[k] + joints[k + 1]) / 2;
        const side = d.rot > 0 ? -1 : 1;
        twig(g, w / 2 + side * d.w * 0.42, joints[4], side, 50, { seed: d.seed, leaf: 54, n: 4 });
        dots(g, w / 2, h - 10, { n: 8, rx: d.w * 0.6, ry: 7, color: PAL.mossDeep, seed: d.seed });
      },
    });
    L.rot = L.baseRot = d.rot;
    L.hit = (px, py) => {
      const dx = px - L.x;
      const dy = py - L.y;
      const c = Math.cos(L.baseRot);
      const sn = Math.sin(L.baseRot);
      const lx = dx * c + dy * sn;
      const ly = -dx * sn + dy * c;
      return ly < 0 && ly > -960 && Math.abs(lx) < d.w * 0.5 + 16;
    };
    /** A right note half wakes it; a wrong one lets it sink back. */
    L.stir = (on) => {
      if (on) {
        L.wake(9999);
        L.wobble(0.6);
        s.voice('bamboo', 'sleepy', { x: L.x, pitch: 0.8 + i * 0.1 });
      } else if (L.awake) L._awakeLeft = 0.4 + i * 0.15;
    };
    L.onClick = async (sc, a, p) => {
      L.wobble(d.rot > 0 ? 0.8 : -0.8);
      s.sfx('clack', { x: L.x });
      s.burst('leaf', p.x, Math.min(p.y, 500), { n: 4, spread: 50, color: PAL.moss, scale: 0.8 });
      if (s.f.open) {
        L.wake(3);
        s.voice('bamboo', 'chat', { x: L.x });
        return;
      }
      // asleep on its feet. It mumbles, and all four dream the same dream.
      if (!L.awake) L.wake(1.6);
      s.voice('bamboo', 'sleepy', { x: L.x });
      if (s.f.dreams++ % 2 === 0) await s.think({ x: 1716, y: 470, bubbleUp: 0 }, ['tone:jue', 'tone:zhi', 'tone:yu', 'tone:zhi'], { dur: 3.6, size: 52, seq: true });
    };
    return L;
  });

  // their sleep going up in curls from where they lean together
  s.actor({
    name: 'snore',
    z: GROUND - 1,
    draw(ctx) {
      if (s.f.open) return;
      const t = s.t;
      const calm = 1 - s.f.prog / 4;
      ctx.save();
      ctx.strokeStyle = PAL.inkSoft;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.26 + i / 3) % 1;
        ctx.globalAlpha = Math.sin(Math.PI * k) * 0.55 * calm;
        ctx.beginPath();
        ctx.arc(1722 + Math.sin(k * 7 + i) * 16 + k * 30, 560 - k * 130, 6 + k * 9, 0.6, Math.PI * 1.75);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
}

/** The whole phrase has been knocked. The oriole joins in, and the sleepers get up. */
async function celebrate(s) {
  const f = s.f;
  f.open = true;
  await s.cut(async () => {
    const t = s.ting;
    await s.wait(0.7);
    await s.until(() => !f.singing);
    t.lookAt(PERCH.x, PERCH.y);
    f.oriole.hopJoy();
    await sing(s, { along: true });
    s.stinger('solve');
    t.lookAt(1720, 500);
    // one after another they yawn, and remember which way is up
    for (let i = 0; i < 4; i++) {
      const L = f.leaners[i];
      const d = LEANERS[i];
      L.wake(9999);
      L.mood = 'surprised';
      s.sfx('yawn', { kind: 'bamboo', x: L.x });
      s.sfx('creak', { x: L.x, dur: 0.9 });
      s.burst('leaf', L.x + Math.sin(d.rot) * 500, 380, { n: 8, spread: 90, color: PAL.moss });
      if (i === 1) f.jackdawLeaves();
      await s.tween(L, { baseRot: d.up }, 1.0, ease.back);
      L.mood = 'happy';
      L.wobble(d.rot > 0 ? -1 : 1);
      s.note('bamboo', PHRASE[i], { x: L.x, octave: -1 });
      await s.wait(0.12);
    }
    s.tween(f, { glow: 1 }, 2.5);
    s.walk.setOpen('gate', true);
    s.get('exit').enabled = true;
    await t.emote('joy');
    t.lookAt(null);
    for (const L of f.leaners) {
      L.mood = 'calm';
      L.stay = 3;
      L.wake(4);
    }
  });
}

// ------------------------------------------------------------------ who else is here

class Song extends Actor {
  // the phrase, hanging in the air under the oriole: four rings at four heights. Sung, they flash; knocked right, they fill.
  constructor(sc) {
    super({ name: 'song', z: 9050, light: true });
    this.sc = sc;
    this.show = 0;
    this.a = 0;
    this.fill = [0, 0, 0, 0];
    this.f = [0, 0, 0, 0];
    this.flash = [0, 0, 0, 0];
    this.pop = [0, 0, 0, 0];
  }
  update(dt) {
    this.a += (this.show - this.a) * Math.min(1, dt * 3);
    for (let i = 0; i < 4; i++) {
      this.f[i] += (this.fill[i] - this.f[i]) * Math.min(1, dt * (this.fill[i] ? 9 : 3));
      this.flash[i] = Math.max(0, this.flash[i] - dt * 1.3);
      this.pop[i] = Math.max(0, this.pop[i] - dt * 3);
    }
  }
  draw(ctx, s) {
    if (this.a < 0.01) return;
    const t = s.t;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const p = ringAt(i);
      const y = p.y + Math.sin(t * 1.3 + i * 1.1) * 3;
      const r = 18 * (1 + this.pop[i] * 0.3);
      const col = TONES[PHRASE[i]].color;
      const k = Math.max(this.f[i], this.flash[i] * 0.5);
      if (k > 0.01) {
        const g = ctx.createRadialGradient(p.x - 4, y - 4, 1, p.x, y, r * 1.15);
        g.addColorStop(0, rgba(col, 0.95 * k));
        g.addColorStop(0.72, rgba(col, 0.8 * k));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, y, r * 1.15, 0, TAU);
        ctx.fill();
      }
      // the ring itself: one turn of a dry brush, not quite closed
      const pts = [];
      for (let a = 0.5 + i; a <= 0.5 + i + TAU * 0.9; a += 0.4) pts.push([p.x + Math.cos(a) * r, y + Math.sin(a) * r]);
      quickStroke(ctx, pts, { w: 2.8, color: PAL.inkSoft, alpha: this.a * (0.5 + 0.3 * this.f[i]), taper: [0.2, 0.4], tip: [0.4, 0.1], step: 5 });
    }
    ctx.restore();
  }
}

class Oriole extends Actor {
  constructor(sc) {
    super({ name: 'oriole', x: PERCH.x, y: PERCH.y, z: GROUND + 20 });
    this.sc = sc;
    this.dirn = -1;
    this.beak = 0;
    this.bob = 0;
    this.tilt = 0;
    this.fluff = 0;
    this.lift = 0;
    this._blink = 2;
    this.bubbleUp = 100;
    this.hit = (px, py) => Math.hypot(px - this.x, py - (this.y - 34)) < 58;
    this.onClick = () => {
      if (sc.f.open) {
        this.hopJoy();
        sc.voice('oriole', 'happy', { x: this.x });
      } else sing(sc);
    };
  }
  note() {
    this.beak = 1;
    this.bob = 1;
  }
  /** "No, not quite": a small shake of the head. */
  async shake() {
    const s = this.sc;
    s.voice('oriole', 'no', { x: this.x });
    for (const a of [0.35, -0.3, 0.25, 0]) await s.tween(this, { tilt: a }, 0.09);
  }
  /** What it thinks of the jackdaw's singing. */
  async huff() {
    const s = this.sc;
    this.dirn = 1;
    this.fluff = 1;
    s.voice('oriole', 'grumpy', { x: this.x });
    await s.wait(1.1);
    this.dirn = -1;
    await s.tween(this, { fluff: 0 }, 0.4);
  }
  async hopJoy() {
    const s = this.sc;
    for (let i = 0; i < 2; i++) {
      await s.run(0.22, (k) => (this.lift = Math.sin(Math.PI * k) * 20));
      this.dirn = -this.dirn;
    }
    this.lift = 0;
    this.dirn = -1;
  }
  update(dt) {
    this.beak = Math.max(0, this.beak - dt * 3.2);
    this.bob = Math.max(0, this.bob - dt * 4);
    this._blink -= dt;
    if (this._blink < -0.1) this._blink = 1.5 + Math.random() * 3.5;
  }
  draw(ctx, s) {
    const t = s.t;
    const Y = PAL.gamboge;
    const fl = 1 + this.fluff * 0.14;
    ctx.save();
    ctx.translate(this.x, this.y - this.lift);
    ctx.scale(this.dirn, 1);
    // feet
    ctx.strokeStyle = PAL.inkSoft;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.lineTo(-4, 0);
    ctx.moveTo(5, -12);
    ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.translate(0, -this.bob * 4);
    // tail: black, a yellow tip
    quickBlob(ctx, [[-14, -22], [-40, -8], [-52, 2], [-44, 6], [-24, -6], [-10, -12]], PAL.ink);
    quickBlob(ctx, [[-42, -4], [-52, 2], [-44, 6], [-38, 2]], Y);
    // body
    ctx.save();
    ctx.scale(fl, fl);
    quickBlob(ctx, [[-20, -30], [-8, -44], [12, -42], [22, -28], [14, -12], [-6, -8], [-20, -16]], Y);
    quickBlob(ctx, [[-4, -14], [10, -14], [14, -22], [0, -20]], mix(Y, PAL.paperLight, 0.45), 0.7);
    // wing: black, edged with yellow
    quickBlob(ctx, [[-18, -36], [-2, -40], [6, -30], [-4, -18], [-28, -8], [-26, -24]], PAL.ink);
    ctx.strokeStyle = Y;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.lineTo(-4, -26);
    ctx.stroke();
    ctx.restore();
    // head, with the black band through the eye
    ctx.save();
    ctx.translate(14, -44);
    ctx.rotate(this.tilt - this.beak * 0.22);
    quickBlob(ctx, ellipsePoly(0, 0, 14.5, 13.5, 10), Y);
    quickBlob(ctx, [[-13, -1], [-4, -7], [10, -6], [14, -2], [8, 1], [-6, 2]], PAL.ink);
    // the beak, rose, opening
    const op = this.beak * 0.5;
    for (const [sgn, pts] of [[-1, [[11, -5], [28, -1], [11, 0]]], [1, [[11, -1], [26, 1], [11, 4]]]]) {
      ctx.save();
      ctx.translate(11, -1);
      ctx.rotate(sgn * op);
      ctx.translate(-11, 1);
      ctx.fillStyle = PAL.rouge;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (this._blink < 0) {
      ctx.strokeStyle = Y;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1, -3);
      ctx.lineTo(7, -3);
      ctx.stroke();
    } else {
      ctx.fillStyle = PAL.sienna;
      ctx.beginPath();
      ctx.arc(4, -3, 3.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(4.4, -3, 1.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3.4, -4, 0.9, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }
}

/** The old rock on the left, whose nose runs. Water for the bowl. */
function makeDripRock(s) {
  const W = 420;
  const H = 480;
  const rk = s.spirit({
    name: 'driprock',
    x: 160,
    y: 908,
    w: W,
    h: H,
    ay: 1,
    z: 860,
    stay: 4,
    voice: 'stone',
    eyes: { x: 206, y: 196, s: 1.9, gap: 52 },
    hit: { w: 390, h: 440, ay: 1 },
    paint(g, w, h) {
      // a tall mossed crag that leans out over the path; the overhang is its nose
      const body = [[18, 474], [8, 330], [34, 190], [96, 92], [200, 58], [310, 84], [380, 150], [402, 212], [384, 232], [330, 244], [296, 286], [280, 360], [290, 440], [304, 474]];
      g.save();
      g.fillStyle = '#8b8577';
      g.beginPath();
      g.moveTo(body[0][0], body[0][1]);
      for (const p of body) g.lineTo(p[0], p[1]);
      g.closePath();
      g.fill();
      g.restore();
      wash(g, body, { color: PAL.inkMid, alpha: 0.7, spread: 0.02, seed: 3, grain: 0.5 });
      wash(g, [[18, 474], [8, 330], [34, 190], [96, 92], [150, 120], [110, 260], [120, 400], [150, 474]], { color: PAL.ink, alpha: 0.3, spread: 0.08, seed: 4, grain: 0.5 });
      wash(g, [[296, 286], [330, 244], [384, 232], [402, 212], [380, 190], [320, 220], [270, 270], [262, 370], [280, 360]], { color: PAL.ink, alpha: 0.34, spread: 0.06, seed: 5 });
      wash(g, [[120, 80], [200, 56], [310, 84], [372, 140], [300, 130], [200, 110]], { color: PAL.paperLight, alpha: 0.28, spread: 0.1, seed: 6 });
      stroke(g, [[18, 474], [8, 330], [34, 190], [96, 92], [200, 58]], { w: 8, dry: 0.45, alpha: 0.88, seed: 7, wobble: 0.9 });
      stroke(g, [[200, 58], [310, 84], [380, 150], [402, 212], [384, 232], [330, 244], [296, 286], [280, 360], [290, 440], [304, 474]], { w: 5, dry: 0.5, alpha: 0.8, seed: 8, wobble: 0.9 });
      line(g, [[150, 130], [130, 250], [150, 330]], { w: 2.4, alpha: 0.45, seed: 9 });
      line(g, [[260, 300], [240, 380], [250, 450]], { w: 2, alpha: 0.4, seed: 10 });
      line(g, [[300, 120], [336, 170]], { w: 2, alpha: 0.4, seed: 11 });
      // moss: a cap of it, and a wet beard under the nose
      wash(g, [[80, 104], [200, 54], [320, 84], [376, 140], [300, 112], [200, 92], [110, 130]], { color: PAL.moss, alpha: 0.75, spread: 0.06, seed: 12, grain: 0.5 });
      dots(g, 210, 86, { n: 60, rx: 130, ry: 24, color: PAL.mossDeep, seed: 3 });
      dots(g, 230, 76, { n: 26, rx: 110, ry: 16, color: '#9fb35a', seed: 4 });
      for (let i = 0; i < 9; i++) {
        const x = 340 + i * 6.5;
        const l = 16 + ((i * 7) % 5) * 5 - Math.abs(i - 5) * 2;
        stroke(g, [[x, 226], [x + 1, 226 + l * 0.6], [x - 1 + (i % 3), 226 + l]], { w: 5, color: PAL.mossDeep, alpha: 0.9, taper: [0, 0.6], tip: [1, 0.2], seed: i + 20, core: 0 });
      }
      dots(g, 60, 440, { n: 26, rx: 50, ry: 26, color: PAL.mossDeep, seed: 5 });
      fern(g, 150, 70, { seed: 3, h: 60, n: 5 });
      fern(g, 300, 468, { seed: 5, h: 50 });
      grass(g, 40, 474, { n: 6, h: 30, seed: 3 });
    },
  });
  rk.squeeze = 0;
  rk.onClick = async () => {
    const t = s.ting;
    rk.wake(5);
    s.voice('stone', rk.awake ? 'chat' : 'wake', { x: rk.x });
    if (!(await s.approach('drip'))) return;
    await s.cut(async () => {
      t.face(DRIP.x + 60);
      t.lookAt(DRIP.x, DRIP.y);
      if (t.has('water') && t.item.level >= 2) {
        // full already
        await t.emote('yes');
        t.lookAt(null);
        return;
      }
      // the rock sees the bowl, screws up its face, and wrings its nose
      rk.mood = 'grumpy';
      rk.bounce(0.16);
      s.voice('stone', 'grumpy', { x: rk.x });
      s.f.drip.fast = true;
      await s.until(() => t.has('water') && t.item.level >= 2);
      s.f.drip.fast = false;
      rk.mood = 'happy';
      s.voice('stone', 'happy', { x: rk.x });
      t.lookAt(null);
      await t.emote('yes');
      rk.mood = 'calm';
    });
  };
  s.f.driprock = rk;

  // the drip itself: a bead that swells at the tip of the moss and falls. Into the puddle, or into a bowl.
  const drip = s.actor({
    name: 'drip',
    x: DRIP.x,
    y: DRIP.y,
    z: 1200,
    bead: 0,
    fast: false,
    drops: [],
    n: 0,
    update(dt) {
      const t = s.ting;
      this.bead += dt * (this.fast ? 3.4 : 0.62);
      if (this.bead >= 1) {
        this.bead = 0;
        this.drops.push({ y: DRIP.y + 6, v: 40 });
      }
      for (const d of this.drops) {
        d.v += 1500 * dt;
        d.y += d.v * dt;
        const under = t && Math.abs(t.x - DRIP.x) < 34 && !t.walking && t.lift < 2;
        const floor = under ? t.rim.y + 6 : 918;
        if (d.y >= floor) {
          d.done = true;
          if (under) this.inBowl(t);
          else {
            s.sfx('drip', { x: DRIP.x });
            s.ripple(DRIP.x, 920, { r0: 4, r1: 40, squash: 0.3, dur: 0.7, color: PAL.paperLight, width: 2 });
            s.burst('drop', DRIP.x, 916, { n: 2, spread: 4, scale: 0.6 });
          }
        }
      }
      if (this.drops.some((d) => d.done)) this.drops = this.drops.filter((d) => !d.done);
    },
    inBowl(t) {
      // plink. Two drops to the half, two more to the brim (they are big drops)
      const tones = ['gong', 'jue', 'zhi', 'yu'];
      s.burst('drop', t.x, t.rim.y, { n: 3, spread: 8, scale: 0.6 });
      if (t.empty || t.has('water')) {
        const lv = t.empty ? 0 : t.item.level;
        if (lv >= 2) {
          s.sfx('drip', { x: t.x });
          return;
        }
        this.n++;
        s.sfx('drip', { tone: tones[(lv * 2 + this.n - 1) % 4], octave: 1, x: t.x });
        t.bounce(0.25);
        if (this.n >= 2) {
          this.n = 0;
          t.item = { kind: 'water', level: lv + 1 };
          t._sloshV += 4;
        }
      } else s.sfx('tick', { x: t.x });
    },
    draw(ctx) {
      ctx.save();
      ctx.fillStyle = rgba(PAL.water, 0.95);
      ctx.strokeStyle = rgba('#ffffff', 0.9);
      ctx.lineWidth = 1.2;
      const b = this.bead;
      ctx.beginPath();
      ctx.ellipse(DRIP.x, DRIP.y + 2 + b * 4, 2 + b * 3.2, 2.4 + b * 5, 0, 0, TAU);
      ctx.fill();
      for (const d of this.drops) {
        ctx.beginPath();
        ctx.moveTo(DRIP.x, d.y - 12);
        ctx.bezierCurveTo(DRIP.x + 6, d.y - 2, DRIP.x + 5, d.y + 6, DRIP.x, d.y + 6);
        ctx.bezierCurveTo(DRIP.x - 5, d.y + 6, DRIP.x - 6, d.y - 2, DRIP.x, d.y - 12);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(DRIP.x - 1.5, d.y + 1, 1.4, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    },
  });
  s.f.drip = drip;
  // the puddle is a way of saying "stand here"
  s.actor({ name: 'puddle', x: DRIP.x, y: 922, z: 2, hit: { w: 130, h: 60 }, onClick: () => rk.onClick() });
}

function makeShoots(s) {
  // bamboo shoots: touch one and it grows, as bamboo does. Three times, and then it thinks better of it.
  [[676, 934, 1], [716, 956, 0.8], [1352, 946, 0.9]].forEach(([x, y, k], i) => {
    const sh = s.spirit({
      name: 'shoot' + i,
      x,
      y,
      w: 70,
      h: 96,
      z: y,
      stay: 3,
      voice: 'bamboo',
      eyes: { x: 35, y: 70, s: 0.8, gap: 15 },
      hit: { w: 70, h: 96, ay: 1 },
      paint(g, w, h) {
        const body = [[10, h - 2], [14, h - 40], [26, h - 74], [36, h - 92], [46, h - 72], [56, h - 40], [60, h - 2]];
        wash(g, body, { color: PAL.umber, alpha: 0.95, spread: 0.03, seed: i + 3, grain: 0.4 });
        wash(g, [[36, h - 92], [46, h - 72], [56, h - 40], [60, h - 2], [40, h - 2], [40, h - 60]], { color: PAL.ochre, alpha: 0.5, spread: 0.06, seed: i + 4 });
        // sheaths, overlapping like scales, each tipped with green
        for (const [yy, sd] of [[h - 22, 1], [h - 40, -1], [h - 56, 1], [h - 70, -1]]) {
          line(g, [[35 - sd * 24 * ((h - yy) < 50 ? 1 : 0.6), yy + 12], [35, yy + 2], [35 + sd * 16, yy - 12]], { w: 2, alpha: 0.7, seed: yy + i });
          dab(g, 35 + sd * 16, yy - 10, { rot: -Math.PI / 2 + sd * 0.5, len: 12, w: 4, color: PAL.moss, alpha: 0.9, seed: yy });
        }
        stroke(g, body, { w: 3, dry: 0.3, alpha: 0.85, seed: i + 5, taper: [0.05, 0.05], tip: [0.8, 0.8] });
      },
    });
    sh.grow = 0;
    sh.g = 0;
    sh.tick = (dt) => {
      sh.g += (sh.grow - sh.g) * Math.min(1, dt * 9);
      sh.sy *= k * (1 + sh.g * 0.34);
      sh.sx *= k * (1 + sh.g * 0.07);
    };
    sh.onClick = () => {
      sh.wake(3);
      if (sh.grow >= 3) {
        sh.grow = 0;
        s.sfx('pop', { x });
        s.voice('bamboo', 'surprised', { x, pitch: 2 });
        s.burst('leaf', x, y - 90 * k, { n: 5, spread: 14, color: PAL.ochre, scale: 0.8 });
        sh.bounce(0.9);
      } else {
        sh.grow++;
        sh.bounce(0.5);
        s.sfx('creak', { x, dur: 0.25, pitch: 2 + sh.grow * 0.4 });
        s.voice('bamboo', 'yes', { x, pitch: 1.6 + sh.grow * 0.25 });
      }
    };
  });
}

class Litter extends Actor {
  // a heap of fallen leaves, and under it a cricket who would rather not be disturbed
  constructor(sc) {
    super({ name: 'litter', x: 880, y: 1000, z: 1000 });
    this.sc = sc;
    const R = rng(909);
    this.leaves = [];
    for (let i = 0; i < 16; i++) this.leaves.push({ x: R.r(-52, 52), y: -R.r(0, 26) * (1 - Math.abs(R.r(-1, 1)) * 0.3), rot: R.r(-0.6, 0.6), len: R.r(16, 26), col: R.pick([PAL.ochre, PAL.clay, PAL.umber, PAL.moss, PAL.gamboge]) });
    this.leaves.sort((a, b) => a.y - b.y);
    this.cr = { out: 0, x: 0, y: 0, busy: false, dir: 1 };
    this.shakeK = 0;
    this.hit = { w: 150, h: 70, ay: 0.8 };
    this.onClick = () => this.rummage();
  }
  async rummage() {
    const s = this.sc;
    const c = this.cr;
    this.shakeK = 1;
    s.sfx('rustle', { x: this.x, dur: 0.5 });
    s.burst('leaf', this.x, this.y - 20, { n: 6, spread: 30, color: PAL.ochre, scale: 0.8, dir: [0, -60] });
    if (c.busy) return;
    c.busy = true;
    c.dir = Math.random() < 0.5 ? -1 : 1;
    c.out = 1;
    // out it springs, indignant
    await s.run(0.34, (k) => {
      c.x = c.dir * 96 * k;
      c.y = -Math.sin(Math.PI * k) * 70;
    });
    s.voice('cricket', 'grumpy', { x: this.x });
    await s.wait(1.5);
    s.voice('cricket', 'chat', { x: this.x });
    await s.wait(0.9);
    await s.run(0.3, (k) => {
      c.x = c.dir * 96 * (1 - k);
      c.y = -Math.sin(Math.PI * k) * 50;
    });
    c.out = 0;
    this.shakeK = 0.6;
    c.busy = false;
  }
  update(dt) {
    this.shakeK = Math.max(0, this.shakeK - dt * 2);
  }
  draw(ctx, s) {
    const t = s.t;
    ctx.save();
    ctx.translate(this.x, this.y);
    for (const l of this.leaves) {
      ctx.fillStyle = l.col;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(l.x + Math.sin(t * 30 + l.x) * 2 * this.shakeK, l.y, l.len, l.len * 0.3, l.rot + Math.sin(t * 24 + l.y) * 0.2 * this.shakeK, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.ink, 0.35);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const c = this.cr;
    if (c.out) {
      ctx.translate(c.x, c.y - 6);
      ctx.scale(c.dir, 1);
      ctx.strokeStyle = PAL.ink;
      ctx.fillStyle = PAL.inkWarm;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      // long back legs, long feelers
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-16, -16);
      ctx.lineTo(-22, 4);
      ctx.moveTo(8, -4);
      ctx.quadraticCurveTo(22, -22, 34, -14 + Math.sin(t * 18) * 3);
      ctx.moveTo(8, -5);
      ctx.quadraticCurveTo(18, -28, 26, -24 + Math.cos(t * 16) * 3);
      ctx.moveTo(2, 2);
      ctx.lineTo(4, 7);
      ctx.moveTo(-2, 2);
      ctx.lineTo(-3, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 6, -0.1, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -5, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.paperLight;
      ctx.beginPath();
      ctx.arc(12, -6, 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

class Shafts extends Actor {
  // noon coming down through the leaves, and the dust in it. Drawn over the green of the air.
  constructor(sc) {
    super({ name: 'shafts', z: 9000, light: true });
    this.sc = sc;
    this.beams = [
      { x0: 470, w0: 60, x1: 250, w1: 170, a: 0.2 },
      { x0: 930, w0: 80, x1: 640, w1: 230, a: 0.24 },
      { x0: 1250, w0: 46, x1: 1010, w1: 150, a: 0.18 },
      { x0: 1840, w0: 110, x1: 1600, w1: 300, a: 0, gate: true },
    ];
    const R = rng(1313);
    this.motes = [];
    for (let i = 0; i < 34; i++) this.motes.push({ b: R.i(0, 3), u: R.f(), v: R.f(), ph: R.r(TAU), sp: R.r(0.012, 0.03), r: R.r(1.2, 2.6) });
  }
  update(dt) {
    for (const m of this.motes) {
      m.v += m.sp * dt;
      if (m.v > 1) m.v = 0;
    }
  }
  draw(ctx, s) {
    const t = s.t;
    const glow = s.f.glow || 0;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    this.beams.forEach((b, i) => {
      const a = (b.gate ? 0.3 * glow : b.a * (1 + glow * 0.3)) * (0.82 + 0.18 * Math.sin(t * 0.5 + i * 2));
      if (a <= 0.003) return;
      const g = ctx.createLinearGradient(0, -40, 0, 960);
      g.addColorStop(0, `rgba(255,248,214,${a * 1.2})`);
      g.addColorStop(0.75, `rgba(255,248,214,${a * 0.8})`);
      g.addColorStop(1, 'rgba(255,248,214,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(b.x0 - b.w0 / 2, -40);
      ctx.lineTo(b.x0 + b.w0 / 2, -40);
      ctx.lineTo(b.x1 + b.w1 / 2, 960);
      ctx.lineTo(b.x1 - b.w1 / 2, 960);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    for (const m of this.motes) {
      const b = this.beams[m.b];
      if (b.gate && glow < 0.5) continue;
      const y = -40 + m.v * 960;
      const cx = b.x0 + (b.x1 - b.x0) * m.v;
      const w = b.w0 + (b.w1 - b.w0) * m.v;
      const x = cx + (m.u - 0.5) * w * 0.9 + Math.sin(t * 0.7 + m.ph) * 8;
      ctx.globalAlpha = 0.75 * Math.sin(Math.PI * m.v) * (0.5 + 0.5 * Math.sin(t * 1.9 + m.ph));
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

function makeCanopy(s) {
  // leaves that move: a few sprays hanging in from above, turning a little in the air
  [[250, -30, 150, 1.5, 0.9], [820, -40, 130, 1.7, 1.2], [1130, -36, 120, 1.4, 1.0], [1650, -30, 150, 1.6, 0.8]].forEach(([x, y, leaf, dir, f], i) => {
    const sp = s.sprite({
      name: 'spray' + i,
      x,
      y,
      w: 460,
      h: 300,
      ax: 0.5,
      ay: 0.12,
      z: 8000 + i,
      res: 1.5,
      paint(g, w, h) {
        line(g, [[w / 2 - 30, 0], [w / 2, 36]], { w: 3, color: PAL.inkWarm, alpha: 0.8, seed: i });
        spray(g, w / 2, 36, { n: 7, leaf, dir, seed: i + 30, color: mix(PAL.pine, PAL.mossDeep, 0.4), alpha: 0.86, fan: 1.6 });
      },
    });
    sp.hit = { w: 300, h: 200, ax: 0.5, ay: 0 };
    sp.gust = 0;
    sp.update = (dt) => {
      sp.gust = Math.max(0, sp.gust - dt * 0.8);
      sp.rot = Math.sin(s.t * f + i * 1.7) * 0.05 + Math.sin(s.t * 2.9 * f + i) * 0.018 + Math.sin(s.t * 14) * 0.05 * sp.gust;
    };
    sp.onClick = (sc, a, p) => {
      sp.gust = 1;
      s.sfx('rustle', { x, dur: 0.9 });
      s.burst('leaf', p.x, p.y, { n: 5, spread: 50, color: PAL.moss });
    };
  });
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'bamboo',
  act: 1,
  tint: { color: '#cfe2b2', alpha: 0.48 },

  paint(P) {
    paintFar(P.far);
    paintGround(P.mid);
    paintStands(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    const f = s.f;
    f.open = false;
    f.prog = 0;
    f.misses = 0;
    f.singTok = 0;
    f.singing = false;
    f.mimicking = false;
    f.dreams = 0;
    f.cutAsks = 0;
    f.glow = 0;
    f.leafT = 2;

    s.setWalk({
      nodes: {
        in: [-90, 918, 1],
        a: [196, 922, 1],
        drip: [DRIP.x, 920, 1],
        b: [660, 920, 1],
        c: [900, 926, 1],
        rockfoot: [1012, 924, 1],
        d: [1300, 922, 1],
        gate: [1470, 918, 1],
        out: [1990, 906, 0.96],
      },
      edges: [
        ['in', 'a', { id: 'entry' }],
        ['a', 'drip'],
        ['drip', 'b'],
        ['b', 'c'],
        ['c', 'rockfoot'],
        ['rockfoot', 'd'],
        ['d', 'gate'],
        ['gate', 'out', { id: 'gate', open: false }],
      ],
    });

    makeDripRock(s);
    makeStalks(s);
    makeCut(s);
    makeLeaners(s);
    makeShoots(s);
    makeCanopy(s);
    s.add(new Litter(s));
    f.song = s.add(new Song(s));
    f.oriole = s.add(new Oriole(s));
    s.add(new Shafts(s));

    s.actor({
      name: 'exit',
      x: 1730,
      y: 760,
      z: GROUND + 2,
      enabled: false,
      cursor: 'walk',
      hit: { w: 250, h: 330 },
      onClick: async () => {
        if (!(await s.approach('out'))) return;
        s.exit('hollow');
      },
    });

    const jd = s.add(new Jackdaw({ x: STUB.x, y: STUB.y - 2, dir: -1, carry: 'shard', z: GROUND - 2 }));
    jd.onClick = () => mimic(s);
    f.jackdaw = jd;
    f.jackdawLeaves = () => {
      (async () => {
        await jd.caw(s, 2);
        await jd.flyTo(s, 1740, 300, { dur: 0.8, arc: 60, land: false });
        await jd.flyTo(s, 2080, 380, { dur: 1.0, arc: 40, land: false });
        s.remove(jd);
      })();
    };

    s.placeTing('in', { item: null });
    s.game.audio?.space?.('forest');
    s.ambience({ leaves: 0.6, drips: 0.3, birds: 0.25 });
    s.music({ mode: 'jue', mood: 'forest', density: 0.25 });
  },

  async enter(s) {
    const t = s.ting;
    const f = s.f;
    await t.goTo('a', { cancel: () => false });
    s.walk.setOpen('entry', false);
    t.place(s.walk.at('a'));
    await s.wait(0.4);
    t.lookAt(PERCH.x, PERCH.y);
    await sing(s);
    await s.wait(0.3);
    await mimic(s);
    t.lookAt(STUB.x, STUB.y - 40);
    await t.emote('startle');
    await s.think(t, ['jackdaw', 'shard']);
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    // a leaf comes down now and then; more when the way is open and the light is in
    f.leafT -= dt;
    if (f.leafT <= 0) {
      f.leafT = 1.6 + Math.random() * 2.6;
      s.burst('leaf', 100 + Math.random() * 1700, -10 + Math.random() * 200, { n: 1, color: Math.random() < 0.3 ? PAL.ochre : PAL.moss, life: [5, 7], vy: [40, 70], z: 7000 });
    }
  },

  // The bowl rings. The stalks near it shiver, the oriole answers the note to be polite: but bamboo answers bamboo,
  // and the sleepers do not stir for porcelain.
  async onRing(s, tone) {
    const t = s.ting;
    const f = s.f;
    for (const st of [...Object.values(f.stalks), f.cut]) {
      if (Math.abs(st.x - t.x) > 300) continue;
      st.wake(2.5);
      st.wobble(st.x > t.x ? 0.35 : -0.35);
    }
    if (!tone || f.singing) return;
    await s.wait(0.25);
    f.oriole.note();
    s.note('oriole', tone, { x: f.oriole.x });
    s.puff(f.oriole.x - 44, f.oriole.y - 60, tone, { light: true, r: 15, rise: 30 });
  },

  hint(s) {
    const f = s.f;
    if (f.open) return ['cup', 'arrow', 'mountain'];
    if (!f.cut.filled) return s.ting.has('water') ? ['cupWater', 'arrow', 'stump'] : ['drop', 'arrow', 'cup'];
    return ['tone:jue', 'tone:zhi', 'tone:yu', 'tone:zhi'];
  },

  solve: [
    async (s) => s.click('driprock'),
    async (s) => s.click('cut'),
    async (s) => {
      for (const n of ['jue', 'cut', 'yu']) {
        await s.click(n);
        await s.wait(0.5);
      }
    },
    async (s) => {
      await s.click('cut');
      await s.until(() => s.f.open && !s.busy);
    },
    async (s) => s.click('exit'),
  ],
};
