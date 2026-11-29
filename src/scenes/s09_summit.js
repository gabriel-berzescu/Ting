// Act two, scene nine: THE SUMMIT. Night.
//
// The Circle, enormous, and under it the garden it once made perfect: gravel raked in exact lines, spheres, cones, a cone
// that was a pine, a round pond without a ripple, a straight path of exact stones. Even the stars near the Circle stand
// in rows. Everything is ruled and pale, and gives one pure tone when touched (together they are a harmonic series),
// and a grey puff, and nothing more. Nothing wakes. The bowl rings, and for the first time in the game nothing answers.
//
// At the end of the path, on a low plinth under the Circle, lie the jackdaw's gifts in rows: broken shining things, each
// with a small face, dozing, content. They are the only living things up here.
//
//   1. Walk the path. (Each stone gives its tone under the bowl's feet: up the series, toward the Circle.)
//      At the last stone the bowl stops: it does not dare.
//   2. Ring there. The broken things answer: the first answer on the summit. The jackdaw comes down from the cone
//      and sets Ting's shard in the one empty place in the rows. The shard answers too, in the bowl's own voice.
//   3. Go to the plinth. The bowl asks to be made whole. The Circle's light comes slowly down. White.
//
// The cursor's ring throws a pool of soft light on the ground here. Nobody says why.
//
// Scene 12 (the opening) is built on this one: see SUMMIT at the bottom of the file.

import { PAL, rgba, mix, TONES } from '../art/palette.js';
import { stroke, wash, blot, dots, line, quickStroke, ellipsePoly, glow } from '../art/brush.js';
import { mist, rock, theCircle, puddle } from '../art/landscape.js';
import { pine, grass, fern, moss, reeds } from '../art/plants.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { PerfectThing, PERFECT, perfectPen, sphere, cone } from '../cast/perfect.js';

const TINT = { color: '#3b4a6b', alpha: 0.58 };

const CIRCLE = { x: 1250, y: 132, r: 300 };
const HORIZON = 640; // the far edge of the garden
const KERB = (y) => 240 + (1080 - y) * 0.14; // its left edge: left of this the mountain is still alive
const PATH_Y = 938; // where the bowl's feet go
const PLINTH = { x: 1250, y: 884, w: 440, h: 50, depth: 58 }; // the foot of its front face; depth: how much of its top we see
const ROWS = [PLINTH.y - PLINTH.h - 38, PLINTH.y - PLINTH.h - 5]; // where the gifts stand: back row, front row
const COLS = 7; // places in the front row; the back row has one fewer, and stands in the gaps
const colX = (i) => PLINTH.x + (i - (COLS - 1) / 2) * 58;
const SHARD = { x: colX(3), y: ROWS[1] }; // the one empty place: the middle of the front row
const END = { x: PLINTH.x, y: PATH_Y + 6 }; // where Ting stands at the end
const AWE = { x: 1030, y: PATH_Y }; // the last stone of the path: as far as it dares, at first
const PINE = { x: 404, y: 850, hw: 108, h: 430, trunk: 42 };
const GROUND = '#a9b1b9';
const STAR = '#e6ecf4';

