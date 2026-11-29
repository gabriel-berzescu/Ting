// Ting: a small blue-and-white tea bowl with a chip in the rim, on two thin legs.
//
// The bowl is the inventory: it holds one thing at a time, and you can see it. `ting.item` is null or { kind, ... }:
//   { kind: 'water', level: 1 | 2 }   half full or full
//   { kind: 'coal' } { kind: 'ember' } { kind: 'fish' } (a fish needs water: it comes with level 2) { kind: 'leaf' }
//   { kind: 'firefly' } { kind: 'shard' } { kind: 'tealeaf' } { kind: 'tea' }
// Scenes add their own with registerItem(kind, { draw(ctx, ting, t), over(ctx, ting, t) }).
//
// Its ring is its voice, and the pitch follows how full it is:  empty -> 'zhi' (high),  half -> 'jue',  full -> 'gong' (low).
// With anything else inside, the ring is a dull thud and no tone.
//
// Coordinates used by item drawing: origin on the ground between the feet, y up is negative, the bowl faces right.
// The rim is the ellipse centred (0, -92), radii 58 x 13. The chip is at the front right of the rim, around (33, -78).

import { Actor, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { PAL, rgba } from '../art/palette.js';
import { stroke, wash, quickStroke, makeCanvas, glow, ellipsePoly } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';

const RIM = { x: 0, y: -92, rx: 58, ry: 13 };
const SP = { w: 170, h: 130, ox: 85, oy: 122, res: 3 }; // sprite canvas; (ox, oy) is where the local origin sits
export const CHIP = { x: 33, y: -78 };

function bodyPath(c) {
  c.beginPath();
  c.moveTo(-58, -92);
  // front of the rim from the left end round to the chip
  for (let th = Math.PI; th >= 1.144; th -= 0.06) c.lineTo(RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th));
  c.lineTo(24, -80.2);
  c.lineTo(27.5, -73);
  c.lineTo(33, -65);
  c.lineTo(39.5, -74.5);
  c.lineTo(44, -83.5);
  for (let th = 0.71; th >= 0; th -= 0.06) c.lineTo(RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th));
  c.lineTo(58, -92);
  c.bezierCurveTo(57, -62, 38, -38, 20, -35);
  c.lineTo(17, -26);
  c.lineTo(-17, -26);
  c.lineTo(-20, -35);
  c.bezierCurveTo(-38, -38, -57, -62, -58, -92);
  c.closePath();
}

function sidePts(sign) {
  // the bowl's profile on one side, as points for a brush stroke
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const mt = 1 - t;
    const x = mt * mt * mt * 58 + 3 * mt * mt * t * 57 + 3 * mt * t * t * 38 + t * t * t * 20;
    const y = mt * mt * mt * -92 + 3 * mt * mt * t * -62 + 3 * mt * t * t * -38 + t * t * t * -35;
    pts.push([sign * x, y]);
  }
  return pts;
}

