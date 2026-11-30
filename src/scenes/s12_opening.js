// Act three, scene twelve: THE OPENING. The summit again, the moment after the bowl asked.
//
// The Circle's light, which was coming down to make the bowl whole, draws back. The bowl does not understand. It does the one
// thing it knows: it rings. And the Circle (the player) tries to answer in the bowl's own voice, the way it learnt on the tray:
// a staff hangs over the bowl, and its tone glows there. But the bowl's tone lies between the lines. It is a chipped note.
// Touch the line above it or the line below, or the glowing dot itself, and the ring lunges at it and cannot rest on it, and
// the great disc overhead trembles and a hairline opens in its rim. Three tries, and it gives: the Circle opens. It is a ring
// now, brushed, with a gap, and the night sky shows through the middle of it.
//
// Then the perfect garden comes back to life in a wave, and the shard, carrying a drop of the Circle's light, comes to rest in
// the chip it came from. Not mended: a guest. The moon rides in a tea bowl.
//
// The picture and everything in it is scene nine's (SUMMIT).

import { PAL, rgba } from '../art/palette.js';
import { glow } from '../art/brush.js';
import { staffGround } from '../engine/tune.js';
import { TAU, clamp } from '../art/rng.js';
import { ease } from '../engine/tween.js';
import { registerIcon } from '../engine/icons.js';
import { Jackdaw } from '../cast/jackdaw.js';
import { Enso } from '../cast/enso.js';
import { SUMMIT } from './s09_summit.js';

const { CIRCLE, PLINTH, SHARD } = SUMMIT;
const GIVE = 2.4; // how much straining before the Circle gives: three touches, or about three seconds held
const BETWEEN = 3.5; // where the bowl's note lies: between zhi (3) and yu (4)
const GAP = 40; // px between the staff's lines
const HALF = 170; // half its width
const NOTE = '#9db8ff'; // the bowl's own note, as light

registerIcon('reach', (c, t = 0) => {
  // five lines, a note between two of them, and a ring that goes for it
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(-28, i * 10);
    c.lineTo(28, i * 10);
    c.stroke();
  }
  c.fillStyle = PAL.cobalt;
  c.beginPath();
  c.arc(14, -15, 5, 0, TAU);
  c.fill();
  const k = (t * 0.8) % 1;
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3.2;
  c.beginPath();
  c.arc(-16 + 26 * Math.min(1, k * 1.6), -10 - 4 * Math.min(1, k * 1.6), 7, 0, TAU);
  c.stroke();
});

const lineY = (t, i) => t.y - 128 * t.s - 60 - GAP * 2.2 - (i - 2) * GAP;
const inStaff = (t, x, y) => Math.abs(x - t.x) < HALF + 24 && y > lineY(t, 4) - GAP * 0.62 && y < lineY(t, 0) + GAP * 0.62;
const lineAt = (t, y) => clamp(Math.round(2 + (lineY(t, 2) - y) / GAP), 0, 4);

/** Our ring goes to a line of the staff. On the two lines beside the bowl's note it strains toward the note. */
function put(s, i, strain) {
  const t = s.ting;
  s.f.idle = 0;
  if (i !== s.f.line) {
    s.f.line = i;
    s.sfx('pure', { tone: ['gong', 'shang', 'jue', 'zhi', 'yu'][i], x: t.x });
  }
  if (i >= 3 && strain > 0) {
    s.f.strain += strain;
    s.f.lunge = 1;
    s.f.tremble = 1;
    s.note('bowl', 'zhi', { x: t.x, soft: true });
    if (s.f.strain >= GIVE) open(s);
  }
}

