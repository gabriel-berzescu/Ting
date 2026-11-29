// The order of the story. Four acts, after the four-part form qi cheng zhuan he: rise, carry, turn, join.

export const SCENES = [
  { id: 'title', file: 'title' },

  // 起 qi: rise. The valley.
  { id: 'hut', act: 1, file: 's01_hut' },
  { id: 'garden', act: 1, file: 's02_garden' },
  { id: 'stream', act: 1, file: 's03_stream' },
  { id: 'bamboo', act: 1, file: 's04_bamboo' },

  // 承 cheng: carry on. The mountain.
  { id: 'hollow', act: 2, file: 's05_hollow' },
  { id: 'pine', act: 2, file: 's06_pine' },
  { id: 'falls', act: 2, file: 's07_falls' },
  { id: 'terrace', act: 2, file: 's08_terrace' },
  { id: 'summit', act: 2, file: 's09_summit' },

  // 轉 zhuan: turn.
  { id: 'scroll', act: 3, file: 's10_scroll' },
  { id: 'tray', act: 3, file: 's11_tray' },
  { id: 'opening', act: 3, file: 's12_opening' },

  // 合 he: join. The way down.
  { id: 'descent', act: 4, file: 's13_descent' },
  { id: 'greeting', act: 4, file: 's14_greeting' },
  { id: 'waters', act: 4, file: 's15_waters' },
  { id: 'tea', act: 4, file: 's16_tea' },

  // not part of the story
  { id: 'sandbox', file: 'dev_sandbox' },
];

export const MANIFEST = {
  list: SCENES,
  first: 'hut',
  find: (id) => SCENES.find((s) => s.id === id),
  load: (id) => import(`./${SCENES.find((s) => s.id === id).file}.js`),
  /** The id of the scene after this one in the story, or null. */
  next: (id) => {
    const i = SCENES.findIndex((s) => s.id === id);
    const n = SCENES[i + 1];
    return n && n.act ? n.id : null;
  },
};
