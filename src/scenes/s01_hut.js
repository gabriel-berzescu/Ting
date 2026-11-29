// Act one, scene one: THE HUT. Dawn.
//
// The opening: four bowls on a low table. A hand reaches for one. A jackdaw lands on the sill: tchack! The bowl falls: ting.
// A shard skitters; the jackdaw takes it and is gone toward the mountain. The hand turns the chipped bowl over, sets it on the
// high shelf with the other retired things, takes a different bowl, and goes.
//
// Then the bowl is ours. The first touch opens its eyes.
//
//   1. On the shelf: wake the ladle in the water jar. It rises and offers its cup; Ting rides it down to the floor.
//   2. The stove is nearly out and wants a coal: carry one from the basket. The fire takes, the kettle boils.
//   3. The kettle's lid dances on the steam: Ting climbs on and is thrown up to the window sill. Out.
//
// The hanging scroll, touched, plays the legend of the Circle that makes broken things whole. Toys: the smug whole cups,
// the teapot, the retired things on the shelf (a candle stub, a bent spoon, a cracked lid), the broom, the water jar.

import { PAL, rgba, mix } from '../art/palette.js';
import { stroke, wash, blot, dots, line, quickStroke, ellipsePoly, glow, dab, sharp } from '../art/brush.js';
import { mountain, mist, theCircle } from '../art/landscape.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, Spirit, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon, miniCup } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';

const WIN = { x: 860, y: 236, w: 300, h: 236 }; // the window
const SILL = { x: 1010, y: 474 };
const FLOOR = 806; // where wall meets floor
const TABLE = { x: 930, y: 742, w: 560 }; // table top (y is its surface)
const STOVE = { x: 420, y: 846 };
const KETTLE = { x: 420, y: 630 }; // where the kettle sits
const SHELF = { x0: 1362, x1: 1800, y: 420 };
const JAR = { x: 1470, y: 872 };
const SCROLL = { x: 560, y: 150, w: 170, h: 470 };
const SKY = { x: 1060, y: 292, r: 21 }; // the Circle, seen through the window

