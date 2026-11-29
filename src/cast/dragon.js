// The little water dragon: a carp that leapt the Dragon Gate a moment ago, and is delighted about it.
// Long, whiskered, no wings; it moves like a ribbon in water. It is the blue-white of the falls, and keeps a little
// of the carp it was: koi patches down its back, an ember fringe, a carp's two barbels grown long.
//
//   const dr = s.add(new Dragon({ x, y, s: 1.2, dir: -1, z: 6000 }));
//
//   (x, y) is its HEAD. The body follows the path the head has taken, so wherever the head goes the rest ribbons after.
//   Move it only through the methods below (or by tweening x and y yourself): the body takes care of itself.
//   s is its size (1: about 560 px long, 44 px thick, a head 90 px long). dir is the way it faces when it is made;
//   after that it faces the way it travels, and rolls over by itself so its back stays up.
//
//   await dr.flyTo(s, x, y, { dur, speed, wave, waves, arc, ease, sound })   swim through the air to a point, rippling sideways
//   await dr.flyPath(s, [[x, y], ...], { dur, speed, ease })                 one smooth curve through several points
//   await dr.coil(s)        winds itself into a pile where it is, head on top (to rest, to sulk). dr.coil() with no scene: at once
//   await dr.happy(s)       a loop the loop, a happy cry, a few shaken drops
//   await dr.shiver(s)      it trembles, shrinks back and says no (scene 8: it will not go higher). { dur }
//   await dr.say(s, mood)   opens its mouth and speaks: 'happy' | 'sad' | 'surprised' | 'chat' | ... (voice kind 'dragon')
//   dr.carry(ting)          Ting sits on its back and goes where it goes, until
//   dr.release()            which gives Ting back (returns it); then hop Ting off with ting.hopTo(..., { node })
//   dr.tuck()               pulls its whole body into the point where its head is, so it pours out of that point as it
//                           moves off (coming out of a gate, a hole, a bowl)
//   dr.place(x, y, dir)     put it somewhere at once, body laid out straight behind
//   dr.lookAt(x, y) / dr.lookAt(null)        dr.mood = 'calm' | 'happy' | 'surprised' | 'sad' | 'grumpy'
//   dr.seat                 { x, y, rot }: where a rider sits         dr.tail   { x, y }: the tip of its tail
//   dr.moving               true while flyTo / flyPath / coil / happy is carrying it along
//   dr.glow = 0..1          a soft pale halo along the body (for night: pass light: true as well, and it is drawn after
//                           the scene's tint; while it carries Ting, Ting is drawn as a light too, so the order holds)
//
// It can be touched on its head or anywhere along its body (give it an onClick). Idle, it hangs in the air and its
// body goes on rippling; it blinks, its whiskers wave, its small legs paddle when it swims.
// This file also registers the pictogram 'dragon' for thought bubbles.

import { Actor, drawEyes } from '../engine/actor.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { PAL, rgba, mix } from '../art/palette.js';
import { smooth, glow, quickStroke, loopPath } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';

const LEN = 560; // neck to tail tip, at s = 1
const N = 30; // samples along the body
const HALF = 22; // half the thickness at its thickest
const BODY = '#e6eeec'; // the blue-white of falling water
const BELLY = '#f6f1e2';
const BACK = '#b9d2d8';
const SCALE = '#7fa5b6';
const PATCHES = [
  [2, 7, 0.0],
  [11, 16, 0.35],
  [19, 23, 0.7],
];

/** How thick the body is at u (0 neck .. 1 tail tip), as a share of HALF. */
function girth(u) {
  const neck = Math.min(1, 0.6 + (u / 0.16) * 0.4);
  const tail = u < 0.42 ? 1 : 1 - 0.9 * Math.pow((u - 0.42) / 0.58, 1.25);
  return neck * tail;
}

export class Dragon extends Actor {
  constructor(o = {}) {
    super({ name: 'dragon', s: 1, dir: 1, cursor: 'poke', glow: 0, ...o });
    this.t = Math.random() * 10;
    this.mood = 'calm';
    this.mouth = 0; // 0 shut .. 1 wide open
    this.pose = 'free'; // or 'coil'
    this.moving = false;
    this.rider = null;
    this.speed = 0;
    this.trail = [];
    this.body = [];
    this.angle = this.dir > 0 ? 0 : Math.PI;
    this._flip = this.dir;
    this._vx = 0;
    this._px = this.x;
    this._py = this.y;
    this._idle = 1;
    this._shiver = 0;
    this._wig = 0;
    this._blink = 2;
    this._blinking = 0;
    this._look = [0, 0];
    this._lookAt = null;
    this._paddle = 0;
    this.bubbleUp = 84;
    this.place(this.x, this.y, this.dir);
    if (!this.hit) this.hit = (px, py) => this._near(px, py);
  }

