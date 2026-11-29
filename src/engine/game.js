// The Game: the canvas, the loop, the pointer, going from scene to scene, and the hooks used by tests and screenshots.

import { Scene, W, H } from './scene.js';
import { Clock, ease } from './tween.js';
import { makePaper, makeTooth } from '../art/paper.js';
import { stroke, makeCanvas } from '../art/brush.js';
import { PAL } from '../art/palette.js';
import { rng } from '../art/rng.js';
import { loadState, saveState, freshState } from './state.js';
import { UI } from './ui.js';

export class Game {
  constructor(canvas, manifest, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.manifest = manifest;
    this.audio = audio;
    this.params = new URLSearchParams(location.search);
    this.debug = this.params.has('scene') || this.params.has('autoplay');
    this.pointer = { x: W / 2, y: H / 2, down: false, seen: false, touch: false, held: false, dragging: false };
    this.clock = new Clock(); // the game's own clock (curtain, cards); scenes have theirs
    this.scene = null;
    this.state = this.debug ? freshState() : loadState();
    this.ui = new UI(this);
    this.cards = null; // set by main.js: the act cards
    this.frozen = false;
    this._pumping = false;
    this._switching = false;
    this._papers = {};
    this._tooth = makeTooth(W, H);
    this._curtain = { p: 0, canvas: null };
    this._lastAct = null;
    this._last = performance.now();
    this._resize();
    addEventListener('resize', () => this._resize());
    this._bind();
    if (this.params.has('at')) {
      const [x, y] = this.params.get('at').split(',').map(Number);
      Object.assign(this.pointer, { x, y, seen: true });
    }
    if (audio && (this.params.has('mute') || !this.state.sound)) audio.setMuted?.(true);
    this._frame = this._frame.bind(this);
    requestAnimationFrame(this._frame);
  }

  // ------------------------------------------------------------ start

  async start() {
    const q = this.params;
    try {
      if (q.has('sound')) this.audio?.unlock?.(); // tests: run with real sound (the studio's Chrome allows it without a touch)
      if (q.has('autoplay')) {
        await this.autoplay(q.get('scene') || this.manifest.first, q.get('to'));
      } else if (q.has('scene')) {
        await this.goto(q.get('scene'), { instant: true });
        const steps = Number(q.get('step') || 0);
        if (steps) await this.fastForward(this.solve(steps));
        const t = Number(q.get('t') || 0);
        if (t) await this.fastForward(this.scene.wait(t));
        if (q.get('freeze') !== '0' && (q.has('step') || q.has('t') || q.has('shot'))) this.frozen = true;
      } else {
        await this.goto('title', { instant: true });
      }
    } catch (e) {
      console.error(e);
    }
    this._render();
    window.__ready = true;
  }

  /** Run the first n steps of the current scene's solution (all of them when n is not given). */
  async solve(n) {
    const sc = this.scene;
    const steps = sc.def.solve || [];
    const upto = n === undefined ? steps.length : Math.min(n, steps.length);
    await sc.until(() => !sc.busy);
    for (let i = 0; i < upto; i++) {
      await steps[i](sc);
      if (this.scene !== sc) break;
      await sc.until(() => !sc.busy);
    }
  }

  /** Play the game by its own solutions from scene `from` until the scene `to` has been solved (or to the end). For tests. */
  async autoplay(from, to) {
    const log = [];
    window.__result = log;
    await this.goto(from, { instant: true });
    let guard = 0;
    while (this.scene && guard++ < 60) {
      const sc = this.scene;
      const id = sc.id;
      const t0 = sc.t;
      try {
        await this.fastForward(this.solve(), 900);
        // the next scene may have to come over the network: wait for it in real time, not game time
        for (let i = 0; i < 1200 && this._switching && this.scene === sc; i++) await new Promise((r) => setTimeout(r, 50));
      } catch (e) {
        log.push({ scene: id, ok: false, error: String(e && e.message ? e.message : e) });
        console.error(`[ting] autoplay: ${id} failed: ${e && e.stack ? e.stack : e}`);
        return log;
      }
      const moved = this.scene !== sc;
      log.push({ scene: id, ok: moved || sc.def.last === true, seconds: Math.round(sc.t - t0) });
      console.log(`[ting] autoplay: ${id} ${moved ? 'solved' : sc.def.last ? 'ended' : 'DID NOT LEAVE'} (${Math.round(sc.t - t0)} s of game time)`);
      if (!moved || id === to) break;
    }
    return log;
  }

