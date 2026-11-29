// The palette: ink, rice paper and a few mineral pigments. Keep to these; a scene may tint them, not invent neon.

export const PAL = {
  // paper
  paper: '#efe5cf',
  paperLight: '#f8f2e2',
  paperDark: '#dfd0b0',
  paperShade: '#c9b792',

  // ink (warm black), from loaded to pale
  ink: '#1b1916',
  inkWarm: '#2b241c',
  inkSoft: '#4b453c',
  inkMid: '#6f685d',
  inkPale: '#9a9285',
  inkMist: '#bdb5a4',

  // blues
  indigo: '#2c4460', // hua qing, distant hills and shade
  indigoPale: '#8298aa',
  azurite: '#2b6291',
  cobalt: '#1c4aa8', // only Ting wears this
  water: '#6f9fb8',
  waterPale: '#b5cfd6',

  // greens
  malachite: '#3c8a68',
  moss: '#73903f',
  mossDeep: '#48622c',
  pine: '#2f4a38',
  celadon: '#a8c3ae',
  bambooGreen: '#5a7f4b',

  // earths
  ochre: '#b8833c',
  umber: '#6a4a30',
  sienna: '#a35c36',
  clay: '#c59a6c',
  wood: '#8a6a48',
  woodDark: '#4e3a28',

  // accents
  cinnabar: '#c9321e', // seals, the fly agaric, embers
  rouge: '#d8644c',
  gamboge: '#e0ae36',
  gold: '#c8a14b',
  goldPale: '#e6cf8f',
  ember: '#f08a2a',

  // whites
  white: '#fcfaf3', // the Circle, and nothing else, is this white
  glaze: '#f1efe4', // Ting's porcelain
  biscuit: '#d9c19a', // unglazed clay, seen in the chip

  // the other paper (act three): indigo sutra paper with gold line
  night: '#18243d',
  nightDeep: '#0f1728',
  nightPale: '#2b3d5e',
};

/** The five tones and their colours (wuxing). Musical puzzles show a tone as a puff of its colour. */
export const TONES = {
  gong: { color: PAL.gamboge, name: 'gong', degree: 0 }, // earth, yellow
  shang: { color: '#e9e6dc', name: 'shang', degree: 1 }, // metal, white (drawn with an ink rim)
  jue: { color: PAL.malachite, name: 'jue', degree: 2 }, // wood, green
  zhi: { color: PAL.cinnabar, name: 'zhi', degree: 3 }, // fire, red
  yu: { color: PAL.indigo, name: 'yu', degree: 4 }, // water, blue-black
};
export const TONE_ORDER = ['gong', 'shang', 'jue', 'zhi', 'yu'];

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** rgba('#rrggbb', a) -> 'rgba(r,g,b,a)'. Passes through anything that is not a hex colour. */
export function rgba(color, a = 1) {
  if (typeof color !== 'string' || color[0] !== '#') return color;
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r},${g},${b},${a})`;
}

/** Mix two hex colours: t = 0 gives a, t = 1 gives b. */
export function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
