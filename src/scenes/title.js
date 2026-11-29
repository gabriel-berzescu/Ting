// The title: a mountain, the Circle above it, a small bowl asleep on a ledge, and the character 聽 (ting: to listen).
// Touch the bowl to begin, or to go on from where you were. The row of dots at the foot is the story so far: touch one to return to it.

import { PAL, rgba } from '../art/palette.js';
import { stroke, wash, dots, line, dab } from '../art/brush.js';
import { mountain, mist, rock, theCircle, birds } from '../art/landscape.js';
import { pine, grass, moss } from '../art/plants.js';
import { drawHanzi, hanziTip, seal } from '../art/hanzi.js';
import { TAU } from '../art/rng.js';
import { ease } from '../engine/tween.js';
import { freshState } from '../engine/state.js';
import { SCENES } from './index.js';

const CH = { x: 1150, y: 250, size: 420 };
const STORY = SCENES.filter((s) => s.act);

function latin(g, x, y, k) {
  // "ting", brushed small
  const L = (pts, w = 7) => stroke(g, pts.map((p) => [x + p[0] * k, y + p[1] * k, p[2] ?? 1]), { w: w * k, dry: 0.25, taper: [0.15, 0.35], tip: [0.6, 0.15], seed: Math.round(pts[0][0] + pts[0][1]), alpha: 0.9 });
  // t
  L([[30, 6, 0.7], [31, 50], [34, 78], [50, 86, 0.6]]);
  L([[8, 34], [32, 31], [56, 27, 0.6]], 6);
  // i
  dab(g, x + 84 * k, y + 14 * k, { rot: 0.9, len: 11 * k, w: 8 * k, fast: false });
  L([[88, 38, 0.8], [89, 62], [91, 88, 0.7]]);
  // n
  L([[124, 38, 0.8], [125, 64], [126, 88, 0.7]]);
  L([[126, 56, 0.6], [142, 40], [158, 46], [161, 66], [162, 88, 0.7]]);
  // g
  L([[226, 46, 0.7], [208, 38], [192, 52], [194, 72], [210, 80], [226, 66]]);
  L([[228, 38, 0.8], [229, 78], [226, 108], [208, 120], [190, 110, 0.5]]);
}

