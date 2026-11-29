// Paper. Everything in Ting is painted on one of two papers:
//   'rice'    warm, fibrous xuan paper (acts one, two and four)
//   'indigo'  deep blue sutra paper flecked with gold leaf (act three)

import { rng, fbm2, clamp, TAU } from './rng.js';
import { PAL, rgba, hexToRgb } from './palette.js';
import { makeCanvas } from './brush.js';

/** Per-pixel tooth: every pixel a touch darker or lighter. `amount` is the strongest alpha. */
function toothLayer(w, h, seed, amount, dark = [60, 45, 25], light = [255, 252, 240]) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const d = img.data;
  let s = (seed * 2654435761) >>> 0 || 1;
  for (let i = 0; i < w * h; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = (s >>> 8) / 16777216 - 0.5; // -0.5 .. 0.5
    const col = v < 0 ? dark : light;
    const k = i * 4;
    d[k] = col[0];
    d[k + 1] = col[1];
    d[k + 2] = col[2];
    d[k + 3] = Math.abs(v) * 2 * Math.abs(v) * 2 * amount * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Slow clouds in the sheet: a small fractal noise image, drawn enlarged so it is smooth and has no seams. */
function cloudLayer(seed, dark, light) {
  const W = 192;
  const H = 108;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // stretched sideways: paper is laid in one direction
      const n = fbm2(x * 0.035, y * 0.07, 4, seed) - 0.5;
      const col = n < 0 ? dark : light;
      const k = (y * W + x) * 4;
      d[k] = col[0];
      d[k + 1] = col[1];
      d[k + 2] = col[2];
      d[k + 3] = clamp(Math.abs(n) * 2.2) * 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/**
 * makePaper(w, h, { kind: 'rice' | 'indigo', seed }) -> canvas
 */
export function makePaper(w, h, o = {}) {
  const { kind = 'rice', seed = 7 } = o;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const R = rng(seed);
  const rice = kind === 'rice';
  g.fillStyle = rice ? PAL.paper : PAL.night;
  g.fillRect(0, 0, w, h);

  // slow clouds of tone
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.globalAlpha = rice ? 0.16 : 0.5;
  g.drawImage(rice ? cloudLayer(seed + 1, [150, 120, 70], [255, 250, 235]) : cloudLayer(seed + 1, [4, 8, 20], [52, 74, 120]), 0, 0, w, h);
  g.restore();

  // tooth
  g.drawImage(rice ? toothLayer(w, h, seed + 3, 0.13) : toothLayer(w, h, seed + 3, 0.22, [0, 4, 14], [90, 110, 160]), 0, 0);

  // fibres
  const fibres = Math.round((w * h) / (rice ? 700 : 1100));
  g.lineCap = 'round';
  for (let i = 0; i < fibres; i++) {
    const x = R.r(w);
    const y = R.r(h);
    const long = R.chance(0.05);
    const len = R.r(8, 46) * (long ? 3 : 1);
    const a0 = R.r(TAU);
    const bend = R.r(-0.9, 0.9);
    const light = R.chance(0.5);
    g.strokeStyle = rice ? (light ? rgba('#fffaf0', R.r(0.1, 0.32)) : rgba('#7c623a', R.r(0.03, long ? 0.16 : 0.1))) : light ? rgba('#5670a0', R.r(0.05, 0.16)) : rgba('#050912', R.r(0.08, 0.25));
    g.lineWidth = R.r(0.35, 1.0);
    g.beginPath();
    g.moveTo(x, y);
    const mx = x + Math.cos(a0) * len * 0.5;
    const my = y + Math.sin(a0) * len * 0.5;
    g.quadraticCurveTo(mx + Math.cos(a0 + 1.57) * bend * len * 0.3, my + Math.sin(a0 + 1.57) * bend * len * 0.3, x + Math.cos(a0 + bend * 0.5) * len, y + Math.sin(a0 + bend * 0.5) * len);
    g.stroke();
  }

  // specks (bark in the pulp; gold leaf on the indigo)
  const specks = Math.round((w * h) / (rice ? 9000 : 5200));
  for (let i = 0; i < specks; i++) {
    const x = R.r(w);
    const y = R.r(h);
    if (rice) {
      g.fillStyle = rgba('#5d4526', R.r(0.06, 0.26));
      g.beginPath();
      g.ellipse(x, y, R.r(0.5, 1.6), R.r(0.4, 1.0), R.r(TAU), 0, TAU);
      g.fill();
    } else {
      const big = R.chance(0.12);
      g.fillStyle = rgba(R.pick([PAL.gold, PAL.goldPale, '#b08a3a']), big ? R.r(0.35, 0.7) : R.r(0.12, 0.45));
      g.save();
      g.translate(x, y);
      g.rotate(R.r(TAU));
      const s = big ? R.r(2, 4.5) : R.r(0.5, 1.8);
      g.fillRect(-s * 0.5, -s * 0.5, s, s * R.r(0.5, 1));
      g.restore();
    }
  }

  // the sheet darkens toward its edges
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) * 0.58);
  const [er, eg, eb] = hexToRgb(rice ? '#8a6a3c' : '#04070f');
  v.addColorStop(0, `rgba(${er},${eg},${eb},0)`);
  v.addColorStop(1, `rgba(${er},${eg},${eb},${rice ? 0.32 : 0.6})`);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  return c;
}

/**
 * A sheet of tooth to lay over the finished frame (multiply), so things that move sit in the paper too.
 */
export function makeTooth(w, h, seed = 21) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.drawImage(toothLayer(w, h, seed, 0.11, [70, 55, 35], [255, 255, 255]), 0, 0);
  return c;
}
