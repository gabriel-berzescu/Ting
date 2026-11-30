// Listening: how the Circle wakes a perfected thing.
//
// A staff of five lines hangs above the thing, and the thing's lost tone glows on its own line. Touch that line (or the
// glowing dot on it) and our ring goes there, sings the tone, slides along the line to meet the dot, and the thing wakes.
// Any other line gives its own pure tone and nothing more. The ring can also be dragged up and down the staff.
// (Gong is the lowest line, yu the highest.) Used in the tray, the descent and the greeting.
//
// The first version of this asked the player to press on the thing and slide blind; the first people to play it could
// not find that. Now everything that can be touched is on the screen: the staff stays, the dot pulses, and when nobody
// has touched the staff for a few seconds a ghost of the ring shows where to go.
//
//   const tuner = new Tuner(s, {
//     find: (x, y) => thing or null,          // the perfect thing under a point, if any (scene coordinates)
//     onWake: (thing) => { ... },             // it has been sung awake: un-perfect it
//     tone: (thing) => 'gong' | ... ,         // default thing.tone
//     top: (thing) => px above thing.y,       // default thing.top ?? 60: where its top is (the staff floats above that)
//     perfect: (thing) => bool,               // default !thing.alive: does it still need waking?
//   });
//
// Wire it into the scene object:
//   onPress(s, x, y) { return tuner.press(x, y); }     a touch on the staff is the tuner's, whatever lies under it
//   update(s, dt) { tuner.update(dt); }                 drawFront(ctx, s) { tuner.draw(ctx); }
// and show a thing's staff with tuner.select(thing): when the thing is touched, or by yourself when it is that thing's turn.
// For the solver: await tuner.solve(thing) touches the right line as a player would.
//
// (nudge, begin, end, active and demo are the names the first version used; they still work.)

import { PAL, TONES, TONE_ORDER, rgba } from '../art/palette.js';
import { glow } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';

const GAP = 40; // px between lines
const HALF = 170; // half the staff's width
const REST = 0.75; // seconds the ring takes to meet the dot once it is on the right line

/**
 * A soft dark ground for a staff to lie on, so it reads apart from whatever it floats over.
 * (x0, y0)..(x1, y1) is the box; call it before drawing the lines.
 */
export function staffGround(ctx, x0, y0, x1, y1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(8, 13, 28, 0.5)';
  ctx.shadowColor = 'rgba(8, 13, 28, 0.55)';
  ctx.shadowBlur = 34;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 30);
  else ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.fill();
  ctx.restore();
}

/** A tone's colour as light (yu is blue-black on paper; as light it is a pale blue). */
export function toneLight(tone) {
  return tone === 'yu' ? '#7fa0c8' : TONES[tone] ? TONES[tone].color : PAL.goldPale;
}

export class Tuner {
  constructor(s, o = {}) {
    this.s = s;
    this.find = o.find || (() => null);
    this.onWake = o.onWake || (() => {});
    this.toneOf = o.tone || ((t) => t.tone);
    this.topOf = o.top || ((t) => t.top ?? 60);
    this.isPerfect = o.perfect || ((t) => !t.alive);
    this.sel = null; // the thing whose staff is showing
    this.line = -1; // the line our ring is on: 0 gong .. 4 yu, or -1 while it has not been placed
    this.hold = 0; // seconds of meeting the dot
    this.grab = false; // the pointer went down on the staff and is still down
    this.idle = 0; // seconds since the staff was last touched
    this.appear = 0;
    this.pop = 0;
  }

  /** True while the pointer is holding the ring. */
  get active() {
    return this.grab;
  }
  /** (older name) The thing whose staff is showing, or null. */
  get demo() {
    return this.sel;
  }

  /** Show a thing's staff. It stays until the thing wakes or another thing is selected. */
  select(thing) {
    if (!thing || !this.isPerfect(thing)) return false;
    if (this.sel !== thing) {
      this.sel = thing;
      this.line = -1;
      this.hold = 0;
      this.idle = 0;
      this.appear = 0;
    }
    return true;
  }
  nudge(thing) {
    return this.select(thing);
  }
  clear() {
    this.sel = null;
  }

