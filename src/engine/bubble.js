// Thought bubbles: a cloud above somebody's head with one or more pictograms in it.

import { Actor } from './actor.js';
import { getIcon } from './icons.js';
import { PAL } from '../art/palette.js';
import { ease } from './tween.js';
import { TAU } from '../art/rng.js';

const GRAMMAR = { arrow: 0.62, plus: 0.5, eq: 0.5, q: 0.62 };

export class Bubble extends Actor {
  /**
   * new Bubble(anchor, icons, opts)        (use scene.think(anchor, icons, opts))
   *
   *   anchor   an actor (the bubble follows it) or { x, y }
   *   icons    ['cup', 'arrow', 'circle'], see icons.js
   *   opts     dur    seconds it stays (default 1.6 + 0.7 per icon)
   *            up     how far above the anchor (default: the anchor's height + 40, or 150)
   *            size   icon size in px (default 64)
   *            seq    true: the icons appear one after another (default true when there are 3 or more)
   *            side   -1 | 1: lean the bubble to the left or right of the anchor
   */
  constructor(anchor, icons, o = {}) {
    super({ z: 20000, ui: true });
    this.anchor = anchor;
    this.icons = icons.map((n) => ({ name: n, fn: n === 'no' ? null : getIcon(n) }));
    this.size = o.size ?? 64;
    this.dur = o.dur ?? 1.6 + 0.7 * icons.length;
    this.up = o.up ?? (anchor.bubbleUp ?? (anchor.h ? anchor.h * (anchor.ay ?? 1) + 50 : 150));
    this.side = o.side ?? 0;
    this.seq = o.seq ?? icons.length >= 3;
    this.age = 0;
    this.done = new Promise((res) => (this._res = res));
    // layout
    let w = 0;
    this.slots = [];
    for (const ic of this.icons) {
      if (ic.name === 'no') {
        this.slots.push(null);
        continue;
      }
      const k = GRAMMAR[ic.name] ?? 1;
      this.slots.push({ x: w + (this.size * k) / 2, k });
      w += this.size * k + 10;
    }
    this.w = w - 10 + 56;
    this.hgt = this.size + 44;
    for (const s of this.slots) if (s) s.x -= (w - 10) / 2;
  }

  dismiss() {
    if (this.age < this.dur - 0.25) this.age = this.dur - 0.25;
  }

  update(dt) {
    this.age += dt;
    if (this.age >= this.dur && !this.dead) {
      this.dead = true;
      this._res();
    }
  }

  draw(ctx, scene) {
    const a = this.anchor;
    const k = this.age;
    const inK = ease.back(Math.min(1, k / 0.28));
    const outK = Math.max(0, Math.min(1, (this.dur - k) / 0.25));
    const sc = inK * (0.6 + 0.4 * outK);
    let cx = a.x + this.side * (this.w * 0.35 + 30);
    let cy = a.y - this.up * (typeof a.s === 'number' ? a.s : 1) - this.hgt / 2;
    const cam = scene ? scene.cam : { x: 0, y: 0 };
    cx = Math.max(cam.x + this.w / 2 + 20, Math.min(cam.x + 1920 - this.w / 2 - 20, cx));
    cy = Math.max(cam.y + this.hgt / 2 + 20, cy);
    const bob = Math.sin(k * 2.2) * 3;
    ctx.save();
    ctx.globalAlpha *= outK;
    // the trail of small circles down to the thinker
    const tx = a.x + (cx - a.x) * 0.2;
    const ty = a.y - this.up * (typeof a.s === 'number' ? a.s : 1) + 34;
    for (const [f, r] of [[0.0, 5], [0.45, 8]]) {
      const x = tx + (cx - tx) * f;
      const y = ty + (cy + this.hgt / 2 - 6 - ty) * f + bob * f;
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(x, y, (r + 2.2) * inK, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.paperLight;
      ctx.beginPath();
      ctx.arc(x, y, r * inK, 0, TAU);
      ctx.fill();
    }
    ctx.translate(cx, cy + bob);
    ctx.scale(sc, sc);
    // the cloud: lumps along a rounded box, ink first, paper over it
    const hw = this.w / 2 - 22;
    const hh = this.hgt / 2 - 22;
    const lumps = [];
    const nx = Math.max(2, Math.round(this.w / 62));
    for (let i = 0; i <= nx; i++) {
      const x = -hw + (2 * hw * i) / nx;
      lumps.push([x, -hh, 26 + ((i * 7) % 3) * 3], [x, hh, 25 + ((i * 5) % 3) * 3]);
    }
    lumps.push([-hw - 6, 0, 26], [hw + 6, 0, 27]);
    for (const pass of [0, 1]) {
      ctx.fillStyle = pass ? PAL.paperLight : PAL.ink;
      for (const [x, y, r] of lumps) {
        ctx.beginPath();
        ctx.arc(x, y, r + (pass ? 0 : 2.6), 0, TAU);
        ctx.fill();
      }
      ctx.fillRect(-hw - (pass ? 0 : 2.6), -hh - (pass ? 0 : 2.6), (hw + (pass ? 0 : 2.6)) * 2, (hh + (pass ? 0 : 2.6)) * 2);
    }
    // the icons
    let shown = 0;
    for (let i = 0; i < this.icons.length; i++) {
      const ic = this.icons[i];
      const start = this.seq ? 0.25 + shown * 0.4 : 0.1;
      const p = Math.min(1, Math.max(0, (k - start) / 0.22));
      if (ic.name === 'no') {
        // a red cross over the icon before
        const s = this.slots[i - 1];
        if (!s || p <= 0) continue;
        ctx.save();
        ctx.strokeStyle = PAL.cinnabar;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        const r = this.size * 0.36;
        ctx.globalAlpha *= p;
        ctx.beginPath();
        ctx.moveTo(s.x - r, -r);
        ctx.lineTo(s.x + r, r);
        ctx.moveTo(s.x + r, -r);
        ctx.lineTo(s.x - r, r);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      shown++;
      if (p <= 0) continue;
      const s = this.slots[i];
      ctx.save();
      ctx.translate(s.x, 0);
      const z = (this.size / 64) * ease.back(p) * (GRAMMAR[ic.name] ? 0.7 : 1);
      ctx.scale(z, z);
      ic.fn(ctx, k);
      ctx.restore();
    }
    ctx.restore();
  }
}