  // ------------------------------------------------------------ where it is

  /** Put it somewhere at once, its body laid out behind it in a lazy S. */
  place(x, y, dir = this.dir) {
    this.x = this._px = x;
    this.y = this._py = y;
    this.dir = dir;
    this._flip = dir;
    this._vx = 0;
    this.pose = 'free';
    this.trail = [];
    const L = LEN * this.s * 1.1;
    for (let d = 0; d <= L; d += 6) this.trail.push([x - dir * d, y + Math.sin(d / (70 * this.s)) * 16 * this.s * Math.min(1, d / (120 * this.s)) + d * 0.06]);
    this._sample(0);
    return this;
  }

  /** Gather the whole body into the point where the head is: it will pour out of that point as the head moves away. */
  tuck() {
    this.trail = [[this.x, this.y]];
    this.pose = 'free';
    this._sample(0);
    return this;
  }

  lookAt(x, y) {
    this._lookAt = x === null || x === undefined ? null : [x, y];
    return this;
  }

  /** Where a rider sits: on its back, a little behind the head. */
  get seat() {
    const b = this.body[6] || { x: this.x, y: this.y, bx: 0, by: -1, tx: -1, ty: 0, w: HALF * this.s };
    const sgn = Math.abs(this._flip) < 0.2 ? 1 : Math.sign(this._flip);
    return { x: b.x + b.bx * sgn * b.w * 0.72, y: b.y + b.by * sgn * b.w * 0.72, rot: Math.atan2(-b.ty, -b.tx) };
  }

  get tail() {
    const b = this.body[N] || this;
    return { x: b.x, y: b.y };
  }

  _near(px, py) {
    if (Math.hypot(px - this.x, py - this.y) < 62 * this.s) return true;
    for (let i = 0; i <= N; i += 2) {
      const b = this.body[i];
      if (b && Math.hypot(px - b.x, py - b.y) < b.w + 22) return true;
    }
    return false;
  }

  // ------------------------------------------------------------ what it does

  /**
   * Swim through the air to a point. o: dur (else by distance and speed), speed (px/s, default 560 * s), wave (px of sideways
   * ripple, default up to 40 * s), waves (how many half ripples), arc (px of one long sideways bow), ease, sound: false for silence.
   */
  async flyTo(scene, x, y, o = {}) {
    const x0 = this.x;
    const y0 = this.y;
    const d = Math.hypot(x - x0, y - y0);
    if (d < 2) return;
    const dur = o.dur ?? Math.max(0.45, d / (o.speed ?? 560 * this.s));
    const nx = -(y - y0) / d;
    const ny = (x - x0) / d;
    const wave = o.wave ?? Math.min(40 * this.s, d * 0.14);
    const waves = o.waves ?? Math.max(1, Math.round(d / (280 * this.s)));
    const arc = o.arc ?? 0;
    this.pose = 'free';
    this.moving = true;
    if (o.sound !== false && d > 320) scene.sfx('whoosh', { x: x0, dur: Math.min(1.8, dur) });
    await scene.run(
      dur,
      (k) => {
        const env = Math.sin(Math.PI * k);
        const off = env * arc + Math.sin(k * Math.PI * waves) * wave * env;
        this.x = x0 + (x - x0) * k + nx * off;
        this.y = y0 + (y - y0) * k + ny * off;
      },
      o.ease ?? ease.io,
    );
    this.moving = false;
  }

  /** One smooth curve from where it is through the given points. o: dur (else by length and speed), speed, ease, sound. */
  async flyPath(scene, pts, o = {}) {
    const P = smooth([[this.x, this.y], ...pts], 8);
    await this._follow(scene, P, o);
  }

