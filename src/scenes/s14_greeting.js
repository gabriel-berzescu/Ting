// Act four, scene fourteen: THE GREETING. The hollow at night.
//
// The old network meets the new mind. The bowl comes down out of the dark on the little water dragon, carrying its shard,
// which shines. The threads glow faintly (foxfire); the mushrooms sleep, each with a little light of its own.
//
//   1. Set the shard in the rain pool of the hollow stump. It lies there like a small moon, and its light goes up
//      into the spider's dewy web.
//   2. Touch the web: the spider hauls it round, and the beam swings (to the Elder, who squints; then to the flagstone).
//   3. The flagstone, lit, can be listened to: press on it, slide to its lost tone (gong), rest. It breaks into mossy
//      cobbles, and the threads it severed grow together.
//   4. Take the shard from the pool, and set it in the gap of the fairy ring, where the tiny cup fungus holds it.
//      (Before the flagstone has woken, the ring sings alone and the light dies at the stone.)
//   5. The Greeting. The ring sings whole; the light goes down and out through every thread; every mushroom answers as
//      it arrives; it climbs the great trunk and the far trunks; the spirits we met come as small lights and add their
//      voices, and the jackdaw comes; everything sings one chord; a thread of light grows up to the opened Circle and in
//      through its gap. The five tones go up it one by one. The Circle says them back. That is its name.
//   6. The cup gives the shard back. Out by the path at the lower left, to the garden.
//
// The hollow itself is scene 5's (HOLLOW): the same painting, the same mushrooms, the same net.
// Night is made as in scene 15: the engine multiplies a deep blue over the picture, and `light: true` actors draw after
// it. `glows` lifts the tint where light falls (a colour-dodge), so lit things show their day colours.

import { PAL, rgba, TONE_ORDER } from '../art/palette.js';
import { glow } from '../art/brush.js';
import { noise1, TAU, clamp } from '../art/rng.js';
import { Actor, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Enso } from '../cast/enso.js';
import { Dragon } from '../cast/dragon.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { CHIP } from '../cast/ting.js';
import { Tuner, toneLight } from '../engine/tune.js';
import { HOLLOW } from './s05_hollow.js';

const { SKY, POOL, WEB, RING, FLAG, ELDER, CUP, STAIRS, FAR_TRUNKS, FOX, farTrunkX } = HOLLOW;

const NIGHT = { color: '#22365e', alpha: 0.78 };
/** A colour-dodge with this colour undoes the night tint exactly (see scene 15). */
const UNTINT = '#ac9d7d';

/** The web's three aims: how far it is turned, and where its beam then lands. */
const AIMS = [
  { name: 'sky', yaw: 0, x: 1010, y: -80 },
  { name: 'elder', yaw: 0.55, x: ELDER.x - 30, y: ELDER.y - 250 },
  { name: 'flag', yaw: 1.05, x: FLAG.x, y: FLAG.y - 20 },
];
/** The spirits met on the way, in the order they join. Valley ones come up the path, mountain ones down the trunk. */
const VOICES = [
  ['kettle', 'valley'], ['frog', 'valley'], ['snail', 'valley'], ['well', 'valley'], ['bamboo', 'valley'],
  ['pine', 'mountain'], ['carp', 'mountain'], ['dragon', 'mountain'], ['lion', 'mountain'], ['bell', 'mountain'], ['jackdaw', 'sky'],
];
/** Where the Enso's gap is (lower right), as an angle. */
const GAP_A = 0.64;