  /** Tick as fast as the machine allows until the promise settles (never more than maxSec seconds of game time). */
  fastForward(promise, maxSec = 600) {
    return new Promise((resolve, reject) => {
      let state = 0;
      let val;
      Promise.resolve(promise).then(
        (v) => {
          state = 1;
          val = v;
        },
        (e) => {
          state = 2;
          val = e;
        },
      );
      this._pumping = true;
      const ch = new MessageChannel();
      let ticks = 0;
      ch.port1.onmessage = () => {
        if (state || ticks > maxSec * 60) {
          this._pumping = false;
          ch.port1.close();
          if (state === 2) reject(val);
          else if (!state) reject(new Error(`still not done after ${maxSec} s of game time`));
          else resolve(val);
          return;
        }
        ticks++;
        this._tick(1 / 60);
        ch.port2.postMessage(0);
      };
      ch.port2.postMessage(0);
    });
  }

  // ------------------------------------------------------------ scenes

  /** Go to a scene. o.instant: no curtain, no act card. */
  async goto(id, o = {}) {
    if (this._switching) return;
    this._switching = true;
    try {
      const instant = o.instant || this.debug;
      const entry = this.manifest.find(id);
      if (!entry) throw new Error('no such scene: ' + id);
      if (this.scene && !instant) await this._sweep(1);
      const mod = await this.manifest.load(id);
      const def = mod.default;
      const scene = new Scene(this, def);
      await scene.build();
      if (this.scene) this.scene.dispose();
      this.scene = scene;
      if (def.save !== false) {
        this.state.scene = id;
        if (!this.state.reached.includes(id)) this.state.reached.push(id);
        if (!this.debug) saveState(this.state);
      }
      const act = def.act ?? null;
      if (!instant && act && act !== this._lastAct && this.cards) await this.cards.show(act);
      if (act) this._lastAct = act;
      if (!instant) await this._sweep(0);
      else this._curtain.p = 0;
      if (def.enter) scene.cut(() => def.enter(scene)).catch((e) => console.error(e));
    } finally {
      this._switching = false;
    }
  }

  save() {
    if (!this.debug) saveState(this.state);
  }

  // the ink curtain: one great brush stroke that crosses the stage, left to right
  _curtainCanvas() {
    const c = this._curtain;
    if (c.canvas) return c.canvas;
    const k = 0.5;
    const cw = W * 1.7;
    const cv = makeCanvas(cw * k, H * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    const R = rng(88);
    g.fillStyle = PAL.ink;
    g.fillRect(W * 0.3, 0, W * 1.1, H);
    for (let y = -10; y < H + 20; y += 15) {
      const l1 = R.r(0.04, 0.3) * W;
      stroke(g, [[W * 0.36, y + R.r(-4, 4)], [W * 0.3 - l1 * 0.5, y + R.r(-8, 8)], [W * 0.3 - l1, y + R.r(-10, 10)]], { w: R.r(22, 44), dry: R.r(0.3, 0.8), seed: y + 1, taper: [0, 0.6], tip: [1, 0.1], alpha: 1, grain: 0.2 });
      const l2 = R.r(0.04, 0.3) * W;
      stroke(g, [[W * 1.34, y + R.r(-4, 4)], [W * 1.4 + l2 * 0.5, y + R.r(-8, 8)], [W * 1.4 + l2, y + R.r(-10, 10)]], { w: R.r(22, 44), dry: R.r(0.3, 0.8), seed: y + 7, taper: [0, 0.6], tip: [1, 0.1], alpha: 1, grain: 0.2 });
    }
    c.canvas = cv;
    c.w = cw;
    return cv;
  }

  /** Sweep the curtain: to = 1 covers the stage, to = 0 uncovers it. */
  async _sweep(to) {
    const c = this._curtain;
    this._curtainCanvas();
    this.audio?.sfx?.('sweep');
    if (to === 1) {
      c.p = 0;
      await this.clock.tween(c, { p: 1 }, 0.75, ease.io);
    } else {
      c.p = 1;
      await this.clock.tween(c, { p: 2 }, 0.85, ease.io);
      c.p = 0;
    }
  }

  // ------------------------------------------------------------ pointer

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    const cw = Math.floor(W * scale);
    const ch = Math.floor(H * scale);
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    const bw = Math.min(2560, Math.round(cw * dpr));
    this.canvas.width = bw;
    this.canvas.height = Math.round((bw * H) / W);
  }

