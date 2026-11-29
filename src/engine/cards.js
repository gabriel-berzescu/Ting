// The act cards. Between acts the stage is a bare sheet, and the act's character writes itself:
//   起 rise    承 carry on    轉 turn    合 join
// The four stand in a small column at the side, so one can see where in the form we are. A touch hurries it along.

import { W, H } from './scene.js';
import { ease } from './tween.js';
import { drawHanzi, hanziTip } from '../art/hanzi.js';
import { PAL, rgba } from '../art/palette.js';
import { TAU } from '../art/rng.js';

const CHARS = ['起', '承', '轉', '合'];

export class Cards {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.act = 1;
    this.fade = 0; // 0..1 the sheet
    this.write = 0; // 0..1 the character
    this.sealK = 0;
    this._skip = false;
  }

  /** Show the card for an act (1..4). Resolves when it has gone. */
  async show(act) {
    const c = this.game.clock;
    this.act = act;
    this.active = true;
    this._skip = false;
    this.fade = 0;
    this.write = 0;
    this.sealK = 0;
    const audio = this.game.audio;
    audio?.stinger?.('act', { act });
    await c.tween(this, { fade: 1 }, 0.5, ease.out);
    await this._race(c.tween(this, { write: 1 }, [2.4, 2.0, 3.2, 1.8][act - 1] ?? 2.4, ease.lin));
    this.write = 1;
    if (!this._skip) await this._race(c.wait(0.25));
    audio?.sfx?.('seal');
    await c.tween(this, { sealK: 1 }, 0.16, ease.out);
    if (!this._skip) await this._race(c.wait(1.5));
    await c.tween(this, { fade: 0 }, 0.55, ease.io);
    this.active = false;
  }

  _race(p) {
    return Promise.race([p, this.game.clock.until(() => this._skip)]);
  }

  skip() {
    this._skip = true;
  }

  update() {}

  draw(ctx) {
    if (!this.active || this.fade <= 0) return;
    const indigo = this.act === 3;
    ctx.save();
    ctx.globalAlpha = this.fade;
    ctx.drawImage(this.game.paper(indigo ? 'indigo' : 'rice'), 0, 0, W, H);
    const ink = indigo ? PAL.goldPale : PAL.ink;
    const ch = CHARS[this.act - 1];
    const size = 470;
    const x = W / 2 - size / 2 - 30;
    const y = H / 2 - size / 2 - 10;
    drawHanzi(ctx, ch, x, y, size, this.write, { color: ink });
    // the wet tip of the brush
    const tip = hanziTip(ch, x, y, size, this.write);
    if (tip && this.write < 1) {
      const g = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 26);
      g.addColorStop(0, rgba(ink, 0.5));
      g.addColorStop(1, rgba(ink, 0));
      ctx.fillStyle = g;
      ctx.fillRect(tip[0] - 26, tip[1] - 26, 52, 52);
    }
    // the four in a column: where we are in the form
    for (let i = 0; i < 4; i++) {
      const on = i === this.act - 1;
      ctx.globalAlpha = this.fade * (on ? 0.9 : i < this.act - 1 ? 0.42 : 0.16);
      drawHanzi(ctx, CHARS[i], W / 2 + size / 2 + 70, y + 40 + i * 86, 62, on ? this.write : 1, { color: ink });
    }
    // the seal
    if (this.sealK > 0) {
      ctx.globalAlpha = this.fade * Math.min(1, this.sealK * 2);
      const s = 58 * (1.5 - 0.5 * this.sealK);
      const sx = W / 2 + size / 2 + 101;
      const sy = y + 40 + 4 * 86 + 34;
      ctx.translate(sx, sy);
      ctx.rotate(-0.05);
      ctx.fillStyle = PAL.cinnabar;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = PAL.paperLight;
      ctx.lineWidth = s * 0.085;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.27, -0.75, TAU - 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }
}
