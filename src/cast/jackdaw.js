// The jackdaw: small crow, grey nape, pale eye, a thief of shining things and a bringer of gifts.
// It took Ting's shard. It is also the only one in the valley who is not afraid of the Circle.
//
//   const jd = s.add(new Jackdaw({ x, y, s: 1, dir: -1, carry: 'shard' }));
//   await jd.caw(s);            // "tchack!"
//   await jd.flyTo(s, x, y);    // flaps there in an arc and lands
//   await jd.hopTo(s, x, y);
//   jd.carry = 'shard' | 'button' | null
//
// Origin is at the feet. It faces right when dir is 1.

import { Actor } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { PAL, rgba } from '../art/palette.js';
import { quickBlob } from '../art/brush.js';
import { TAU } from '../art/rng.js';

const BODY = '#2b2d31';
const NAPE = '#8f9499';
const EYE = '#e8edf0';

export class Jackdaw extends Actor {
  constructor(o = {}) {
    super({ name: 'jackdaw', s: 1, dir: 1, pose: 'perch', carry: null, cursor: 'poke', ...o });
    this.phase = 0;
    this.head = 0; // head tilt
    this._headT = 1.5;
    this._headTo = 0;
    this.beak = 0; // 0 closed .. 1 wide open
    this.lurch = 0;
    this._blink = 2;
    this._blinking = 0;
    this._q = 0;
    this._qv = 0;
    this.tiltBody = 0;
    this.bubbleUp = 110;
    if (!this.hit) this.hit = (px, py) => Math.hypot(px - this.x, py - (this.y - 42 * this.s)) < 62 * this.s;
  }

