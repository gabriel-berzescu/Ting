// Things on the stage: anything that moves, glows, or can be touched.
//
//   Actor    the base: a position, a draw(), a hit shape, an onClick
//   Sprite   an Actor painted once with the brush kit into its own little canvas, then moved, turned and squashed freely
//   Spirit   a Sprite with eyes: it sleeps, wakes when touched, blinks, looks about and bounces. Most things in Ting are Spirits.

import { makeCanvas } from '../art/brush.js';
import { PAL } from '../art/palette.js';
import { TAU, clamp } from '../art/rng.js';

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export class Actor {
  /**
   * new Actor({ name, x, y, z, hit, onClick, cursor, draw, update, ... })
   *
   *   x, y      position on the stage (1920 x 1080)
   *   z         drawing order; when null the actor's y is used, so things lower on the screen are in front
   *   hit       where it can be touched, relative to (x, y):
   *               { r, x?, y? }            a circle
   *               { w, h, ax?, ay?, x?, y? }  a box; ax, ay say where (x, y) sits in it (0.5, 0.5 = the middle)
   *               { poly: [[x, y], ...] }  a polygon
   *               (px, py) => bool         your own test, in stage coordinates
   *   onClick   async (scene, actor, { x, y }) => {}   called when touched
   *   cursor    'poke' (default) | 'walk' | 'take' | 'none': how the cursor ring shows over it
   *   light     true: drawn after the scene's tint, so it glows in night scenes
   *   enabled   false: cannot be touched for now
   */
  constructor(o = {}) {
    this.name = '';
    this.x = 0;
    this.y = 0;
    this.z = null;
    this.rot = 0;
    this.sx = 1;
    this.sy = 1;
    this.alpha = 1;
    this.visible = true;
    this.light = false;
    this.enabled = true;
    this.hit = null;
    this.onClick = null;
    this.cursor = 'poke';
    Object.assign(this, o);
  }

  get depth() {
    return this.z ?? this.y;
  }

  update(dt, scene) {}

  draw(ctx, scene) {}

  contains(px, py) {
    const h = this.hit;
    if (!h) return false;
    if (typeof h === 'function') return h.call(this, px, py);
    const dx = px - this.x - (h.x || 0);
    const dy = py - this.y - (h.y || 0);
    if (h.r !== undefined) return dx * dx + dy * dy <= h.r * h.r;
    if (h.w !== undefined) {
      const x0 = -h.w * (h.ax ?? 0.5);
      const y0 = -h.h * (h.ay ?? 0.5);
      return dx >= x0 && dx <= x0 + h.w && dy >= y0 && dy <= y0 + h.h;
    }
    if (h.poly) return pointInPoly(px - this.x, py - this.y, h.poly);
    return false;
  }
}

export class Sprite extends Actor {
  /**
   * new Sprite({ w, h, ax, ay, paint(ctx, w, h), ...Actor options })
   *
   *   w, h     size of the sprite's own canvas in stage px
   *   ax, ay   the anchor: which point of that canvas sits at (x, y) and is the pivot for rot / sx / sy.
   *            Default 0.5, 1: the middle of the bottom edge, right for things that stand on the ground.
   *   paint    called once; paint with the brush kit in coordinates 0..w, 0..h
   *   drawOver(ctx, scene)   optional, every frame, in the same coordinates as paint (for eyes, glows, moving bits)
   *   drawUnder(ctx, scene)  optional, every frame, before the sprite
   * The hit shape defaults to the sprite's box.
   */
  constructor(o = {}) {
    super(o);
    this.ax = o.ax ?? 0.5;
    this.ay = o.ay ?? 1;
    this.res = o.res ?? 2;
    this.canvas = null;
    if (this.w && this.h && this.paint) this.repaint();
    if (!this.hit && this.w) this.hit = { w: this.w, h: this.h, ax: this.ax, ay: this.ay };
  }

