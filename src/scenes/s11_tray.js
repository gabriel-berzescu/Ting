// Act three, scene eleven: THE TRAY.
//
// We are the Circle. This is how it holds the valley in mind: a miniature landscape on a tray, every place we walked, tiny,
// drawn in gold on indigo. At the top stands a tiny bowl, still asking to be made whole.
//
// The Circle has two touches.
//   A light one (a click): it attends. Things wiggle and answer in their own small voices. This is what the player has been
//   doing all game without knowing whose touch it was.
//   A heavy one (press and hold): it perfects. A beam comes down, the thing snaps into exact geometry, and falls silent.
//   The player may try it on anything here; this is only thought. Four things on the tray are perfect already, as in the world.
//
// Then, from outside, one real "ting". A ripple of the other paper crosses the gold. And the same gesture learns a new use:
// press on a perfect thing, and instead of pushing, listen: a staff of five lines appears, the thing's lost tone glows on its
// line, and sliding up or down to meet it and resting there wakes the thing. Wake them all and the Circle has its answer.
//
// If the player never perfects anything here, game.state.flags.gentle stays true.

import { PAL, rgba, TONES, TONE_ORDER } from '../art/palette.js';
import { stroke, line, dots, dab, glow, quickStroke, ellipsePoly, wash, sharp } from '../art/brush.js';
import { rng, TAU, clamp } from '../art/rng.js';
import { Actor, Sprite, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon, miniCup } from '../engine/icons.js';

const GOLD = PAL.gold;
const PALE = PAL.goldPale;
const TOP = { x: 1566, y: 392 }; // where the tiny bowl stands, at the summit of the tray

registerIcon('hold', (c, t = 0) => {
  // press, and stay
  c.strokeStyle = PALE;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 10, 0, TAU);
  c.stroke();
  c.strokeStyle = PAL.ink;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + TAU * ((t * 0.5) % 1));
  c.stroke();
});
registerIcon('tune', (c, t = 0) => {
  // five lines, and a ring sliding between them
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(-26, i * 10);
    c.lineTo(26, i * 10);
    c.stroke();
  }
  const y = Math.sin(t * 2) * 20;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3.4;
  c.beginPath();
  c.arc(0, y, 8, 0, TAU);
  c.stroke();
});

// ------------------------------------------------------------------ drawing in gold

const gs = (g, pts, w = 2.6, o = {}) => stroke(g, pts, { w, color: GOLD, alpha: 0.95, dry: 0.25, grain: 0.15, core: 0, taper: [0.08, 0.2], tip: [0.6, 0.3], ...o });
const gl = (g, pts, w = 1.6, o = {}) => line(g, pts, { w, color: PALE, alpha: 0.9, jitter: 0.4, ...o });

function perfectPen(c) {
  c.strokeStyle = rgba(PAL.white, 0.95);
  c.fillStyle = rgba(PAL.white, 0.1);
  c.lineWidth = 1.5;
  c.lineJoin = 'miter';
  c.lineCap = 'butt';
}

