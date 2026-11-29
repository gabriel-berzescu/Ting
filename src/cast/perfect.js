// Perfect things: what the Circle once made flawless. Ruled, pale, smooth and silent.
// They are the only things besides the Circle drawn with exact geometry, and they never have eyes.
//
//   const p = s.add(new PerfectThing({ name: 'sphere', x, y, tone: 'yu', top: 80, hit: { r: 44, y: -40 },
//     shape(ctx) { sphere(ctx, 0, -40, 40); } }));
//
// Touched, it gives its pure tone and a dull grey puff, and a hairline of light runs round it. Nothing else.
// `tone` is the tone it had when it was alive; act four shows it as a ghost (p.ghost(s)) and wakes the thing with it.
// What it turns back into is up to the scene: remove it and reveal a Spirit.

import { Actor } from '../engine/actor.js';
import { rgba } from '../art/palette.js';
import { TAU } from '../art/rng.js';

export const PERFECT = {
  fill: '#f7f4ec',
  shade: '#dde2e6',
  line: '#98a1ab',
  lineW: 1.5,
};

/** Set fill and stroke for ruled, perfect drawing. */
export function perfectPen(ctx) {
  ctx.fillStyle = PERFECT.fill;
  ctx.strokeStyle = PERFECT.line;
  ctx.lineWidth = PERFECT.lineW;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';
}

/** A perfect sphere: flat pale disc, hairline, one exact crescent of shade. */
export function sphere(ctx, x, y, r) {
  perfectPen(ctx);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PERFECT.shade;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(x + r * 0.28, y - r * 0.28, r * 1.02, 0, TAU, true);
  ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
}

/** A perfect cone standing on (x, y): half-width w, height h. */
export function cone(ctx, x, y, w, h) {
  perfectPen(ctx);
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PERFECT.shade;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x - w * 0.25, y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.stroke();
}

/** A perfect upright slab or post: left edge x, foot y, width w, height h. */
export function slab(ctx, x, y, w, h) {
  perfectPen(ctx);
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = PERFECT.shade;
  ctx.fillRect(x, y - h, w * 0.28, h);
  ctx.strokeRect(x, y - h, w, h);
}

export class PerfectThing extends Actor {
  /**
   *   shape(ctx, thing)   draw with exact geometry, origin at (x, y). Use sphere / cone / slab / perfectPen.
   *   tone                'gong' | 'shang' | 'jue' | 'zhi' | 'yu': its lost voice
   *   top                 how far above (x, y) its top is, for where the puff appears (default 60)
   */
  constructor(o = {}) {
    super({ cursor: 'poke', top: 60, ...o });
    this.pulse = 0;
    if (!this.onClick) this.onClick = (s) => this.touch(s);
  }

  touch(s) {
    this.pulse = 1;
    s.sfx('pure', { tone: this.tone, x: this.x });
    s.puff(this.x, this.y - this.top, null, { dull: true });
  }

  /** Show the ghost of the tone it once had (act four): a faint puff of colour that hangs a moment. */
  ghost(s) {
    this.pulse = 0.6;
    return s.puff(this.x, this.y - this.top - 20, this.tone, { dur: 2.2, rise: 30, r: 26 });
  }

  update(dt) {
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 1.4);
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha *= this.alpha;
    ctx.translate(this.x, this.y);
    if (this.rot) ctx.rotate(this.rot);
    this.shape(ctx, this);
    if (this.pulse > 0.01) {
      // a hairline of light, exact as everything else about it
      ctx.strokeStyle = rgba('#ffffff', this.pulse);
      ctx.lineWidth = 2.5;
      ctx.shadowColor = rgba('#fff6d8', this.pulse);
      ctx.shadowBlur = 14;
      const h = this.hit;
      ctx.beginPath();
      if (h && h.r !== undefined) ctx.arc(h.x || 0, h.y || 0, h.r + 4, 0, TAU);
      else if (h && h.w !== undefined) ctx.rect((h.x || 0) - h.w * (h.ax ?? 0.5) - 3, (h.y || 0) - h.h * (h.ay ?? 0.5) - 3, h.w + 6, h.h + 6);
      else ctx.arc(0, -this.top / 2, this.top / 2 + 6, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