registerIcon('summitGifts', (c) => {
  c.lineJoin = 'round';
  c.lineWidth = 3;
  c.strokeStyle = PAL.ink;
  for (const [x, y, col, pts] of [
    [-16, 6, PAL.celadon, [[-10, -12], [12, -6], [2, 14], [-12, 6]]],
    [13, 8, PAL.gamboge, null],
    [2, -14, PAL.waterPale, [[-9, -8], [10, -10], [6, 9], [-4, 5]]],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    if (pts) {
      c.moveTo(x + pts[0][0], y + pts[0][1]);
      for (const p of pts) c.lineTo(x + p[0], y + p[1]);
      c.closePath();
    } else c.arc(x, y, 11, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = PAL.ink;
    c.beginPath();
    c.arc(x - 3.4, y, 1.9, 0, TAU);
    c.arc(x + 3.4, y, 1.9, 0, TAU);
    c.fill();
  }
});

// ------------------------------------------------------------------ the ruled picture

/** Where the gravel's lines run: a row of exact heights, wider apart as they come toward us. */
const RAKES = [];
for (let i = 0; 652 + i * 6 + 0.42 * i * i < 1130; i++) RAKES.push(652 + i * 6 + 0.42 * i * i);

/**
 * Everything that stands in the gravel, as the rake goes round it: { x, y (its foot), rx } for round things (the lines part
 * for it and three exact rings lie round it), or { x0, x1, y0, y1 } for a place the lines simply stop at.
 */
const ISLANDS = [];

function paintSky(g) {
  // night, laid on in one exact grade: no brush in it
  const gr = g.createLinearGradient(0, -48, 0, HORIZON);
  gr.addColorStop(0, rgba(PAL.nightDeep, 0.9));
  gr.addColorStop(0.6, rgba(PAL.night, 0.74));
  gr.addColorStop(1, rgba(PAL.indigo, 0.56));
  g.fillStyle = gr;
  g.fillRect(-48, -48, 2016, HORIZON + 48);
  g.fillStyle = rgba(PAL.indigo, 0.56);
  g.fillRect(-48, HORIZON, 2016, 600);
  // the cloud, far below and far away: level as a table
  g.fillStyle = rgba(PAL.indigoPale, 0.34);
  g.fillRect(-48, 598, 2016, 600);
  g.fillStyle = rgba(PAL.indigoPale, 0.3);
  g.fillRect(-48, 618, 2016, 600);
  g.strokeStyle = rgba(PERFECT.fill, 0.4);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-48, 598.5);
  g.lineTo(1968, 598.5);
  g.stroke();
}

function paintGround(g) {
  // the gravel: one flat tone
  g.save();
  g.fillStyle = GROUND;
  g.beginPath();
  g.moveTo(KERB(HORIZON), HORIZON);
  g.lineTo(1990, HORIZON);
  g.lineTo(1990, 1140);
  g.lineTo(KERB(1140), 1140);
  g.closePath();
  g.fill();
  g.clip();
  // the rake's lines: each a pale ridge with its shadow under it
  for (const y of RAKES) {
    // the stretches of this line that are not interrupted
    let cuts = [];
    for (const I of ISLANDS) {
      if (I.rx !== undefined) {
        const ry = I.rx * 0.3;
        const d = (y - I.y) / ry;
        if (Math.abs(d) < 1) {
          const half = I.rx * Math.sqrt(1 - d * d);
          cuts.push([I.x - half, I.x + half]);
        }
      } else if (y > I.y0 && y < I.y1) cuts.push([I.x0, I.x1]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    let x = KERB(y) + 10;
    const runs = [];
    for (const [a, b] of cuts) {
      if (a > x) runs.push([x, a]);
      x = Math.max(x, b);
    }
    runs.push([x, 1990]);
    const k = (y - HORIZON) / 440;
    for (const [dy, col, w] of [[0, rgba(PERFECT.fill, 0.62 + 0.2 * k), 1.1 + k * 0.7], [1.6 + k * 1.6, rgba(PAL.indigo, 0.3), 1 + k * 0.6]]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      for (const [a, b] of runs) {
        g.moveTo(a, y + dy);
        g.lineTo(b, y + dy);
      }
      g.stroke();
    }
  }
  // the rings the rake leaves round each thing
  for (const I of ISLANDS) {
    if (I.rx === undefined) continue;
    const k = (I.y - HORIZON) / 440;
    for (let n = 1; n <= 3; n++) {
      const rx = I.rx - n * (I.step ?? 13 + k * 5);
      if (rx < (I.core ?? 0)) break;
      for (const [dy, col, w] of [[0, rgba(PERFECT.fill, 0.62 + 0.2 * k), 1.1 + k * 0.7], [1.6 + k * 1.6, rgba(PAL.indigo, 0.3), 1 + k * 0.6]]) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.beginPath();
        g.ellipse(I.x, I.y + dy, rx, rx * 0.3, 0, 0, TAU);
        g.stroke();
      }
    }
  }
  g.restore();
  // the kerbs: the far edge and the left one
  perfectPen(g);
  g.fillRect(KERB(HORIZON), HORIZON - 7, 1990 - KERB(HORIZON), 7);
  g.fillStyle = PERFECT.shade;
  g.fillRect(KERB(HORIZON), HORIZON - 2, 1990 - KERB(HORIZON), 2);
  g.fillStyle = PERFECT.fill;
  g.beginPath();
  g.moveTo(KERB(HORIZON), HORIZON - 7);
  g.lineTo(KERB(HORIZON) + 9, HORIZON - 7);
  g.lineTo(KERB(1140) + 12, 1140);
  g.lineTo(KERB(1140), 1140);
  g.closePath();
  g.fill();
  g.strokeStyle = PERFECT.line;
  g.lineWidth = 1;
  g.stroke();
}

/** The last of the living mountain: the head of the stair at the lower left, outside the kerb. Brushed, as nothing else here is. */
function paintFringe(g) {
  // cloud still moves out here: the only breath of mist on the summit
  mist(g, { x: 60, y: 800, w: 520, h: 120, seed: 11, alpha: 0.5 });
  mist(g, { x: 10, y: 850, w: 420, h: 100, seed: 12, alpha: 0.6 });
  const edge = [[-60, 880], [40, 866], [130, 872], [KERB(880) - 6, 884]];
  const poly = [...edge, [KERB(1140) - 4, 1140], [-60, 1140]];
  g.save();
  g.fillStyle = '#cfc6b0';
  g.beginPath();
  g.moveTo(poly[0][0], poly[0][1]);
  for (const p of poly) g.lineTo(p[0], p[1]);
  g.closePath();
  g.fill();
  g.restore();
  wash(g, poly, { color: PAL.inkMid, alpha: 0.5, spread: 0.012, seed: 3, grain: 0.6, layers: 10 });
  wash(g, [[-60, 960], [200, 950], [230, 1140], [-60, 1140]], { color: PAL.ink, alpha: 0.3, spread: 0.06, seed: 4 });
  stroke(g, edge, { w: 6, dry: 0.5, alpha: 0.85, seed: 5, wobble: 1 });
  // the top steps of the stair
  for (const [x0, x1, y] of [[-60, 150, 1010], [-60, 120, 1052]]) {
    stroke(g, [[x0, y], [(x0 + x1) / 2, y + 2], [x1, y - 2]], { w: 5, dry: 0.5, alpha: 0.75, seed: y });
    line(g, [[x1, y - 2], [x1 + 6, y + 36]], { w: 2, alpha: 0.55, seed: y + 1 });
  }
  rock(g, 96, 884, 150, 86, { seed: 9, moss: 1, lean: -0.5 });
  moss(g, 150, 960, 130, { h: 16, seed: 3 });
  // grass, and all of it leans away from the garden
  for (const [x, y, h] of [[190, 892, 46], [150, 890, 34], [214, 950, 40], [60, 986, 30]]) {
    for (let i = 0; i < 6; i++) {
      const hh = h * (0.6 + ((i * 37) % 10) / 20);
      quickStroke(g, [[x + i * 3 - 9, y], [x + i * 3 - 16 - hh * 0.25, y - hh * 0.6], [x + i * 3 - 30 - hh * 0.6, y - hh * 0.86]], { w: 3, color: PAL.mossDeep, alpha: 0.9, taper: [0.05, 0.75], tip: [0.9, 0.02] });
    }
  }
  dots(g, 120, 1000, { n: 16, rx: 90, ry: 30, color: PAL.mossDeep, alpha: [0.3, 0.7], seed: 6 });
  mist(g, { x: 20, y: 1080, w: 520, h: 110, seed: 5, alpha: 0.85 });
}

function paintNear(g, o = {}) {
  // close to the eye: one more sphere, most of it out of the picture, and the breath of the cloud we came up through
  mist(g, { x: -40, y: 1100, w: 560, h: 120, seed: 8, alpha: 0.9 });
  if (o.alive) {
    // (scene 12, once the wave has passed: s.repaint('near', (g) => SUMMIT.paintNear(g, { alive: true })))
    rock(g, 1800, 1150, 520, 190, { seed: 5, moss: 1, lean: -0.3 });
    grass(g, 1560, 1090, { n: 7, h: 60, seed: 3, color: PAL.pine });
    return;
  }
  g.save();
  g.fillStyle = rgba(PAL.indigo, 0.25);
  g.beginPath();
  g.ellipse(1846, 1108, 250, 40, 0, 0, TAU);
  g.fill();
  g.restore();
  sphere(g, 1790, 1196, 230);
}

// ------------------------------------------------------------------ perfect things

/** A PerfectThing of this garden: it knows its place in the harmonic series, and its outline is drawn as light when it sounds. */
class Perfect extends PerfectThing {
  touch(s) {
    this.pulse = 1;
    s.sfx('pure', { tone: this.h[0], octave: this.h[1], x: this.x, dur: this.long ?? 1.3 });
    s.puff(this.x, this.y - this.top, null, { dull: true });
  }
  draw(ctx) {
    if (this.alpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= this.alpha;
    ctx.translate(this.x, this.y);
    this.shape(ctx, this);
    ctx.restore();
  }
  /** Called after the night is laid over the picture: the hairline of light that runs round it. */
  drawPulse(ctx) {
    if (this.pulse <= 0.01 || !this.path) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = rgba('#ffffff', this.pulse * this.alpha);
    ctx.lineWidth = 2;
    ctx.shadowColor = rgba('#fff6d8', this.pulse);
    ctx.shadowBlur = 16;
    ctx.beginPath();
    this.path(ctx, this);
    ctx.stroke();
    ctx.restore();
  }
}

/** The exact shadow a thing throws: a flat ellipse, a little to the right, as if the light stood still. */
function shade(ctx, rx) {
  ctx.fillStyle = rgba(PAL.indigo, 0.3);
  ctx.beginPath();
  ctx.ellipse(rx * 0.2, 0, rx, rx * 0.2, 0, 0, TAU);
  ctx.fill();
}

// what stands where: [kind, name, x, y, size..., tone it had alive, [pure tone, octave]]. The pure tones are harmonics of one low gong.
const SPHERES = [
  ['boulder', 712, 878, 64, 'gong', ['gong', -2]],
  ['stone', 812, 896, 37, 'yu', ['jue', -1]],
  ['pebble', 628, 904, 23, 'zhi', ['zhi', -1]],
];
const CONES = [
  ['bush0', 1604, 880, 37, 104, 'shang', ['gong', 0]],
  ['bush1', 1694, 886, 30, 82, 'jue', ['shang', 0]],
  ['bush2', 1772, 892, 24, 62, 'zhi', ['jue', 0]],
];
const POND = { x: 1002, y: 738, rx: 196, ry: 36 };
const STONES = [330, 470, 610, 750, 890, 1030].map((x, i) => ({ x, y: PATH_Y, w: 104, h: 28, h2: [['gong', -1], ['jue', -1], ['zhi', -1], ['gong', 0], ['shang', 0], ['jue', 0]][i], tone: ['gong', 'shang', 'jue', 'zhi', 'yu', 'gong'][i] }));

for (const [, x, y, r] of SPHERES) ISLANDS.push({ x, y, rx: r + 50, core: r * 0.9 });
for (const [, x, y, hw] of CONES) ISLANDS.push({ x, y, rx: hw + 46, core: hw });
ISLANDS.push({ x: PINE.x, y: PINE.y, rx: 110, core: 30 });
ISLANDS.push({ x: POND.x, y: POND.y, rx: POND.rx + 40, core: POND.rx, step: 11 });
ISLANDS.push({ x0: STONES[0].x - 70, x1: END.x + 124, y0: PATH_Y - 26, y1: PATH_Y + 22 });
ISLANDS.push({ x0: PLINTH.x - PLINTH.w / 2 - 18, x1: PLINTH.x + PLINTH.w / 2 + 18, y0: PLINTH.y - PLINTH.h - PLINTH.depth - 12, y1: PLINTH.y + 14 });

function makeGarden(s) {
  const things = [];
  const add = (o) => {
    const p = s.add(new Perfect({ onClick: (sc, a) => touched(sc, a), ...o }));
    things.push(p);
    return p;
  };
  // the pine: a cone on an exact stem
  add({
    name: 'cone',
    kind: 'pine',
    x: PINE.x,
    y: PINE.y,
    z: PINE.y,
    top: PINE.h + PINE.trunk + 10,
    tone: 'jue',
    h: ['gong', -1],
    long: 2,
    hit: { poly: [[-PINE.hw, -PINE.trunk], [0, -PINE.trunk - PINE.h], [PINE.hw, -PINE.trunk], [12, -PINE.trunk], [12, 0], [-12, 0], [-12, -PINE.trunk]] },
    shape(ctx) {
      shade(ctx, 70);
      perfectPen(ctx);
      ctx.fillRect(-9, -PINE.trunk, 18, PINE.trunk);
      ctx.fillStyle = PERFECT.shade;
      ctx.fillRect(-9, -PINE.trunk, 5, PINE.trunk);
      ctx.strokeRect(-9, -PINE.trunk, 18, PINE.trunk);
      cone(ctx, 0, -PINE.trunk, PINE.hw, PINE.h);
    },
    path(ctx) {
      ctx.moveTo(-PINE.hw, -PINE.trunk);
      ctx.lineTo(0, -PINE.trunk - PINE.h);
      ctx.lineTo(PINE.hw, -PINE.trunk);
      ctx.closePath();
    },
  });
  for (const [name, x, y, r, tone, h] of SPHERES) {
    add({
      name,
      kind: 'sphere',
      x,
      y,
      r,
      top: r * 2 + 8,
      tone,
      h,
      long: 1 + r / 40,
      hit: { r: Math.max(r, 34), y: -r },
      shape(ctx) {
        shade(ctx, r * 0.95);
        sphere(ctx, 0, -r, r);
      },
      path(ctx) {
        ctx.arc(0, -r, r + 3, 0, TAU);
      },
    });
  }
  for (const [name, x, y, hw, hh, tone, h] of CONES) {
    add({
      name,
      kind: 'cone',
      x,
      y,
      hw,
      hh,
      top: hh + 8,
      tone,
      h,
      hit: { w: Math.max(64, hw * 2), h: hh, ay: 1 },
      shape(ctx) {
        shade(ctx, hw * 0.95);
        cone(ctx, 0, 0, hw, hh);
      },
      path(ctx) {
        ctx.moveTo(-hw - 3, 2);
        ctx.lineTo(0, -hh - 4);
        ctx.lineTo(hw + 3, 2);
        ctx.closePath();
      },
    });
  }
  // the pond: not a ripple, not a reed
  add({
    name: 'pond',
    kind: 'pond',
    x: POND.x,
    y: POND.y,
    z: 20,
    top: 30,
    tone: 'yu',
    h: ['zhi', -2],
    long: 2.4,
    hit: (px, py) => ((px - POND.x) / POND.rx) ** 2 + ((py - POND.y) / (POND.ry + 12)) ** 2 < 1,
    shape(ctx) {
      perfectPen(ctx);
      ctx.fillStyle = '#e4ebf0';
      ctx.beginPath();
      ctx.ellipse(0, 0, POND.rx, POND.ry, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cdd8e2';
      ctx.beginPath();
      ctx.ellipse(0, 3, POND.rx - 10, POND.ry - 5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PERFECT.line, 0.7);
      ctx.lineWidth = 1;
      ctx.stroke();
    },
    path(ctx) {
      ctx.ellipse(0, 0, POND.rx + 3, POND.ry + 3, 0, 0, TAU);
    },
  });
  // the path: six exact stones, and a seventh, wider, before the plinth
  const slab = (o) =>
    add({
      kind: 'slab',
      z: 12,
      top: 34,
      hit: { w: o.w, h: 44, ay: 0.62 },
      shape(ctx) {
        // its top, and a thin exact edge toward us
        perfectPen(ctx);
        ctx.fillRect(-o.w / 2, -o.sh + 8, o.w, o.sh - 5);
        ctx.fillStyle = PERFECT.shade;
        ctx.fillRect(-o.w / 2, 3, o.w, 5);
        ctx.strokeRect(-o.w / 2, -o.sh + 8, o.w, o.sh);
        ctx.beginPath();
        ctx.moveTo(-o.w / 2, 3);
        ctx.lineTo(o.w / 2, 3);
        ctx.stroke();
      },
      path(ctx) {
        ctx.rect(-o.w / 2 - 3, -o.sh + 5, o.w + 6, o.sh + 6);
      },
      ...o,
    });
  s.f.stones = STONES.map((st, i) => slab({ name: 'slab' + i, x: st.x, y: st.y, w: st.w, sh: st.h, tone: st.tone, h: st.h2 }));
  s.f.stones.push(slab({ name: 'slabEnd', x: END.x, y: END.y, w: 196, sh: 32, tone: 'gong', h: ['gong', 1] }));
  s.f.things = things;
  return things;
}

/** A touch on a perfect thing: its pure tone, its grey puff, and the bowl turns to look. Nothing else. */
function touched(s, a) {
  a.touch(s);
  const t = s.ting;
  if (t && !s.busy && !t.walking) {
    t.face(a.x);
    t.lookAt(a.x, a.y - a.top * 0.5);
    s.f.lookT = 1.4;
    if (a.kind === 'pine' && !s.f.admired) {
      // it would like to be like that
      s.f.admired = true;
      s.think(t, ['cupWhole'], { dur: 2.2 });
    }
  }
}

function makeCircle(s) {
  // the Circle: drawn after the night, so it is the brightest thing in the game so far. It answers nothing.
  s.f.circle = s.actor({
    name: 'circle',
    x: CIRCLE.x,
    y: CIRCLE.y,
    z: -10,
    light: true,
    shine: 1,
    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      glow(ctx, this.x, this.y, CIRCLE.r * 2.1, PAL.white, 0.2 * this.shine);
      glow(ctx, this.x, this.y, CIRCLE.r * 1.25, PAL.white, 0.25 * this.shine);
      theCircle(ctx, this.x, this.y, CIRCLE.r, { sky: 0 });
      // and what falls from it onto the gravel
      ctx.globalCompositeOperation = 'screen';
      ctx.translate(this.x, PLINTH.y - 10);
      ctx.scale(1, 0.34);
      glow(ctx, 0, 0, 560, PAL.white, 0.13 * this.shine);
      ctx.restore();
    },
  });
  return s.f.circle;
}

function makeStars(s) {
  // stars. Far from the Circle they lie as stars do; near it they have been set in rows.
  const R = rng(1212);
  const list = [];
  for (let gy = 40; gy < HORIZON - 70; gy += 78) {
    for (let gx = 30; gx < 1920; gx += 78) {
      const a = R.r(TAU);
      const d = R.r(20, 120);
      list.push({ gx, gy, wx: gx + Math.cos(a) * d, wy: clamp(gy + Math.sin(a) * d * 0.8, 8, HORIZON - 60), r: R.r(1.1, 2.1), ph: R.r(TAU), order: clamp((gx - 250) / 430) });
    }
  }
  s.f.stars = s.actor({
    name: 'stars',
    z: -20,
    light: true,
    order: 1, // 1: as the Circle left them. 0: all of them free again (scene 12)
    draw(ctx) {
      const t = s.t;
      ctx.save();
      ctx.fillStyle = STAR;
      for (const st of list) {
        const o = st.order * this.order;
        const x = st.wx + (st.gx - st.wx) * o;
        const y = st.wy + (st.gy - st.wy) * o;
        if (Math.hypot(x - CIRCLE.x, y - CIRCLE.y) < CIRCLE.r + 34) continue;
        // not through the pine, whichever pine it is
        if (y > PINE.y - PINE.trunk - PINE.h - 30 && Math.abs(x - PINE.x - 30) < 190 * ((y - (PINE.y - PINE.trunk - PINE.h - 30)) / PINE.h) + 60) continue;
        const tw = 1 - (1 - o) * (0.35 + 0.35 * Math.sin(t * (1.3 + st.r) + st.ph));
        ctx.globalAlpha = this.alpha * 0.8 * tw;
        ctx.beginPath();
        ctx.arc(x, y, st.r * (o > 0.98 ? 0.85 : 1), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    },
  });
  return s.f.stars;
}

// ------------------------------------------------------------------ the plinth and what is kept on it

// the jackdaw's gifts: [name, tone, paint]. Each is painted in a box 52 x 52, standing on the bottom edge; its face goes at `eye`.
const GIFTS = [
  {
    name: 'celadon', tone: 'jue', eye: [25, 34],
    paint(g) {
      const p = [[8, 50], [5, 26], [22, 12], [44, 22], [46, 50]];
      wash(g, p, { color: PAL.celadon, alpha: 0.98, spread: 0.03, seed: 3, grain: 0.15 });
      line(g, [[5, 26], [22, 12], [44, 22]], { w: 3, color: PAL.biscuit, alpha: 0.95, seed: 4 });
      stroke(g, [...p, p[0]], { w: 2.4, alpha: 0.85, seed: 5, step: 2 });
      line(g, [[12, 44], [26, 40], [42, 44]], { w: 1.4, color: PAL.malachite, alpha: 0.7, seed: 6 });
    },
  },
  {
    name: 'mirror', tone: 'shang', eye: [26, 32],
    paint(g) {
      const p = [[12, 50], [6, 22], [30, 6], [46, 30], [38, 50]];
      wash(g, p, { color: PAL.waterPale, alpha: 0.98, spread: 0.02, seed: 3, grain: 0.1 });
      wash(g, [[10, 24], [30, 8], [36, 14], [14, 34]], { color: '#ffffff', alpha: 0.75, spread: 0.06, seed: 4, grain: 0 });
      stroke(g, [...p, p[0]], { w: 2.2, alpha: 0.85, seed: 5, step: 2 });
    },
  },
  {
    name: 'button', tone: 'gong', eye: [26, 34], gap: 13,
    paint(g) {
      wash(g, ellipsePoly(26, 33, 19, 18, 16), { color: PAL.gamboge, alpha: 0.98, spread: 0.03, seed: 3, grain: 0.15 });
      line(g, ellipsePoly(26, 33, 13, 12, 14).concat([[39, 33]]), { w: 1.6, color: PAL.ochre, alpha: 0.9, seed: 4 });
      const rim = ellipsePoly(26, 33, 19, 18, 18);
      stroke(g, rim.concat([rim[0]]), { w: 2.4, alpha: 0.85, seed: 5, taper: [0.02, 0.02], tip: [1, 1] });
    },
  },
  {
    name: 'bead', tone: 'yu', eye: [27, 37],
    paint(g) {
      const p = [];
      for (let a = Math.PI; a <= TAU + 0.01; a += 0.3) p.push([26 + Math.cos(a) * 19, 46 + Math.sin(a) * 22]);
      wash(g, [...p, [45, 50], [7, 50]], { color: PAL.malachite, alpha: 0.98, spread: 0.03, seed: 3, grain: 0.15 });
      wash(g, ellipsePoly(34, 34, 5, 6, 8), { color: '#ffffff', alpha: 0.6, spread: 0.2, seed: 4, grain: 0 });
      stroke(g, [[7, 50], ...p, [45, 50]], { w: 2.4, alpha: 0.85, seed: 5 });
      line(g, [[20, 24], [24, 30], [29, 30], [33, 24]], { w: 1.8, alpha: 0.8, seed: 6 });
    },
  },
  {
    name: 'spoon', tone: 'zhi', eye: [18, 36], gap: 10,
    paint(g) {
      stroke(g, [[26, 34], [38, 26], [36, 14], [46, 6]], { w: 5, color: PAL.inkMist, alpha: 1, taper: [0, 0.2], tip: [1, 0.7], seed: 3, grain: 0.1 });
      line(g, [[28, 31], [39, 25], [38, 14], [46, 7]], { w: 1.4, color: '#ffffff', alpha: 0.9, seed: 4 });
      wash(g, ellipsePoly(18, 37, 14, 12, 14, -0.3), { color: PAL.inkMist, alpha: 1, spread: 0.03, seed: 5, grain: 0.1 });
      wash(g, ellipsePoly(21, 33, 7, 5, 10, -0.3), { color: '#ffffff', alpha: 0.7, spread: 0.15, seed: 6, grain: 0 });
      const rim = ellipsePoly(18, 37, 14, 12, 16, -0.3);
      stroke(g, rim.concat([rim[0]]), { w: 2.2, alpha: 0.85, seed: 7, taper: [0.02, 0.02], tip: [1, 1] });
    },
  },
  {
    name: 'foil', tone: 'gong', eye: [26, 35],
    paint(g) {
      const p = [[6, 50], [10, 30], [4, 20], [20, 22], [26, 8], [34, 22], [48, 18], [42, 34], [48, 50]];
      wash(g, p, { color: PAL.goldPale, alpha: 0.98, spread: 0.02, seed: 3, grain: 0.1 });
      wash(g, [[10, 30], [20, 22], [26, 8], [28, 40]], { color: PAL.gold, alpha: 0.7, spread: 0.04, seed: 4, grain: 0.1 });
      wash(g, [[34, 22], [48, 18], [42, 34]], { color: '#ffffff', alpha: 0.6, spread: 0.05, seed: 5, grain: 0 });
      stroke(g, [...p, p[0]], { w: 2, alpha: 0.8, seed: 6, step: 2 });
      line(g, [[20, 22], [28, 40], [34, 22]], { w: 1.2, color: PAL.ochre, alpha: 0.8, seed: 7 });
    },
  },
  {
    name: 'coin', tone: 'shang', eye: [25, 26], gap: 15,
    paint(g) {
      // a third of it gone
      const p = [];
      for (let a = -0.5; a <= Math.PI + 1.2; a += 0.3) p.push([26 + Math.cos(a) * 19, 32 + Math.sin(a) * 18]);
      wash(g, [...p, [22, 28]], { color: mix(PAL.ochre, PAL.pine, 0.3), alpha: 0.98, spread: 0.03, seed: 3, grain: 0.2 });
      wash(g, [[20, 33], [32, 33], [32, 44], [20, 44]], { color: PAL.inkWarm, alpha: 0.9, spread: 0.03, seed: 4 });
      stroke(g, [[22, 28], ...p, [22, 28]], { w: 2.4, alpha: 0.85, seed: 5, step: 2 });
    },
  },
  {
    name: 'temmoku', tone: 'yu', eye: [26, 36], color: PAL.paperLight,
    paint(g) {
      const p = [[6, 50], [10, 24], [26, 18], [40, 8], [47, 30], [44, 50]];
      wash(g, p, { color: PAL.woodDark, alpha: 0.99, spread: 0.03, seed: 3, grain: 0.15 });
      wash(g, [[10, 24], [26, 18], [40, 8], [42, 16], [12, 30]], { color: PAL.ochre, alpha: 0.9, spread: 0.06, seed: 4 });
      stroke(g, [...p, p[0]], { w: 2.2, alpha: 0.85, seed: 5, step: 2 });
    },
  },
  {
    name: 'glass', tone: 'jue', eye: [26, 35],
    paint(g) {
      const p = [[10, 50], [8, 28], [18, 12], [36, 14], [44, 30], [40, 50]];
      wash(g, p, { color: mix(PAL.malachite, PAL.waterPale, 0.55), alpha: 0.9, spread: 0.03, seed: 3, grain: 0.05 });
      wash(g, [[12, 28], [20, 15], [26, 16], [16, 34]], { color: '#ffffff', alpha: 0.7, spread: 0.08, seed: 4, grain: 0 });
      stroke(g, [...p, p[0]], { w: 2, color: PAL.pine, alpha: 0.8, seed: 5, step: 2 });
    },
  },
  {
    name: 'key', tone: 'zhi', eye: [20, 20], gap: 9, s: 0.48,
    paint(g) {
      const ring = ellipsePoly(20, 20, 13, 13, 14);
      stroke(g, ring.concat([ring[0]]), { w: 6, color: PAL.ochre, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 3, grain: 0.1 });
      stroke(g, [[28, 30], [40, 40], [44, 50]], { w: 5.5, color: PAL.ochre, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 4, grain: 0.1 });
      stroke(g, [[38, 44], [32, 49]], { w: 4, color: PAL.ochre, alpha: 1, taper: [0, 0], tip: [1, 1], seed: 5 });
      wash(g, ellipsePoly(20, 20, 9.5, 9.5, 12), { color: PAL.goldPale, alpha: 0.95, spread: 0.03, seed: 6, grain: 0.1 });
      line(g, ellipsePoly(20, 20, 16, 16, 16).concat([[36, 20]]), { w: 1.6, alpha: 0.75, seed: 7 });
    },
  },
  {
    name: 'jingle', tone: 'gong', eye: [26, 28], gap: 14,
    paint(g) {
      wash(g, ellipsePoly(26, 33, 18, 17, 16), { color: mix(PAL.gold, PAL.umber, 0.35), alpha: 0.99, spread: 0.03, seed: 3, grain: 0.15 });
      wash(g, ellipsePoly(32, 25, 6, 5, 10), { color: PAL.goldPale, alpha: 0.8, spread: 0.2, seed: 4, grain: 0 });
      const rim = ellipsePoly(26, 33, 18, 17, 18);
      stroke(g, rim.concat([rim[0]]), { w: 2.4, alpha: 0.85, seed: 5, taper: [0.02, 0.02], tip: [1, 1] });
      // the slit it sang through, and the crack that stopped it
      stroke(g, [[16, 40], [26, 43], [36, 40]], { w: 3.4, alpha: 0.9, seed: 6, taper: [0.2, 0.2], tip: [0.4, 0.4] });
      line(g, [[36, 40], [40, 32], [38, 24]], { w: 1.4, alpha: 0.8, seed: 7 });
      line(g, [[22, 16], [26, 10], [30, 16]], { w: 2.4, color: PAL.umber, alpha: 0.9, seed: 8 });
    },
  },
  {
    name: 'rose', tone: 'shang', eye: [25, 38],
    paint(g) {
      const p = [[8, 50], [4, 30], [16, 14], [30, 20], [44, 10], [46, 50]];
      wash(g, p, { color: PAL.glaze, alpha: 0.99, spread: 0.03, seed: 3, grain: 0.1 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        wash(g, ellipsePoly(34 + Math.cos(a) * 5, 24 + Math.sin(a) * 5, 4.4, 3.2, 8, a), { color: PAL.rouge, alpha: 0.9, spread: 0.1, seed: i + 4, grain: 0 });
      }
      line(g, [[4, 30], [16, 14], [30, 20], [44, 10]], { w: 2.6, color: PAL.biscuit, alpha: 0.95, seed: 9 });
      stroke(g, [...p, p[0]], { w: 2.2, alpha: 0.85, seed: 10, step: 2 });
    },
  },
  {
    name: 'ring', tone: 'jue', eye: [26, 30], gap: 11, s: 0.5,
    paint(g) {
      // a brass ring, broken open
      const p = [];
      for (let a = -1.0; a <= TAU - 1.75; a += 0.25) p.push([26 + Math.cos(a) * 17, 31 + Math.sin(a) * 17]);
      stroke(g, p, { w: 7, color: PAL.gold, alpha: 1, taper: [0.03, 0.03], tip: [0.8, 0.8], seed: 3, grain: 0.1, dry: 0.1 });
      line(g, p.map((q) => [26 + (q[0] - 26) * 1.2, 31 + (q[1] - 31) * 1.2]), { w: 1.6, alpha: 0.75, seed: 4 });
      line(g, p.slice(3, 12).map((q) => [26 + (q[0] - 26) * 0.98, 31 + (q[1] - 31) * 0.98]), { w: 1.4, color: '#ffffff', alpha: 0.8, seed: 5 });
    },
  },
];

function makePlinth(s) {
  const P = PLINTH;
  s.f.plinth = s.add(
    new Perfect({
      name: 'plinth',
      kind: 'plinth',
      x: P.x,
      y: P.y,
      top: P.h + P.depth + 30,
      tone: 'gong',
      h: ['gong', 1],
      hit: { w: P.w + 20, h: P.h + P.depth + 70, ay: 1 },
      onClick: () => toPlinth(s),
      shape(ctx) {
        ctx.fillStyle = rgba(PAL.indigo, 0.3);
        ctx.beginPath();
        ctx.ellipse(18, 0, P.w * 0.54, 14, 0, 0, TAU);
        ctx.fill();
        perfectPen(ctx);
        // top, then front
        ctx.fillRect(-P.w / 2, -P.h - P.depth, P.w, P.depth);
        ctx.strokeRect(-P.w / 2, -P.h - P.depth, P.w, P.depth);
        ctx.fillStyle = '#dcdedd';
        ctx.fillRect(-P.w / 2, -P.h, P.w, P.h);
        ctx.fillStyle = PERFECT.shade;
        ctx.fillRect(-P.w / 2, -P.h, P.w * 0.2, P.h);
        ctx.strokeRect(-P.w / 2, -P.h, P.w, P.h);
        // the places, ruled on its top: one for each thing
        ctx.strokeStyle = rgba(PERFECT.line, 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= COLS; i++) {
          const x = colX(i) - 29 - P.x;
          ctx.moveTo(x, -P.h - P.depth);
          ctx.lineTo(x, -P.h);
        }
        ctx.stroke();
      },
      path(ctx) {
        ctx.rect(-P.w / 2 - 3, -P.h - P.depth - 3, P.w + 6, P.h + P.depth + 6);
      },
    }),
  );

  // the gifts, in their rows. One place is empty.
  const R = rng(99);
  let n = 0;
  s.f.gifts = [];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < COLS - (row ? 0 : 1); i++) {
      if (row === 1 && i === 3) continue;
      const G = GIFTS[n++ % GIFTS.length];
      const gift = s.spirit({
        name: 'gift' + (n - 1),
        x: colX(i + (row ? 0 : 0.5)) + R.r(-3, 3),
        y: ROWS[row],
        z: 100 + row,
        light: true,
        w: 52,
        h: 52,
        sx0: 0.86,
        rot: R.r(-0.14, 0.14),
        stay: 4,
        mood: 'happy',
        voice: G.name === 'spoon' ? 'spoon' : 'pebble',
        eyes: { x: G.eye[0], y: G.eye[1], s: (G.s ?? 0.56) * 1.12, gap: G.gap ?? 12, color: G.color ?? PAL.ink },
        hit: { w: 60, h: row ? 56 : 62, ay: row ? 0.78 : 1 },
        paint: G.paint,
        tick() {
          // small things: they are drawn a little under their painted size, and breathe
          const b = 1 + Math.sin(s.t * 1.1 + this.ph) * 0.02;
          this.sx *= this.sx0;
          this.sy *= this.sx0 * b;
        },
      });
      gift.ph = R.r(TAU);
      gift.tone = G.tone;
      gift.sing = (vel = 0.5) => {
        gift.wake(5);
        gift.bounce(1.2);
        s.sfx('chime', { tone: G.tone, octave: 1, vel, x: gift.x });
        s.puff(gift.x, gift.y - 44, G.tone, { r: 9, rise: 46, dur: 1.3, light: true });
        s.burst('glint', gift.x, gift.y - 26, { n: 2, spread: 12, light: true, color: PAL.goldPale });
      };
      gift.onClick = () => {
        gift.sing(0.5);
        s.voice(gift.voice, 'happy', { x: gift.x, pitch: 1.3 });
      };
      s.f.gifts.push(gift);
    }
  }

  // Ting's shard: not here yet
  s.f.shard = s.sprite({
    name: 'shard',
    x: SHARD.x,
    y: SHARD.y,
    z: 103,
    light: true,
    visible: false,
    w: 40,
    h: 40,
    rot: 0.12,
    hit: { w: 60, h: 60, ay: 0.8 },
    paint(g) {
      const p = [[6, 38], [10, 12], [34, 20], [24, 38]];
      wash(g, p, { color: PAL.glaze, alpha: 1, spread: 0.02, seed: 3, grain: 0.05 });
      line(g, [[10, 12], [34, 20]], { w: 3, color: PAL.biscuit, alpha: 0.95, seed: 4 });
      stroke(g, [[9, 26], [20, 29], [29, 28]], { w: 3.2, color: PAL.cobalt, alpha: 0.95, seed: 5, taper: [0.1, 0.1] });
      line(g, [[8, 32], [18, 34], [26, 33]], { w: 1.4, color: PAL.cobalt, alpha: 0.85, seed: 6 });
      stroke(g, [...p, p[0]], { w: 2.2, alpha: 0.85, seed: 7, step: 2 });
    },
    drawUnder(ctx) {
      glow(ctx, 20, 26, 40, PAL.goldPale, 0.22 + 0.12 * Math.sin(s.t * 1.7));
    },
    onClick: () => toPlinth(s),
  });
}

// ------------------------------------------------------------------ what happens

/** The bowl is sent to the plinth. Until something has answered it up here, it does not dare go past the last stone. */
async function toPlinth(s) {
  const t = s.ting;
  if (!s.f.answered) {
    if (!(await s.approach('awe'))) return;
    await s.cut(async () => {
      t.face(PLINTH.x);
      t.lookAt(CIRCLE.x, CIRCLE.y + 200);
      await s.wait(0.5);
      // one step, and no more
      t.walking = true;
      await s.tween(t, { x: AWE.x + 46 }, 0.5, ease.out);
      t.walking = false;
      s.f.circle.shine = 1.25;
      s.tween(s.f.circle, { shine: 1 }, 1.6);
      await t.emote('startle');
      t.mood = 'sad';
      t.walking = true;
      await s.tween(t, { x: AWE.x }, 0.7, ease.io);
      t.walking = false;
      t.place(s.walk.at('awe'));
      await s.wait(0.3);
      t.mood = 'calm';
      t.lookAt(null);
      s.f.shied = true;
    });
    return;
  }
  if (!(await s.approach('end'))) return;
  await s.cut(() => ask(s));
}

/** The bowl rang near the plinth, and the broken things answer it. */
async function answer(s) {
  const t = s.ting;
  await s.wait(1.0); // first the same silence as everywhere
  // one small voice. Then another. Then all of them.
  const order = s.f.gifts.slice().sort((a, b) => Math.abs(a.x - t.x) + a.z * 0.01 - (Math.abs(b.x - t.x) + b.z * 0.01));
  t.face(PLINTH.x);
  t.lookAt(PLINTH.x, PLINTH.y - 80);
  order[0].sing(0.6);
  await s.wait(0.8);
  t.mood = 'surprised';
  order[1].sing(0.6);
  await s.wait(0.5);
  for (const g of order.slice(2)) {
    g.sing(0.45);
    await s.wait(0.09);
  }
  for (const g of s.f.gifts) g.wake(60);
  s.stinger('wonder');
  t.mood = 'calm';
  await t.emote('joy');
  // the jackdaw: it has been keeping this
  const jd = s.f.jackdaw;
  jd._busy = true;
  await jd.caw(s, 2);
  await jd.flyTo(s, CIRCLE.x - 150, CIRCLE.y + 150, { dur: 1.5, arc: 40, land: false }); // across the face of the Circle
  await jd.flyTo(s, SHARD.x + 34, ROWS[1] - 2, { dur: 1.1, arc: -50 });
  jd.dir = -1;
  for (const g of s.f.gifts) g.lookAt(jd.x, jd.y - 40);
  await s.wait(0.4);
  // down it goes, in the one empty place
  await s.tween(jd, { head: 0.9 }, 0.2);
  jd.lurch = 0.9;
  await s.wait(0.2);
  jd.carry = null;
  s.f.shard.visible = true;
  s.sfx('clink', { x: SHARD.x });
  s.burst('glint', SHARD.x, SHARD.y - 14, { n: 6, spread: 12, light: true, color: PAL.goldPale });
  await s.wait(0.25);
  jd.lurch = 0;
  await jd.caw(s, 1);
  await jd.hopTo(s, colX(6) + 52, PLINTH.y - PLINTH.h - 22, { h: 40, dur: 0.4 });
  jd.dir = -1;
  jd._busy = false;
  for (const g of s.f.gifts) g.lookAt(null);
  // and the shard, hearing its bowl, answers in the bowl's own voice
  await s.wait(0.4);
  await shardRings(s);
  t.lookAt(SHARD.x, SHARD.y);
  s.f.answered = true;
  s.walk.setOpen('courage', true);
  s.stinger('step');
  await s.think(t, ['shard'], { dur: 2 });
  t.lookAt(null);
}

async function shardRings(s) {
  const sh = s.f.shard;
  s.sfx('ting', { tone: 'zhi', x: SHARD.x, vel: 0.6 });
  s.ripple(SHARD.x, SHARD.y - 14, { r0: 8, r1: 70, squash: 0.4, dur: 0.9, color: PAL.gold, light: true });
  s.puff(SHARD.x, SHARD.y - 40, 'zhi', { r: 16, light: true });
  await s.tween(sh, { sy: 1.25, sx: 0.9 }, 0.08, ease.out);
  await s.tween(sh, { sy: 1, sx: 1 }, 0.3, ease.back);
}

/** Before the plinth. The question, and what comes down in answer. */
async function ask(s) {
  const t = s.ting;
  t.dir = 1;
  s.music(null);
  for (const g of s.f.gifts) {
    g.wake(120);
    g.lookAt(t.x, t.y - 60);
  }
  t.lookAt(SHARD.x + 40, SHARD.y - 40);
  await s.wait(0.9);
  await shardRings(s);
  await s.wait(0.5);
  t.lookAt(CIRCLE.x, CIRCLE.y);
  await s.wait(1.0);
  // make me whole?
  await s.think(t, ['cup', 'arrow', 'cupWhole', 'q'], { dur: 4.8 });
  await s.wait(1.2);
  // The Circle has not touched anything for a long time. Its light comes down, slowly, toward the bowl.
  for (const g of s.f.gifts) g.lookAt(CIRCLE.x, CIRCLE.y + 250);
  s.sfx('pure', { tone: 'gong', octave: -2, dur: 9, attack: 3, x: CIRCLE.x });
  s.tween(s.f.circle, { shine: 2.4 }, 7, ease.in);
  s.tween(s.f, { beam: 1 }, 6.5, ease.io);
  await s.wait(3.2);
  t.mood = 'surprised';
  s.sfx('pure', { tone: 'zhi', octave: -1, dur: 6, attack: 2.5, x: CIRCLE.x });
  await s.wait(1.6);
  s.sfx('pure', { tone: 'jue', octave: 0, dur: 4.5, attack: 2, x: CIRCLE.x });
  await s.tween(s.f, { white: 1 }, 3.2, ease.in);
  await s.wait(0.9);
  s.exit('scroll');
}

/** The bowl rang, and nothing answers. */
async function silence(s) {
  const t = s.ting;
  const n = ++s.f.rung;
  // the ring goes out a long way over the gravel
  s.ripple(t.rim.x, t.y - 6, { r0: 60, r1: 760, squash: 0.2, dur: 2.6, color: PAL.goldPale, width: 2, light: true });
  await s.wait(0.9);
  t.lookAt(t.x - 300, t.y - 80);
  await s.wait(0.7);
  t.lookAt(t.x + 300, t.y - 80);
  await s.wait(0.8);
  t.lookAt(null);
  if (n === 1) {
    t.mood = 'sad';
    await s.wait(0.9);
    t.mood = 'calm';
  } else {
    // a long way off, late, the smallest glint. Was that something?
    const g = s.f.gifts[(n * 5) % s.f.gifts.length];
    s.sfx('glint', { x: g.x });
    s.burst('glint', g.x, g.y - 24, { n: 2, spread: 8, light: true, color: PAL.goldPale });
    t.face(PLINTH.x);
    t.lookAt(PLINTH.x, PLINTH.y - 60);
    await s.wait(0.9);
    t.lookAt(null);
  }
}

// ------------------------------------------------------------------ alive again (for scene 12)

function stoneSprite(s, o) {
  // a mossy stone with a face, as in the garden far below
  return s.spirit({
    stay: 4,
    voice: 'stone',
    ...o,
    paint(g, w, h) {
      rock(g, w / 2, h - 6, w * 0.86, h * 0.78, { seed: o.seed, moss: 1, lean: o.lean ?? 0 });
      dots(g, w * 0.5, h - 8, { n: Math.round(w * 0.1), rx: w * 0.4, ry: 5, color: PAL.mossDeep, seed: o.seed + 2 });
    },
  });
}

/** What each kind of perfect thing was, and is again: a maker (s, thing) => actor, standing where the thing stands. */
const LIVING = {
  pine(s, p) {
    const w = 640;
    const h = 600;
    return s.spirit({
      name: 'pine',
      x: p.x,
      y: p.y + 6,
      z: p.y,
      w,
      h,
      ax: 0.42,
      stay: 6,
      voice: 'pine',
      eyes: { x: w * 0.42 + 12, y: h - 150, s: 1.2, gap: 20, color: PAL.paperLight, glint: PAL.ink },
      hit: { poly: [[-200, -300], [0, -520], [240, -380], [60, -180], [30, 0], [-30, 0], [-40, -180]] },
      bubbleUp: 480,
      paint(g) {
        const made = pine(g, w * 0.42, h - 8, 520, { seed: 11, lean: 0.24, crooked: 1.7, spread: 0.5, bare: 0.15 });
        moss(g, w * 0.42 + 10, h - 6, 120, { h: 12, seed: 4 });
        // its face is on its trunk, wherever the trunk has wandered to
        const a = made.trunk[2];
        const b = made.trunk[3];
        this.eyes.x = (a[0] + b[0]) / 2;
        this.eyes.y = (a[1] + b[1]) / 2;
      },
    });
  },
  sphere(s, p) {
    const w = p.r * 2.9;
    const h = p.r * 2.2;
    return stoneSprite(s, { name: p.name, x: p.x, y: p.y + 4, w, h, seed: Math.round(p.r), lean: p.r > 50 ? -0.3 : 0.2, eyes: { x: w * 0.5, y: h * 0.56, s: 0.7 + p.r / 60, gap: 14 + p.r * 0.22 }, hit: { w: w * 0.9, h: h * 0.9, ay: 1 } });
  },
  cone(s, p) {
    // a bush, shaggy, and one of them in flower
    const w = p.hw * 3.6;
    const h = p.hh * 1.25;
    const flower = p.name === 'bush1';
    return s.spirit({
      name: p.name,
      x: p.x,
      y: p.y + 4,
      w,
      h,
      stay: 4,
      voice: 'mushroom',
      eyes: { x: w * 0.5, y: h * 0.55, s: 0.9, gap: 16, color: PAL.paperLight, glint: PAL.ink },
      hit: { w: w * 0.8, h: h * 0.9, ay: 1 },
      paint(g) {
        const R = rng(p.hw * 7);
        for (const dx of [-0.16, 0, 0.14]) stroke(g, [[w * 0.5, h - 2], [w * (0.5 + dx * 0.6), h * 0.7], [w * (0.5 + dx * 1.6), h * 0.42]], { w: 4, color: PAL.umber, alpha: 0.9, dry: 0.3, taper: [0, 0.5], seed: dx * 10 + 3 });
        for (let i = 0; i < 9; i++) {
          const a = R.r(TAU);
          const d = Math.sqrt(R.f());
          blot(g, w * 0.5 + Math.cos(a) * w * 0.27 * d, h * 0.46 + Math.sin(a) * h * 0.26 * d, w * R.r(0.13, 0.2), { color: i % 3 ? PAL.mossDeep : PAL.pine, alpha: 0.82, spread: 0.2, seed: i + 5, grain: 0.4, squash: 0.8 });
        }
        dots(g, w * 0.5, h * 0.42, { n: 40, rx: w * 0.36, ry: h * 0.3, size: [2, 5], color: PAL.pine, alpha: [0.5, 0.9], seed: 4 });
        dots(g, w * 0.46, h * 0.36, { n: 16, rx: w * 0.3, ry: h * 0.22, size: [1.6, 3.6], color: PAL.moss, alpha: [0.6, 1], seed: 5 });
        if (flower) dots(g, w * 0.5, h * 0.4, { n: 12, rx: w * 0.32, ry: h * 0.26, size: [3, 5], color: PAL.rouge, alpha: [0.8, 1], seed: 6, flat: false });
        grass(g, w * 0.5, h - 2, { n: 6, h: 16, seed: 3 });
      },
    });
  },
  pond(s, p) {
    // water that moves, reeds, and somebody in it
    const w = POND.rx * 2 + 120;
    const h = 210;
    const pond = s.sprite({
      name: 'pond',
      x: p.x,
      y: p.y + POND.ry + 6,
      z: 20,
      w,
      h,
      hit: { w: POND.rx * 2, h: POND.ry * 2 + 20, ay: 1 },
      paint(g) {
        const cy = h - POND.ry - 8;
        puddle(g, w / 2, cy, POND.rx - 4, POND.ry, { seed: 7, alpha: 0.85 });
        const rim = ellipsePoly(w / 2, cy, POND.rx, POND.ry + 2, 30).map((q, i) => [q[0] + Math.sin(i * 2.3) * 6, q[1] + Math.cos(i * 1.7) * 3]);
        stroke(g, rim.concat([rim[0]]), { w: 5, dry: 0.5, alpha: 0.75, seed: 8, wobble: 1, taper: [0.02, 0.02], tip: [1, 1] });
        reeds(g, w / 2 - POND.rx + 30, cy + 6, { n: 8, h: 150, w: 70, seed: 3 });
        reeds(g, w / 2 + POND.rx - 60, cy - 14, { n: 5, h: 100, w: 50, seed: 5 });
        moss(g, w / 2 + 60, cy + POND.ry + 2, 140, { h: 9, seed: 6 });
        // a lily pad
        wash(g, ellipsePoly(w / 2 + 30, cy + 4, 34, 9, 14), { color: PAL.moss, alpha: 0.95, spread: 0.04, seed: 9 });
      },
      drawOver(ctx) {
        const cy = h - POND.ry - 8;
        ctx.strokeStyle = rgba('#ffffff', 0.7);
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 2; i++) {
          const k = (s.t * 0.35 + i * 0.5) % 1;
          ctx.globalAlpha = (1 - k) * 0.7;
          ctx.beginPath();
          ctx.ellipse(w / 2 - 60, cy, 12 + k * 70, 2 + k * 13, 0, 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      },
    });
    const frog = s.spirit({
      name: 'pondFrog',
      x: p.x + 30,
      y: p.y + 6,
      z: 21,
      w: 64,
      h: 48,
      sleepy: false,
      voice: 'frog',
      visible: false,
      eyes: [{ x: 22, y: 16, s: 0.75, gap: 0.1 }, { x: 42, y: 16, s: 0.75, gap: 0.1 }],
      paint(g) {
        wash(g, ellipsePoly(32, 32, 24, 13, 12), { color: PAL.moss, alpha: 0.96, spread: 0.04, seed: 3 });
        wash(g, ellipsePoly(32, 37, 17, 7, 10), { color: '#dfe2b0', alpha: 0.9, spread: 0.05, seed: 4 });
        for (const x of [22, 42]) wash(g, ellipsePoly(x, 18, 9, 9, 10), { color: PAL.moss, alpha: 0.98, spread: 0.03, seed: x });
        stroke(g, [[8, 34], [14, 45], [32, 47], [50, 45], [56, 34]], { w: 2.6, alpha: 0.8, seed: 5 });
        line(g, [[22, 32], [32, 35], [42, 32]], { w: 1.8, alpha: 0.7, seed: 1 });
      },
    });
    frog.onClick = () => {
      frog.poke(s, 'happy');
      s.sfx('croak', { tone: 'yu', x: frog.x });
    };
    pond.with = [frog];
    return pond;
  },
  slab(s, p) {
    // a stepping stone that sings its tone again, like the ones in the garden
    const st = stoneSprite(s, { name: p.name, x: p.x, y: p.y + 10, z: 12, w: p.w * 1.3, h: 62, ay: 0.8, seed: Math.round(p.x / 10), eyes: { x: p.w * 0.65, y: 36, s: 0.95, gap: 20 }, hit: { w: p.w * 1.1, h: 44, ay: 0.7 } });
    st.sing = () => {
      st.wake(2.5);
      st.bounce(0.9);
      s.note('stone', p.tone, { x: st.x });
      s.puff(st.x, st.y - 30, p.tone, { light: true });
    };
    st.onClick = () => st.sing();
    return st;
  },
};

/** Paint the gravel as it is when it is let go: the same garden, raked by a hand. Used as the picture the wave uncovers. */
function paintLivingGround(g) {
  const R = rng(1414);
  g.save();
  g.fillStyle = mix(GROUND, PAL.paperShade, 0.3);
  g.beginPath();
  g.moveTo(KERB(HORIZON) - 14, HORIZON - 8);
  g.lineTo(1990, HORIZON - 8);
  g.lineTo(1990, 1140);
  g.lineTo(KERB(1140) - 14, 1140);
  g.closePath();
  g.fill();
  g.restore();
  wash(g, [[300, 700], [900, 680], [1500, 700], [1990, 690], [1990, 1140], [200, 1140]], { color: PAL.moss, alpha: 0.2, spread: 0.06, seed: 3, grain: 0.6 });
  // the rake's lines, by hand now: they waver, they break off, they go round things in their own time
  for (let i = 0; i < RAKES.length; i++) {
    const y = RAKES[i];
    const k = (y - HORIZON) / 440;
    let x = KERB(y) + R.r(0, 40);
    while (x < 1960) {
      const len = R.r(160, 520);
      const pts = [];
      for (let u = 0; u <= 1.001; u += 0.2) {
        const px = x + len * u;
        let py = y + Math.sin(px * 0.011 + i) * (2 + k * 3) + R.r(-1.5, 1.5);
        for (const I of ISLANDS) if (I.rx !== undefined) {
          const d = Math.hypot((px - I.x) / I.rx, (py - I.y) / (I.rx * 0.3));
          if (d < 1) py += (py < I.y ? -1 : 1) * (1 - d) * I.rx * 0.2;
        }
        pts.push([px, py]);
      }
      line(g, pts, { w: 1.6 + k * 1.4, color: PAL.paperLight, alpha: 0.75, seed: i * 31 + Math.round(x), jitter: 1.2 });
      line(g, pts.map((p) => [p[0], p[1] + 2.4 + k * 2]), { w: 1.2 + k, color: PAL.inkSoft, alpha: 0.3, seed: i * 31 + Math.round(x) + 1, jitter: 1.2 });
      x += len + R.r(16, 70);
    }
  }
  // moss creeping in, grass in the gravel, fallen needles under the pine
  for (let i = 0; i < 16; i++) moss(g, R.r(320, 1900), R.r(680, 1070), R.r(60, 190), { h: R.r(7, 16), seed: i + 5, alpha: 0.9 });
  for (let i = 0; i < 34; i++) grass(g, R.r(300, 1900), R.r(670, 1070), { n: R.i(3, 6), h: R.r(10, 30), seed: i + 9, alpha: 0.85 });
  for (let i = 0; i < 40; i++) {
    const x = PINE.x + R.r(-170, 230);
    const y = PINE.y + R.r(-40, 50);
    const a = R.r(TAU);
    line(g, [[x, y], [x + Math.cos(a) * 14, y + Math.sin(a) * 5]], { w: 1.4, color: PAL.umber, alpha: 0.7, seed: i });
  }
  fern(g, 1480, 760, { seed: 3, h: 50 });
  fern(g, 560, 720, { seed: 5, h: 40 });
  // the far kerb, mossed over and chipped
  stroke(g, [[KERB(HORIZON) - 10, HORIZON - 3], [700, HORIZON - 5], [1300, HORIZON - 2], [1990, HORIZON - 4]], { w: 8, color: PAL.inkMid, alpha: 0.8, dry: 0.5, seed: 4, wobble: 1 });
  dots(g, 1100, HORIZON - 5, { n: 90, rx: 860, ry: 5, color: PAL.mossDeep, alpha: [0.4, 0.9], seed: 5 });
}

/**
 * The gravel coming back to life: an actor that lies over the ruled ground and shows a hand-raked one inside a circle.
 * a.at(x, y), then tween a.r from 0 to about 2200. Made by SUMMIT.prepare().
 */
function makeLivingGround(s) {
  const c = document.createElement('canvas');
  c.width = 1920;
  c.height = 1080 - HORIZON + 16;
  const g = c.getContext('2d');
  g.translate(0, -(HORIZON - 16));
  paintLivingGround(g);
  return s.actor({
    name: 'livingGround',
    z: -5,
    r: 0,
    cx: CIRCLE.x,
    cy: PLINTH.y,
    at(x, y) {
      this.cx = x;
      this.cy = y;
      return this;
    },
    draw(ctx) {
      if (this.r <= 1) return;
      ctx.save();
      ctx.beginPath();
      // on the ground a circle lies flat
      ctx.ellipse(this.cx, this.cy, this.r, this.r * 0.5, 0, 0, TAU);
      ctx.clip();
      ctx.globalAlpha = this.alpha;
      ctx.drawImage(c, 0, HORIZON - 16);
      ctx.restore();
    },
  });
}

/** Build every living counterpart now, hidden, so that nothing has to be painted while the wave runs. */
function prepare(s) {
  for (const p of s.f.things) {
    if (p.alive || !LIVING[p.kind]) continue;
    p.alive = LIVING[p.kind](s, p);
    for (const a of [p.alive, ...(p.alive.with || [])]) {
      a.visible = false;
      a.alpha = 0;
    }
  }
  if (!s.f.livingGround) s.f.livingGround = makeLivingGround(s);
  return s.f.things;
}

/**
 * One perfect thing becomes what it was. `thing` is one of s.f.things (or its name). Resolves with the living actor.
 * o.dur (1.6 s), o.quiet: no sound.
 */
async function revive(s, thing, o = {}) {
  const p = typeof thing === 'string' ? s.f.things.find((a) => a.name === thing) : thing;
  if (!p || p.revived) return p && p.alive;
  p.revived = true;
  if (!p.alive && LIVING[p.kind]) p.alive = LIVING[p.kind](s, p);
  const a = p.alive;
  const dur = o.dur ?? 1.6;
  p.pulse = 1;
  p.enabled = false;
  if (!o.quiet) s.sfx('unperfect', { tone: p.tone, x: p.x });
  if (!a) return null;
  const all = [a, ...(a.with || [])];
  for (const q of all) {
    q.visible = true;
    q.alpha = 0;
  }
  s.puff(p.x, p.y - p.top * 0.6, p.tone, { r: 20, dur: 2.4, light: true });
  await Promise.all([s.tween(p, { alpha: 0 }, dur * 0.8, ease.in), ...all.map((q) => s.tween(q, { alpha: 1 }, dur, ease.out))]);
  s.remove(p);
  for (const q of all) {
    if (q.wake) q.wake(6);
    if (q.bounce) q.bounce(1.2);
    if (q.voice) s.voice(q.voice, 'wake', { x: q.x });
  }
  return a;
}

/**
 * The whole summit, in a wave from (o.x, o.y) (default: the plinth): the ground, each thing as the wave reaches it, the stars.
 * o.speed px/s (default 520). Resolves when the last thing is awake.
 */
async function reviveAll(s, o = {}) {
  const x = o.x ?? PLINTH.x;
  const y = o.y ?? PLINTH.y;
  const speed = o.speed ?? 520;
  prepare(s);
  const lg = s.f.livingGround.at(x, y);
  const far = 2300;
  s.tween(lg, { r: far }, far / speed, ease.lin);
  if (s.f.stars) s.tween(s.f.stars, { order: 0 }, far / speed, ease.io);
  const jobs = s.f.things
    .filter((p) => !p.revived)
    .map(async (p) => {
      await s.wait(Math.hypot(p.x - x, (p.y - y) * 2) / speed);
      return revive(s, p, { quiet: p.kind === 'slab' && p.name !== 'slab0' });
    });
  await Promise.all(jobs);
}

// ------------------------------------------------------------------ the scene

function setWalk(s) {
  s.setWalk({
    nodes: {
      top: [176, PATH_Y + 4, 1],
      first: [STONES[0].x, PATH_Y, 1],
      awe: [AWE.x, AWE.y, 1],
      end: [END.x, END.y, 1],
    },
    edges: [
      ['top', 'first'],
      ['first', 'awe'],
      ['awe', 'end', { id: 'courage', open: false }],
    ],
  });
}

/**
 * A touch on the gravel: a point of light runs away both ways along the nearest of the rake's lines, and the line gives a
 * tone, higher the further off it lies. Returns false, so the bowl still walks. A touch on the sky does nothing at all.
 */
function touchGround(s, x, y) {
  if (y < HORIZON - 8 || x < KERB(y)) {
    if (y < HORIZON - 8 && s.ting && !s.ting.walking) {
      s.ting.lookAt(x, y);
      s.f.lookT = 1.2;
    }
    return y < HORIZON - 8;
  }
  let best = 0;
  for (let i = 1; i < RAKES.length; i++) if (Math.abs(RAKES[i] - y) < Math.abs(RAKES[best] - y)) best = i;
  (s.f.runs ??= []).push({ x, y: RAKES[best], t0: s.t });
  const n = RAKES.length - 1 - best; // 0 is the nearest line
  s.sfx('pure', { tone: ['gong', 'zhi', 'gong', 'jue', 'zhi'][n % 5], octave: -2 + Math.floor((n + 3) / 5), vel: 0.35, dur: 0.5, x });
  return false;
}

/** The pool of light the cursor's ring throws on the ground, and the hairlines round perfect things that have just sounded. */
function drawLights(ctx, s) {
  for (const p of s.f.things) p.drawPulse(ctx);
  if (s.f.plinth) s.f.plinth.drawPulse(ctx);
  if (s.f.runs && s.f.runs.length) {
    s.f.runs = s.f.runs.filter((r) => s.t - r.t0 < 1.3);
    ctx.save();
    ctx.lineCap = 'butt';
    for (const r of s.f.runs) {
      const k = (s.t - r.t0) / 1.3;
      const d = 700 * (1 - (1 - k) * (1 - k));
      ctx.strokeStyle = rgba('#fffaf0', (1 - k) * 0.9);
      ctx.lineWidth = 2;
      ctx.shadowColor = rgba('#fff6d8', 1 - k);
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (const sgn of [-1, 1]) {
        const x1 = Math.max(KERB(r.y) + 12, r.x + sgn * d);
        const x0 = Math.max(KERB(r.y) + 12, r.x + sgn * Math.max(0, d - 90));
        ctx.moveTo(x0, r.y);
        ctx.lineTo(x1, r.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  const p = s.game.pointer;
  if (p.seen && !p.touch) {
    // flat on the gravel; in the sky it is only the faintest breath
    const k = clamp((p.y - HORIZON + 30) / 110);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(p.x, p.y + 6 * k);
    ctx.scale(1, 1 - 0.66 * k);
    glow(ctx, 0, 0, 120 + 120 * k, '#fff3d6', 0.06 + 0.5 * k);
    ctx.restore();
  }
}

export default {
  id: 'summit',
  act: 2,
  tint: TINT,

  paint(P) {
    paintSky(P.far);
    paintGround(P.mid);
    paintFringe(P.mid);
    paintNear(P.near);
  },

  setup(s) {
    Object.assign(s.f, { answered: false, rung: 0, beam: 0, white: 0, lookT: 0, admired: false, shied: false });
    setWalk(s);
    makeStars(s);
    makeCircle(s);
    makeGarden(s);
    makePlinth(s);

    // the jackdaw, on the very point of the cone. It is not an easy perch.
    const jd = s.add(new Jackdaw({ x: PINE.x, y: PINE.y - PINE.trunk - PINE.h + 4, dir: 1, carry: 'shard', light: true, z: 500, s: 0.9 }));
    jd.onClick = async () => {
      if (jd._busy) return;
      jd._busy = true;
      const x0 = jd.x;
      const y0 = jd.y;
      await jd.caw(s, 1);
      // nothing to hold on to
      s.sfx('slide', { x: jd.x, dur: 0.5 });
      jd.tiltBody = 0;
      await s.run(0.55, (k) => {
        jd.x = x0 + 34 * k;
        jd.y = y0 + 136 * k;
        jd._qv += 0.4;
      }, ease.in);
      await jd.flyTo(s, x0, y0, { dur: 0.7, arc: 70 });
      jd.dir = 1;
      if (s.ting && !s.busy) s.think(s.ting, ['shard']);
      jd._busy = false;
    };
    s.f.jackdaw = jd;

    s.placeTing('top', { item: null });
    s.ambience({ void: 0.4 });
    s.music(null);
    s.game.audio?.space?.('void');

    if (s.game.params.has('alive')) {
      // for looking at what scene 12 will uncover: ?scene=summit&alive=1 (all at once) or &alive=wave
      prepare(s);
      if (s.game.params.get('alive') === 'wave') s.wait(3).then(() => reviveAll(s));
      else {
        s.f.livingGround.r = 2400;
        s.f.stars.order = 0;
        for (const p of s.f.things) {
          p.revived = true;
          for (const a of p.alive ? [p.alive, ...(p.alive.with || [])] : []) {
            a.visible = true;
            a.alpha = 1;
          }
          s.remove(p);
        }
      }
    }
  },

  async enter(s) {
    // up the last step, out of the cloud, and there it is
    const t = s.ting;
    t.dir = 1;
    t.x = 40;
    t.y = 1090;
    await s.wait(0.6);
    await t.hopTo(110, 1010, { h: 60, dur: 0.5, s: 1 });
    await t.hopTo(176, PATH_Y + 4, { h: 70, dur: 0.55, node: 'top' });
    await s.wait(0.4);
    t.lookAt(CIRCLE.x, CIRCLE.y);
    await t.emote('startle');
    await s.wait(0.8);
    await s.f.jackdaw.caw(s, 1);
    t.lookAt(PINE.x, PINE.y - 460);
    await s.wait(0.9);
    t.lookAt(null);
  },

  update(s, dt) {
    // the stones of the path sound under the bowl's feet
    const t = s.ting;
    for (const st of s.f.stones) {
      if (st.dead) continue;
      const on = Math.abs(t.x - st.x) < 30 && Math.abs(t.y - st.y) < 30;
      if (on && !st._on && t.walking) st.touch(s);
      st._on = on;
    }
    if (s.f.lookT > 0) {
      s.f.lookT -= dt;
      if (s.f.lookT <= 0 && !s.busy) t.lookAt(null);
    }
  },

  drawFront(ctx, s) {
    drawLights(ctx, s);
    // the Circle's light, coming down
    const b = s.f.beam;
    if (b > 0.001) {
      const t = s.ting;
      const y0 = CIRCLE.y + CIRCLE.r * 0.6; // it begins inside the disc, where it cannot be seen to begin
      const y1 = y0 + (t.rim.y - y0) * b;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const N = 18;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const w0 = 205 * (1 - u * 0.9);
        const w1 = (70 + 60 * (1 - b)) * (1 - u * 0.9);
        const gr = ctx.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, rgba(PAL.white, 0.05));
        gr.addColorStop(0.75, rgba(PAL.white, 0.02 + 0.03 * b));
        gr.addColorStop(1, rgba(PAL.white, 0));
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.moveTo(CIRCLE.x - w0, y0);
        ctx.lineTo(CIRCLE.x + w0, y0);
        ctx.lineTo(t.x + w1, y1);
        ctx.lineTo(t.x - w1, y1);
        ctx.closePath();
        ctx.fill();
      }
      glow(ctx, t.x, y1, 150 + 120 * b, PAL.white, 0.3 * b);
      if (b > 0.9) glow(ctx, t.x, t.rim.y, 260, PAL.white, (b - 0.9) * 6);
      ctx.restore();
    }
    if (s.f.white > 0.001) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.f.white);
      ctx.fillStyle = PAL.white;
      ctx.fillRect(-60, -60, 2040, 1200);
      ctx.restore();
    }
  },

  // The bowl rang. Everywhere else in the world something would stir.
  async onRing(s, tone) {
    const t = s.ting;
    const r = t.rim;
    if (tone) s.puff(r.x, r.y - 60, tone, { r: 30, dur: 2, rise: 70, light: true });
    if (s.f.answered) {
      // now it has company
      await s.wait(0.5);
      await shardRings(s);
      for (const g of s.f.gifts) if (Math.random() < 0.4) g.sing(0.3);
      return;
    }
    if (Math.abs(t.x - PLINTH.x) < 480) await answer(s);
    else await silence(s);
  },

  onGround: touchGround,

  hint(s) {
    if (s.f.answered) return ['cup', 'arrow', 'shard'];
    return ['ring', 'arrow', 'summitGifts'];
  },

  solve: [
    async (s) => s.walkTo('awe'),
    async (s) => {
      await s.ring();
      await s.until(() => s.f.answered);
    },
    async (s) => s.click('plinth'),
  ],
};

/**
 * The summit's parts, for scene 12 (the opening), which stands on this picture.
 *
 *   Places     CIRCLE { x, y, r }, PLINTH { x, y, w, h, depth } (y: the foot of its front), END (where Ting stands, on walk
 *              node 'end'), SHARD (where the shard lies on the plinth), AWE, PINE, POND, HORIZON, PATH_Y, TINT.
 *   Painting   paintSky(P.far), paintGround(P.mid), paintFringe(P.mid), paintNear(P.near): the same picture.
 *              paintLivingGround(g): the gravel raked by hand (prepare() paints it into the actor s.f.livingGround).
 *   Makers     setWalk(s), makeStars(s) -> s.f.stars, makeCircle(s) -> s.f.circle (a light actor; .shine, .alpha, .visible),
 *              makeGarden(s) -> s.f.things (the perfect things: cone, boulder, stone, pebble, bush0..2, pond, slab0..5),
 *              makePlinth(s) -> s.f.plinth, s.f.gifts (spirits; gift.sing()), s.f.shard (hidden; set visible = true).
 *              drawLights(ctx, s): call it from drawFront for the cursor's pool of light and the things' hairlines.
 *              touchGround(s, x, y): the scene's onGround (a point of light runs along the rake's line).
 *   Waking     prepare(s): builds every living counterpart, hidden (thing.alive), and s.f.livingGround. Call it in setup.
 *              await revive(s, thingOrName, { dur, quiet }): one thing cross-fades into its living self (a crooked pine,
 *              mossy stones with faces, shaggy bushes, a pond with reeds and a frog, stepping stones that sing).
 *              await reviveAll(s, { x, y, speed }): the wave: ground, things and stars, outward from a point.
 *              s.f.stars.order: 1 in rows .. 0 free.   LIVING: the makers by kind, should you want one alone.
 *   To see it  /?scene=summit&alive=1 (everything alive) or &alive=wave (the wave, 3 s after entering).
 */
export const SUMMIT = { TINT, CIRCLE, PLINTH, END, SHARD, AWE, PINE, POND, HORIZON, PATH_Y, STONES, GIFTS, paintSky, paintGround, paintFringe, paintNear, paintLivingGround, setWalk, makeStars, makeCircle, makeGarden, makePlinth, drawLights, touchGround, prepare, revive, reviveAll, shardRings, LIVING, Perfect };