  async _follow(scene, P, o = {}) {
    const len = [0];
    for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = len[len.length - 1];
    if (total < 2) return;
    const dur = o.dur ?? Math.max(0.45, total / (o.speed ?? 560 * this.s));
    this.pose = 'free';
    this.moving = true;
    if (o.sound !== false && total > 320) scene.sfx('whoosh', { x: this.x, dur: Math.min(1.8, dur) });
    let j = 1;
    await scene.run(
      dur,
      (k) => {
        const d = k * total;
        if (len[j - 1] > d) j = 1;
        while (j < P.length - 1 && len[j] < d) j++;
        const f = clamp((d - len[j - 1]) / (len[j] - len[j - 1] || 1));
        this.x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f;
        this.y = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f;
      },
      o.ease ?? ease.io,
    );
    this.moving = false;
  }

  /** The path of a coiling: in from the side, round one and three quarter times, narrowing, and the head lifts in the middle. */
  _coilPath(cx, cy) {
    const s = this.s;
    const d = this.dir;
    const pts = [];
    const turns = 1.8;
    const a1 = -Math.PI / 2;
    const a0 = a1 - TAU * turns;
    for (let i = 0; i <= 64; i++) {
      const k = i / 64;
      const a = a0 + (a1 - a0) * k;
      const r = (104 - 58 * k) * s;
      pts.push([cx + d * Math.cos(a) * r, cy + Math.sin(a) * r * 0.42 - k * 26 * s]);
    }
    const top = pts[pts.length - 1];
    pts.push([top[0] + d * 20 * s, top[1] - 8 * s], [top[0] + d * 34 * s, top[1] - 26 * s], [top[0] + d * 40 * s, top[1] - 44 * s]);
    return pts;
  }

  /**
   * Wind into a pile: the pile's middle is where the head was (or o.x, o.y), and the head ends on top, looking the way it faced.
   * With a scene it flies the coil (about 1.5 s); without, it is simply coiled at once (for setting a scene).
   */
  async coil(scene, o = {}) {
    const cx = o.x ?? this.x;
    const cy = o.y ?? this.y;
    const path = this._coilPath(cx, cy);
    if (!scene) {
      const P = smooth(path, 6);
      this.trail = P.reverse().map((p) => [p[0], p[1]]);
      const h = this.trail[0];
      this.x = this._px = h[0];
      this.y = this._py = h[1];
      this._vx = 0;
      this.pose = 'coil';
      this._sample(0);
      return;
    }
    const d0 = this.dir;
    await this.flyTo(scene, path[0][0], path[0][1], { dur: 0.45, wave: 0, sound: false });
    this._lockDir = d0;
    await this._follow(scene, smooth(path, 6), { dur: o.dur ?? 1.5, sound: false });
    this._lockDir = 0;
    this.dir = d0;
    this.pose = 'coil';
  }