  /** Where line i of the staff is for a thing (i: 0 gong .. 4 yu), in scene coordinates. */
  lineY(thing, i) {
    const mid = Math.max(this.s.cam.y + 150, thing.y - this.topOf(thing) - 60 - GAP * 2.2);
    return mid - (i - 2) * GAP;
  }
  centerX(thing) {
    const c = this.s.cam;
    return clamp(thing.x, c.x + HALF + 30, c.x + 1920 - HALF - 30);
  }
  inStaff(wx, wy) {
    const th = this.sel;
    if (!th) return false;
    const cx = this.centerX(th);
    return wx > cx - HALF - 24 && wx < cx + HALF + 24 && wy > this.lineY(th, 4) - GAP * 0.62 && wy < this.lineY(th, 0) + GAP * 0.62;
  }
  lineAt(wy) {
    return clamp(Math.round(2 + (this.lineY(this.sel, 2) - wy) / GAP), 0, 4);
  }

  put(i) {
    const s = this.s;
    this.idle = 0;
    if (i === this.line) return;
    this.line = i;
    this.hold = 0;
    this.pop = 1;
    s.sfx('pure', { tone: TONE_ORDER[i], x: this.sel.x - s.cam.x });
  }

  /**
   * A touch on the stage, at a point of the screen. True if it was on the staff, and so was ours: the ring goes to the
   * nearest line. Call it from the scene's onPress.
   */
  press(x, y) {
    const s = this.s;
    if (s.busy || !this.sel) return false;
    const wx = x + s.cam.x;
    const wy = y + s.cam.y;
    if (!this.inStaff(wx, wy)) return false;
    this.put(this.lineAt(wy));
    return true;
  }

  /** (older name) A held press: on the staff it is ours; on a perfect thing it shows that thing's staff. */
  begin(x, y) {
    if (this.press(x, y)) return true;
    const th = this.find(x + this.s.cam.x, y + this.s.cam.y);
    return !!th && this.select(th);
  }
  end() {}

  update(dt) {
    const s = this.s;
    const p = s.game.pointer;
    if (this.sel && !this.isPerfect(this.sel)) this.sel = null;
    const th = this.sel;
    this.pop = Math.max(0, this.pop - dt * 4);
    if (!th) {
      this.grab = false;
      return;
    }
    this.appear = Math.min(1, this.appear + dt * 3.5);
    this.idle += dt;
    // while the pointer is down on the staff, the ring goes where the pointer is
    if (p.down && !s.busy) {
      if (!this.grab && this.inStaff((p.downX ?? p.x) + s.cam.x, (p.downY ?? p.y) + s.cam.y)) this.grab = true;
      if (this.grab) this.put(this.lineAt(p.y + s.cam.y));
    } else this.grab = false;
    const tone = this.toneOf(th);
    if (this.line === TONE_ORDER.indexOf(tone)) {
      if (this.hold === 0) s.note('bowl', tone, { x: th.x - s.cam.x });
      this.hold += dt;
      this.idle = 0;
      if (this.hold > REST) {
        this.sel = null;
        this.line = -1;
        this.onWake(th);
      }
    } else this.hold = 0;
  }

