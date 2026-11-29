// Act four, scene fifteen: THE WATERS. The garden again, on the last night.
//
// The bowl comes home through the round gate with its own missing piece riding in its chip, lit from inside by a drop of
// the Circle's light. Everybody is asleep and all is well: the snail beside the gate at the end of its silver trail, the
// jackdaw on the wall with its head under its wing, the frog on the basin, water running, the bamboo going tok.
//
//   1. The stone lantern asked for a light in the morning. Fireflies drift over the moss, and one will ride in the bowl:
//      but the bowl holds one thing. Set the shard down in still water (the basin, or any puddle), where it shines like a
//      small moon and the fireflies come to look. Catch one. Give it to the lantern, which wakes at last and glows.
//   2. Take the shard up again. The other fireflies, who love a light, follow it. At the well the bowl cannot reach the
//      bucket: the fireflies carry the piece across.
//   3. Ring (the bowl has its voice back now that it is empty), or touch the well: the bucket goes down, the light goes
//      out of the garden, and when it reaches the water far below a moon appears in every water there is: basin, puddles,
//      the dew on the snail's trail, the drops under the eaves, the frog's eye. One moon, ten thousand waters.
//   4. The bowl looks into the well, finds a drop caught in its own chip with the moon in it, and is glad.
//   5. Home: up to the window, and in.
//
// How the night is made: the engine multiplies a deep blue over everything (`tint`), and then draws actors that have
// `light: true`. Nearly all the light here is drawn by four such actors: `glows` (pools of light on the ground: they undo
// the tint where a lamp is near, with a colour-dodge), `waters` (the dew and then the moons), the fireflies, and
// `tingLight` (what the bowl carries). The garden itself is the morning's, painted by the same functions.

import { PAL, rgba } from '../art/palette.js';
import { stroke, wash, line, quickStroke, quickBlob, ellipsePoly, glow, makeCanvas } from '../art/brush.js';
import { puddle } from '../art/landscape.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Enso } from '../cast/enso.js';
import { CHIP } from '../cast/ting.js';
import { GARDEN } from './s02_garden.js';

const { GATE, SPOUT, PIVOT, BASIN, CIRCLE } = GARDEN;

const NIGHT = { color: '#22365e', alpha: 0.78 };
/** A colour-dodge with this colour undoes the night tint exactly: it is 1 - (1 - alpha + alpha * tint). */
const UNTINT = '#ac9d7d';
const WARM = '#b8935e'; // the same, leaning to lamp light
const FLY = '#d8e86a';
const FLY_CORE = '#f4ffb0';

const WELL = { x: 1340, y: 866, beam: 572, mouth: { x: 1340, y: 792, rx: 80, ry: 17 } };
const ROPE = 156; // from the beam to the top of the bucket's handle
const LANTERN = { x: 1010, y: 862, win: { x: 1010, y: 679 } };
const FROG_AT = { x: BASIN.x + 96, y: BASIN.y - 20 };
const SNAIL_AT = { x: GATE.x + 204, y: GATE.y + 104 + 44 };
const JD = { x: 1420, y: 479 };
const WALL_TOP = (x) => 502 - (x - 430) * 0.02;

/** Still waters where the shard can rest. `stand` is where the bowl stands to reach it. */
const SPOTS = [
  { name: 'basin', x: BASIN.x - 6, y: BASIN.y - 32, rx: 66, stand: 'basin', r: 10 },
  { name: 'puddleA', x: 1300, y: 918, rx: 74, ry: 13, stand: { x: 1215, y: 900 }, r: 8, seed: 3 },
  { name: 'puddleB', x: 628, y: 962, rx: 62, ry: 11, stand: { x: 552, y: 904 }, r: 7.5, seed: 5 },
  { name: 'puddleC', x: 212, y: 956, rx: 58, ry: 11, stand: 'under', r: 7, seed: 8 },
];

// ------------------------------------------------------------------ pictograms

function pen(c, w, color = PAL.ink) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
function poly(c, pts, close = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) c.lineTo(p[0], p[1]);
  if (close) c.closePath();
}
registerIcon('waters:fly', (c, t = 0) => {
  const f = 0.65 + 0.35 * Math.sin(t * 4);
  glow(c, 0, 8, 30, FLY, 0.8 * f);
  c.fillStyle = rgba(PAL.inkPale, 0.75);
  for (const sgn of [-1, 1]) {
    c.beginPath();
    c.ellipse(sgn * 10, -9, 11, 5, sgn * 0.6, 0, TAU);
    c.fill();
  }
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.ellipse(0, -3, 5, 9, 0, 0, TAU);
  c.fill();
  c.fillStyle = FLY_CORE;
  c.beginPath();
  c.ellipse(0, 9, 6.5, 8, 0, 0, TAU);
  c.fill();
  pen(c, 2);
  c.stroke();
});
registerIcon('waters:lantern', (c) => {
  c.fillStyle = PAL.inkPale;
  pen(c, 2.6);
  poly(c, [[-26, -8], [-15, -20], [0, -27], [15, -20], [26, -8]]);
  c.fill();
  c.stroke();
  c.beginPath();
  c.rect(-11, -8, 22, 18);
  c.fill();
  c.stroke();
  c.fillStyle = PAL.ink;
  c.fillRect(-4, -3, 8, 9);
  c.fillStyle = PAL.inkPale;
  c.beginPath();
  c.rect(-5, 10, 10, 13);
  c.fill();
  c.stroke();
  poly(c, [[-15, 27], [-11, 22], [11, 22], [15, 27]]);
  c.fill();
  c.stroke();
});
registerIcon('waters:basin', (c) => {
  c.fillStyle = PAL.inkPale;
  pen(c, 2.8);
  poly(c, [[-27, -6], [-20, 18], [20, 18], [27, -6]]);
  c.fill();
  c.stroke();
  c.fillStyle = PAL.water;
  c.beginPath();
  c.ellipse(0, -6, 27, 8.5, 0, 0, TAU);
  c.fill();
  c.stroke();
  pen(c, 2, '#ffffff');
  c.beginPath();
  c.ellipse(-4, -6, 11, 3, 0, 0.3, 2.6);
  c.stroke();
});
registerIcon('waters:bucket', (c) => {
  pen(c, 2.6, PAL.umber);
  poly(c, [[0, -30], [0, -14]], false);
  c.stroke();
  poly(c, [[-13, -2], [0, -15], [13, -2]], false);
  c.stroke();
  c.fillStyle = PAL.wood;
  pen(c, 2.8);
  poly(c, [[-16, -3], [-12, 24], [12, 24], [16, -3]]);
  c.fill();
  c.stroke();
  pen(c, 2.2, PAL.inkSoft);
  poly(c, [[-15, 4], [15, 4]], false);
  c.stroke();
  poly(c, [[-13, 17], [13, 17]], false);
  c.stroke();
});
registerIcon('waters:home', (c) => {
  // the window, and the hearth behind it
  c.save();
  c.beginPath();
  c.rect(-20, -12, 40, 34);
  c.clip();
  c.fillStyle = PAL.inkWarm;
  c.fillRect(-20, -12, 40, 34);
  glow(c, -8, 20, 30, PAL.ember, 0.9);
  c.restore();
  pen(c, 4, PAL.woodDark);
  c.strokeRect(-20, -12, 40, 34);
  pen(c, 5, PAL.wood);
  poly(c, [[-26, 24], [26, 24]], false);
  c.stroke();
  pen(c, 5, PAL.umber);
  poly(c, [[-30, -18], [0, -27], [30, -18]], false);
  c.stroke();
});

// ------------------------------------------------------------------ light

/** A pool of light: where it falls, the night's tint is lifted and things show their day colours. */
function pool(ctx, x, y, r, k, color = UNTINT) {
  if (k <= 0.004 || r <= 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, Math.min(1, k)));
  g.addColorStop(0.4, rgba(color, Math.min(1, k) * 0.55));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'color-dodge';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

let MOON = null;
/** A small moon: soft at the edge, with its halo. Painted once, then stamped. */
function drawMoon(ctx, x, y, r, a = 1) {
  if (r <= 0.05 || a <= 0.004) return;
  if (!MOON) {
    MOON = makeCanvas(128, 128);
    const g = MOON.getContext('2d');
    glow(g, 64, 64, 62, PAL.goldPale, 0.5);
    glow(g, 64, 64, 30, PAL.white, 0.55);
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 13);
    d.addColorStop(0, PAL.white);
    d.addColorStop(0.78, PAL.white);
    d.addColorStop(1, rgba(PAL.white, 0));
    g.fillStyle = d;
    g.fillRect(48, 48, 32, 32);
  }
  const k = r / 12;
  ctx.globalAlpha = a;
  ctx.drawImage(MOON, x - 64 * k, y - 64 * k, 128 * k, 128 * k);
  ctx.globalAlpha = 1;
}

/** The shard's outline, about its own middle (19 wide, 17 tall). */
function shardPath(c) {
  c.beginPath();
  c.moveTo(-9.5, -5);
  c.lineTo(-6, 2.5);
  c.lineTo(-1, 9.5);
  c.lineTo(5, 1);
  c.lineTo(9.5, -8);
  c.quadraticCurveTo(0, -3.5, -9.5, -5);
  c.closePath();
}
function drawShard(ctx, x, y, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? 0);
  ctx.scale(o.sx ?? 1, o.sy ?? 1);
  shardPath(ctx);
  ctx.fillStyle = PAL.white;
  ctx.fill();
  ctx.strokeStyle = rgba(PAL.gold, 0.9);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/** A point given in the bowl's own coordinates (see ting.js), on the stage. Follows the lean and the hop. */
function bowlPoint(t, lx, ly) {
  const c = Math.cos(t.lean);
  const sn = Math.sin(t.lean);
  const py = ly + 26;
  return { x: t.x + (lx * c - py * sn) * t.s * t.dir, y: t.y + (lx * sn + py * c - 26 - t.lift) * t.s };
}
/** Draw in the bowl's own coordinates, with the transform Ting.draw uses (so that what is drawn sits in the bowl). */
function inBowl(ctx, t, time, fn) {
  const walk = t.walking ? 1 : 0;
  const bob = walk ? -Math.abs(Math.sin(t.phase)) * 3.5 : Math.sin(time * 1.7) * 0.8;
  const sway = walk ? Math.sin(t.phase) * 0.045 : 0;
  ctx.save();
  ctx.translate(t.x, t.y - t.lift * t.s);
  ctx.scale(t.s * t.dir, t.s);
  ctx.translate(0, -26 + bob);
  ctx.rotate(t.lean + sway);
  ctx.scale(1 - t._q * 0.7, 1 + t._q);
  ctx.translate(0, 26);
  ctx.globalAlpha *= t.alpha;
  fn();
  ctx.restore();
}

