// The Circle after it has opened (act four): no longer ruled, a single brushed ring with a gap, like the rim of a chipped bowl
// seen from above. The gap is at the lower right, where the bowl's chip is. It hangs where the perfect disc hung, and it glows (it is drawn after the scene's tint).
//
//   s.add(new Enso({ x: 1290, y: 168, r: 44 }));
//
// `pulse(k)` makes it brighten for a moment (when it sings, when it is greeted).

import { Sprite } from '../engine/actor.js';
import { PAL, rgba } from '../art/palette.js';
import { stroke, glow } from '../art/brush.js';
import { TAU } from '../art/rng.js';

export class Enso extends Sprite {
  constructor(o = {}) {
    const r = o.r ?? 44;
    const size = Math.ceil(r * 2.8);
    super({
      name: 'enso',
      z: 2,
      light: true,
      w: size,
      h: size,
      ax: 0.5,
      ay: 0.5,
      hit: { r: r * 1.25 },
      ...o,
      paint(g, w, h) {
        const c = w / 2;
        // the ring: one stroke, begun heavy at the lower left, running dry as it comes round, stopping short
        const pts = [];
        const a0 = 0.95; // just past the gap, lower right
        const a1 = a0 + TAU - 0.62;
        for (let a = a0; a <= a1; a += 0.14) {
          const k = (a - a0) / (a1 - a0);
          pts.push([c + Math.cos(a) * r * (1 + 0.02 * Math.sin(a * 3)), c + Math.sin(a) * r * (1 - 0.015 * k), 1 - 0.45 * k]);
        }
        stroke(g, pts, { w: r * 0.24, color: PAL.white, alpha: 0.98, dry: 0.42, taper: [0.03, 0.22], tip: [0.85, 0.15], seed: o.seed ?? 7, grain: 0.2, core: 0 });
      },
    });
    this.r = r;
    this.glowK = o.glow ?? 1;
    this._pulse = 0;
  }

  pulse(k = 1) {
    this._pulse = Math.max(this._pulse, k);
  }

  update(dt) {
    if (this._pulse > 0) this._pulse = Math.max(0, this._pulse - dt * 0.8);
  }

  drawUnder(ctx, scene) {
    const c = this.w / 2;
    const breathe = 0.85 + 0.15 * Math.sin((scene ? scene.t : 0) * 0.7);
    glow(ctx, c, c, this.r * (2.6 + this._pulse * 1.4), PAL.goldPale, (0.22 + 0.4 * this._pulse) * this.glowK * breathe);
    // the faintest fill: the sky seen through it is a little lighter
    ctx.fillStyle = rgba(PAL.white, 0.1 + 0.2 * this._pulse);
    ctx.beginPath();
    ctx.arc(c, c, this.r * 0.92, 0, TAU);
    ctx.fill();
  }
}