  draw(ctx) {
    const s = this.s;
    const th = this.sel;
    if (!th || !this.isPerfect(th)) return;
    const t = s.t;
    const tone = this.toneOf(th);
    const want = TONE_ORDER.indexOf(tone);
    const col = toneLight(tone);
    const cx = this.centerX(th);
    const a = this.appear;
    ctx.save();
    ctx.translate(-s.cam.x, -s.cam.y);
    ctx.globalAlpha *= a;
    staffGround(ctx, cx - HALF - 66, this.lineY(th, 4) - 36, cx + HALF + 30, this.lineY(th, 0) + 36);
    // a thread from the thing up to its staff, so one sees whose it is
    ctx.strokeStyle = rgba(PAL.goldPale, 0.6);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(th.x, th.y - this.topOf(th) - 8);
    ctx.lineTo(th.x + (cx - th.x) * 0.6, this.lineY(th, 0) + 36);
    ctx.stroke();
    ctx.setLineDash([]);
    // the five lines; the thing's own line is in its colour
    for (let i = 0; i < 5; i++) {
      const y = this.lineY(th, i);
      // a dark hairline under a pale one: the staff has to read over light ground and dark alike
      ctx.strokeStyle = rgba('#0c1322', 0.45);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - HALF, y + 1.5);
      ctx.lineTo(cx + HALF, y + 1.5);
      ctx.stroke();
      ctx.strokeStyle = i === want ? rgba(col, 0.95) : rgba(PAL.goldPale, 0.6);
      ctx.lineWidth = i === want ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - HALF, y);
      ctx.lineTo(cx + HALF, y);
      ctx.stroke();
    }
    // the ghost of its tone: a dot that asks to be touched
    const gx = cx + 96;
    const gy = this.lineY(th, want);
    glow(ctx, gx, gy, 40, col, 0.6 * (0.7 + 0.3 * Math.sin(t * 5)));
    ctx.fillStyle = rgba(col, 0.95);
    ctx.beginPath();
    ctx.arc(gx, gy, 10, 0, TAU);
    ctx.fill();
    for (let k = 0; k < 2; k++) {
      const u = (t * 0.7 + k * 0.5) % 1;
      ctx.strokeStyle = rgba(col, 0.7 * (1 - u));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, 12 + u * 26, 0, TAU);
      ctx.stroke();
    }
    // our voice: a ring, like the cursor it is. Whole until the Circle has opened; after that it has the cursor's gap.
    const opened = s.def.act === 4 || s.f.cursorOpen;
    const ring = (x, y, r, alpha) => {
      ctx.strokeStyle = rgba('#0c1322', 0.4 * alpha);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y, r, opened ? 0.95 : 0, opened ? 0.95 + TAU - 0.75 : TAU);
      ctx.stroke();
      ctx.strokeStyle = rgba(PAL.white, alpha);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r, opened ? 0.95 : 0, opened ? 0.95 + TAU - 0.75 : TAU);
      ctx.stroke();
    };
    const restX = cx - 96;
    const on = this.line === want;
    if (this.line >= 0) {
      const k = on ? clamp(this.hold / REST) : 0;
      ring(restX + (gx - restX) * k * k, this.lineY(th, this.line), 14 + this.pop * 5 + (on ? Math.sin(t * 30) * 1.5 : 0), 0.95);
    } else {
      // not yet placed: it waits beside the staff
      ring(cx - HALF - 30, this.lineY(th, 2), 14, 0.7);
    }
    // nobody has touched the staff for a while: a ghost of the ring shows the way, onto the glowing line and along it
    if (!on && this.idle > 2.5) {
      const u = ((this.idle - 2.5) % 2.6) / 2.6;
      const fromX = this.line >= 0 ? restX : cx - HALF - 30;
      const fromY = this.lineY(th, this.line >= 0 ? this.line : 2);
      const k1 = clamp(u / 0.4);
      const k2 = clamp((u - 0.4) / 0.4);
      const e1 = k1 * k1 * (3 - 2 * k1);
      const x = fromX + (restX - fromX) * e1 + (gx - restX) * k2 * k2;
      const y = fromY + (gy - fromY) * e1;
      ring(x, y, 14, 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15)));
    }
    ctx.restore();
  }

  /** For the solver: show the thing's staff and touch its line, as a player would; resolves when the thing has woken. */
  async solve(thing) {
    const s = this.s;
    await s.until(() => !s.busy);
    if (!this.select(thing)) throw new Error('tuner: that thing cannot be sung to now');
    const y = this.lineY(thing, TONE_ORDER.indexOf(this.toneOf(thing))) - s.cam.y;
    const x = this.centerX(thing) + 96 - s.cam.x;
    if (!this.press(x, y)) throw new Error('tuner: the touch missed the staff');
    await s.until(() => !this.isPerfect(thing));
  }
}
