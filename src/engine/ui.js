// The little there is of interface: the cursor ring, the mark a touch leaves, and a red seal in the corner that opens
// three wordless buttons (a hint, sound, full screen).

import { PAL, rgba } from '../art/palette.js';
import { W, H } from './scene.js';
import { TAU } from '../art/rng.js';
import { saveState } from './state.js';
import { ease } from './tween.js';

const SEAL = { x: W - 74, y: 74, r: 30 };
const BUTTONS = ['hint', 'sound', 'full', 'home'];

export class UI {
  constructor(game) {
    this.game = game;
    this.open = 0; // 0..1 how far the menu has unrolled
    this.wantOpen = false;
    this.ringR = 9;
    this.hoverK = 0;
    this.marks = [];
    this.t = 0;
  }

  get visible() {
    const sc = this.game.scene;
    return !!sc && sc.def.ui !== false && !sc.f.hideUi && !(this.game.cards && this.game.cards.active);
  }

  buttonPos(i) {
    return { x: SEAL.x, y: SEAL.y + 78 + i * 70, r: 27 };
  }

  /** The mark a touch leaves on the paper. */
  touch(x, y) {
    this.marks.push({ x, y, age: 0 });
  }

  click(x, y) {
    if (!this.visible) return false;
    // a finger is blunter than a pointer, and on a phone the whole stage is small: give touches a wider mark
    const touch = this.game.pointer.touch;
    if (Math.hypot(x - SEAL.x, y - SEAL.y) < (touch ? 84 : SEAL.r + 12)) {
      this.wantOpen = !this.wantOpen;
      this.game.audio?.sfx?.('seal');
      return true;
    }
    if (this.wantOpen) {
      let best = -1;
      let bd = touch ? 60 : 36;
      for (let i = 0; i < BUTTONS.length; i++) {
        const b = this.buttonPos(i);
        const d = Math.hypot(x - b.x, y - b.y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best >= 0) {
        this.act(BUTTONS[best]);
        return true;
      }
      this.wantOpen = false;
    }
    return false;
  }

  act(name) {
    const g = this.game;
    g.audio?.sfx?.('tick');
    if (name === 'hint') {
      this.wantOpen = false;
      g.scene?.hint();
    } else if (name === 'sound') this.toggleSound();
    else if (name === 'full') this.fullscreen();
    else if (name === 'home') {
      this.wantOpen = false;
      if (g.scene && g.scene.id !== 'title') g.goto('title');
    }
  }

  toggleSound() {
    const g = this.game;
    g.state.sound = !g.state.sound;
    g.audio?.setMuted?.(!g.state.sound);
    if (!g.debug) saveState(g.state);
  }

  fullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch {
      /* not allowed here */
    }
  }

  update(dt) {
    this.t += dt;
    this.open += ((this.wantOpen ? 1 : 0) - this.open) * Math.min(1, dt * 12);
    for (const m of this.marks) m.age += dt;
    this.marks = this.marks.filter((m) => m.age < 0.6);
    // does the pointer rest on something that answers?
    const g = this.game;
    const p = g.pointer;
    let over = false;
    if (p.seen && g.scene && !g.scene.busy && !g._switching) {
      over = !!g.scene.topAt(p.x, p.y) || (this.visible && Math.hypot(p.x - SEAL.x, p.y - SEAL.y) < SEAL.r + 12);
      if (!over && this.wantOpen) for (let i = 0; i < BUTTONS.length; i++) if (Math.hypot(p.x - this.buttonPos(i).x, p.y - this.buttonPos(i).y) < 35) over = true;
    }
    this.hoverK += ((over ? 1 : 0) - this.hoverK) * Math.min(1, dt * 14);
  }