let SPRITES = null;
function sprites() {
  if (SPRITES) return SPRITES;
  const mk = () => {
    const c = makeCanvas(SP.w * SP.res, SP.h * SP.res);
    const g = c.getContext('2d');
    g.scale(SP.res, SP.res);
    g.translate(SP.ox, SP.oy);
    return [c, g];
  };
  // ---- back: the inside of the bowl, seen through the mouth
  const [back, b] = mk();
  b.save();
  b.beginPath();
  b.ellipse(RIM.x, RIM.y, RIM.rx, RIM.ry, 0, 0, TAU);
  b.clip();
  const ig = b.createLinearGradient(0, RIM.y - RIM.ry, 0, RIM.y + RIM.ry);
  ig.addColorStop(0, '#b9bcb4');
  ig.addColorStop(0.6, '#dcdacd');
  ig.addColorStop(1, '#ecebe0');
  b.fillStyle = ig;
  b.fillRect(-70, -110, 140, 40);
  b.restore();
  const backArc = [];
  for (let th = Math.PI; th <= TAU + 0.001; th += 0.12) backArc.push([RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th)]);
  stroke(b, backArc, { w: 2.2, taper: [0.05, 0.05], tip: [0.8, 0.8], grain: 0.1, core: 0, seed: 3 });

  // ---- front: the outside of the bowl
  const [front, f] = mk();
  f.fillStyle = PAL.glaze;
  bodyPath(f);
  f.fill();
  f.save();
  bodyPath(f);
  f.clip();
  // shade on the left and underneath, a little warm light on the right
  wash(f, ellipsePoly(-44, -52, 30, 34, 12), { color: PAL.indigoPale, alpha: 0.42, spread: 0.25, grain: 0.2, seed: 5 });
  wash(f, ellipsePoly(0, -34, 44, 10, 12), { color: PAL.indigoPale, alpha: 0.35, spread: 0.2, grain: 0.2, seed: 6 });
  wash(f, ellipsePoly(36, -60, 12, 16, 10), { color: '#ffffff', alpha: 0.7, spread: 0.3, grain: 0, seed: 7 });
  // cobalt: two lines under the rim, one above the foot
  stroke(f, [[-58, -85.5], [-30, -78.2], [0, -75.8], [30, -78.2], [58, -85.5]], { w: 4.2, color: PAL.cobalt, alpha: 0.92, taper: [0.05, 0.05], tip: [0.7, 0.7], dry: 0.18, seed: 11 });
  stroke(f, [[-55, -79], [-28, -72.2], [0, -70], [28, -72.2], [55, -79]], { w: 1.8, color: PAL.cobalt, alpha: 0.85, taper: [0.05, 0.05], tip: [0.7, 0.7], seed: 12 });
  stroke(f, [[-30, -43.5], [-12, -40.6], [0, -40], [12, -40.6], [30, -43.5]], { w: 2.6, color: PAL.cobalt, alpha: 0.9, taper: [0.05, 0.05], tip: [0.7, 0.7], dry: 0.15, seed: 13 });
  f.restore();
  // ink: the two sides, the front of the rim, the foot
  stroke(f, sidePts(1), { w: 3.6, taper: [0.1, 0.25], tip: [0.6, 0.5], seed: 21, grain: 0.15 });
  stroke(f, sidePts(-1), { w: 4.2, taper: [0.1, 0.25], tip: [0.6, 0.5], seed: 22, grain: 0.15 });
  const arcL = [];
  for (let th = Math.PI; th >= 1.144; th -= 0.1) arcL.push([RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th)]);
  arcL.push([24, -80.2]);
  stroke(f, arcL, { w: 2.6, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 23, grain: 0.1, core: 0 });
  const arcR = [[44, -83.5]];
  for (let th = 0.66; th >= 0; th -= 0.1) arcR.push([RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th)]);
  arcR.push([58, -92]);
  stroke(f, arcR, { w: 2.6, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 24, grain: 0.1, core: 0 });
  stroke(f, [[-20, -35], [-17, -26], [17, -26], [20, -35]], { w: 2.8, taper: [0.05, 0.05], tip: [0.8, 0.8], seed: 25, grain: 0.1, core: 0, step: 1 });
  // the chip: raw clay along the break, then a thin dark line
  const chip = [[24, -80.2], [27.5, -73], [33, -65], [39.5, -74.5], [44, -83.5]];
  f.strokeStyle = PAL.biscuit;
  f.lineWidth = 4;
  f.lineJoin = 'round';
  f.lineCap = 'round';
  f.beginPath();
  f.moveTo(chip[0][0] + 1, chip[0][1] + 1);
  for (const p of chip.slice(1)) f.lineTo(p[0], p[1] + 1.2);
  f.stroke();
  f.strokeStyle = PAL.ink;
  f.lineWidth = 1.5;
  f.beginPath();
  f.moveTo(chip[0][0], chip[0][1]);
  for (const p of chip.slice(1)) f.lineTo(p[0], p[1]);
  f.stroke();
  SPRITES = { back, front };
  return SPRITES;
}

// ------------------------------------------------------------------ what the bowl can hold

function waterSurface(level) {
  return level >= 2 ? { y: -90.5, rx: 53, ry: 10.6 } : { y: -82, rx: 45, ry: 7.6 };
}