/** Where light is coming from just now: [{ x, y, r, k }]. The dew answers it. */
function lamps(s) {
  const L = [];
  const t = s.ting;
  if (t && t.has('shard')) {
    const c = bowlPoint(t, CHIP.x, CHIP.y);
    L.push({ x: c.x, y: c.y + 40, r: 330, k: 1 });
  }
  if (s.f.rest) L.push({ x: s.f.rest.x, y: s.f.rest.y, r: 380, k: s.f.restK });
  if (s.f.fly.on) L.push({ x: s.f.fly.x, y: s.f.fly.y + 30, r: 260, k: 0.9 });
  if (s.f.inBucket && s.f.depth < 1) L.push({ x: WELL.x, y: WELL.mouth.y, r: 330 * (1 - s.f.depth), k: s.f.bucketK * (1 - s.f.depth) });
  if (s.f.lit > 0) L.push({ x: LANTERN.win.x, y: LANTERN.win.y + 120, r: 300, k: 0.7 * s.f.lit });
  return L;
}
function litBy(L, x, y) {
  let m = 0;
  for (const l of L) {
    const k = l.k * (1 - Math.hypot(x - l.x, (y - l.y) * 1.25) / l.r);
    if (k > m) m = k;
  }
  return m;
}

// ------------------------------------------------------------------ painting

/** Water has run all day: the basin has spilled over, and the low places of the path have kept what came to them. */
function paintPuddles(g) {
  for (const p of SPOTS) {
    if (!p.ry) continue;
    wash(g, ellipsePoly(p.x, p.y + 2, p.rx * 1.16, p.ry * 1.5, 14), { color: PAL.inkSoft, alpha: 0.26, spread: 0.1, seed: p.seed }); // wet earth
    puddle(g, p.x, p.y, p.rx, p.ry, { seed: p.seed, alpha: 0.55 });
    const lip = [];
    for (let a = 0.15; a <= Math.PI - 0.15; a += 0.3) lip.push([p.x + Math.cos(a) * p.rx, p.y + Math.sin(a) * p.ry]);
    stroke(g, lip, { w: 2.6, alpha: 0.6, dry: 0.4, seed: p.seed + 1, core: 0 });
  }
}

// ------------------------------------------------------------------ the waters: dew, and then moons

/** Every water in the garden that can hold a moon, as { x, y, r, layer, big }. Those that move are added by the actor. */
function gatherWaters(s) {
  const R = rng(1515);
  const W = [];
  const add = (x, y, r, o = {}) => W.push({ x, y, r, ph: R.r(TAU), tw: R.r(0.7, 1.9), late: R.r(0, 0.18), layer: 'mid', ...o });
  for (const p of SPOTS) add(p.x - 4, p.y - 1, p.r, { big: true, late: 0, spot: p });
  // the snail's silver trail
  const trail = s.f.trail;
  for (let i = 1; i < trail.length; i++) {
    if (i % 2 && R.chance(0.5)) continue;
    add(trail[i][0] + R.r(-5, 5), trail[i][1] + R.r(-4, 3), R.r(1.3, 2.7));
  }
  // the moss cushions, and the floor
  const behindLantern = (x, y) => Math.abs(x - LANTERN.x) < 70 && y < 862;
  for (const [mx, my, mw, mh, n] of [[1000, 866, 300, 34, 26], [1420, 1000, 260, 40, 30], [360, 1010, 240, 36, 28]]) {
    for (let i = 0; i < n; i++) {
      const a = R.r(TAU);
      const d = Math.sqrt(R.f());
      const x = mx + Math.cos(a) * mw * 0.47 * d;
      const y = my + Math.sin(a) * mh * 0.8 * d;
      if (!behindLantern(x, y)) add(x, y, R.r(1.1, 2.5));
    }
  }
  for (let i = 0; i < 46; i++) add(R.r(40, 1880), R.r(950, 1066), R.r(0.9, 2.1));
  for (let i = 0; i < 16; i++) add(R.r(500, 1560), R.r(790, 850), R.r(0.9, 1.6), { skip: true });
  // grass along the foot of the wall
  for (let i = 0; i < 26; i++) {
    const x = R.r(450, 1950);
    if (Math.abs(x - GATE.x) < 150 || Math.abs(x - WELL.x) < 120 || Math.abs(x - LANTERN.x) < 70 || (x > 560 && x < 830)) continue;
    add(x, 770 - R.r(2, 20), R.r(1, 1.8));
  }
  // drops hanging under the coping of the wall, under the thatch of the hut, under the roof of the well
  for (let x = 462; x < 1990; x += R.r(34, 74)) add(x, WALL_TOP(x) + 21, R.r(1.2, 2.1));
  for (let i = 5; i < 46; i += R.i(2, 4)) {
    const u = i / 45;
    add(-70 + u * 640 + 22, 96 + u * 150 + R.r(50, 64), R.r(1.4, 2.4));
  }
  for (const u of [0.04, 0.2, 0.37, 0.52, 0.66, 0.82, 0.97]) add(1210 + u * 260 + (u - 0.5) * 14, 570 + Math.abs(u - 0.5) * 70, R.r(1.4, 2.2));
  // on the stones, the lantern's roof, the lips of things
  s.f.stones.forEach((st, i) => add(st.x + 20 - i * 9, st.y - 23, 2));
  for (const [dx, dy] of [[-46, -264], [8, -276], [56, -260], [-30, -34], [34, -32]]) add(LANTERN.x + dx, LANTERN.y + dy, 1.7);
  add(BASIN.x - 84, BASIN.y - 4, 1.8);
  add(BASIN.x + 62, BASIN.y - 10, 1.6);
  add(WELL.x - 70, WELL.y - 12, 1.9);
  add(WELL.x + 64, WELL.y - 50, 1.7);
  add(914, 838, 1.8);
  add(1486, 754, 1.9);
  add(1760, 742, 1.6);
  add(1742, 760, 1.4);
  // far off, beyond the wall and through the gate: the stream, the paddies, the canal
  for (const [x, y] of [[872, 462], [905, 474], [948, 458], [1006, 470], [1500, 452], [1548, 468], [1612, 458], [1672, 471], [1735, 455], [1586, 742], [1622, 720], [1604, 700], [1640, 748]]) {
    add(x, y, R.r(0.9, 1.4), { layer: 'far', late: R.r(0.1, 0.5) });
  }
  // near the eye: the pine bough, the ferns in the corners
  for (const [x, y, r] of [[1600, 100, 70], [1690, 130, 80], [1730, 205, 74], [1800, 90, 78], [1900, 80, 84], [1850, 170, 70]]) {
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + R.r(-1.5, 1.5);
      const len = r * R.r(0.75, 1);
      add(x + Math.cos(a) * len, y + Math.sin(a) * len + 3, R.r(2, 3.4), { layer: 'near' });
    }
  }
  for (const [x, y, r] of NEAR_DEW) add(x, y, r, { layer: 'near' });
  return W;
}
/** Drops on the near ferns and grass, placed by eye on the fronds. */
const NEAR_DEW = [
  [22, 1012, 4.2], [70, 1000, 3.4], [112, 1024, 3.8], [8, 1048, 3.2], [140, 1046, 3], [58, 1052, 4.4],
  [1668, 1012, 3.6], [1706, 992, 4.2], [1742, 1022, 3.4], [1790, 1010, 4], [1836, 990, 4.6], [1880, 1026, 3.8], [1900, 1000, 3.2], [1812, 1050, 4.2], [1690, 1056, 3],
];

class Waters extends Actor {
  constructor(s) {
    super({ name: 'waters', light: true, z: 3000 });
    this.list = gatherWaters(s);
  }

