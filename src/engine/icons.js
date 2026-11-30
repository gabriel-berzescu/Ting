// Pictograms for thought bubbles. Nobody in Ting speaks or writes; they think in little pictures.
//
// An icon is a function (ctx, t) that draws inside a box from -32 to +32 (it is scaled to fit). `t` is seconds, for a little life.
// Register more with registerIcon(name, fn). In a bubble, a few names are grammar, not pictures:
//   'arrow'  ->        'plus'  +        'q'  ?        'no'  a red cross through the icon before it        'eq'  =
// and 'tone:zhi' (or gong, shang, jue, yu) is a tone puff of that colour.

import { PAL, TONES, rgba } from '../art/palette.js';
import { TAU } from '../art/rng.js';

const ICONS = {};
export function registerIcon(name, fn) {
  ICONS[name] = fn;
}
export function getIcon(name) {
  if (typeof name === 'function') return name;
  if (name.startsWith('tone:')) {
    const tone = TONES[name.slice(5)];
    return (c) => tonePuff(c, tone ? tone.color : PAL.inkPale, name.slice(5) === 'shang');
  }
  return ICONS[name] || ICONS.q;
}

function pen(c, w = 4, color = PAL.ink) {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
}
function path(c, pts, close = false) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) c.closePath();
}
function tonePuff(c, color, rim) {
  const g = c.createRadialGradient(-5, -5, 2, 0, 0, 24);
  g.addColorStop(0, rgba(color, 1));
  g.addColorStop(0.75, rgba(color, 0.85));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 24, 0, TAU);
  c.fill();
  if (rim) {
    pen(c, 2, rgba(PAL.inkSoft, 0.6));
    c.beginPath();
    c.arc(0, 0, 18, 0, TAU);
    c.stroke();
  }
}

/** The tea bowl, drawn small. chip: show the chip; full: 'water' | 'tea' | null. Shared by several icons. */
export function miniCup(c, { chip = true, glow = false } = {}) {
  // body
  c.fillStyle = PAL.glaze;
  c.beginPath();
  c.moveTo(-24, -10);
  c.bezierCurveTo(-23, 12, -12, 20, -9, 21);
  c.lineTo(9, 21);
  c.bezierCurveTo(12, 20, 23, 12, 24, -10);
  c.closePath();
  c.fill();
  pen(c, 3);
  c.stroke();
  // foot
  c.fillStyle = PAL.glaze;
  path(c, [[-9, 21], [-8, 26], [8, 26], [9, 21]]);
  c.fill();
  c.stroke();
  // band
  pen(c, 3, PAL.cobalt);
  c.beginPath();
  c.moveTo(-20, 0);
  c.quadraticCurveTo(0, 6, 20, 0);
  c.stroke();
  // rim
  c.fillStyle = '#e4e0d0';
  c.beginPath();
  c.ellipse(0, -10, 24, 6.5, 0, 0, TAU);
  c.fill();
  pen(c, 3);
  c.stroke();
  if (chip) {
    c.fillStyle = PAL.paperLight;
    path(c, [[6, -6], [11, 2], [17, -8]], true);
    c.fill();
    pen(c, 2.4);
    path(c, [[6, -4.5], [11, 2], [17, -6.5]]);
    c.stroke();
  }
  if (glow) sparkle(c, 20, -22, 9);
}

function sparkle(c, x, y, r, color = PAL.gold) {
  pen(c, 2.4, color);
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.moveTo(x, y - r);
  c.lineTo(x, y + r);
  c.moveTo(x - r * 0.5, y - r * 0.5);
  c.lineTo(x + r * 0.5, y + r * 0.5);
  c.moveTo(x + r * 0.5, y - r * 0.5);
  c.lineTo(x - r * 0.5, y + r * 0.5);
  c.stroke();
}

