// A plain room for trying things: Ting on a strip of ground, one stone with a face, a puddle.

import { PAL } from '../art/palette.js';
import { stroke, wash, blot, dots, ellipsePoly } from '../art/brush.js';

export default {
  id: 'sandbox',
  save: false,

  paint(P) {
    const g = P.mid;
    wash(g, [[-60, 820], [1980, 800], [1980, 1140], [-60, 1140]], { color: PAL.ochre, alpha: 0.22, spread: 0.02, seed: 2 });
    stroke(g, [[-40, 842], [500, 830], [1100, 846], [1960, 828]], { w: 9, dry: 0.5, seed: 4 });
    blot(g, 1250, 900, 90, { color: PAL.water, alpha: 0.6, squash: 0.25, seed: 5 });
  },

  setup(s) {
    s.setWalk({
      nodes: { a: [220, 900, 1], b: [900, 920, 1.15], c: [1600, 880, 0.85], pool: [1130, 905, 1.1] },
      edges: [['a', 'b'], ['b', 'pool'], ['pool', 'c']],
    });
    s.placeTing('b', { item: s.game.params.get('item') ? { kind: s.game.params.get('item'), level: Number(s.game.params.get('level') || 2) } : null });
    const stone = s.spirit({
      name: 'stone',
      x: 520,
      y: 850,
      w: 220,
      h: 170,
      voice: 'stone',
      eyes: { x: 110, y: 96, s: 1.5, gap: 30 },
      paint(g, w, h) {
        wash(g, ellipsePoly(w / 2, h * 0.62, w * 0.42, h * 0.33, 14), { color: PAL.inkMid, alpha: 0.75, spread: 0.08, seed: 3 });
        stroke(g, [[26, 150], [40, 80], [110, 46], [180, 78], [196, 150]], { w: 7, dry: 0.4, seed: 5 });
        dots(g, 110, 60, { n: 24, rx: 60, ry: 12, color: PAL.mossDeep, seed: 2 });
      },
    });
    stone.onClick = async (sc) => {
      stone.poke(sc);
      await sc.think(stone, ['cup', 'q']);
    };
    s.actor({
      name: 'pool',
      x: 1250,
      y: 900,
      hit: { w: 200, h: 60 },
      onClick: async (sc) => {
        if (!(await sc.approach('pool'))) return;
        await sc.cut(async () => {
          sc.ting.face(1250);
          if (sc.ting.empty) await sc.ting.scoop(2);
          else await sc.ting.pourAt(1250, 900);
        });
      },
    });
  },

  hint: () => ['drop', 'arrow', 'cup'],
  solve: [async (s) => s.click('pool'), async (s) => s.click('stone')],
};