  /** Paint the sprite again (with a new paint function if given). */
  repaint(paint) {
    if (paint) this.paint = paint;
    if (!this.canvas) this.canvas = makeCanvas(this.w * this.res, this.h * this.res);
    const g = this.canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.scale(this.res, this.res);
    this.paint(g, this.w, this.h);
  }

  draw(ctx, scene) {
    if (this.alpha <= 0.003) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.rot) ctx.rotate(this.rot);
    if (this.sx !== 1 || this.sy !== 1) ctx.scale(this.sx, this.sy);
    ctx.globalAlpha *= this.alpha;
    ctx.translate(-this.w * this.ax, -this.h * this.ay);
    if (this.drawUnder) this.drawUnder(ctx, scene);
    if (this.canvas) ctx.drawImage(this.canvas, 0, 0, this.w, this.h);
    if (this.drawOver) this.drawOver(ctx, scene);
    ctx.restore();
  }
}

/**
 * Two eyes, the one face every spirit in Ting shares.
 *
 *   s      size (1 = eyes about 10 px tall)       gap   distance between the eyes (before s)
 *   open   0 asleep .. 1 awake                    look  [x, y] each -1..1, where the eyes look
 *   mood   'calm' | 'happy' | 'surprised' | 'grumpy' | 'sad'
 *   color  ink by default; give dark things pale eyes (PAL.paperLight)
 */
