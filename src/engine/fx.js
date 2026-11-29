// Small passing effects, each an Actor that removes itself: rings, tone puffs, steam, sparks, drops, dust, leaves.
// Scenes call them through the Scene: s.ripple(x, y), s.puff(x, y, 'zhi'), s.burst('steam', x, y, { n: 6 }).

import { Actor } from './actor.js';
import { PAL, TONES, rgba } from '../art/palette.js';
import { TAU } from '../art/rng.js';

/** A ring that grows and fades: the mark of a touch, or of a sound. */
export class Ripple extends Actor {
  constructor(o = {}) {
    super({ r0: 8, r1: 60, dur: 0.7, color: PAL.gold, width: 3, squash: 1, age: 0, z: 9000, ...o });
  }
  update(dt) {
    this.age += dt;
    if (this.age >= this.dur) this.dead = true;
  }
  draw(ctx) {
    const k = Math.min(1, this.age / this.dur);
    const e = 1 - (1 - k) * (1 - k);
    const r = this.r0 + (this.r1 - this.r0) * e;
    ctx.save();
    ctx.globalAlpha *= (1 - k) * (this.alpha ?? 1);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.width * (1 - k * 0.6);
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, r, r * this.squash, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * A tone you can see: a soft round puff of the tone's colour that floats up and fades.
 * tone: 'gong' | 'shang' | 'jue' | 'zhi' | 'yu', or any colour string. `dead: true` in opts draws a grey, sagging puff (a mute thing).
 */
export class Puff extends Actor {
  constructor(o = {}) {
    super({ r: 22, dur: 1.5, rise: 90, age: 0, z: 9100, sway: Math.random() * TAU, ...o });
    const tone = TONES[this.tone];
    this.color = this.dull ? PAL.inkMist : tone ? tone.color : this.tone || PAL.inkPale;
    this.rim = this.tone === 'shang' || this.dull;
  }
  update(dt) {
    this.age += dt;
    if (this.age >= this.dur) this.dead = true;
  }
  draw(ctx) {
    const k = Math.min(1, this.age / this.dur);
    const pop = k < 0.12 ? k / 0.12 : 1;
    const y = this.y - (this.dull ? -this.rise * 0.3 * k : this.rise * (1 - (1 - k) * (1 - k)));
    const x = this.x + Math.sin(this.sway + k * 5) * 8 * k;
    const r = this.r * (0.5 + 0.5 * pop) * (1 + k * 0.5);
    ctx.save();
    ctx.globalAlpha *= (1 - k * k) * 0.85;
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, rgba(this.color, 0.95));
    g.addColorStop(0.7, rgba(this.color, 0.75));
    g.addColorStop(1, rgba(this.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (this.rim) {
      ctx.strokeStyle = rgba(PAL.inkSoft, 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}

const KINDS = {
  steam: { color: '#8f9aa0', a: 0.3, size: [10, 22], vy: [-70, -35], vx: [-10, 10], life: [1.2, 2.2], grow: 1.6, grav: -8, drag: 0.6, soft: true },
  smoke: { color: PAL.inkSoft, a: 0.3, size: [8, 18], vy: [-60, -30], vx: [-8, 8], life: [1.4, 2.6], grow: 1.8, grav: -6, drag: 0.5, soft: true },
  spark: { color: PAL.ember, a: 1, size: [1.5, 3.5], vy: [-220, -80], vx: [-90, 90], life: [0.4, 0.9], grow: 0, grav: 420, drag: 0.4 },
  drop: { color: PAL.water, a: 0.9, size: [2.5, 5], vy: [-260, -120], vx: [-110, 110], life: [0.5, 0.9], grow: 0, grav: 900, drag: 0.1 },
  dust: { color: PAL.clay, a: 0.5, size: [4, 10], vy: [-50, -10], vx: [-70, 70], life: [0.6, 1.2], grow: 1.2, grav: -10, drag: 1.5, soft: true },
  ink: { color: PAL.ink, a: 0.8, size: [1.5, 4], vy: [-200, -60], vx: [-140, 140], life: [0.5, 1.0], grow: 0, grav: 600, drag: 0.3 },
  glint: { color: PAL.white, a: 1, size: [1.5, 3], vy: [-60, 60], vx: [-60, 60], life: [0.4, 0.9], grow: 0, grav: 0, drag: 1.2, star: true },
  gold: { color: PAL.gold, a: 1, size: [1.5, 3.5], vy: [-80, 40], vx: [-70, 70], life: [0.6, 1.4], grow: 0, grav: 30, drag: 1.0, star: true },
  spore: { color: PAL.goldPale, a: 0.8, size: [1.2, 2.6], vy: [-50, -15], vx: [-25, 25], life: [1.5, 3.0], grow: 0, grav: -4, drag: 0.8 },
  leaf: { color: PAL.bambooGreen, a: 0.9, size: [5, 9], vy: [20, 60], vx: [-40, 40], life: [2.0, 3.5], grow: 0, grav: 30, drag: 0.8, leaf: true },
  petal: { color: PAL.rouge, a: 0.85, size: [3, 6], vy: [15, 45], vx: [-35, 35], life: [2.5, 4.0], grow: 0, grav: 20, drag: 0.9, leaf: true },
};

/**
 * A handful of particles. kind: steam | smoke | spark | drop | dust | ink | glint | gold | spore | leaf | petal.
 * opts: n (how many), spread (px around x, y), color, dir (adds to velocity: [vx, vy]), scale (size multiplier), light (glows at night)
 */
export class Burst extends Actor {
  constructor(kind, x, y, o = {}) {
    super({ x, y, z: o.z ?? 8800, light: o.light ?? false });
    const K = { ...(KINDS[kind] || KINDS.dust), ...o };
    this.K = K;
    const n = o.n ?? 8;
    const sp = o.spread ?? 6;
    const dir = o.dir ?? [0, 0];
    const sc = o.scale ?? 1;
    const rnd = (a, b) => a + Math.random() * (b - a);
    this.parts = [];
    for (let i = 0; i < n; i++) {
      this.parts.push({
        x: x + rnd(-sp, sp),
        y: y + rnd(-sp, sp),
        vx: rnd(K.vx[0], K.vx[1]) + dir[0],
        vy: rnd(K.vy[0], K.vy[1]) + dir[1],
        life: rnd(K.life[0], K.life[1]),
        age: -(o.stagger ?? 0) * Math.random(),
        size: rnd(K.size[0], K.size[1]) * sc,
        rot: rnd(0, TAU),
        spin: rnd(-4, 4),
      });
    }
  }
  update(dt) {
    let alive = 0;
    const K = this.K;
    for (const p of this.parts) {
      p.age += dt;
      if (p.age < 0) {
        alive++;
        continue;
      }
      if (p.age >= p.life) continue;
      alive++;
      p.vy += K.grav * dt;
      const d = Math.max(0, 1 - K.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (K.leaf) p.vx += Math.sin(p.age * 3 + p.rot) * 40 * dt;
    }
    if (!alive) this.dead = true;
  }
  draw(ctx) {
    const K = this.K;
    ctx.save();
    for (const p of this.parts) {
      if (p.age < 0 || p.age >= p.life) continue;
      const k = p.age / p.life;
      const size = p.size * (1 + K.grow * k);
      const a = K.a * (K.soft ? Math.sin(Math.PI * Math.min(1, k * 1.15)) : 1 - k * k);
      if (K.soft) {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
        g.addColorStop(0, rgba(K.color, a));
        g.addColorStop(1, rgba(K.color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(p.x - size, p.y - size, size * 2, size * 2);
      } else if (K.leaf) {
        ctx.globalAlpha = a;
        ctx.fillStyle = K.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, size, size * 0.38 * Math.abs(Math.cos(p.rot * 1.3)) + 0.6, p.rot, 0, TAU);
        ctx.fill();
      } else if (K.star) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = K.color;
        ctx.lineWidth = 1.4;
        const s = size * (1 + Math.sin(k * 20) * 0.3) * 2;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y);
        ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = K.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/** Register your own particle kind: registerBurst('pollen', { color, a, size, vy, vx, life, grow, grav, drag, soft|leaf|star }). */
export function registerBurst(name, def) {
  KINDS[name] = def;
}
