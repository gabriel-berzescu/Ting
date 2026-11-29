// Listening: how the Circle wakes a perfected thing. Press on the thing; a staff of five lines appears above it, with the
// thing's lost tone glowing on its own line; slide up or down until our ring sits on that line, rest there a moment, and
// the thing comes back to life. (Gong is the lowest line, yu the highest.) Used in the tray, the opening and the descent.
//
//   const tuner = new Tuner(s, {
//     find: (x, y) => thing or null,          // the perfect thing under a point, if any
//     onWake: (thing) => { ... },             // it has been sung awake: un-perfect it
//     tone: (thing) => 'gong' | ... ,         // default thing.tone
//     top: (thing) => px above thing.y,       // default thing.top ?? 60: where its top is (the staff floats above that)
//     perfect: (thing) => bool,               // default !thing.alive: does it still need waking?
//   });
//
// Wire it into the scene object:
//   onHoldStart(s, x, y) { tuner.begin(x, y); },   onHoldEnd() { tuner.end(); },
//   onDrag(s) { if (!tuner.active) tuner.begin(s.game.pointer.downX, s.game.pointer.downY); },   onDragEnd() { tuner.end(); },
//   update(s, dt) { tuner.update(dt); },   drawFront(ctx, s) { tuner.draw(ctx); }
// tuner.nudge(thing, seconds) shows how, for a moment: the staff, the ghost tone, a ring sliding and a small double arrow.
// For the solver: await tuner.solve(thing) performs the gesture as a player would.

import { PAL, TONES, TONE_ORDER, rgba } from '../art/palette.js';
import { glow } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';

const STEP = 34; // px of pointer travel per line
const REST = 0.85; // seconds on the right line before the thing wakes

/** A tone's colour as light (yu is blue-black on paper; as light it is a pale blue). */
export function toneLight(tone) {
  return tone === 'yu' ? '#7fa0c8' : TONES[tone] ? TONES[tone].color : PAL.goldPale;
}

export class Tuner {
  constructor(s, o = {}) {
    this.s = s;
    this.find = o.find;
    this.onWake = o.onWake || (() => {});
    this.toneOf = o.tone || ((t) => t.tone);
    this.topOf = o.top || ((t) => t.top ?? 60);
    this.isPerfect = o.perfect || ((t) => !t.alive);
    this.cur = null; // { thing, y0, i, hold }
    this.demo = null; // { thing, t }
  }

  get active() {
    return !!this.cur;
  }

  /** Where line i of the staff is drawn for a thing (i: 0 gong .. 4 yu). */
  lineY(thing, i) {
    return thing.y - this.topOf(thing) - 70 - (i - 2) * 30;
  }

  /** (x, y) is a point of the screen, as the pointer gives it. */
  begin(x, y) {
    const th = this.find(x + this.s.cam.x, y + this.s.cam.y);
    if (!th || !this.isPerfect(th)) return false;
    this.demo = null;
    this.cur = { thing: th, y0: y, i: -1, hold: 0 };
    return true;
  }

  end() {
    this.cur = null;
  }

  nudge(thing, sec = 2.6) {
    if (thing && this.isPerfect(thing)) this.demo = { thing, t: sec };
  }

  update(dt) {
    const s = this.s;
    const p = s.game.pointer;
    if (this.demo) {
      this.demo.t -= dt;
      if (this.demo.t <= 0 || !this.isPerfect(this.demo.thing)) this.demo = null;
    }
    const c = this.cur;
    if (!c) return;
    if (!p.down || !this.isPerfect(c.thing)) {
      this.cur = null;
      return;
    }
    const i = clamp(2 + Math.round((c.y0 - p.y) / STEP), 0, 4);
    if (i !== c.i) {
      c.i = i;
      c.hold = 0;
      s.sfx('pure', { tone: TONE_ORDER[i], x: c.thing.x });
    }
    const tone = this.toneOf(c.thing);
    if (i === TONE_ORDER.indexOf(tone)) {
      if (c.hold === 0) s.note('bowl', tone, { x: c.thing.x });
      c.hold += dt;
      if (c.hold > REST) {
        const th = c.thing;
        this.cur = null;
        this.onWake(th);
      }
    } else c.hold = 0;
  }