  draw(ctx, s) {
    const f = s.f;
    const t = s.t;
    const L = lamps(s);
    const ting = s.ting;
    const par = s._par || [0, 0];
    const on = f.moons ? t - f.moonT : -1;
    const trem = f.tremble;
    const swell = 1 + f.pulse * 0.35;
    const breath = 0.84 + 0.16 * Math.sin(t * 0.7); // the Enso's own breath (see enso.js): one moon, so one breathing
    const hidden = (x, y) => ting && y < ting.y - 2 && Math.abs(x - ting.x) < 62 * ting.s && y > ting.y - 126 * ting.s;
    ctx.save();
    for (const w of this.list) {
      let x = w.x;
      let y = w.y;
      if (w.layer === 'near') {
        x -= par[0] * 34;
        y -= par[1] * 14;
      } else if (w.layer === 'far') {
        x += par[0] * 22;
        y += par[1] * 10;
      } else if (hidden(x, y)) continue;
      if (w.spot && f.rest === w.spot) continue; // the shard itself is lying here
      const tw = 0.8 + 0.2 * Math.sin(t * w.tw + w.ph);
      const k = on < 0 ? 0 : clamp((on - w.late) / 0.55);
      if (k < 1) {
        // dew in the dark: it catches a little of the sky, and more of any light that comes near
        const lit = w.layer === 'mid' ? litBy(L, x, y) : 0;
        const a = w.big ? 0 : (w.skip ? 0 : 0.1 + 0.08 * tw) + lit * (0.5 + 0.3 * tw);
        if (a > 0.02) {
          ctx.globalAlpha = Math.min(1, a) * (1 - k);
          ctx.fillStyle = lit > 0.05 ? PAL.white : '#c9d8e6';
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.9, w.r * (0.45 + 0.4 * lit)), 0, TAU);
          ctx.fill();
          if (lit > 0.3 && w.r > 1.6) glow(ctx, x, y, w.r * 5, PAL.goldPale, 0.3 * lit * (1 - k));
        }
      }
      if (k > 0) {
        const q = trem * Math.sin(t * 21 + w.ph * 3);
        const pop = k < 1 ? ease.back(k) : 1;
        const r = w.r * pop * swell * (w.big ? 1 : 0.94 + 0.12 * breath);
        if (w.big) {
          // the glitter under a moon that lies on open water
          ctx.globalAlpha = 0.5 * k;
          ctx.strokeStyle = PAL.white;
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            const yy = y + r * (0.9 + i * 0.42) + q * 2;
            const hw = r * (0.9 - i * 0.22) * (0.75 + 0.25 * Math.sin(t * 2.3 + i * 2 + w.ph)) * (1 + Math.abs(q));
            if (w.spot && Math.abs(yy - w.spot.y) > (w.spot.ry ?? 12) - 1) continue;
            ctx.beginPath();
            ctx.moveTo(x - hw + q * 4, yy);
            ctx.lineTo(x + hw + q * 4, yy);
            ctx.stroke();
          }
        }
        drawMoon(ctx, x + q * w.r * 0.5, y + Math.abs(q) * w.r * 0.2, r, k * (w.big ? 1 : breath * (0.93 + 0.07 * tw)));
      }
    }
    ctx.restore();
    if (on >= 0) this._moving(ctx, s, clamp(on / 0.55), swell);
    else this._movingDark(ctx, s, L);
  }

  /** Waters that move about: the frog's eyes, the snail's, the mouth of the tipping bamboo, the lip of the spout. */
  _spots(s) {
    const out = [];
    const frog = s.f.frog;
    for (const dx of [-12, 12]) out.push([frog.x + dx - 1.2, frog.y - 40 * frog.sy - 1.6, 1.9]);
    const sn = s.f.snail;
    if (sn.out > 0.6) {
      const len = 104 * sn.out;
      const hx = 40 + len;
      const hy = -38 * sn.out;
      const wave = Math.sin(s.t * 2.2) * 0.12;
      for (const [dx, a] of [[-6, -0.25 + wave], [14, 0.25 - wave]]) out.push([sn.x - (hx + dx + Math.sin(a) * 46 * sn.out - 2), sn.y + hy - Math.cos(a) * 46 * sn.out - 1, 2.6]);
    }
    const tip = s.f.tip;
    if (tip.phase === 'wait') out.push([PIVOT.x - Math.cos(tip.rot) * 82, PIVOT.y - Math.sin(tip.rot) * 82 - 2, 2.6]);
    out.push([SPOUT.x + 2, SPOUT.y + 13, 1.8]);
    return out;
  }
  _moving(ctx, s, k, swell) {
    const pop = k < 1 ? ease.back(k) : 1;
    for (const [x, y, r] of this._spots(s)) drawMoon(ctx, x, y, r * pop * swell, k);
    // the thread of water from the spout carries it down in pieces
    const tip = s.f.tip;
    const y1 = tip.phase === 'wait' ? PIVOT.y - Math.sin(tip.rot) * 84 - 4 : BASIN.y - 24;
    for (let i = 0; i < 3; i++) {
      const u = (s.t * 1.7 + i / 3) % 1;
      drawMoon(ctx, SPOUT.x + 2 + u * u * 6, SPOUT.y + 8 + (y1 - SPOUT.y - 8) * u, 1.5, k * Math.sin(Math.PI * u));
    }
  }
  _movingDark(ctx, s, L) {
    ctx.save();
    ctx.fillStyle = PAL.white;
    for (const [x, y, r] of this._spots(s)) {
      const lit = litBy(L, x, y);
      if (lit < 0.05) continue;
      ctx.globalAlpha = Math.min(1, lit * 0.9);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the lamps

/** Pools of light on the garden: the hearth behind the window, the lantern once it is lit, the shard wherever it rests, the well. */
class Glows extends Actor {
  constructor() {
    super({ name: 'glows', light: true, z: 100 });
  }

  draw(ctx, s) {
    const f = s.f;
    const t = s.t;
    // attention is a little light: where a touch fell, the dark lifts for a moment
    for (const l of f.looks) {
      const k = l.age / l.dur;
      pool(ctx, l.x, l.y, l.r, 0.5 * Math.min(1, k * 8) * (1 - k) * (1 - k));
    }
    // the hearth, burnt low
    const hk = f.hearth * (0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.1));
    ctx.save();
    ctx.beginPath();
    ctx.rect(137, 405, 190, 154);
    ctx.clip();
    glow(ctx, 176, 566, 190, PAL.ember, 0.5 * hk);
    glow(ctx, 170, 560, 70, PAL.gamboge, 0.3 * hk);
    ctx.restore();
    pool(ctx, 232, 560, 130, 0.22 * hk, WARM);

    // the lantern
    if (f.lit > 0) {
      const lk = f.lit * (0.86 + 0.14 * Math.sin(t * 2.1) + f.flare * 0.5);
      const w = LANTERN.win;
      pool(ctx, w.x, w.y + 70, 330, 0.8 * lk, WARM);
      glow(ctx, w.x, w.y, 170, '#f0a24a', 0.2 * lk);
      ctx.fillStyle = rgba('#ffe9a8', Math.min(1, 0.95 * f.lit));
      ctx.fillRect(w.x - 14, w.y - 15, 28, 30);
      glow(ctx, w.x, w.y, 44, '#fff3c4', 0.9 * lk);
      // whoever lives there now
      const fx = w.x + Math.sin(t * 1.3) * 7;
      const fy = w.y + 3 + Math.sin(t * 2.1) * 6;
      ctx.fillStyle = rgba(PAL.umber, 0.75 * f.lit);
      ctx.beginPath();
      ctx.ellipse(fx, fy, 2.2, 3.4, 0.2, 0, TAU);
      ctx.fill();
    }

    // the shard, resting in still water
    if (f.rest) {
      const p = f.rest;
      const k = f.restK;
      const b = 0.88 + 0.12 * Math.sin(t * 1.6) + f.pulse * 0.4;
      pool(ctx, p.x, p.y - 26, 400 * k, 0.95 * k * b);
      glow(ctx, p.x, p.y, 170 * k, PAL.goldPale, 0.4 * k * b);
      glow(ctx, p.x, p.y, 34 * k, PAL.white, 0.95 * k * b);
      const q = f.tremble * Math.sin(t * 21);
      drawShard(ctx, p.x + q * 2, p.y, { rot: 0.5, sy: 0.6, sx: 0.95 + q * 0.06 });
      ctx.save();
      ctx.strokeStyle = rgba(PAL.white, 0.6 * k);
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const hw = (26 - i * 6) * (0.7 + 0.3 * Math.sin(t * 2.3 + i * 2));
        const yy = p.y + 7 + i * 3.4;
        if (Math.abs(yy - p.y) > (p.ry ?? 12) - 1) continue;
        ctx.beginPath();
        ctx.moveTo(p.x - hw, yy);
        ctx.lineTo(p.x + hw, yy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // the bucket with the shard in it, and the well as the light goes down
    const m = WELL.mouth;
    if (f.inBucket && !f.moons) {
      const bk = f.bucketK * (0.9 + 0.1 * Math.sin(t * 1.6) + f.pulse * 0.4);
      const bucket = f.bucket;
      const by = WELL.beam + ROPE + 28 + bucket.drop;
      const bx = WELL.x - Math.sin(bucket.sw) * (ROPE + 28);
      const up = 1 - f.depth;
      if (bucket.drop < 46) {
        // over the brim
        pool(ctx, bx, by, 380, 0.95 * bk);
        glow(ctx, bx, by, 150, PAL.goldPale, 0.42 * bk);
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(1, 0.34);
        glow(ctx, 0, 0, 36, PAL.white, 0.95 * bk);
        ctx.restore();
        glow(ctx, bx, by - 6, 26, PAL.white, 0.5 * bk);
      } else {
        // out of the mouth of the well, less and less
        pool(ctx, m.x, m.y - 30, 60 + 320 * up, 0.9 * bk * up);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, TAU);
        ctx.clip();
        ctx.translate(m.x, m.y + 4);
        ctx.scale(1, m.ry / m.rx);
        glow(ctx, 0, 0, m.rx * (0.25 + 0.95 * up), PAL.goldPale, 0.95 * bk * (0.1 + 0.9 * up));
        glow(ctx, 0, 0, m.rx * (0.1 + 0.5 * up), PAL.white, 0.8 * bk * up);
        ctx.restore();
        ctx.save();
        ctx.translate(m.x, m.y - 6);
        ctx.scale(1, 0.5);
        glow(ctx, 0, 0, 150 * (0.3 + 0.7 * up), PAL.goldPale, 0.3 * bk * up);
        ctx.restore();
      }
    }
    if (f.moons) {
      // far down, the moon in the well; and a breath of its light coming up
      const k = clamp((t - f.moonT) / 1.2);
      const b = 0.9 + 0.1 * Math.sin(t * 1.1) + f.pulse * 0.4;
      pool(ctx, m.x, m.y - 40, 300, 0.5 * k * b);
      const sh = ctx.createLinearGradient(0, m.y, 0, m.y - 250);
      sh.addColorStop(0, rgba(PAL.goldPale, 0.2 * k * b));
      sh.addColorStop(1, rgba(PAL.goldPale, 0));
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.moveTo(m.x - m.rx * 0.9, m.y);
      ctx.lineTo(m.x - m.rx * 1.25, m.y - 250);
      ctx.lineTo(m.x + m.rx * 1.25, m.y - 250);
      ctx.lineTo(m.x + m.rx * 0.9, m.y);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, TAU);
      ctx.clip();
      ctx.translate(m.x, m.y + 5);
      ctx.scale(1, m.ry / m.rx);
      glow(ctx, 0, 0, m.rx * 0.9, PAL.goldPale, 0.34 * k * b);
      ctx.restore();
      drawMoon(ctx, m.x - 12 + f.tremble * Math.sin(t * 21) * 2, m.y + 6, 4.2 * (k < 1 ? ease.back(k) : 1) * (1 + f.pulse * 0.35), k);
    }
  }
}

/** What the bowl carries, drawn again as light: Ting itself is painted before the night falls over the picture. */
class TingLight extends Actor {
  constructor() {
    super({ name: 'tingLight', light: true, z: 7000 });
  }

  draw(ctx, s) {
    const t = s.ting;
    if (!t || !t.visible || t.alpha <= 0.01) return;
    const f = s.f;
    const time = s.t;
    if (t.has('shard')) {
      const c = bowlPoint(t, CHIP.x, CHIP.y);
      const b = 0.86 + 0.14 * Math.sin(time * 1.6) + f.pulse * 0.4;
      pool(ctx, c.x, c.y + 10, 360 * t.s, 0.95 * b * t.alpha);
      inBowl(ctx, t, time, () => {
        glow(ctx, CHIP.x, CHIP.y, 120, PAL.goldPale, 0.5 * b);
        glow(ctx, CHIP.x, CHIP.y, 30, PAL.white, 0.9 * b);
        drawShard(ctx, 34, -76);
      });
    } else if (t.has('firefly')) {
      const c = bowlPoint(t, 0, -100);
      const b = 0.55 + 0.45 * Math.sin(time * 3.2);
      pool(ctx, c.x, c.y, 150 * t.s, 0.45 * b, '#7a7a52');
      inBowl(ctx, t, time, () => {
        const x = Math.sin(time * 1.9) * 16;
        const y = -112 + Math.sin(time * 2.7) * 7;
        glow(ctx, x, y, 52, FLY, 0.6 * b);
        ctx.fillStyle = FLY_CORE;
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, TAU);
        ctx.fill();
      });
    } else if (t.has('water') && f.moons) {
      // and in the bowl, if there is water in the bowl
      const full = t.item.level >= 2;
      inBowl(ctx, t, time, () => drawMoon(ctx, -8 + t.slosh * 5, full ? -90.5 : -82, full ? 6.5 : 5, clamp((time - f.moonT) / 0.6)));
    }
    if (f.chipDrop > 0) {
      // a drop caught on the break, where the piece was
      inBowl(ctx, t, time, () => {
        glow(ctx, 33, -65, 26 * f.chipDrop, PAL.goldPale, 0.35 * f.chipDrop);
        drawMoon(ctx, 33, -65.5, 2.7 * f.chipDrop * (1 + f.pulse * 0.35), 1);
      });
    }
  }
}