function drawWater(ctx, ting, t, color = PAL.water, hi = '#eaf4f6') {
  const lv = ting.item.level ?? 2;
  const s = waterSurface(lv);
  const tilt = ting.slosh * 0.09;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(RIM.x, RIM.y, RIM.rx - 1.5, RIM.ry - 1, 0, 0, TAU);
  ctx.clip();
  ctx.translate(0, s.y);
  ctx.rotate(tilt);
  const g = ctx.createLinearGradient(0, -s.ry, 0, s.ry);
  g.addColorStop(0, rgba(color, 0.95));
  g.addColorStop(1, rgba(hi, 0.95));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.8);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-8 + Math.sin(t * 1.7) * 3, 1, s.rx * 0.45, s.ry * 0.4, 0, Math.PI * 0.1, Math.PI * 0.75);
  ctx.stroke();
  ctx.restore();
}

const ITEMS = {
  water: { draw: (ctx, ting, t) => drawWater(ctx, ting, t) },
  tea: {
    draw: (ctx, ting, t) => drawWater(ctx, ting, t, '#9db56a', '#dfe6b0'),
    over: (ctx, ting, t) => {
      // a thread of steam
      ctx.save();
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 2; i++) {
        const pts = [];
        for (let k = 0; k <= 6; k++) pts.push([Math.sin(t * 1.4 + k * 0.9 + i * 2) * (4 + k * 1.5) + (i ? 12 : -10), -100 - k * 11]);
        quickStroke(ctx, pts, { w: 5, color: '#9aa3a5', alpha: 0.5, taper: [0.3, 0.6] });
      }
      ctx.restore();
    },
  },
  fish: {
    draw: (ctx, ting, t) => {
      drawWater(ctx, ting, t);
      const a = t * 1.6;
      const x = Math.cos(a) * 26;
      const y = -90.5 + Math.sin(a) * 4.5;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-Math.sin(a) >= 0 ? 1 : -1, 1);
      ctx.fillStyle = PAL.ember;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 4.2, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(-18, -4 + Math.sin(t * 9) * 2);
      ctx.lineTo(-18, 4 + Math.sin(t * 9) * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(2, 0.6, 4, 1.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    },
  },
  coal: {
    draw: (ctx) => {
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.moveTo(-30, -92);
      ctx.lineTo(-22, -112);
      ctx.lineTo(-2, -118);
      ctx.lineTo(22, -110);
      ctx.lineTo(30, -92);
      ctx.lineTo(10, -84);
      ctx.lineTo(-16, -84);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.inkPale, 0.8);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, -106);
      ctx.lineTo(2, -110);
      ctx.moveTo(4, -98);
      ctx.lineTo(18, -103);
      ctx.stroke();
    },
  },
  ember: {
    draw: (ctx, ting, t) => {
      const f = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
      ctx.fillStyle = '#5a1d10';
      ctx.beginPath();
      ctx.moveTo(-28, -92);
      ctx.lineTo(-20, -110);
      ctx.lineTo(-2, -116);
      ctx.lineTo(20, -108);
      ctx.lineTo(28, -92);
      ctx.lineTo(10, -84);
      ctx.lineTo(-16, -84);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(PAL.ember, 0.6 + 0.4 * f);
      ctx.beginPath();
      ctx.moveTo(-18, -93);
      ctx.lineTo(-12, -106);
      ctx.lineTo(4, -110);
      ctx.lineTo(16, -100);
      ctx.lineTo(8, -90);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(PAL.gamboge, 0.5 + 0.5 * f);
      ctx.beginPath();
      ctx.ellipse(0, -99, 8, 5, 0, 0, TAU);
      ctx.fill();
    },
    over: (ctx, ting, t) => {
      const f = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
      glow(ctx, 0, -100, 70, PAL.ember, 0.3 * f);
    },
    light: true,
  },
  leaf: {
    draw: (ctx, ting, t) => {
      // a broad leaf standing in the bowl like a sail
      const sway = Math.sin(t * 1.3) * 0.05 + ting.slosh * 0.05;
      ctx.save();
      ctx.translate(0, -90);
      ctx.rotate(sway);
      ctx.fillStyle = PAL.bambooGreen;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-64, -30, -52, -120, 6, -150);
      ctx.bezierCurveTo(58, -112, 50, -34, 0, 0);
      ctx.fill();
      ctx.strokeStyle = PAL.pine;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(-2, -80, 6, -148);
      for (const [y, l] of [[-40, 30], [-70, 34], [-100, 26]]) {
        ctx.moveTo(0, y);
        ctx.lineTo(-l, y - 16);
        ctx.moveTo(1, y);
        ctx.lineTo(l, y - 18);
      }
      ctx.stroke();
      ctx.restore();
    },
  },
  firefly: {
    draw: () => {},
    over: (ctx, ting, t) => {
      const x = Math.sin(t * 1.9) * 16;
      const y = -112 + Math.sin(t * 2.7) * 7;
      const f = 0.55 + 0.45 * Math.sin(t * 3.2);
      glow(ctx, x, y, 46, '#d8e86a', 0.55 * f);
      ctx.fillStyle = '#f4ffb0';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, TAU);
      ctx.fill();
    },
    light: true,
  },
  shard: {
    // the missing piece, resting in the chip it came from, lit from inside
    draw: () => {},
    over: (ctx, ting, t) => {
      const f = 0.8 + 0.2 * Math.sin(t * 1.6);
      glow(ctx, CHIP.x, CHIP.y, 90, PAL.goldPale, 0.5 * f);
      ctx.fillStyle = PAL.white;
      ctx.beginPath();
      ctx.moveTo(24.5, -81);
      ctx.lineTo(28, -73.5);
      ctx.lineTo(33, -66.5);
      ctx.lineTo(39, -75);
      ctx.lineTo(43.5, -84);
      ctx.quadraticCurveTo(34, -79.5, 24.5, -81);
      ctx.fill();
      ctx.strokeStyle = rgba(PAL.gold, 0.9);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    },
    light: true,
  },
  tealeaf: {
    draw: (ctx) => {
      ctx.fillStyle = PAL.mossDeep;
      for (const [x, y, r, a] of [[-18, -92, 12, 0.3], [2, -96, 13, -0.4], [20, -92, 11, 0.8], [-6, -100, 10, 1.2], [10, -101, 9, 2.0]]) {
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.42, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = PAL.moss;
      for (const [x, y, r, a] of [[-10, -95, 9, 0.9], [12, -96, 8, 0.1]]) {
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.4, a, 0, TAU);
        ctx.fill();
      }
    },
  },
};