registerIcon('cup', (c) => miniCup(c, { chip: true }));
registerIcon('ring', (c, t = 0) => {
  // the bowl ringing
  c.save();
  c.scale(0.8, 0.8);
  c.translate(0, 6);
  miniCup(c, { chip: true });
  c.restore();
  pen(c, 3, PAL.gold);
  const k = (t * 1.5) % 1;
  for (const s of [-1, 1]) {
    for (const r of [26, 33]) {
      c.globalAlpha = 0.4 + 0.6 * (1 - k);
      c.beginPath();
      c.arc(0, -4, r + k * 3, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
});
registerIcon('cupWater', (c) => {
  miniCup(c, { chip: true });
  c.fillStyle = PAL.water;
  c.beginPath();
  c.ellipse(0, -10, 20, 4.6, 0, 0, TAU);
  c.fill();
});
registerIcon('rain', (c, t = 0) => {
  c.fillStyle = PAL.water;
  pen(c, 2.2);
  c.fillStyle = PAL.water;
  for (const [x, y, d] of [[-16, -8, 0], [2, 4, 0.33], [18, -12, 0.66]]) {
    const yy = y + (((t * 0.9 + d) % 1) - 0.5) * 16;
    c.beginPath();
    c.moveTo(x, yy - 12);
    c.bezierCurveTo(x + 9, yy, x + 7, yy + 9, x, yy + 9);
    c.bezierCurveTo(x - 7, yy + 9, x - 9, yy, x, yy - 12);
    c.fill();
    c.stroke();
  }
});
registerIcon('cupWhole', (c) => miniCup(c, { chip: false, glow: true }));
registerIcon('shard', (c) => {
  c.fillStyle = PAL.glaze;
  path(c, [[-10, -16], [14, -8], [-2, 18]], true);
  c.fill();
  pen(c, 3);
  c.stroke();
  pen(c, 2.5, PAL.cobalt);
  path(c, [[-6, -6], [6, -2]]);
  c.stroke();
  sparkle(c, 16, -18, 7);
});
registerIcon('jackdaw', (c) => {
  // body
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.ellipse(-2, 6, 19, 13, -0.35, 0, TAU);
  c.fill();
  // tail
  path(c, [[-14, 10], [-30, 20], [-26, 10]], true);
  c.fill();
  // head with the grey nape
  c.fillStyle = '#8b8f94';
  c.beginPath();
  c.arc(13, -9, 11, 0, TAU);
  c.fill();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(15, -11, 8.5, Math.PI * 0.9, Math.PI * 2.2);
  c.fill();
  // beak
  path(c, [[21, -11], [31, -7], [21, -4]], true);
  c.fill();
  // the pale eye
  c.fillStyle = '#e9edf0';
  c.beginPath();
  c.arc(17, -11, 3, 0, TAU);
  c.fill();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(17.4, -11, 1.2, 0, TAU);
  c.fill();
  // legs
  pen(c, 2.2);
  path(c, [[-2, 18], [-2, 27]]);
  c.stroke();
  path(c, [[5, 17], [6, 27]]);
  c.stroke();
});
registerIcon('circle', (c) => {
  const g = c.createRadialGradient(0, 0, 18, 0, 0, 31);
  g.addColorStop(0, rgba(PAL.gold, 0.35));
  g.addColorStop(1, rgba(PAL.gold, 0));
  c.fillStyle = g;
  c.fillRect(-32, -32, 64, 64);
  c.fillStyle = PAL.white;
  c.beginPath();
  c.arc(0, 0, 21, 0, TAU);
  c.fill();
  pen(c, 1.6, PAL.inkMid);
  c.stroke();
});
registerIcon('enso', (c) => {
  pen(c, 5);
  c.beginPath();
  c.arc(0, 0, 21, -0.9, TAU - 1.5);
  c.stroke();
});
registerIcon('mountain', (c) => {
  c.fillStyle = rgba(PAL.indigo, 0.75);
  path(c, [[-30, 24], [-10, -14], [0, -2], [10, -24], [30, 24]], true);
  c.fill();
  pen(c, 3);
  path(c, [[-30, 24], [-10, -14], [0, -2], [10, -24], [30, 24]]);
  c.stroke();
});
registerIcon('drop', (c) => {
  c.fillStyle = PAL.water;
  c.beginPath();
  c.moveTo(0, -24);
  c.bezierCurveTo(20, 2, 16, 22, 0, 22);
  c.bezierCurveTo(-16, 22, -20, 2, 0, -24);
  c.fill();
  pen(c, 3);
  c.stroke();
  pen(c, 3, '#ffffff');
  c.beginPath();
  c.arc(-2, 6, 8, Math.PI * 0.6, Math.PI * 1.0);
  c.stroke();
});
registerIcon('flame', (c, t = 0) => {
  const w = Math.sin(t * 9) * 2;
  c.fillStyle = PAL.ember;
  c.beginPath();
  c.moveTo(w, -26);
  c.bezierCurveTo(22, -4, 18, 24, 0, 24);
  c.bezierCurveTo(-18, 24, -20, 2, -8, -8);
  c.bezierCurveTo(-6, 0, -2, -6, w, -26);
  c.fill();
  pen(c, 3);
  c.stroke();
  c.fillStyle = PAL.gamboge;
  c.beginPath();
  c.ellipse(0, 12, 7, 10, 0, 0, TAU);
  c.fill();
});
registerIcon('coal', (c) => {
  c.fillStyle = PAL.ink;
  path(c, [[-18, -6], [-4, -16], [16, -10], [20, 8], [4, 18], [-16, 12]], true);
  c.fill();
  pen(c, 2, PAL.inkPale);
  path(c, [[-8, -4], [4, -8]]);
  c.stroke();
  path(c, [[-4, 6], [10, 2]]);
  c.stroke();
});
registerIcon('heart', (c) => {
  c.fillStyle = PAL.cinnabar;
  c.beginPath();
  c.moveTo(0, 22);
  c.bezierCurveTo(-34, -2, -18, -28, 0, -10);
  c.bezierCurveTo(18, -28, 34, -2, 0, 22);
  c.fill();
});
registerIcon('q', (c) => {
  pen(c, 6);
  c.beginPath();
  c.moveTo(-10, -12);
  c.bezierCurveTo(-10, -30, 16, -28, 12, -10);
  c.bezierCurveTo(10, -2, 0, 0, 0, 8);
  c.stroke();
  c.beginPath();
  c.arc(0, 21, 4, 0, TAU);
  c.fill();
});
registerIcon('arrow', (c) => {
  pen(c, 5);
  path(c, [[-20, 0], [18, 0]]);
  c.stroke();
  path(c, [[6, -12], [20, 0], [6, 12]]);
  c.stroke();
});
registerIcon('plus', (c) => {
  pen(c, 5);
  path(c, [[-14, 0], [14, 0]]);
  c.stroke();
  path(c, [[0, -14], [0, 14]]);
  c.stroke();
});
registerIcon('eq', (c) => {
  pen(c, 5);
  path(c, [[-14, -7], [14, -7]]);
  c.stroke();
  path(c, [[-14, 7], [14, 7]]);
  c.stroke();
});
registerIcon('zzz', (c) => {
  // closed, sleeping eyes
  pen(c, 4);
  c.beginPath();
  c.arc(-12, -4, 8, Math.PI * 0.15, Math.PI * 0.85);
  c.stroke();
  c.beginPath();
  c.arc(12, -4, 8, Math.PI * 0.15, Math.PI * 0.85);
  c.stroke();
});
registerIcon('eyes', (c) => {
  c.fillStyle = PAL.ink;
  for (const x of [-12, 12]) {
    c.beginPath();
    c.ellipse(x, 0, 6, 8, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#fff';
  for (const x of [-14, 10]) {
    c.beginPath();
    c.arc(x, -3, 2.2, 0, TAU);
    c.fill();
  }
});
registerIcon('sparkle', (c) => sparkle(c, 0, 0, 20));
registerIcon('leaf', (c) => {
  c.fillStyle = PAL.bambooGreen;
  c.beginPath();
  c.moveTo(-24, 16);
  c.bezierCurveTo(-16, -20, 14, -24, 26, -18);
  c.bezierCurveTo(22, 8, -2, 22, -24, 16);
  c.fill();
  pen(c, 2.5);
  c.stroke();
  path(c, [[-24, 16], [18, -14]]);
  c.stroke();
});
registerIcon('fish', (c, t = 0) => {
  const w = Math.sin(t * 6) * 3;
  c.fillStyle = PAL.ember;
  c.beginPath();
  c.ellipse(4, 0, 18, 10, 0, 0, TAU);
  c.fill();
  path(c, [[-12, 0], [-28, -11 + w], [-28, 11 + w]], true);
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  c.ellipse(6, 3, 9, 4, 0, 0, TAU);
  c.fill();
  c.fillStyle = PAL.ink;
  c.beginPath();
  c.arc(14, -2, 2.4, 0, TAU);
  c.fill();
});
registerIcon('wind', (c) => {
  pen(c, 4, PAL.inkSoft);
  for (const [y, l, r] of [[-12, 30, 7], [2, 40, 9], [16, 24, 6]]) {
    c.beginPath();
    c.moveTo(-26, y);
    c.lineTo(-26 + l, y);
    c.arc(-26 + l, y - r, r, Math.PI / 2, -Math.PI * 0.75, true);
    c.stroke();
  }
});
registerIcon('ear', (c) => {
  pen(c, 4.5);
  c.beginPath();
  c.moveTo(6, 22);
  c.bezierCurveTo(-4, 22, -2, 8, -10, 2);
  c.bezierCurveTo(-24, -10, -8, -30, 8, -22);
  c.bezierCurveTo(22, -14, 14, 0, 8, 4);
  c.stroke();
  pen(c, 3, PAL.gold);
  for (const r of [10, 17]) {
    c.beginPath();
    c.arc(20, -2, r, -0.7, 0.7);
    c.stroke();
  }
});
registerIcon('note', (c) => tonePuff(c, PAL.inkPale, true));
registerIcon('moon', (c) => {
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 30);
  g.addColorStop(0, rgba(PAL.goldPale, 0.6));
  g.addColorStop(1, rgba(PAL.goldPale, 0));
  c.fillStyle = g;
  c.fillRect(-32, -32, 64, 64);
  c.fillStyle = PAL.white;
  path(c, [[-10, -16], [14, -8], [-2, 18]], true);
  c.fill();
  pen(c, 2, PAL.gold);
  c.stroke();
});

// the Circle's gestures (acts three and four)
registerIcon('hold', (c, t = 0) => {
  // press, and stay
  c.strokeStyle = PAL.gold;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 10, 0, TAU);
  c.stroke();
  c.strokeStyle = PAL.ink;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + TAU * ((t * 0.5) % 1));
  c.stroke();
});
registerIcon('tune', (c, t = 0) => {
  // five lines, a glowing dot on one of them, and the ring going to touch it
  c.strokeStyle = PAL.inkSoft;
  c.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(-30, i * 10);
    c.lineTo(30, i * 10);
    c.stroke();
  }
  c.fillStyle = PAL.cinnabar;
  c.beginPath();
  c.arc(16, -10, 5.5, 0, TAU);
  c.fill();
  const k = Math.min(1, ((t * 0.7) % 1) * 1.5);
  const e = k * k * (3 - 2 * k);
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3.4;
  c.beginPath();
  c.arc(-18 + 34 * e, 12 - 22 * e, 8, 0, TAU);
  c.stroke();
});
registerIcon('home', (c) => {
  // the hut: a roof, a wall, a lit window
  c.fillStyle = PAL.paperLight;
  c.fillRect(-18, -4, 36, 28);
  c.strokeStyle = PAL.ink;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.strokeRect(-18, -4, 36, 28);
  c.fillStyle = PAL.umber;
  c.beginPath();
  c.moveTo(-28, -2);
  c.lineTo(0, -26);
  c.lineTo(28, -2);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = PAL.gamboge;
  c.fillRect(-6, 6, 12, 12);
});