/** The shard in the air, between the bowl and a water (or carried by fireflies). */
class FlyShard extends Actor {
  constructor() {
    super({ name: 'flyShard', light: true, z: 7500, on: false, rot: 0 });
  }
  draw(ctx, s) {
    if (!this.on) return;
    const b = 0.9 + 0.1 * Math.sin(s.t * 9);
    pool(ctx, this.x, this.y + 20, 330, 0.9);
    glow(ctx, this.x, this.y, 110, PAL.goldPale, 0.5 * b);
    glow(ctx, this.x, this.y, 28, PAL.white, 0.9 * b);
    drawShard(ctx, this.x, this.y, { rot: this.rot });
  }
}

// ------------------------------------------------------------------ fireflies

class Firefly extends Actor {
  constructor(i, home, o = {}) {
    super({ name: 'firefly' + i, light: true, z: 7600 + i, cursor: 'take', x: home.x, y: home.y }); // over the shard's own glow, so they show when they carry it
    const R = rng(900 + i * 17);
    this.i = i;
    this.home = home;
    this.c = { x: home.x, y: home.y };
    this.size = o.size ?? 1;
    this.gang = !!o.gang; // goes to the lantern when it is lit, and follows the shard afterwards
    this.mode = 'drift';
    this.ph = R.r(TAU);
    this.w1 = R.r(0.5, 0.9);
    this.w2 = R.r(0.7, 1.2);
    this.rate = R.r(1.0, 1.7);
    this.k1 = R.r(-1, 1);
    this.k2 = R.r(-1, 1);
    this.age = R.r(20);
    this.flash = 0;
    this.steady = 0;
    this.amp = { x: 46, y: 24 };
    this.tail = [];
    if (!o.far) this.hit = { r: 42 };
  }

  get free() {
    return this.mode !== 'inBowl' && this.mode !== 'inLantern' && this.mode !== 'script';
  }

  /** Where it wants to be: { x, y, ax, ay, pull }. */
  aim(s) {
    const f = s.f;
    const t = s.ting;
    switch (this.mode) {
      case 'lantern':
        return { x: LANTERN.win.x + this.k1 * 70, y: LANTERN.win.y - 150 + this.k2 * 36, ax: 80, ay: 30, pull: 0.9 };
      case 'follow': {
        const n = this.slot ?? 0;
        return { x: t.x - t.dir * (36 + n * 30) + this.k1 * 12, y: t.y - (150 + (n % 2) * 44 + this.k2 * 14) * t.s, ax: 20, ay: 13, pull: 2.2 };
      }
      case 'well':
        return { x: WELL.x + this.k1 * 120, y: 668 + this.k2 * 44, ax: 26, ay: 16, pull: 1.2 };
      default: {
        // a light resting in the water draws those who live near it
        const p = f.rest;
        if (p && this.hit && Math.hypot(this.home.x - p.x, this.home.y - p.y) < 560) return { x: p.x + this.k1 * 110, y: p.y - 132 - this.k2 * 26, ax: 34, ay: 16, pull: 0.7 };
        return { x: this.home.x, y: this.home.y, ax: 50, ay: 26, pull: 0.6 };
      }
    }
  }

  off() {
    const a = this.age * this.w1 + this.ph;
    const b = this.age * this.w2 + this.ph * 1.7;
    return [Math.sin(a) * this.amp.x + Math.sin(b * 0.63) * this.amp.x * 0.4, Math.sin(b) * this.amp.y + Math.cos(a * 0.71) * this.amp.y * 0.4];
  }

  /** Take it out of its own wandering (for a scripted flight), and give it back. */
  hold() {
    this.mode = 'script';
  }
  release(mode) {
    const o = this.off();
    this.c.x = this.x - o[0];
    this.c.y = this.y - o[1];
    this.mode = mode;
  }

