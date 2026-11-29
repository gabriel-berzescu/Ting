// Act three, scene twelve: THE OPENING. The summit again, the moment after the bowl asked.
//
// The Circle's light, which was coming down to make the bowl whole, draws back. The bowl does not understand. It does the one
// thing it knows: it rings. And the Circle (the player) tries to answer in the bowl's own voice, the way it learnt on the tray:
// press on the bowl, slide to its tone. But the bowl's tone lies between the lines. It is a chipped note. The ring strains toward
// it from the line above and the line below and cannot rest on it, and the great disc overhead trembles, and at last it gives:
// the Circle opens. It is a ring now, brushed, with a gap, and the night sky shows through the middle of it.
//
// Then the perfect garden comes back to life in a wave, and the shard, carrying a drop of the Circle's light, comes to rest in
// the chip it came from. Not mended: a guest. The moon rides in a tea bowl.
//
// The picture and everything in it is scene nine's (SUMMIT).

import { PAL, rgba } from '../art/palette.js';
import { glow } from '../art/brush.js';
import { TAU, clamp } from '../art/rng.js';
import { ease } from '../engine/tween.js';
import { registerIcon, miniCup } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { Enso } from '../cast/enso.js';
import { SUMMIT } from './s09_summit.js';

const { CIRCLE, PLINTH, END, SHARD } = SUMMIT;
const GIVE = 2.4; // seconds of straining before the Circle gives
const BETWEEN = 3.5; // where the bowl's note lies: between zhi (3) and yu (4)

registerIcon('reach', (c, t = 0) => {
  // five lines, a note between two of them, and a ring that cannot settle on it
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(-26, i * 10);
    c.lineTo(26, i * 10);
    c.stroke();
  }
  c.fillStyle = PAL.cobalt;
  c.beginPath();
  c.arc(10, -15, 4.5, 0, TAU);
  c.fill();
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3.2;
  c.beginPath();
  c.arc(-8, Math.sin(t * 5) > 0 ? -20 : -10, 7, 0, TAU);
  c.stroke();
});

const lineY = (t, i) => t.y - 128 * t.s - 70 - (i - 2) * 30;

async function open(s) {
  if (s.f.opened) return;
  s.f.opened = true;
  s.f.reach = null;
  await s.cut(async () => {
    const t = s.ting;
    const circle = s.f.circle;
    const enso = s.f.enso;
    // it gives
    s.f.cursorOpen = true;
    s.f.flash = 1;
    s.shake(5, 0.5);
    s.sfx('unperfect', { big: true });
    s.note('bowl', 'zhi', { x: t.x });
    s.sfx('ting', { tone: 'zhi', x: t.x });
    s.ripple(t.x, t.y - 80, { r0: 40, r1: 420, squash: 0.3, dur: 1.6, color: PAL.goldPale });
    enso.visible = true;
    enso.pulse(1);
    s.music(null, { fade: 0.5 });
    s.tween(s.f, { flash: 0 }, 2.2, ease.out);
    s.tween(circle, { alpha: 0, shine: 0.3 }, 1.8, ease.io);
    await s.tween(enso, { alpha: 1 }, 1.8, ease.io);
    circle.visible = false;
    t.lookAt(CIRCLE.x, CIRCLE.y);
    await t.emote('startle');
    await s.wait(0.8);
    s.stinger('wonder');
    // and the garden breathes out: everything it once perfected up here comes back
    s.music({ mode: 'gong', mood: 'night', density: 0.3 });
    await SUMMIT.reviveAll(s, { x: PLINTH.x, y: PLINTH.y, speed: 420 });
    s.repaint('near', (g) => SUMMIT.paintNear(g, { alive: true }));
    for (const g of s.f.gifts) {
      g.sing(0.6);
      await s.wait(0.09);
    }
    const jd = s.f.jackdaw;
    await jd.caw(s, 2);
    await s.wait(0.5);
    // the shard: a thread of light comes down to it from the ring, and it lifts
    const sh = s.f.shard;
    enso.pulse(0.8);
    await s.tween(s.f, { thread: 1 }, 1.0, ease.out);
    s.sfx('shimmer', { x: sh.x });
    s.f.shardGlow = 1;
    await s.tween(sh, { y: SHARD.y - 90, rot: -0.2 }, 1.4, ease.io);
    await s.tween(s.f, { thread: 0 }, 0.8, ease.in);
    t.lookAt(sh.x, sh.y);
    await s.wait(0.4);
    // it comes to the bowl, and settles into the gap it left
    const c = t.chipPoint;
    await s.tween(sh, { x: c.x, y: c.y + 14, rot: 0.5, sx: 0.8, sy: 0.8 }, 1.6, ease.io);
    sh.visible = false;
    s.f.shardGlow = 0;
    t.item = { kind: 'shard' };
    s.f.lit = true;
    t.bounce(0.8);
    s.sfx('ting', { tone: 'zhi', x: t.x, soft: true });
    s.ripple(t.x, t.y - 80, { r0: 30, r1: 160, squash: 0.3, dur: 1, color: PAL.goldPale });
    await t.emote('startle');
    t.lookAt(t.x + 80 * t.dir, t.y - 150);
    await s.wait(1.0);
    t.lookAt(null);
    await t.emote('joy');
    await jd.caw(s, 1);
    await s.think(t, ['moon', 'plus', 'cup', 'heart'], { dur: 3.4 });
    s.f.done = true;
    s.get('stair').enabled = true;
  });
}