/** Teach the bowl to show a new kind of thing: registerItem('seed', { draw(ctx, ting, t), over(ctx, ting, t), light: bool }). */
export function registerItem(kind, def) {
  ITEMS[kind] = def;
}

// ------------------------------------------------------------------ the bowl itself

export class Ting extends Actor {
  constructor(scene, o = {}) {
    super({ name: 'ting', cursor: 'poke', ...o });
    this.scene = scene;
    this.s = o.s ?? 1; // size (depth)
    this.dir = o.dir ?? 1; // 1 faces right, -1 left
    this.item = o.item ?? null;
    this.pos = null; // where on the walk net
    this.speed = 250;
    this.walking = false;
    this.phase = 0;
    this.lean = 0; // radians, forward is positive
    this.lift = 0; // px off the ground (hops)
    this.slosh = 0;
    this._sloshV = 0;
    this._q = 0;
    this._qv = 0;
    this.ringK = 0;
    this.mood = 'calm';
    this.open = 1;
    this.awake = true;
    this._blink = 2;
    this._blinking = 0;
    this._look = [0, 0];
    this._lookAt = null;
    this.pour = null; // { x, y, k } while pouring
    this.hit = (px, py) => {
      const dx = (px - this.x) / this.s;
      const dy = (py - this.y) / this.s;
      return dx > -66 && dx < 66 && dy > -124 && dy < 6;
    };
    this.onClick = (sc) => sc.onTing();
    this.bubbleUp = 128;
    sprites();
  }

  get depth() {
    return this.z ?? this.y;
  }
  get empty() {
    return !this.item;
  }
  has(kind) {
    return !!this.item && this.item.kind === kind;
  }
  /** The tone of the ring right now: 'zhi' | 'jue' | 'gong', or null when something other than water is inside. */
  tone() {
    if (!this.item) return 'zhi';
    if (this.item.kind === 'water') return this.item.level >= 2 ? 'gong' : 'jue';
    return null;
  }
  /** Where the rim is on the stage (for effects). */
  get rim() {
    return { x: this.x, y: this.y - (92 + this.lift) * this.s };
  }
  get chipPoint() {
    return { x: this.x + this.dir * CHIP.x * this.s, y: this.y - (78 + this.lift) * this.s };
  }