  update(dt) {
    if (this.pose === 'fly') this.phase += dt * 15;
    this._headT -= dt;
    if (this._headT <= 0) {
      this._headT = 0.6 + Math.random() * 2.4;
      this._headTo = (Math.random() - 0.5) * 0.7;
    }
    this.head += (this._headTo - this.head) * Math.min(1, dt * 14);
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.1;
        this._blink = 1.5 + Math.random() * 4;
      }
    }
    this._qv += (-200 * this._q - 13 * this._qv) * dt;
    this._q += this._qv * dt;
  }

  /** The call: "tchack!", once or several times. */
  async caw(scene, n = 1) {
    for (let i = 0; i < n; i++) {
      scene.voice('jackdaw', 'chat', { x: this.x });
      await scene.run(0.09, (k) => {
        this.beak = k;
        this.lurch = k;
      });
      await scene.wait(0.08);
      await scene.run(0.12, (k) => {
        this.beak = 1 - k;
        this.lurch = 1 - k;
      });
      if (i < n - 1) await scene.wait(0.1);
    }
  }

  /** Fly to a point in an arc and land. o: dur (by distance), arc (height of the arc, px), land: false to stay in the air (leaving the stage). */
  async flyTo(scene, x, y, o = {}) {
    const x0 = this.x;
    const y0 = this.y;
    const d = Math.hypot(x - x0, y - y0);
    const dur = o.dur ?? Math.max(0.5, d / 620);
    const arc = o.arc ?? Math.min(160, d * 0.25);
    if (Math.abs(x - x0) > 6) this.dir = x > x0 ? 1 : -1;
    this._qv += 3;
    await scene.wait(0.1);
    this.pose = 'fly';
    scene.sfx('flap', { x: this.x });
    let lastFlap = 0;
    await scene.run(
      dur,
      (k, raw) => {
        this.x = x0 + (x - x0) * k;
        this.y = y0 + (y - y0) * k - Math.sin(Math.PI * raw) * arc;
        this.tiltBody = Math.cos(Math.PI * raw) * -0.25;
        if (raw - lastFlap > 0.28 / dur) {
          lastFlap = raw;
          scene.sfx('flap', { x: this.x });
        }
      },
      ease.io,
    );
    this.tiltBody = 0;
    if (o.land !== false) {
      this.pose = 'perch';
      this._qv -= 4;
    }
  }

  /** A hop along the ground or a wall top. */
  async hopTo(scene, x, y, o = {}) {
    const x0 = this.x;
    const y0 = this.y;
    if (Math.abs(x - x0) > 3) this.dir = x > x0 ? 1 : -1;
    this._qv += 2.5;
    await scene.wait(0.07);
    await scene.run(o.dur ?? 0.24, (k) => {
      this.x = x0 + (x - x0) * k;
      this.y = y0 + (y - y0) * k - Math.sin(Math.PI * k) * (o.h ?? 26);
    });
    this._qv -= 3;
  }

  draw(ctx, scene) {
    if (this.alpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= this.alpha;
    ctx.translate(this.x, this.y);
    ctx.scale(this.s * this.dir, this.s);
    if (this.pose === 'fly') this._drawFly(ctx);
    else this._drawPerch(ctx);
    ctx.restore();
  }

  _head(ctx, hx, hy) {
    // nape first (grey), then the black cap and face, the beak, the pale eye
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(this.head * 0.5 - this.lurch * 0.25);
    ctx.fillStyle = NAPE;
    ctx.beginPath();
    ctx.ellipse(-4, 5, 15.5, 14, -0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(4, -2, 13, 11.5, 0.1, 0, TAU);
    ctx.fill();
    // beak: two halves that open
    const open = this.beak * 0.42;
    for (const [sgn, pts] of [
      [-1, [[13, -6], [29, -1], [13, 0]]],
      [1, [[13, -1], [27, 0.5], [13, 4]]],
    ]) {
      ctx.save();
      ctx.translate(13, -1);
      ctx.rotate(sgn * open);
      ctx.translate(-13, 1);
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (this.carry && this.beak < 0.3) this._carried(ctx, 30, 1);
    // the eye
    if (this._blinking > 0) {
      ctx.strokeStyle = NAPE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4.5, -4);
      ctx.lineTo(10.5, -4);
      ctx.stroke();
    } else {
      ctx.fillStyle = EYE;
      ctx.beginPath();
      ctx.arc(7.5, -4, 3.7, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(8.1 + this.head * 1.2, -4, 1.55, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _carried(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (this.carry === 'shard') {
      ctx.rotate(0.9);
      ctx.fillStyle = PAL.glaze;
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.lineTo(5, -5);
      ctx.lineTo(7, 2);
      ctx.lineTo(0, 8);
      ctx.lineTo(-5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = PAL.cobalt;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3, -3);
      ctx.lineTo(4, 0);
      ctx.stroke();
    } else if (this.carry === 'button') {
      // a brass button: a rim, four holes. Big enough to be read as what it is (it was first taken for a grain).
      ctx.fillStyle = PAL.gamboge;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(6, 4, 11, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = rgba(PAL.umber, 0.85);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(6, 4, 7.4, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = PAL.ink;
      for (const [hx, hy] of [[3.6, 1.6], [8.4, 1.6], [3.6, 6.4], [8.4, 6.4]]) {
        ctx.beginPath();
        ctx.arc(hx, hy, 1.3, 0, TAU);
        ctx.fill();
      }
    } else if (typeof this.carry === 'function') this.carry(ctx);
    ctx.restore();
  }

  _drawPerch(ctx) {
    ctx.scale(1 - this._q * 0.6, 1 + this._q);
    ctx.rotate(this.lurch * 0.16);
    // tail
    quickBlob(ctx, [[-20, -32], [-52, -14], [-66, -3], [-56, -1], [-34, -12], [-18, -20]], PAL.ink);
    // legs and toes
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const lx of [-3, 8]) {
      ctx.beginPath();
      ctx.moveTo(lx, -18);
      ctx.lineTo(lx + 1, -1);
      ctx.moveTo(lx - 5, 0);
      ctx.lineTo(lx + 8, 0);
      ctx.stroke();
    }
    // body
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.ellipse(-3, -36, 30, 20, -0.5, 0, TAU);
    ctx.fill();
    // folded wing
    quickBlob(ctx, [[8, -50], [-14, -44], [-36, -30], [-50, -14], [-30, -16], [-8, -24], [8, -34]], PAL.ink);
    ctx.strokeStyle = rgba('#5c6066', 0.7);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -42);
    ctx.quadraticCurveTo(-18, -36, -38, -20);
    ctx.moveTo(4, -36);
    ctx.quadraticCurveTo(-12, -30, -28, -19);
    ctx.stroke();
    this._head(ctx, 15, -60);
  }

  _drawFly(ctx) {
    const f = Math.sin(this.phase); // 1 wings up, -1 wings down
    ctx.translate(0, -30 + f * -3);
    ctx.rotate(-0.12 + this.tiltBody);
    // far wing
    this._wing(ctx, -4, -6, f * 0.92 + 0.08, '#17181a');
    // tail fan
    quickBlob(ctx, [[-22, -6], [-56, -12], [-66, -3], [-58, 6], [-24, 6]], PAL.ink);
    // body
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 14.5, 0, 0, TAU);
    ctx.fill();
    // feet tucked
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-16, 17);
    ctx.moveTo(0, 13);
    ctx.lineTo(-10, 19);
    ctx.stroke();
    this._head(ctx, 31, -6);
    // near wing
    this._wing(ctx, 4, -2, f, PAL.ink);
  }

  _wing(ctx, x, y, f, color) {
    // f: 1 raised, -1 lowered. A broad, fingered crow wing from the shoulder.
    const len = 74;
    const a = -Math.PI / 2 - 0.25; // raised wing points up and a little back
    const ang = f >= 0 ? a : -a; // lowered: mirrored below
    const k = Math.abs(f);
    const tipX = x + Math.cos(ang) * len * (0.35 + 0.65 * k) - 14;
    const tipY = y + Math.sin(ang) * len * (0.25 + 0.75 * k);
    const sgn = f >= 0 ? -1 : 1;
    quickBlob(
      ctx,
      [
        [x + 14, y],
        [x + 6, y + sgn * 14 * k],
        [tipX + 18, tipY + sgn * -6],
        [tipX, tipY],
        [tipX - 20, tipY + sgn * -14 * k + 4],
        [x - 26, y + sgn * 10 * k],
        [x - 18, y],
      ],
      color,
    );
  }
}