export default {
  id: 'title',
  save: false,
  ui: false,

  paint(P) {
    const f = P.far;
    theCircle(f, 566, 150, 34, { sky: 0.8, seed: 3 });
    mountain(f, { peaks: [[560, 560, 210], [330, 330, 190], [800, 300, 200]], baseY: 880, color: PAL.indigo, alpha: 0.56, seed: 21, texture: 0.7, trees: 0.5, steep: 1.7 });
    mountain(f, { peaks: [[1500, 230, 300], [1820, 300, 260], [1150, 150, 240]], baseY: 900, color: PAL.indigoPale, alpha: 0.42, seed: 9, texture: 0.2 });
    mist(f, { x: 700, y: 800, w: 1700, h: 170, seed: 4, alpha: 0.95 });
    mist(f, { x: 1500, y: 850, w: 1300, h: 150, seed: 6, alpha: 0.9 });
    mist(f, { x: 430, y: 560, w: 700, h: 80, seed: 8, alpha: 0.6 });
    birds(f, 880, 300, 5, { seed: 3, size: 9 });
    const g = P.mid;
    // the ledge the bowl sleeps on
    wash(g, [[-60, 960], [200, 940], [560, 950], [760, 990], [900, 1140], [-60, 1140]], { color: PAL.inkMid, alpha: 0.5, spread: 0.03, seed: 5, grain: 0.5 });
    stroke(g, [[-60, 962], [200, 942], [560, 952], [760, 992], [860, 1090]], { w: 7, dry: 0.5, seed: 6, alpha: 0.85, wobble: 0.9 });
    rock(g, 150, 950, 190, 110, { seed: 4, moss: 1 });
    moss(g, 520, 962, 220, { h: 22, seed: 4 });
    grass(g, 640, 968, { seed: 2, h: 30 });
    grass(g, 300, 948, { seed: 5, h: 26 });
    pine(g, 96, 900, 520, { seed: 12, lean: 0.35, crooked: 1.6, spread: 0.5 });
    dots(g, 380, 1010, { n: 30, rx: 300, ry: 30, color: PAL.mossDeep, alpha: [0.2, 0.6], seed: 3 });
  },

  setup(s) {
    const st = s.game.state;
    s.f.write = 0;
    s.f.seal = 0;
    s.f.latin = 0;
    s.f.dots = 0;
    s.f.resume = st.scene && STORY.some((x) => x.id === st.scene) && st.reached.length > 1 ? st.scene : null;
    s.setWalk({ nodes: { a: [470, 952, 0.95], b: [600, 956, 0.95] }, edges: [['a', 'b']] });
    s.placeTing('a', { item: null });
    const t = s.ting;
    t.awake = false;
    t.open = 0;
    t.onClick = () => s.def.begin(s, s.f.resume || 'hut', !s.f.resume);
    // "ting" in small brushed letters, painted once, shown when its turn comes
    s.f.latinSprite = s.sprite({
      name: 'latin',
      x: CH.x + CH.size / 2 - 12,
      y: CH.y + CH.size + 128,
      w: 300,
      h: 150,
      ax: 0.5,
      ay: 1,
      alpha: 0,
      hit: { r: 0 },
      paint: (g) => latin(g, 22, 8, 1.05),
    });
    // the story so far, as dots
    s.actor({
      name: 'chapters',
      x: 0,
      y: 0,
      z: 50,
      hit: (px, py) => !!s.f.resume && s.f.dots > 0.9 && py > 985 && py < 1060 && s.def.dotAt(px) >= 0 && s.game.state.reached.includes(STORY[s.def.dotAt(px)].id),
      onClick: (sc, a, p) => {
        const i = s.def.dotAt(p.x);
        s.def.begin(s, STORY[i].id, i === 0);
      },
    });
    s.ambience({ wind: 0.25, heights: 0.15 });
    s.music({ mode: 'gong', mood: 'morning', density: 0.2 });
  },

  dotX(i) {
    const act = STORY[i].act;
    return 1240 - 330 + i * 38 + (act - 1) * 30;
  },
  dotAt(px) {
    for (let i = 0; i < STORY.length; i++) if (Math.abs(px - this.dotX(i)) < 19) return i;
    return -1;
  },

  async begin(s, id, fresh) {
    if (s.busy || s.leaving) return;
    await s.cut(async () => {
      const t = s.ting;
      const g = s.game;
      if (fresh) {
        const sound = g.state.sound;
        g.state = { ...freshState(), sound };
      }
      t.awake = true;
      await t.ring();
      await s.wait(0.35);
      await t.emote('joy');
      g.state.cup = null;
      s.exit(id);
    });
  },

  async enter(s) {
    await s.wait(0.6);
    s.sfx('brush');
    await s.tween(s.f, { write: 1 }, 4.6, ease.lin);
    await s.wait(0.2);
    s.sfx('seal');
    await s.tween(s.f, { seal: 1 }, 0.18, ease.out);
    await s.tween(s.f.latinSprite, { alpha: 1 }, 0.9, ease.out);
    if (s.f.resume) await s.tween(s.f, { dots: 1 }, 0.8, ease.out);
    // the sleeper stirs, so one knows where to touch
    s.ting.bounce(0.4);
  },

  drawFront(ctx, s) {
    drawHanzi(ctx, '聽', CH.x, CH.y, CH.size, s.f.write);
    const tip = hanziTip('聽', CH.x, CH.y, CH.size, s.f.write);
    if (tip && s.f.write < 1) {
      const g = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 24);
      g.addColorStop(0, rgba(PAL.ink, 0.5));
      g.addColorStop(1, rgba(PAL.ink, 0));
      ctx.fillStyle = g;
      ctx.fillRect(tip[0] - 24, tip[1] - 24, 48, 48);
    }
    if (s.f.seal > 0) seal(ctx, CH.x + CH.size + 4, CH.y + CH.size - 30, 62 * (1.5 - 0.5 * s.f.seal), Math.min(1, s.f.seal * 2));
    // a soft breathing ring round the sleeping bowl, once everything has been written
    if (s.f.seal >= 1 && !s.busy) {
      const t = s.ting;
      const k = (s.t * 0.45) % 1;
      ctx.save();
      ctx.strokeStyle = rgba(PAL.gold, 0.55 * (1 - k));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y - 46, 70 + k * 46, (70 + k * 46) * 0.8, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // the story so far
    if (s.f.dots > 0) {
      const st = s.game.state;
      ctx.save();
      ctx.globalAlpha = s.f.dots;
      for (let i = 0; i < STORY.length; i++) {
        const x = s.def.dotX(i);
        const y = 1022;
        const seen = st.reached.includes(STORY[i].id);
        const here = STORY[i].id === s.f.resume;
        ctx.beginPath();
        ctx.arc(x, y, here ? 10 : 7, 0, TAU);
        if (seen) {
          ctx.fillStyle = STORY[i].act === 3 ? PAL.indigo : PAL.ink;
          ctx.globalAlpha = s.f.dots * 0.85;
          ctx.fill();
        } else {
          ctx.strokeStyle = rgba(PAL.inkPale, 0.8);
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = s.f.dots * 0.7;
          ctx.stroke();
        }
        if (here) {
          ctx.globalAlpha = s.f.dots;
          ctx.strokeStyle = PAL.cinnabar;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, y, 15 + Math.sin(s.t * 3) * 1.5, 0, TAU);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  },

  solve: [async (s) => s.click('ting')],
};