  update(dt, s) {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt * 1.2);
    this.enabled = this.mode === 'drift'; // only those at large can be caught: the others are busy, and in the way of nothing
    if (this.mode === 'inBowl' || this.mode === 'inLantern') return;
    if (this.mode !== 'script') {
      const a = this.aim(s);
      const still = s.f.hush ? 0.25 : 1;
      this.amp.x += (a.ax * still - this.amp.x) * Math.min(1, dt * 1.5);
      this.amp.y += (a.ay * still - this.amp.y) * Math.min(1, dt * 1.5);
      this.c.x += (a.x - this.c.x) * Math.min(1, dt * a.pull);
      this.c.y += (a.y - this.c.y) * Math.min(1, dt * a.pull);
      const o = this.off();
      this.x = this.c.x + o[0];
      this.y = this.c.y + o[1];
    }
    this.tail.push([this.x, this.y]);
    if (this.tail.length > 7) this.tail.shift();
  }

  bright(t, s) {
    const v = clamp(Math.sin(t * this.rate + this.ph) * 1.5 + 0.4);
    const blink = 0.14 + 0.86 * v * v * (3 - 2 * v);
    const steady = this.mode === 'script' || this.mode === 'follow' || s.f.hush ? 0.85 : 0;
    return Math.min(1, Math.max(blink, steady, this.flash));
  }

  draw(ctx, s) {
    if (this.mode === 'inBowl' || this.mode === 'inLantern') return;
    const f = this.bright(s.t, s);
    const z = this.size;
    ctx.save();
    if (this.tail.length > 2 && f > 0.3) {
      ctx.strokeStyle = rgba(FLY, 0.3 * f);
      ctx.lineWidth = 2 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.tail[0][0], this.tail[0][1]);
      for (const p of this.tail) ctx.lineTo(p[0], p[1]);
      ctx.stroke();
    }
    glow(ctx, this.x, this.y, 34 * z * (0.5 + 0.5 * f), FLY, 0.08 + 0.55 * f);
    ctx.fillStyle = rgba(FLY_CORE, 0.3 + 0.7 * f);
    ctx.beginPath();
    ctx.arc(this.x, this.y, 2.7 * z, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the bucket, which can go down now

class Bucket extends Actor {
  constructor(s) {
    super({ name: 'bucket', x: WELL.x, y: WELL.beam, z: 870 });
    this.drop = 0; // rope paid out
    this.sw = 0;
    this.swv = 0;
    this.body = new Sprite({
      w: 90,
      h: 84,
      ax: 0.5,
      ay: 0,
      paint(g) {
        stroke(g, [[20, 30], [45, 2], [70, 30]], { w: 3, color: PAL.umber, alpha: 0.9, seed: 2 });
        wash(g, [[16, 28], [22, 78], [68, 78], [74, 28]], { color: PAL.wood, alpha: 0.95, spread: 0.02, seed: 3, grain: 0.4 });
        stroke(g, [[16, 28], [22, 78], [68, 78], [74, 28]], { w: 3.4, dry: 0.3, seed: 4, alpha: 0.85, step: 2 });
        line(g, [[18, 42], [72, 42]], { w: 3, color: PAL.inkSoft, alpha: 0.8, seed: 5 });
        line(g, [[21, 66], [69, 66]], { w: 3, color: PAL.inkSoft, alpha: 0.8, seed: 6 });
        line(g, [[15, 28], [75, 28]], { w: 2.4, alpha: 0.85, seed: 7 });
      },
    });
    this.hit = (px, py) => Math.abs(px - this.x) < 48 && py > this.y + ROPE - 14 && py < this.y + ROPE + 92;
  }

  update(dt) {
    this.swv += (-16 * this.sw - 0.9 * this.swv) * dt;
    this.sw += this.swv * dt;
  }

  draw(ctx) {
    const m = WELL.mouth;
    ctx.save();
    // what is below the lip of the well cannot be seen
    ctx.beginPath();
    ctx.rect(this.x - 300, -200, 600, m.y + 200);
    ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, TAU);
    ctx.clip();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.sw);
    const len = ROPE + this.drop;
    quickStroke(ctx, [[0, 0], [0.8, len * 0.5], [0, len + 3]], { w: 3.2, color: PAL.umber, alpha: 0.95, taper: [0, 0], tip: [1, 1] });
    // the twist of the rope, sliding as it pays out
    ctx.strokeStyle = rgba(PAL.ink, 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let y = this.drop % 13; y < len; y += 13) {
      ctx.moveTo(-1.8, y);
      ctx.lineTo(1.8, y + 4);
    }
    ctx.stroke();
    if (this.drop < 150) {
      ctx.translate(0, len);
      this.body.draw(ctx);
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the jackdaw, asleep

class SleepingJackdaw extends Actor {
  constructor() {
    super({ name: 'jackdaw', x: JD.x, y: JD.y, z: 790 });
    this.eye = 0; // 0 shut .. 1 open
    this.eyeLeft = 0;
    this._q = 0;
    this._qv = 0;
    this.foot = 0; // how far the near foot has crept over its treasure
    this.bubbleUp = 110;
    this.hit = (px, py) => Math.hypot(px - this.x, py - (this.y - 30)) < 58;
  }

  /** Open the one eye for a while. */
  peek(sec = 2.4) {
    this.eyeLeft = Math.max(this.eyeLeft, sec);
  }
  /** Where the eye is on the stage. */
  get eyeAt() {
    return { x: this.x - 21, y: this.y - 47 * (1 + this._q) };
  }

  update(dt) {
    this.eyeLeft -= dt;
    const to = this.eyeLeft > 0 ? 1 : 0;
    this.eye += (to - this.eye) * Math.min(1, dt * (to ? 12 : 3.5));
    this._qv += (-200 * this._q - 13 * this._qv) * dt;
    this._q += this._qv * dt;
  }

  draw(ctx, s) {
    const br = Math.sin(s.t * 0.95) * 0.022;
    ctx.save();
    ctx.translate(this.x, this.y);
    // a button, kept for somebody
    ctx.fillStyle = PAL.gamboge;
    ctx.beginPath();
    ctx.ellipse(-38 + this.foot * 9, -3, 6, 3.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(-39.5 + this.foot * 9, -3, 0.9, 0, TAU);
    ctx.arc(-36.5 + this.foot * 9, -3, 0.9, 0, TAU);
    ctx.fill();
    ctx.scale(1 - (this._q + br) * 0.6, 1 + this._q + br);
    // tail, hanging behind the wall
    quickBlob(ctx, [[16, -24], [44, -10], [60, 6], [50, 8], [30, -4], [12, -10]], PAL.ink);
    // toes
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18 - this.foot * 8, 0);
    ctx.lineTo(-6 - this.foot * 8, 0);
    ctx.moveTo(2, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    // fluffed up into a ball
    ctx.fillStyle = '#2b2d31';
    ctx.beginPath();
    ctx.ellipse(0, -27, 33, 27, 0.12, 0, TAU);
    ctx.fill();
    // the folded wing
    quickBlob(ctx, [[-10, -50], [14, -44], [34, -30], [44, -12], [26, -12], [4, -22], [-12, -34]], PAL.ink);
    ctx.strokeStyle = rgba('#5c6066', 0.7);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -42);
    ctx.quadraticCurveTo(16, -36, 34, -19);
    ctx.stroke();
    // the head turned back and tucked in: grey nape, black cap, no beak to be seen
    ctx.fillStyle = '#8f9499';
    ctx.beginPath();
    ctx.ellipse(-14, -44, 17, 14, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(-9, -50, 14, 10, 0.5, 0, TAU);
    ctx.fill();
    quickBlob(ctx, [[-2, -52], [12, -48], [20, -38], [8, -36], [-4, -42]], PAL.ink);
    // the eye, shut
    if (this.eye < 0.15) {
      ctx.strokeStyle = '#8f9499';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-21, -48, 3.4, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Its one pale eye, which is a light. */
class JackdawEye extends Actor {
  constructor(jd) {
    super({ name: 'jackdawEye', light: true, z: 3100 });
    this.jd = jd;
  }
  draw(ctx, s) {
    const jd = this.jd;
    if (jd.eye < 0.15) return;
    const e = jd.eyeAt;
    ctx.save();
    glow(ctx, e.x, e.y, 16, '#e8edf0', 0.3 * jd.eye);
    ctx.fillStyle = '#e8edf0';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 4, 4 * jd.eye, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(e.x - 0.8, e.y + 0.4, 1.7, 1.7 * jd.eye, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (s.f.moons) drawMoon(ctx, e.x - 1.6, e.y - 1.2, 1.5 * jd.eye, jd.eye);
  }
}

// ------------------------------------------------------------------ what happens

function tremble(s, k = 1) {
  s.f.tremble = Math.max(s.f.tremble, k);
}

/** A touch is a little light. */
function look(s, x, y, r = 150) {
  s.f.looks.push({ x, y, r, age: 0, dur: 2.6 });
}

function tok(s) {
  s.sfx('tok', { x: PIVOT.x + 110, big: true });
  s.ripple(PIVOT.x + 112, 834, { r0: 6, r1: 40, dur: 0.4, color: PAL.inkSoft, width: 2 });
  const frog = s.f.frog;
  if (s.f.moons) {
    // for once the frog has nothing to say
    frog.bounce(0.2);
    tremble(s, 0.35);
  } else {
    frog.bounce(0.6);
    s.voice('frog', 'chat', { x: frog.x });
  }
}

/** One turn of the tipping bamboo: over, out, back, tok. */
async function tipOver(s) {
  const tip = s.f.tip;
  tip.phase = 'tip';
  await s.tween(tip, { rot: -0.62 }, 0.42, ease.in);
  s.sfx('pour', { x: BASIN.x, short: true });
  s.burst('drop', BASIN.x - 6, BASIN.y - 22, { n: 8, spread: 18 });
  if (s.f.rest === SPOTS[0] || s.f.moons) tremble(s, 0.5);
  await s.tween(s.f, { level: Math.min(1, s.f.level + 0.34) }, 0.5);
  tip.fill = 0;
  await s.tween(tip, { rot: tip.rest }, 0.34, ease.in);
  tok(s);
  tip.phase = 'wait';
}

/** The shard through the air from one point to another. */
async function arc(s, from, to, o = {}) {
  const fly = s.f.fly;
  const { h = 50, dur = 0.5 } = o;
  fly.on = true;
  await s.run(dur, (k) => {
    fly.x = from.x + (to.x - from.x) * k;
    fly.y = from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * h;
    fly.rot = (o.spin ?? 2.4) * k;
  });
  fly.on = false;
}

/** Set the shard down in still water. */
async function setDown(s, spot) {
  if (!(await s.approach(spot.stand))) return;
  await s.cut(async () => {
    const t = s.ting;
    t.face(spot.x);
    t.lookAt(spot.x, spot.y);
    await s.tween(t, { lean: 0.5 }, 0.3, ease.io);
    const c = bowlPoint(t, CHIP.x, CHIP.y);
    t.clear();
    await arc(s, c, { x: spot.x, y: spot.y }, { h: spot.y > c.y + 60 ? 30 : 60, dur: 0.55 });
    s.f.rest = spot;
    s.f.restK = 0.25;
    s.sfx('plop', { x: spot.x });
    s.sfx('glint', { x: spot.x });
    s.ripple(spot.x, spot.y, { r0: 6, r1: spot.rx * 0.9, squash: 0.28, dur: 1.2, color: PAL.goldPale, width: 2, light: true });
    tremble(s, 0.8);
    s.tween(s.f, { restK: 1 }, 1.1, ease.out);
    if (spot.name === 'basin') {
      const frog = s.f.frog;
      frog.bounce(1.1);
      frog.lookAt(spot.x, spot.y - 20);
      if (!s.f.moons) s.voice('frog', 'surprised', { x: frog.x });
    }
    await s.tween(t, { lean: 0 }, 0.32, ease.back);
    await s.wait(0.6);
    t.lookAt(null);
  });
}

/** Take it up again. The bowl holds one thing: whatever else is in it goes first. */
async function takeUp(s, spot) {
  if (!(await s.approach(spot.stand))) return;
  await s.cut(async () => {
    const t = s.ting;
    t.face(spot.x);
    if (t.has('firefly')) await letGo(s);
    else if (t.has('water')) await t.pourAt(spot.x, spot.y, { all: true });
    t.lookAt(spot.x, spot.y);
    await s.tween(t, { lean: 0.6 }, 0.3, ease.io);
    s.f.rest = null;
    s.f.frog.lookAt(null);
    s.ripple(spot.x, spot.y, { r0: 6, r1: spot.rx * 0.7, squash: 0.28, dur: 0.8, color: PAL.goldPale, width: 2, light: true });
    s.sfx('drip', { x: spot.x });
    await arc(s, { x: spot.x, y: spot.y }, bowlPoint(t, CHIP.x, CHIP.y), { h: 70, dur: 0.5, spin: -2.4 });
    t.item = { kind: 'shard' };
    t.bounce(0.8);
    s.sfx('clink', { x: t.x });
    await s.tween(t, { lean: 0 }, 0.3, ease.back);
    t.lookAt(null);
  });
}

/** The firefly leaves the bowl: to the lantern if that is lit, else back where it lives. */
async function letGo(s) {
  const t = s.ting;
  const fly = s.f.held;
  if (!fly) return t.clear();
  const r = t.rim;
  fly.x = r.x;
  fly.y = r.y - 20 * t.s;
  t.clear();
  s.f.held = null;
  fly.flash = 1;
  fly.release(s.f.lit ? 'lantern' : 'drift');
  fly.gang = fly.gang || !!s.f.lit;
  await s.wait(0.35);
}

/** A firefly has been touched. */
async function touchFly(s, fly) {
  const t = s.ting;
  if (!fly.free) return;
  fly.flash = 1;
  s.sfx('glint', { x: fly.x });
  if (t.has('shard')) {
    // it comes to see the light, and finds the bowl taken
    await s.cut(async () => {
      const back = fly.mode;
      t.halt();
      fly.hold();
      const x0 = fly.x;
      const y0 = fly.y;
      let c = bowlPoint(t, CHIP.x, CHIP.y);
      t.lookAt(fly.x, fly.y);
      await s.run(Math.min(1.5, 0.5 + Math.hypot(c.x - x0, c.y - y0) / 700), (k) => {
        fly.x = x0 + (c.x - x0) * k;
        fly.y = y0 + (c.y - 46 - y0) * k - Math.sin(Math.PI * k) * 30;
      }, ease.io);
      await s.run(1.5, (k) => {
        c = bowlPoint(t, CHIP.x, CHIP.y);
        const a = k * TAU * 1.75 - Math.PI / 2;
        const r = 46 - 26 * k;
        fly.x = c.x + Math.cos(a) * r;
        fly.y = c.y - 4 + Math.sin(a) * r * 0.75;
        t.lookAt(fly.x, fly.y);
      });
      // it sits on the rim for a moment, opposite the shard
      const seat = bowlPoint(t, -40, -96);
      await s.tween(fly, { x: seat.x, y: seat.y - 4 }, 0.35, ease.io);
      await s.wait(0.55);
      fly.flash = 1;
      fly.release(back);
      t.lookAt(null);
      await t.emote('think');
      await s.think(t, ['moon', 'arrow', 'waters:basin'], { dur: 2.6 });
    });
    return;
  }
  if (!t.empty) return; // one in the bowl already (or water): they blink at each other
  if (!(await s.approach({ x: fly.c.x, y: fly.c.y }))) return;
  if (!fly.free) return;
  await s.cut(async () => {
    fly.hold();
    const x0 = fly.x;
    const y0 = fly.y;
    const r = t.rim;
    t.lookAt(fly.x, fly.y);
    t.face(fly.x);
    await s.run(Math.min(1.6, 0.5 + Math.hypot(r.x - x0, r.y - y0) / 600), (k) => {
      fly.x = x0 + (r.x - x0) * k;
      fly.y = y0 + (r.y - 70 * t.s - y0) * k - Math.sin(Math.PI * k) * 24;
      t.lookAt(fly.x, fly.y);
    }, ease.io);
    await s.run(1.1, (k) => {
      const a = k * TAU * 1.5 - Math.PI / 2;
      const rr = 30 * (1 - k);
      fly.x = r.x + Math.cos(a) * rr;
      fly.y = r.y - (70 - 62 * k) * t.s + Math.sin(a) * rr * 0.4;
    });
    fly.mode = 'inBowl';
    s.f.held = fly;
    await t.take('firefly');
    s.sfx('glint', { x: t.x });
    t.lookAt(null);
    await t.emote('yes');
  });
}

/** The firefly goes into the lantern, and the lantern wakes. */
async function lightLantern(s) {
  const t = s.ting;
  const lantern = s.f.lantern;
  const fly = s.f.held;
  const w = LANTERN.win;
  t.face(LANTERN.x);
  t.lookAt(w.x, w.y);
  const r = t.rim;
  fly.x = r.x;
  fly.y = r.y - 18;
  fly.hold();
  t.clear();
  s.f.held = null;
  const x0 = fly.x;
  const y0 = fly.y;
  // up out of the bowl, once round the roof, and in at the window
  await s.run(1.9, (k, raw) => {
    const a = raw * TAU * 1.25 + Math.PI * 0.2;
    const rr = 74 * Math.sin(Math.PI * raw);
    fly.x = x0 + (w.x - x0) * k + Math.cos(a) * rr;
    fly.y = y0 + (w.y - y0) * k + Math.sin(a) * rr * 0.6 - Math.sin(Math.PI * raw) * 50;
  }, ease.io);
  fly.mode = 'inLantern';
  if (s.f.lit) {
    // one more for the house
    s.f.flare = 1;
    lantern.poke(s, 'happy');
    t.lookAt(null);
    return;
  }
  s.sfx('chime', { tone: 'gong', x: LANTERN.x });
  s.f.flare = 1.4;
  s.tween(s.f, { lit: 1 }, 1.4, ease.out);
  await s.wait(0.25);
  lantern.sleepy = false;
  lantern.wake();
  lantern.mood = 'surprised';
  lantern.bounce(1.5);
  s.voice('lantern', 'surprised', { x: LANTERN.x });
  await s.wait(0.8);
  lantern.mood = 'happy';
  lantern.wobble(1.2);
  s.voice('lantern', 'happy', { x: LANTERN.x });
  s.stinger('step');
  s.burst('gold', w.x, w.y, { n: 9, spread: 16, light: true });
  await s.think(lantern, ['flame', 'heart'], { up: 330, dur: 2.2 });
  // the others come to see
  for (const o of s.f.flies) if (o.gang && o.free) o.mode = 'lantern';
  t.lookAt(null);
  await t.emote('joy');
  lantern.mood = 'calm';
}

/** The bowl offers the shard to the bucket, and cannot reach. */
async function cannotReach(s) {
  const t = s.ting;
  const bucket = s.f.bucket;
  const well = s.f.well;
  t.face(WELL.x);
  t.lookAt(WELL.x, WELL.beam + ROPE + 40);
  await s.tween(t, { lean: 0.34 }, 0.4, ease.io);
  bucket.swv += 0.9;
  s.sfx('creak', { x: WELL.x, dur: 1.2 });
  well.wake(3);
  s.voice('well', 'sleepy', { x: WELL.x });
  await s.wait(0.7);
  await s.tween(t, { lean: 0 }, 0.35, ease.back);
  await t.emote('think');
  t.lookAt(null);
  await s.think(t, ['moon', 'arrow', 'waters:bucket', 'q'], { dur: 3 });
}

/** The fireflies carry it over. */
async function carryOver(s) {
  const t = s.ting;
  const bucket = s.f.bucket;
  const fly = s.f.fly;
  const well = s.f.well;
  t.face(WELL.x);
  const top = { x: WELL.x, y: WELL.beam + ROPE + 30 };
  t.lookAt(top.x, top.y);
  await s.tween(t, { lean: 0.34 }, 0.4, ease.io);
  // who is near enough to help
  const crew = s.f.flies.filter((o) => o.gang && o.free).slice(0, 4);
  const c = bowlPoint(t, CHIP.x, CHIP.y);
  for (const o of crew) o.hold();
  const from = crew.map((o) => [o.x, o.y]);
  await s.run(0.9, (k) => {
    crew.forEach((o, i) => {
      const a = (i / crew.length) * TAU + s.t * 3;
      o.x = from[i][0] + (c.x + Math.cos(a) * 20 - from[i][0]) * k;
      o.y = from[i][1] + (c.y + Math.sin(a) * 13 - from[i][1]) * k;
    });
  }, ease.io);
  t.clear();
  fly.on = true;
  fly.x = c.x;
  fly.y = c.y;
  s.sfx('glint', { x: c.x });
  t.tween = null;
  s.tween(t, { lean: 0 }, 0.5, ease.io);
  // slowly, in a high curve: it is heavy for them
  await s.run(3.0, (k, raw) => {
    fly.x = c.x + (top.x - c.x) * k;
    fly.y = c.y + (top.y - 26 - c.y) * k - Math.sin(Math.PI * raw) * 96 + Math.sin(raw * 30) * 2.5;
    fly.rot = Math.sin(raw * 9) * 0.35;
    crew.forEach((o, i) => {
      const a = (i / crew.length) * TAU + s.t * 3.4;
      o.x = fly.x + Math.cos(a) * 21;
      o.y = fly.y + Math.sin(a) * 14 - 5;
    });
    t.lookAt(fly.x, fly.y);
  }, ease.io);
  await s.run(0.6, (k) => {
    fly.y = top.y - 26 + 26 * k;
    crew.forEach((o, i) => {
      const a = (i / crew.length) * TAU + s.t * 3.4;
      o.x = fly.x + Math.cos(a) * (21 + 14 * k);
      o.y = fly.y + Math.sin(a) * 14 - 5 - 20 * k;
    });
  }, ease.in);
  fly.on = false;
  s.f.inBucket = true;
  s.f.bucketK = 0.3;
  s.tween(s.f, { bucketK: 1 }, 0.9, ease.out);
  bucket.swv += 0.5;
  s.sfx('plop', { x: WELL.x });
  s.sfx('creak', { x: WELL.x, dur: 0.8 });
  for (const o of crew) o.release('well');
  well.wake(5);
  well.lookAt(WELL.x, 700);
  s.voice('well', 'surprised', { x: WELL.x });
  s.stinger('step');
  await s.wait(0.7);
  t.lookAt(null);
  await t.emote('yes');
  well.lookAt(null);
}

/** The bucket goes down. The moon comes up in every water. */
async function lower(s) {
  const t = s.ting;
  const f = s.f;
  const well = f.well;
  const bucket = f.bucket;
  const m = WELL.mouth;
  f.tipHold = true;
  bucket.enabled = false;
  if (t.has('firefly')) await letGo(s);
  if (Math.abs(t.x - 1185) > 40) await t.goTo('well');
  t.face(WELL.x);
  t.lookAt(WELL.x, WELL.beam + ROPE + 40);
  well.sleepy = false;
  well.wake();
  well.lookAt(WELL.x, 700);
  s.voice('well', 'wake', { x: WELL.x });
  await s.wait(0.7);

  // the rope, a long creak, the well's deep voice
  f.hush = true;
  s.sfx('creak', { x: WELL.x, dur: 6.4, pitch: 0.7 });
  s.ambience({ night: 0.3, frogs: 0, stream: 0.08 });
  s.music({ mode: 'yu', mood: 'night', density: 0.05 });
  s.tween(t, { lean: 0.2 }, 1.2, ease.io);
  await s.tween(bucket, { drop: 100 }, 2.0, ease.in);
  well.lookAt(WELL.x, 1200);
  s.voice('well', 'chat', { x: WELL.x });
  t.lookAt(m.x, m.y + 10);
  s.tween(s.tint, { alpha: NIGHT.alpha + 0.08 }, 4.4, ease.io);
  s.tween(bucket, { drop: 100 + 4.4 * 130 }, 4.4, ease.lin);
  await s.tween(f, { depth: 1 }, 4.4, ease.out);

  // dark, and nothing
  await s.until(() => f.tip.phase === 'wait');
  await s.wait(1.5);
  s.sfx('drip', { x: WELL.x, octave: -1, far: true });
  await s.wait(0.55);

  // one moon
  f.moons = true;
  f.moonT = s.t;
  f.tremble = 1;
  s.stinger('wonder');
  s.sfx('shimmer', { dur: 6, n: 40 });
  f.enso.pulse(1.5);
  s.tween(s.tint, { alpha: NIGHT.alpha - 0.03 }, 2.6, ease.out);
  for (const p of SPOTS) s.ripple(p.x, p.y, { r0: 5, r1: p.rx * 0.85, squash: 0.25, dur: 1.8, color: PAL.goldPale, width: 1.6, light: true });
  s.ripple(m.x, m.y, { r0: 10, r1: m.rx, squash: m.ry / m.rx, dur: 1.6, color: PAL.goldPale, width: 2, light: true });
  well.mood = 'happy';
  f.frog.lookAt(SPOTS[0].x, SPOTS[0].y - 10);
  f.jd.peek(9);
  if (f.lit) f.lantern.mood = 'surprised';
  t.mood = 'surprised';
  t._qv -= 3;
  s.tween(t, { lean: 0 }, 0.3, ease.back);
  await s.wait(1.5);
  t.mood = 'calm';
  t.dir = -1;
  t.lookAt(SPOTS[0].x, SPOTS[0].y);
  await s.wait(1.2);

  // everything wakes for it, quietly: the stones sing a slow scale by themselves
  (async () => {
    await s.wait(1.0);
    const sn = f.snail;
    sn.awake = true;
    sn.look = 1;
    s.voice('snail', 'wake', { x: sn.x });
    await s.tween(sn, { out: 1 }, 2.2, ease.io);
  })();
  if (f.lit) f.lantern.mood = 'happy';
  for (const st of f.stones) {
    st.sing({ stay: 9, soft: true });
    t.lookAt(st.x, st.y - 20);
    await s.wait(0.82);
  }
  t.dir = 1;
  t.lookAt(SNAIL_AT.x, SNAIL_AT.y - 150);
  await s.wait(1.2);
  t.lookAt(CIRCLE.x, CIRCLE.y);
  f.enso.pulse(0.8);
  // tok: and for once no frog
  await tipOver(s);
  f.frog.wake();
  await s.wait(1.3);
  if (f.lit) f.lantern.mood = 'calm';

  // the bowl looks into the well, then at its own chip, and is glad
  t.face(WELL.x);
  t.lookAt(m.x, m.y + 40);
  await s.tween(t, { lean: 0.36 }, 0.7, ease.io);
  await s.wait(1.5);
  await s.tween(t, { lean: 0 }, 0.6, ease.io);
  const c = bowlPoint(t, CHIP.x, CHIP.y);
  t.lookAt(c.x + 60, c.y - 30);
  s.sfx('glint', { x: t.x });
  await s.tween(f, { chipDrop: 1 }, 0.9, ease.back);
  await s.wait(0.9);
  t.mood = 'happy';
  t.bounce(0.7);
  await s.wait(1.1);
  const tone = await t.ring();
  if (tone) {
    await s.wait(0.25);
    s.sfx('ting', { tone, octave: -1, x: WELL.x, far: true });
    s.ripple(m.x, m.y, { r0: 20, r1: m.rx, squash: m.ry / m.rx, dur: 1.4, color: PAL.goldPale, width: 2, light: true });
    s.puff(WELL.x, WELL.y - 110, tone, { r: 26, light: true });
  }
  tremble(s, 1);
  f.pulse = 0.6;
  await s.wait(1.4);
  t.mood = 'calm';
  t.lookAt(null);
  well.lookAt(null);
  f.frog.lookAt(null);
  f.hush = false;
  f.tipHold = false;
  s.ambience({ night: 0.5, frogs: 0, stream: 0.15 });
  s.music({ mode: 'yu', mood: 'night', density: 0.25 });
  s.stinger('solve');
}

/** A touch on the well or its bucket. */
async function touchWell(s, which) {
  const t = s.ting;
  const f = s.f;
  const well = f.well;
  const bucket = f.bucket;
  if (f.moons) {
    if (!(await s.approach('well'))) return;
    await s.cut(async () => {
      t.face(WELL.x);
      t.lookAt(WELL.mouth.x, WELL.mouth.y + 40);
      well.poke(s, 'happy');
      s.ripple(WELL.mouth.x, WELL.mouth.y, { r0: 14, r1: 76, squash: 0.21, dur: 1.2, color: PAL.goldPale, width: 2, light: true });
      tremble(s, 0.6);
      await s.tween(t, { lean: 0.3 }, 0.4, ease.io);
      await s.wait(0.8);
      await s.tween(t, { lean: 0 }, 0.4, ease.io);
      t.lookAt(null);
    });
    return;
  }
  if (f.inBucket) {
    if (!(await s.approach('well'))) return;
    await s.cut(() => lower(s));
    return;
  }
  if (t.has('shard')) {
    if (!(await s.approach('well'))) return;
    await s.cut(() => (f.lit ? carryOver(s) : cannotReach(s)));
    return;
  }
  if (which === 'bucket') {
    bucket.swv += 1.3 * (Math.random() < 0.5 ? -1 : 1);
    s.sfx('creak', { x: WELL.x });
    return;
  }
  // as in the morning: the bowl looks in, and the well looks back. It is dreaming of something round
  if (!(await s.approach('well'))) return;
  await s.cut(async () => {
    t.face(WELL.x);
    t.lookAt(WELL.x, WELL.y - 60);
    well.poke(s, 'sleepy');
    await s.wait(0.5);
    await s.think(well, ['moon'], { up: 150, dur: 2 });
    t.lookAt(null);
  });
}

/** A touch on a water where the shard may rest. */
async function touchWater(s, spot) {
  const t = s.ting;
  if (s.f.rest === spot) return takeUp(s, spot);
  if (t.has('shard')) return setDown(s, spot);
  if (spot.name === 'basin') {
    // the morning's business
    if (!(await s.approach('basin'))) return;
    await s.cut(async () => {
      t.face(BASIN.x);
      if (t.empty) {
        await t.scoop(2);
        s.f.level = Math.max(0.3, s.f.level - 0.25);
        tremble(s, 0.7);
        await t.emote('yes');
      } else if (t.has('water')) {
        await t.pourAt(BASIN.x, BASIN.y - 26, { all: true });
        s.f.level = Math.min(1, s.f.level + 0.25);
        tremble(s, 0.7);
      } else {
        // the firefly looks at itself in the water
        t.lookAt(spot.x, spot.y);
        s.ripple(spot.x, spot.y, { r0: 4, r1: 40, squash: 0.28, dur: 0.9, color: FLY, width: 1.6, light: true });
        s.sfx('drip', { x: spot.x });
        await s.wait(0.8);
        t.lookAt(null);
      }
    });
    return;
  }
  // a puddle, touched: rings on the water
  s.sfx('drip', { x: spot.x });
  s.ripple(spot.x, spot.y, { r0: 4, r1: spot.rx * 0.8, squash: spot.ry / spot.rx, dur: 1.1, color: s.f.moons ? PAL.goldPale : PAL.waterPale, width: 1.8, light: true });
  tremble(s, 0.5);
}

/** Home. */
async function goHome(s) {
  const t = s.ting;
  const f = s.f;
  if (!f.moons) {
    // not yet: somebody is asleep in there
    s.sfx('snore', { x: 232, pitch: 0.8 });
    s.think({ x: 232, y: 470 }, ['zzz'], { up: 70, dur: 1.8 });
    return;
  }
  if (!(await s.approach('under'))) return;
  await s.cut(async () => {
    // set down whatever is not coming in
    if (t.has('firefly')) await letGo(s);
    else if (t.has('water')) {
      const p = SPOTS[3];
      await t.pourAt(p.x + 30, p.y, { all: true });
    }
    // one look back over the garden
    t.dir = 1;
    t.lookAt(1100, 760);
    f.escort = true;
    await s.wait(1.6);
    t.lookAt(CIRCLE.x, CIRCLE.y);
    await s.wait(0.5);
    f.enso.pulse(1);
    f.pulse = 0.7;
    s.sfx('pure', { tone: 'gong', dur: 2.4, to: 'valley', x: CIRCLE.x });
    await s.wait(0.9);
    t.mood = 'happy';
    await s.wait(1.0);
    t.mood = 'calm';
    t.lookAt(null);
    // up to the window: the morning's hop, the other way
    s.tween(f, { hearth: 1.8 }, 2.5, ease.io);
    await t.hopTo(232, 566, { h: 130, dur: 0.8, node: 'sill' });
    await s.wait(0.4);
    t.dir = 1;
    t.lookAt(1000, 700);
    await s.wait(1.1);
    t.lookAt(null);
    t.dir = -1;
    await s.wait(0.3);
    s.sfx('hop');
    await s.run(0.5, (k) => {
      t.lift = Math.sin(Math.PI * Math.min(1, k * 1.4)) * 16 - 26 * k * k;
      t.alpha = 1 - k * k;
      t.x = 232 - 26 * k;
    });
    t.visible = false;
    f.chipDrop = 0;
    await s.wait(0.9);
    t.clear();
    s.exit('tea');
  });
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'waters',
  act: 4,
  tint: NIGHT,

  paint(P) {
    GARDEN.paintFar(P.far, { circle: false });
    GARDEN.paintWall(P.mid);
    GARDEN.paintGround(P.mid);
    paintPuddles(P.mid);
    GARDEN.paintHut(P.mid);
    GARDEN.paintNear(P.near);
  },

  setup(s) {
    const f = s.f;
    s.tint = { ...NIGHT }; // our own copy: it deepens when the light goes down the well, and lifts for the moons
    f.level = 1;
    f.frogIn = false;
    f.gateOpen = true;
    Object.assign(f, { rest: null, restK: 0, held: null, lit: 0, flare: 0, inBucket: false, bucketK: 0, depth: 0, moons: false, moonT: 0, tremble: 0, pulse: 0, chipDrop: 0, hearth: 1, hush: false, tipHold: false, escort: false, looks: [] });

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
        ['gate', 'out'],
      ],
    });

    // ---- the morning's garden, as it was left
    GARDEN.makeStones(s);
    GARDEN.makeWaterWorks(s);
    GARDEN.makeLantern(s);
    GARDEN.makeWell(s);
    s.remove(s.get('bucket')); // ours can be let down
    s.actors = s.actors.filter((a) => !a.dead);
    f.lantern = s.get('lantern');

    // the snail, where it stopped, at the end of its trail
    const snail = s.add(new GARDEN.Snail(s));
    f.snail = snail;
    Object.assign(snail, { x: SNAIL_AT.x, y: SNAIL_AT.y, z: 800 });
    // it has turned round to face the garden (its head would be off the edge of the picture otherwise): draw it mirrored,
    // and its trail apart, since the trail is in the stage's coordinates
    const drawSnail = snail.draw.bind(snail);
    snail.draw = (ctx) => {
      ctx.save();
      ctx.translate(2 * snail.x, 0);
      ctx.scale(-1, 1);
      drawSnail(ctx);
      ctx.restore();
    };
    f.trail = [];
    for (let x = 0; x <= 204; x += 9) f.trail.push([GATE.x + x - 40, GATE.y + 104 + 44 * ease.io(Math.min(1, (x / 204) * 1.6)) + 2]);
    s.actor({
      name: 'trail',
      z: 779,
      draw(ctx) {
        ctx.save();
        ctx.strokeStyle = rgba('#ffffff', 0.55);
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(f.trail[0][0], f.trail[0][1]);
        for (const p of f.trail) ctx.lineTo(p[0], p[1]);
        ctx.stroke();
        ctx.strokeStyle = rgba(PAL.waterPale, 0.5);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      },
    });
    snail.onClick = async () => {
      if (f.moons) {
        snail.shake = 0.5;
        s.voice('snail', 'happy', { x: snail.x });
        return;
      }
      if (snail.busy) return;
      snail.busy = true;
      const t = s.ting;
      const rain = t.has('water') && (await s.approach('gate'));
      snail.shake = 1;
      // it puts its eyes out, sees that it is night (or that it is raining again), and goes back in
      const act = async () => {
        if (rain) {
          await t.pourAt(snail.x - 150, snail.y - 80, { all: true });
          s.burst('drop', snail.x - 140, snail.y - 80, { n: 12, spread: 40 });
          s.sfx('splash', { x: snail.x });
        }
        s.voice('snail', rain ? 'happy' : 'sleepy', { x: snail.x });
        snail.awake = true;
        await s.tween(snail, { out: rain ? 1 : 0.62 }, 1.0, ease.io);
        snail.look = 1;
        await s.think(snail, rain ? ['rain', 'heart'] : ['zzz'], { dur: 1.8 });
        snail.look = 0;
        if (!f.moons) {
          await s.tween(snail, { out: 0 }, 1.1, ease.io);
          snail.awake = !!f.moons;
        }
        snail.busy = false;
      };
      if (rain) await s.cut(act);
      else act();
    };

    // stones: at night they sing under their breath
    for (const st of f.stones) {
      st.sing = (o = {}) => {
        st.wake(o.stay ?? 2.5);
        st.bounce(o.soft ? 0.5 : 0.7);
        s.note('stone', st.tone, { x: st.x, vel: 0.55 });
        s.puff(st.x, st.y - 30, st.tone, { light: true, r: 19 });
      };
      st.onClick = () => st.sing();
    }

    // the water works: all running. The frog sits where it landed
    const frog = f.frog;
    Object.assign(frog, { visible: true, x: FROG_AT.x, y: FROG_AT.y });
    frog.onClick = async () => {
      const y0 = FROG_AT.y;
      if (f.moons) {
        // for once, nothing
        frog.wake();
        frog.bounce(0.5);
        return;
      }
      frog.poke(s, 'happy');
      s.sfx('croak', { tone: 'gong', x: frog.x });
      await s.run(0.3, (k) => (frog.y = y0 - Math.sin(Math.PI * k) * 26));
      frog.y = y0;
    };
    const tip = f.tip;
    tip.onClick = async () => {
      if (tip.phase !== 'wait') return;
      tip.phase = 'push';
      await s.tween(tip, { rot: tip.rest - 0.22 }, 0.18, ease.out);
      await s.tween(tip, { rot: tip.rest }, 0.16, ease.in);
      tok(s);
      tip.phase = 'wait';
    };
    // the thread of water from the spout (in the morning the scene drew it over everything; at night it must be under the dark)
    s.actor({
      name: 'thread',
      z: 865,
      draw(ctx) {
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
      },
    });

    // still waters
    for (const p of SPOTS) {
      if (p.name === 'basin') {
        s.get('basin').onClick = () => touchWater(s, p);
        continue;
      }
      s.actor({ name: p.name, x: p.x, y: p.y, z: 20, hit: { w: p.rx * 2, h: 62 }, onClick: () => touchWater(s, p) });
    }

    // the lantern
    f.lantern.onClick = async () => {
      const lantern = f.lantern;
      const t = s.ting;
      if (t.has('firefly')) {
        if (!(await s.approach('lantern'))) return;
        await s.cut(() => lightLantern(s));
      } else if (!f.lit) {
        lantern.poke(s, 'grumpy');
        await s.think(lantern, ['flame', 'q'], { up: 330 });
      } else {
        lantern.poke(s, 'happy');
        f.flare = 1;
        for (const o of f.flies) if (o.mode === 'lantern') o.flash = 1;
      }
    };

    // the well and its bucket
    f.well.onClick = () => touchWell(s, 'well');
    const bucket = s.add(new Bucket(s));
    bucket.onClick = () => touchWell(s, 'bucket');
    f.bucket = bucket;

    // the pine lets go of its dew; the gate remembers the way
    s.actor({
      name: 'pine',
      x: 1100,
      y: 520,
      z: 5,
      hit: { w: 420, h: 260 },
      onClick: (sc, a, p) => {
        s.sfx('rustle', { x: p.x });
        s.burst('leaf', p.x, p.y, { n: 5, spread: 40, color: PAL.pine, scale: 0.6 });
        s.burst('drop', p.x, p.y, { n: 6, spread: 40, dir: [0, 190], light: f.moons, color: f.moons ? PAL.white : PAL.water, scale: 0.7 });
      },
    });
    s.actor({
      name: 'bamboo',
      x: 640,
      y: 400,
      z: 4,
      hit: { w: 380, h: 190 },
      onClick: (sc, a, p) => {
        s.sfx('rustle', { x: p.x });
        s.burst('leaf', p.x, p.y, { n: 4, spread: 50, color: PAL.inkMid, scale: 0.7 });
        for (const o of f.flies) if (!o.hit) o.flash = 1;
      },
    });
    s.actor({
      name: 'gate',
      x: GATE.x,
      y: GATE.y,
      z: 6,
      cursor: 'walk',
      hit: { r: GATE.r - 6 },
      onClick: async () => {
        if (!(await s.approach('gate'))) return;
        await s.cut(async () => {
          const t = s.ting;
          t.face(GATE.x + 60);
          t.lookAt(GATE.x + 20, GATE.y - 120);
          await s.wait(0.6);
          await s.think(t, ['mountain', 'heart'], { dur: 2 });
          t.lookAt(null);
        });
      },
    });
    s.actor({ name: 'window', x: 232, y: 482, z: 6, cursor: 'walk', hit: { w: 200, h: 170 }, onClick: () => goHome(s) });

    // the jackdaw, asleep on the wall with something under its foot
    const jd = s.add(new SleepingJackdaw());
    f.jd = jd;
    jd.onClick = async () => {
      jd._qv -= 1.6;
      jd.peek(2.6);
      s.voice('jackdaw', 'sleepy', { x: jd.x, vel: 0.4 });
      s.tween(jd, { foot: 1 }, 0.5, ease.io);
    };
    s.add(new JackdawEye(jd));

    // ---- the lights
    const enso = s.add(new Enso({ x: CIRCLE.x, y: CIRCLE.y, r: CIRCLE.r }));
    f.enso = enso;
    enso.onClick = () => {
      // it brightens, and its light answers wherever it is
      enso.pulse(1);
      f.pulse = 1;
      s.sfx('pure', { tone: 'gong', dur: 1.8, to: 'valley', x: enso.x });
      if (f.moons) tremble(s, 0.3);
    };
    s.add(new Glows());
    f.waters = s.add(new Waters(s));
    f.fly = s.add(new FlyShard());
    f.flies = [
      [{ x: 1470, y: 948 }, {}],
      [{ x: 1372, y: 986 }, { gang: true }],
      [{ x: 1712, y: 822 }, { gang: true }],
      [{ x: 868, y: 792 }, { gang: true }],
      [{ x: 338, y: 962 }, {}],
      [{ x: 486, y: 1004 }, { gang: true }],
      [{ x: 1064, y: 992 }, { gang: true }],
      [{ x: 640, y: 420 }, { far: true, size: 0.55 }],
      [{ x: 1836, y: 420 }, { far: true, size: 0.55 }],
    ].map(([home, o], i) => {
      const fly = s.add(new Firefly(i, home, o));
      if (fly.hit) fly.onClick = () => touchFly(s, fly);
      return fly;
    });
    s.add(new TingLight());

    // a touch is a little light: wrap every handler of the things that stand in the dark
    for (const a of s.actors) {
      if (!a.onClick || a.light) continue;
      const fn = a.onClick;
      a.onClick = (sc, ac, pt) => {
        const p = pt ?? { x: a.x, y: a.y };
        look(s, p.x, p.y);
        return fn.call(a, sc, ac, p);
      };
    }

    s.placeTing('out', { item: { kind: 'shard' }, dir: -1 });
    s.game.audio?.space?.('open');
    s.ambience({ night: 0.6, frogs: 0.2, stream: 0.15 });
    s.music({ mode: 'yu', mood: 'night', density: 0.2 });
  },

  async enter(s) {
    const t = s.ting;
    t.dir = -1;
    await s.wait(1.1);
    await t.goTo('gate');
    await s.wait(0.5);
    t.lookAt(LANTERN.x, LANTERN.y - 200);
    await s.wait(0.9);
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    const t = s.ting;
    f.tremble = Math.max(0, f.tremble - dt * 0.75);
    f.pulse = Math.max(0, f.pulse - dt * 0.7);
    f.flare = Math.max(0, f.flare - dt * 0.9);
    for (const l of f.looks) l.age += dt;
    if (f.looks.length && f.looks[0].age >= f.looks[0].dur) f.looks.shift();

    // the tipping bamboo, as all day
    const tip = f.tip;
    if (tip.phase === 'wait' && !f.tipHold) {
      tip.fill += dt / 2.8;
      if (tip.fill >= 1) tipOver(s);
    }
    // stones sing under the bowl's feet
    for (const st of f.stones) {
      const on = Math.abs(t.x - st.x) < 34 && Math.abs(t.y - st.y) < 40;
      if (on && !st._on && t.walking) st.sing();
      st._on = on;
    }
    // the fireflies that came to the lantern love the shard too
    if (f.lit) {
      let n = 0;
      for (const o of f.flies) {
        if (!o.gang || !o.free) continue;
        const want = f.moons ? (f.escort && n < 3 ? 'follow' : 'lantern') : t.has('shard') ? (n < 4 ? 'follow' : 'lantern') : f.inBucket ? 'well' : 'lantern';
        if (want === 'follow') o.slot = n;
        n++;
        if (o.mode !== want) o.mode = want;
      }
    }
    // a jackdaw knows a shining thing in its sleep
    const shiny = !f.moons && t.has('shard') && Math.abs(t.x - JD.x) < 150;
    if (shiny && !f.shiny) f.jd.peek(1.8);
    f.shiny = shiny;
  },

  // The bowl rang. With the shard in it, it only thuds: but empty, it has its voice, and the well has not forgotten how to answer.
  async onRing(s, tone) {
    const f = s.f;
    const t = s.ting;
    look(s, t.x, t.y - 60, 170);
    if (f.moons) tremble(s, 1);
    const nearWell = Math.abs(t.x - WELL.x) < 320;
    if (f.inBucket && !f.moons && tone && nearWell) {
      await s.wait(0.3);
      s.sfx('ting', { tone, octave: -1, x: WELL.x, far: true });
      s.puff(WELL.x, WELL.y - 100, tone, { r: 26, light: true });
      await s.wait(0.5);
      await lower(s);
      return;
    }
    if (tone && nearWell) {
      const well = f.well;
      well.wake(4);
      await s.wait(0.5);
      s.sfx('ting', { tone, octave: -1, x: WELL.x, far: true });
      s.ripple(WELL.mouth.x, WELL.mouth.y, { r0: 20, r1: 80, squash: 0.21, dur: 1.2, color: f.moons ? PAL.goldPale : PAL.waterPale, width: 2, light: true });
      s.puff(WELL.x, WELL.y - 100, tone, { r: 26, light: true });
    }
    if (tone && !f.moons && Math.abs(t.x - FROG_AT.x) < 330) {
      // the frog sings it back, as near as a frog can
      await s.wait(0.3);
      f.frog.bounce(0.7);
      s.sfx('croak', { tone, x: FROG_AT.x });
    }
    if (tone && Math.abs(t.x - JD.x) < 330) f.jd.peek(1.6);
    for (const o of f.flies) if (o.free && Math.hypot(o.x - t.x, o.y - t.y) < 320) o.flash = 1;
  },

  hint(s) {
    const f = s.f;
    const t = s.ting;
    if (f.moons) return ['cup', 'arrow', 'waters:home'];
    if (t.has('firefly')) return ['waters:fly', 'arrow', 'waters:lantern'];
    if (!f.lit) {
      if (t.has('shard')) return ['moon', 'arrow', 'waters:basin'];
      if (t.has('water')) return ['cupWater', 'arrow', 'waters:basin'];
      return ['cup', 'arrow', 'waters:fly'];
    }
    if (f.inBucket) return ['ring', 'arrow', 'waters:bucket'];
    if (t.has('shard')) return ['moon', 'arrow', 'waters:bucket'];
    if (f.rest) return ['cup', 'arrow', 'moon'];
    return ['cupWater', 'arrow', 'waters:basin'];
  },

  solve: [
    // set the shard down in the basin
    async (s) => s.click('basin'),
    // a firefly comes to look at it: catch it
    async (s) => {
      await s.wait(2.5);
      const t = s.ting;
      const near = s.f.flies.filter((o) => o.hit && o.free).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
      await s.click(near);
    },
    async (s) => s.click('lantern'),
    // take the shard up again
    async (s) => s.click('basin'),
    // to the well: the fireflies carry it across
    async (s) => s.click('bucket'),
    // the bowl's one word, and down it goes
    async (s) => {
      await s.walkTo('well');
      await s.ring();
    },
    async (s) => s.click('window'),
  ],
};