export default {
  id: 'opening',
  act: 3,
  cursor: 'halo',
  tint: SUMMIT.TINT,

  paint(P) {
    SUMMIT.paintSky(P.far);
    SUMMIT.paintGround(P.mid);
    SUMMIT.paintFringe(P.mid);
    SUMMIT.paintNear(P.near);
  },

  setup(s) {
    Object.assign(s.f, { ready: false, opened: false, done: false, reach: null, strain: 0, beam: 1, white: 1, flash: 0, thread: 0, shardGlow: 0, demo: 0, idle: 0, lit: false });
    SUMMIT.setWalk(s);
    s.walk.setOpen('courage', true);
    SUMMIT.makeStars(s);
    SUMMIT.makeCircle(s);
    SUMMIT.makeGarden(s);
    SUMMIT.makePlinth(s);
    SUMMIT.prepare(s);
    // here the plinth and the shard do not send the bowl anywhere: they are only themselves
    s.f.plinth.onClick = () => {
      for (const g of s.f.gifts) g.sing(0.4);
    };
    s.f.shard.visible = true;
    s.f.shard.onClick = () => {
      s.sfx('ting', { tone: 'zhi', x: SHARD.x, soft: true });
      s.puff(SHARD.x, SHARD.y - 40, 'zhi', { r: 14, light: true });
    };

    // what the Circle becomes
    s.f.enso = s.add(new Enso({ x: CIRCLE.x, y: CIRCLE.y, r: CIRCLE.r, z: -9, alpha: 0, visible: false, hit: { r: 0 } }));

    const jd = s.add(new Jackdaw({ x: PLINTH.x + 246, y: PLINTH.y - PLINTH.h - 30, dir: -1, light: true, z: 500, s: 0.9 }));
    jd.onClick = () => jd.caw(s, 1);
    s.f.jackdaw = jd;

    // the way down, once everything has happened
    s.actor({
      name: 'stair',
      x: 120,
      y: 880,
      z: 1,
      enabled: false,
      cursor: 'walk',
      hit: { w: 280, h: 360 },
      onClick: async () => {
        if (!(await s.approach('top'))) return;
        s.exit('descent');
      },
    });

    s.placeTing('end', { item: null });
    const t = s.ting;
    t.dir = 1;
    // a short touch on the bowl still rings it; a held one reaches for its note (see onHoldStart)
    s.ambience({ heights: 0.3, night: 0.2 });
    s.music({ mode: 'yu', mood: 'void', density: 0.12 });
    s.space('heights');
  },

  async enter(s) {
    const t = s.ting;
    t.lookAt(CIRCLE.x, CIRCLE.y);
    await s.tween(s.f, { white: 0 }, 2.2, ease.out);
    await s.think(t, ['cup', 'arrow', 'cupWhole', 'q'], { dur: 3 });
    // the light that was coming down draws back
    s.sfx('pure', { tone: 'gong', octave: -1 });
    await s.tween(s.f, { beam: 0 }, 2.6, ease.io);
    await s.wait(0.5);
    await s.think({ x: CIRCLE.x - 250, y: CIRCLE.y + CIRCLE.r + 150 }, ['cup', 'heart'], { dur: 2.8, up: 60 });
    // the bowl does not understand
    t.lookAt(SHARD.x, SHARD.y);
    await s.wait(0.8);
    t.lookAt(t.x + 80, t.y - 150);
    await t.emote('sad');
    t.lookAt(null);
    await s.wait(0.5);
    // so it says the one thing it can say
    await t.ring();
    await s.wait(0.3);
    for (const g of s.f.gifts) {
      g.sing(0.35);
      await s.wait(0.07);
    }
    await s.wait(0.6);
    s.f.ready = true;
    s.f.demo = 3.2;
  },

  update(s, dt) {
    const t = s.ting;
    const p = s.game.pointer;
    const r = s.f.reach;
    if (s.f.demo > 0) s.f.demo -= dt;
    if (s.f.ready && !s.f.opened) {
      if (r) {
        if (!p.down) s.f.reach = null;
        else {
          const i = clamp(2 + Math.round((r.y0 - p.y) / 34), 0, 4);
          if (i !== r.i) {
            r.i = i;
            s.sfx('pure', { tone: ['gong', 'shang', 'jue', 'zhi', 'yu'][i], x: t.x });
          }
          if (i >= 3) {
            // straining toward the note between the lines
            s.f.strain += dt;
            if (Math.random() < dt * 6) s.note('bowl', 'zhi', { x: t.x, soft: true });
            if (s.f.strain >= GIVE) open(s);
          }
        }
      } else {
        // nobody is reaching: now and then, show how
        s.f.idle += dt;
        if (s.f.idle > 7) {
          s.f.idle = 0;
          s.f.demo = 3.2;
        }
        s.f.strain = Math.max(0, s.f.strain - dt * 0.15);
      }
      // the great disc trembles as it strains
      const k = clamp(s.f.strain / GIVE);
      s.f.circle.x = CIRCLE.x + (r && r.i >= 3 ? Math.sin(s.t * 47) * 2.5 * k : 0);
    }
  },

  onHoldStart(s, x, y) {
    if (!s.f.ready || s.f.opened || s.busy) return;
    if (s.ting.contains(x, y)) {
      s.f.reach = { y0: y, i: -1 };
      s.f.demo = 0;
      s.f.idle = 0;
    }
  },
  onHoldEnd(s) {
    s.f.reach = null;
  },
  onDrag(s) {
    if (!s.f.ready || s.f.opened || s.busy || s.f.reach) return;
    const p = s.game.pointer;
    if (s.ting.contains(p.downX, p.downY)) {
      s.f.reach = { y0: p.downY, i: -1 };
      s.f.demo = 0;
      s.f.idle = 0;
    }
  },
  onDragEnd(s) {
    s.f.reach = null;
  },
  onGround(s, x, y) {
    return SUMMIT.touchGround(s, x, y);
  },

  drawFront(ctx, s) {
    SUMMIT.drawLights(ctx, s);
    const t = s.ting;
    const tt = s.t;
    // the light that was coming down for the bowl
    if (s.f.beam > 0.01) {
      const b = s.f.beam;
      const top = CIRCLE.y + CIRCLE.r * 0.92;
      const bot = top + (t.rim.y - top) * b;
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, rgba(PAL.white, 0.5 * b));
      g.addColorStop(1, rgba(PAL.white, 0.12 * b));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(CIRCLE.x - 150, top);
      ctx.lineTo(CIRCLE.x + 150, top);
      ctx.lineTo(t.x + 60, bot);
      ctx.lineTo(t.x - 60, bot);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // the staff over the bowl, its note between two lines, and our ring that cannot land on it
    const r = s.f.reach;
    const demo = !r && s.f.demo > 0 && s.f.ready && !s.f.opened;
    if ((r || demo) && !s.f.opened) {
      const k = clamp(s.f.strain / GIVE);
      ctx.save();
      for (let i = 0; i < 5; i++) {
        // dark hairlines with a pale one beside each: they must read over pale gravel and over the dark plinth alike
        for (const [dy, col] of [[1, rgba('#10182a', 0.5)], [0, rgba(PAL.white, 0.75)]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(t.x - 124, lineY(t, i) + dy);
          ctx.lineTo(t.x + 124, lineY(t, i) + dy);
          ctx.stroke();
        }
      }
      const gy = lineY(t, BETWEEN);
      glow(ctx, t.x + 70, gy, 34, '#8fb0ff', 0.6 * (0.7 + 0.3 * Math.sin(tt * 5)));
      ctx.fillStyle = '#b9ceff';
      ctx.beginPath();
      ctx.arc(t.x + 70, gy, 8, 0, TAU);
      ctx.fill();
      const i = demo ? (Math.sin(tt * 3.2) > 0 ? 4 : 3) : Math.max(0, r.i);
      let ry = lineY(t, i);
      if (i >= 3) ry += (gy - ry) * k * 0.85 + (demo ? 0 : Math.sin(tt * 40) * 2 * k);
      ctx.strokeStyle = rgba(PAL.white, demo ? 0.5 : 0.95);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x - 70 + (i >= 3 ? k * 130 : 0), ry, 12, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // the first hairline in the perfect rim, growing as it strains
    if (!s.f.opened && s.f.strain > 0.05) {
      const k = clamp(s.f.strain / GIVE);
      ctx.save();
      ctx.strokeStyle = rgba('#141c30', 0.9);
      ctx.lineWidth = 3 + 16 * k;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(s.f.circle.x, CIRCLE.y, CIRCLE.r - 6 * k, 0.64 - 0.3 * k, 0.64 + 0.3 * k);
      ctx.stroke();
      ctx.restore();
    }
    // the thread of light from the ring to the shard
    if (s.f.thread > 0.01) {
      const sh = s.f.shard;
      const ax = CIRCLE.x + Math.cos(1.45) * CIRCLE.r;
      const ay = CIRCLE.y + Math.sin(1.45) * CIRCLE.r;
      ctx.save();
      ctx.strokeStyle = rgba(PAL.goldPale, 0.8 * s.f.thread);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(sh.x, sh.y - 20);
      ctx.stroke();
      ctx.restore();
    }
    if (s.f.shardGlow > 0) glow(ctx, s.f.shard.x, s.f.shard.y - 16, 90, PAL.goldPale, 0.5 * s.f.shardGlow);
    // the bowl is drawn under the night: its lit shard is drawn again here, as light
    if (s.f.lit && t.has('shard')) {
      const c = t.chipPoint;
      glow(ctx, c.x, c.y, 100 * t.s, PAL.goldPale, 0.45 + 0.1 * Math.sin(tt * 1.6));
      ctx.fillStyle = PAL.white;
      ctx.beginPath();
      ctx.arc(c.x, c.y + 4 * t.s, 7 * t.s, 0, TAU);
      ctx.fill();
    }
    if (s.f.flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      glow(ctx, CIRCLE.x, CIRCLE.y, 1400, PAL.white, 0.7 * s.f.flash);
      ctx.restore();
    }
    if (s.f.white > 0.01) {
      ctx.fillStyle = rgba(PAL.white, s.f.white);
      ctx.fillRect(-60, -60, 2040, 1200);
    }
  },

  hint(s) {
    if (s.f.done) return ['cup', 'arrow', 'home'];
    if (s.f.ready && !s.f.opened) return ['hold', 'reach'];
    return null;
  },

  solve: [
    async (s) => {
      await s.until(() => s.f.ready && !s.busy);
      // press on the bowl, slide up toward its note, and stay
      const t = s.ting;
      const p = s.game.pointer;
      const y0 = t.y - 60;
      Object.assign(p, { x: t.x, y: y0, down: true, seen: true, downX: t.x, downY: y0 });
      s.def.onHoldStart(s, t.x, y0);
      p.y = y0 - 2 * 34;
      await s.until(() => s.f.opened);
      p.down = false;
      await s.until(() => s.f.done);
    },
    async (s) => s.click('stair'),
  ],
};