export function drawEyes(ctx, x, y, o = {}) {
  const { s = 1, gap = 18, open = 1, look = [0, 0], mood = 'calm', color = PAL.ink, glint = '#ffffff' } = o;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ex = side * gap * 0.5 * s;
    if (open < 0.2) {
      // asleep: a small sagging line
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(ex, -3 * s, 4.6 * s, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      continue;
    }
    if (mood === 'happy') {
      ctx.lineWidth = 2.3 * s;
      ctx.beginPath();
      ctx.arc(ex, 2.2 * s, 4.8 * s, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();
      continue;
    }
    const big = mood === 'surprised' ? 1.4 : 1;
    const rx = 3.9 * s * big;
    const ry = Math.max(0.9 * s, 5.0 * s * big * Math.min(1, open));
    const px = ex + clamp(look[0], -1, 1) * 1.8 * s;
    const py = clamp(look[1], -1, 1) * 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, TAU);
    ctx.fill();
    if (open > 0.6) {
      const was = ctx.globalAlpha;
      ctx.fillStyle = glint;
      ctx.globalAlpha = was * 0.92;
      ctx.beginPath();
      ctx.arc(px - 1.2 * s * big, py - 1.9 * s * big, 1.25 * s * big, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = was;
      ctx.fillStyle = color;
    }
    if (mood === 'grumpy' || mood === 'sad') {
      const k = mood === 'grumpy' ? 1 : -1;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(ex + side * 6.5 * s, -8.2 * s - k * 1.8 * s);
      ctx.lineTo(ex - side * 5.5 * s, -6.2 * s + k * 2.2 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export class Spirit extends Sprite {
  /**
   * new Spirit({ ...Sprite options, eyes: { x, y, s, gap, color }, sleepy, voice, mood })
   *
   *   eyes     where the face is, in paint coordinates (0..w, 0..h). An array gives several faces.
   *   sleepy   true (default): asleep until touched, dozes off again after `stay` seconds. false: always awake.
   *   stay     seconds awake after a touch (default 5)
   *   voice    the audio voice kind used by poke() (see src/audio)
   *   mood     'calm' | 'happy' | 'surprised' | 'grumpy' | 'sad'
   *
   * Methods: wake(sec), sleep(), bounce(strength), wobble(strength), lookAt(x, y) / lookAt(null), poke(scene).
   * `awake` is true or false; `open` is the eased 0..1 used for drawing.
   * If no onClick is given, a touch pokes the spirit: it wakes, bounces and speaks.
   */
  constructor(o = {}) {
    super(o);
    this.sleepy = o.sleepy ?? true;
    this.stay = o.stay ?? 5;
    this.mood = o.mood ?? 'calm';
    this.awake = !this.sleepy;
    this.open = this.awake ? 1 : 0;
    this._awakeLeft = 0;
    this._blink = 2 + Math.random() * 3;
    this._blinking = 0;
    this._q = 0; // squash spring
    this._qv = 0;
    this._w = 0; // wobble spring (rotation)
    this._wv = 0;
    this._look = [0, 0];
    this._lookAt = null;
    this.baseRot = this.rot;
    if (!this.onClick) this.onClick = (scene) => this.poke(scene);
  }

  wake(sec) {
    this.awake = true;
    this._awakeLeft = sec ?? this.stay;
    return this;
  }

  sleep() {
    if (this.sleepy) this.awake = false;
    return this;
  }

  /** A squash-and-stretch jolt. Positive squashes first, negative stretches first. */
  bounce(strength = 1) {
    this._qv -= 4.2 * strength;
    return this;
  }

  /** A side-to-side rock. */
  wobble(strength = 1) {
    this._wv += 3.2 * strength;
    return this;
  }

  lookAt(x, y) {
    this._lookAt = x === null || x === undefined ? null : [x, y];
    return this;
  }

  /** What a touch does by default: wake, bounce, speak. */
  poke(scene, mood) {
    const was = this.awake;
    this.wake();
    this.bounce(was ? 0.7 : 1.1);
    if (this.voice && scene) scene.voice(this.voice, mood ?? (was ? 'chat' : 'wake'), { x: this.x });
  }

  update(dt, scene) {
    if (this.sleepy && this.awake) {
      this._awakeLeft -= dt;
      if (this._awakeLeft <= 0) this.awake = false;
    }
    const target = this.awake ? 1 : 0;
    this.open += (target - this.open) * Math.min(1, dt * (target ? 14 : 5));
    // blink
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.13;
        this._blink = 1.8 + Math.random() * 4.5;
      }
    }
    // springs
    const k = 170;
    const c = 11;
    this._qv += (-k * this._q - c * this._qv) * dt;
    this._q += this._qv * dt;
    this._wv += (-140 * this._w - 7 * this._wv) * dt;
    this._w += this._wv * dt;
    this.sy = 1 + this._q;
    this.sx = 1 - this._q * 0.7;
    this.rot = this.baseRot + this._w * 0.12;
    // eyes follow the pointer, lazily, or a given point
    const p = this._lookAt || (scene && scene.game.pointer.seen ? [scene.game.pointer.x + scene.cam.x, scene.game.pointer.y + scene.cam.y] : null);
    let lx = 0;
    let ly = 0;
    if (p && this.awake) {
      const dx = p[0] - this.x;
      const dy = p[1] - (this.y - this.h * 0.5);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 160);
      lx = (dx / d) * m;
      ly = (dy / d) * m;
    }
    this._look[0] += (lx - this._look[0]) * Math.min(1, dt * 8);
    this._look[1] += (ly - this._look[1]) * Math.min(1, dt * 8);
    if (this.tick) this.tick(dt, scene);
  }

  draw(ctx, scene) {
    if (this.alpha <= 0.003) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.rot) ctx.rotate(this.rot);
    ctx.scale(this.sx, this.sy);
    ctx.globalAlpha *= this.alpha;
    ctx.translate(-this.w * this.ax, -this.h * this.ay);
    if (this.drawUnder) this.drawUnder(ctx, scene);
    if (this.canvas) ctx.drawImage(this.canvas, 0, 0, this.w, this.h);
    if (this.drawOver) this.drawOver(ctx, scene);
    if (this.eyes) {
      const open = this._blinking > 0 && this.open > 0.5 ? 0.12 : this.open;
      const faces = Array.isArray(this.eyes) ? this.eyes : [this.eyes];
      for (const e of faces) {
        if (this.open < 0.02 && e.hideAsleep) continue;
        drawEyes(ctx, e.x, e.y, { s: e.s ?? 1, gap: e.gap ?? 18, open, look: this._look, mood: this.open > 0.5 ? e.mood ?? this.mood : 'calm', color: e.color ?? PAL.ink, glint: e.glint });
      }
    }
    ctx.restore();
  }
}