  place(pos) {
    this.pos = pos;
    this.x = pos.x;
    this.y = pos.y;
    this.s = pos.s;
    return this;
  }

  lookAt(x, y) {
    this._lookAt = x === null || x === undefined ? null : [x, y];
    return this;
  }
  face(x) {
    if (Math.abs(x - this.x) > 4) this.dir = x > this.x ? 1 : -1;
    return this;
  }
  bounce(k = 1) {
    this._qv -= 4.2 * k;
    return this;
  }

  /**
   * Walk to a node name, or to the point of the net nearest to { x, y }. Resolves true on arrival, false if `cancel()` turned true on the way
   * or there is no way there. Scenes normally call scene.approach(...) instead, which handles the cancelling.
   */
  async goTo(target, o = {}) {
    const net = this.scene.walk;
    if (!net) return false;
    if (!this.pos) this.pos = net.closest(this.x, this.y);
    const to = typeof target === 'string' ? net.at(target) : net.closest(target.x, target.y, this.pos);
    if (!to) return false;
    const route = net.route(this.pos, to);
    if (!route) return false;
    const myWalk = (this._walkId = (this._walkId || 0) + 1);
    this.walking = true;
    let ok = true;
    for (const p of route) {
      const x0 = this.x;
      const y0 = this.y;
      const s0 = this.s;
      const d = Math.hypot(p.x - x0, p.y - y0);
      if (d < 1) continue;
      this.face(p.x);
      let gone = 0;
      await new Promise((res) => {
        this.scene.clock.every((dt) => {
          if (this._walkId !== myWalk || (o.cancel && o.cancel())) {
            ok = false;
            res();
            return true;
          }
          gone += (o.speed ?? this.speed) * this.s * dt;
          const k = Math.min(1, gone / d);
          this.x = x0 + (p.x - x0) * k;
          this.y = y0 + (p.y - y0) * k;
          this.s = s0 + (p.s - s0) * k;
          if (k >= 1) {
            res();
            return true;
          }
        });
      });
      if (!ok) break;
    }
    if (this._walkId === myWalk) this.walking = false;
    this.pos = ok ? to : net.closest(this.x, this.y);
    return ok;
  }

  /** Stop walking where it stands. */
  halt() {
    this._walkId = (this._walkId || 0) + 1;
    this.walking = false;
    if (this.scene.walk) this.pos = this.scene.walk.closest(this.x, this.y);
  }

  /**
   * Jump in an arc to a point. o: h (height of the arc, default 90), dur (default 0.5), s (size on landing), node (the walk node it lands on).
   */
  async hopTo(x, y, o = {}) {
    const { h = 90, dur = 0.5 } = o;
    const x0 = this.x;
    const y0 = this.y;
    const s0 = this.s;
    const s1 = o.s ?? (o.node ? this.scene.walk.node(o.node).s : this.s);
    this.halt();
    this.face(x);
    this._qv += 3; // crouch
    await this.scene.wait(0.12);
    this.scene.sfx('hop');
    await this.scene.run(dur, (k) => {
      this.x = x0 + (x - x0) * k;
      this.y = y0 + (y - y0) * k;
      this.s = s0 + (s1 - s0) * k;
      this.lift = Math.sin(Math.PI * k) * h;
    });
    this.lift = 0;
    this.bounce(1.2);
    this.scene.sfx('tok', { x: this.x });
    this.pos = o.node ? this.scene.walk.at(o.node) : this.scene.walk ? this.scene.walk.closest(this.x, this.y) : null;
  }

  /**
   * Ring: the bowl's one word. Returns the tone ('zhi' | 'jue' | 'gong') or null for a thud. Shows the ripple and the puff, plays the sound.
   */
  async ring() {
    const tone = this.tone();
    this.ringK = 1;
    this.bounce(0.5);
    const r = this.rim;
    if (tone) {
      this.scene.sfx('ting', { tone, x: this.x });
      this.scene.ripple(r.x, r.y, { r0: 40 * this.s, r1: 150 * this.s, squash: 0.28, dur: 0.9, color: PAL.gold });
      this.scene.ripple(r.x, r.y, { r0: 20 * this.s, r1: 100 * this.s, squash: 0.28, dur: 0.7, color: PAL.inkSoft, width: 1.5 });
      this.scene.puff(r.x, r.y - 30 * this.s, tone);
    } else {
      this.scene.sfx('thud', { x: this.x });
      this.scene.puff(r.x, r.y - 20 * this.s, null, { dull: true });
    }
    await this.scene.wait(0.45);
    return tone;
  }

