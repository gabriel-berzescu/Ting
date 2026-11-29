// Act two, scene eight: THE TERRACE. Violet dusk, above the clouds.
//
// A ruined temple terrace, an island in a sea of cloud. In the middle a small open pavilion (亭, which is also said tíng)
// and in it a great bronze bell, fast asleep, its striking log hanging broken by one rope. Two stone lions: one sprawled
// asleep over the edge of its pedestal, one sitting up with its ball. To the right the stair goes up, and is lost in cloud.
//
// This is the scene that teaches sympathetic resonance (感應): things of one kind answer each other.
//
//   1. Touch the bell: it hums, faintly, jue (green). Its log is broken; nobody can strike it.
//   2. Tickle the sleeping lion: it giggles in its sleep and drools, a long thread, into the stone bowl under its chin.
//   3. Scoop: the bowl is full, and rings gong (yellow). Under the bell that gets a polite bronze cough.
//   4. Let half out through the chip, onto the mountain azalea in the crack of the paving (or back into the stone bowl).
//      Half full, the bowl rings jue (green).
//   5. Stand under the bell and ring. It hums in sympathy; more the second time; the third time it sounds by itself:
//      BONG. The clouds part in great rings, the stair is there, and above it the Circle. The lions yawn.
//
// Toys: the lion and its ball, the broken log, the two wind bells at the eave tips (they are the bowl's own empty and full
// tones: red and yellow), the incense burner that sneezes, the little beasts on the roof ridge, a far peak, the cloud
// on the stair, the jackdaw on the roof.
//
// The puzzle can be read by colour alone: every ring of the bowl throws a big puff of its tone's colour, the bell's
// puffs are green, and when the bell coughs it thinks "not that colour: green".

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, blot, dots, line, quickStroke, quickBlob, ellipsePoly, glow } from '../art/brush.js';
import { mountain, mist, theCircle } from '../art/landscape.js';
import { grass, moss } from '../art/plants.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';

const TINT = { color: '#8a78ad', alpha: 0.46 };

const BELL = { x: 985, y: 494, cy: 620 }; // where it hangs from; cy: the middle of its body
const PAV = { x: 985, l: 775, r: 1195 };
const LION_A = { x: 462, y: 800 }; // the middle of the top of its pedestal
const LION_B = { x: 1500, y: 800 };
const BASIN = { x: 600, y: 918 };
const AZALEA = { x: 1342, y: 972 };
const STAIR = { x: 1745, y: 895 };
const CIRCLE = { x: 1690, y: 206, r: 126 };
const EDGE = { x: 200, y: 930 }; // where Ting lands
const BRONZE = mix(PAL.umber, PAL.pine, 0.5);
const STONE = '#e6dfcd';

// the pavilion's roof, as two curves
const eaveY = (x) => 462 - 57 * Math.pow(Math.abs((x - PAV.x) / 395), 2.4);
const hip = (side, t) => [PAV.x + side * (395 - 365 * t), 405 - 190 * Math.pow(t, 1.55)]; // t: 0 at the eave tip .. 1 at the top