registerIcon('ladle', (c) => {
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.fillStyle = PAL.clay;
  c.beginPath();
  c.moveTo(-20, -4);
  c.lineTo(-16, 20);
  c.lineTo(8, 20);
  c.lineTo(12, -4);
  c.closePath();
  c.fill();
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = PAL.wood;
  c.beginPath();
  c.moveTo(10, 4);
  c.lineTo(28, -26);
  c.stroke();
});
registerIcon('stove', (c) => {
  c.fillStyle = PAL.clay;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-26, 24);
  c.lineTo(-22, -14);
  c.quadraticCurveTo(0, -24, 22, -14);
  c.lineTo(26, 24);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.moveTo(-10, 24);
  c.quadraticCurveTo(-10, 2, 0, 2);
  c.quadraticCurveTo(10, 2, 10, 24);
  c.fill();
});
registerIcon('kettle', (c) => {
  c.fillStyle = PAL.inkSoft;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.ellipse(-2, 8, 22, 16, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(18, 4);
  c.lineTo(30, -6);
  c.stroke();
  c.beginPath();
  c.arc(-2, -6, 16, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(-2, -9, 4, 0, TAU);
  c.fill();
});
registerIcon('window', (c) => {
  c.fillStyle = PAL.waterPale;
  c.fillRect(-22, -24, 44, 44);
  c.strokeStyle = PAL.woodDark;
  c.lineWidth = 5;
  c.strokeRect(-22, -24, 44, 44);
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-28, 22);
  c.lineTo(28, 22);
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

/** o.circle: false leaves the Circle out (the last scene hangs the opened one there). */
function paintOutside(g, o = {}) {
  // what the window shows: the mountain in morning mist, and above it the Circle
  wash(g, [[WIN.x - 60, WIN.y - 60], [WIN.x + WIN.w + 60, WIN.y - 60], [WIN.x + WIN.w + 60, WIN.y + WIN.h + 60], [WIN.x - 60, WIN.y + WIN.h + 60]], { color: PAL.waterPale, alpha: 0.3, spread: 0.02, seed: 2 });
  if (o.circle !== false) theCircle(g, SKY.x, SKY.y, SKY.r, { sky: 0.6, seed: 2 });
  mountain(g, { peaks: [[1050, 132, 86], [930, 80, 80], [1160, 70, 70]], baseY: 470, color: PAL.indigo, alpha: 0.55, seed: 21, texture: 0.3, steep: 1.7, x0: 800, x1: 1220 });
  mist(g, { x: 1010, y: 448, w: 460, h: 60, seed: 3, alpha: 0.9 });
}

function paintRoom(g) {
  const R = rng(111);
  // back wall: warm plaster, darker toward the corners and the roof
  const wall = [[-60, -60], [1980, -60], [1980, FLOOR], [-60, FLOOR]];
  solid(g, wall, '#e9dcc0');
  wash(g, wall, { color: PAL.ochre, alpha: 0.3, spread: 0.004, seed: 3, grain: 0.7 });
  wash(g, [[-60, -60], [1980, -60], [1980, 240], [-60, 200]], { color: PAL.umber, alpha: 0.5, spread: 0.03, seed: 4, fade: { from: [0, -40], to: [0, 250], a0: 1, a1: 0 } });
  wash(g, [[-60, -60], [300, -60], [220, FLOOR], [-60, FLOOR]], { color: PAL.umber, alpha: 0.4, spread: 0.04, seed: 5, fade: { from: [-40, 0], to: [300, 0], a0: 1, a1: 0 } });
  wash(g, [[1700, -60], [1980, -60], [1980, FLOOR], [1760, FLOOR]], { color: PAL.umber, alpha: 0.45, spread: 0.04, seed: 6, fade: { from: [1960, 0], to: [1700, 0], a0: 1, a1: 0 } });
  // the window: cut through the wall
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  g.restore();
  // morning comes in: a pale shaft on the wall below the window and across the floor
  wash(g, [[WIN.x, WIN.y + WIN.h], [WIN.x + WIN.w, WIN.y + WIN.h], [WIN.x + WIN.w + 240, 1140], [WIN.x - 60, 1140]], { color: PAL.paperLight, alpha: 0.42, spread: 0.03, seed: 7, fade: { from: [0, 470], to: [0, 1120], a0: 1, a1: 0.25 } });
  // floor: old boards
  const floor = [[-60, FLOOR], [1980, FLOOR], [1980, 1140], [-60, 1140]];
  solid(g, floor, '#c9aa7c');
  wash(g, floor, { color: PAL.wood, alpha: 0.5, spread: 0.004, seed: 8, grain: 0.6 });
  wash(g, [[WIN.x + 20, FLOOR], [WIN.x + WIN.w + 40, FLOOR], [WIN.x + WIN.w + 260, 1140], [WIN.x - 80, 1140]], { color: PAL.paperLight, alpha: 0.35, spread: 0.04, seed: 9 });
  for (const y of [FLOOR + 52, FLOOR + 122, FLOOR + 210]) stroke(g, [[-60, y + R.r(-3, 3)], [700, y + R.r(-4, 4)], [1400, y + R.r(-4, 4)], [1980, y + R.r(-3, 3)]], { w: 3, color: PAL.woodDark, alpha: 0.55, dry: 0.5, seed: y, taper: [0, 0] });
  for (let i = 0; i < 9; i++) {
    const x = R.r(0, 1900);
    const y0 = [FLOOR, FLOOR + 52, FLOOR + 122, FLOOR + 210][i % 4];
    const y1 = [FLOOR + 52, FLOOR + 122, FLOOR + 210, 1140][i % 4];
    line(g, [[x, y0 + 2], [x + R.r(-4, 4), y1]], { w: 2, color: PAL.woodDark, alpha: 0.5, seed: i });
  }
  wash(g, [[-60, 960], [1980, 960], [1980, 1140], [-60, 1140]], { color: PAL.umber, alpha: 0.4, spread: 0.02, seed: 10, fade: { from: [0, 940], to: [0, 1130], a0: 0, a1: 1 } });
  stroke(g, [[-60, FLOOR], [900, FLOOR + 2], [1980, FLOOR - 1]], { w: 7, color: PAL.woodDark, alpha: 0.9, dry: 0.4, seed: 11, taper: [0, 0], tip: [1, 1] });
  // timbers
  const beam = (pts, w, seed, a = 0.95) => stroke(g, pts, { w, color: PAL.woodDark, alpha: a, dry: 0.3, taper: [0, 0], tip: [1, 1], seed, wobble: 0.5 });
  beam([[-60, 96], [900, 84], [1980, 100]], 44, 12);
  beam([[300, 92], [296, 440], [302, FLOOR]], 30, 13);
  beam([[1290, 90], [1294, 440], [1288, FLOOR]], 30, 14);
  beam([[1868, 96], [1872, 440], [1866, FLOOR]], 34, 15);
  // window frame and sill
  beam([[WIN.x - 12, WIN.y - 8], [WIN.x + WIN.w + 12, WIN.y - 4]], 16, 16);
  beam([[WIN.x - 6, WIN.y - 10], [WIN.x - 4, WIN.y + WIN.h + 6]], 14, 17);
  beam([[WIN.x + WIN.w + 6, WIN.y - 8], [WIN.x + WIN.w + 4, WIN.y + WIN.h + 6]], 14, 18);
  stroke(g, [[WIN.x - 36, SILL.y + 6], [SILL.x, SILL.y + 9], [WIN.x + WIN.w + 36, SILL.y + 6]], { w: 20, color: PAL.wood, alpha: 0.97, dry: 0.22, taper: [0, 0], tip: [1, 1], seed: 19 });
  line(g, [[WIN.x - 34, SILL.y + 17], [WIN.x + WIN.w + 34, SILL.y + 17]], { w: 2.4, alpha: 0.7, seed: 3 });
  // a reed blind rolled up above the window
  for (let i = 0; i < 5; i++) line(g, [[WIN.x - 4, WIN.y + 4 + i * 5], [WIN.x + WIN.w + 4, WIN.y + 6 + i * 5]], { w: 3, color: PAL.ochre, alpha: 0.85, seed: i });
  // the shelf, high on the right, with its brackets
  stroke(g, [[SHELF.x0, SHELF.y + 8], [SHELF.x1, SHELF.y + 8]], { w: 17, color: PAL.wood, alpha: 0.97, dry: 0.22, taper: [0, 0], tip: [1, 1], seed: 20 });
  line(g, [[SHELF.x0, SHELF.y + 17], [SHELF.x1, SHELF.y + 17]], { w: 2.4, alpha: 0.7, seed: 4 });
  for (const x of [SHELF.x0 + 60, SHELF.x1 - 60]) stroke(g, [[x, SHELF.y + 18], [x, SHELF.y + 70], [x + 44, SHELF.y + 18]], { w: 7, color: PAL.woodDark, alpha: 0.9, dry: 0.3, seed: x, step: 2 });
  wash(g, [[SHELF.x0, SHELF.y + 20], [SHELF.x1, SHELF.y + 20], [SHELF.x1, SHELF.y + 70], [SHELF.x0, SHELF.y + 70]], { color: PAL.umber, alpha: 0.25, spread: 0.05, seed: 21, fade: { from: [0, SHELF.y + 20], to: [0, SHELF.y + 72], a0: 1, a1: 0 } });
  // hooks on the wall with a straw hat and a gourd
  wash(g, ellipsePoly(1100 + 520, 250, 78, 22, 14), { color: PAL.ochre, alpha: 0.8, spread: 0.04, seed: 22 });
  wash(g, [[1580, 246], [1620, 196], [1660, 246]], { color: PAL.ochre, alpha: 0.85, spread: 0.05, seed: 23 });
  stroke(g, [[1542, 252], [1620, 266], [1698, 252]], { w: 3, dry: 0.4, seed: 24, alpha: 0.7 });
  line(g, [[1582, 244], [1620, 198], [1658, 244]], { w: 2, alpha: 0.6, seed: 5 });
  // cobweb in the top left corner
  for (let i = 0; i < 5; i++) line(g, [[306, 110], [306 + 90 * Math.cos(i * 0.38), 110 + 90 * Math.sin(i * 0.38)]], { w: 1, color: PAL.paperLight, alpha: 0.7, seed: i });
  for (const r of [34, 62, 88]) {
    const arc = [];
    for (let a = 0; a <= 1.55; a += 0.19) arc.push([306 + r * Math.cos(a) * (1 - 0.06 * Math.sin(a * 8)), 110 + r * Math.sin(a) * (1 - 0.06 * Math.sin(a * 8))]);
    line(g, arc, { w: 1, color: PAL.paperLight, alpha: 0.7, seed: r });
  }
}

function paintFurniture(g) {
  // the low table
  const t = TABLE;
  solid(g, [[t.x - t.w / 2, t.y], [t.x + t.w / 2, t.y], [t.x + t.w / 2 + 16, t.y + 26], [t.x - t.w / 2 - 16, t.y + 26]], '#8f6a44');
  wash(g, [[t.x - t.w / 2, t.y], [t.x + t.w / 2, t.y], [t.x + t.w / 2 + 16, t.y + 26], [t.x - t.w / 2 - 16, t.y + 26]], { color: PAL.woodDark, alpha: 0.4, spread: 0.01, seed: 2, grain: 0.6 });
  stroke(g, [[t.x - t.w / 2 - 2, t.y], [t.x + t.w / 2 + 2, t.y]], { w: 5, color: PAL.woodDark, alpha: 0.9, dry: 0.3, seed: 3, taper: [0, 0] });
  stroke(g, [[t.x - t.w / 2 - 18, t.y + 27], [t.x + t.w / 2 + 18, t.y + 27]], { w: 6, color: PAL.woodDark, alpha: 0.95, dry: 0.3, seed: 4, taper: [0, 0] });
  for (const s of [-1, 1]) {
    const lx = t.x + s * (t.w / 2 - 34);
    stroke(g, [[lx, t.y + 30], [lx + s * 6, t.y + 96]], { w: 20, color: PAL.woodDark, alpha: 0.95, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 5 + s });
  }
  wash(g, ellipsePoly(t.x, t.y + 104, t.w / 2 + 10, 16, 16), { color: PAL.ink, alpha: 0.25, spread: 0.15, seed: 6 });
  // a tea caddy and a folded cloth on the table's left end
  solid(g, [[t.x - 268, t.y - 62], [t.x - 222, t.y - 62], [t.x - 220, t.y], [t.x - 270, t.y]], '#3d5a47');
  stroke(g, [[t.x - 270, t.y - 64], [t.x - 220, t.y - 64]], { w: 9, color: PAL.pine, alpha: 0.95, seed: 7, taper: [0, 0], tip: [1, 1] });
  line(g, [[t.x - 270, t.y - 62], [t.x - 270, t.y - 1]], { w: 2.4, alpha: 0.8, seed: 8 });
  line(g, [[t.x - 221, t.y - 62], [t.x - 220, t.y - 1]], { w: 2, alpha: 0.7, seed: 9 });
  dab(g, t.x - 252, t.y - 34, { rot: 0.4, len: 20, w: 9, color: PAL.gold, alpha: 0.9, fast: false });
  // a cushion on the floor
  wash(g, ellipsePoly(t.x - 190, t.y + 196, 150, 30, 16), { color: PAL.ochre, alpha: 0.75, spread: 0.03, seed: 10, grain: 0.5 });
  for (const k of [1, 0.74, 0.48, 0.22]) stroke(g, ellipsePoly(t.x - 190, t.y + 196, 150 * k, 30 * k, 20).concat([[t.x - 190 + 150 * k, t.y + 196]]), { w: 2.2, color: PAL.umber, alpha: 0.6, dry: 0.4, seed: 11 + k * 10, taper: [0, 0], tip: [1, 1], core: 0 });
  // the charcoal basket
  const bx = 196;
  const by = 900;
  wash(g, [[bx - 84, by - 86], [bx + 84, by - 86], [bx + 66, by], [bx - 66, by]], { color: PAL.ochre, alpha: 0.92, spread: 0.02, seed: 12, grain: 0.4 });
  for (let i = 0; i < 6; i++) line(g, [[bx - 80 + i * 4, by - 76 + i * 13], [bx + 80 - i * 4, by - 76 + i * 13]], { w: 2.2, color: PAL.umber, alpha: 0.7, seed: i + 20 });
  for (let i = 0; i < 9; i++) line(g, [[bx - 76 + i * 19, by - 84], [bx - 60 + i * 15, by - 2]], { w: 1.8, color: PAL.umber, alpha: 0.6, seed: i + 30 });
  stroke(g, [[bx - 86, by - 88], [bx + 86, by - 88]], { w: 8, color: PAL.umber, alpha: 0.95, dry: 0.3, seed: 13, taper: [0, 0], tip: [1, 1] });
  stroke(g, [[bx - 66, by + 1], [bx + 66, by + 1]], { w: 5, alpha: 0.85, dry: 0.4, seed: 14 });
  for (const [dx, dy, r] of [[-44, -98, 24], [-4, -104, 28], [38, -98, 23], [-22, -118, 18], [18, -120, 16]]) {
    wash(g, ellipsePoly(bx + dx, by + dy, r, r * 0.8, 7, dx), { color: PAL.ink, alpha: 0.94, spread: 0.08, seed: dx + 50 });
    line(g, [[bx + dx - r * 0.5, by + dy - r * 0.2], [bx + dx + r * 0.3, by + dy - r * 0.4]], { w: 1.4, color: PAL.inkPale, alpha: 0.7, seed: dx });
  }
  // the water jar
  const jx = JAR.x;
  const jy = JAR.y;
  const jar = [[jx - 70, jy - 300], [jx - 108, jy - 220], [jx - 112, jy - 110], [jx - 80, jy - 12], [jx - 60, jy], [jx + 60, jy], [jx + 80, jy - 12], [jx + 112, jy - 110], [jx + 108, jy - 220], [jx + 70, jy - 300]];
  solid(g, jar, '#8e5f43');
  wash(g, jar, { color: PAL.umber, alpha: 0.5, spread: 0.01, seed: 15, grain: 0.6 });
  wash(g, [[jx - 70, jy - 300], [jx - 108, jy - 220], [jx - 112, jy - 110], [jx - 80, jy - 12], [jx - 40, jy - 10], [jx - 54, jy - 160], [jx - 30, jy - 296]], { color: PAL.ink, alpha: 0.32, spread: 0.06, seed: 16 });
  wash(g, ellipsePoly(jx + 62, jy - 170, 10, 70, 10), { color: PAL.paperLight, alpha: 0.16, spread: 0.35, seed: 17, layers: 30 });
  stroke(g, [[jx - 70, jy - 300], [jx - 108, jy - 220], [jx - 112, jy - 110], [jx - 80, jy - 12], [jx - 60, jy]], { w: 5, dry: 0.35, seed: 18, alpha: 0.9 });
  stroke(g, [[jx + 70, jy - 300], [jx + 108, jy - 220], [jx + 112, jy - 110], [jx + 80, jy - 12], [jx + 60, jy]], { w: 4, dry: 0.35, seed: 19, alpha: 0.85 });
  wash(g, ellipsePoly(jx, jy - 300, 72, 16, 14), { color: PAL.ink, alpha: 0.9, spread: 0.02, seed: 20 });
  stroke(g, ellipsePoly(jx, jy - 300, 74, 17, 22).concat([[jx + 74, jy - 300]]), { w: 5, color: PAL.umber, alpha: 0.95, seed: 21, taper: [0, 0], tip: [1, 1] });
  line(g, [[jx - 100, jy - 240], [jx, jy - 228], [jx + 100, jy - 240]], { w: 2.4, alpha: 0.5, seed: 22 });
  wash(g, ellipsePoly(jx, jy + 4, 120, 14, 14), { color: PAL.ink, alpha: 0.25, spread: 0.15, seed: 23 });
}

function paintScroll(g, w, h) {
  // a hanging scroll: a mountain, a path, and the Circle above
  solid(g, [[10, 14], [w - 10, 14], [w - 10, h - 20], [10, h - 20]], '#d8c9a4');
  solid(g, [[24, 44], [w - 24, 44], [w - 24, h - 56], [24, h - 56]], '#f3ead4');
  stroke(g, [[4, 12], [w - 4, 12]], { w: 9, color: PAL.woodDark, alpha: 0.95, seed: 1, taper: [0, 0], tip: [1, 1] });
  stroke(g, [[2, h - 16], [w - 2, h - 16]], { w: 12, color: PAL.woodDark, alpha: 0.95, seed: 2, taper: [0, 0], tip: [1, 1] });
  line(g, [[w / 2 - 30, 10], [w / 2, -6], [w / 2 + 30, 10]], { w: 1.8, color: PAL.umber, alpha: 0.9, seed: 3 });
  g.save();
  g.beginPath();
  g.rect(24, 44, w - 48, h - 100);
  g.clip();
  theCircle(g, w / 2 + 8, 96, 17, { sky: 0.9, seed: 3 });
  mountain(g, { peaks: [[w / 2 + 6, 210, 46], [w / 2 - 34, 120, 40]], baseY: 370, color: PAL.indigo, alpha: 0.6, seed: 5, texture: 0.3, steep: 1.8, x0: 20, x1: w - 20 });
  mist(g, { x: w / 2, y: 330, w: 150, h: 46, seed: 4, alpha: 0.9 });
  // the path up
  line(g, [[w / 2 - 30, h - 70], [w / 2 + 20, h - 110], [w / 2 - 20, h - 160], [w / 2 + 18, h - 210], [w / 2 - 4, h - 260]], { w: 2, color: PAL.umber, alpha: 0.6, seed: 6 });
  wash(g, [[24, h - 100], [w - 24, h - 96], [w - 24, h - 56], [24, h - 56]], { color: PAL.moss, alpha: 0.35, spread: 0.08, seed: 7 });
  g.restore();
  line(g, sharp([[24, 44], [w - 24, 44], [w - 24, h - 56], [24, h - 56], [24, 44]]), { w: 1.4, alpha: 0.5, seed: 8, jitter: 0 });
  g.fillStyle = PAL.cinnabar;
  g.fillRect(w - 44, h - 78, 12, 12);
}

// ------------------------------------------------------------------ the hermit's hand

class Hand extends Actor {
  constructor() {
    super({ name: 'hand', x: 2100, y: -200, z: 5000 });
    this.grip = 0; // 0 open, 1 closed
    this.holding = null; // an actor carried under the hand
    this.shakeK = 0;
  }
  update(dt) {
    this.shakeK = Math.max(0, this.shakeK - dt * 3);
    if (this.holding) {
      this.holding.x = this.x - 6;
      this.holding.y = this.y + 118;
    }
  }
  draw(ctx, s) {
    const jx = Math.sin(s.t * 60) * 7 * this.shakeK;
    const x = this.x + jx;
    const y = this.y;
    ctx.save();
    // the sleeve: a broad band of indigo cloth from the upper right corner down to the wrist
    const ax = 2050;
    const ay = -260;
    const dx = x - ax;
    const dy = y - ay;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    const sleeve = (w0, w1, col) => {
      const gr = ctx.createLinearGradient(x + 30, y - 46, x + 30 + dx * -0.62, y - 46 + dy * -0.62);
      gr.addColorStop(0, rgba(col, 1));
      gr.addColorStop(0.5, rgba(col, 0.9));
      gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(ax + nx * w0, ay + ny * w0);
      ctx.quadraticCurveTo((ax + x) / 2 + nx * w0 * 1.1, (ay + y) / 2 + ny * w0 * 1.1 + 30, x + nx * w1 + 30, y - 46 + ny * w1);
      ctx.lineTo(x - nx * w1 + 30, y - 46 - ny * w1);
      ctx.quadraticCurveTo((ax + x) / 2 - nx * w0 * 0.9, (ay + y) / 2 - ny * w0 * 0.9 + 60, ax - nx * w0, ay - ny * w0);
      ctx.closePath();
      ctx.fill();
    };
    sleeve(128, 82, '#2c3d4f');
    sleeve(100, 64, '#384c61');
    // folds
    ctx.strokeStyle = rgba(PAL.ink, 0.28);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const o of [-40, 6, 44]) {
      ctx.beginPath();
      ctx.moveTo(ax + nx * o + dx * 0.62, ay + ny * o + dy * 0.62);
      ctx.quadraticCurveTo(ax + nx * o * 0.9 + dx * 0.8, ay + ny * o * 0.9 + dy * 0.8 + 14, x + nx * o * 0.6 + 30, y - 60 + ny * o * 0.6);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(PAL.ink, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + nx * 92 + 30, y - 46 + ny * 92);
    ctx.lineTo(x - nx * 92 + 30, y - 46 - ny * 92);
    ctx.stroke();
    // the hand: old, careful
    const skin = '#dab88f';
    const g = this.grip;
    ctx.translate(x, y);
    ctx.fillStyle = skin;
    ctx.strokeStyle = rgba(PAL.umber, 0.9);
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // palm
    ctx.beginPath();
    ctx.moveTo(-34, -52);
    ctx.quadraticCurveTo(-52, -8, -40, 26);
    ctx.lineTo(44, 30);
    ctx.quadraticCurveTo(60, -10, 50, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // four fingers, curling as the grip closes
    for (let i = 0; i < 4; i++) {
      const fx = -34 + i * 24;
      const len = (i === 0 || i === 3 ? 56 : 68) * (1 - g * 0.3);
      const curl = g * 20;
      ctx.beginPath();
      ctx.moveTo(fx - 10, 22);
      ctx.quadraticCurveTo(fx - 12 - curl * 0.3, 22 + len * 0.6, fx - curl, 22 + len);
      ctx.quadraticCurveTo(fx + 6 - curl, 22 + len + 8, fx + 12 - curl, 22 + len - 2);
      ctx.quadraticCurveTo(fx + 12, 22 + len * 0.5, fx + 11, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // thumb
    ctx.beginPath();
    ctx.moveTo(44, -20);
    ctx.quadraticCurveTo(78 - g * 16, 0, 70 - g * 26, 46);
    ctx.quadraticCurveTo(60 - g * 26, 54, 54 - g * 22, 42);
    ctx.quadraticCurveTo(54, 20, 40, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the things in the room

function makeCups(s) {
  // the whole cups: unchipped, pleased with themselves
  s.f.cups = [0, 1, 2].map((i) => {
    const x = TABLE.x - 172 + i * 92;
    const cup = s.spirit({
      name: 'cup' + i,
      x,
      y: TABLE.y,
      z: 750,
      w: 100,
      h: 80,
      stay: 3,
      voice: 'cup',
      mood: 'grumpy',
      eyes: { x: 50, y: 46, s: 0.9, gap: 22 },
      paint(g, w, h) {
        solid(g, [[10, 22], [15, 56], [34, 70], [66, 70], [85, 56], [90, 22]], PAL.glaze);
        wash(g, [[10, 22], [15, 56], [34, 70], [44, 70], [30, 50], [26, 24]], { color: PAL.indigoPale, alpha: 0.4, spread: 0.1, seed: i + 2 });
        solid(g, [[36, 70], [38, 78], [62, 78], [64, 70]], PAL.glaze);
        wash(g, ellipsePoly(50, 22, 40, 9, 14), { color: '#d9d6c8', alpha: 0.95, spread: 0.02, seed: i + 3 });
        stroke(g, [[10, 22], [15, 56], [34, 70], [66, 70], [85, 56], [90, 22]], { w: 3, seed: i + 4, alpha: 0.9, taper: [0.05, 0.05], tip: [0.8, 0.8] });
        stroke(g, ellipsePoly(50, 22, 40, 9, 18).concat([[90, 22]]), { w: 2.2, seed: i + 5, alpha: 0.85, taper: [0, 0], tip: [1, 1], core: 0 });
        stroke(g, [[12, 32], [30, 38], [50, 40], [70, 38], [88, 32]], { w: 3.4, color: PAL.inkSoft, alpha: 0.75, seed: i + 6, dry: 0.2 });
        line(g, [[36, 70], [38, 78], [62, 78], [64, 70]], { w: 2, alpha: 0.8, seed: i + 7 });
      },
    });
    cup.onClick = async () => {
      cup.poke(s, 'grumpy');
      // it looks you up and down, and turns away
      await s.wait(0.5);
      await s.tween(cup, { baseRot: (i % 2 ? 1 : -1) * 0.16 }, 0.25, ease.out);
      await s.wait(1.2);
      await s.tween(cup, { baseRot: 0 }, 0.4, ease.io);
    };
    return cup;
  });

  const pot = s.spirit({
    name: 'teapot',
    x: TABLE.x + 212,
    y: TABLE.y,
    z: 750,
    w: 170,
    h: 130,
    stay: 3.5,
    voice: 'lid',
    eyes: { x: 78, y: 78, s: 1, gap: 26 },
    paint(g, w, h) {
      wash(g, ellipsePoly(80, 80, 54, 42, 16), { color: PAL.sienna, alpha: 0.95, spread: 0.02, seed: 2, grain: 0.3 });
      wash(g, ellipsePoly(58, 92, 30, 28, 12), { color: PAL.ink, alpha: 0.28, spread: 0.12, seed: 3 });
      wash(g, ellipsePoly(100, 60, 12, 16, 10), { color: PAL.paperLight, alpha: 0.4, spread: 0.3, seed: 4 });
      stroke(g, ellipsePoly(80, 80, 55, 43, 22).concat([[135, 80]]), { w: 3.4, seed: 5, alpha: 0.88, dry: 0.3, taper: [0, 0], tip: [1, 1] });
      stroke(g, [[130, 70], [152, 56], [162, 40]], { w: 12, color: PAL.sienna, alpha: 0.95, seed: 6, taper: [0, 0.2], tip: [1, 0.6] });
      line(g, [[128, 62], [150, 48], [158, 36]], { w: 2.4, alpha: 0.8, seed: 7 });
      stroke(g, [[30, 62], [8, 70], [10, 96], [30, 100]], { w: 7, color: PAL.sienna, alpha: 0.95, seed: 8 });
      line(g, [[52, 42], [80, 38], [108, 42]], { w: 2.4, alpha: 0.8, seed: 9 });
      wash(g, ellipsePoly(80, 32, 9, 7, 8), { color: PAL.sienna, alpha: 0.98, spread: 0.05, seed: 10 });
      stroke(g, ellipsePoly(80, 32, 9, 7, 10).concat([[89, 32]]), { w: 2, seed: 11, alpha: 0.85, taper: [0, 0], tip: [1, 1], core: 0 });
    },
  });
  pot.onClick = () => {
    pot.poke(s, 'sleepy');
    s.burst('steam', pot.x + 78, pot.y - 96, { n: 4, spread: 6, scale: 0.7 });
  };
}

function makeHearth(s) {
  const stove = s.spirit({
    name: 'stove',
    x: STOVE.x,
    y: STOVE.y,
    z: 600,
    w: 360,
    h: 270,
    stay: 4,
    mood: 'grumpy',
    voice: 'stove',
    eyes: { x: 180, y: 120, s: 1.5, gap: 60 },
    hit: { w: 320, h: 200, ay: 1 },
    paint(g, w, h) {
      const body = [[40, 262], [26, 120], [60, 50], [300, 50], [334, 120], [320, 262]];
      solid(g, body, '#b98a60');
      wash(g, body, { color: PAL.sienna, alpha: 0.4, spread: 0.01, seed: 2, grain: 0.7 });
      wash(g, [[40, 262], [26, 120], [60, 50], [120, 50], [96, 130], [110, 262]], { color: PAL.ink, alpha: 0.3, spread: 0.06, seed: 3 });
      wash(g, [[60, 50], [300, 50], [312, 76], [48, 76]], { color: PAL.inkSoft, alpha: 0.55, spread: 0.04, seed: 4 }); // soot round the top
      // the fire mouth
      const mouth = [[128, 262], [128, 196], [150, 166], [210, 166], [232, 196], [232, 262]];
      solid(g, mouth, '#1c1512');
      stroke(g, sharp(mouth, 8), { w: 6, color: PAL.ink, alpha: 0.85, dry: 0.3, seed: 5, step: 2 });
      wash(g, [[118, 190], [150, 152], [210, 152], [242, 190], [232, 196], [210, 166], [150, 166], [128, 196]], { color: PAL.ink, alpha: 0.55, spread: 0.08, seed: 6 }); // soot above the mouth
      stroke(g, sharp(body, 14), { w: 5.5, dry: 0.4, seed: 7, alpha: 0.88, step: 3, taper: [0.02, 0.02], tip: [0.9, 0.9] });
      line(g, [[70, 150], [84, 200], [72, 240]], { w: 1.8, alpha: 0.5, seed: 8 });
      line(g, [[286, 110], [298, 160]], { w: 1.8, alpha: 0.5, seed: 9 });
    },
  });
  stove.fire = 0.18; // how well it burns: 0..1
  stove.drawOver = (ctx) => {
    // embers and flame in the mouth
    const f = stove.fire;
    const t = s.t;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(130, 262);
    ctx.lineTo(130, 198);
    ctx.lineTo(151, 169);
    ctx.lineTo(209, 169);
    ctx.lineTo(230, 198);
    ctx.lineTo(230, 262);
    ctx.clip();
    glow(ctx, 180, 256, 60 + 50 * f, PAL.ember, 0.5 + 0.5 * f);
    for (let i = 0; i < 5; i++) {
      const hgt = (22 + 66 * f) * (0.6 + 0.4 * Math.sin(t * (7 + i * 1.3) + i * 2));
      const fx = 150 + i * 15;
      ctx.fillStyle = rgba(i % 2 ? PAL.gamboge : PAL.ember, 0.75);
      ctx.beginPath();
      ctx.moveTo(fx - 9, 262);
      ctx.quadraticCurveTo(fx - 8, 262 - hgt * 0.5, fx + Math.sin(t * 9 + i) * 4, 262 - hgt);
      ctx.quadraticCurveTo(fx + 8, 262 - hgt * 0.5, fx + 9, 262);
      ctx.fill();
    }
    ctx.restore();
  };
  stove.onClick = async () => {
    if (!(await s.approach('stove'))) return;
    await s.cut(async () => {
      const t = s.ting;
      t.face(STOVE.x);
      if (t.has('coal')) {
        // tip the coal in at the fire mouth
        await s.tween(t, { lean: 0.7 * 1 }, 0.25, ease.io);
        const c0 = t.rim;
        t.clear();
        const coal = s.actor({
          x: c0.x,
          y: c0.y,
          z: 900,
          draw(ctx) {
            ctx.fillStyle = PAL.ink;
            ctx.beginPath();
            ctx.ellipse(this.x, this.y, 22, 16, this.rot, 0, TAU);
            ctx.fill();
          },
        });
        await s.run(0.45, (k) => {
          coal.x = c0.x + (STOVE.x - c0.x) * k;
          coal.y = c0.y + (STOVE.y - 30 - c0.y) * k - Math.sin(Math.PI * k) * 60;
          coal.rot = k * 5;
        });
        s.remove(coal);
        await s.tween(t, { lean: 0 }, 0.25, ease.back);
        s.sfx('crackle', { x: STOVE.x });
        s.burst('spark', STOVE.x, STOVE.y - 60, { n: 18, spread: 20, dir: [60, -80] });
        stove.mood = 'happy';
        stove.wake(8);
        stove.bounce(1.2);
        s.voice('stove', 'happy', { x: STOVE.x });
        await s.tween(stove, { fire: 1 }, 1.4, ease.out);
        s.f.fire = true;
        s.ambience({ room: 0.4, fire: 0.6, bubbles: 0.5 });
        await s.wait(0.6);
        if (s.f.kettleDry) {
          // a fire, and nothing in the kettle
          const k = s.f.kettle;
          k.poke(s, 'sad');
          await s.think(k, ['drop', 'q'], { up: 260 });
        } else {
          await boil(s);
          await t.emote('joy');
        }
      } else if (!s.f.fire) {
        stove.poke(s, 'grumpy');
        await s.think(stove, ['coal', 'q'], { up: 250 });
      } else {
        stove.poke(s, 'happy');
      }
    });
  };
  s.f.stove = stove;

  const kettle = s.spirit({
    name: 'kettle',
    x: KETTLE.x,
    y: KETTLE.y,
    z: 610,
    w: 260,
    h: 230,
    stay: 4,
    mood: 'sad',
    voice: 'kettle',
    eyes: { x: 124, y: 150, s: 1.3, gap: 40, color: PAL.paperLight, glint: PAL.ink },
    hit: { w: 230, h: 190, ay: 1 },
    paint(g, w, h) {
      // an iron kettle: round belly, a spout, a hoop of a handle
      const belly = ellipsePoly(124, 150, 84, 66, 18);
      solid(g, belly, '#3a3733');
      wash(g, belly, { color: PAL.ink, alpha: 0.45, spread: 0.02, seed: 2, grain: 0.7 });
      wash(g, ellipsePoly(160, 124, 22, 30, 10), { color: PAL.inkPale, alpha: 0.4, spread: 0.3, seed: 3 });
      // hobnails
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.12 + (0.76 * i) / 8);
        const rr = 1 - r * 0.2;
        g.fillStyle = rgba(PAL.inkPale, 0.5);
        g.beginPath();
        g.arc(124 - Math.cos(a) * 76 * rr, 166 + Math.sin(a) * 40 * rr - r * 6 + 4, 2.4, 0, TAU);
        g.fill();
      }
      stroke(g, [[196, 130], [226, 112], [240, 88]], { w: 20, color: '#3a3733', alpha: 0.98, seed: 4, taper: [0, 0.15], tip: [1, 0.7] });
      line(g, [[200, 116], [224, 100], [234, 82]], { w: 2.4, alpha: 0.8, seed: 5 });
      stroke(g, belly.concat([belly[0]]), { w: 4.5, seed: 6, alpha: 0.9, dry: 0.3, taper: [0, 0], tip: [1, 1] });
      // the handle
      const hd = [];
      for (let a = Math.PI * 1.04; a <= Math.PI * 1.96; a += 0.16) hd.push([124 + Math.cos(a) * 70, 104 + Math.sin(a) * 82]);
      stroke(g, hd, { w: 8, color: '#2f2d2a', alpha: 0.96, seed: 7, taper: [0.05, 0.05], tip: [0.8, 0.8] });
      line(g, [[70, 214], [124, 220], [178, 214]], { w: 3, alpha: 0.8, seed: 8 });
    },
  });
  // the lid is its own thing: it dances when the water boils
  const lid = s.sprite({
    name: 'lid',
    x: KETTLE.x - 6,
    y: KETTLE.y - 128,
    z: 612,
    w: 150,
    h: 60,
    ay: 1,
    hit: { r: 0 },
    paint(g, w, h) {
      wash(g, ellipsePoly(75, 44, 60, 13, 14), { color: '#2f2d2a', alpha: 0.98, spread: 0.02, seed: 2 });
      stroke(g, ellipsePoly(75, 44, 61, 14, 20).concat([[136, 44]]), { w: 3.4, seed: 3, alpha: 0.9, taper: [0, 0], tip: [1, 1] });
      wash(g, ellipsePoly(75, 28, 12, 9, 10), { color: '#2f2d2a', alpha: 0.98, spread: 0.04, seed: 4 });
      stroke(g, ellipsePoly(75, 28, 12, 9, 12).concat([[87, 28]]), { w: 2.4, seed: 5, alpha: 0.9, taper: [0, 0], tip: [1, 1] });
      line(g, [[40, 40], [75, 36], [110, 40]], { w: 1.6, color: PAL.inkPale, alpha: 0.6, seed: 6 });
    },
  });
  lid.baseY = lid.y;
  lid.jump = 0;
  kettle.tick = (dt) => {
    if (s.f.boiling) {
      // the lid rattles, and every so often jumps on a puff of steam
      lid.jump = Math.max(0, Math.sin(s.t * 5.2)) * 14 + Math.abs(Math.sin(s.t * 31)) * 3;
      if (!s.f.riding) lid.y = lid.baseY - lid.jump;
      if (Math.random() < dt * 9) s.burst('steam', KETTLE.x - 6 + (Math.random() - 0.5) * 80, lid.y - 6, { n: 1, scale: 0.9 });
      if (Math.random() < dt * 3) s.burst('steam', KETTLE.x + 122, KETTLE.y - 144, { n: 1, scale: 0.8, dir: [50, -20] });
    } else if (Math.random() < dt * 0.6) s.burst('steam', KETTLE.x + 122, KETTLE.y - 144, { n: 1, scale: 0.5, dir: [14, -4] });
  };
  kettle.onClick = async () => {
    if (!s.f.boiling) {
      kettle.poke(s, 'sad');
      if (!s.f.fire) await s.think(kettle, ['flame', 'q'], { up: 260 });
      return;
    }
    if (s.ting.pos && s.ting.pos.node !== 'shelfA' && s.ting.y > 600) await rideTheLid(s);
  };
  s.f.kettle = kettle;
  s.f.lid = lid;

  // the basket of charcoal
  s.actor({
    name: 'basket',
    x: 196,
    y: 850,
    z: 4,
    hit: { w: 200, h: 170 },
    cursor: 'take',
    onClick: async () => {
      if (!(await s.approach('basket'))) return;
      await s.cut(async () => {
        const t = s.ting;
        t.face(196);
        if (t.empty) {
          await t.take('coal');
          s.sfx('thud', { x: t.x });
          await t.emote('yes');
        } else if (t.has('coal')) {
          t.clear();
          t.bounce(0.6);
        }
      });
    },
  });
}

/** The kettle comes to the boil: its lid starts to dance. */
async function boil(s) {
  const k = s.f.kettle;
  k.wake(6);
  k.mood = 'surprised';
  s.voice('kettle', 'surprised', { x: KETTLE.x });
  await s.wait(0.7);
  s.f.boiling = true;
  k.mood = 'happy';
  s.sfx('whistle', { x: KETTLE.x });
  s.stinger('step');
}

async function rideTheLid(s) {
  if (!(await s.approach('stove'))) return;
  await s.cut(async () => {
    const t = s.ting;
    const lid = s.f.lid;
    // up onto the stove's shoulder, then onto the lid
    await t.hopTo(STOVE.x + 150, STOVE.y - 186, { h: 120, dur: 0.5, s: 0.9 });
    await t.hopTo(KETTLE.x - 6, lid.baseY - 44, { h: 90, dur: 0.45, s: 0.82 });
    s.f.riding = true;
    t.z = 620;
    s.voice('kettle', 'laugh', { x: KETTLE.x });
    // two small bounces, then the big one
    for (const hgt of [30, 54]) {
      await s.run(0.5, (k) => {
        const j = Math.sin(Math.PI * k) * hgt;
        lid.y = lid.baseY - j * 0.4;
        t.lift = j;
      });
      t.lift = 0;
      t.bounce(1);
      s.sfx('tok', { x: t.x });
      s.burst('steam', KETTLE.x, lid.baseY, { n: 5, spread: 40 });
    }
    s.sfx('whistle', { x: KETTLE.x, big: true });
    s.burst('steam', KETTLE.x, lid.baseY, { n: 16, spread: 50, scale: 1.4 });
    t.mood = 'surprised';
    const x0 = t.x;
    const y0 = t.y;
    await s.run(1.05, (k) => {
      t.x = x0 + (SILL.x - x0) * k;
      t.y = y0 + (SILL.y - y0) * k;
      t.lift = Math.sin(Math.PI * k) * 250;
      t.s = 0.82 + (0.72 - 0.82) * k;
      t.lean = Math.sin(k * TAU) * 0.5;
      lid.y = lid.baseY - Math.max(0, 40 * (1 - k * 3));
    });
    t.lift = 0;
    t.lean = 0;
    t.z = null;
    s.f.riding = false;
    t.pos = s.walk.at('sill');
    t.bounce(1.5);
    s.sfx('tok', { x: t.x });
    t.mood = 'calm';
    s.stinger('solve');
    await s.wait(0.5);
    if (!s.f.legendSeen) {
      // one look back at the scroll before going: the reason for the journey
      t.dir = -1;
      await s.wait(0.3);
      await playLegend(s);
    }
    // a look back at the room, and out
    t.dir = -1;
    t.lookAt(TABLE.x, TABLE.y);
    await s.wait(0.6);
    for (const c of s.f.cups) if (c.visible) c.wake(2);
    await s.wait(0.6);
    t.lookAt(null);
    t.dir = 1;
    await t.emote('yes');
    await s.run(0.4, (k) => {
      t.lift = Math.sin(Math.PI * k) * 40;
      t.alpha = 1 - k;
      t.s = 0.72 - 0.1 * k;
    });
    s.exit('garden');
  });
}

async function playLegend(s) {
  s.f.legendSeen = true;
  s.sfx('rustle', { x: SCROLL.x });
  s.f.legendOn = true;
  await s.tween(s.f, { legend: 1 }, 6.2, ease.lin);
  await s.wait(0.4);
  s.f.legendOn = false;
  s.f.legend = 0;
  const t = s.ting;
  await s.think(t, ['cup', 'arrow', 'circle', 'arrow', 'cupWhole'], { dur: 4.4 });
}

function drawLegend(ctx, s) {
  // the scroll's painting comes alive: somebody carries a broken jar up to the Circle, and brings it down whole
  const k = s.f.legend;
  if (!s.f.legendOn) return;
  const sx = SCROLL.x - SCROLL.w / 2;
  const sy = SCROLL.y;
  const w = SCROLL.w;
  const h = SCROLL.h;
  const path = [[w / 2 - 30, h - 70], [w / 2 + 20, h - 110], [w / 2 - 20, h - 160], [w / 2 + 18, h - 210], [w / 2 - 4, h - 260]];
  const at = (u) => {
    const f = clamp(u) * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(f));
    const r = f - i;
    return [sx + path[i][0] + (path[i + 1][0] - path[i][0]) * r, sy + path[i][1] + (path[i + 1][1] - path[i][1]) * r];
  };
  const up = clamp(k / 0.45);
  const beam = clamp((k - 0.45) / 0.2);
  const down = clamp((k - 0.72) / 0.28);
  const whole = k > 0.62;
  const p = at(down > 0 ? 1 - down : up);
  const bob = Math.abs(Math.sin(k * 70)) * 2;
  ctx.save();
  if (beam > 0 && down <= 0) {
    // the light comes down, exact and thin
    const cx = sx + w / 2 + 8;
    const cy = sy + 96;
    ctx.strokeStyle = rgba(PAL.white, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 17);
    ctx.lineTo(cx + (p[0] + 6 - cx) * Math.min(1, beam * 2), cy + 17 + (p[1] - 14 - cy - 17) * Math.min(1, beam * 2));
    ctx.stroke();
    glow(ctx, p[0] + 6, p[1] - 12, 26, PAL.goldPale, 0.8 * Math.sin(Math.PI * beam));
  }
  // the carrier: a few strokes
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(p[0], p[1] - 14 - bob, 3, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p[0], p[1] - 11 - bob);
  ctx.lineTo(p[0], p[1] - 3);
  ctx.moveTo(p[0], p[1] - 3);
  ctx.lineTo(p[0] - 3, p[1] + 2);
  ctx.moveTo(p[0], p[1] - 3);
  ctx.lineTo(p[0] + 3, p[1] + 2);
  ctx.moveTo(p[0], p[1] - 9 - bob);
  ctx.lineTo(p[0] + 5, p[1] - 11 - bob);
  ctx.stroke();
  // the jar, held out in front: cracked, then whole
  ctx.fillStyle = whole ? PAL.white : PAL.clay;
  ctx.beginPath();
  ctx.ellipse(p[0] + 8, p[1] - 12 - bob, 4.4, 5.4, 0, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!whole) {
    ctx.beginPath();
    ctx.moveTo(p[0] + 7, p[1] - 17 - bob);
    ctx.lineTo(p[0] + 9, p[1] - 13 - bob);
    ctx.lineTo(p[0] + 7, p[1] - 9 - bob);
    ctx.stroke();
  }
  ctx.restore();
}

function makeShelfThings(s) {
  const things = [
    {
      name: 'candle',
      x: SHELF.x0 + 50,
      w: 70,
      h: 80,
      voice: 'candle',
      eyes: { x: 35, y: 54, s: 0.8, gap: 16 },
      paint(g) {
        solid(g, [[20, 78], [18, 40], [26, 34], [44, 34], [52, 42], [50, 78]], '#efe6cf');
        wash(g, [[20, 78], [18, 40], [26, 34], [32, 36], [30, 78]], { color: PAL.inkPale, alpha: 0.4, spread: 0.1, seed: 2 });
        stroke(g, [[20, 78], [18, 40], [26, 34], [44, 34], [52, 42], [50, 78]], { w: 2.6, seed: 3, alpha: 0.85, step: 2 });
        line(g, [[36, 34], [37, 22]], { w: 2, seed: 4 });
        line(g, [[48, 40], [56, 52], [53, 62]], { w: 2, color: PAL.inkPale, alpha: 0.8, seed: 5 }); // a run of wax
      },
    },
    {
      name: 'spoon',
      x: SHELF.x1 - 120,
      w: 150,
      h: 60,
      voice: 'spoon',
      eyes: { x: 34, y: 38, s: 0.7, gap: 15 },
      paint(g) {
        wash(g, ellipsePoly(34, 40, 26, 16, 12), { color: PAL.inkPale, alpha: 0.95, spread: 0.03, seed: 2 });
        stroke(g, ellipsePoly(34, 40, 26, 16, 16).concat([[60, 40]]), { w: 2.6, seed: 3, alpha: 0.85, taper: [0, 0], tip: [1, 1] });
        stroke(g, [[58, 40], [90, 34], [112, 46], [142, 20]], { w: 7, color: PAL.inkPale, alpha: 0.95, seed: 4, taper: [0, 0.1] });
        line(g, [[58, 37], [90, 31], [112, 43], [140, 18]], { w: 1.6, alpha: 0.7, seed: 5 });
      },
    },
    {
      name: 'oldlid',
      x: SHELF.x1 - 34,
      w: 80,
      h: 56,
      voice: 'lid',
      eyes: { x: 40, y: 36, s: 0.7, gap: 16 },
      paint(g) {
        wash(g, ellipsePoly(40, 38, 32, 13, 12), { color: PAL.sienna, alpha: 0.95, spread: 0.03, seed: 2 });
        stroke(g, ellipsePoly(40, 38, 32, 13, 16).concat([[72, 38]]), { w: 2.6, seed: 3, alpha: 0.85, taper: [0, 0], tip: [1, 1] });
        wash(g, ellipsePoly(40, 22, 8, 6, 8), { color: PAL.sienna, alpha: 0.98, spread: 0.05, seed: 4 });
        line(g, [[52, 28], [58, 40], [54, 50]], { w: 1.6, alpha: 0.8, seed: 5 }); // the crack
      },
    },
  ];
  for (const th of things) {
    const sp = s.spirit({ ...th, y: SHELF.y, z: 430, stay: 3, hit: { w: th.w, h: th.h + 10, ay: 1 } });
    sp.onClick = () => {
      sp.poke(s);
      if (th.name === 'spoon') sp.wobble(2);
      if (th.name === 'oldlid') sp.wobble(1.2);
    };
  }
  // the broom in the corner
  const broom = s.spirit({
    name: 'broom',
    x: 1806,
    y: 884,
    z: 500,
    w: 130,
    h: 420,
    stay: 3,
    voice: 'broom',
    rot: 0.1,
    eyes: { x: 64, y: 316, s: 1, gap: 26 },
    hit: { w: 110, h: 400, ay: 1 },
    paint(g, w, h) {
      stroke(g, [[66, 10], [64, 150], [66, 290]], { w: 11, color: PAL.wood, alpha: 0.97, dry: 0.25, taper: [0, 0], tip: [1, 1], seed: 2 });
      for (let i = 0; i < 16; i++) {
        const u = i / 15;
        stroke(g, [[52 + u * 28, 288], [34 + u * 62 + (i % 3) * 3, 360], [20 + u * 90, 414 - (i % 4) * 4]], { w: 9, color: mix(PAL.ochre, PAL.umber, (i % 5) * 0.2), alpha: 0.92, dry: 0.5, taper: [0, 0.5], tip: [1, 0.2], seed: i + 3 });
      }
      stroke(g, [[44, 292], [66, 298], [88, 292]], { w: 7, color: PAL.umber, alpha: 0.95, seed: 20 });
      stroke(g, [[40, 306], [66, 312], [92, 306]], { w: 5, color: PAL.umber, alpha: 0.9, seed: 21 });
    },
  });
  broom.onClick = () => {
    broom.poke(s, 'surprised');
    broom.wobble(1.5);
    s.sfx('sneeze', { x: broom.x });
    s.burst('dust', broom.x, broom.y - 30, { n: 12, spread: 40 });
  };
}

class Ladle extends Actor {
  // A bamboo ladle that lives in the water jar. Woken, it rises to the shelf and offers its cup; it can carry a bowl down.
  constructor(s) {
    super({ name: 'ladle', x: JAR.x - 96, y: JAR.y - 318, z: 880 });
    this.s = s;
    this.home = { x: this.x, y: this.y };
    this.up = { x: SHELF.x0 - 78, y: SHELF.y + 4 };
    this.awake = false;
    this.open = 0;
    this._q = 0;
    this._qv = 0;
    this.state = 'home'; // home | up | down
    this.hit = (px, py) => Math.abs(px - this.x) < 64 && py > this.y - 60 && py < this.y + 70;
    this.bubbleUp = 90;
    this.cup = new Sprite({
      w: 120,
      h: 96,
      ax: 0.5,
      ay: 0.5,
      paint(g, w, h) {
        const body = [[18, 22], [24, 82], [96, 82], [102, 22]];
        solid(g, body, '#c9a36c');
        wash(g, body, { color: PAL.ochre, alpha: 0.5, spread: 0.01, seed: 2, grain: 0.5 });
        wash(g, [[18, 22], [24, 82], [44, 82], [40, 22]], { color: PAL.umber, alpha: 0.35, spread: 0.08, seed: 3 });
        wash(g, ellipsePoly(60, 22, 42, 9, 14), { color: PAL.woodDark, alpha: 0.85, spread: 0.02, seed: 4 });
        stroke(g, [[18, 22], [24, 82], [96, 82], [102, 22]], { w: 3.4, seed: 5, alpha: 0.88, step: 2 });
        stroke(g, ellipsePoly(60, 22, 42, 9, 18).concat([[102, 22]]), { w: 2.4, seed: 6, alpha: 0.85, taper: [0, 0], tip: [1, 1], core: 0 });
        line(g, [[20, 40], [100, 40]], { w: 2, color: PAL.umber, alpha: 0.6, seed: 7 });
      },
    });
    this.onClick = () => this.touched();
  }
  async touched() {
    const s = this.s;
    const t = s.ting;
    if (s.busy) return;
    if (t.y > 600 || !s.f.opened) {
      // nobody on the shelf to fetch: it is only a ladle being friendly
      this.awake = true;
      this._qv -= 4;
      s.voice('ladle', 'chat', { x: this.x });
      s.burst('drop', this.x, this.y + 30, { n: 3, spread: 14 });
      return;
    }
    if (this.state === 'home') {
      await s.cut(async () => {
        this.awake = true;
        this._qv -= 4;
        s.voice('ladle', 'wake', { x: this.x });
        s.sfx('drip', { x: this.x });
        s.burst('drop', this.x, this.y + 30, { n: 6, spread: 20 });
        await s.wait(0.4);
        await s.tween(this, { x: this.up.x, y: this.up.y }, 1.2, ease.io);
        this.state = 'up';
        this._qv -= 3;
        s.voice('ladle', 'happy', { x: this.x });
        s.stinger('step');
      });
      return;
    }
    if (this.state === 'up' && t.y < 600) {
      if (!(await s.approach('shelfA'))) return;
      await s.cut(async () => {
        // into the ladle, and down
        await t.hopTo(this.x, this.y + 6, { h: 50, dur: 0.4 });
        t.z = 879;
        this._qv += 4;
        await s.wait(0.25);
        const dy = JAR.y + 18 - this.y;
        const tx0 = t.x;
        const ty0 = t.y;
        const x0 = this.x;
        const y0 = this.y;
        s.sfx('creak', { x: this.x });
        await s.run(
          1.5,
          (k) => {
            this.x = x0 - 70 * Math.sin(Math.PI * k * 0.5);
            this.y = y0 + dy * k;
            t.x = tx0 + (this.x - x0);
            t.y = ty0 + dy * k;
            t.s = 0.78 + 0.22 * k;
          },
          ease.io,
        );
        t.z = null;
        await t.hopTo(s.walk.node('jar').x, s.walk.node('jar').y, { h: 46, dur: 0.4, node: 'jar' });
        s.voice('ladle', 'happy', { x: this.x });
        await s.wait(0.3);
        // the ladle goes home to its jar
        s.tween(this, { x: this.home.x, y: this.home.y }, 1.3, ease.io).then(() => (this.state = 'home'));
        // the first thing it sees down here: the scroll on the far wall
        t.lookAt(SCROLL.x, SCROLL.y + 200);
        t.dir = -1;
        await s.wait(0.7);
        t.lookAt(null);
      });
    }
  }
  update(dt) {
    this.open += ((this.awake ? 1 : 0) - this.open) * Math.min(1, dt * 10);
    this._qv += (-170 * this._q - 11 * this._qv) * dt;
    this._q += this._qv * dt;
  }
  draw(ctx, s) {
    ctx.save();
    // the handle: a long stick trailing down behind the cup, back toward the jar
    const hx = this.x + 44;
    const hy = this.y + 10;
    const ex = JAR.x - 36;
    const ey = JAR.y - 250;
    quickStroke(ctx, [[hx, hy], [(hx + ex) / 2 + 10, (hy + ey) / 2], [ex, ey]], { w: 12, color: PAL.wood, alpha: 0.97, taper: [0, 0], tip: [1, 1] });
    quickStroke(ctx, [[hx - 3, hy - 2], [(hx + ex) / 2 + 7, (hy + ey) / 2 - 2], [ex - 3, ey]], { w: 2, color: PAL.woodDark, alpha: 0.7, taper: [0, 0], tip: [1, 1] });
    ctx.translate(this.x, this.y);
    ctx.scale(1 - this._q * 0.6, 1 + this._q);
    this.cup.draw(ctx);
    drawEyes(ctx, 0, 14, { s: 1, gap: 26, open: this.open, look: [0, 0], mood: this.awake ? 'happy' : 'calm' });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'hut',
  act: 1,

  paint(P) {
    paintOutside(P.far);
    paintRoom(P.mid);
    paintFurniture(P.mid);
    // near: the dark edge of a beam and a hanging bunch of herbs, close to the eye
    const n = P.near;
    stroke(n, [[-60, 10], [600, -10], [1300, 6], [1980, -4]], { w: 70, color: PAL.ink, alpha: 0.92, dry: 0.3, taper: [0, 0], tip: [1, 1], seed: 3 });
    for (let i = 0; i < 9; i++) {
      const x = 150 + i * 9;
      stroke(n, [[190, 30], [x - 10, 110], [x - 30 + i * 6, 200 + (i % 3) * 16]], { w: 7, color: mix(PAL.mossDeep, PAL.umber, (i % 4) * 0.25), alpha: 0.9, dry: 0.4, taper: [0, 0.6], seed: i + 5 });
    }
    line(n, [[190, 20], [190, 60]], { w: 3, color: PAL.umber, seed: 2 });
  },

  setup(s) {
    s.f.fire = false;
    s.f.boiling = false;
    s.f.legend = 0;
    s.f.legendOn = false;
    s.f.legendSeen = false;
    s.f.opened = false; // has the bowl been touched for the first time?

    s.setWalk({
      nodes: {
        shelfA: [SHELF.x0 + 150, SHELF.y, 0.78],
        shelfB: [SHELF.x1 - 190, SHELF.y, 0.78],
        jar: [1240, 912, 1],
        mid: [1080, 930, 1.04],
        table: [760, 940, 1.04],
        stove: [640, 916, 1],
        basket: [330, 926, 1],
        sill: [SILL.x, SILL.y, 0.72],
      },
      edges: [
        ['shelfA', 'shelfB'],
        ['jar', 'mid'],
        ['mid', 'table'],
        ['table', 'stove'],
        ['stove', 'basket'],
      ],
    });

    // the scroll on the wall
    const scroll = s.sprite({ name: 'scroll', x: SCROLL.x, y: SCROLL.y, w: SCROLL.w, h: SCROLL.h, ay: 0, z: 3, paint: paintScroll });
    scroll.onClick = async () => {
      if (s.f.legendOn || s.busy) return;
      if (s.ting.y < 600) {
        // from up on the shelf it is too far to make out
        await s.think(s.ting, ['q']);
        return;
      }
      await s.cut(async () => {
        s.ting.face(SCROLL.x);
        s.ting.lookAt(SCROLL.x, SCROLL.y + 200);
        await playLegend(s);
        s.ting.lookAt(null);
      });
    };

    makeCups(s);
    makeHearth(s);
    makeShelfThings(s);
    s.f.ladle = s.add(new Ladle(s));
    s.f.hand = s.add(new Hand());

    // the water jar answers a knock
    s.actor({
      name: 'jarbody',
      x: JAR.x,
      y: JAR.y - 130,
      z: 3,
      hit: { w: 200, h: 240 },
      onClick: () => {
        s.sfx('plop', { x: JAR.x });
        s.ripple(JAR.x, JAR.y - 300, { r0: 10, r1: 60, squash: 0.24, color: PAL.water, dur: 0.8 });
      },
    });
    // the window: where the jackdaw went
    s.actor({
      name: 'window',
      x: WIN.x + WIN.w / 2,
      y: WIN.y + WIN.h / 2,
      z: 2,
      hit: { w: WIN.w, h: WIN.h + 40 },
      onClick: async () => {
        if (s.ting.y < 600) return s.think(s.ting, ['jackdaw', 'shard']);
        if (!(await s.approach('mid'))) return;
        await s.cut(async () => {
          // a brave jump, nowhere near
          const t = s.ting;
          t.lookAt(SILL.x, SILL.y);
          await s.run(0.5, (k) => (t.lift = Math.sin(Math.PI * k) * 120));
          t.lift = 0;
          t.bounce(1.2);
          s.sfx('tok', { x: t.x });
          await t.emote('sad');
          t.lookAt(null);
          await s.think(t, s.f.boiling ? ['kettle', 'arrow', 'window'] : ['window', 'q']);
        });
      },
    });

    // the bowl begins on the table, whole, asleep: the opening sets it on the shelf
    s.placeTing('shelfA', { item: null });
    const t = s.ting;
    t.awake = false;
    t.open = 0;
    t.whole = true;
    t.x = TABLE.x + 104;
    t.y = TABLE.y;
    t.s = 0.8;
    t.z = 751;
    t.pos = null;
    const ring = t.onClick;
    t.onClick = async () => {
      if (!s.f.opened) return firstTouch(s);
      return ring(s);
    };

    s.f.jackdaw = s.add(new Jackdaw({ x: 1040, y: 300, s: 0.2, dir: -1, visible: false, z: 480 }));
    s.f.shard = s.actor({
      name: 'shardbit',
      x: 0,
      y: 0,
      z: 950,
      visible: false,
      draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.fillStyle = PAL.glaze;
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-7, -9);
        ctx.lineTo(8, -8);
        ctx.lineTo(10, 3);
        ctx.lineTo(0, 12);
        ctx.lineTo(-8, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = PAL.cobalt;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-6, -3);
        ctx.lineTo(8, -2);
        ctx.stroke();
        ctx.restore();
      },
    });

    s.ambience({ room: 0.4, fire: 0.25, bubbles: 0.12 });
    s.music({ mode: 'gong', mood: 'home', density: 0.22 });
    s.game.audio?.space?.('room');
  },

  async enter(s) {
    const t = s.ting;
    const hand = s.f.hand;
    const jd = s.f.jackdaw;
    await s.wait(1.6);
    // a hand comes for the fourth bowl
    await s.tween(hand, { x: t.x + 10, y: t.y - 250 }, 1.5, ease.io);
    await s.wait(0.35);
    await s.tween(hand, { y: t.y - 204, grip: 0.5 }, 0.5, ease.io);
    // the jackdaw comes in out of the morning and lands on the sill
    jd.visible = true;
    jd.pose = 'fly';
    s.sfx('flap', { x: SILL.x });
    await s.run(
      0.7,
      (k) => {
        jd.x = 1040 + (SILL.x - 20 - 1040) * k;
        jd.y = 300 + (SILL.y - 300) * k - Math.sin(Math.PI * k) * 30;
        jd.s = 0.2 + 0.62 * k;
      },
      ease.out,
    );
    jd.pose = 'perch';
    jd._qv -= 4;
    await s.wait(0.25);
    await jd.caw(s, 2);
    // the hand starts; the bowl goes over the edge
    hand.shakeK = 1;
    hand.grip = 0;
    s.shake(5, 0.3);
    for (const c of s.f.cups) c.wake(4), (c.mood = 'surprised');
    const x0 = t.x;
    const y0 = t.y;
    const fx = 1150;
    const fy = 930;
    t.z = null;
    await s.run(0.62, (k) => {
      t.x = x0 + (fx - x0) * k;
      t.y = y0 + (fy - y0) * k * k;
      t.lean = k * 2.2;
      t.s = 0.8 + 0.24 * k;
    });
    t.lean = 0;
    t.whole = false;
    t.ringK = 1;
    t.bounce(1.6);
    s.sfx('ting', { tone: 'zhi', x: t.x, hard: true });
    s.sfx('crack', { x: t.x });
    s.shake(7, 0.35);
    s.ripple(t.x, t.y - 60, { r0: 30, r1: 190, squash: 0.3, dur: 1.0 });
    s.burst('glint', t.x + 40, t.y - 80, { n: 8, spread: 20 });
    // the shard skitters away across the boards
    const sh = s.f.shard;
    sh.visible = true;
    const sx0 = t.x + 36;
    const sy0 = t.y - 84;
    await s.run(0.7, (k) => {
      sh.x = sx0 + 170 * k;
      sh.y = sy0 + (940 - sy0) * k - Math.abs(Math.sin(Math.PI * k * 2.4)) * 46 * (1 - k);
      sh.rot = k * 9;
    });
    await s.wait(0.25);
    // and the jackdaw has it
    jd.dir = 1;
    await jd.flyTo(s, sh.x - 26, sh.y + 4, { dur: 0.5, arc: 60 });
    jd.s = 0.9;
    await s.wait(0.15);
    sh.visible = false;
    jd.carry = 'shard';
    s.burst('glint', jd.x + 26, jd.y - 50, { n: 5, spread: 8 });
    await s.wait(0.3);
    jd.dir = -1;
    jd.pose = 'fly';
    s.sfx('flap', { x: jd.x });
    const jx = jd.x;
    const jy = jd.y;
    await s.run(
      0.9,
      (k) => {
        jd.x = jx + (SILL.x + 30 - jx) * k;
        jd.y = jy + (330 - jy) * k - Math.sin(Math.PI * k) * 60;
        jd.s = 0.9 - 0.72 * k;
        jd.z = k > 0.6 ? 1 : 960;
      },
      ease.in,
    );
    jd.visible = false;
    await s.wait(0.5);
    for (const c of s.f.cups) c.mood = 'grumpy';
    // the hand picks the bowl up, turns it, finds the chip
    await s.tween(hand, { x: t.x + 6, y: t.y - 226 }, 0.9, ease.io);
    await s.tween(hand, { y: t.y - 118 * t.s - 60, grip: 0.7 }, 0.4, ease.io);
    hand.holding = t;
    await s.tween(hand, { y: 520, x: 1200 }, 0.8, ease.io);
    await s.wait(0.3);
    await s.tween(t, { lean: 0.5 }, 0.4, ease.io);
    await s.wait(0.5);
    await s.tween(t, { lean: -0.2 }, 0.5, ease.io);
    await s.wait(0.6);
    await s.tween(t, { lean: 0 }, 0.3, ease.io);
    s.voice('hermit', 'sad');
    await s.wait(0.5);
    // up on the shelf with the other things that are no longer used
    const node = s.walk.node('shelfA');
    await s.tween(hand, { x: node.x + 6, y: node.y - 118 * 0.78 - 110 }, 1.2, ease.io);
    await s.tween(t, { s: 0.78 }, 0.2);
    hand.holding = null;
    t.place(s.walk.at('shelfA'));
    t.bounce(0.6);
    s.sfx('tok', { x: t.x });
    await s.tween(hand, { grip: 0, y: hand.y - 40 }, 0.3);
    // and takes another bowl instead
    const other = s.f.cups[2];
    await s.tween(hand, { x: other.x + 8, y: other.y - 250 }, 1.1, ease.io);
    await s.tween(hand, { y: other.y - 170, grip: 0.7 }, 0.4, ease.io);
    other.mood = 'happy';
    other.wake(5);
    s.voice('cup', 'happy', { x: other.x });
    const hy = hand.y;
    const oy = other.y;
    await s.run(
      1.5,
      (k) => {
        hand.x = other.x + 8 + (2150 - other.x) * k;
        hand.y = hy + (-300 - hy) * k;
        other.x = hand.x - 8;
        other.y = oy + (hand.y - hy);
      },
      ease.in,
    );
    other.visible = false;
    for (const c of s.f.cups) c.sleep();
    await s.wait(1.0);
    // now it is quiet, and the bowl is alone up there with its eyes shut: the first touch is the player's
    s.f.waiting = true;
  },

  drawFront(ctx, s) {
    drawLegend(ctx, s);
    // until the first touch, a slow ring breathes around the sleeping bowl
    if (s.f.waiting && !s.f.opened) {
      const t = s.ting;
      const k = (s.t * 0.4) % 1;
      ctx.save();
      ctx.strokeStyle = rgba(PAL.gold, 0.6 * (1 - k));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y - 40, 62 + k * 40, (62 + k * 40) * 0.8, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // firelight on the floor, stronger once the stove is fed
    const f = s.f.stove.fire;
    const fl = 0.85 + 0.15 * Math.sin(s.t * 9) * Math.sin(s.t * 3.7);
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    glow(ctx, STOVE.x, STOVE.y - 20, 420 + 260 * f, PAL.ember, (0.25 + 0.5 * f) * fl);
    ctx.restore();
  },

  async onRing(s) {
    // a ring wakes whatever is near, for a moment
    const t = s.ting;
    for (const a of s.actors) if (a.wake && a.sleepy && Math.hypot(a.x - t.x, a.y - t.y) < 420) a.wake(2);
    if (t.y > 600) for (const c of s.f.cups) if (c.visible && Math.abs(c.x - t.x) < 420) c.wobble(1);
  },

  hint(s) {
    const t = s.ting;
    if (!s.f.opened) return null;
    if (t.y < 600) return ['cup', 'arrow', 'ladle'];
    if (!s.f.fire) return t.has('coal') ? ['coal', 'arrow', 'stove'] : ['coal', 'arrow', 'cup'];
    return ['cup', 'arrow', 'kettle', 'arrow', 'window'];
  },

  solve: [
    async (s) => {
      await s.until(() => s.f.waiting);
      await s.click('ting');
    },
    async (s) => {
      await s.click('ladle');
      await s.click('ladle');
    },
    async (s) => s.click('basket'),
    async (s) => {
      await s.click('stove');
      await s.until(() => s.f.boiling);
    },
    async (s) => s.click('kettle'),
  ],
};

async function firstTouch(s) {
  if (!s.f.waiting || s.busy) return;
  s.f.opened = true;
  await s.cut(async () => {
    const t = s.ting;
    // the eyes open
    t.awake = true;
    t.bounce(0.8);
    s.sfx('ting', { tone: 'zhi', x: t.x, soft: true });
    s.ripple(t.x, t.y - 70, { r0: 30, r1: 130, squash: 0.3, dur: 1 });
    await s.wait(1.1);
    t.lookAt(t.x - 300, t.y);
    await s.wait(0.6);
    t.lookAt(t.x + 300, t.y);
    await s.wait(0.6);
    // it finds the gap in its rim, and remembers who has the piece
    t.lookAt(t.x + 60 * t.dir, t.y - 140);
    await t.emote('sad');
    t.lookAt(WIN.x + 150, WIN.y + 100);
    await s.think(t, ['jackdaw', 'shard'], { dur: 3 });
    t.lookAt(null);
  });
}

/**
 * The hut's parts, for scene 16 (the same room at the next dawn). The makers read and write their state on s.f
 * (fire, boiling, kettleDry, stove, kettle, lid, cups, ladle, hand).
 */
export const HUT = { WIN, SILL, FLOOR, TABLE, STOVE, KETTLE, SHELF, JAR, SCROLL, SKY, paintOutside, paintRoom, paintFurniture, paintScroll, makeCups, makeHearth, makeShelfThings, Ladle, Hand, boil, solid };