async function open(s) {
  if (s.f.opened) return;
  s.f.opened = true;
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
    Object.assign(s.f, { ready: false, opened: false, done: false, line: -1, grab: false, strain: 0, lunge: 0, tremble: 0, staff: 0, beam: 1, white: 1, flash: 0, thread: 0, shardGlow: 0, idle: 0, lit: false });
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
    s.ting.dir = 1;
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
    // and its note hangs in the air above it, where we can try to meet it
    s.f.ready = true;
    s.tween(s.f, { staff: 1 }, 0.8, ease.out);
  },

  update(s, dt) {
    const t = s.ting;
    const p = s.game.pointer;
    s.f.lunge = Math.max(0, s.f.lunge - dt * 1.8);
    s.f.tremble = Math.max(0, s.f.tremble - dt * 0.9);
    if (s.f.ready && !s.f.opened) {
      s.f.idle += dt;
      // while the pointer is down on the staff the ring follows it; held beside the note, it goes on straining
      if (p.down && !s.busy) {
        if (!s.f.grab && inStaff(t, p.downX ?? p.x, p.downY ?? p.y)) s.f.grab = true;
        if (s.f.grab) {
          const i = lineAt(t, p.y);
          put(s, i, i >= 3 ? dt * 0.9 : 0);
          if (i >= 3) s.f.lunge = Math.max(s.f.lunge, 0.6);
        }
      } else s.f.grab = false;
      // the great disc trembles as it strains
      s.f.circle.x = CIRCLE.x + Math.sin(s.t * 47) * 3 * s.f.tremble;
    }
  },

  /** A touch on the staff is ours: the ring goes to that line. Beside the note, each touch is one more try. */
  onPress(s, x, y) {
    if (!s.f.ready || s.f.opened || s.busy) return false;
    const t = s.ting;
    if (!inStaff(t, x, y)) return false;
    if (s.f.grab) return true; // the held press has already been counted, frame by frame
    put(s, lineAt(t, y), 0.82);
    return true;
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
    if (s.f.ready && !s.f.opened && s.f.staff > 0.01) {
      const k = clamp(s.f.strain / GIVE);
      const gx = t.x + 96;
      const gy = lineY(t, BETWEEN);
      const restX = t.x - 96;
      ctx.save();
      ctx.globalAlpha = s.f.staff;
      staffGround(ctx, t.x - HALF - 66, lineY(t, 4) - 36, t.x + HALF + 30, lineY(t, 0) + 36);
      for (let i = 0; i < 5; i++) {
        // a dark hairline under a pale one: the staff must read over pale gravel and over the dark plinth alike
        for (const [dy, col, w] of [[1.5, rgba('#10182a', 0.5), 1.5], [0, rgba(PAL.white, 0.8), 1.5]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(t.x - HALF, lineY(t, i) + dy);
          ctx.lineTo(t.x + HALF, lineY(t, i) + dy);
          ctx.stroke();
        }
      }
      // the bowl's note: a dot that asks to be touched, in the bowl's own blue
      glow(ctx, gx, gy, 40, NOTE, 0.65 * (0.7 + 0.3 * Math.sin(tt * 5)));
      ctx.fillStyle = '#c4d4ff';
      ctx.beginPath();
      ctx.arc(gx, gy, 9, 0, TAU);
      ctx.fill();
      for (let j = 0; j < 2; j++) {
        const u = (tt * 0.7 + j * 0.5) % 1;
        ctx.strokeStyle = rgba(NOTE, 0.75 * (1 - u));
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gx, gy, 12 + u * 26, 0, TAU);
        ctx.stroke();
      }
      const ring = (x, y, alpha) => {
        ctx.strokeStyle = rgba('#10182a', 0.45 * alpha);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = rgba(PAL.white, alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, TAU);
        ctx.stroke();
      };
      const i = s.f.line;
      if (i >= 0) {
        // beside the note it leans toward it, more the nearer the Circle is to giving, and lunges at each try
        const lean = i >= 3 ? Math.min(0.92, k * 0.45 + s.f.lunge * 0.5) : 0;
        const ry = lineY(t, i);
        ring(restX + (gx - restX) * lean + (i >= 3 ? Math.sin(tt * 42) * 2.5 * s.f.tremble : 0), ry + (gy - ry) * lean, 0.95);
      } else ring(t.x - HALF - 30, lineY(t, 2), 0.7);
      // nobody has touched the staff for a while: a ghost of the ring shows the way, up to the note, which it cannot hold
      if (s.f.idle > 2.5 && !s.f.grab) {
        const u = ((s.f.idle - 2.5) % 2.8) / 2.8;
        const fromX = i >= 0 ? restX : t.x - HALF - 30;
        const fromY = lineY(t, i >= 0 ? i : 2);
        const y4 = lineY(t, 4);
        const k1 = clamp(u / 0.35);
        const e1 = k1 * k1 * (3 - 2 * k1);
        const k2 = Math.sin(Math.PI * clamp((u - 0.35) / 0.5)); // out toward the note, and back
        const x = fromX + (restX - fromX) * e1 + (gx - restX) * 0.85 * k2;
        const y = fromY + (y4 - fromY) * e1 + (gy - y4) * 0.85 * k2;
        ring(x, y, 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
      }
      ctx.restore();
    }
    // the first hairline in the perfect rim, growing with every try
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

  hintAnchor(s) {
    const t = s.ting;
    if (s.f.ready && !s.f.opened) return { x: t.x - 330, y: lineY(t, 2) + 60, bubbleUp: 0 };
    return t;
  },
  hint(s) {
    if (s.f.done) return ['cup', 'arrow', 'home'];
    if (s.f.ready && !s.f.opened) return ['reach'];
    return null;
  },

  solve: [
    async (s) => {
      await s.until(() => s.f.ready && !s.busy);
      // touch the bowl's note, as often as it takes
      const t = s.ting;
      for (let i = 0; i < 6 && !s.f.opened; i++) {
        s.def.onPress(s, t.x + 96, lineY(t, BETWEEN));
        await s.wait(0.7);
      }
      await s.until(() => s.f.done);
    },
    async (s) => s.click('stair'),
  ],
};