registerIcon('terraceLion', (c) => {
  c.fillStyle = PAL.inkPale;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4;
    c.beginPath();
    c.arc(Math.cos(a) * 20, Math.sin(a) * 19 - 1, 8, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.fillStyle = PAL.paperDark;
  c.beginPath();
  c.arc(0, 2, 19, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = PAL.ink;
  for (const x of [-8, 8]) {
    c.beginPath();
    c.ellipse(x, -1, 3, 4.2, 0, 0, TAU);
    c.fill();
  }
  c.beginPath();
  c.arc(-5, 9, 5, 0.1, Math.PI - 0.1);
  c.arc(5, 9, 5, 0.1, Math.PI - 0.1);
  c.stroke();
});
registerIcon('terraceBell', (c) => {
  c.fillStyle = BRONZE;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-12, -20);
  c.quadraticCurveTo(-19, -18, -20, 14);
  c.lineTo(-25, 24);
  c.lineTo(25, 24);
  c.lineTo(20, 14);
  c.quadraticCurveTo(19, -18, 12, -20);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(0, -23, 6, Math.PI, TAU);
  c.stroke();
  c.strokeStyle = rgba(PAL.celadon, 0.9);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-18, 2);
  c.lineTo(18, 2);
  c.stroke();
  c.fillStyle = PAL.goldPale;
  c.beginPath();
  c.arc(0, 12, 4, 0, TAU);
  c.fill();
});
registerIcon('terraceStair', (c) => {
  c.strokeStyle = PAL.ink;
  c.fillStyle = PAL.paperDark;
  c.lineWidth = 3.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-26, 24);
  for (let i = 0; i < 4; i++) {
    c.lineTo(-26 + i * 13, 24 - (i + 1) * 12);
    c.lineTo(-26 + (i + 1) * 13, 24 - (i + 1) * 12);
  }
  c.lineTo(26, 24);
  c.closePath();
  c.fill();
  c.stroke();
});
registerIcon('terraceFlower', (c) => {
  c.strokeStyle = PAL.mossDeep;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 26);
  c.quadraticCurveTo(-6, 10, 2, -2);
  c.stroke();
  c.fillStyle = PAL.mossDeep;
  c.beginPath();
  c.ellipse(-11, 14, 10, 4.5, 0.5, 0, TAU);
  c.fill();
  c.fillStyle = PAL.rouge;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    c.beginPath();
    c.ellipse(2 + Math.cos(a) * 10, -8 + Math.sin(a) * 10, 9, 6.5, a, 0, TAU);
    c.fill();
  }
  c.fillStyle = PAL.gamboge;
  c.beginPath();
  c.arc(2, -8, 4.5, 0, TAU);
  c.fill();
});
registerIcon('terraceMist', (c) => {
  c.fillStyle = PAL.inkMist;
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(-12, 4, 11, 0, TAU);
  c.arc(2, -5, 14, 0, TAU);
  c.arc(15, 5, 10, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(-12, 4, 11, Math.PI * 0.6, Math.PI * 1.5);
  c.arc(2, -5, 14, Math.PI * 1.1, Math.PI * 1.9);
  c.arc(15, 5, 10, Math.PI * 1.5, Math.PI * 0.4);
  c.lineTo(-16, 15);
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

/** A curl of the brush: the lions' manes, the cloud scrolls. */
function curl(g, x, y, r, o = {}) {
  const pts = [];
  const turns = o.turns ?? 1.5;
  const dir = o.dir ?? 1;
  for (let a = 0; a <= TAU * turns + 0.01; a += 0.3) {
    const rr = r * (1 - (a / (TAU * turns)) * 0.82);
    pts.push([x + Math.cos(a * dir + (o.rot ?? 0)) * rr, y + Math.sin(a * dir + (o.rot ?? 0)) * rr]);
  }
  line(g, pts, { w: o.w ?? 2.2, alpha: o.alpha ?? 0.7, color: o.color ?? PAL.ink, seed: o.seed ?? 1, jitter: 0.3 });
}

/** One line of cloud tops: a few arcs, each ending in a small curl. */
function cloudLine(g, x, y, w, o = {}) {
  const R = rng((o.seed ?? 1) * 83 + 3);
  const n = o.n ?? 4;
  let cx = x - w / 2;
  for (let i = 0; i < n; i++) {
    const bw = (w / n) * R.r(0.75, 1.25);
    const bh = bw * R.r(0.2, 0.34);
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI - (Math.PI * k) / 8;
      pts.push([cx + bw / 2 + Math.cos(a) * bw * 0.5, y - Math.sin(a) * bh + R.r(-1, 1)]);
    }
    line(g, pts, { w: o.w ?? 1.8, color: o.color ?? PAL.inkPale, alpha: o.alpha ?? 0.4, seed: i + (o.seed ?? 1) * 3 });
    if (R.chance(0.6)) curl(g, cx + bw * 0.86, y - bh * 0.1, bw * 0.12, { color: o.color ?? PAL.inkPale, alpha: (o.alpha ?? 0.4) * 0.9, w: 1.6, seed: i, rot: Math.PI, turns: 1.1 });
    cx += bw * 0.92;
  }
}

function paintSky(g) {
  // dusk: the sky deepens upward, and a last warmth lies along the tops of the cloud
  wash(g, [[-60, -60], [1980, -60], [1980, 470], [-60, 470]], { color: PAL.indigo, alpha: 0.4, spread: 0.01, seed: 2, grain: 0.3, fade: { from: [0, -40], to: [0, 470], a0: 1, a1: 0 } });
  wash(g, [[-60, 400], [1980, 380], [1980, 640], [-60, 640]], { color: PAL.rouge, alpha: 0.26, spread: 0.03, seed: 3, grain: 0.3, fade: { from: [0, 630], to: [0, 390], a0: 1, mid: 0.5, a1: 0 } });
  // the sky is clouded a little darker where the Circle will be, to bring it out
  glow(g, CIRCLE.x - 30, CIRCLE.y + 20, 520, PAL.indigo, 0.34);
  // far peaks: islands
  mountain(g, { peaks: [[1140, 150, 120], [1310, 105, 120]], baseY: 640, color: PAL.indigoPale, alpha: 0.5, seed: 9, texture: 0.25, steep: 1.9 });
  mountain(g, { peaks: [[318, 270, 150], [540, 160, 120]], baseY: 660, color: PAL.indigo, alpha: 0.5, seed: 21, texture: 0.45, trees: 0.5, steep: 2 });
  mountain(g, { peaks: [[20, 150, 190]], baseY: 660, color: PAL.indigoPale, alpha: 0.45, seed: 4, texture: 0.3, steep: 1.6 });
  // the last crag, where the stair goes. The cloud hides it until the bell sounds.
  mountain(g, { peaks: [[1790, 520, 300], [1560, 250, 170]], baseY: 900, x0: 1330, x1: 2010, color: PAL.indigo, alpha: 0.5, seed: 6, texture: 0.7, steep: 1.7, fadeTo: 880, foot: 0.35, trees: 0.3 });
  // the sea of cloud
  wash(g, [[-60, 600], [700, 590], [1400, 596], [1980, 590], [1980, 820], [-60, 820]], { color: PAL.indigoPale, alpha: 0.3, spread: 0.02, seed: 7, grain: 0.3, fade: { from: [0, 590], to: [0, 700], a0: 0.3, a1: 1 } });
  mist(g, { x: 500, y: 640, w: 1500, h: 120, seed: 3, alpha: 0.95, color: PAL.paperLight });
  mist(g, { x: 1350, y: 650, w: 1500, h: 110, seed: 5, alpha: 0.95, color: PAL.paperLight });
  mist(g, { x: 200, y: 720, w: 900, h: 110, seed: 6, alpha: 0.8, color: PAL.paperLight });
  mist(g, { x: 1150, y: 730, w: 1300, h: 100, seed: 8, alpha: 0.8, color: PAL.paperLight });
  cloudLine(g, 250, 632, 300, { seed: 2, n: 2, alpha: 0.32 });
  cloudLine(g, 1250, 646, 380, { seed: 5, n: 3, alpha: 0.3 });
  cloudLine(g, 660, 706, 260, { seed: 7, n: 2, alpha: 0.36 });
}

function pedestal(g, cx, top, w, h, seed) {
  // a carved block with a waist, as lions stand on
  const hw = w / 2;
  const base = top + h;
  const body = [[cx - hw, top], [cx + hw, top], [cx + hw, top + 18], [cx + hw * 0.8, top + 30], [cx + hw * 0.8, base - 34], [cx + hw * 1.06, base - 22], [cx + hw * 1.06, base], [cx - hw * 1.06, base], [cx - hw * 1.06, base - 22], [cx - hw * 0.8, base - 34], [cx - hw * 0.8, top + 30], [cx - hw, top + 18]];
  solid(g, body, '#d9d1bd');
  wash(g, body, { color: PAL.inkMid, alpha: 0.5, spread: 0.01, layers: 10, seed, grain: 0.5 });
  wash(g, [[cx - hw, top], [cx - hw * 0.25, top], [cx - hw * 0.3, base], [cx - hw * 1.06, base], [cx - hw * 1.06, base - 22], [cx - hw * 0.8, base - 34], [cx - hw * 0.8, top + 30], [cx - hw, top + 18]], { color: PAL.ink, alpha: 0.3, spread: 0.04, seed: seed + 1 });
  stroke(g, [[cx - hw, top + 18], [cx - hw * 0.8, top + 30], [cx - hw * 0.8, base - 34], [cx - hw * 1.06, base - 22], [cx - hw * 1.06, base]], { w: 4.5, dry: 0.4, alpha: 0.85, seed: seed + 2, taper: [0.02, 0.05], tip: [0.8, 0.8] });
  stroke(g, [[cx + hw, top + 18], [cx + hw * 0.8, top + 30], [cx + hw * 0.8, base - 34], [cx + hw * 1.06, base - 22], [cx + hw * 1.06, base]], { w: 3, dry: 0.45, alpha: 0.75, seed: seed + 3, taper: [0.02, 0.05], tip: [0.8, 0.8] });
  stroke(g, [[cx - hw - 2, top], [cx + hw + 2, top]], { w: 4, dry: 0.4, alpha: 0.85, seed: seed + 4, taper: [0.02, 0.02], tip: [0.9, 0.9] });
  line(g, [[cx - hw, top + 18], [cx + hw, top + 18]], { w: 1.8, alpha: 0.6, seed: seed + 5 });
  line(g, [[cx - hw * 1.06, base - 22], [cx + hw * 1.06, base - 22]], { w: 1.8, alpha: 0.6, seed: seed + 6 });
  stroke(g, [[cx - hw * 1.1, base + 1], [cx + hw * 1.1, base + 1]], { w: 4, dry: 0.5, alpha: 0.8, seed: seed + 7 });
  // a carved cloud on its face, nearly worn away
  curl(g, cx - 14, top + (h - 10) / 2 + 12, 13, { alpha: 0.4, seed, dir: -1 });
  curl(g, cx + 14, top + (h - 10) / 2 + 12, 13, { alpha: 0.4, seed: seed + 1, rot: Math.PI });
  dots(g, cx - hw * 0.5, top + 8, { n: 9, rx: hw * 0.5, ry: 5, color: PAL.mossDeep, seed });
  dots(g, cx + hw * 0.3, base - 8, { n: 10, rx: hw * 0.7, ry: 6, color: PAL.mossDeep, seed: seed + 2 });
}

function paintFloor(g) {
  const R = rng(808);
  // the terrace: old paving, broken off at the left where the mountain let go of it
  const floor = [[118, 770], [1990, 770], [1990, 995], [70, 995], [92, 950], [84, 905], [110, 850], [96, 820]];
  solid(g, floor, STONE);
  wash(g, floor, { color: PAL.inkPale, alpha: 0.3, spread: 0.004, layers: 10, seed: 3, grain: 0.6 });
  wash(g, [[118, 770], [1990, 770], [1990, 830], [110, 836]], { color: PAL.inkMid, alpha: 0.28, spread: 0.02, seed: 4, grain: 0.5, fade: { from: [0, 770], to: [0, 836], a0: 1, a1: 0 } });
  // where feet have gone: paler, from the edge to the pavilion to the stair
  wash(g, [[150, 915], [600, 925], [820, 905], [1150, 905], [1400, 928], [1700, 905], [1860, 912], [1860, 950], [1400, 962], [1000, 950], [600, 962], [150, 955]], { color: PAL.paperLight, alpha: 0.5, spread: 0.06, seed: 5, grain: 0.4 });
  // joints: courses across, and lines running back toward one far point
  for (const [y, a] of [[792, 0.3], [820, 0.34], [856, 0.38], [902, 0.4], [958, 0.42]]) line(g, [[y < 860 ? 104 : 86, y], [700, y + R.r(-1.5, 1.5)], [1400, y + R.r(-1.5, 1.5)], [1990, y]], { w: 1.5, alpha: a, seed: y, color: PAL.inkSoft });
  for (let x0 = 150; x0 < 1990; x0 += 142) {
    const xb = 960 + (x0 - 960) * 0.84;
    const off = (x0 / 142) % 2 ? 0 : 60;
    for (const [ya, yb] of [[770, 792], [792, 820], [820, 856], [856, 902], [902, 958], [958, 995]]) {
      const o = (ya === 792 || ya === 856 || ya === 958 ? off : 0) * (1 - (995 - ya) / 900);
      const k0 = (ya - 770) / 225;
      const k1 = (yb - 770) / 225;
      line(g, [[xb + (x0 - xb) * k0 + o, ya], [xb + (x0 - xb) * k1 + o, yb]], { w: 1.4, alpha: R.r(0.2, 0.4), seed: x0 + ya, color: PAL.inkSoft });
    }
  }
  // cracks, and what lives in them
  line(g, [[250, 960], [300, 975], [330, 968], [390, 990]], { w: 2, alpha: 0.6, seed: 2 });
  line(g, [[AZALEA.x - 50, AZALEA.y - 22], [AZALEA.x - 10, AZALEA.y - 4], [AZALEA.x + 8, AZALEA.y - 6], [AZALEA.x + 60, AZALEA.y + 12], [AZALEA.x + 90, AZALEA.y + 8]], { w: 2.6, alpha: 0.7, seed: 3 });
  line(g, [[AZALEA.x + 8, AZALEA.y - 6], [AZALEA.x + 26, AZALEA.y - 30]], { w: 1.8, alpha: 0.6, seed: 4 });
  line(g, [[1560, 950], [1600, 962], [1640, 955]], { w: 1.8, alpha: 0.5, seed: 5 });
  for (let i = 0; i < 12; i++) {
    const x = R.r(130, 1900);
    const y = R.pick([820, 856, 902, 958]) + R.r(-2, 2);
    if (Math.abs(x - PAV.x) < 270 && y < 930) continue;
    grass(g, x, y, { n: R.i(3, 5), h: R.r(10, 22), seed: i + 3, alpha: 0.7 });
  }
  for (let i = 0; i < 10; i++) dots(g, R.r(140, 1880), R.r(800, 985), { n: 8, rx: 50, ry: 8, color: R.chance(0.6) ? PAL.mossDeep : PAL.inkMid, alpha: [0.15, 0.45], seed: i + 20 });
  moss(g, 150, 968, 120, { h: 14, seed: 4 });
  moss(g, 1880, 846, 150, { h: 12, seed: 6, alpha: 0.8 });
  stroke(g, [[96, 820], [110, 850], [84, 905], [92, 950], [70, 995]], { w: 6, dry: 0.5, alpha: 0.85, seed: 8, wobble: 1 });

  // the balustrade along the back: what is left of it
  const post = (x, hgt = 58, seed = 1) => {
    solid(g, [[x - 9, 772], [x - 8, 772 - hgt], [x + 8, 772 - hgt], [x + 9, 772]], '#d8d0bc');
    wash(g, [[x - 9, 772], [x - 8, 772 - hgt], [x + 8, 772 - hgt], [x + 9, 772]], { color: PAL.inkMid, alpha: 0.55, spread: 0.03, seed, grain: 0.5 });
    stroke(g, [[x - 9, 772], [x - 8, 772 - hgt]], { w: 3.4, dry: 0.4, alpha: 0.8, seed: seed + 1 });
    line(g, [[x + 9, 772], [x + 8, 772 - hgt]], { w: 1.8, alpha: 0.6, seed: seed + 2 });
    if (hgt > 50) {
      blot(g, x, 772 - hgt - 8, 9, { color: PAL.inkMid, alpha: 0.75, spread: 0.06, seed: seed + 3 });
      line(g, [[x - 9, 772 - hgt - 4], [x - 4, 772 - hgt - 16], [x, 772 - hgt - 19], [x + 4, 772 - hgt - 16], [x + 9, 772 - hgt - 4]], { w: 2, alpha: 0.7, seed: seed + 4 });
    } else line(g, [[x - 8, 772 - hgt], [x - 2, 772 - hgt - 5], [x + 3, 772 - hgt + 1], [x + 8, 772 - hgt - 3]], { w: 2, alpha: 0.7, seed: seed + 5 });
  };
  const rail = (x0, x1, seed) => {
    for (const [dy, w] of [[-46, 7], [-20, 5]]) stroke(g, [[x0 + 8, 772 + dy], [(x0 + x1) / 2, 772 + dy + 1], [x1 - 8, 772 + dy]], { w, color: PAL.inkMid, alpha: 0.7, dry: 0.4, taper: [0, 0], tip: [1, 1], seed: seed + dy });
  };
  const posts = [[150, 58], [262, 30], [600, 58], [690, 58], [1280, 58], [1372, 58], [1462, 22], [1900, 58]];
  for (const [x, h] of posts) post(x, h, x);
  rail(150, 262, 3);
  rail(600, 690, 5);
  rail(1280, 1372, 7);
  // a rail that fell
  stroke(g, [[1385, 790], [1440, 782], [1500, 786]], { w: 6, color: PAL.inkMid, alpha: 0.65, dry: 0.5, taper: [0, 0], tip: [1, 1], seed: 9 });

  // the front of the terrace: great blocks going down into the cloud
  const wall = [[70, 995], [1990, 995], [1990, 1140], [40, 1140]];
  solid(g, wall, '#cdc4ae');
  wash(g, wall, { color: PAL.inkMid, alpha: 0.6, spread: 0.01, seed: 11, grain: 0.6, layers: 10 });
  wash(g, wall, { color: PAL.indigo, alpha: 0.25, spread: 0.02, seed: 12, fade: { from: [0, 1000], to: [0, 1130], a0: 0.3, a1: 1 } });
  stroke(g, [[66, 996], [500, 994], [1200, 997], [1990, 995]], { w: 6, dry: 0.5, alpha: 0.85, seed: 13, wobble: 0.8 });
  line(g, [[60, 1040], [1990, 1042]], { w: 1.8, alpha: 0.45, seed: 14 });
  for (let x = 120; x < 1990; x += 190) {
    line(g, [[x, 998], [x + 3, 1040]], { w: 1.8, alpha: 0.45, seed: x });
    line(g, [[x + 96, 1042], [x + 94, 1090]], { w: 1.8, alpha: 0.4, seed: x + 1 });
  }
  dots(g, 700, 1010, { n: 40, rx: 600, ry: 10, color: PAL.mossDeep, alpha: [0.3, 0.7], seed: 15 });
  dots(g, 1500, 1012, { n: 30, rx: 400, ry: 10, color: PAL.mossDeep, alpha: [0.3, 0.7], seed: 16 });

  pedestal(g, LION_A.x, LION_A.y, 156, 116, 31);
  pedestal(g, LION_B.x, LION_B.y, 160, 116, 37);
}

function stairStep(i, n = 17) {
  const k = i / n;
  const y = STAIR.y - 480 * (1 - Math.pow(1 - k, 1.45));
  return { x: STAIR.x - 52 * k, y, hw: 132 * (1 - 0.6 * k) };
}

function paintStair(g) {
  const n = 17;
  for (let i = n - 1; i >= 0; i--) {
    const a = stairStep(i);
    const b = stairStep(i + 1);
    const fadeA = 1 - (i / n) * 0.45;
    // riser, then the tread on top of it
    solid(g, [[a.x - a.hw, a.y], [a.x + a.hw, a.y], [a.x + a.hw, b.y + 4], [a.x - a.hw, b.y + 4]], '#cfc7b3');
    wash(g, [[a.x - a.hw, a.y], [a.x + a.hw, a.y], [a.x + a.hw, b.y + 4], [a.x - a.hw, b.y + 4]], { color: PAL.inkMid, alpha: 0.55 * fadeA, spread: 0.01, layers: 8, seed: i + 3, grain: 0.5 });
    solid(g, [[a.x - a.hw, b.y + 5], [a.x + a.hw, b.y + 5], [b.x + b.hw, b.y], [b.x - b.hw, b.y]], '#e9e3d2');
    line(g, [[a.x - a.hw, b.y + 5], [a.x + a.hw, b.y + 5]], { w: 2, alpha: 0.6 * fadeA, seed: i });
    if (i % 3 === 1) dots(g, a.x + (i % 2 ? -1 : 1) * a.hw * 0.5, a.y - 2, { n: 6, rx: a.hw * 0.3, ry: 3, color: PAL.mossDeep, seed: i });
  }
  // its sides: low walls with a post now and then
  for (const side of [-1, 1]) {
    const edge = [];
    for (let i = 0; i <= n; i++) {
      const a = stairStep(i);
      edge.push([a.x + side * (a.hw + 5), a.y - 20 * (1 - (i / n) * 0.5)]);
    }
    const foot = stairStep(0);
    const low = [];
    for (let i = n; i >= 0; i--) {
      const a = stairStep(i);
      low.push([a.x + side * (a.hw + 5), a.y + 3]);
    }
    solid(g, [...edge, ...low], '#d6ceb9');
    wash(g, [...edge, ...low], { color: PAL.inkMid, alpha: side < 0 ? 0.62 : 0.45, spread: 0.01, layers: 8, seed: 40 + side, grain: 0.5 });
    stroke(g, edge, { w: side < 0 ? 5 : 3.4, dry: 0.45, alpha: 0.85, seed: 50 + side, taper: [0.02, 0.3] });
    for (const i of [0, 4, 8]) {
      const a = stairStep(i);
      const sc = 1 - (i / n) * 0.5;
      const px = a.x + side * (a.hw + 8);
      const py = a.y + 2;
      const pw = 13 * sc;
      const ph = 78 * sc;
      solid(g, [[px - pw, py], [px - pw * 0.9, py - ph], [px + pw * 0.9, py - ph], [px + pw, py]], '#d8d0bc');
      wash(g, [[px - pw, py], [px - pw * 0.9, py - ph], [px + pw * 0.9, py - ph], [px + pw, py]], { color: PAL.inkMid, alpha: 0.6, spread: 0.02, seed: i + 60 + side, grain: 0.5 });
      stroke(g, [[px - pw, py], [px - pw * 0.9, py - ph]], { w: 4 * sc, dry: 0.4, alpha: 0.85, seed: i + 70 });
      line(g, [[px + pw, py], [px + pw * 0.9, py - ph]], { w: 2 * sc, alpha: 0.6, seed: i + 71 });
      blot(g, px, py - ph - 9 * sc, 11 * sc, { color: PAL.inkMid, alpha: 0.8, spread: 0.05, seed: i + 72 });
      line(g, [[px - pw, py - ph - 3], [px - 5 * sc, py - ph - 18 * sc], [px, py - ph - 23 * sc], [px + 5 * sc, py - ph - 18 * sc], [px + pw, py - ph - 3]], { w: 2.2 * sc, alpha: 0.75, seed: i + 73 });
      if (i === 0) dots(g, px, py - 4, { n: 7, rx: 16, ry: 5, color: PAL.mossDeep, seed: i + side });
    }
    void foot;
  }
  // the top of it thins away
  mist(g, { x: STAIR.x - 50, y: 430, w: 460, h: 120, seed: 12, alpha: 1, color: PAL.paperLight });
  mist(g, { x: STAIR.x - 60, y: 470, w: 330, h: 80, seed: 14, alpha: 0.8, color: PAL.paperLight });
}

function paintPavilion(g) {
  const R = rng(909);
  const cx = PAV.x;
  // its floor: one stone step up
  const top = [[748, 866], [1222, 866], [1252, 902], [718, 902]];
  solid(g, top, '#ece6d6');
  wash(g, top, { color: PAL.inkPale, alpha: 0.22, spread: 0.01, seed: 2, grain: 0.5, layers: 8 });
  const face = [[718, 902], [1252, 902], [1252, 925], [718, 925]];
  solid(g, face, '#d2cab6');
  wash(g, face, { color: PAL.inkMid, alpha: 0.55, spread: 0.01, seed: 3, grain: 0.5, layers: 8 });
  stroke(g, [[716, 902], [980, 903], [1254, 902]], { w: 3.4, dry: 0.4, alpha: 0.8, seed: 4, taper: [0.02, 0.02], tip: [0.9, 0.9] });
  stroke(g, [[716, 926], [980, 927], [1254, 926]], { w: 4.4, dry: 0.5, alpha: 0.85, seed: 5, taper: [0.02, 0.02], tip: [0.9, 0.9] });
  line(g, [[748, 866], [1222, 866]], { w: 1.8, alpha: 0.55, seed: 6 });
  line(g, [[748, 866], [718, 902]], { w: 2, alpha: 0.6, seed: 7 });
  line(g, [[1222, 866], [1252, 902]], { w: 1.8, alpha: 0.5, seed: 8 });
  for (const x of [890, 1080]) line(g, [[x, 904], [x + 1, 924]], { w: 1.5, alpha: 0.4, seed: x });
  dots(g, 760, 920, { n: 12, rx: 40, ry: 5, color: PAL.mossDeep, seed: 3 });
  dots(g, 1200, 921, { n: 9, rx: 46, ry: 5, color: PAL.mossDeep, seed: 4 });
  // the far posts, then the near ones: old lacquer gone the colour of dried blood, worn to the wood
  for (const x of [838, 1132]) {
    stroke(g, [[x, 500], [x + 1, 700], [x, 862]], { w: 15, color: PAL.woodDark, alpha: 0.6, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: x, wobble: 0.3 });
    wash(g, ellipsePoly(x, 863, 14, 5, 10), { color: PAL.inkMid, alpha: 0.6, spread: 0.05, seed: x + 1 });
  }
  for (const x of [PAV.l, PAV.r]) {
    stroke(g, [[x, 498], [x + 1, 690], [x, 868]], { w: 27, color: PAL.woodDark, alpha: 0.95, dry: 0.28, taper: [0, 0], tip: [1, 1], seed: x + 2, wobble: 0.35 });
    stroke(g, [[x + 4, 520], [x + 5, 700], [x + 4, 850]], { w: 9, color: PAL.sienna, alpha: 0.4, dry: 0.7, taper: [0.1, 0.1], seed: x + 3, core: 0 });
    solid(g, ellipsePoly(x, 873, 25, 10, 14), '#d2cab6');
    wash(g, ellipsePoly(x, 873, 25, 10, 14), { color: PAL.inkMid, alpha: 0.6, spread: 0.04, seed: x + 4 });
    stroke(g, [[x - 26, 873], [x - 16, 882], [x, 885], [x + 16, 882], [x + 26, 873]], { w: 3, dry: 0.4, alpha: 0.8, seed: x + 5 });
  }
  // the soffit: dark under the eave
  wash(g, [[640, eaveY(640) + 8], [800, 462], [1170, 462], [1330, eaveY(1330) + 8], [1226, 482], [744, 482]], { color: PAL.inkWarm, alpha: 0.8, spread: 0.01, seed: 9, grain: 0.4 });
  // the beam the bell hangs from, and the brackets that carry it
  const beam = [[748, 470], [1222, 470], [1222, 500], [748, 500]];
  solid(g, beam, '#5b4633');
  wash(g, beam, { color: PAL.woodDark, alpha: 0.8, spread: 0.008, seed: 10, grain: 0.5, layers: 8 });
  stroke(g, [[746, 500], [1224, 501]], { w: 4, dry: 0.4, alpha: 0.9, seed: 11, taper: [0.01, 0.01], tip: [1, 1] });
  line(g, [[750, 484], [1220, 485]], { w: 1.6, color: PAL.sienna, alpha: 0.5, seed: 12 });
  for (const x of [PAV.l, PAV.r]) {
    for (const [dy, w] of [[512, 60], [526, 38]]) stroke(g, [[x - w / 2, dy], [x + w / 2, dy]], { w: 11, color: PAL.woodDark, alpha: 0.95, dry: 0.25, taper: [0, 0], tip: [1, 1], seed: x + dy });
  }
  // the roof: one great dark shape, sagging the way old roofs do, the corners flying up
  const roof = [];
  for (let t = 0; t <= 1.001; t += 0.05) roof.push(hip(-1, t));
  for (let t = 1; t >= -0.001; t -= 0.05) roof.push(hip(1, t));
  for (let x = PAV.x + 395; x >= PAV.x - 395; x -= 30) roof.push([x, eaveY(x) + 3]);
  solid(g, roof, '#4a4640');
  wash(g, roof, { color: PAL.ink, alpha: 0.45, spread: 0.006, seed: 13, grain: 0.7, layers: 10 });
  wash(g, [hip(-1, 0), hip(-1, 0.3), hip(-1, 0.6), hip(-1, 1), [cx, 230], [cx - 60, eaveY(cx - 60)], [cx - 250, eaveY(cx - 250)]], { color: PAL.ink, alpha: 0.35, spread: 0.03, seed: 14, grain: 0.5 });
  wash(g, [[cx + 40, 250], hip(1, 0.7), hip(1, 0.4), [cx + 250, eaveY(cx + 250) - 30], [cx + 110, 420]], { color: PAL.inkPale, alpha: 0.13, spread: 0.3, seed: 15, grain: 0.6, layers: 30 });
  // tiles: lines falling from the top to the eave
  for (let i = -10; i <= 10; i++) {
    const x1 = cx + i * 37;
    const y1 = eaveY(x1) - 5;
    const x0 = cx + i * 3.2;
    line(g, [[x0, 226], [(x0 + x1) / 2 - i * 3.4, (226 + y1) / 2 + 16], [x1, y1]], { w: 2.2, color: PAL.inkMist, alpha: 0.26 + (i > 0 ? 0.08 : 0), seed: i + 30, jitter: 0.8 });
  }
  for (const k of [0.36, 0.68]) {
    const pts = [];
    for (let u = -1; u <= 1.001; u += 0.1) {
      const hx = cx + u * (395 - 365 * (1 - k));
      pts.push([hx, 226 + (eaveY(cx + u * 395) - 226) * k + 16 * Math.sin(Math.PI * k) * (1 - u * u)]);
    }
    line(g, pts, { w: 1.5, color: PAL.inkMist, alpha: 0.2, seed: k * 10 });
  }
  // a hole where tiles slid, and the rafters showing
  const hole = [[cx + 124, 352], [cx + 172, 340], [cx + 196, 372], [cx + 168, 404], [cx + 130, 396]];
  wash(g, hole, { color: PAL.ink, alpha: 0.88, spread: 0.05, seed: 16, grain: 0.3 });
  for (const dx of [140, 160, 180]) line(g, [[cx + dx - 6, 350], [cx + dx + 2, 402]], { w: 2.4, color: PAL.wood, alpha: 0.75, seed: dx });
  // the eave: a heavy edge and the round ends of the tiles
  const eave = [];
  for (let x = cx - 395; x <= cx + 395.1; x += 26) eave.push([x, eaveY(x) + 2]);
  stroke(g, eave, { w: 11, color: PAL.ink, alpha: 0.92, dry: 0.3, taper: [0.02, 0.02], tip: [0.5, 0.5], seed: 17, wobble: 0.4 });
  g.save();
  g.fillStyle = rgba(PAL.inkMist, 0.55);
  for (let x = cx - 376; x <= cx + 376; x += 21.5) {
    g.beginPath();
    g.arc(x, eaveY(x) + 2, 3.6, 0, TAU);
    g.fill();
  }
  g.restore();
  // the hips, heavy, ending in upturned horns
  for (const side of [-1, 1]) {
    const pts = [[PAV.x + side * 424, 372], [PAV.x + side * 410, 392]];
    for (let t = 0; t <= 1.001; t += 0.1) pts.push(hip(side, t));
    stroke(g, pts, { w: 13, color: PAL.ink, alpha: 0.94, dry: 0.3, taper: [0.12, 0.02], tip: [0.1, 0.8], seed: 18 + side, wobble: 0.5 });
  }
  // the top: a gourd of bronze
  solid(g, [[cx - 34, 228], [cx - 26, 212], [cx + 26, 212], [cx + 34, 228]], '#4a4640');
  stroke(g, [[cx - 36, 228], [cx - 26, 212], [cx + 26, 212], [cx + 36, 228]], { w: 4, alpha: 0.9, dry: 0.3, seed: 20 });
  solid(g, ellipsePoly(cx, 192, 23, 21, 18), BRONZE);
  wash(g, ellipsePoly(cx - 8, 196, 14, 16, 12), { color: PAL.ink, alpha: 0.4, spread: 0.1, seed: 21 });
  wash(g, ellipsePoly(cx + 7, 184, 7, 8, 10), { color: PAL.celadon, alpha: 0.5, spread: 0.2, seed: 22 });
  solid(g, ellipsePoly(cx, 164, 13, 12, 14), BRONZE);
  line(g, ellipsePoly(cx, 192, 23, 21, 18).concat([[cx + 23, 192]]), { w: 2.4, alpha: 0.85, seed: 23 });
  line(g, ellipsePoly(cx, 164, 13, 12, 14).concat([[cx + 13, 164]]), { w: 2.2, alpha: 0.85, seed: 24 });
  // weeds on the roof
  grass(g, cx - 150, 368, { n: 6, h: 34, seed: 3, color: PAL.mossDeep, alpha: 0.9 });
  grass(g, cx + 212, 408, { n: 5, h: 26, seed: 5, color: PAL.mossDeep, alpha: 0.9 });
  grass(g, cx - 36, 214, { n: 4, h: 20, seed: 7, color: PAL.mossDeep, alpha: 0.85 });
  dots(g, cx - 210, 420, { n: 26, rx: 110, ry: 14, color: PAL.mossDeep, alpha: [0.4, 0.8], seed: 6 });
  dots(g, cx + 60, 300, { n: 18, rx: 70, ry: 30, color: PAL.moss, alpha: [0.25, 0.6], seed: 7 });
  dots(g, cx + 280, 438, { n: 14, rx: 60, ry: 8, color: PAL.mossDeep, alpha: [0.4, 0.8], seed: 8 });
  // the frayed end of the rope the log used to hang from
  line(g, [[cx + 98, 500], [cx + 99, 530], [cx + 96, 548]], { w: 3, color: PAL.umber, alpha: 0.9, seed: 25 });
  for (const dx of [-5, 0, 5]) line(g, [[cx + 96, 546], [cx + 96 + dx, 560 + Math.abs(dx)]], { w: 1.4, color: PAL.umber, alpha: 0.8, seed: 26 + dx });
  void R;
}

function paintNear(g) {
  const R = rng(1010);
  // a wind-bent pine reaching in from the upper left, mostly bare
  stroke(g, [[-70, 150], [60, 128], [190, 150], [300, 120], [400, 132]], { w: 22, color: PAL.inkWarm, alpha: 0.95, dry: 0.45, taper: [0, 0.6], seed: 3 });
  stroke(g, [[110, 136], [170, 210], [250, 236]], { w: 10, color: PAL.inkWarm, alpha: 0.95, dry: 0.45, taper: [0, 0.6], seed: 4 });
  stroke(g, [[40, 130], [90, 70], [160, 50]], { w: 9, color: PAL.inkWarm, alpha: 0.95, dry: 0.45, taper: [0, 0.6], seed: 5 });
  for (const [x, y, r] of [[400, 126, 62], [300, 112, 66], [250, 236, 58], [160, 46, 60], [196, 142, 54]]) {
    blot(g, x, y, r * 0.85, { color: PAL.pine, alpha: 0.28, spread: 0.3, seed: x, squash: 0.65 });
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + (i / 14 - 0.5) * 3.0 + R.r(-0.1, 0.1) + 0.25;
      const len = r * R.r(0.7, 1.1);
      quickStroke(g, [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: 4.2, color: PAL.pine, alpha: R.r(0.75, 1), taper: [0.1, 0.7], tip: [0.8, 0.05] });
    }
  }
  // cloud at our feet
  mist(g, { x: 960, y: 1086, w: 2400, h: 120, seed: 4, alpha: 1, color: PAL.paperLight });
  mist(g, { x: 500, y: 1070, w: 900, h: 90, seed: 6, alpha: 0.9, color: PAL.paperLight });
  mist(g, { x: 1600, y: 1076, w: 900, h: 100, seed: 8, alpha: 0.9, color: PAL.paperLight });
  cloudLine(g, 560, 1050, 300, { seed: 13, n: 2, alpha: 0.4, color: PAL.inkMid });
  cloudLine(g, 1420, 1058, 380, { seed: 15, n: 3, alpha: 0.4, color: PAL.inkMid });
}

/** A piece of cloud, for the sprites that hide the stair and lie along the edge. */
function paintCloud(g, w, h, seed, o = {}) {
  const R = rng(seed * 71 + 5);
  const m = Math.min(w, h);
  for (let i = 0; i < (o.n ?? 26); i++) {
    // every breath of it stays inside the sprite, thickest in the middle
    const r = m * R.r(0.17, 0.27);
    const kx = R.r(1.2, 1.6);
    const ky = R.r(0.7, 0.95);
    const px = r * kx + (w - 2 * r * kx) * (R.f() + R.f()) * 0.5;
    const py = r * ky + (h - 2 * r * ky) * (R.f() + R.f()) * 0.5;
    const gr = g.createRadialGradient(px, py, 0, px, py, r);
    const a = o.alpha ?? 0.9;
    gr.addColorStop(0, rgba(PAL.paperLight, a));
    gr.addColorStop(0.55, rgba(PAL.paperLight, a * 0.6));
    gr.addColorStop(1, rgba(PAL.paperLight, 0));
    g.fillStyle = gr;
    g.save();
    g.translate(px, py);
    g.scale(kx, ky);
    g.translate(-px, -py);
    g.fillRect(px - r, py - r, r * 2, r * 2);
    g.restore();
  }
  if (o.lines) cloudLine(g, w * 0.5, h * 0.44, w * 0.42, { seed, n: 2, alpha: 0.3, color: PAL.inkMid });
}

// ------------------------------------------------------------------ the bell

function paintBell(g, w, h) {
  const c = w / 2;
  const prof = [[40, 38], [66, 46], [78, 66], [84, 120], [90, 170], [99, 206], [114, 229]]; // right side, from the crown to the lip
  const lip = [[114, 229], [86, 242], [57, 230], [29, 242], [0, 232], [-29, 242], [-57, 230], [-86, 242], [-114, 229]];
  const body = [...prof.map((p) => [c + p[0], p[1]]), ...lip.slice(1).map((p) => [c + p[0], p[1]]), ...prof.slice(0, -1).reverse().map((p) => [c - p[0], p[1]])];
  // the loop it hangs by
  const loop = [];
  for (let a = Math.PI; a <= TAU + 0.01; a += 0.3) loop.push([c + Math.cos(a) * 21, 30 + Math.sin(a) * 23]);
  stroke(g, loop, { w: 11, color: BRONZE, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 3, dry: 0.1 });
  line(g, loop.map((p) => [c + (p[0] - c) * 1.28, 30 + (p[1] - 30) * 1.25]), { w: 2.2, alpha: 0.85, seed: 4 });
  solid(g, body, BRONZE);
  g.save();
  g.beginPath();
  g.moveTo(body[0][0], body[0][1]);
  for (const p of body) g.lineTo(p[0], p[1]);
  g.closePath();
  g.clip();
  // the dark side, the lit side, verdigris running down from the bands, dust on the shoulders
  wash(g, [[c - 120, 30], [c - 40, 30], [c - 30, 250], [c - 120, 250]], { color: PAL.ink, alpha: 0.5, spread: 0.06, seed: 5, grain: 0.5 });
  wash(g, [[c + 36, 44], [c + 70, 60], [c + 78, 200], [c + 50, 226], [c + 44, 120]], { color: PAL.goldPale, alpha: 0.2, spread: 0.1, seed: 6, grain: 0.6 });
  const R = rng(77);
  for (let i = 0; i < 9; i++) {
    const x = c + R.r(-96, 96);
    const y0 = R.pick([70, 152, 152, 198]);
    stroke(g, [[x, y0], [x + R.r(-3, 3), y0 + R.r(14, 34)], [x + R.r(-4, 4), y0 + R.r(30, 70)]], { w: R.r(5, 12), color: PAL.celadon, alpha: R.r(0.25, 0.5), dry: 0.5, taper: [0, 0.7], seed: i + 7, core: 0 });
  }
  wash(g, [[c - 70, 40], [c + 70, 40], [c + 80, 60], [c - 80, 60]], { color: PAL.paperDark, alpha: 0.4, spread: 0.1, seed: 8, grain: 0.7 });
  wash(g, [[c - 114, 214], [c + 114, 214], [c + 114, 246], [c - 114, 246]], { color: PAL.ink, alpha: 0.3, spread: 0.05, seed: 9 });
  g.restore();
  // bands: each a pair of raised lines, sagging a little as lines round a bell do
  const band = (y, hw, o = {}) => line(g, [[c - hw, y - 3], [c - hw * 0.5, y + 1.5], [c, y + 3], [c + hw * 0.5, y + 1.5], [c + hw, y - 3]], { w: 2.4, alpha: 0.75, seed: y, jitter: 0.2, ...o });
  band(66, 78);
  band(73, 79, { color: PAL.celadon, alpha: 0.5, w: 1.6 });
  band(150, 88);
  band(157, 89, { color: PAL.celadon, alpha: 0.5, w: 1.6 });
  band(202, 98);
  // bosses, in two small fields either side of the face
  g.save();
  for (const side of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 3; k++) {
        const bx = c + side * (50 + k * 12);
        const by = 90 + r * 15 + k * 0.6;
        g.fillStyle = rgba(PAL.ink, 0.55);
        g.beginPath();
        g.arc(bx, by + 1, 4, 0, TAU);
        g.fill();
        g.fillStyle = rgba(side > 0 ? PAL.goldPale : PAL.celadon, 0.55);
        g.beginPath();
        g.arc(bx + 0.6, by - 0.4, 2.4, 0, TAU);
        g.fill();
      }
    }
  }
  g.restore();
  // where the log used to strike: a worn lotus (it does for a mouth)
  wash(g, ellipsePoly(c, 180, 15, 13, 14), { color: PAL.goldPale, alpha: 0.5, spread: 0.06, seed: 10, grain: 0.5 });
  line(g, ellipsePoly(c, 180, 15, 13, 14).concat([[c + 15, 180]]), { w: 2, alpha: 0.7, seed: 11 });
  wash(g, ellipsePoly(c, 181, 6, 5, 10), { color: PAL.ink, alpha: 0.6, spread: 0.05, seed: 12 });
  // contour: heavy on the dark side
  stroke(g, prof.map((p) => [c - p[0], p[1]]), { w: 5, dry: 0.35, alpha: 0.9, seed: 13, taper: [0.05, 0.05], tip: [0.7, 0.7] });
  stroke(g, prof.map((p) => [c + p[0], p[1]]), { w: 3, dry: 0.4, alpha: 0.8, seed: 14, taper: [0.05, 0.05], tip: [0.7, 0.7] });
  stroke(g, lip.map((p) => [c + p[0], p[1]]), { w: 4, dry: 0.3, alpha: 0.9, seed: 15, taper: [0.02, 0.02], tip: [0.9, 0.9] });
  line(g, [[c - 40, 38], [c, 35], [c + 40, 38]], { w: 2.4, alpha: 0.8, seed: 16 });
}