  draw(ctx) {
    const g = this.game;
    const sc = g.scene;
    const night = sc && sc.def.paper === 'indigo';
    ctx.save();
    if (this.visible) {
      // the buttons unroll below the seal
      for (let i = BUTTONS.length - 1; i >= 0; i--) {
        const k = Math.max(0, Math.min(1, this.open * (1 + i * 0.25) - i * 0.25 * this.open));
        if (k < 0.02) continue;
        const b = this.buttonPos(i);
        const y = SEAL.y + (b.y - SEAL.y) * ease.out(k);
        ctx.globalAlpha = k;
        ctx.fillStyle = PAL.ink;
        ctx.beginPath();
        ctx.arc(b.x, y, b.r + 2.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = PAL.paperLight;
        ctx.beginPath();
        ctx.arc(b.x, y, b.r, 0, TAU);
        ctx.fill();
        this._glyph(ctx, BUTTONS[i], b.x, y);
      }
      ctx.globalAlpha = 1;
      // the seal: cinnabar, with an open ring cut into it
      ctx.save();
      ctx.translate(SEAL.x, SEAL.y);
      ctx.rotate(-0.04);
      ctx.fillStyle = rgba(PAL.cinnabar, 0.92);
      const r = SEAL.r;
      ctx.beginPath();
      ctx.moveTo(-r + 6, -r);
      ctx.lineTo(r - 5, -r + 1);
      ctx.quadraticCurveTo(r + 1, -r + 1, r, -r + 7);
      ctx.lineTo(r - 1, r - 6);
      ctx.quadraticCurveTo(r - 1, r, r - 7, r);
      ctx.lineTo(-r + 5, r - 1);
      ctx.quadraticCurveTo(-r, r - 1, -r, r - 7);
      ctx.lineTo(-r + 1, -r + 6);
      ctx.quadraticCurveTo(-r + 1, -r, -r + 6, -r);
      ctx.fill();
      ctx.strokeStyle = PAL.paperLight;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, -0.75, TAU - 1.45);
      ctx.stroke();
      ctx.restore();
    }
    // marks of touches
    for (const m of this.marks) {
      const k = m.age / 0.6;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = night ? PAL.goldPale : PAL.gold;
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 10 + 34 * ease.out(k), 0, TAU);
      ctx.stroke();
    }
    // the cursor: a small ring that opens over anything that will answer
    const p = g.pointer;
    const mode = sc ? sc.def.cursor || 'ring' : 'ring';
    if (p.seen && !p.touch && mode !== 'none' && !g.params.has('nocursor')) {
      const busy = sc && (sc.busy || g._switching);
      const r = (mode === 'halo' ? 16 : 8) + this.hoverK * 9 + (p.down ? -3 : 0) + Math.sin(this.t * 3) * this.hoverK * 1.2;
      // once the Circle has opened, so has its attention: the ring has a gap, like a chipped rim
      const open = sc && (sc.def.act === 4 || sc.def.cursor === 'open' || sc.f.cursorOpen);
      const a0 = open ? 0.95 : 0;
      const a1 = open ? 0.95 + TAU - 0.75 : TAU;
      ctx.globalAlpha = busy ? 0.35 : 0.95;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(night ? PAL.nightDeep : PAL.ink, 0.28);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, a0, a1);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = PAL.white;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, a0, a1);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 1.8, a0, a1);
      ctx.stroke();
    }
    ctx.restore();
  }

  _glyph(ctx, name, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = PAL.ink;
    ctx.fillStyle = PAL.ink;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (name === 'hint') {
      // a thought: a small cloud and two dots
      ctx.beginPath();
      ctx.arc(-5, -4, 7, 0, TAU);
      ctx.arc(5, -5, 8, 0, TAU);
      ctx.arc(0, 1, 7, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = PAL.paperLight;
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(-9, 11, 2.6, 0, TAU);
      ctx.arc(-14, 16, 1.6, 0, TAU);
      ctx.fill();
    } else if (name === 'sound') {
      // a small bell; struck through when silent
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.quadraticCurveTo(-9, -12, 0, -12);
      ctx.quadraticCurveTo(9, -12, 10, 8);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 12, 2.6, 0, TAU);
      ctx.fill();
      if (!this.game.state.sound) {
        ctx.strokeStyle = PAL.cinnabar;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-13, -13);
        ctx.lineTo(13, 13);
        ctx.stroke();
      }
    } else if (name === 'full') {
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * 12, sy * 5);
        ctx.lineTo(sx * 12, sy * 12);
        ctx.lineTo(sx * 5, sy * 12);
        ctx.stroke();
      }
    } else if (name === 'home') {
      // a rolled scroll: back to the beginning
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(9, -8);
      ctx.moveTo(-11, 8);
      ctx.lineTo(9, 8);
      ctx.moveTo(-11, -8);
      ctx.lineTo(-11, 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(10, 0, 3.4, 8, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