  /** Delight: a loop the loop (a wriggle, when somebody is riding), a cry, drops shaken off. */
  async happy(scene) {
    const m = this.mood;
    this.mood = 'happy';
    this.mouth = 1;
    scene.voice('dragon', 'happy', { x: this.x });
    if (this.rider || this.pose === 'coil') {
      this._wig = 1;
      await scene.wait(0.8);
    } else {
      const R = 62 * this.s;
      const x0 = this.x;
      const y0 = this.y;
      const d = this.dir;
      const P = [];
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * TAU;
        P.push([x0 + d * Math.sin(a) * R, y0 - R + Math.cos(a) * R]);
      }
      this._lockDir = d;
      await this._follow(scene, P, { dur: 0.85, sound: false });
      this._lockDir = 0;
      await this.flyTo(scene, x0 + d * 40 * this.s, y0, { dur: 0.3, wave: 0, sound: false });
      this._wig = 0.7;
    }
    const t = this.tail;
    scene.burst('drop', t.x, t.y, { n: 7, spread: 14 * this.s });
    this.mouth = 0;
    await scene.wait(0.25);
    this.mood = m === 'happy' ? 'calm' : m;
  }

  /** It trembles from nose to tail, shrinks back a little, and says no. o: dur (default 1.3). */
  async shiver(scene, o = {}) {
    const dur = o.dur ?? 1.3;
    const m = this.mood;
    this.mood = 'sad';
    scene.voice('dragon', 'sad', { x: this.x });
    scene.sfx('rustle', { x: this.x, dur: dur * 0.8 });
    await scene.run(dur, (k) => {
      this._shiver = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 1;
    });
    this._shiver = 0;
    this.mood = m === 'sad' ? 'calm' : m;
  }

  /** It opens its mouth and says something in its own voice. */
  async say(scene, mood = 'chat') {
    scene.voice('dragon', mood, { x: this.x });
    await scene.tween(this, { mouth: 1 }, 0.1, ease.out);
    await scene.wait(0.22);
    await scene.tween(this, { mouth: 0 }, 0.18, ease.io);
  }

  /** Take Ting on its back. Ting goes where the dragon goes until release(). */
  carry(ting) {
    if (ting.halt) ting.halt();
    this.rider = ting;
    this._riderWas = { z: ting.z, light: ting.light };
    this._seatRider();
    return this;
  }

  /** Let the rider go, where it is. Returns the rider. */
  release() {
    const r = this.rider;
    if (!r) return null;
    this.rider = null;
    r.z = this._riderWas.z;
    r.light = this._riderWas.light;
    r.lean = 0;
    return r;
  }

  _seatRider() {
    const r = this.rider;
    if (!r) return;
    const p = this.seat;
    r.x = p.x;
    r.y = p.y + 9 * r.s;
    let a = p.rot;
    if (this._flip < 0) a = a > 0 ? a - Math.PI : a + Math.PI;
    r.lean = clamp(a, -0.5, 0.5) * 0.6 * (r.dir || 1) * 1;
    r.dir = this.dir;
    r.z = this.depth + 1;
    if (this.light) r.light = true;
  }

  // ------------------------------------------------------------ every frame

  update(dt) {
    this.t += dt;
    const dx = this.x - this._px;
    const dy = this.y - this._py;
    const inv = 1 / Math.max(dt, 1e-4);
    this.speed += (Math.hypot(dx, dy) * inv - this.speed) * Math.min(1, dt * 8);
    this._vx += (dx * inv - this._vx) * Math.min(1, dt * 6);
    this._px = this.x;
    this._py = this.y;
    if (this._lockDir) this.dir = this._lockDir;
    else if (Math.abs(this._vx) > 70 * this.s) this.dir = this._vx > 0 ? 1 : -1;
    this._flip += (this.dir - this._flip) * Math.min(1, dt * 10);
    const idle = this.speed < 20 ? 1 : 0;
    this._idle += (idle - this._idle) * Math.min(1, dt * 3);
    this._paddle += dt * (3 + Math.min(14, this.speed * 0.03));
    this._wig = Math.max(0, this._wig - dt * 1.3);
    // the trail of the head
    const h = this.trail[0];
    if (!h || Math.hypot(this.x - h[0], this.y - h[1]) > 3) this.trail.unshift([this.x, this.y]);
    // eyes
    if (this._blinking > 0) this._blinking -= dt;
    else {
      this._blink -= dt;
      if (this._blink <= 0) {
        this._blinking = 0.12;
        this._blink = 1.4 + Math.random() * 3.6;
      }
    }
    this._sample(dt);
    let lx = 0;
    let ly = 0;
    if (this._lookAt) {
      const wx = this._lookAt[0] - this.x;
      const wy = this._lookAt[1] - this.y;
      const c = Math.cos(-this.angle);
      const sn = Math.sin(-this.angle);
      const qx = wx * c - wy * sn;
      const qy = (wx * sn + wy * c) * (this._flip < 0 ? -1 : 1);
      const d = Math.hypot(qx, qy) || 1;
      const m = Math.min(1, d / 160);
      lx = (qx / d) * m;
      ly = (qy / d) * m;
    } else if (this.speed > 60) lx = 0.7;
    this._look[0] += (lx - this._look[0]) * Math.min(1, dt * 8);
    this._look[1] += (ly - this._look[1]) * Math.min(1, dt * 8);
    this._seatRider();
  }

  /** Lay the body along the trail, then add what the eye sees: the ripple, the idle bob, the shiver. */
  _sample(dt) {
    const s = this.s;
    const L = LEN * s;
    const step = L / N;
    const tr = this.trail;
    const raw = [];
    let j = 0;
    let c0 = 0;
    let ax = this.x;
    let ay = this.y;
    let bx = tr.length ? tr[0][0] : ax;
    let by = tr.length ? tr[0][1] : ay;
    let seg = Math.hypot(bx - ax, by - ay);
    for (let i = 0; i <= N; i++) {
      const d = i * step;
      while (c0 + seg < d && j < tr.length - 1) {
        c0 += seg;
        ax = bx;
        ay = by;
        j++;
        bx = tr[j][0];
        by = tr[j][1];
        seg = Math.hypot(bx - ax, by - ay);
      }
      const f = seg > 0 ? clamp((d - c0) / seg) : 1;
      raw.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
    }
    if (tr.length > j + 4) tr.length = j + 4; // forget the path behind the tail
    // tangents (head toward tail) on the raw line, then the living offsets across it
    const coil = this.pose === 'coil' ? 0.35 : 1;
    const amp = (0.55 + 0.45 * this._idle) * coil;
    const ph = this.t * (2.6 + Math.min(5, this.speed * 0.012));
    const pts = [];
    let ltx = -this.dir;
    let lty = 0;
    for (let i = 0; i <= N; i++) {
      const a = raw[Math.max(0, i - 1)];
      const b = raw[Math.min(N, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const d = Math.hypot(tx, ty);
      if (d > 0.5) {
        tx /= d;
        ty /= d;
        ltx = tx;
        lty = ty;
      } else {
        tx = ltx;
        ty = lty;
      }
      const u = i / N;
      let off = (1.5 + 11 * u) * s * amp * Math.sin(ph - i * 0.52);
      off += this._wig * 9 * s * Math.sin(this.t * 22 - i * 0.9) * (0.3 + u);
      if (this._shiver > 0) off += this._shiver * 3.2 * s * Math.sin(this.t * 68 + i * 1.7);
      const bob = Math.sin(this.t * 1.7) * 4 * s * this._idle * Math.pow(1 - u, 1.5) * coil;
      // a shiver also pulls it together: every part a little toward the middle of itself
      pts.push([raw[i][0] - ty * off, raw[i][1] + tx * off + bob]);
    }
    if (this._shiver > 0) {
      const m = pts[Math.floor(N / 2)];
      for (const p of pts) {
        p[0] += (m[0] - p[0]) * 0.05 * this._shiver;
        p[1] += (m[1] - p[1]) * 0.05 * this._shiver;
      }
    }
    const body = [];
    ltx = -this.dir;
    lty = 0;
    const flip = this._flip;
    for (let i = 0; i <= N; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(N, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const d = Math.hypot(tx, ty);
      if (d > 0.5) {
        tx /= d;
        ty /= d;
        ltx = tx;
        lty = ty;
      } else {
        tx = ltx;
        ty = lty;
      }
      const u = i / N;
      // (bx, by): the unit normal on the side of its back, when flip is +1
      body.push({ x: pts[i][0], y: pts[i][1], tx, ty, bx: -ty, by: tx, w: Math.max(1.2, HALF * s * girth(u)), u, flip });
    }
    this.body = body;
    // the head points along the neck
    const n0 = body[0];
    const n2 = body[2];
    const hx = n0.x - n2.x;
    const hy = n0.y - n2.y;
    if (Math.hypot(hx, hy) > 2 * s) {
      const target = Math.atan2(hy, hx);
      let da = target - this.angle;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      this.angle += da * (dt > 0 ? Math.min(1, dt * 14) : 1);
    }
  }

  // ------------------------------------------------------------ the picture

  draw(ctx) {
    if (this.alpha <= 0.003 || !this.body.length) return;
    const s = this.s;
    const B = this.body;
    const flip = this._flip;
    const af = Math.abs(flip);
    const sgn = flip < 0 ? -1 : 1;
    const t = this.t;
    ctx.save();
    ctx.globalAlpha *= this.alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (this.glow > 0) for (let i = 0; i <= N; i += 3) glow(ctx, B[i].x, B[i].y, (70 + 50 * (1 - B[i].u)) * s, '#d6eef2', 0.16 * this.glow);

    const back = (i, k = 1) => [B[i].x + B[i].bx * sgn * B[i].w * k, B[i].y + B[i].by * sgn * B[i].w * k];
    const lw = Math.max(1.2, 2.3 * s);

    // the far legs, a shade darker
    this._leg(ctx, 6, 1, true);
    this._leg(ctx, 17, 0.9, true);

    // the tail fin: two ember lobes that wag
    {
      const e = B[N];
      const wag = Math.sin(t * 3.1 - 2) * 0.35 + this._wig * Math.sin(t * 22) * 0.5;
      const a = Math.atan2(e.ty, e.tx);
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(a + wag * 0.5);
      ctx.scale(s, s);
      ctx.fillStyle = rgba(PAL.ember, 0.92);
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.6;
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(12, k * 16, 36, k * (13 + wag * 6));
        ctx.quadraticCurveTo(20, k * 3, 8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // the body, in short lengths from the tail forward, so that where it crosses itself the nearer part lies on top
    let pi = PATCHES.length - 1;
    for (let b = N; b > 0; b -= 3) {
      const a = Math.max(0, b - 3);
      // the fringe down its back: small ember flames, swept toward the tail
      for (let i = b; i > a; i--) {
        if (i >= N - 1) continue;
        const p = B[i];
        const hgt = (i < 4 ? 15 + (4 - i) * 3 : 6 + 7 * (1 - p.u)) * s * af * (1 + 0.25 * Math.sin(t * 5 - i));
        const base = back(i, 0.7);
        const hw = (LEN * s) / N / 2 + 1;
        ctx.fillStyle = rgba(mix(PAL.ember, PAL.rouge, p.u), 0.92);
        ctx.beginPath();
        ctx.moveTo(base[0] - p.tx * hw, base[1] - p.ty * hw);
        ctx.lineTo(base[0] + p.bx * sgn * (p.w * 0.3 + hgt) + p.tx * hgt * 0.9, base[1] + p.by * sgn * (p.w * 0.3 + hgt) + p.ty * hgt * 0.9);
        ctx.lineTo(base[0] + p.tx * hw, base[1] + p.ty * hw);
        ctx.closePath();
        ctx.fill();
      }
      // flesh
      ctx.beginPath();
      for (let i = a; i <= b; i++) {
        const q = back(i);
        if (i === a) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      }
      for (let i = b; i >= a; i--) {
        const q = back(i, -1);
        ctx.lineTo(q[0], q[1]);
      }
      ctx.closePath();
      ctx.fillStyle = BODY;
      ctx.fill();
      ctx.strokeStyle = BODY; // close the hairline between one length and the next
      ctx.lineWidth = 1;
      ctx.stroke();
      // the pale belly, the shaded back
      for (const [k0, k1, col] of [
        [-1, -0.3, BELLY],
        [0.42, 1, rgba(BACK, 0.75)],
      ]) {
        ctx.beginPath();
        for (let i = a; i <= b; i++) {
          const q = back(i, k0);
          if (i === a) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        }
        for (let i = b; i >= a; i--) {
          const q = back(i, k1);
          ctx.lineTo(q[0], q[1]);
        }
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      }
      // scales: a row of small arcs
      ctx.strokeStyle = rgba(SCALE, 0.7);
      ctx.lineWidth = Math.max(1, 1.3 * s);
      for (let i = b; i > a; i--) {
        const p = B[i];
        if (p.u > 0.9 || i < 2) continue;
        const c = back(i, 0.1);
        const ang = Math.atan2(p.ty, p.tx);
        ctx.beginPath();
        ctx.arc(c[0], c[1], p.w * 0.42, ang - 1.1, ang + 1.1);
        ctx.stroke();
      }
      // the two edges in ink
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = lw;
      for (const k of [1, -1]) {
        ctx.beginPath();
        for (let i = a; i <= b; i++) {
          const q = back(i, k);
          if (i === a) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        }
        ctx.stroke();
      }
      // a koi patch, once all of it has been laid down
      while (pi >= 0 && a <= PATCHES[pi][0]) {
        const [i0, i1, tone] = PATCHES[pi--];
        ctx.beginPath();
        for (let i = i0; i <= i1; i++) {
          const q = back(i, 0.94);
          if (i === i0) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        }
        for (let i = i1; i >= i0; i--) {
          const q = back(i, 0.94 - 1.25 * Math.sin((Math.PI * (i - i0)) / (i1 - i0)));
          ctx.lineTo(q[0], q[1]);
        }
        ctx.closePath();
        ctx.fillStyle = rgba(mix(PAL.ember, PAL.rouge, tone), 0.88);
        ctx.fill();
      }
      if (a <= 6 && b > 6) this._leg(ctx, 6, 1, false);
      if (a <= 17 && b > 17) this._leg(ctx, 17, 0.9, false);
    }
    this._head(ctx);
    ctx.restore();
  }

  /** A small leg with three toes, hung from the belly at sample i. It paddles when the dragon swims. */
  _leg(ctx, i, k, far) {
    const p = this.body[i];
    if (!p) return;
    const s = this.s * k;
    const sgn = this._flip < 0 ? -1 : 1;
    const af = Math.abs(this._flip);
    const move = clamp(this.speed / 300);
    const sw = Math.sin(this._paddle + i * 0.9 + (far ? 1.6 : 0)) * (0.25 + 0.7 * move);
    // down is away from the back; the leg trails toward the tail, more so at speed
    const dnx = -p.bx * sgn;
    const dny = -p.by * sgn;
    const hx = p.x + dnx * p.w * 0.75 + (far ? -p.tx * 7 * s : 0);
    const hy = p.y + dny * p.w * 0.75 + (far ? -p.ty * 7 * s : 0);
    const a1 = 0.5 + move * 0.5 + sw;
    const kx = hx + (dnx * Math.cos(a1) + p.tx * Math.sin(a1)) * 13 * s * af;
    const ky = hy + (dny * Math.cos(a1) + p.ty * Math.sin(a1)) * 13 * s * af;
    const a2 = a1 - 0.9 + sw * 0.6;
    const fx = kx + (dnx * Math.cos(a2) + p.tx * Math.sin(a2)) * 11 * s * af;
    const fy = ky + (dny * Math.cos(a2) + p.ty * Math.sin(a2)) * 11 * s * af;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 8.5 * s;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.strokeStyle = far ? BACK : BODY;
    ctx.lineWidth = 5 * s;
    ctx.stroke();
    // toes
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8 * s;
    const ta = Math.atan2(fy - ky, fx - kx);
    ctx.beginPath();
    for (const d of [-0.6, 0, 0.6]) {
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ta + d) * 6.5 * s, fy + Math.sin(ta + d) * 6.5 * s);
    }
    ctx.stroke();
  }

  _head(ctx) {
    const s = this.s;
    const t = this.t;
    const h = this.body[0];
    const flip = this._flip;
    const stream = clamp(this.speed / 420);
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(this.angle + (this._shiver > 0 ? Math.sin(t * 64) * 0.05 * this._shiver : 0));
    // its back is up: mirror when it faces left; it rolls through flat as it turns
    ctx.scale(s, s * (Math.abs(flip) < 0.15 ? 0.15 * (flip < 0 ? -1 : 1) : flip));
    // in here +x is forward, -y is the top of its head
    const flame = (x, y, a, len, w, col) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -w);
      ctx.quadraticCurveTo(len * 0.5, -w * 1.1, len, 0);
      ctx.quadraticCurveTo(len * 0.4, w * 0.5, 0, w);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    // the mane, streaming back
    for (const [x, y, a, len] of [
      [-6, -20, 2.75, 30],
      [-12, -8, 3.0, 36],
      [-10, 6, 3.3, 30],
      [-2, 16, 3.6, 22],
    ]) {
      flame(x, y, a + Math.sin(t * 4 + y) * 0.12 - stream * 0.1 * Math.sign(a - Math.PI), len * (1 + stream * 0.25), 7, rgba(mix(PAL.ember, PAL.rouge, (y + 20) / 50), 0.94));
    }
    // antlers: two soft nubs, new this evening
    for (const [x, col, w] of [
      [8, mix(PAL.clay, PAL.ink, 0.25), 0.9],
      [-2, PAL.clay, 1],
    ]) {
      for (const pass of [0, 1]) {
        const o = { w: (pass ? 4.2 : 7.4) * w, color: pass ? col : PAL.ink, alpha: 1, taper: [0, 0.2], tip: [1, 0.7], step: 3, wobble: 0 };
        quickStroke(ctx, [[x + 6, -22], [x - 2, -38], [x - 10, -50]], o);
        quickStroke(ctx, [[x - 1, -37], [x + 9, -46]], { ...o, w: o.w * 0.8 });
      }
    }
    // the far barbel
    const barbel = (x, y, k, col, w) => {
      const pts = [];
      for (let i = 0; i <= 7; i++) {
        const u = i / 7;
        const back = u * u * (46 + stream * 34);
        pts.push([x + 14 * Math.sin(u * 2.2) - back, y + u * (34 - stream * 14) * k + Math.sin(t * 3.4 + u * 4 + k) * 5 * u]);
      }
      quickStroke(ctx, pts, { w, color: col, alpha: 1, taper: [0.05, 0.6], tip: [0.9, 0.1], step: 3, wobble: 0 });
    };
    barbel(58, 6, 0.75, PAL.inkSoft, 2.2);
    // the lower jaw, which drops when it speaks
    const open = this.mouth;
    if (open > 0.02) {
      ctx.fillStyle = PAL.rouge;
      ctx.beginPath();
      ctx.moveTo(22, 8);
      ctx.lineTo(62, 6);
      ctx.lineTo(56, 12 + open * 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.translate(14, 10);
    ctx.rotate(open * 0.42);
    loopPath(ctx, [[-6, -2], [22, 2], [44, -1], [50, 4], [40, 12], [16, 14], [-4, 10]], 4);
    ctx.fillStyle = BELLY;
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
    // the skull: a round brow, a long soft snout
    loopPath(ctx, [[-20, -4], [-14, -22], [8, -30], [34, -27], [52, -17], [70, -13], [77, -3], [71, 9], [48, 12], [20, 14], [-6, 18], [-19, 10]], 4);
    ctx.fillStyle = BODY;
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // shade over the brow, a blush, the nostril
    ctx.save();
    ctx.clip();
    ctx.fillStyle = rgba(BACK, 0.7);
    ctx.beginPath();
    ctx.ellipse(8, -30, 40, 12, 0.1, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(34, 6, 1, 34, 6, 13);
    g.addColorStop(0, rgba(PAL.rouge, 0.5));
    g.addColorStop(1, rgba(PAL.rouge, 0));
    ctx.fillStyle = g;
    ctx.fillRect(18, -8, 32, 28);
    ctx.fillStyle = rgba(PAL.ember, 0.85);
    ctx.beginPath();
    ctx.ellipse(-12, -6, 12, 20, 0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(70, -6, 2.2, 1.5, 0.4, 0, TAU);
    ctx.fill();
    // a small content mouth line when shut
    if (open < 0.3) {
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(72, 7);
      ctx.quadraticCurveTo(56, 12, 44, 9 - (this.mood === 'sad' ? -3 : 3));
      ctx.stroke();
    }
    // the ear fin
    ctx.save();
    ctx.translate(2, 2);
    ctx.rotate(2.5 + Math.sin(t * 5) * 0.14 + stream * 0.3);
    ctx.fillStyle = rgba(PAL.waterPale, 0.95);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12, -12, 26, -6);
    ctx.quadraticCurveTo(20, 2, 24, 8);
    ctx.quadraticCurveTo(10, 8, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // the near barbel, and the face
    barbel(62, 4, 1, PAL.ink, 2.6);
    const eyeOpen = this._blinking > 0 ? 0.12 : 1;
    drawEyes(ctx, 33, -9, { s: 1.5, gap: 19, open: eyeOpen, look: this._look, mood: this.mood });
    ctx.restore();
  }
}

// the dragon as a pictogram
registerIcon('dragon', (c, t = 0) => {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    pts.push([-26 + u * 40, 14 - u * 22 + Math.sin(u * 7 + t * 3) * 7 * (1 - u * 0.5)]);
  }
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const trace = () => {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.stroke();
  };
  c.strokeStyle = PAL.ink;
  c.lineWidth = 12;
  trace();
  c.strokeStyle = BODY;
  c.lineWidth = 7.5;
  trace();
  c.fillStyle = PAL.ember;
  for (const i of [3, 7, 11]) {
    c.beginPath();
    c.arc(pts[i][0], pts[i][1] - 2, 2.6, 0, TAU);
    c.fill();
  }
  // tail fin
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  c.lineTo(pts[0][0] - 8, pts[0][1] - 8);
  c.lineTo(pts[0][0] - 8, pts[0][1] + 7);
  c.closePath();
  c.fill();
  // head
  const h = pts[16];
  c.fillStyle = BODY;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 2.6;
  c.beginPath();
  c.ellipse(h[0] + 6, h[1] - 3, 12, 9, -0.3, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = PAL.ink;
  for (const x of [4, 10]) {
    c.beginPath();
    c.arc(h[0] + x, h[1] - 5, 1.8, 0, TAU);
    c.fill();
  }
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(h[0] + 16, h[1] - 1);
  c.quadraticCurveTo(h[0] + 22, h[1] + 8, h[0] + 12, h[1] + 12);
  c.moveTo(h[0] + 2, h[1] - 11);
  c.lineTo(h[0] - 2, h[1] - 19);
  c.stroke();
});