function makeBell(s) {
  const bell = s.spirit({
    name: 'bell',
    x: BELL.x,
    y: BELL.y,
    z: 700,
    w: 270,
    h: 250,
    ay: 0,
    stay: 3.5,
    voice: 'bell',
    eyes: { x: 135, y: 118, s: 1.7, gap: 30, color: PAL.goldPale, glint: PAL.ink },
    hit: { w: 236, h: 236, ay: 0, y: 14 },
    bubbleUp: 40,
    paint: paintBell,
    tick(dt) {
      // the hum, seen: the bronze trembles and swells
      this.swell = Math.max(0, this.swell - dt * this.calm);
      const k = this.swell;
      const breathe = 1 + 0.035 * k + Math.sin(s.t * 46) * 0.012 * k;
      this.sx *= breathe + Math.sin(s.t * 61) * 0.008 * k;
      this.sy *= breathe;
      this.baseRot = this.swing * Math.sin(this.swingT * 2.6) * Math.exp(-this.swingT * 0.45);
      this.swingT += dt;
      if (k > 0.25 && Math.random() < dt * 9 * k) s.burst('dust', this.x + (Math.random() - 0.5) * 170, this.y + 50 + Math.random() * 30, { n: 1, spread: 4, dir: [0, 70], color: PAL.paperShade, scale: 0.6 });
    },
  });
  bell.swell = 0;
  bell.calm = 0.5;
  bell.swing = 0;
  bell.swingT = 0;
  bell.onClick = async () => {
    // touched, it hums, faintly: this is its tone
    bell.wake(3);
    bell.swell = Math.max(bell.swell, 0.35);
    bell.calm = 0.5;
    s.sfx('hum', { level: 1, tone: 'jue', x: BELL.x });
    s.puff(BELL.x, BELL.cy - 70, 'jue', { r: 26, dur: 2, light: true });
    humRings(s, 1);
    const t = s.ting;
    if (t && !s.busy && !t.walking) {
      t.face(BELL.x);
      t.lookAt(BELL.x, BELL.cy);
      await s.wait(1.2);
      t.lookAt(null);
    }
  };
  s.f.bell = bell;

  // the log that used to strike it: one rope left
  const log = s.spirit({
    name: 'log',
    x: BELL.x + 162,
    y: 500,
    z: 705,
    w: 60,
    h: 236,
    ay: 0,
    stay: 3,
    mood: 'sad',
    voice: 'ladle',
    eyes: { x: 30, y: 108, s: 1.0, gap: 15, color: PAL.paperLight, glint: PAL.ink },
    hit: { w: 70, h: 200, ay: 0, y: 30 },
    paint(g, w, h) {
      line(g, [[30, 0], [31, 24], [30, 48]], { w: 3.4, color: PAL.umber, alpha: 0.95, seed: 1 });
      stroke(g, [[30, 44], [31, 130], [29, 222]], { w: 33, color: PAL.wood, alpha: 0.97, dry: 0.22, taper: [0, 0], tip: [1, 1], seed: 2, wobble: 0.3 });
      stroke(g, [[22, 50], [23, 130], [21, 216]], { w: 9, color: PAL.woodDark, alpha: 0.5, dry: 0.5, taper: [0, 0], tip: [1, 1], seed: 3, core: 0 });
      for (const y of [58, 204]) stroke(g, [[13, y], [30, y + 3], [47, y]], { w: 6, color: PAL.umber, alpha: 0.95, seed: y, taper: [0, 0], tip: [1, 1] });
      wash(g, ellipsePoly(30, 222, 16, 6, 10), { color: PAL.paperDark, alpha: 0.9, spread: 0.05, seed: 4 });
      line(g, ellipsePoly(30, 222, 9, 3, 8), { w: 1.2, alpha: 0.5, seed: 5 });
      line(g, [[14, 46], [13, 130], [14, 220]], { w: 2.4, alpha: 0.8, seed: 6 });
      line(g, [[46, 46], [47, 130], [46, 220]], { w: 1.8, alpha: 0.7, seed: 7 });
      // the other rope, snapped
      line(g, [[46, 204], [54, 190], [52, 172]], { w: 3, color: PAL.umber, alpha: 0.9, seed: 8 });
    },
    tick(dt) {
      this.swv += (-9 * this.sw - 0.7 * this.swv) * dt;
      this.sw += this.swv * dt;
      this.baseRot = this.sw;
    },
  });
  log.sw = 0.05;
  log.swv = 0;
  log.onClick = async () => {
    // it tries. It cannot reach.
    log.wake(3);
    log.swv += 1.5;
    s.sfx('creak', { x: log.x, dur: 0.9 });
    s.voice('ladle', 'sad', { x: log.x });
    await s.wait(0.5);
    s.sfx('tap', { x: log.x + 30 });
  };
  s.f.log = log;

  // wind bells at the two flying corners: the bowl's own empty and full tones
  s.f.chimes = [[-1, 'zhi'], [1, 'gong']].map(([side, tone]) => {
    const ch = s.sprite({
      name: 'chime' + (side < 0 ? 'L' : 'R'),
      x: PAV.x + side * 414,
      y: 388,
      z: 610,
      w: 48,
      h: 118,
      ay: 0,
      hit: { w: 76, h: 124, ay: 0 },
      paint(g, w, h) {
        line(g, [[24, 0], [24, 34]], { w: 1.8, color: PAL.inkSoft, alpha: 0.9, seed: 1 });
        const b = [[14, 36], [34, 36], [39, 62], [9, 62]];
        solid(g, b, BRONZE);
        wash(g, [[9, 62], [14, 36], [22, 36], [20, 62]], { color: PAL.ink, alpha: 0.4, spread: 0.05, seed: 2 });
        wash(g, [[27, 40], [33, 40], [36, 58], [30, 58]], { color: PAL.celadon, alpha: 0.5, spread: 0.1, seed: 3 });
        stroke(g, [[9, 62], [14, 36], [34, 36], [39, 62]], { w: 2.6, alpha: 0.9, seed: 4, step: 2 });
        line(g, [[8, 63], [40, 63]], { w: 2.4, alpha: 0.9, seed: 5 });
        line(g, [[24, 62], [24, 80]], { w: 1.4, color: PAL.inkSoft, alpha: 0.9, seed: 6 });
        // the slip of paper that catches the wind
        wash(g, [[17, 80], [31, 80], [32, 112], [18, 114]], { color: PAL.paperLight, alpha: 0.95, spread: 0.03, seed: 7 });
        line(g, [[17, 80], [31, 80], [32, 112], [18, 114], [17, 80]], { w: 1.2, alpha: 0.6, seed: 8 });
        wash(g, ellipsePoly(24.5, 100, 3.6, 3.6, 8), { color: PAL.cinnabar, alpha: 0.8, spread: 0.1, seed: 9 });
      },
    });
    ch.sw = 0;
    ch.swv = 0;
    ch.tone = tone;
    ch.update = (dt) => {
      ch.swv += (-22 * ch.sw - 1.1 * ch.swv + Math.sin(s.t * 0.7 + side) * 0.25) * dt;
      ch.sw += ch.swv * dt;
      ch.rot = ch.sw;
    };
    ch.sing = (soft) => {
      ch.swv += (soft ? 0.9 : 2.2) * (Math.random() < 0.5 ? -1 : 1);
      s.sfx('chime', { tone, x: ch.x, vel: soft ? 0.5 : 1 });
      s.puff(ch.x, ch.y + 30, tone, { r: soft ? 12 : 17, light: true });
    };
    ch.onClick = () => ch.sing(false);
    return ch;
  });
}