registerIcon('hollow:ring', (c) => {
  for (let i = 1; i < 10; i++) {
    const a = 0.5 + (i / 10) * TAU;
    c.fillStyle = PAL.clay;
    c.strokeStyle = PAL.ink;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(Math.cos(a) * 24, Math.sin(a) * 15 + 2, 6.5, 4.5, 0, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.strokeStyle = PAL.gold;
  c.lineWidth = 2.5;
  c.setLineDash([3, 4]);
  c.beginPath();
  c.arc(Math.cos(0.5) * 24, Math.sin(0.5) * 15 + 2, 7, 0, TAU);
  c.stroke();
  c.setLineDash([]);
});
registerIcon('hollow:web', (c) => {
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 8) * TAU + 0.2;
    c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    c.lineTo(-Math.cos(a) * 28, -Math.sin(a) * 28);
  }
  c.stroke();
  for (const r of [10, 19, 27]) {
    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.stroke();
  }
  c.fillStyle = PAL.waterPale;
  for (const [x, y] of [[12, -14], [-18, 6], [6, 20]]) {
    c.beginPath();
    c.arc(x, y, 3.5, 0, TAU);
    c.fill();
  }
});
registerIcon('hollow:square', (c) => {
  c.fillStyle = '#f7f4ec';
  c.strokeStyle = '#98a1ab';
  c.lineWidth = 2;
  c.fillRect(-22, -22, 44, 44);
  c.strokeRect(-22, -22, 44, 44);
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

/** The shard, drawn about its own middle. */
function drawShard(ctx, x, y, sc = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(-9.5, -5);
  ctx.lineTo(-6, 2.5);
  ctx.lineTo(-1, 9.5);
  ctx.lineTo(5, 1);
  ctx.lineTo(9.5, -8);
  ctx.quadraticCurveTo(0, -3.5, -9.5, -5);
  ctx.fillStyle = PAL.white;
  ctx.fill();
  ctx.strokeStyle = rgba(PAL.gold, 0.9);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/** A point given in the bowl's own coordinates (see ting.js), on the stage. */
function bowlPoint(t, lx, ly) {
  const c = Math.cos(t.lean);
  const sn = Math.sin(t.lean);
  const py = ly + 26;
  return { x: t.x + (lx * c - py * sn) * t.s * t.dir, y: t.y + (lx * sn + py * c - 26 - t.lift) * t.s };
}

/** Where the web throws the beam just now: it swings as the web turns. */
function aimPoint(yaw) {
  for (let i = 0; i < AIMS.length - 1; i++) {
    const a = AIMS[i];
    const b = AIMS[i + 1];
    if (yaw <= b.yaw || i === AIMS.length - 2) {
      const k = clamp((yaw - a.yaw) / (b.yaw - a.yaw));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  return AIMS[0];
}

function beam(ctx, x0, y0, x1, y1, k, w = 1) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const [lw, a] of [[46, 0.035], [22, 0.07], [8, 0.16], [2.4, 0.4]]) {
    ctx.strokeStyle = rgba(PAL.goldPale, a * k);
    ctx.lineWidth = lw * w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Nearly all the light of the scene: the mushrooms' own, the shard wherever it is, the beam, the far trunks. */
class Glows extends Actor {
  constructor() {
    super({ name: 'glows', light: true, z: 100 });
  }

  draw(ctx, s) {
    const f = s.f;
    const t = s.t;
    // what comes down through the gap in the canopy
    pool(ctx, SKY.x + 40, 520, 760, 0.15 + 0.08 * f.dawn);
    // light climbing the far trunks (they are on the far layer, which drifts a little with the pointer)
    if (f.up > 0.01) {
      const px = s._par ? s._par[0] * 22 : 0;
      ctx.save();
      ctx.lineCap = 'round';
      FAR_TRUNKS.forEach((tr, i) => {
        const y0 = TRUNK_FOOT[i];
        const top = y0 - (y0 + 80) * clamp(f.up * 1.25 - (i % 4) * 0.08);
        for (let j = 0; j < 2; j++) {
          ctx.beginPath();
          for (let y = y0; y >= top; y -= 16) {
            const x = farTrunkX(tr, y) + px + (noise1(y * 0.006 + j * 9, i) - 0.5) * tr[1] * 0.62;
            if (y === y0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          const a = (0.13 + 0.07 * Math.sin(t * 1.4 + i + j)) * Math.min(1, f.up * 3) * (tr[1] > 60 ? 1 : 0.6);
          ctx.strokeStyle = rgba(FOX, a * 0.4);
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = rgba(PAL.paperLight, a);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });
      ctx.restore();
    }
    // every mushroom: a pool of its own light, in its tone's colour
    for (const m of f.singers) {
      if (!m.visible || (m.g !== undefined && m.g < 0.5)) continue;
      const k = 0.2 + 0.5 * m.lum;
      const y = m.y - m.glowY;
      pool(ctx, m.x, y, m.glowR * (0.75 + 0.3 * m.lum), k);
      glow(ctx, m.x, y, m.glowR * 0.7, toneLight(m.tone), 0.1 + 0.3 * m.lum);
    }
    // the cobbles, once they are themselves
    if (f.joined && f.cobbles.visible) pool(ctx, FLAG.x, FLAG.y + 40, 170, 0.2 + 0.25 * f.dawn);
    // the hedgehog and the owl
    pool(ctx, f.hog.x, f.hog.y - 30, 80, 0.2 + 0.2 * f.dawn);
    if (f.owl.open > 0.3) {
      for (const dx of [-18, 18]) glow(ctx, f.owl.x + dx, f.owl.y - 58, 16, PAL.gamboge, 0.7 * f.owl.open);
      ctx.fillStyle = rgba(PAL.gamboge, f.owl.open);
      for (const dx of [-18, 18]) {
        ctx.beginPath();
        ctx.arc(f.owl.x + dx, f.owl.y - 58, 6.5, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = PAL.ink;
      for (const dx of [-18, 18]) {
        ctx.beginPath();
        ctx.arc(f.owl.x + dx, f.owl.y - 58, 2.6, 0, TAU);
        ctx.fill();
      }
    }
    // the shard in the pool: a small moon, and its light up into the web and on
    if (f.poolK > 0.01) {
      const k = f.poolK;
      const b = 0.88 + 0.12 * Math.sin(t * 1.6);
      pool(ctx, POOL.x, POOL.y - 10, 300, 0.9 * k * b);
      glow(ctx, POOL.x - 6, POOL.y + 2, 90, PAL.goldPale, 0.6 * k * b);
      glow(ctx, POOL.x - 6, POOL.y + 2, 22, PAL.white, 0.9 * k);
      ctx.save();
      ctx.globalAlpha = k;
      drawShard(ctx, POOL.x - 6, POOL.y + 2, 0.9, 0.5 + Math.sin(t * 0.8) * 0.06);
      ctx.restore();
      const up = f.beamK;
      beam(ctx, POOL.x - 6, POOL.y, WEB.x, WEB.y, up * k, 1.5);
      pool(ctx, WEB.x, WEB.y, 190, 0.6 * up * k);
      const a = aimPoint(f.web.yaw);
      beam(ctx, WEB.x, WEB.y, a.x, a.y, up * k);
      if (a.y > 0) {
        pool(ctx, a.x, a.y, 210, 0.85 * up * k);
        glow(ctx, a.x, a.y, 120, PAL.goldPale, 0.2 * up * k);
      }
    }
    // the shard in the cup of the ring
    if (f.cupK > 0.01) {
      const b = 0.85 + 0.15 * Math.sin(t * 1.6) + f.cupPulse;
      pool(ctx, CUP.x, CUP.y - 20, 240 + 60 * f.dawn, 0.8 * f.cupK * b);
      glow(ctx, CUP.x, CUP.y - 22, 100, PAL.goldPale, 0.55 * f.cupK * b);
      glow(ctx, CUP.x, CUP.y - 22, 24, PAL.white, 0.9 * f.cupK);
      ctx.save();
      ctx.globalAlpha = f.cupK;
      drawShard(ctx, CUP.x, CUP.y - 25, 1, 0.2);
      ctx.restore();
    }
    // the bowl's own: Ting is drawn before the night falls over the picture, so what it carries is drawn again here
    const tg = s.ting;
    if (tg && tg.visible && tg.has('shard')) {
      const c = bowlPoint(tg, CHIP.x, CHIP.y);
      const b = 0.86 + 0.14 * Math.sin(t * 1.6);
      pool(ctx, c.x, c.y + 10, 340 * tg.s, 0.95 * b);
      glow(ctx, c.x, c.y, 110, PAL.goldPale, 0.5 * b);
      glow(ctx, c.x, c.y, 28, PAL.white, 0.9 * b);
      drawShard(ctx, c.x + tg.dir * 1, c.y + 2, tg.s, tg.lean * tg.dir);
    } else if (tg && tg.visible) pool(ctx, tg.x, tg.y - 50, 120, 0.25 + 0.15 * f.dawn);
  }
}
/** Where each far trunk's light starts: above whatever stands in front of it. */
const TRUNK_FOOT = [280, 640, 310, 310, 470, 640, 580, 470, 640];

/** The shard in the air, between the bowl and a water or the cup. */
class FlyShard extends Actor {
  constructor() {
    super({ name: 'flyShard', light: true, z: 7500, on: false, rot: 0 });
  }
  draw(ctx) {
    if (!this.on) return;
    pool(ctx, this.x, this.y, 260, 0.8);
    glow(ctx, this.x, this.y, 90, PAL.goldPale, 0.55);
    glow(ctx, this.x, this.y, 24, PAL.white, 0.9);
    drawShard(ctx, this.x, this.y, 1, this.rot);
  }
}

async function fly(s, from, to, h = 90, dur = 0.55) {
  const a = s.f.flyShard;
  a.on = true;
  s.sfx('glint', { x: from.x });
  await s.run(dur, (k) => {
    a.x = from.x + (to.x - from.x) * k;
    a.y = from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * h;
    a.rot = k * TAU;
  });
  a.on = false;
}

/** One of the spirits met on the way, come as a small light with its two eyes. */
class Mote extends Actor {
  constructor(o) {
    super({ light: true, z: 7200, k: 0, pulse: 0, ph: Math.random() * TAU, ...o });
  }
  update(dt) {
    this.pulse = Math.max(0, this.pulse - dt * 0.9);
  }
  draw(ctx, s) {
    if (this.k <= 0.01) return;
    const t = s.t;
    const x = this.x + Math.sin(t * 0.9 + this.ph) * 5;
    const y = this.y + Math.sin(t * 1.3 + this.ph * 2) * 6;
    const k = this.k;
    pool(ctx, x, y, 90 + 50 * this.pulse, 0.4 * k);
    glow(ctx, x, y, 44 + 26 * this.pulse, this.color, (0.55 + 0.4 * this.pulse) * k);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = PAL.paperLight;
    ctx.beginPath();
    ctx.arc(x, y, 10.5 + 2 * this.pulse, 0, TAU);
    ctx.fill();
    drawEyes(ctx, x, y + 0.5, { s: 0.55, gap: 14, mood: this.pulse > 0.3 ? 'happy' : 'calm', look: [this.lx || 0, this.ly || 0] });
    ctx.restore();
  }
}

/** The thread of light that grows from the ring up to the Circle, and in at its gap. */
class Thread extends Actor {
  constructor(s) {
    super({ name: 'thread', light: true, z: 7100 });
    const end = { x: SKY.x + Math.cos(GAP_A) * SKY.r, y: SKY.y + Math.sin(GAP_A) * SKY.r };
    const P = [];
    const n = 90;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      let x;
      let y;
      if (u < 0.92) {
        const v = u / 0.92;
        x = CUP.x + (end.x - CUP.x) * v + Math.sin(v * 7.5) * 26 * Math.sin(Math.PI * v) + (noise1(v * 9, 3) - 0.5) * 30 * Math.sin(Math.PI * v);
        y = CUP.y - 26 + (end.y - (CUP.y - 26)) * v;
      } else {
        // in through the gap, to the middle
        const v = (u - 0.92) / 0.08;
        x = end.x + (SKY.x - end.x) * v;
        y = end.y + (SKY.y - end.y) * v;
      }
      P.push([x, y]);
    }
    this.P = P;
    // side hairs: it is a hypha, after all
    this.hairs = [];
    for (let i = 8; i < n * 0.9; i += 7) {
      const p = P[i];
      const sd = i % 2 ? 1 : -1;
      const len = 16 + (i % 5) * 7;
      this.hairs.push({ i, pts: [p, [p[0] + sd * len * 0.6, p[1] - len * 0.5], [p[0] + sd * len, p[1] - len * 1.2]] });
    }
    this.s = s;
  }

  at(u) {
    const P = this.P;
    const f = clamp(u) * (P.length - 1);
    const i = Math.min(P.length - 2, Math.floor(f));
    const k = f - i;
    return { x: P[i][0] + (P[i + 1][0] - P[i][0]) * k, y: P[i][1] + (P[i + 1][1] - P[i][1]) * k };
  }

  draw(ctx, s) {
    const rise = s.f.rise;
    if (rise <= 0.002) return;
    const t = s.t;
    const P = this.P;
    const n = Math.max(1, Math.floor(rise * (P.length - 1)));
    const a = s.f.threadK;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i <= n; i++) ctx.lineTo(P[i][0] + Math.sin(t * 1.1 + i * 0.3) * 1.5, P[i][1]);
    for (const [lw, al, col] of [[26, 0.06, FOX], [10, 0.16, PAL.goldPale], [2.6, 0.95, PAL.paperLight]]) {
      ctx.strokeStyle = rgba(col, al * a);
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(PAL.paperLight, 0.5 * a);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const h of this.hairs) {
      if (h.i > n) continue;
      const g = clamp((n - h.i) / 8);
      ctx.moveTo(h.pts[0][0], h.pts[0][1]);
      ctx.quadraticCurveTo(h.pts[1][0], h.pts[1][1], h.pts[0][0] + (h.pts[2][0] - h.pts[0][0]) * g, h.pts[0][1] + (h.pts[2][1] - h.pts[0][1]) * g);
    }
    ctx.stroke();
    ctx.restore();
    if (rise < 1) {
      const tip = P[n];
      glow(ctx, tip[0], tip[1], 40, PAL.goldPale, 0.8 * a);
      glow(ctx, tip[0], tip[1], 12, PAL.white, 0.9 * a);
    }
    // the tones on their way up, and the ones the Circle has taken
    for (const p of s.f.rising) {
      const q = this.at(p.u);
      glow(ctx, q.x, q.y, 34, toneLight(p.tone), 0.85);
      ctx.fillStyle = rgba(toneLight(p.tone), 1);
      ctx.beginPath();
      ctx.arc(q.x, q.y, 7, 0, TAU);
      ctx.fill();
    }
    const name = s.f.name;
    name.forEach((tone, i) => {
      const ang = -Math.PI / 2 - 1.3 + i * 0.52 + Math.sin(t * 0.6) * 0.04;
      const r = SKY.r + 40;
      const x = SKY.x + Math.cos(ang) * r;
      const y = SKY.y + Math.sin(ang) * r;
      const k = 0.7 + 0.3 * Math.sin(t * 2 + i) + s.f.said;
      glow(ctx, x, y, 34 + 20 * s.f.said, toneLight(tone), 0.6 * k);
      ctx.fillStyle = rgba(toneLight(tone), 0.95);
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, TAU);
      ctx.fill();
    });
  }
}

// ------------------------------------------------------------------ what happens

/** The shard goes into the rain pool, or comes out of it. */
async function poolTouched(s) {
  const f = s.f;
  if (!(await s.approach('pool'))) return;
  await s.cut(async () => {
    const t = s.ting;
    t.face(POOL.x);
    if (t.has('shard')) {
      const c = t.chipPoint;
      await s.tween(t, { lean: 0.4 }, 0.2, ease.out);
      t.clear();
      s.tween(t, { lean: 0 }, 0.3, ease.back);
      await fly(s, c, { x: POOL.x - 6, y: POOL.y }, 110);
      f.shardAt = 'pool';
      s.sfx('plop', { x: POOL.x });
      s.ripple(POOL.x - 6, POOL.y, { r0: 4, r1: 70, squash: 0.22, dur: 1, color: PAL.goldPale, width: 2, light: true });
      s.burst('drop', POOL.x - 6, POOL.y - 4, { n: 7, spread: 6, light: true });
      await s.tween(f, { poolK: 1 }, 0.5, ease.out);
      // its light finds the web
      await s.tween(f, { beamK: 1 }, 0.9, ease.io);
      s.tween(f.web, { lit: 1 }, 0.6);
      f.web.shakeK = 0.6;
      s.sfx('shimmer', { x: WEB.x, dur: 1.6 });
      s.voice('spider', 'surprised', { x: WEB.x });
      await s.wait(0.5);
      await landed(s);
      await t.emote('joy');
    } else if (f.shardAt === 'pool' && t.empty) {
      s.tween(f, { beamK: 0 }, 0.3);
      s.tween(f.web, { lit: 0 }, 0.5);
      f.flagLit = false;
      await s.tween(f, { poolK: 0 }, 0.25);
      await fly(s, { x: POOL.x - 6, y: POOL.y }, t.chipPoint, 120);
      f.shardAt = 'bowl';
      await t.take({ kind: 'shard' });
      s.sfx('ting', { tone: 'zhi', x: t.x, vel: 0.5 });
    } else t.emote('think');
  });
}

/** The beam has come to rest somewhere: what it lights answers. */
async function landed(s) {
  const f = s.f;
  if (f.shardAt !== 'pool') return;
  const aim = AIMS[f.aim].name;
  f.flagLit = aim === 'flag' && !f.joined;
  if (aim === 'elder') {
    const e = f.elder;
    e.wake(5);
    e.mood = 'grumpy';
    e.lum = 1;
    s.voice('elder', 'grumpy', { x: e.x });
    s.burst('spore', e.x, e.y - 200, { n: 16, spread: 150, light: true });
    s.clock.wait(3).then(() => (e.mood = 'calm'));
  } else if (aim === 'flag') {
    if (f.joined) {
      f.cobbles.poke(s);
      return;
    }
    // lit, the perfect thing shows the ghost of the tone it had; and it can be listened to
    f.flag.ghost(s).light = true;
    s.sfx('pure', { tone: 'gong', x: FLAG.x, dur: 1.2, vel: 0.5 });
    f.tuner.nudge(f.flag, 3.2);
    s.stinger('step');
  } else {
    s.burst('glint', 900, 60, { n: 9, spread: 120, light: true });
    f.owl.wake(4);
    s.voice('owl', 'chat', { x: f.owl.x });
  }
}

async function webTouched(s) {
  const f = s.f;
  const web = f.web;
  if (web.busy || s.busy) return;
  f.flagLit = false;
  f.aim = (f.aim + 1) % AIMS.length;
  await web.turnTo(AIMS[f.aim].yaw);
  await landed(s);
}

/** The flagstone has heard its own tone. It is cobbles again, and the threads go through. */
async function breakFlag(s) {
  const f = s.f;
  await s.cut(async () => {
    const flag = f.flag;
    f.flagLit = false;
    flag.pulse = 1;
    s.sfx('unperfect', { x: FLAG.x });
    s.note('bowl', 'gong', { x: FLAG.x });
    s.puff(FLAG.x, FLAG.y - 70, 'gong', { r: 34, light: true });
    await s.run(0.7, (k) => (flag.rot = Math.sin(k * 40) * 0.012 * (1 - k)));
    flag.rot = 0;
    s.shake(5, 0.4);
    s.sfx('roll', { x: FLAG.x, dur: 1 });
    s.burst('dust', FLAG.x, FLAG.y + 60, { n: 22, spread: 70, light: true });
    s.remove(flag);
    f.joined = true;
    await f.cobbles.tumble();
    s.voice('stone', 'wake', { x: FLAG.x });
    await s.wait(0.5);
    // the cut ends reach for each other, and join
    s.sfx('rustle', { x: FLAG.x, dur: 2 });
    f.net.heal('cutB', 2.2);
    const m = await f.net.heal('cutA', 2.2);
    s.burst('gold', m.x, m.y, { n: 10, spread: 12, light: true });
    s.sfx('glint', { x: m.x });
    // and the two halves of the forest hear each other for the first time
    f.elder.sing();
    await f.net.wave('Es', { from: f.elder, speed: 320 });
    s.stinger('step');
    s.ting.emote('joy');
  });
}

/** Before the forest is joined: the ring sings whole, alone, and its light dies at the stone. The cup gives the shard back. */
async function ringAlone(s) {
  const f = s.f;
  const t = s.ting;
  if (!(await s.approach('ring'))) return;
  await s.cut(async () => {
    t.face(CUP.x);
    await toCup(s);
    await s.wait(0.5);
    for (let k = 1; k <= 9; k++) {
      f.ring[k - 1].sing({ stay: 5 });
      await s.wait(0.17);
    }
    s.sfx('ting', { tone: 'gong', octave: 1, x: CUP.x, vel: 0.6 });
    f.cupPulse = 0.5;
    s.tween(f, { cupPulse: 0 }, 1);
    const r = await f.net.wave('R', { from: f.ringProxy, speed: 280 });
    await s.wait(0.4);
    if (r.died.length) await s.think(f.cup, ['hollow:square', 'q'], { dur: 1.8, up: 70 });
    await fromCup(s);
  });
}

async function toCup(s) {
  const f = s.f;
  const t = s.ting;
  const c = t.chipPoint;
  await s.tween(t, { lean: 0.4 }, 0.2, ease.out);
  t.clear();
  s.tween(t, { lean: 0 }, 0.3, ease.back);
  await fly(s, c, { x: CUP.x, y: CUP.y - 25 }, 90);
  f.shardAt = 'cup';
  f.cup.holds = true;
  f.cup.wake(60);
  f.cup.bounce(1.2);
  f.cupK = 1;
  s.note('drop', 'zhi', { x: CUP.x, octave: 1 });
  s.ripple(RING.x, RING.y, { r0: 20, r1: 130, squash: RING.ry / RING.rx, dur: 1.2, color: PAL.goldPale, width: 2, light: true });
}

async function fromCup(s) {
  const f = s.f;
  const t = s.ting;
  f.cup.bounce(1.4);
  f.cupK = 0;
  f.cup.holds = false;
  await fly(s, { x: CUP.x, y: CUP.y - 25 }, t.chipPoint, 120, 0.7);
  f.shardAt = 'bowl';
  await t.take({ kind: 'shard' });
  s.sfx('ting', { tone: 'zhi', x: t.x, vel: 0.5 });
}

/** Light that stays: everything a pulse reaches from now on keeps its glow. */
function holdLight(s, id) {
  const f = s.f;
  const n = f.net.nodes[id];
  s.tween(n, { hold: 1 }, 0.8);
  for (const e of n.edges) s.tween(e, { hold: 1 }, 1.2);
}

/** THE GREETING. */
async function greet(s) {
  const f = s.f;
  const t = s.ting;
  const net = f.net;
  const enso = f.enso;
  if (!(await s.approach('ring'))) return;
  await s.cut(async () => {
    f.greeting = true;
    s.music(null);
    t.face(CUP.x);
    await toCup(s);
    t.lookAt(CUP.x, CUP.y - 20);
    await s.wait(1.2); // nothing, for a moment: the circle on the forest floor is closed, with a light where the gap was

    // 1. the ring, whole for the first time: the note runs all the way round and comes home
    for (let k = 1; k <= 9; k++) {
      const m = f.ring[k - 1];
      m.lum0 = 0.7;
      m.sing({ stay: 200 });
      await s.wait(0.22);
    }
    s.sfx('ting', { tone: 'gong', octave: 1, x: CUP.x });
    f.cupPulse = 0.6;
    s.tween(f, { cupPulse: 0 }, 1.6);
    s.ripple(RING.x, RING.y, { r0: 60, r1: 260, squash: RING.ry / RING.rx, dur: 1.8, color: PAL.goldPale, width: 3, light: true });
    await s.wait(0.9);

    // 2. down, and out through every thread; each mushroom sings as the light comes to it
    const sung = new Set();
    net.onNode = (id) => {
      holdLight(s, id);
      const m = f.atNode[id];
      if (m && m.sing && !sung.has(m)) {
        sung.add(m);
        if (m !== f.ringProxy) {
          m.lum0 = 0.75;
          m.sing({ stay: 200, dur: 2.4 });
        }
      }
      if (id === 'E') {
        f.hog.awake = true;
        s.tween(f.hog, { out: 1 }, 0.4, ease.back);
        s.voice('hedgehog', 'surprised', { x: f.hog.x });
      }
      if (id === 'D2') f.cobbles.poke(s);
      if (id === 'K') f.mole.poke(s);
      if (id === 'T') {
        f.atTrunk = true;
        s.tween(f, { up: 1 }, 7, ease.io); // 3. and up the far trunks, while the great trunk's stairs sing
        if (f.dragon) f.dragon.lookAt(STAIRS[2][0], STAIRS[2][1]);
      }
      if (id[0] === 'k' && id !== 'k0' && id !== 'k7') {
        const b = f.brackets[Number(id[1]) - 1];
        b.lum0 = 0.75;
        b.sing({ stay: 200, dur: 2 });
      }
    };
    t.lookAt(null);
    const wave = net.wave('R', { speed: 300 });
    s.tween(f, { dawn: 0.45 }, 9, ease.io);
    await s.until(() => f.atTrunk); // the stairs go on singing while the spirits gather
    await s.wait(1.2);
    for (const m of f.singers) {
      m.lum0 = Math.max(m.lum0, 0.7);
      m.wake(200);
    }
    f.owl.wake(200);
    await s.wait(0.4);

    // 4. the spirits met on the way come, each a small light, each with its voice
    const seats = [];
    const nm = VOICES.filter((v) => v[0] !== 'jackdaw' && !(v[0] === 'dragon' && f.dragon)).length;
    for (let i = 0; i < nm; i++) {
      const a = 0.98 + ((TAU - 0.68) * i) / (nm - 1);
      seats.push({ x: SKY.x - 76 + Math.cos(a) * 200, y: 428 + Math.sin(a) * 66 });
    }
    let seat = 0;
    f.motes = [];
    for (const [kind, from] of VOICES) {
      if (kind === 'jackdaw') {
        // the Circle's only friend, last, in person
        const jd = s.add(new Jackdaw({ x: SKY.x + 200, y: -80, dir: -1, light: true, z: 7300, pose: 'fly' }));
        f.jackdaw = jd;
        await jd.flyTo(s, ELDER.x + 24, ELDER.y - 340, { dur: 1.5, arc: -60 });
        f.elder.lookAt(jd.x, jd.y - 200);
        s.voice('jackdaw', 'happy', { x: jd.x });
        await jd.caw(s, 1);
        f.elder.lookAt(null);
        await s.wait(0.3);
        continue;
      }
      if (kind === 'dragon' && f.dragon) {
        f.dragon.lookAt(null);
        f.dragon.say(s, 'happy');
        await s.wait(0.55);
        continue;
      }
      const to = seats[seat];
      const m = s.add(new Mote({ x: from === 'valley' ? -40 : 1560 + seat * 10, y: from === 'valley' ? 640 - seat * 16 : -40, color: toneLight(TONE_ORDER[seat % 5]) }));
      seat++;
      f.motes.push(m);
      s.tween(m, { k: 1 }, 0.4);
      s.tween(m, { x: to.x }, 1.5, ease.io);
      s.tween(m, { y: to.y }, 1.5, ease.out);
      s.clock.wait(0.25).then(() => {
        s.voice(kind, 'happy', { x: clamp(m.x, 0, 1920) });
        m.pulse = 1;
      });
      await s.wait(0.52);
    }
    await s.wait(0.9);

    // 5. together: one chord, the five tones, every voice
    const chord = async (dur, gap) => {
      for (const tone of TONE_ORDER) {
        let first = true;
        for (const m of f.singers) {
          if (m.tone !== tone || !m.visible) continue;
          m.sing({ stay: 200, mute: !first && m.kind !== 'elder', dur });
          first = false;
        }
        if (gap) await s.wait(gap);
      }
      for (const m of f.motes) m.pulse = 1;
      f.cupPulse = 0.6;
      s.tween(f, { cupPulse: 0 }, 2);
      for (const r of [300, 620, 980]) s.ripple(RING.x, RING.y, { r0: 60, r1: r, squash: 0.2, dur: 2.4 + r / 500, color: PAL.goldPale, width: 2, light: true, alpha: 0.7 });
    };
    await wave;
    s.stinger('wonder');
    s.tween(s.tint, { alpha: NIGHT.alpha - 0.06 }, 4, ease.io);
    s.tween(f, { dawn: 0.7 }, 4, ease.io);
    await chord(4.5, 0.32);
    t.emote('joy');
    await s.wait(1.3);

    // 6. a thread of light grows up to the opened Circle
    t.lookAt(SKY.x, SKY.y);
    for (const m of f.motes) {
      m.lx = 0;
      m.ly = -1;
    }
    f.elder.lookAt(SKY.x, SKY.y - 200);
    f.threadK = 1;
    s.sfx('shimmer', { x: CUP.x, dur: 5 });
    let step = 0;
    await s.run(
      4.2,
      (k) => {
        f.rise = k;
        if (k * 10 > step) {
          s.note('mushroom', TONE_ORDER[step % 5], { octave: 1 + Math.floor(step / 5), x: CUP.x, vel: 0.5, dur: 0.6 });
          step++;
        }
      },
      ease.io,
    );
    f.rise = 1;
    enso.pulse(1);
    s.voice('circle', 'surprised', { x: SKY.x });
    s.ripple(SKY.x, SKY.y, { r0: SKY.r, r1: SKY.r + 120, dur: 1.6, color: PAL.goldPale, width: 2, light: true });
    await s.wait(1.3);

    // 7. the name. The five tones go up the thread, one by one; the Circle takes each.
    for (const tone of TONE_ORDER) {
      const who = f.singers.find((m) => m.tone === tone && m.kind !== 'ring' && m.kind !== 'bracket' && m.kind !== 'sprout');
      who.sing({ stay: 200, dur: 1.4 });
      const p = { u: 0, tone };
      f.rising.push(p);
      s.tween(p, { u: 0.94 }, 1.5, ease.io).then(() => {
        f.rising.splice(f.rising.indexOf(p), 1);
        f.name.push(tone);
        enso.pulse(0.55);
        s.sfx('pure', { tone, to: 'valley', x: SKY.x, dur: 5 });
      });
      await s.wait(0.72);
    }
    await s.wait(1.9);
    // and says them back: it has a name now, and the name is a chord
    enso.pulse(1.3);
    f.said = 1;
    s.tween(f, { said: 0.25 }, 5, ease.out);
    s.voice('circle', 'happy', { x: SKY.x });
    for (const tone of TONE_ORDER) s.sfx('pure', { tone, to: 'valley', octave: 1, x: SKY.x, dur: 4.5, vel: 0.7 });
    s.ripple(SKY.x, SKY.y, { r0: SKY.r, r1: SKY.r + 260, dur: 2.6, color: PAL.goldPale, width: 3, light: true });
    await s.wait(1.2);
    await chord(5, 0);
    if (f.dragon) f.dragon.happy(s);
    if (f.jackdaw) f.jackdaw.caw(s, 2);
    await s.wait(3.4);

    // 8. it settles. The lights stay, lower. The small spirits go up the thread and home.
    s.tween(s.tint, { alpha: NIGHT.alpha - 0.03 }, 4, ease.io);
    s.tween(f, { dawn: 0.4, threadK: 0.45 }, 4, ease.io);
    f.motes.forEach((m, i) => {
      s.clock.wait(i * 0.22).then(async () => {
        s.tween(m, { x: SKY.x + (i - 4) * 16 }, 3.2, ease.io);
        await s.tween(m, { y: SKY.y + 30 }, 3.2, ease.in);
        await s.tween(m, { k: 0 }, 0.5);
        enso.pulse(0.25);
        s.remove(m);
      });
    });
    f.elder.lookAt(null);
    t.lookAt(null);
    for (const m of f.singers) m.lum0 = 0.45;
    await s.wait(3.6);
    // the cup gives the shard back
    f.cup.poke(s, 'happy');
    await fromCup(s);
    f.cup.wake(4);
    f.greeted = true;
    f.greeting = false;
    s.get('down').enabled = true;
    net.onNode = f.nightNode;
    s.stinger('solve');
    await t.emote('joy');
    await s.think(t, ['cup', 'arrow', 'moon'], { dur: 2 });
  });
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'greeting',
  act: 4,
  tint: NIGHT,

  paint(P) {
    HOLLOW.paintFar(P.far, { circle: false });
    HOLLOW.paintMid(P.mid, { healed: true });
    HOLLOW.paintNear(P.near, { shafts: false });
  },

  setup(s) {
    s.tint = { ...NIGHT }; // our own copy: it lifts when the forest is all alight
    const f = HOLLOW.buildHollow(s, { night: true, gap1: true, gap2: true, hogMoved: true, stairs: true, joined: false });
    Object.assign(f, { shardAt: 'bowl', aim: 0, poolK: 0, beamK: 0, cupK: 0, cupPulse: 0, flagLit: false, greeted: false, dawn: 0, up: 0, rise: 0, threadK: 0, rising: [], name: [], said: 0, motes: [] });
    HOLLOW.makeCobbles(s, { shown: false });
    f.enso = s.add(new Enso({ x: SKY.x, y: SKY.y, r: SKY.r }));
    f.enso.onClick = () => {
      f.enso.pulse(0.5);
      s.sfx('pure', { tone: f.name.length ? f.name[Math.floor(Math.random() * 5)] : 'gong', to: 'valley', x: SKY.x, dur: 1.2 });
    };
    s.add(new Glows());
    f.flyShard = s.add(new FlyShard());
    s.add(new Thread(s));
    for (const m of f.singers) m.lum0 = 0.08;

    // what a pulse does at night, before and after the Greeting
    f.nightNode = f.net.onNode;
    f.net.onDie = (e, x, y, w) => {
      if (w.weak) return;
      s.burst('dust', x, y, { n: 5, spread: 6, color: PAL.inkMist, light: true });
      if (e.id === 'cutA') {
        s.sfx('pure', { tone: 'gong', x: FLAG.x, dur: 0.4, vel: 0.5 });
        f.flag.pulse = 0.7;
      }
    };

    // the pool, the web, the flagstone, the cup: what they do tonight
    f.stump.onClick = () => poolTouched(s);
    f.web.onClick = () => webTouched(s);
    f.tuner = new Tuner(s, {
      find: (x, y) => (f.flagLit && !f.joined && f.flag.contains(x, y) ? f.flag : null),
      perfect: () => !f.joined,
      onWake: () => breakFlag(s),
    });
    f.flag.onClick = () => {
      f.flag.touch(s);
      if (f.flagLit) f.tuner.nudge(f.flag, 3);
    };
    f.cup.onClick = async () => {
      const t = s.ting;
      if (f.greeted || !t.has('shard')) {
        f.cup.poke(s, 'chat');
        s.note('drop', 'zhi', { x: CUP.x, octave: 1 });
        if (!f.greeted && !s.busy) s.think(f.cup, ['shard', 'q'], { dur: 1.6, up: 70 });
        return;
      }
      if (f.joined) await greet(s);
      else await ringAlone(s);
    };

    // the great trunk answers a knock
    s.actor({
      name: 'trunk',
      x: 1790,
      y: 380,
      z: 2,
      hit: (px, py) => px > HOLLOW.trunkL(py) + 6 && py < 740,
      onClick: (sc, a, p) => {
        s.sfx('tap', { x: p.x });
        s.burst('dust', p.x, p.y, { n: 3, spread: 10, color: PAL.umber, light: true });
      },
    });

    // the way out, afterwards
    s.actor({
      name: 'down',
      x: 40,
      y: 660,
      z: 3,
      enabled: false,
      cursor: 'walk',
      hit: { w: 150, h: 260 },
      onClick: async () => {
        s.walk.setOpen('entry', true);
        if (!(await s.approach('off'))) return;
        s.exit('waters');
      },
    });

    // the little dragon brings the bowl down, and stays
    s.walk.setOpen('entry', false);
    s.placeTing('gap2', { item: { kind: 'shard' } });
    const dr = s.add(new Dragon({ x: 1500, y: -160, s: 0.66, dir: -1, z: 6000, light: true, glow: 0.6 }));
    dr.tuck();
    dr.carry(s.ting);
    dr.onClick = () => dr.happy(s);
    f.dragon = dr;

    s.ambience({ night: 0.5, crickets: 0.25, drips: 0.3 });
    s.space?.('forest');
    s.music({ mode: 'yu', mood: 'night', density: 0.2 });
  },

  async enter(s) {
    const f = s.f;
    const dr = f.dragon;
    await dr.flyPath(s, [[1330, 120], [1180, 380], [1290, 560], [1400, 610]], { dur: 3.6 });
    const t = dr.release();
    const g = s.walk.node('gap2');
    await t.hopTo(g.x, g.y, { h: 50, dur: 0.45, node: 'gap2' });
    await dr.flyPath(s, [[1540, 560], [1600, 640]], { dur: 1.2 });
    await dr.coil(s, { x: 1512, y: 704 });
    dr.z = 700;
    s.walk.setOpen('pastHog', false); // the dragon sleeps where the hedgehog did
    await s.wait(0.3);
    t.lookAt(SKY.x, SKY.y);
    f.enso.pulse(0.5);
    await s.wait(1);
    t.lookAt(null);
  },

  update(s, dt) {
    const f = s.f;
    f.tuner.update(dt);
    // while the beam rests on it, the flagstone shows its ghost tone now and then
    if (f.flagLit && !f.joined && !s.busy) {
      f.ghostT = (f.ghostT ?? 2.5) - dt;
      if (f.ghostT < 0) {
        f.ghostT = 3.4;
        f.flag.ghost(s).light = true;
      }
    }
    // the ring ducks as the bowl steps through it
    const t = s.ting;
    for (const m of f.ring) {
      const on = Math.abs(t.x - m.x) < 30 && t.walking;
      if (on && !m._on) {
        m.wake(1.5);
        m.bounce(0.8);
        m.lum = 0.8;
      }
      m._on = on;
    }
  },

  drawFront(ctx, s) {
    const f = s.f;
    // the flagstone under the beam: itself, undimmed
    if (f.flagLit && !f.joined && f.beamK > 0.5) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      f.flag.draw(ctx);
      ctx.restore();
    }
    f.tuner.draw(ctx);
  },

  // a touch on the staff is the tuner's, whatever lies under it
  onPress(s, x, y) {
    return s.f.tuner.press(x, y);
  },
  onHoldStart(s, x, y) {
    const f = s.f;
    if (f.tuner.begin(x, y)) return;
    if (!f.joined && f.flag.contains(x + s.cam.x, y + s.cam.y)) f.flag.touch(s);
  },
  onHoldEnd(s) {
    s.f.tuner.end();
  },
  onDrag(s) {
    const p = s.game.pointer;
    if (!s.f.tuner.active) s.f.tuner.begin(p.downX, p.downY);
  },
  onDragEnd(s) {
    s.f.tuner.end();
  },

  onGround(s, x, y) {
    return HOLLOW.touchSoil(s, x, y);
  },

  async onRing(s, tone) {
    const f = s.f;
    const t = s.ting;
    // whoever is near answers the bowl, softly
    let n = 0;
    for (const m of f.singers) {
      if (!m.visible || Math.hypot(m.x - t.x, m.y - t.y) > 210 || n > 3) continue;
      n++;
      s.clock.wait(0.15 * n).then(() => (tone ? m.sing({ soft: true }) : m.wake(2.5)));
    }
  },

  hint(s) {
    const f = s.f;
    const t = s.ting;
    if (f.greeted) return ['cup', 'arrow', 'moon'];
    if (f.joined) return t.has('shard') ? ['shard', 'arrow', 'hollow:ring'] : ['shard', 'arrow', 'cup'];
    if (f.shardAt !== 'pool') return ['shard', 'arrow', 'drop'];
    if (!f.flagLit) return ['hollow:web', 'arrow', 'hollow:square'];
    return ['tune', 'hollow:square'];
  },

  solve: [
    async (s) => s.click('pool'),
    async (s) => {
      while (AIMS[s.f.aim].name !== 'flag') await s.click('web');
      await s.until(() => s.f.flagLit);
    },
    async (s) => {
      await s.f.tuner.solve(s.f.flag);
      await s.until(() => s.f.joined && !s.busy);
    },
    async (s) => s.click('pool'),
    async (s) => {
      await s.click('elfcup');
      await s.until(() => s.f.greeted);
    },
    async (s) => s.click('down'),
  ],
};

