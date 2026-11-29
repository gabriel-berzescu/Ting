// PLACEHOLDER for "opening" (act 3). A bare strip of ground so the story can be walked end to end while the real scene is made.
// Replace this whole file. See docs/SCENES.md and docs/BIBLE.md.

import { PAL } from '../art/palette.js';
import { stroke, wash, dots } from '../art/brush.js';
import { ground } from '../art/landscape.js';

export default {
  id: 'opening',
  act: 3,
  paper: 'indigo',
  placeholder: true,

  paint(P) {
    ground(P.mid, [[-60, 850], [600, 838], [1300, 852], [1980, 840]], { seed: 12, color: PAL.gold, alpha: 0.2 });
    // scene number, as dots
    dots(P.mid, 960, 300, { n: 12, rx: 200, ry: 30, size: [10, 14], color: PAL.gold, seed: 1 });
  },

  setup(s) {
    s.setWalk({ nodes: { a: [300, 900, 1], b: [1700, 890, 1] }, edges: [['a', 'b']] });
    s.placeTing('a');
    s.actor({
      name: 'exit',
      x: 1780,
      y: 780,
      cursor: 'walk',
      hit: { w: 260, h: 400 },
      onClick: async () => {
        if (!(await s.approach('b'))) return;
        s.exit('descent');
      },
    });
  },

  hint: () => ['cup', 'arrow', 'mountain'],
  solve: [async (s) => s.click('exit')],
};