/** Rings in the air round the bell: the sympathy, seen. n: how many, and how far they go. */
function humRings(s, n, big = 1) {
  for (let i = 0; i < n * 2; i++) s.f.rings.push({ t0: s.t + i * 0.22, dur: 1.4 + n * 0.25, r1: (150 + n * 70) * big, w: 3 + n * 1.6 });
}

// ------------------------------------------------------------------ the lions

function paintMane(g, cx, cy, r, a0, a1, n, seed) {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const rr = 15 + ((i * 7) % 3) * 2;
    solid(g, ellipsePoly(x, y, rr, rr, 12), '#d5cdb9');
    wash(g, ellipsePoly(x, y, rr, rr, 12), { color: PAL.inkMid, alpha: 0.62, spread: 0.05, seed: seed + i, grain: 0.5, layers: 8 });
    curl(g, x, y, rr * 0.86, { seed: seed + i, dir: i % 2 ? 1 : -1, rot: a, alpha: 0.7, w: 2 });
  }
}

function stoneWash(g, poly, seed, a = 0.6) {
  solid(g, poly, '#d5cdb9');
  wash(g, poly, { color: PAL.inkMid, alpha: a, spread: 0.02, seed, grain: 0.55, layers: 10 });
}

function makeLions(s) {
  // ---- the sleeper: sprawled like a cat, chin over the edge of its pedestal
  const A = s.spirit({
    name: 'lionA',
    x: LION_A.x,
    y: LION_A.y,
    w: 320,
    h: 230,
    ax: 140 / 320,
    ay: 170 / 230,
    stay: 2.2,
    voice: 'lion',
    eyes: { x: 244, y: 128, s: 1.55, gap: 30 },
    hit: { poly: [[-110, 0], [-112, -90], [-40, -108], [60, -100], [150, -80], [156, 40], [70, 40], [60, 0]] },
    bubbleUp: 150,
    paint(g, w, h) {
      // tail: a plume like a flame
      const tail = [[58, 160], [34, 132], [20, 98], [28, 62], [44, 44], [42, 72], [56, 92], [50, 112], [70, 130], [76, 158]];
      stoneWash(g, tail, 3);
      curl(g, 38, 78, 15, { seed: 3, dir: -1, alpha: 0.65 });
      curl(g, 52, 118, 12, { seed: 4, rot: 2, alpha: 0.6 });
      stroke(g, [[58, 160], [34, 132], [20, 98], [28, 62], [44, 44]], { w: 4, dry: 0.4, alpha: 0.85, seed: 5 });
      // the body, long and slack
      const body = [[52, 166], [50, 128], [78, 92], [128, 78], [180, 84], [214, 104], [222, 150], [206, 170]];
      stoneWash(g, body, 6);
      stoneWash(g, ellipsePoly(94, 124, 54, 46, 16), 7, 0.5);
      wash(g, [[52, 166], [50, 128], [70, 104], [84, 150], [150, 162], [206, 170]], { color: PAL.ink, alpha: 0.28, spread: 0.08, seed: 8 });
      stroke(g, [[50, 150], [50, 126], [78, 90], [128, 76], [180, 82], [208, 96]], { w: 4.6, dry: 0.4, alpha: 0.85, seed: 9, taper: [0.1, 0.2] });
      line(g, [[70, 150], [96, 96], [130, 104]], { w: 2, alpha: 0.5, seed: 10 });
      // forepaws hanging over the edge
      for (const [x, s2] of [[214, 11], [244, 12]]) {
        const paw = [[x - 13, 160], [x + 13, 160], [x + 14, 198], [x + 4, 206], [x - 8, 204], [x - 14, 194]];
        stoneWash(g, paw, s2, 0.55);
        stroke(g, [[x - 13, 162], [x - 14, 194], [x - 8, 204], [x + 4, 206], [x + 14, 198], [x + 13, 164]], { w: 3, dry: 0.4, alpha: 0.8, seed: s2 + 2 });
        line(g, [[x - 4, 196], [x - 3, 204]], { w: 1.5, alpha: 0.6, seed: s2 + 3 });
        line(g, [[x + 5, 197], [x + 5, 205]], { w: 1.5, alpha: 0.6, seed: s2 + 4 });
      }
      // the head, heavy, and its mane of curls
      paintMane(g, 236, 128, 47, Math.PI * 0.72, Math.PI * 2.12, 9, 20);
      for (const [x, y, r] of [[204, 88, 0.3], [268, 84, -0.3]]) {
        stoneWash(g, ellipsePoly(x, y, 11, 14, 10, r), 30 + x, 0.7);
        line(g, ellipsePoly(x, y, 11, 14, 10, r).slice(4, 10), { w: 2, alpha: 0.7, seed: x });
      }
      const head = ellipsePoly(240, 134, 44, 40, 18);
      solid(g, head, '#ddd6c3');
      wash(g, head, { color: PAL.inkMid, alpha: 0.42, spread: 0.03, seed: 14, grain: 0.5, layers: 10 });
      wash(g, ellipsePoly(222, 150, 22, 18, 12), { color: PAL.ink, alpha: 0.2, spread: 0.15, seed: 15 });
      stroke(g, [[202, 150], [212, 168], [240, 176], [268, 168], [280, 148]], { w: 3.6, dry: 0.4, alpha: 0.8, seed: 16 });
      // the mouth: two soft curves, the way a cat smiles asleep
      line(g, [[218, 152], [224, 160], [233, 160], [240, 153], [247, 160], [256, 160], [262, 152]], { w: 2.4, alpha: 0.85, seed: 17 });
      // brows, bushy
      curl(g, 226, 110, 7, { seed: 18, dir: -1, turns: 0.9, w: 2 });
      curl(g, 258, 110, 7, { seed: 19, turns: 0.9, rot: Math.PI, w: 2 });
      // a bell on a ribbon, the kind lions wear
      line(g, [[196, 146], [200, 166], [210, 176]], { w: 3, color: PAL.sienna, alpha: 0.7, seed: 20 });
      wash(g, ellipsePoly(197, 172, 7, 7, 10), { color: BRONZE, alpha: 0.9, spread: 0.06, seed: 21 });
      // moss where the rain sits
      dots(g, 120, 82, { n: 22, rx: 56, ry: 8, color: PAL.mossDeep, seed: 3 });
      dots(g, 126, 80, { n: 10, rx: 44, ry: 5, color: PAL.moss, seed: 4 });
      dots(g, 240, 86, { n: 8, rx: 26, ry: 5, color: PAL.mossDeep, seed: 5 });
    },
    drawOver(ctx) {
      const t = s.t;
      // the hind paw, which kicks when it is tickled
      const kick = this.kick;
      const kx = 66 - Math.abs(Math.sin(t * 26)) * 16 * kick;
      const ky = 160 - Math.abs(Math.sin(t * 26)) * 9 * kick;
      quickBlob(ctx, [[kx - 22, ky], [kx - 8, ky - 10], [kx + 18, ky - 9], [kx + 26, ky + 2], [kx + 10, ky + 9], [kx - 14, ky + 8]], '#a9a294');
      ctx.strokeStyle = rgba(PAL.ink, 0.75);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx - 22, ky);
      ctx.quadraticCurveTo(kx - 6, ky - 13, kx + 18, ky - 9);
      ctx.quadraticCurveTo(kx + 29, ky + 1, kx + 12, ky + 9);
      ctx.stroke();
      // tongue, yawn, and the bubble a sleeper blows
      const y = this.yawn;
      if (y > 0.02) {
        ctx.fillStyle = PAL.inkWarm;
        ctx.beginPath();
        ctx.ellipse(240, 160 + 4 * y, 15 * y + 3, 15 * y, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = PAL.rouge;
        ctx.beginPath();
        ctx.ellipse(240, 166 + 9 * y, 9 * y, 6 * y, 0, 0, TAU);
        ctx.fill();
      }
      const tg = this.tongue;
      if (tg > 0.02) {
        ctx.fillStyle = PAL.rouge;
        ctx.strokeStyle = rgba(PAL.ink, 0.7);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(250, 159);
        ctx.quadraticCurveTo(252, 160 + 20 * tg, 258, 160 + 20 * tg);
        ctx.quadraticCurveTo(265, 160 + 18 * tg, 263, 158);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (!this.awake && y < 0.02) {
        const r = 5 + 8 * (0.5 + 0.5 * Math.sin(t * 1.25));
        ctx.strokeStyle = rgba(PAL.water, 0.9);
        ctx.fillStyle = rgba(PAL.waterPale, 0.5);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(266 + r * 0.7, 158 - r * 0.3, r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', 0.9);
        ctx.beginPath();
        ctx.arc(266 + r * 0.7, 158 - r * 0.3, r * 0.6, Math.PI * 1.1, Math.PI * 1.5);
        ctx.stroke();
      }
    },
    tick(dt) {
      this.kick = Math.max(0, this.kick - dt * 0.9);
      if (!this.awake) this.sy *= 1 + Math.sin(s.t * 1.25) * 0.012;
      this.snoreT -= dt;
      if (this.snoreT <= 0 && !this.awake && !s.f.drooling) {
        this.snoreT = 9 + Math.random() * 5;
        s.sfx('snore', { x: this.x, pitch: 0.8 });
      }
    },
  });
  A.kick = 0;
  A.tongue = 0;
  A.yawn = 0;
  A.snoreT = 3;
  A.onClick = async () => {
    if (s.f.drooling) {
      A.wobble(0.8);
      A.kick = 1;
      s.voice('lion', 'laugh', { x: A.x });
      return;
    }
    s.f.drooling = true;
    // tickled: it laughs in its sleep, a hind leg goes like a dog's, and out comes the tongue
    A.wobble(1.2);
    A.bounce(0.7);
    A.kick = 1.6;
    s.voice('lion', 'laugh', { x: A.x });
    await s.tween(A, { tongue: 1 }, 0.3, ease.out);
    const full = s.f.basin >= 0.95;
    s.tween(s.f, { drool: 1 }, 0.55, ease.in);
    await s.wait(0.5);
    s.sfx(full ? 'drip' : 'fill', { x: BASIN.x, dur: 1.5 });
    A.kick = Math.max(A.kick, 0.9);
    if (full) {
      // it is full already: it runs over
      for (let i = 0; i < 3; i++) {
        s.burst('drop', BASIN.x - 24, BASIN.y - 34, { n: 4, spread: 16, scale: 0.8 });
        await s.wait(0.3);
      }
    } else {
      s.voice('lion', 'happy', { x: A.x });
      await s.tween(s.f, { basin: 1 }, 1.5, ease.io);
    }
    s.tween(s.f, { drool: 2 }, 0.45, ease.in).then(() => (s.f.drool = 0));
    await s.tween(A, { tongue: 0 }, 0.4, ease.io);
    if (!A.awake) s.sfx('snore', { x: A.x, pitch: 0.8 });
    s.f.drooling = false;
  };
  s.f.lionA = A;

  // the thread of drool, and the stone bowl it falls into
  s.actor({
    name: 'drool',
    z: BASIN.y + 1,
    draw(ctx) {
      const d = s.f.drool;
      if (d <= 0.01) return;
      const x0 = LION_A.x + 120 + A._w * 6;
      const y0 = LION_A.y - 2;
      const y1 = BASIN.y - 28;
      const head = Math.min(1, d);
      const tail = Math.max(0, d - 1);
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const u = tail + ((head - tail) * i) / 8;
        pts.push([x0 + Math.sin(s.t * 5 + u * 4) * 2.4 * u + u * 6, y0 + (y1 - y0) * u, 0.7 + 0.5 * Math.sin(u * 9 - s.t * 12) * 0.5]);
      }
      quickStroke(ctx, pts, { w: 6.5, color: PAL.waterPale, alpha: 0.95, taper: [0.05, 0.1], tip: [0.6, 0.9] });
      quickStroke(ctx, pts, { w: 2, color: '#ffffff', alpha: 0.9, taper: [0.05, 0.1], tip: [0.6, 0.9] });
    },
  });
  const basin = s.sprite({
    name: 'basin',
    x: BASIN.x,
    y: BASIN.y,
    w: 156,
    h: 76,
    hit: { w: 170, h: 96, ay: 0.9 },
    paint(g, w, h) {
      const cx = w / 2;
      const body = [[10, 24], [22, 62], [44, 72], [112, 72], [134, 62], [146, 24]];
      stoneWash(g, body, 3, 0.7);
      wash(g, [[10, 24], [22, 62], [44, 72], [60, 72], [46, 30]], { color: PAL.ink, alpha: 0.3, spread: 0.08, seed: 4 });
      solid(g, ellipsePoly(cx, 24, 68, 14, 18), '#e2dbc8');
      wash(g, ellipsePoly(cx, 24, 68, 14, 18), { color: PAL.inkPale, alpha: 0.35, spread: 0.02, seed: 5 });
      wash(g, ellipsePoly(cx, 26, 54, 9.5, 16), { color: PAL.inkSoft, alpha: 0.8, spread: 0.03, seed: 6 });
      stroke(g, [[9, 24], [21, 62], [44, 73], [112, 73], [135, 62], [147, 24]], { w: 4.4, dry: 0.4, alpha: 0.85, seed: 7 });
      const rim = ellipsePoly(cx, 24, 68, 14, 22);
      line(g, rim.concat([rim[0]]), { w: 2.4, alpha: 0.75, seed: 8 });
      // worn petals round its side
      for (const x of [40, 64, 92, 116]) line(g, [[x - 10, 44], [x, 62], [x + 10, 44]], { w: 1.6, alpha: 0.45, seed: x });
      dots(g, 40, 66, { n: 10, rx: 26, ry: 5, color: PAL.mossDeep, seed: 2 });
      dots(g, 126, 50, { n: 6, rx: 10, ry: 10, color: PAL.moss, seed: 3 });
    },
    drawOver(ctx) {
      const lv = s.f.basin;
      if (lv <= 0.01) return;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(78, 26, 54, 9.5, 0, 0, TAU);
      ctx.clip();
      const yy = 34 - 8 * lv;
      ctx.fillStyle = rgba(PAL.water, 0.94);
      ctx.beginPath();
      ctx.ellipse(78, yy, 50 + 4 * lv, 8.5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.8);
      ctx.lineWidth = 1.5;
      if (s.f.drool > 0.5) {
        for (let i = 0; i < 2; i++) {
          const k = (s.t * 1.1 + i * 0.5) % 1;
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.ellipse(58, yy, 6 + k * 34, 1.5 + k * 5.5, 0, 0, TAU);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.ellipse(70, yy + 1, 24, 3, 0, Math.PI * 1.05, Math.PI * 1.7);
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
      if (t.has('water')) {
        // back it goes, through the chip, half at a time
        await t.pourAt(BASIN.x + 14, BASIN.y - 36);
        s.f.basin = Math.min(1, s.f.basin + 0.5);
      } else if (s.f.basin < 0.95) {
        t.lookAt(BASIN.x, BASIN.y - 30);
        await t.emote('sad');
        t.lookAt(null);
        await s.think(t, ['drop', 'q']);
      } else {
        await t.scoop(2);
        s.f.basin = 0;
        await t.emote('yes');
      }
    });
  };

  // ---- the other one: sitting up, a paw on its ball. Gruff. Then not.
  const B = s.spirit({
    name: 'lionB',
    x: LION_B.x,
    y: LION_B.y,
    w: 270,
    h: 280,
    ax: 140 / 270,
    ay: 260 / 280,
    sleepy: false,
    mood: 'grumpy',
    voice: 'lion',
    eyes: { x: 104, y: 86, s: 1.6, gap: 31 },
    hit: { poly: [[-66, 0], [-100, -150], [-92, -230], [-10, -250], [70, -200], [110, -90], [96, 0]] },
    bubbleUp: 260,
    paint(g, w, h) {
      // tail
      const tail = [[212, 250], [236, 214], [244, 170], [232, 132], [214, 116], [220, 150], [204, 168], [214, 196], [196, 224], [190, 250]];
      stoneWash(g, tail, 3);
      curl(g, 226, 150, 15, { seed: 3, alpha: 0.65 });
      curl(g, 214, 206, 12, { seed: 4, rot: 1, dir: -1, alpha: 0.6 });
      stroke(g, [[214, 116], [232, 132], [244, 170], [236, 214], [214, 252]], { w: 3.4, dry: 0.4, alpha: 0.8, seed: 5 });
      // haunch and chest
      stoneWash(g, ellipsePoly(170, 214, 58, 48, 16), 6);
      const chest = [[96, 260], [88, 180], [100, 132], [150, 118], [196, 150], [214, 214], [206, 260]];
      stoneWash(g, chest, 7);
      wash(g, [[96, 260], [88, 180], [100, 132], [124, 140], [118, 200], [134, 260]], { color: PAL.ink, alpha: 0.26, spread: 0.08, seed: 8 });
      stroke(g, [[150, 118], [196, 150], [216, 214], [208, 258]], { w: 3.2, dry: 0.4, alpha: 0.75, seed: 9 });
      line(g, [[150, 190], [176, 174], [204, 190]], { w: 2, alpha: 0.5, seed: 10 });
      // the far foreleg, straight as a post
      const leg = [[92, 176], [118, 180], [116, 252], [124, 260], [84, 260], [90, 250]];
      stoneWash(g, leg, 11, 0.66);
      stroke(g, [[92, 178], [90, 250], [84, 260], [124, 261]], { w: 4, dry: 0.4, alpha: 0.85, seed: 12 });
      line(g, [[96, 254], [97, 260]], { w: 1.5, alpha: 0.6, seed: 13 });
      line(g, [[106, 254], [107, 260]], { w: 1.5, alpha: 0.6, seed: 14 });
      // the near one, lifted, the paw resting on its ball
      const arm = [[124, 150], [146, 170], [96, 204], [64, 212], [50, 202], [58, 190], [88, 178]];
      stoneWash(g, arm, 15, 0.5);
      stroke(g, [[124, 150], [88, 178], [58, 190], [50, 202], [64, 212], [96, 204], [146, 170]], { w: 3.2, dry: 0.4, alpha: 0.8, seed: 16 });
      line(g, [[58, 196], [62, 208]], { w: 1.5, alpha: 0.6, seed: 17 });
      line(g, [[68, 194], [72, 207]], { w: 1.5, alpha: 0.6, seed: 18 });
      // head and mane
      paintMane(g, 116, 86, 49, -Math.PI * 0.62, Math.PI * 0.62, 9, 40);
      for (const [x, y, r] of [[76, 42, 0.3], [140, 38, -0.3]]) {
        stoneWash(g, ellipsePoly(x, y, 11, 14, 10, r), 50 + x, 0.7);
        line(g, ellipsePoly(x, y, 11, 14, 10, r).slice(4, 10), { w: 2, alpha: 0.7, seed: x });
      }
      const head = ellipsePoly(106, 90, 46, 43, 18);
      solid(g, head, '#ddd6c3');
      wash(g, head, { color: PAL.inkMid, alpha: 0.42, spread: 0.03, seed: 19, grain: 0.5, layers: 10 });
      wash(g, ellipsePoly(84, 104, 22, 20, 12), { color: PAL.ink, alpha: 0.2, spread: 0.15, seed: 20 });
      stroke(g, [[64, 104], [72, 124], [104, 134], [134, 126], [148, 106]], { w: 3.6, dry: 0.4, alpha: 0.8, seed: 21 });
      stroke(g, [[62, 88], [70, 62], [92, 48]], { w: 3, dry: 0.5, alpha: 0.7, seed: 22 });
      line(g, [[80, 112], [87, 120], [96, 120], [104, 113], [112, 120], [121, 120], [128, 112]], { w: 2.4, alpha: 0.85, seed: 23 });
      curl(g, 88, 66, 7, { seed: 24, dir: -1, turns: 0.9, w: 2 });
      curl(g, 122, 66, 7, { seed: 25, turns: 0.9, rot: Math.PI, w: 2 });
      // its ribbon and bell
      stroke(g, [[84, 134], [108, 144], [136, 136]], { w: 5, color: PAL.sienna, alpha: 0.7, dry: 0.4, seed: 26 });
      wash(g, ellipsePoly(108, 151, 8, 8, 10), { color: BRONZE, alpha: 0.95, spread: 0.06, seed: 27 });
      line(g, [[104, 153], [112, 153]], { w: 1.4, color: PAL.goldPale, alpha: 0.8, seed: 28 });
      dots(g, 130, 44, { n: 12, rx: 40, ry: 6, color: PAL.mossDeep, seed: 6 });
      dots(g, 180, 172, { n: 12, rx: 30, ry: 6, color: PAL.mossDeep, seed: 7 });
    },
    drawOver(ctx) {
      const y = this.yawn;
      if (y > 0.02) {
        ctx.fillStyle = PAL.inkWarm;
        ctx.beginPath();
        ctx.ellipse(104, 120 + 4 * y, 15 * y + 3, 15 * y, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = PAL.rouge;
        ctx.beginPath();
        ctx.ellipse(104, 126 + 9 * y, 9 * y, 6 * y, 0, 0, TAU);
        ctx.fill();
      }
    },
  });
  B.yawn = 0;
  const ball = s.sprite({
    name: 'ball',
    x: LION_B.x - 80,
    y: LION_B.y,
    z: LION_B.y + 2,
    w: 64,
    h: 64,
    hit: { r: 40, y: -30 },
    paint(g, w, h) {
      const c = 32;
      solid(g, ellipsePoly(c, c, 28, 28, 20), '#ddd6c3');
      wash(g, ellipsePoly(c, c, 28, 28, 20), { color: PAL.inkMid, alpha: 0.4, spread: 0.02, seed: 3, grain: 0.5 });
      wash(g, ellipsePoly(c - 8, c + 9, 16, 15, 12), { color: PAL.ink, alpha: 0.25, spread: 0.2, seed: 4 });
      // ribbons carved across it, and the holes between
      for (const r of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
        const pts = [];
        for (let a = -1.2; a <= 1.21; a += 0.3) pts.push([c + Math.cos(r) * Math.sin(a) * 28 - Math.sin(r) * Math.cos(a) * 9, c + Math.sin(r) * Math.sin(a) * 28 + Math.cos(r) * Math.cos(a) * 9]);
        line(g, pts, { w: 2.6, color: PAL.sienna, alpha: 0.6, seed: r * 5 + 1 });
      }
      for (const [x, y] of [[22, 20], [42, 22], [32, 40], [18, 38], [46, 40]]) wash(g, ellipsePoly(x, y, 3.4, 3.4, 8), { color: PAL.ink, alpha: 0.7, spread: 0.1, seed: x });
      const rim = ellipsePoly(c, c, 28, 28, 22);
      stroke(g, rim.concat([rim[0]]), { w: 3, dry: 0.3, alpha: 0.85, seed: 5, taper: [0.02, 0.02], tip: [1, 1] });
    },
  });
  ball.home = { x: ball.x, y: ball.y };
  const growl = async () => {
    // gruff: this is MY ball
    B.mood = 'grumpy';
    B.bounce(0.6);
    B.wobble(0.6);
    s.voice('lion', 'grumpy', { x: B.x });
    await s.tween(ball, { x: ball.home.x + 14 }, 0.16, ease.out);
    await s.wait(0.5);
    await s.tween(ball, { x: ball.home.x }, 0.3, ease.io);
  };
  const play = async () => {
    if (s.f.playing) return;
    s.f.playing = true;
    // the ball jumps out from under the paw. Three heartbeats of dignity. Then it is a kitten.
    s.sfx('pop', { x: ball.x });
    B.mood = 'surprised';
    const hx = LION_B.x - 34;
    const hy = LION_B.y - 258;
    const toss = async (x0, y0, x1, y1, h, dur) => {
      await s.run(dur, (k) => {
        ball.x = x0 + (x1 - x0) * k;
        ball.y = y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * h;
        ball.rot = k * TAU * (x1 > x0 ? 1 : -1);
      });
    };
    await toss(ball.home.x, ball.home.y, hx, hy + 6, 90, 0.5);
    B.lookAt(hx, hy - 200);
    for (let i = 0; i < 3; i++) {
      // heading it, higher each time
      B.bounce(1.1);
      B.mood = 'happy';
      s.voice('lion', i === 2 ? 'laugh' : 'happy', { x: B.x });
      s.sfx('tok', { x: B.x });
      await toss(hx, hy + 6, hx + (i - 1) * 8, hy + 6, 90 + i * 60, 0.5 + i * 0.12);
    }
    // it stays up there a moment, on its head, between the ears
    B.bounce(0.6);
    s.sfx('tok', { x: B.x });
    await s.wait(0.7);
    B.wobble(1.5);
    s.sfx('roll', { x: B.x, dur: 0.7 });
    // down the back, round the tail, and home under the paw
    await toss(hx, hy + 6, LION_B.x + 96, LION_B.y - 120, 30, 0.4);
    await toss(LION_B.x + 96, LION_B.y - 120, ball.home.x, ball.home.y, 150, 0.55);
    ball.rot = 0;
    B.lookAt(null);
    B.bounce(0.8);
    s.voice('lion', 'yes', { x: B.x });
    await s.wait(1.6);
    B.mood = s.f.open ? 'calm' : 'grumpy';
    s.f.playing = false;
  };
  B.onClick = async () => {
    if (s.f.playing) return;
    if (!s.f.growled) {
      s.f.growled = true;
      await growl();
    } else await play();
  };
  ball.onClick = () => play();
  s.f.lionB = B;
}

// ------------------------------------------------------------------ smaller company

function makeToys(s) {
  // the azalea in the crack: the one thing up here that is thirsty
  const az = s.spirit({
    name: 'azalea',
    x: AZALEA.x,
    y: AZALEA.y,
    w: 120,
    h: 120,
    stay: 3,
    voice: 'mushroom',
    eyes: { x: 74, y: 44, s: 0.85, gap: 15 },
    hit: { w: 120, h: 110, ay: 1 },
    bubbleUp: 120,
    paint(g, w, h) {
      // a woody little stem, a few leaves, one bud
      stroke(g, [[58, 118], [54, 96], [62, 74], [72, 56]], { w: 5, color: PAL.umber, alpha: 0.95, dry: 0.3, taper: [0, 0.4], seed: 3 });
      stroke(g, [[55, 98], [38, 84], [28, 70]], { w: 3.4, color: PAL.umber, alpha: 0.95, dry: 0.3, taper: [0, 0.4], seed: 4 });
      for (const [x, y, r, l] of [[60, 80, -2.4, 22], [64, 74, -0.5, 20], [30, 72, -2.2, 18], [34, 76, -0.9, 18], [28, 68, -1.5, 20], [70, 60, -2.7, 18], [74, 58, -0.2, 18]]) {
        quickStroke(g, [[x, y], [x + Math.cos(r) * l * 0.5, y + Math.sin(r) * l * 0.5 - 2], [x + Math.cos(r) * l, y + Math.sin(r) * l]], { w: 8, color: PAL.mossDeep, alpha: 0.95, taper: [0.3, 0.5], tip: [0.3, 0.05] });
      }
      // the bud, where its face is
      wash(g, ellipsePoly(74, 44, 15, 16, 12), { color: PAL.rouge, alpha: 0.9, spread: 0.05, seed: 5, grain: 0.2 });
      wash(g, ellipsePoly(70, 50, 9, 8, 10), { color: PAL.cinnabar, alpha: 0.25, spread: 0.2, seed: 6 });
      line(g, [[60, 46], [64, 58], [74, 61], [84, 58], [88, 46]], { w: 2, color: PAL.mossDeep, alpha: 0.9, seed: 7 });
    },
    drawUnder(ctx) {
      // petals open round the bud when it has drunk
      const b = this.bloom;
      if (b > 0.01) {
        const k = Math.min(1, b);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - Math.PI / 2 + 0.2;
          ctx.fillStyle = i % 2 ? PAL.rouge : mix(PAL.rouge, PAL.paperLight, 0.25);
          ctx.beginPath();
          ctx.ellipse(74 + Math.cos(a) * 17 * k, 44 + Math.sin(a) * 17 * k, 15 * k, 10.5 * k, a, 0, TAU);
          ctx.fill();
        }
      }
      if (b > 1.01) {
        const k = Math.min(1, b - 1);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.5;
          ctx.fillStyle = i % 2 ? PAL.rouge : mix(PAL.rouge, PAL.paperLight, 0.25);
          ctx.beginPath();
          ctx.ellipse(27 + Math.cos(a) * 9 * k, 62 + Math.sin(a) * 9 * k, 9 * k, 6 * k, a, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = PAL.gamboge;
        ctx.beginPath();
        ctx.arc(27, 62, 3.4 * k, 0, TAU);
        ctx.fill();
      }
    },
    tick() {
      // it droops until it is watered
      this.baseRot = 0.42 * (1 - Math.min(1, this.bloom));
    },
  });
  az.bloom = 0;
  az.onClick = async () => {
    const t = s.ting;
    if (!t.has('water')) {
      az.wake(3);
      az.wobble(0.5);
      s.voice('mushroom', az.bloom > 0 ? 'happy' : 'sad', { x: az.x });
      if (az.bloom < 1) await s.think(az, ['drop']);
      return;
    }
    if (!(await s.approach('pavR'))) return;
    await s.cut(async () => {
      // half the bowl, out through the chip
      await t.pourAt(AZALEA.x - 6, AZALEA.y - 40);
      s.burst('drop', AZALEA.x, AZALEA.y - 30, { n: 8, spread: 20 });
      az.wake(5);
      az.mood = 'happy';
      az.bounce(1);
      s.voice('mushroom', 'happy', { x: az.x });
      s.sfx('chime', { tone: 'jue', x: az.x, vel: 0.4, octave: 1 });
      await s.tween(az, { bloom: Math.min(2, Math.floor(az.bloom + 1.001)) }, 0.9, ease.back);
      if (t.has('water')) {
        // and the bowl hears itself: half full, it has a new voice
        t.lookAt(t.x + t.dir * 20, t.y - 160);
        await s.wait(0.25);
        t.lookAt(null);
        await t.emote('yes');
      }
    });
  };
  s.f.azalea = az;

  // the incense burner: nothing has burned in it for a hundred years. It still has ash up its nose.
  const cs = s.spirit({
    name: 'censer',
    x: 304,
    y: 902,
    w: 140,
    h: 150,
    stay: 3,
    voice: 'stove',
    eyes: { x: 70, y: 92, s: 1.2, gap: 26, color: PAL.goldPale, glint: PAL.ink },
    hit: { w: 126, h: 130, ay: 1 },
    paint(g, w, h) {
      const cx = 70;
      // three legs
      for (const [x, dx] of [[40, -6], [70, 0], [100, 6]]) stroke(g, [[x, 112], [x + dx * 0.5, 132], [x + dx, 148]], { w: 12, color: BRONZE, alpha: 1, taper: [0, 0.2], tip: [1, 0.6], seed: x, dry: 0.15 });
      const belly = [[24, 70], [116, 70], [112, 100], [92, 120], [48, 120], [28, 100]];
      solid(g, belly, BRONZE);
      wash(g, [[24, 70], [50, 70], [56, 120], [48, 120], [28, 100]], { color: PAL.ink, alpha: 0.45, spread: 0.06, seed: 3 });
      wash(g, [[92, 76], [108, 76], [106, 98], [94, 112]], { color: PAL.celadon, alpha: 0.5, spread: 0.1, seed: 4, grain: 0.5 });
      // rim and handles
      solid(g, [[18, 60], [122, 60], [120, 72], [20, 72]], BRONZE);
      for (const side of [-1, 1]) stroke(g, [[cx + side * 46, 62], [cx + side * 58, 44], [cx + side * 50, 30], [cx + side * 40, 44]], { w: 6, color: BRONZE, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 5 + side });
      // the lid: a little hill with holes
      const lid = [[30, 60], [40, 40], [58, 28], [70, 24], [82, 28], [100, 40], [110, 60]];
      solid(g, lid, BRONZE);
      wash(g, [[30, 60], [40, 40], [58, 28], [60, 60]], { color: PAL.ink, alpha: 0.4, spread: 0.06, seed: 7 });
      solid(g, ellipsePoly(cx, 20, 8, 8, 12), BRONZE);
      for (const [x, y] of [[54, 44], [70, 38], [86, 44], [62, 52], [78, 52]]) wash(g, ellipsePoly(x, y, 3.6, 2.8, 8), { color: PAL.ink, alpha: 0.85, spread: 0.08, seed: x + y });
      stroke(g, [[24, 72], [28, 100], [48, 121], [92, 121], [112, 100], [116, 72]], { w: 3.6, dry: 0.3, alpha: 0.9, seed: 8 });
      stroke(g, [[18, 60], [122, 60]], { w: 3, alpha: 0.85, seed: 9 });
      line(g, [[20, 72], [120, 72]], { w: 2, alpha: 0.8, seed: 10 });
      line(g, lid, { w: 2.6, alpha: 0.85, seed: 11 });
      line(g, [[30, 84], [50, 80], [70, 79], [90, 80], [110, 84]], { w: 1.6, color: PAL.celadon, alpha: 0.6, seed: 12 });
      dots(g, 70, 30, { n: 8, rx: 30, ry: 6, color: PAL.paperDark, alpha: [0.3, 0.7], seed: 3 });
    },
  });
  cs.onClick = async () => {
    if (cs._busy) return;
    cs._busy = true;
    const was = cs.awake;
    cs.wake(4);
    cs.mood = 'surprised';
    // ah... ah...
    await s.tween(cs, { _q: 0.12 }, 0.5, ease.out);
    s.sfx('sneeze', { kind: 'stove', x: cs.x });
    await s.wait(was ? 0.35 : 0.5);
    cs.bounce(1.6);
    s.burst('smoke', cs.x, cs.y - 128, { n: 9, spread: 14, dir: [0, -50] });
    s.burst('dust', cs.x, cs.y - 120, { n: 12, spread: 12, dir: [0, -120], color: PAL.inkMist });
    await s.wait(0.8);
    cs.mood = 'calm';
    cs._busy = false;
  };

  // the little beasts that sit in a row down the ridge of every roof
  const beasts = [0.2, 0.34, 0.48].map((t, i) => {
    const [x, y] = hip(1, t);
    const b = s.spirit({
      name: 'beast' + i,
      x: x + 2,
      y: y - 3,
      z: 612 + i,
      w: 40,
      h: 40,
      rot: 0.32 - t * 0.5,
      stay: 2.5,
      voice: 'pebble',
      eyes: { x: 20, y: 18, s: 0.62, gap: 14, color: PAL.paperLight, glint: PAL.ink },
      hit: { w: 64, h: 66, ay: 0.9 },
      paint(g, w, h) {
        const body = [[8, 38], [7, 22], [13, 9], [22, 6 - i * 1.5], [30, 10], [33, 24], [32, 38]];
        solid(g, body, '#3f3b36');
        wash(g, body, { color: PAL.ink, alpha: 0.5, spread: 0.05, seed: i + 3 });
        // each has its own crest
        if (i === 0) for (const dx of [-5, 0, 5]) line(g, [[20 + dx, 8], [20 + dx * 1.6, 0]], { w: 2.2, alpha: 0.9, seed: dx });
        else if (i === 1) line(g, [[12, 10], [6, 2], [14, 5], [22, 4], [30, 5], [36, 1], [30, 10]], { w: 2.2, alpha: 0.9, seed: 2 });
        else curl(g, 22, 3, 5, { w: 2.2, alpha: 0.9, seed: 3 });
        line(g, [[9, 30], [2, 34], [8, 37]], { w: 2, alpha: 0.8, seed: 4 });
      },
    });
    return b;
  });
  beasts.forEach((b, i) => {
    b.onClick = async () => {
      // one wakes, and passes it on down the row
      for (let k = 0; k < beasts.length; k++) {
        const j = (i + k) % beasts.length;
        beasts[j].wake(2.4);
        beasts[j].bounce(1.3);
        s.voice('pebble', 'chat', { x: beasts[j].x, pitch: 1 + j * 0.2 });
        await s.wait(0.16);
      }
    };
  });
  s.f.beasts = beasts;

  // a far peak, an island in the cloud. It has seen a great many dusks.
  s.spirit({
    name: 'peak',
    x: 318,
    y: 600,
    z: 1,
    w: 220,
    h: 240,
    stay: 5,
    voice: 'stone',
    eyes: { x: 110, y: 104, s: 1.5, gap: 34, color: PAL.ink },
    hit: { w: 230, h: 200, ay: 1 },
    bubbleUp: 250,
  });
}

class Cloud extends Sprite {
  constructor(s, o) {
    super({ res: 1, ax: 0.5, ay: 0.5, z: 500, ...o, paint: (g, w, h) => paintCloud(g, w, h, o.seed, o) });
    this.s = s;
    this.hx = o.x;
    this.hy = o.y;
    this.hit = null;
    this.shiver = 0;
    const dx = this.hx - BELL.x;
    const dy = this.hy - BELL.cy;
    this.dist = Math.hypot(dx, dy);
    this.dir = [dx / this.dist, dy / this.dist];
  }
  update(dt) {
    const s = this.s;
    this.shiver = Math.max(0, this.shiver - dt * 1.2);
    // when the bell sounds a ring of clear air goes out from it, and takes the cloud along
    const k = this.stay ? 0 : clamp((s.f.part * 2600 - this.dist + 200) / 1100);
    const e = k * k;
    const t = s.t;
    this.x = this.hx + this.dir[0] * 760 * e + Math.sin(t * 0.23 + this.seed) * 10 + Math.sin(t * 31 + this.seed) * 5 * this.shiver;
    this.y = this.hy + this.dir[1] * 520 * e + Math.sin(t * 0.31 + this.seed * 2) * 5;
    this.alpha = (this.a0 ?? 1) * (1 - clamp(k * 1.25));
    this.sx = this.sy = 1 + e * 0.5;
    if (this.alpha <= 0.003 && k >= 0.8) this.dead = true;
  }
}

function makeClouds(s) {
  // the bank that hides the stair, the crag and the Circle
  const bank = [
    [1810, 730, 580, 250, 3, 1],
    [1910, 800, 420, 240, 13],
    [1740, 640, 600, 300, 4],
    [1890, 590, 560, 320, 5],
    [1700, 520, 640, 320, 6, 1],
    [1860, 420, 600, 320, 7],
    [1660, 370, 640, 320, 8],
    [1840, 250, 640, 340, 9, 1],
    [1640, 200, 640, 340, 10],
    [1780, 80, 700, 300, 11],
    [1500, 100, 520, 260, 12],
    [1930, 150, 520, 420, 14],
  ];
  s.f.clouds = bank.map(([x, y, w, h, seed, lines]) => s.add(new Cloud(s, { x, y, w, h, seed, lines: !!lines, n: 44 })));
  // the cloud Ting comes up out of, at the broken edge
  s.add(new Cloud(s, { x: 96, y: 1030, w: 520, h: 300, seed: 21, z: 2000, stay: true, n: 40, lines: true }));
  s.add(new Cloud(s, { x: 10, y: 900, w: 340, h: 280, seed: 22, z: 2001, stay: true, a0: 0.9 }));
  // touching the cloud on the stair: it shivers and closes again
  s.actor({
    name: 'bank',
    x: 1760,
    y: 420,
    z: 480,
    hit: { w: 420, h: 600 },
    onClick: (sc, a, p) => {
      for (const c of s.f.clouds) c.shiver = 1;
      s.sfx('whoosh', { x: p.x, dur: 0.8 });
      s.ripple(p.x, p.y, { r0: 10, r1: 90, dur: 0.9, color: PAL.paperLight, width: 5 });
    },
  });
}

// ------------------------------------------------------------------ the dragon's hook

/**
 * LEAD: THE DRAGON IS HERE, AND ONLY HERE.
 *
 * The little water dragon from the falls carries Ting up through the mist, lands with it, stays by the broken edge, and
 * will not go further up. src/cast/dragon.js is another helper's and may change, so the scene never depends on it:
 * it is imported here, at run time, and if the import or anything in it fails, addDragon() gives null and Ting simply
 * rises out of the cloud by itself (enter() has both arrivals). Add &nodragon to the address to see that one.
 *
 * What the scene asks of the object this returns:
 *   async arrive()     the whole arrival: bring Ting up out of the cloud at the left and set it down on its feet at EDGE
 *                      (walk node 'edge'), then settle near DRAGON_REST.
 *   async refuse()     Ting has stopped at the foot of the open stair and looks back: the dragon shivers, will not
 *                      follow, and thinks of a perfect ring. Awaited before Ting climbs.
 *   startle()          the bell has sounded.
 */
async function addDragon(s) {
  if (s.game.params.has('nodragon')) return null;
  try {
    const { Dragon } = await import('../cast/dragon.js');
    const dr = s.add(new Dragon({ x: -60, y: 1400, s: 0.78, dir: 1, z: 1500 }));
    dr.onClick = async () => {
      if (dr._busy || dr.moving) return;
      dr._busy = true;
      await dr.happy(s);
      dr._busy = false;
    };
    return {
      actor: dr,
      async arrive() {
        const t = s.ting;
        dr.place(-60, 1380, 1);
        dr.carry(t);
        s.sfx('whoosh', { x: 80, dur: 1.8 });
        await dr.flyPath(s, [[20, 1200], [70, 1040], [150, 900], [290, 800]], { dur: 2.4 });
        dr.release();
        await t.hopTo(EDGE.x, EDGE.y, { h: 70, dur: 0.5, node: 'edge' });
        // it is pleased with itself, and then it stays where the cloud is, down by the broken edge.
        // (Not awaited: the bowl need not stand and watch.)
        dr._busy = true;
        this.settled = (async () => {
          await dr.happy(s);
          dr.z = 2100; // in front of the cloud it lies in
          await dr.flyTo(s, DRAGON_REST.x + 40, DRAGON_REST.y - 90, { dur: 0.9 });
          await dr.coil(s, { x: DRAGON_REST.x, y: DRAGON_REST.y });
          dr._busy = false;
        })().catch((e) => console.warn('[ting] terrace: dragon:', e));
      },
      async refuse() {
        await this.settled;
        dr.lookAt(CIRCLE.x, CIRCLE.y);
        await s.wait(0.5);
        s.think(dr, ['circle'], { dur: 2.4, up: 150 });
        await dr.shiver(s, { dur: 1.5 });
        dr.lookAt(null);
        await s.wait(0.5);
      },
      startle() {
        dr.mood = 'surprised';
        dr.shiver(s, { dur: 0.8 }).then(() => (dr.mood = 'calm'));
      },
    };
  } catch (e) {
    console.warn('[ting] terrace: no dragon, Ting comes up alone:', e);
    return null;
  }
}
const DRAGON_REST = { x: 150, y: 1000 };
const RISE = { x: 96, y0: 1190, y1: 985 };

// ------------------------------------------------------------------ what the bell does

async function cough(s, tone) {
  // the wrong pitch, under the bell: a small, polite, bronze cough. And it thinks: not that. This.
  const bell = s.f.bell;
  await s.wait(0.3);
  bell.wake(4);
  bell.mood = 'calm';
  bell.bounce(0.5);
  bell.wobble(0.5);
  s.voice('bell', 'no', { x: BELL.x });
  s.sfx('tap', { x: BELL.x });
  s.puff(BELL.x + 40, BELL.cy + 80, null, { dull: true, r: 16 });
  s.burst('dust', BELL.x, BELL.y + 236, { n: 7, spread: 50, dir: [0, 40], color: PAL.paperShade, scale: 0.7 });
  s.think(bell, tone ? ['tone:' + tone, 'no', 'tone:jue'] : ['tone:jue'], { dur: 3.2 });
  await s.wait(0.5);
  // and, to be helpful, the faintest breath of its own note
  bell.swell = Math.max(bell.swell, 0.2);
  s.sfx('hum', { level: 1, tone: 'jue', x: BELL.x, dur: 1.2 });
  s.puff(BELL.x, BELL.cy - 70, 'jue', { r: 20, dur: 2.2, light: true });
  await s.wait(0.4);
}

async function sympathy(s) {
  const bell = s.f.bell;
  const t = s.ting;
  const n = ++s.f.sym;
  await s.wait(0.25);
  bell.wake(6);
  bell.calm = n >= 3 ? 0 : 0.42 - n * 0.08;
  bell.swell = 0.3 + n * 0.3;
  s.sfx('hum', { level: n, tone: 'jue', x: BELL.x });
  humRings(s, n);
  s.puff(BELL.x, BELL.cy - 70, 'jue', { r: 20 + n * 12, dur: 2 + n * 0.5, light: true });
  t.lookAt(BELL.x, BELL.cy);
  t.mood = 'surprised';
  if (n >= 2) {
    // the whole pavilion begins to join in
    s.f.log.swv += 0.5 * n;
    s.f.log.wake(3);
    for (const c of s.f.chimes) c.swv += 0.8 * n * (Math.random() < 0.5 ? -1 : 1);
    for (const c of s.f.clouds) c.shiver = 0.6;
    s.burst('dust', BELL.x - 200, eaveY(BELL.x - 200) + 14, { n: 6, spread: 60, dir: [0, 60], color: PAL.paperShade, scale: 0.7 });
    s.burst('dust', BELL.x + 210, eaveY(BELL.x + 210) + 14, { n: 6, spread: 60, dir: [0, 60], color: PAL.paperShade, scale: 0.7 });
    s.f.lionA.wobble(0.5);
    s.f.lionB.lookAt(BELL.x, BELL.cy);
  }
  if (n < 3) {
    await s.wait(1.1 + n * 0.3);
    t.mood = 'calm';
    t.lookAt(null);
    s.f.lionB.lookAt(null);
    return;
  }
  // the third time it does not die away. It grows.
  await s.run(1.5, (k) => {
    bell.swell = 0.9 + k * 0.5;
    if (Math.random() < 0.2) humRings(s, 1, 1 + k);
  });
  await bong(s);
}

async function bong(s) {
  const bell = s.f.bell;
  const t = s.ting;
  // BONG. Nobody struck it.
  bell.swing = 0.24;
  bell.swingT = 0;
  bell.swell = 1.6;
  bell.calm = 0.5;
  bell.mood = 'happy';
  bell.wake(30);
  s.sfx('bong', { tone: 'jue', x: BELL.x });
  s.shake(16, 1.5);
  s.puff(BELL.x, BELL.cy - 40, 'jue', { r: 84, dur: 3.6, rise: 160, light: true });
  humRings(s, 4, 1.6);
  s.burst('dust', BELL.x, 470, { n: 30, spread: 330, dir: [0, 90], color: PAL.paperShade });
  s.burst('dust', BELL.x, BELL.y + 236, { n: 14, spread: 80, dir: [0, 30], color: PAL.paperShade });
  for (const c of s.f.chimes) c.sing(true);
  s.f.log.swv += 2.6;
  t.mood = 'calm';
  t.emote('startle');
  // the lions: one wakes with a start, one loses its ball
  const A = s.f.lionA;
  const B = s.f.lionB;
  A.sleepy = false;
  A.wake();
  A.mood = 'surprised';
  A.bounce(1.6);
  B.mood = 'surprised';
  B.bounce(1.3);
  for (const b of s.f.beasts) {
    b.wake(6);
    b.bounce(1.5);
  }
  if (s.f.dragon) s.f.dragon.startle();
  // the jackdaw has had enough of this roof
  const jd = s.f.jackdaw;
  (async () => {
    await jd.caw(s, 2);
    await jd.flyTo(s, 1500, 330, { land: false, dur: 1.5, arc: 150 });
    await jd.flyTo(s, CIRCLE.x - 30, CIRCLE.y + 190, { land: false, dur: 1.6, arc: 60 });
    await s.tween(jd, { s: 0.3, x: CIRCLE.x + 20, y: CIRCLE.y + 150, alpha: 0 }, 1.6, ease.in);
    s.remove(jd);
  })();
  // the cloud parts, in great rings, and there is the stair. And above it, close now, the Circle.
  s.get('bank').enabled = false;
  s.tween(s.f, { part: 1 }, 4.2, ease.out);
  await s.wait(0.9);
  s.tween(s.f.circle, { alpha: 1 }, 2.6, ease.io);
  s.stinger('wonder');
  await s.wait(1.5);
  t.face(CIRCLE.x);
  t.lookAt(CIRCLE.x, CIRCLE.y);
  // and the lions yawn
  A.mood = 'calm';
  s.sfx('yawn', { kind: 'lion', x: A.x });
  await s.tween(A, { yawn: 1 }, 0.6, ease.out);
  B.mood = 'calm';
  s.sfx('yawn', { kind: 'lion', x: B.x, pitch: 1.2 });
  s.tween(B, { yawn: 1 }, 0.6, ease.out);
  await s.wait(0.7);
  await s.tween(A, { yawn: 0 }, 0.4, ease.io);
  await s.wait(0.3);
  await s.tween(B, { yawn: 0 }, 0.4, ease.io);
  s.f.open = true;
  s.walk.setOpen('up', true);
  s.stinger('solve');
  await s.think(t, ['cup', 'arrow', 'circle'], { dur: 2.6 });
  t.lookAt(null);
  bell.mood = 'calm';
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'terrace',
  act: 2,
  tint: TINT,

  paint(P) {
    paintSky(P.far);
    paintFloor(P.mid);
    paintStair(P.mid);
    paintPavilion(P.mid);
    paintNear(P.near);
  },

  async setup(s) {
    Object.assign(s.f, { basin: 0, drool: 0, drooling: false, sym: 0, part: 0, open: false, playing: false, growled: false, rings: [] });

    s.setWalk({
      nodes: {
        edge: [EDGE.x, EDGE.y, 1],
        a: [440, 946, 1.02],
        basin: [712, 940, 1],
        under: [BELL.x, 892, 0.96],
        pavR: [1268, 940, 1],
        b: [1470, 946, 1.02],
        foot: [STAIR.x - 6, 914, 0.98],
        up: [STAIR.x - 34, 640, 0.56],
      },
      edges: [
        ['edge', 'a'],
        ['a', 'basin'],
        ['basin', 'under'],
        ['under', 'pavR'],
        ['pavR', 'b'],
        ['b', 'foot'],
        ['foot', 'up', { id: 'up', open: false }],
      ],
    });

    // the Circle, behind the cloud for now. It is drawn after the dusk, so it is the one white thing here.
    s.f.circle = s.actor({
      name: 'circle',
      x: CIRCLE.x,
      y: CIRCLE.y,
      z: 0,
      light: true,
      alpha: 0,
      draw(ctx) {
        if (this.alpha <= 0.003) return;
        ctx.save();
        ctx.globalAlpha = this.alpha;
        glow(ctx, this.x, this.y, CIRCLE.r * 2.5, PAL.white, 0.22);
        theCircle(ctx, this.x, this.y, CIRCLE.r, { sky: 0 });
        ctx.restore();
      },
    });

    makeClouds(s);
    makeBell(s);
    makeLions(s);
    makeToys(s);

    // the stair
    s.actor({
      name: 'stairs',
      x: STAIR.x - 20,
      y: 700,
      z: 490,
      cursor: 'walk',
      hit: { w: 300, h: 430 },
      onClick: async () => {
        if (!s.f.open) {
          if (!(await s.approach('foot'))) return;
          await s.cut(async () => {
            // up into the cloud... and out of it again, the same way, none the wiser
            const t = s.ting;
            const a = s.walk.at('foot');
            t.walking = true;
            t.face(a.x - 10);
            for (const c of s.f.clouds) c.shiver = 0.5;
            await s.run(1.3, (k) => {
              t.x = a.x - 14 * k;
              t.y = a.y - 120 * k;
              t.s = a.s - 0.14 * k;
              t.alpha = 1 - clamp((k - 0.35) / 0.5);
            });
            s.sfx('whoosh', { x: t.x, dur: 0.9 });
            await s.wait(0.9);
            t.dir = -1;
            await s.run(1.1, (k) => {
              t.x = a.x - 14 * (1 - k);
              t.y = a.y - 120 * (1 - k);
              t.s = a.s - 0.14 * (1 - k);
              t.alpha = clamp(k / 0.5);
            });
            t.walking = false;
            t.alpha = 1;
            t.place(s.walk.at('foot'));
            await t.emote('no');
            await s.think(t, ['terraceMist', 'q']);
          });
          return;
        }
        if (!(await s.approach('foot'))) return;
        const ok = await s.cut(async () => {
          const t = s.ting;
          if (s.f.dragon) {
            t.face(DRAGON_REST.x);
            t.lookAt(DRAGON_REST.x, DRAGON_REST.y - 60);
            try {
              await s.f.dragon.refuse();
            } catch (e) {
              console.warn('[ting] terrace: dragon:', e);
            }
            await t.emote('sad');
            t.lookAt(null);
          }
          t.face(CIRCLE.x);
          return true;
        });
        if (!ok) return;
        if (!(await s.approach('up'))) return;
        s.exit('summit');
      },
    });

    const jd = s.add(new Jackdaw({ x: PAV.x + 2, y: 153, dir: 1, carry: 'shard', z: 620, s: 0.9 }));
    jd.onClick = async () => {
      if (jd._busy) return;
      jd._busy = true;
      await jd.caw(s, 1);
      // to a corner of the roof and back, by way of the wind bell
      const side = jd.x > PAV.x + 100 ? 0 : 1;
      if (side) {
        await jd.flyTo(s, PAV.x + 414, 376, { dur: 0.7, arc: 60 });
        s.f.chimes[1].sing(true);
      } else await jd.flyTo(s, PAV.x + 2, 153, { dur: 0.7, arc: 60 });
      if (s.ting && !s.busy) s.think(s.ting, ['shard']);
      jd._busy = false;
    };
    s.f.jackdaw = jd;

    s.placeTing('edge', { item: null });
    s.f.dragon = await addDragon(s);
    s.ambience({ heights: 0.5, wind: 0.2 });
    s.game.audio?.space?.('heights');
    s.music({ mode: 'jue', mood: 'dusk', density: 0.2 });
  },

  async enter(s) {
    // up out of the cloud at the broken edge
    const t = s.ting;
    t.dir = 1;
    t.x = RISE.x;
    t.y = RISE.y0;
    t.s = 1;
    await s.wait(0.5);
    let carried = false;
    if (s.f.dragon) {
      try {
        await s.f.dragon.arrive();
        carried = true;
      } catch (e) {
        console.warn('[ting] terrace: the dragon let go:', e);
        if (s.f.dragon.actor) s.remove(s.f.dragon.actor);
        s.f.dragon = null;
        t.lean = 0;
        t.x = RISE.x;
        t.y = RISE.y0;
      }
    }
    if (!carried) {
      // no dragon: the bowl comes up through the cloud by itself, and hops onto the stone
      s.sfx('whoosh', { x: RISE.x, dur: 1.6 });
      await s.run(
        1.9,
        (k) => {
          t.y = RISE.y0 + (RISE.y1 - RISE.y0) * k;
          t.x = RISE.x + Math.sin(k * 5) * 6 * (1 - k);
        },
        ease.out,
      );
      await s.wait(0.25);
      await t.hopTo(EDGE.x, EDGE.y, { h: 110, dur: 0.6, node: 'edge' });
    }
    await s.wait(0.3);
    // a look round. The jackdaw is up on the roof, of course.
    await s.f.jackdaw.caw(s, 2);
    t.lookAt(PAV.x, 160);
    await t.emote('startle');
    t.lookAt(null);
  },

  drawFront(ctx, s) {
    // everything here is drawn after the dusk: the things that are light, or sound
    const sym = s.f.sym;
    const bell = s.f.bell;
    const halo = Math.max(sym * 0.05, bell.swell * 0.16);
    if (halo > 0.005) glow(ctx, BELL.x, BELL.cy, 230 + bell.swell * 60, PAL.malachite, Math.min(0.4, halo));
    const col = mix(PAL.malachite, PAL.paperLight, 0.35);
    ctx.save();
    ctx.lineCap = 'round';
    s.f.rings = s.f.rings.filter((r) => s.t - r.t0 < r.dur);
    for (const r of s.f.rings) {
      const k = (s.t - r.t0) / r.dur;
      if (k < 0) continue;
      const e = 1 - (1 - k) * (1 - k);
      const rr = 110 + (r.r1 - 110) * e;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = col;
      ctx.lineWidth = r.w * (1 - k * 0.5);
      // open rings: arcs to either side, as a sound is drawn
      for (const a0 of [-0.95, Math.PI - 0.95]) {
        ctx.beginPath();
        ctx.ellipse(BELL.x, BELL.cy + 6, rr, rr * 0.8, 0, a0, a0 + 1.9);
        ctx.stroke();
      }
    }
    // the great rings that part the cloud
    const p = s.f.part;
    if (p > 0 && p < 1) {
      for (let i = 0; i < 4; i++) {
        const rr = p * 2500 - i * 300;
        if (rr <= 0) continue;
        const a = (1 - p) * (1 - i * 0.18);
        ctx.globalAlpha = a * 0.32;
        ctx.strokeStyle = PAL.paperLight;
        ctx.lineWidth = 30 * (1 - p) + 4;
        ctx.beginPath();
        ctx.arc(BELL.x, BELL.cy, rr, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(BELL.x, BELL.cy, rr + 22, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  // The bowl rang. Whatever its pitch, we show it: a big puff of the tone's colour. Under the bell, the bell answers.
  async onRing(s, tone) {
    const t = s.ting;
    const r = t.rim;
    if (tone) s.puff(r.x, r.y - 64 * t.s, tone, { r: 34, dur: 2.2, rise: 70, light: true });
    const bell = s.f.bell;
    const under = Math.abs(t.x - BELL.x) < 150 && t.y < 925;
    if (s.f.open) {
      if (under && tone === 'jue') {
        bell.wake(4);
        bell.swell = 0.6;
        bell.calm = 0.4;
        s.sfx('hum', { level: 2, tone: 'jue', x: BELL.x });
        humRings(s, 2);
        s.puff(BELL.x, BELL.cy - 70, 'jue', { r: 32, dur: 2.4, light: true });
      }
      return;
    }
    if (!under) {
      // from further off the bell only half hears; and the lion with the ball cocks its head
      if (tone === 'jue') {
        await s.wait(0.3);
        bell.wake(2);
        bell.swell = Math.max(bell.swell, 0.14);
        s.puff(BELL.x, BELL.cy - 70, 'jue', { r: 12, dur: 1.6, light: true });
      } else if (Math.abs(t.x - BELL.x) < 420) bell.wake(1.2);
      if (Math.abs(t.x - LION_B.x) < 260 && !s.f.playing) s.f.lionB.wobble(0.8);
      return;
    }
    if (tone !== 'jue') await cough(s, tone);
    else await sympathy(s);
  },

  hint(s) {
    if (s.f.open) return ['cup', 'arrow', 'terraceStair'];
    const t = s.ting;
    if (t.has('water')) return t.item.level >= 2 ? ['cupWater', 'arrow', 'terraceFlower'] : ['ring', 'tone:jue', 'arrow', 'terraceBell'];
    return s.f.basin >= 0.95 ? ['drop', 'arrow', 'cup'] : ['terraceLion', 'arrow', 'drop'];
  },

  solve: [
    async (s) => {
      await s.click('lionA');
      await s.until(() => s.f.basin >= 0.95 && !s.f.drooling);
    },
    async (s) => s.click('basin'),
    async (s) => s.click('azalea'),
    async (s) => {
      await s.walkTo('under');
      await s.ring();
    },
    async (s) => s.ring(),
    async (s) => {
      await s.ring();
      await s.until(() => s.f.open);
    },
    async (s) => s.click('stairs'),
  ],
};