// Every thing on the tray: where it stands (the middle of its foot), its tone and voice, how it is drawn alive (a little sprite
// brushed in gold, coordinates 0..w, 0..h with the foot at the bottom middle) and how it is drawn perfect (exact, origin at the foot).
const THINGS = [
  {
    name: 'hut', x: 432, y: 846, w: 170, h: 140, tone: 'gong', voice: 'kettle', eyes: [85, 108], top: 110, r: 62,
    paint(g) {
      for (let i = 0; i < 9; i++) gs(g, [[85 + (i - 4) * 5, 30], [85 + (i - 4) * 15, 72 + (i % 2) * 5]], 5, { seed: i + 1 });
      gs(g, [[52, 76], [50, 134]], 3, { seed: 11 });
      gs(g, [[118, 76], [120, 134]], 3, { seed: 12 });
      gs(g, [[30, 135], [140, 136]], 2.4, { seed: 13 });
      gl(g, [[100, 28], [106, 14], [98, 4]], 1.6, { seed: 14 });
    },
    perfect(c) {
      c.fillRect(-34, -58, 68, 58);
      c.strokeRect(-34, -58, 68, 58);
      c.beginPath();
      c.moveTo(-46, -58);
      c.lineTo(0, -104);
      c.lineTo(46, -58);
      c.closePath();
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'snail', x: 590, y: 842, w: 130, h: 100, tone: 'shang', voice: 'snail', eyes: [98, 50], top: 80, r: 52,
    paint(g) {
      const sp = [];
      for (let a = 0; a < TAU * 2.2; a += 0.3) sp.push([52 + Math.cos(a + 1) * (4 + a * 2.2), 58 + Math.sin(a + 1) * (4 + a * 2.2)]);
      gs(g, sp, 3.4, { seed: 2 });
      gs(g, [[20, 92], [70, 96], [108, 86], [112, 70]], 3, { seed: 3 });
      gl(g, [[104, 70], [100, 54]], 1.6, { seed: 4 });
      gl(g, [[112, 70], [118, 56]], 1.6, { seed: 5 });
    },
    perfect(c) {
      for (const r of [30, 18, 7]) {
        c.beginPath();
        c.arc(-8, -34, r, 0, TAU);
        if (r === 30) c.fill();
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-44, -2);
      c.lineTo(48, -2);
      c.stroke();
    },
  },
  {
    name: 'pebble', x: 748, y: 852, w: 110, h: 76, tone: 'yu', voice: 'pebble', eyes: [54, 50], top: 60, r: 46, pre: true,
    paint(g) {
      gs(g, [[16, 70], [14, 46], [34, 26], [70, 24], [94, 44], [96, 70]], 3.4, { seed: 2 });
      gs(g, [[14, 71], [98, 71]], 2, { seed: 3 });
      dots(g, 54, 30, { n: 7, rx: 26, ry: 4, color: PALE, size: [1.2, 2.4], seed: 2 });
    },
    perfect(c) {
      c.beginPath();
      c.arc(0, -24, 24, 0, TAU);
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'bamboo', x: 880, y: 806, w: 150, h: 210, tone: 'shang', voice: 'bamboo', eyes: [58, 150], top: 190, r: 60,
    paint(g) {
      for (const [x, hgt, s] of [[42, 170, 1], [62, 196, 2]]) {
        for (let i = 0; i < 4; i++) gs(g, [[x + i * 1.5, 206 - (i * hgt) / 4], [x + (i + 1) * 1.5, 206 - ((i + 1) * hgt) / 4 + 4]], 6, { seed: s * 10 + i, taper: [0.03, 0.03], tip: [0.9, 0.9] });
        for (let l = 0; l < 4; l++) dab(g, x + 6, 206 - hgt + 20 + l * 8, { rot: 0.5 + l * 0.35, len: 30, w: 5, color: GOLD, alpha: 0.9, fast: false, seed: l + s });
      }
    },
    perfect(c) {
      for (const [x, hgt] of [[-33, 170], [-13, 196]]) {
        c.fillRect(x - 3, -hgt, 6, hgt);
        c.strokeRect(x - 3, -hgt, 6, hgt);
      }
    },
  },
  {
    name: 'stalk', x: 936, y: 800, w: 90, h: 220, tone: 'zhi', voice: 'bamboo', eyes: [44, 160], top: 200, r: 44, pre: true,
    paint(g) {
      for (let i = 0; i < 5; i++) gs(g, [[40 + i * 1.5, 216 - i * 40], [42 + i * 1.5, 216 - (i + 1) * 40 + 4]], 7, { seed: 30 + i, taper: [0.03, 0.03], tip: [0.9, 0.9] });
      for (let l = 0; l < 5; l++) dab(g, 50, 30 + l * 9, { rot: 0.3 + l * 0.4, len: 32, w: 5, color: GOLD, alpha: 0.9, fast: false, seed: l + 7 });
    },
    perfect(c) {
      c.fillRect(-4, -206, 8, 206);
      c.strokeRect(-4, -206, 8, 206);
    },
  },
  {
    name: 'mushrooms', x: 1046, y: 772, w: 200, h: 220, tone: 'jue', voice: 'mushroom', eyes: [74, 190], top: 120, r: 66,
    paint(g) {
      // a great trunk, and at its foot three caps
      gs(g, [[120, 216], [112, 120], [124, 20]], 9, { seed: 2, taper: [0, 0.3] });
      gs(g, [[150, 216], [152, 120], [142, 26]], 6, { seed: 3, taper: [0, 0.3] });
      gs(g, [[100, 216], [120, 200]], 5, { seed: 4 });
      for (const [x, y, r] of [[74, 190, 26], [36, 204, 15], [176, 204, 13]]) {
        const cap = [];
        for (let a = Math.PI; a <= TAU; a += 0.3) cap.push([x + Math.cos(a) * r, y - 14 + Math.sin(a) * r * 0.8]);
        gs(g, cap.concat([[x + r, y - 14]]), 3.4, { seed: x });
        gl(g, [[x - r, y - 13], [x + r, y - 13]], 1.4, { seed: x + 1 });
        gs(g, [[x, y - 12], [x + 1, y + 12]], 3.4, { seed: x + 2 });
      }
      dots(g, 74, 172, { n: 5, rx: 14, ry: 5, color: PALE, size: [1.4, 2.6], seed: 3 });
    },
    perfect(c) {
      c.fillRect(8, -196, 34, 196);
      c.strokeRect(8, -196, 34, 196);
      for (const [x, r] of [[-26, 26], [-64, 15], [76, 13]]) {
        c.beginPath();
        c.arc(x, -r * 0.9, r, Math.PI, TAU);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeRect(x - 3, -r * 0.9, 6, r * 0.9);
      }
    },
  },
  {
    name: 'flagstone', x: 1140, y: 790, w: 120, h: 50, tone: 'gong', voice: 'stone', eyes: [58, 30], top: 44, r: 44, pre: true,
    paint(g) {
      for (const [x, w2] of [[30, 22], [62, 26], [96, 18]]) gs(g, [[x - w2, 44], [x - w2 * 0.7, 22], [x + w2 * 0.6, 20], [x + w2, 44]], 2.8, { seed: x });
      gs(g, [[4, 45], [116, 45]], 2, { seed: 9 });
      dots(g, 60, 18, { n: 8, rx: 44, ry: 3, color: PALE, size: [1.2, 2.2], seed: 4 });
    },
    perfect(c) {
      c.beginPath();
      c.moveTo(-50, 0);
      c.lineTo(-34, -22);
      c.lineTo(50, -22);
      c.lineTo(34, 0);
      c.closePath();
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'pine', x: 1262, y: 690, w: 220, h: 210, tone: 'zhi', voice: 'pine', eyes: [100, 150], top: 190, r: 70,
    paint(g) {
      gs(g, [[110, 206], [96, 150], [118, 100], [92, 50], [120, 16]], 8, { seed: 2, taper: [0, 0.3] });
      for (const [bx, by, ex, ey, s] of [[100, 150, 30, 130, 1], [116, 104, 196, 92, 2], [96, 56, 34, 44, 3], [118, 22, 170, 12, 4]]) {
        gs(g, [[bx, by], [(bx + ex) / 2, (by + ey) / 2 - 6], [ex, ey]], 3.4, { seed: s + 5 });
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.32;
          gl(g, [[ex, ey], [ex + Math.cos(a) * 26, ey + Math.sin(a) * 26]], 1.8, { color: GOLD, seed: i + s * 9 });
        }
      }
    },
    perfect(c) {
      c.fillRect(-3, -70, 6, 70);
      c.strokeRect(-3, -70, 6, 70);
      c.beginPath();
      c.moveTo(-52, -70);
      c.lineTo(0, -196);
      c.lineTo(52, -70);
      c.closePath();
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'hill', x: 300, y: 858, w: 200, h: 120, tone: 'shang', voice: 'stone', eyes: [98, 80], top: 104, r: 62, pre: true,
    paint(g) {
      gs(g, [[8, 116], [38, 78], [72, 48], [100, 26], [130, 50], [164, 84], [192, 116]], 3.6, { seed: 2 });
      gl(g, [[46, 116], [78, 88], [70, 68], [98, 48]], 1.4, { seed: 3 });
      gs(g, [[108, 28], [110, 8]], 2.4, { seed: 4 });
      dots(g, 110, 8, { n: 7, rx: 10, ry: 6, color: GOLD, size: [1.6, 3], seed: 5 });
      for (let i = 0; i < 4; i++) gl(g, [[138 + i * 9, 64 + i * 12], [132 + i * 9, 80 + i * 12]], 1.2, { seed: i + 6 });
    },
    perfect(c) {
      c.beginPath();
      c.moveTo(-92, 0);
      c.lineTo(0, -100);
      c.lineTo(92, 0);
      c.closePath();
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'falls', x: 1388, y: 636, w: 130, h: 230, tone: 'yu', voice: 'carp', eyes: [70, 200], top: 210, r: 58,
    paint(g) {
      gs(g, [[26, 6], [20, 80], [30, 150], [18, 226]], 4.4, { seed: 2, dry: 0.5 });
      gs(g, [[104, 4], [112, 90], [100, 160], [110, 226]], 3.6, { seed: 3, dry: 0.5 });
      for (const [x, s] of [[50, 4], [66, 5], [82, 6]]) gl(g, [[x, 10], [x + 3, 90], [x - 2, 176]], 1.3, { seed: s, alpha: 0.7 });
      // the carp, trying
      gs(g, [[52, 204], [66, 194], [84, 198], [70, 210], [52, 204]], 2.6, { seed: 7 });
      gs(g, [[52, 204], [40, 194]], 2.4, { seed: 8 });
      gs(g, [[52, 204], [42, 214]], 2.4, { seed: 9 });
      gl(g, [[36, 224], [96, 224]], 1.4, { seed: 10 });
    },
    perfect(c) {
      c.fillRect(-22, -222, 44, 196);
      c.strokeRect(-22, -222, 44, 196);
      c.beginPath();
      c.moveTo(-20, -12);
      c.lineTo(0, -22);
      c.lineTo(20, -12);
      c.lineTo(0, -2);
      c.closePath();
      c.fill();
      c.stroke();
    },
  },
  {
    name: 'bell', x: 1482, y: 520, w: 170, h: 180, tone: 'jue', voice: 'bell', eyes: [85, 116], top: 160, r: 62,
    paint(g) {
      gs(g, [[10, 62], [40, 44], [85, 14], [130, 44], [160, 62]], 4.4, { seed: 2 });
      gs(g, [[10, 62], [0, 56]], 3, { seed: 3 });
      gs(g, [[160, 62], [170, 56]], 3, { seed: 4 });
      gs(g, [[36, 62], [34, 174]], 3.4, { seed: 5 });
      gs(g, [[134, 62], [136, 174]], 3.4, { seed: 6 });
      gs(g, [[20, 175], [150, 176]], 2.4, { seed: 7 });
      gs(g, [[64, 140], [66, 98], [85, 84], [104, 98], [106, 140]], 3.4, { seed: 8 });
      gl(g, [[60, 141], [110, 141]], 1.6, { seed: 9 });
      gl(g, [[85, 64], [85, 84]], 1.4, { seed: 10 });
    },
    perfect(c) {
      c.beginPath();
      c.moveTo(-80, -112);
      c.lineTo(0, -160);
      c.lineTo(80, -112);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeRect(-50, -112, 100, 112);
      c.beginPath();
      c.arc(0, -56, 24, 0, TAU);
      c.fill();
      c.stroke();
    },
  },
];

class TrayThing extends Actor {
  constructor(s, spec) {
    super({ ...spec, z: spec.y, cursor: 'poke' });
    this.s = s;
    this.spec = spec;
    this.alive = !spec.pre;
    this.k = this.alive ? 1 : 0; // 1 alive .. 0 perfect, eased
    this._q = 0;
    this._qv = 0;
    this._w = 0;
    this._wv = 0;
    this.awakeT = 0;
    this.flash = 0;
    this.hit = { r: spec.r, y: -spec.top * 0.45 };
    this.bubbleUp = spec.top + 30;
    this.sprite = new Sprite({ w: spec.w, h: spec.h, ax: 0.5, ay: 1, paint: spec.paint });
    this.onClick = () => this.touched();
  }
  touched() {
    const s = this.s;
    if (this.alive) {
      this.awakeT = 2.5;
      this._qv -= 4;
      this._wv += (Math.random() - 0.5) * 6;
      s.voice(this.spec.voice, 'chat', { x: this.x, small: true });
      s.puff(this.x, this.y - this.spec.top, this.spec.tone, { r: 14, rise: 50 });
      s.note('bowl', this.spec.tone, { x: this.x, soft: true, octave: 1 });
    } else {
      this.flash = 1;
      s.sfx('pure', { tone: this.spec.tone, x: this.x });
      s.puff(this.x, this.y - this.spec.top, null, { dull: true, r: 14 });
      if (s.f.phase === 'listen') s.f.nudge = { thing: this, t: 2.4 }; // show how: the staff, for a moment
    }
  }
  /** Snap into perfection (the heavy touch), or come back (the listening). */
  set(alive) {
    if (this.alive === alive) return;
    this.alive = alive;
    this.flash = 1;
    if (alive) {
      this._qv -= 6;
      this.awakeT = 4;
    }
  }
  update(dt) {
    this.k += ((this.alive ? 1 : 0) - this.k) * Math.min(1, dt * (this.alive ? 5 : 14));
    this._qv += (-170 * this._q - 10 * this._qv) * dt;
    this._q += this._qv * dt;
    this._wv += (-120 * this._w - 6 * this._wv) * dt;
    this._w += this._wv * dt;
    this.awakeT = Math.max(0, this.awakeT - dt);
    this.flash = Math.max(0, this.flash - dt * 1.6);
  }
  draw(ctx) {
    const sp = this.spec;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.k > 0.02) {
      ctx.save();
      ctx.globalAlpha *= this.k;
      ctx.rotate(this._w * 0.08);
      ctx.scale(1 - this._q * 0.6, 1 + this._q);
      this.sprite.draw(ctx);
      const open = this.awakeT > 0 ? 1 : 0.1;
      drawEyes(ctx, sp.eyes[0] - sp.w / 2, sp.eyes[1] - sp.h, { s: 0.62, gap: 15, open, color: PALE, glint: PAL.night, mood: this.awakeT > 2.6 ? 'happy' : 'calm' });
      ctx.restore();
    }
    if (this.k < 0.98) {
      ctx.save();
      ctx.globalAlpha *= 1 - this.k;
      perfectPen(ctx);
      sp.perfect(ctx);
      ctx.restore();
    }
    if (this.flash > 0.01) glow(ctx, 0, -sp.top * 0.5, sp.top * 0.9, this.alive ? PALE : PAL.white, 0.5 * this.flash);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ the tray and the land on it

function paintTray(g) {
  const R = rng(1101);
  // the dish: a long shallow tray on small feet
  const rim = [];
  for (let a = 0; a <= Math.PI + 0.01; a += 0.1) rim.push([960 + Math.cos(a) * 760, 880 + Math.sin(a) * 78]);
  wash(g, [...rim, [200, 880]], { color: PAL.nightDeep, alpha: 0.6, spread: 0.01, seed: 2, grain: 0.2 });
  gs(g, rim, 5, { seed: 3, taper: [0.03, 0.03], tip: [0.8, 0.8], dry: 0.35 });
  gs(g, [[196, 878], [500, 870], [960, 874], [1420, 868], [1724, 878]], 3, { seed: 4, taper: [0.02, 0.02], tip: [0.8, 0.8] });
  for (const x of [470, 1450]) gs(g, [[x - 40, 952], [x - 30, 984], [x + 30, 984], [x + 40, 952]], 4, { seed: x });
  // the mountain: terraces rising to the right, each a place we know
  const ridge = [[214, 862], [520, 852], [700, 858], [820, 820], [980, 786], [1180, 790], [1210, 700], [1320, 692], [1350, 640], [1436, 634], [1440, 524], [1530, 518], [1536, 396], [1600, 392], [1640, 470], [1672, 640], [1690, 860]];
  // the land is a paler blue than the paper, as if lit; gold is kept for line
  wash(g, [...ridge, [214, 872]], { color: '#3c5c92', alpha: 0.5, spread: 0.01, seed: 5, grain: 0.3, fade: { from: [0, 380], to: [0, 880], a0: 1, a1: 0.25 } });
  gs(g, sharp(ridge, 10), 3.6, { seed: 6, dry: 0.45, taper: [0.02, 0.05], tip: [0.7, 0.4], wobble: 0.9 });
  // texture down the cliffs
  for (let i = 0; i < 46; i++) {
    const x = R.r(1190, 1680);
    const y = R.r(430, 840);
    if (x < 1440 && y < 640 - (x - 1190) * 0.2) continue;
    gl(g, [[x, y], [x + R.r(-6, 6), y + R.r(14, 40)]], 1.1, { seed: i, alpha: 0.35 });
  }
  // the path the bowl walked, from the hut to the top
  gl(g, [[470, 850], [560, 846], [700, 850], [800, 826], [870, 808], [980, 784], [1100, 786], [1190, 760], [1230, 698], [1310, 690], [1340, 644], [1420, 632], [1446, 560], [1470, 522], [1524, 510], [1540, 420], [1560, 396]], 1.4, { seed: 9, alpha: 0.5, jitter: 1 });
  // the stream, running down from the falls to the dish
  gl(g, [[1388, 640], [1300, 700], [1190, 790], [1000, 800], [820, 838], [760, 868], [700, 876]], 2, { seed: 10, alpha: 0.55, color: PALE });
  // the round gate beside the snail, the lantern, the well: small marks of the garden
  const ring = [];
  for (let a = Math.PI * 0.7; a <= Math.PI * 2.3; a += 0.3) ring.push([524 + Math.cos(a) * 17, 828 + Math.sin(a) * 17]);
  gs(g, ring, 3.2, { seed: 11, dry: 0.4 });
  gs(g, [[496, 814], [508, 812]], 3, { seed: 12 });
  gs(g, [[540, 812], [556, 814]], 3, { seed: 13 });
  // mist: gold dust lying in the hollows
  for (let i = 0; i < 9; i++) dots(g, R.r(400, 1500), R.r(700, 860), { n: 40, rx: R.r(80, 200), ry: 8, color: GOLD, alpha: [0.05, 0.3], size: [0.6, 1.6], seed: i + 20 });
  // the summit: the perfect garden, tiny and exact
  g.save();
  perfectPen(g);
  g.beginPath();
  g.moveTo(1540, 392);
  g.lineTo(1600, 392);
  g.stroke();
  for (const [x, r] of [[1590, 5], [1602, 3.5]]) {
    g.beginPath();
    g.arc(x, 392 - r, r, 0, TAU);
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.moveTo(1612, 394);
  g.lineTo(1618, 376);
  g.lineTo(1624, 396);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

function drawTiny(ctx, s) {
  // the tiny bowl at the top, asking
  const t = s.t;
  const b = s.f.bowl;
  ctx.save();
  ctx.translate(TOP.x + Math.sin(t * 40) * 2 * b.shake, TOP.y - Math.abs(Math.sin(t * 2.2)) * 2 - b.hop);
  ctx.scale(0.78, 0.78);
  ctx.strokeStyle = PALE;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-7, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(7, 0);
  ctx.stroke();
  ctx.translate(0, -32);
  miniCup(ctx, { chip: true });
  drawEyes(ctx, -1, 9, { s: 0.55, gap: 15, open: b.blink > 0 ? 0.1 : 1 });
  ctx.restore();
  if (b.glow > 0) glow(ctx, TOP.x, TOP.y - 26, 80, PAL.paperLight, 0.5 * b.glow);
}

// ------------------------------------------------------------------ the two touches

function thingAt(s, x, y) {
  let best = null;
  let bd = Infinity;
  for (const th of s.f.things) {
    const d = Math.hypot(x - th.x, y - (th.y - th.spec.top * 0.45));
    if (d < th.spec.r + 12 && d < bd) {
      bd = d;
      best = th;
    }
  }
  return best;
}
const overBowl = (x, y) => Math.hypot(x - TOP.x, y - (TOP.y - 26)) < 50;

function staffY(th, i) {
  // five lines above the thing; gong is the lowest, yu the highest
  return th.y - th.spec.top - 70 - (i - 2) * 30;
}

async function hearTing(s) {
  if (s.f.phase !== 'two') return;
  s.f.phase = 'hearing';
  s.f.beam = null;
  await s.cut(async () => {
    const b = s.f.bowl;
    await s.wait(0.5);
    // out there, on the real summit, the bowl has grown tired of waiting, and rings
    b.hop = 0;
    await s.run(0.22, (k) => (b.hop = Math.sin(Math.PI * k) * 9));
    b.hop = 0;
    b.glow = 1;
    s.sfx('ting', { tone: 'zhi', x: TOP.x });
    s.music(null, { fade: 0.4 });
    s.f.wave = { r: 0 };
    const seen = new Set();
    await s.run(
      2.6,
      (k) => {
        s.f.wave.r = k * 1700;
        // as the ripple crosses each thing it stirs; the perfect ones show, for a moment, the ghost of the voice they had
        for (const th of s.f.things) {
          if (seen.has(th)) continue;
          if (Math.hypot(th.x - TOP.x, th.y - TOP.y) < s.f.wave.r) {
            seen.add(th);
            if (th.alive) {
              th._qv -= 5;
              th.awakeT = 3;
            } else {
              th.flash = 1;
              s.puff(th.x, th.y - th.spec.top, th.spec.tone, { r: 18, dur: 2.6, rise: 40 });
              s.note('bowl', th.spec.tone, { x: th.x, soft: true });
            }
          }
        }
      },
      ease.out,
    );
    s.f.wave = null;
    await s.tween(b, { glow: 0 }, 0.8);
    s.f.cursorOpen = true;
    await s.think({ x: 960, y: 1070 }, ['ear'], { dur: 2.6, up: 120 });
    s.music({ mode: 'zhi', mood: 'void', density: 0.2, voices: ['bowl'] });
    s.f.phase = 'listen';
    s.f.nudge = { thing: s.f.things.find((t) => !t.alive), t: 3 };
  });
}

async function allAwake(s) {
  s.f.phase = 'done';
  await s.cut(async () => {
    await s.wait(0.8);
    s.stinger('wonder');
    // the whole tray, one after another, each in its own voice
    for (const th of [...s.f.things].sort((a, b) => a.x - b.x)) {
      th._qv -= 5;
      th.awakeT = 6;
      s.puff(th.x, th.y - th.spec.top, th.spec.tone, { r: 16 });
      s.note('bowl', th.spec.tone, { x: th.x, octave: 1 });
      await s.wait(0.22);
    }
    await s.wait(0.9);
    // the tiny bowl asks again. This time there is an answer.
    await s.think({ x: TOP.x, y: TOP.y }, ['cup', 'arrow', 'cupWhole', 'q'], { dur: 3.4, up: 60, side: -1 });
    await s.wait(0.3);
    await s.think({ x: 960, y: 1070 }, ['cupWhole', 'eq', 'zzz'], { dur: 3.4, up: 120 });
    await s.think({ x: 960, y: 1070 }, ['cup', 'heart'], { dur: 2.6, up: 120 });
    s.game.state.flags.gentle = s.f.perfected === 0;
    await s.tween(s.f, { white: 1 }, 1.6, ease.in);
    s.exit('opening');
  });
}

// ------------------------------------------------------------------ the scene

export default {
  id: 'tray',
  act: 3,
  paper: 'indigo',
  cursor: 'halo',

  paint(P) {
    paintTray(P.mid);
    // far: a few faint rings, like the grain of a thought
    const f = P.far;
    f.save();
    f.strokeStyle = rgba(PALE, 0.07);
    f.lineWidth = 1;
    for (let r = 200; r < 1500; r += 150) {
      f.beginPath();
      f.arc(960, -200, r, 0, TAU);
      f.stroke();
    }
    f.restore();
  },

  setup(s) {
    s.f.phase = 'two'; // two -> hearing -> listen -> done
    s.f.things = THINGS.map((spec) => s.add(new TrayThing(s, spec)));
    s.f.bowl = { hop: 0, shake: 0, glow: 0, blink: 0, ask: 2.5 };
    s.f.beam = null; // { thing | 'bowl', k }
    s.f.tune = null; // { thing, y0, i, hold }
    s.f.nudge = null;
    s.f.wave = null;
    s.f.perfected = 0;
    s.f.clock = 0; // seconds in this scene without a perfection
    s.f.white = 0;
    s.f.cursorOpen = false;
    // the tiny bowl answers a light touch
    s.actor({
      name: 'bowl',
      x: TOP.x,
      y: TOP.y,
      z: 400,
      hit: { r: 50, y: -26 },
      onClick: async () => {
        const b = s.f.bowl;
        s.sfx('ting', { tone: 'zhi', x: TOP.x, soft: true });
        s.ripple(TOP.x, TOP.y - 30, { r0: 8, r1: 50, squash: 0.3, color: PAL.paperLight, dur: 0.7 });
        await s.run(0.22, (k) => (b.hop = Math.sin(Math.PI * k) * 8));
        b.hop = 0;
      },
    });
    s.ambience({ void: 0.5 });
    s.music({ mode: 'yu', mood: 'void', density: 0.14 });
    s.game.audio?.space?.('void');
  },

  async enter(s) {
    await s.wait(1.4);
    await s.think({ x: TOP.x, y: TOP.y }, ['cup', 'arrow', 'cupWhole', 'q'], { dur: 3.6, up: 60, side: -1 });
  },

  update(s, dt) {
    const p = s.game.pointer;
    const b = s.f.bowl;
    b.shake = Math.max(0, b.shake - dt * 2);
    b.blink -= dt;
    if (b.blink < -3.4) b.blink = 0.13;
    if (s.f.nudge) {
      s.f.nudge.t -= dt;
      if (s.f.nudge.t <= 0 || !s.f.nudge.thing || s.f.nudge.thing.alive) s.f.nudge = null;
    }
    if (s.f.phase === 'two' && !s.busy) {
      // the tiny bowl goes on asking
      b.ask -= dt;
      if (b.ask <= 0) {
        b.ask = 9;
        s.think({ x: TOP.x, y: TOP.y }, ['cup', 'arrow', 'cupWhole', 'q'], { dur: 3, up: 60, side: -1 });
      }
      // sooner or later the real bowl rings, whatever the player does
      s.f.clock += dt;
      if (s.f.clock > (s.f.perfected ? 10 : 30) && !s.f.beam) hearTing(s);
      // the heavy touch, while it is held
      const bm = s.f.beam;
      if (bm) {
        if (!p.down) s.f.beam = null;
        else {
          bm.k += dt / (bm.thing === 'bowl' ? 2.4 : 1.3);
          if (bm.thing === 'bowl') {
            b.shake = 0.6;
            if (bm.k > 0.72) hearTing(s); // it never completes: the bowl's own voice cuts in
          } else if (bm.k >= 1) {
            bm.thing.set(false);
            s.sfx('perfect', { x: bm.thing.x });
            s.f.perfected++;
            s.f.clock = 0;
            s.f.beam = null;
          }
        }
      }
    }
    if (s.f.phase === 'listen') {
      const tu = s.f.tune;
      if (tu) {
        if (!p.down || tu.thing.alive) s.f.tune = null;
        else {
          const i = clamp(2 + Math.round((tu.y0 - p.y) / 34), 0, 4);
          if (i !== tu.i) {
            tu.i = i;
            tu.hold = 0;
            s.sfx('pure', { tone: TONE_ORDER[i], x: tu.thing.x });
          }
          const want = TONE_ORDER.indexOf(tu.thing.spec.tone);
          if (i === want) {
            if (tu.hold === 0) s.note('bowl', tu.thing.spec.tone, { x: tu.thing.x });
            tu.hold += dt;
            if (tu.hold > 0.85) {
              const th = tu.thing;
              th.set(true);
              s.f.tune = null;
              s.sfx('unperfect', { x: th.x });
              s.voice(th.spec.voice, 'wake', { x: th.x });
              s.puff(th.x, th.y - th.spec.top, th.spec.tone);
              s.burst('gold', th.x, th.y - th.spec.top * 0.5, { n: 14, spread: 40 });
              if (s.f.things.every((t) => t.alive)) allAwake(s);
            }
          } else tu.hold = 0;
        }
      }
    }
  },

  // press and hold: in the first phase it perfects; after the ting it listens
  onHoldStart(s, x, y) {
    if (s.busy) return;
    if (s.f.phase === 'two') {
      const th = thingAt(s, x, y);
      if (overBowl(x, y)) s.f.beam = { thing: 'bowl', k: 0 };
      else if (th && th.alive) s.f.beam = { thing: th, k: 0 };
    } else if (s.f.phase === 'listen') this.beginTune(s, x, y);
  },
  onHoldEnd(s) {
    s.f.beam = null;
    s.f.tune = null;
  },
  onDrag(s, x, y) {
    if (s.busy || s.f.phase !== 'listen' || s.f.tune) return;
    const p = s.game.pointer;
    this.beginTune(s, p.downX, p.downY);
  },
  onDragEnd(s) {
    s.f.tune = null;
  },
  beginTune(s, x, y) {
    const th = thingAt(s, x, y);
    if (!th || th.alive) return;
    s.f.nudge = null;
    s.f.tune = { thing: th, y0: y, i: -1, hold: 0 };
  },

  drawFront(ctx, s) {
    const t = s.t;
    drawTiny(ctx, s);
    // the heavy touch: a ruled beam from above, and a ring closing round the thing
    const bm = s.f.beam;
    if (bm) {
      const x = bm.thing === 'bowl' ? TOP.x : bm.thing.x;
      const y = bm.thing === 'bowl' ? TOP.y - 20 : bm.thing.y - bm.thing.spec.top * 0.5;
      const r = bm.thing === 'bowl' ? 40 : bm.thing.spec.top * 0.62;
      ctx.save();
      ctx.strokeStyle = rgba(PAL.white, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, -20);
      ctx.lineTo(x, y - r);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(bm.k));
      ctx.stroke();
      glow(ctx, x, y, r * 1.6, PAL.white, 0.25 * bm.k);
      ctx.restore();
    }
    // the listening: five lines, the lost tone glowing on its own line, and our ring sliding to meet it
    const tu = s.f.tune || (s.f.nudge && s.f.nudge.thing ? { thing: s.f.nudge.thing, i: 2, hold: 0, demo: true } : null);
    if (tu && !tu.thing.alive) {
      const th = tu.thing;
      const want = TONE_ORDER.indexOf(th.spec.tone);
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const y = staffY(th, i);
        ctx.strokeStyle = i === want ? rgba(TONES[TONE_ORDER[i]].color === PAL.indigo ? '#7fa0c8' : TONES[TONE_ORDER[i]].color, 0.9) : rgba(PALE, 0.4);
        ctx.lineWidth = i === want ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(th.x - 120, y);
        ctx.lineTo(th.x + 120, y);
        ctx.stroke();
      }
      // the ghost of its tone
      const gy = staffY(th, want);
      const col = th.spec.tone === 'yu' ? '#7fa0c8' : TONES[th.spec.tone].color;
      const pulse = 0.7 + 0.3 * Math.sin(t * 5);
      glow(ctx, th.x + 70, gy, 34, col, 0.6 * pulse);
      ctx.fillStyle = rgba(col, 0.9);
      ctx.beginPath();
      ctx.arc(th.x + 70, gy, 9, 0, TAU);
      ctx.fill();
      // our voice: a ring on the line the pointer has reached
      const i = tu.demo ? clamp(2 + Math.round(Math.sin(t * 1.6) * 2.4), 0, 4) : Math.max(0, tu.i);
      const ry = staffY(th, i);
      const on = i === want;
      const rx = th.x - 70 + (on && !tu.demo ? clamp(tu.hold / 0.85) * 140 : 0);
      ctx.strokeStyle = rgba(PAL.white, tu.demo ? 0.5 : 0.95);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rx, ry, 12 + (on ? Math.sin(t * 30) * 1.5 : 0), 0.5, TAU - 0.3);
      ctx.stroke();
      if (tu.demo) {
        // a small double arrow: slide
        ctx.strokeStyle = rgba(PALE, 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(th.x - 104, staffY(th, 4) + 4);
        ctx.lineTo(th.x - 104, staffY(th, 0) - 4);
        ctx.moveTo(th.x - 110, staffY(th, 4) + 12);
        ctx.lineTo(th.x - 104, staffY(th, 4) + 2);
        ctx.lineTo(th.x - 98, staffY(th, 4) + 12);
        ctx.moveTo(th.x - 110, staffY(th, 0) - 12);
        ctx.lineTo(th.x - 104, staffY(th, 0) - 2);
        ctx.lineTo(th.x - 98, staffY(th, 0) - 12);
        ctx.stroke();
      }
      ctx.restore();
    }
    // the ripple of the other paper
    const w = s.f.wave;
    if (w) {
      ctx.save();
      const a = 1 - w.r / 1700;
      for (let i = 0; i < 3; i++) {
        const r = Math.max(0, w.r - i * 26);
        ctx.strokeStyle = rgba(PAL.paperLight, a * (0.9 - i * 0.28));
        ctx.lineWidth = 9 - i * 2.5;
        ctx.beginPath();
        for (let ang = 0; ang <= TAU + 0.1; ang += 0.08) {
          const rr = r * (1 + 0.012 * Math.sin(ang * 7 + i) + 0.008 * Math.sin(ang * 13));
          const px = TOP.x + Math.cos(ang) * rr;
          const py = TOP.y + Math.sin(ang) * rr;
          if (ang === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    if (s.f.white > 0) {
      ctx.fillStyle = rgba(PAL.white, s.f.white);
      ctx.fillRect(-60, -60, 2040, 1200);
    }
  },

  hintAnchor(s) {
    if (s.f.phase === 'listen') {
      const th = s.f.things.find((t) => !t.alive);
      if (th) return { x: th.x, y: th.y, bubbleUp: th.spec.top + staffY(th, 0) * 0 + 190 };
    }
    return { x: TOP.x, y: TOP.y, bubbleUp: 70 };
  },
  hint(s) {
    if (s.f.phase === 'listen') {
      const th = s.f.things.find((t) => !t.alive);
      if (th) return ['hold', 'tune', 'tone:' + th.spec.tone];
    }
    if (s.f.phase === 'two') return ['hold', 'q'];
    return null;
  },

  solve: [
    async (s) => {
      // the heavy touch on the bowl itself, which its own voice interrupts
      await s.until(() => !s.busy);
      const p = s.game.pointer;
      Object.assign(p, { x: TOP.x, y: TOP.y - 18, down: true, seen: true });
      s.def.onHoldStart(s, p.x, p.y);
      await s.until(() => s.f.phase === 'listen');
      p.down = false;
      s.def.onHoldEnd(s);
    },
    async (s) => {
      // press on each perfect thing, slide to its tone, rest there
      const p = s.game.pointer;
      for (const th of s.f.things.filter((t) => !t.alive)) {
        const y0 = th.y - th.spec.top * 0.45;
        Object.assign(p, { x: th.x, y: y0, down: true, seen: true });
        s.def.onHoldStart(s, th.x, y0);
        p.y = y0 - (TONE_ORDER.indexOf(th.spec.tone) - 2) * 34;
        await s.until(() => th.alive);
        p.down = false;
        s.def.onHoldEnd(s);
        await s.wait(0.3);
      }
      await s.until(() => s.leaving);
    },
  ],
};