  /** Put something in the bowl: a little dip and a bounce. take('water', { level: 2 }) or take({ kind: 'coal' }). */
  async take(kind, extra = {}) {
    const item = typeof kind === 'string' ? { kind, ...extra } : kind;
    await this.scene.tween(this, { lean: 0.32 }, 0.16, ease.out);
    this.item = item;
    this.bounce(0.8);
    await this.scene.tween(this, { lean: 0 }, 0.22, ease.back);
    return item;
  }

  /** Dip the rim into water at the bowl's feet and come up full (or half: level 1). */
  async scoop(level = 2, kind = 'water') {
    await this.scene.tween(this, { lean: 0.95 }, 0.28, ease.io);
    this.scene.sfx('scoop', { x: this.x });
    const c = this.chipPoint;
    this.scene.burst('drop', c.x + this.dir * 20 * this.s, this.y - 20 * this.s, { n: 6 });
    this.item = { kind, level };
    await this.scene.wait(0.12);
    await this.scene.tween(this, { lean: 0 }, 0.34, ease.back);
    this._sloshV += 5;
  }

  /**
   * Pour through the chip onto a point of the stage. Water goes down one level: full -> half -> empty (pass { all: true } to empty it).
   * Resolves when the pouring is done. Does nothing if there is no liquid.
   */
  async pourAt(x, y, o = {}) {
    const it = this.item;
    if (!it || !('level' in it)) return false;
    this.face(x);
    await this.scene.tween(this, { lean: 0.62 }, 0.26, ease.io);
    this.pour = { x, y, k: 0, color: it.kind === 'tea' ? '#9db56a' : PAL.water };
    this.scene.sfx('pour', { x: this.x });
    await this.scene.run(0.7, (k) => {
      this.pour.k = k;
      if (Math.random() < 0.5) this.scene.burst('drop', x, y, { n: 1, scale: 0.7, dir: [0, 60] });
    });
    this.pour = null;
    if (o.all || it.level <= 1) this.item = it.kind === 'fish' ? null : null;
    else it.level = 1;
    await this.scene.tween(this, { lean: 0 }, 0.3, ease.back);
    this._sloshV -= 4;
    return true;
  }

  /** Empty the bowl without ceremony (the thing is gone, or the scene has put it somewhere). */
  clear() {
    this.item = null;
  }

  /**
   * A small piece of acting: 'yes' (nod) | 'no' (shake) | 'joy' (jump) | 'sad' (droop) | 'startle' | 'think' (tilt).
   */
  async emote(kind) {
    const sc = this.scene;
    if (kind === 'yes') {
      for (let i = 0; i < 2; i++) {
        await sc.tween(this, { lean: 0.22 }, 0.12, ease.out);
        await sc.tween(this, { lean: 0 }, 0.14, ease.io);
      }
    } else if (kind === 'no') {
      this.mood = 'sad';
      for (let i = 0; i < 2; i++) {
        await sc.tween(this, { lean: -0.16 }, 0.09, ease.out);
        await sc.tween(this, { lean: 0.16 }, 0.14, ease.io);
      }
      await sc.tween(this, { lean: 0 }, 0.1, ease.out);
      this.mood = 'calm';
    } else if (kind === 'joy') {
      this.mood = 'happy';
      for (let i = 0; i < 2; i++) {
        this._qv += 2.5;
        await sc.wait(0.1);
        await sc.run(0.32, (k) => (this.lift = Math.sin(Math.PI * k) * 34));
        this.lift = 0;
        this.bounce(1);
        sc.sfx('tok', { x: this.x });
      }
      await sc.wait(0.35);
      this.mood = 'calm';
    } else if (kind === 'sad') {
      this.mood = 'sad';
      await sc.tween(this, { lean: 0.2 }, 0.5, ease.io);
      await sc.wait(0.7);
      await sc.tween(this, { lean: 0 }, 0.4, ease.io);
      this.mood = 'calm';
    } else if (kind === 'startle') {
      this.mood = 'surprised';
      this._qv -= 5;
      await sc.run(0.22, (k) => (this.lift = Math.sin(Math.PI * k) * 22));
      this.lift = 0;
      await sc.wait(0.5);
      this.mood = 'calm';
    } else if (kind === 'think') {
      await sc.tween(this, { lean: -0.14 }, 0.3, ease.io);
      await sc.wait(0.6);
      await sc.tween(this, { lean: 0 }, 0.3, ease.io);
    }
  }