  _bind() {
    const c = this.canvas;
    const p = this.pointer;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.button > 0) return;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* fine */
      }
      const [x, y] = pos(e);
      Object.assign(p, { x, y, down: true, seen: true, touch: e.pointerType === 'touch', held: false, dragging: false, downX: x, downY: y, downT: 0 });
      this.audio?.unlock?.();
    });
    c.addEventListener('pointermove', (e) => {
      const [x, y] = pos(e);
      const dx = x - p.x;
      const dy = y - p.y;
      p.x = x;
      p.y = y;
      p.seen = true;
      p.touch = e.pointerType === 'touch';
      if (p.down) {
        if (!p.dragging && Math.hypot(x - p.downX, y - p.downY) > 16) p.dragging = true;
        const sc = this.scene;
        if (p.dragging && sc && sc.def.onDrag && !this._switching) sc.def.onDrag(sc, x, y, dx, dy);
      }
    });
    const up = (e) => {
      if (!p.down) return;
      const [x, y] = pos(e);
      p.down = false;
      const sc = this.scene;
      if (p.held && sc && sc.def.onHoldEnd) sc.def.onHoldEnd(sc, x, y);
      else if (p.dragging && sc && sc.def.onDrag) {
        if (sc.def.onDragEnd) sc.def.onDragEnd(sc, x, y);
      } else this._click(p.dragging ? p.downX : x, p.dragging ? p.downY : y);
      p.held = false;
      p.dragging = false;
      if (p.touch) p.seen = false;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', () => {
      p.down = false;
      p.held = false;
      p.dragging = false;
    });
    c.addEventListener('pointerleave', () => {
      if (!p.down) p.seen = false;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => {
      if (e.key === 'f' || e.key === 'F') this.ui.fullscreen();
      else if (e.key === 'm' || e.key === 'M') this.ui.toggleSound();
      else if (e.key === 'h' || e.key === 'H') this.scene?.hint();
    });
  }

  _click(x, y) {
    if (this._switching) return;
    if (this.cards && this.cards.active) return this.cards.skip();
    this.ui.touch(x, y);
    if (this.ui.click(x, y)) return;
    if (this.scene) this.scene.press(x, y);
  }

  // ------------------------------------------------------------ the loop

  paper(kind = 'rice') {
    if (!this._papers[kind]) this._papers[kind] = makePaper(W, H, { kind });
    return this._papers[kind];
  }

  _tick(dt) {
    this.clock.tick(dt);
    const sc = this.scene;
    if (sc) {
      const p = this.pointer;
      if (p.down && !p.held && !p.dragging && sc.def.onHoldStart && !this._switching) {
        p.downT += dt;
        if (p.downT > 0.3) {
          p.held = true;
          sc.def.onHoldStart(sc, p.x, p.y);
        }
      }
      sc.update(dt);
    }
    if (this.cards) this.cards.update(dt);
    this.ui.update(dt);
  }

  _frame(now) {
    requestAnimationFrame(this._frame);
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    if (!this._pumping && !this.frozen) this._tick(dt);
    this._render();
  }

  _render() {
    const ctx = this.ctx;
    const k = this.canvas.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const sc = this.scene;
    ctx.drawImage(this.paper(sc ? sc.def.paper || 'rice' : 'rice'), 0, 0, W, H);
    if (sc) sc.render(ctx);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this._tooth, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    if (sc) sc.renderUi(ctx);
    const c = this._curtain;
    if (c.p > 0 && c.canvas) {
      // p: 0 off to the left, 1 covering, 2 off to the right
      const x = c.p <= 1 ? -c.w + (c.w - W * 0.35) * c.p : -W * 0.35 + (W * 1.35) * (c.p - 1);
      ctx.drawImage(c.canvas, x, 0, c.w, H);
    }
    if (this.cards) this.cards.draw(ctx);
    this.ui.draw(ctx);
  }
}