  draw(ctx) {
    const s = this.s;
    const t = s.t;
    const c = this.cur || (this.demo ? { thing: this.demo.thing, i: 2, hold: 0, demo: true } : null);
    if (!c || !this.isPerfect(c.thing)) return;
    const th = c.thing;
    const tone = this.toneOf(th);
    const want = TONE_ORDER.indexOf(tone);
    const col = toneLight(tone);
    ctx.save();
    ctx.translate(-s.cam.x, -s.cam.y);
    for (let i = 0; i < 5; i++) {
      const y = this.lineY(th, i);
      ctx.strokeStyle = i === want ? rgba(col, 0.9) : rgba(PAL.goldPale, 0.4);
      ctx.lineWidth = i === want ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(th.x - 120, y);
      ctx.lineTo(th.x + 120, y);
      ctx.stroke();
    }
    // the ghost of its tone
    const gy = this.lineY(th, want);
    glow(ctx, th.x + 70, gy, 34, col, 0.6 * (0.7 + 0.3 * Math.sin(t * 5)));
    ctx.fillStyle = rgba(col, 0.9);
    ctx.beginPath();
    ctx.arc(th.x + 70, gy, 9, 0, TAU);
    ctx.fill();
    // our voice: a ring, like the cursor it is, on the line the pointer has reached
    const i = c.demo ? clamp(2 + Math.round(Math.sin(t * 1.6) * 2.4), 0, 4) : Math.max(0, c.i);
    const ry = this.lineY(th, i);
    const on = i === want;
    const rx = th.x - 70 + (on && !c.demo ? clamp(c.hold / REST) * 140 : 0);
    ctx.strokeStyle = rgba(PAL.white, c.demo ? 0.5 : 0.95);
    ctx.lineWidth = 3;
    ctx.beginPath();
    // A whole ring until the Circle has opened; after that it has the cursor's gap, at the lower right.
    // (It used to be drawn with a gap on the right from the start, and read as the letter C.)
    const opened = s.def.act === 4 || s.f.cursorOpen;
    ctx.arc(rx, ry, 12 + (on ? Math.sin(t * 30) * 1.5 : 0), opened ? 0.95 : 0, opened ? 0.95 + TAU - 0.75 : TAU);
    ctx.stroke();
    if (c.demo) {
      // a small double arrow: slide
      const y0 = this.lineY(th, 4);
      const y1 = this.lineY(th, 0);
      ctx.strokeStyle = rgba(PAL.goldPale, 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(th.x - 104, y0 + 4);
      ctx.lineTo(th.x - 104, y1 - 4);
      ctx.moveTo(th.x - 110, y0 + 12);
      ctx.lineTo(th.x - 104, y0 + 2);
      ctx.lineTo(th.x - 98, y0 + 12);
      ctx.moveTo(th.x - 110, y1 - 12);
      ctx.lineTo(th.x - 104, y1 - 2);
      ctx.lineTo(th.x - 98, y1 - 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** For the solver: press on the thing, slide to its tone, rest until it wakes. (px, py) is where to press (default its middle). */
  async solve(thing, px, py) {
    const s = this.s;
    const p = s.game.pointer;
    const x = (px ?? thing.x) - s.cam.x;
    const y = (py ?? thing.y - this.topOf(thing) * 0.45) - s.cam.y;
    Object.assign(p, { x, y, down: true, seen: true, downX: x, downY: y });
    if (!this.begin(x, y)) {
      p.down = false;
      throw new Error('tuner: nothing perfect to press at ' + Math.round(x) + ',' + Math.round(y));
    }
    p.y = y - (TONE_ORDER.indexOf(this.toneOf(thing)) - 2) * STEP;
    await s.until(() => !this.isPerfect(thing));
    p.down = false;
    this.end();
  }
}