  update(dt, scene) {
    // walking
    if (this.walking) {
      const before = Math.floor(this.phase / Math.PI);
      this.phase += dt * 11.5;
      if (Math.floor(this.phase / Math.PI) !== before) scene.sfx('step', { x: this.x });
      this._sloshV += Math.sin(this.phase) * dt * 9;
    } else {
      // come to rest with both feet down
      const r = this.phase % Math.PI;
      if (r > 0.05) this.phase += Math.min(dt * 11.5, Math.PI - r);
    }
    // springs
    this._qv += (-180 * this._q - 12 * this._qv) * dt;
    this._q += this._qv * dt;
    this._sloshV += (-60 * this.slosh - 4.5 * this._sloshV) * dt;
    this.slosh += this._sloshV * dt;
    this.slosh = clamp(this.slosh, -1.2, 1.2);
    if (this.ringK > 0) this.ringK = Math.max(0, this.ringK - dt * 1.6);
    // eyes
    const target = this.awake ? 1 : 0;
    this.open += (target - this.open) * Math.min(1, dt * (target ? 12 : 4));
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.13;
        this._blink = 1.6 + Math.random() * 4;
      }
    }
    const p = this._lookAt || (scene.game.pointer.seen && !this.walking ? [scene.game.pointer.x + scene.cam.x, scene.game.pointer.y + scene.cam.y] : null);
    let lx = this.walking ? 0.6 : 0;
    let ly = 0;
    if (p) {
      const dx = (p[0] - this.x) * this.dir;
      const dy = p[1] - (this.y - 62 * this.s);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 200);
      lx = (dx / d) * m;
      ly = (dy / d) * m;
    }
    this._look[0] += (lx - this._look[0]) * Math.min(1, dt * 7);
    this._look[1] += (ly - this._look[1]) * Math.min(1, dt * 7);
  }

  draw(ctx, scene) {
    if (!this.visible || this.alpha <= 0.003) return;
    const t = scene.t;
    const S = sprites();
    const walk = this.walking ? 1 : 0;
    const bob = walk ? -Math.abs(Math.sin(this.phase)) * 3.5 : Math.sin(t * 1.7) * 0.8;
    const sway = walk ? Math.sin(this.phase) * 0.045 : 0;
    const ring = this.ringK > 0 ? Math.sin(t * 95) * 0.018 * this.ringK : 0;
    ctx.save();
    ctx.globalAlpha *= this.alpha;
    // shadow on the ground
    ctx.save();
    ctx.translate(this.x, this.y + 3 * this.s);
    const sh = 1 - Math.min(0.6, this.lift / 200);
    ctx.scale(this.s * sh, this.s * sh);
    const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    sg.addColorStop(0, rgba(PAL.ink, 0.26));
    sg.addColorStop(1, rgba(PAL.ink, 0));
    ctx.fillStyle = sg;
    ctx.scale(1, 0.24);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.translate(this.x, this.y - this.lift * this.s);
    ctx.scale(this.s * this.dir, this.s);
    // legs: two thin ink strokes with a knee
    const air = this.lift > 2 ? 1 : 0;
    for (const side of [-1, 1]) {
      const ph = this.phase + (side > 0 ? 0 : Math.PI);
      const fx = side * 11 + (walk ? Math.sin(ph) * 10 : 0) + air * side * 3;
      const fy = walk ? -Math.max(0, Math.cos(ph)) * 7 : air ? -6 : 0;
      const hipX = side * 9;
      const hipY = -27 + bob;
      const kneeX = (hipX + fx) / 2 + 3;
      const kneeY = (hipY + fy) / 2 + 1;
      quickStroke(ctx, [[hipX, hipY], [kneeX, kneeY], [fx, fy]], { w: 3.4, taper: [0.1, 0.1], tip: [0.8, 0.7], step: 3 });
      quickStroke(ctx, [[fx - 2, fy], [fx + 8, fy + 0.5]], { w: 3.6, taper: [0.2, 0.3], tip: [0.6, 0.3], step: 3 });
    }
    // body: lean about the foot of the bowl, squash from the ground
    ctx.translate(0, -26 + bob);
    ctx.rotate(this.lean + sway);
    ctx.scale(1 - this._q * 0.7 + ring, 1 + this._q - ring);
    ctx.translate(0, 26);
    ctx.drawImage(S.back, -SP.ox, -SP.oy, SP.w, SP.h);
    const it = this.item && ITEMS[this.item.kind];
    if (it && it.draw) it.draw(ctx, this, t);
    ctx.drawImage(S.front, -SP.ox, -SP.oy, SP.w, SP.h);
    if (this.whole) this._drawWhole(ctx);
    // the stream of a pour, out through the chip
    if (this.pour) this._drawPour(ctx);
    if (it && it.over) it.over(ctx, this, t);
    // the face
    const open = this._blinking > 0 && this.open > 0.5 ? 0.12 : this.open;
    drawEyes(ctx, -2, -58, { s: 1.3, gap: 27, open, look: this._look, mood: this.mood });
    // the ring, seen
    if (this.ringK > 0.05) {
      ctx.strokeStyle = rgba(PAL.ink, 0.5 * this.ringK);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const r = 70 + i * 10 + (1 - this.ringK) * 14;
          ctx.beginPath();
          ctx.arc(0, -84, r, side > 0 ? -0.5 : Math.PI - 0.22, side > 0 ? 0.22 : Math.PI + 0.5);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /** Before the fall (`ting.whole = true`): the rim unbroken, the blue lines running on across where the chip will be. */
  _drawWhole(ctx) {
    ctx.fillStyle = PAL.glaze;
    ctx.beginPath();
    ctx.moveTo(22.5, -81.6);
    ctx.lineTo(27, -72);
    ctx.lineTo(33, -63);
    ctx.lineTo(40.5, -73.5);
    ctx.lineTo(45.5, -84.6);
    for (let th = 0.69; th <= 1.17; th += 0.06) ctx.lineTo(RIM.rx * Math.cos(th), RIM.y + RIM.ry * Math.sin(th));
    ctx.closePath();
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = PAL.cobalt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(21, -77.2);
    ctx.quadraticCurveTo(34, -79, 47, -82.4);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(21, -71.3);
    ctx.quadraticCurveTo(34, -73.2, 47, -76.7);
    ctx.stroke();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let th = 1.22; th >= 0.62; th -= 0.06) {
      const x = RIM.rx * Math.cos(th);
      const y = RIM.y + RIM.ry * Math.sin(th);
      if (th === 1.22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  _drawPour(ctx) {
    // the target point, brought into the bowl's own (leaning) space, roughly: a falling arc from the chip
    const p = this.pour;
    const k = p.k;
    const sx = CHIP.x + 4;
    const sy = CHIP.y + 6;
    // world -> local, ignoring the lean (the stream falls straight in the world, so undo the lean)
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-this.lean);
    const tx = ((p.x - this.x) * this.dir) / this.s - sx;
    const ty = (p.y - (this.y - this.lift * this.s)) / this.s - sy + 26 * 0 + 0;
    const pts = [];
    const head = Math.min(1, k * 3);
    const tail = Math.max(0, (k - 0.75) * 4);
    for (let i = 0; i <= 10; i++) {
      const u = tail + ((head - tail) * i) / 10;
      pts.push([tx * u * (0.4 + 0.6 * u), ty * u * u + (ty < 30 ? 6 * u : 0)]);
    }
    quickStroke(ctx, pts, { w: 5, color: p.color, alpha: 0.9, taper: [0.1, 0.1], tip: [0.6, 0.6], step: 4 });
    quickStroke(ctx, pts, { w: 1.6, color: '#f2fbff', alpha: 0.8, taper: [0.1, 0.1], tip: [0.6, 0.6], step: 4 });
    ctx.restore();
  }
}
