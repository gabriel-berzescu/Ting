// A Scene is one screen of the game while it is on stage: its painted layers, its actors, its clock, and the helpers
// that scene scripts use. Scene modules (src/scenes/*.js) describe a scene; this class runs it. See docs/SCENES.md.

import { Clock, ease } from './tween.js';
import { WalkNet } from './walk.js';
import { Actor, Sprite, Spirit } from './actor.js';
import { Bubble } from './bubble.js';
import { Ripple, Puff, Burst } from './fx.js';
import { makeCanvas } from '../art/brush.js';
import { rng } from '../art/rng.js';
import { Ting } from '../cast/ting.js';

export const W = 1920;
export const H = 1080;
/** Painted layers are this much bigger than the stage on every side, so parallax and shakes never show an edge. */
export const PM = 48;

export class Scene {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.id = def.id;
    this.clock = new Clock();
    this.actors = [];
    /** A place for the scene's own state: s.f.gateOpen = true */
    this.f = {};
    this.busy = 0;
    this.intent = 0;
    this.walk = null;
    this.ting = null;
    /** { color, alpha }: multiplied over the whole picture (dusk, night). Actors with light: true are drawn after it. */
    this.tint = def.tint ?? null;
    this.parallax = def.parallax ?? 1;
    this.layers = {};
    this.R = rng('scene:' + def.id);
    this.leaving = false;
    /**
     * The camera: the stage point shown at the top left. Almost every scene leaves it at 0, 0. A scene bigger than one
     * screen moves it; actors, bubbles, effects and touches are then in the scene's own (world) coordinates, while
     * drawBack and drawFront stay in screen coordinates. s.pointer is the pointer in world coordinates.
     */
    this.cam = { x: 0, y: 0 };
    this._par = [0, 0];
    this._shake = 0;
  }

  /** The pointer in the scene's own coordinates (the same as game.pointer unless the camera has moved). */
  get pointer() {
    const p = this.game.pointer;
    return { x: p.x + this.cam.x, y: p.y + this.cam.y, seen: p.seen, down: p.down };
  }

  get t() {
    return this.clock.t;
  }

  // ------------------------------------------------------------ building

  async build() {
    const P = { W, H, R: this.R, scene: this };
    for (const k of ['far', 'mid', 'near']) {
      const c = makeCanvas(W + 2 * PM, H + 2 * PM);
      const g = c.getContext('2d');
      g.translate(PM, PM);
      this.layers[k] = c;
      P[k] = g;
    }
    if (this.def.paint) this.def.paint(P, this);
    if (this.def.setup) await this.def.setup(this);
  }

  /** Paint a layer again from scratch: s.repaint('mid', (ctx) => { ... }). For rare, big changes (a wall falls); small changes are actors. */
  repaint(layer, fn) {
    const c = this.layers[layer];
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.translate(PM, PM);
    fn(g);
  }

  /** Paint more onto a layer without clearing it (a puddle appears, a mark is left): s.paintOn('mid', (ctx) => { ... }). */
  paintOn(layer, fn) {
    const g = this.layers[layer].getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(PM, PM);
    fn(g);
  }

  add(actor) {
    this.actors.push(actor);
    return actor;
  }
  remove(actor) {
    if (actor) actor.dead = true;
  }
  get(name) {
    return this.actors.find((a) => a.name === name && !a.dead);
  }
  /** A thing with eyes that wakes when touched. See Spirit in actor.js. */
  spirit(o) {
    return this.add(new Spirit(o));
  }
  /** A painted thing without eyes. See Sprite in actor.js. */
  sprite(o) {
    return this.add(new Sprite(o));
  }
  /** An invisible touchable area, or a thing with its own draw(). See Actor in actor.js. */
  actor(o) {
    return this.add(new Actor(o));
  }

  setWalk(def) {
    this.walk = new WalkNet(def);
    return this.walk;
  }

  /** Put Ting on a walk node. o: { item, dir }. The bowl keeps what it carried from the scene before unless `item` is given. */
  placeTing(node, o = {}) {
    const carried = 'item' in o ? o.item : this.game.state.cup;
    this.ting = new Ting(this, { ...o, item: carried ? { ...carried } : null });
    this.ting.place(this.walk.at(node));
    return this.add(this.ting);
  }

  // ------------------------------------------------------------ time

  wait(sec) {
    return this.clock.wait(sec);
  }
  tween(obj, props, dur, e) {
    return this.clock.tween(obj, props, dur, e);
  }
  run(dur, fn, e) {
    return this.clock.run(dur, fn, e);
  }
  until(pred) {
    return this.clock.until(pred);
  }
  every(fn) {
    return this.clock.every(fn);
  }

  // ------------------------------------------------------------ interaction

  /**
   * Run a sequence during which the player cannot interrupt: await s.cut(async () => { ... }).
   * Use it for anything that must finish once begun. Returns what fn returns.
   */
  async cut(fn) {
    this.busy++;
    try {
      return await fn();
    } finally {
      this.busy--;
    }
  }

  /**
   * Walk Ting to a node (or { x, y }). The player may click elsewhere on the way, which cancels: then this resolves false
   * and the handler should simply return.    if (!(await s.approach('well'))) return;
   */
  async approach(target, o = {}) {
    if (!this.ting) return true;
    const my = this.intent;
    const ok = await this.ting.goTo(target, { ...o, cancel: () => this.intent !== my });
    return ok && this.intent === my;
  }

  /** A thought bubble over an actor (or { x, y }): await s.think(s.ting, ['cup', 'arrow', 'circle']). Resolves when it has gone. */
  think(anchor, icons, o = {}) {
    for (const a of this.actors) if (a instanceof Bubble && a.anchor === anchor) a.dismiss();
    const b = this.add(new Bubble(anchor, icons, o));
    return b.done;
  }

  /** What happens when Ting itself is touched: it rings, and anything that listens may answer (def.onRing). */
  async onTing() {
    if (this.busy) return;
    await this.cut(async () => {
      const tone = await this.ting.ring();
      if (this.def.onRing) await this.def.onRing(this, tone);
    });
  }

  /** Ask for the hint: Ting thinks of what it wants next (def.hint returns a list of icons, or null). */
  async hint() {
    if (this.busy || !this.def.hint) return;
    const icons = this.def.hint(this);
    if (!icons || !icons.length) return;
    const who = this.ting ?? this.def.hintAnchor?.(this) ?? { x: W / 2, y: H / 2 + 100 };
    await this.think(who, icons, { dur: 2.2 + icons.length * 0.8 });
  }

  /** Leave for another scene. */
  exit(nextId, o) {
    if (this.leaving) return;
    this.leaving = true;
    if (this.ting) this.game.state.cup = this.ting.item ? { ...this.ting.item } : null;
    return this.game.goto(nextId, o);
  }

  // ------------------------------------------------------------ effects and sound

  ripple(x, y, o = {}) {
    return this.add(new Ripple({ x, y, ...o }));
  }
  /** A visible tone: s.puff(x, y, 'zhi'). */
  puff(x, y, tone, o = {}) {
    return this.add(new Puff({ x, y, tone, ...o }));
  }
  /** Particles: s.burst('steam' | 'smoke' | 'spark' | 'drop' | 'dust' | 'ink' | 'glint' | 'gold' | 'spore' | 'leaf' | 'petal', x, y, { n, spread, dir, scale }). */
  burst(kind, x, y, o = {}) {
    return this.add(new Burst(kind, x, y, o));
  }
  /** Shake the picture: amount in px, fading over dur seconds. */
  shake(amount = 8, dur = 0.5) {
    this._shake = Math.max(this._shake, amount);
    this._shakeDecay = amount / dur;
  }

  _audio(method, ...args) {
    try {
      const a = this.game.audio;
      if (a && a[method]) return a[method](...args);
    } catch (e) {
      console.warn('[audio]', e);
    }
  }
  /** A sound effect: s.sfx('tok', { x }). x (stage px) pans it. Names are listed in src/audio/README.md. */
  sfx(name, o) {
    return this._audio('sfx', name, o);
  }
  /** A spirit's wordless voice: s.voice('kettle', 'grumpy'). */
  voice(kind, mood, o) {
    return this._audio('voice', kind, mood, o);
  }
  /** A played note: s.note('qin', 'zhi') / s.note('bamboo', 'gong', { octave: -1 }). */
  note(instr, tone, o) {
    return this._audio('note', instr, tone, o);
  }
  /** Set the scene's bed of sound: s.ambience({ wind: 0.3, stream: 0.6, birds: 0.4 }). Fades from whatever was there. */
  ambience(mix, o) {
    return this._audio('ambience', mix, o);
  }
  /** Set the scene's music: s.music({ mode: 'gong', mood: 'morning', density: 0.4 }) or s.music(null). */
  music(spec, o) {
    return this._audio('music', spec, o);
  }
  /** The room everything sounds in: s.space('room' | 'open' | 'forest' | 'cave' | 'heights' | 'void' | 'dry'). */
  space(name, fade) {
    return this._audio('space', name, fade);
  }
  /** A short musical figure for a moment: s.stinger('solve' | 'step' | 'wonder' | 'arrive'). */
  stinger(name, o) {
    return this._audio('stinger', name, o);
  }

  // ------------------------------------------------------------ for the solver (tests and screenshots)

  /** Touch an actor by name as the player would, and wait until what follows has finished. */
  async click(nameOrActor, pt) {
    const a = typeof nameOrActor === 'string' ? this.get(nameOrActor) : nameOrActor;
    if (!a) throw new Error(`${this.id}: no actor named "${nameOrActor}"`);
    await this.until(() => !this.busy);
    if (!a.enabled || !a.visible || !a.onClick) throw new Error(`${this.id}: "${a.name}" cannot be touched now`);
    this.intent++;
    await a.onClick(this, a, pt ?? { x: a.x, y: a.y });
    await this.until(() => !this.busy);
  }
  /** Ring the bowl as the player would (a touch on Ting). */
  async ring() {
    await this.until(() => !this.busy);
    this.intent++;
    await this.onTing();
  }
  /** Walk Ting to a node as a ground click would. */
  async walkTo(node) {
    await this.until(() => !this.busy);
    this.intent++;
    await this.ting.goTo(node, { cancel: () => false });
  }

  // ------------------------------------------------------------ the frame

  /** The topmost touchable actor at a point of the SCREEN. */
  topAt(x, y) {
    x += this.cam.x;
    y += this.cam.y;
    let best = null;
    let bd = -Infinity;
    for (const a of this.actors) {
      if (a.dead || !a.visible || !a.enabled || !a.onClick) continue;
      if (!a.contains(x, y)) continue;
      const d = a.depth + (a.light ? 1e5 : 0) + (a.ui ? 1e6 : 0);
      if (d >= bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }

  /** A touch on the stage at (x, y). */
  press(x, y) {
    if (this.leaving) return;
    if (this.busy) {
      // a touch during a cut scene dismisses bubbles, nothing more
      return;
    }
    // the scene may claim the touch first (a staff floating over other things, say): onPress gets screen coordinates
    if (this.def.onPress && this.def.onPress(this, x, y) === true) return;
    const a = this.topAt(x, y);
    this.intent++;
    const wx = x + this.cam.x;
    const wy = y + this.cam.y;
    if (a) {
      Promise.resolve(a.onClick(this, a, { x: wx, y: wy })).catch((e) => console.error(e));
      return;
    }
    if (this.def.onGround && this.def.onGround(this, wx, wy) === true) return;
    if (this.ting && this.walk) {
      const my = this.intent;
      this.ting.goTo({ x: wx, y: wy }, { cancel: () => this.intent !== my });
    }
  }

  update(dt) {
    this.clock.tick(dt);
    const list = this.actors;
    for (let i = 0; i < list.length; i++) if (!list[i].dead) list[i].update(dt, this);
    if (this.def.update) this.def.update(this, dt);
    if (list.some((a) => a.dead)) this.actors = list.filter((a) => !a.dead);
    if (this._shake > 0) this._shake = Math.max(0, this._shake - (this._shakeDecay || 20) * dt);
    const p = this.game.pointer;
    const tx = p.seen ? (p.x / W - 0.5) * this.parallax : 0;
    const ty = p.seen ? (p.y / H - 0.5) * this.parallax : 0;
    this._par[0] += (tx - this._par[0]) * Math.min(1, dt * 3);
    this._par[1] += (ty - this._par[1]) * Math.min(1, dt * 3);
  }

  render(ctx) {
    const L = this.layers;
    const px = this._par[0];
    const py = this._par[1];
    ctx.save();
    if (this._shake > 0) ctx.translate((Math.random() - 0.5) * 2 * this._shake, (Math.random() - 0.5) * 2 * this._shake);
    ctx.drawImage(L.far, -PM + px * 22, -PM + py * 10);
    if (this.def.drawBack) this.def.drawBack(ctx, this);
    const cx = this.cam.x;
    const cy = this.cam.y;
    ctx.translate(-cx, -cy);
    ctx.drawImage(L.mid, -PM, -PM);
    const list = this.actors.filter((a) => a.visible && !a.dead).sort((a, b) => a.depth - b.depth);
    for (const a of list) if (!a.light && !a.ui) a.draw(ctx, this);
    ctx.translate(cx, cy);
    ctx.drawImage(L.near, -PM - px * 34, -PM - py * 14);
    if (this.tint && this.tint.alpha > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = this.tint.alpha;
      ctx.fillStyle = this.tint.color;
      ctx.fillRect(-PM, -PM, W + 2 * PM, H + 2 * PM);
      ctx.restore();
    }
    ctx.translate(-cx, -cy);
    for (const a of list) if (a.light && !a.ui) a.draw(ctx, this);
    ctx.translate(cx, cy);
    if (this.def.drawFront) this.def.drawFront(ctx, this);
    ctx.restore();
    this._uiList = list;
  }

  /** Bubbles and other ui actors, drawn by the game above the paper tooth. */
  renderUi(ctx) {
    ctx.save();
    ctx.translate(-this.cam.x, -this.cam.y);
    for (const a of this._uiList || []) if (a.ui) a.draw(ctx, this);
    ctx.restore();
  }

  dispose() {
    this.clock.stop();
    this.actors = [];
    this.layers = {};
  }
}

export { ease, Actor, Sprite, Spirit };
