// Writing a character with the brush, stroke by stroke, in the right order. The shapes come from src/data/hanzi.js.
//
//   drawHanzi(ctx, '聽', x, y, size, progress, { color, alpha })
//
// (x, y) is the top left of the character's square, `size` its side. `progress` runs 0..1 over the whole character
// (each stroke takes time in proportion to its length); pass 1 for the finished character.

import { HANZI } from '../data/hanzi.js';
import { PAL } from './palette.js';

const cache = {};

function prepare(ch) {
  if (cache[ch]) return cache[ch];
  const d = HANZI[ch];
  if (!d) return null;
  const strokes = d.strokes.map((p) => new Path2D(p));
  const lens = d.medians.map((m) => {
    let l = 0;
    for (let i = 1; i < m.length; i++) l += Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]);
    return l;
  });
  // time for each stroke: its length plus a breath to lift and place the brush
  const dur = lens.map((l) => l + 260);
  const total = dur.reduce((a, b) => a + b, 0);
  let acc = 0;
  const spans = dur.map((t) => {
    const s = [acc / total, (acc + t - 180) / total];
    acc += t;
    return s;
  });
  return (cache[ch] = { strokes, medians: d.medians, lens, spans });
}

export function hasHanzi(ch) {
  return !!HANZI[ch];
}

export function drawHanzi(ctx, ch, x, y, size, progress = 1, o = {}) {
  const P = prepare(ch);
  if (!P) return;
  const { color = PAL.ink, alpha = 0.94 } = o;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 1024, size / 1024);
  ctx.transform(1, 0, 0, -1, 0, 900);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < P.strokes.length; i++) {
    const [a, b] = P.spans[i];
    if (progress <= a) break;
    if (progress >= b) {
      ctx.fill(P.strokes[i]);
      continue;
    }
    // the stroke being written: its true shape, revealed along the path the brush takes
    const k = (progress - a) / (b - a);
    const m = P.medians[i];
    ctx.save();
    ctx.clip(P.strokes[i]);
    ctx.lineWidth = 210;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(m[0][0], m[0][1]);
    let left = P.lens[i] * k;
    for (let j = 1; j < m.length && left > 0; j++) {
      const seg = Math.hypot(m[j][0] - m[j - 1][0], m[j][1] - m[j - 1][1]);
      if (seg <= left) ctx.lineTo(m[j][0], m[j][1]);
      else {
        const u = left / seg;
        ctx.lineTo(m[j - 1][0] + (m[j][0] - m[j - 1][0]) * u, m[j - 1][1] + (m[j][1] - m[j - 1][1]) * u);
      }
      left -= seg;
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Where the brush tip is at this progress, in the same coordinates as drawHanzi (or null between strokes). */
export function hanziTip(ch, x, y, size, progress) {
  const P = prepare(ch);
  if (!P) return null;
  for (let i = 0; i < P.strokes.length; i++) {
    const [a, b] = P.spans[i];
    if (progress > a && progress < b) {
      const k = (progress - a) / (b - a);
      const m = P.medians[i];
      let left = P.lens[i] * k;
      for (let j = 1; j < m.length; j++) {
        const seg = Math.hypot(m[j][0] - m[j - 1][0], m[j][1] - m[j - 1][1]);
        if (seg >= left) {
          const u = left / seg;
          const px = m[j - 1][0] + (m[j][0] - m[j - 1][0]) * u;
          const py = m[j - 1][1] + (m[j][1] - m[j - 1][1]) * u;
          return [x + (px * size) / 1024, y + ((900 - py) * size) / 1024];
        }
        left -= seg;
      }
    }
  }
  return null;
}

/**
 * A square red seal with a brushed open ring cut into it: the mark of the game.  seal(ctx, x, y, size, alpha)
 * (x, y) is the centre.
 */
export function seal(ctx, x, y, size, alpha = 1, rot = -0.04) {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = PAL.cinnabar;
  ctx.beginPath();
  ctx.moveTo(-r + r * 0.2, -r);
  ctx.lineTo(r - r * 0.16, -r + r * 0.03);
  ctx.quadraticCurveTo(r + r * 0.03, -r + r * 0.03, r, -r + r * 0.24);
  ctx.lineTo(r - r * 0.03, r - r * 0.2);
  ctx.quadraticCurveTo(r - r * 0.03, r, r - r * 0.24, r);
  ctx.lineTo(-r + r * 0.16, r - r * 0.03);
  ctx.quadraticCurveTo(-r, r - r * 0.03, -r, r - r * 0.24);
  ctx.lineTo(-r + r * 0.03, -r + r * 0.2);
  ctx.quadraticCurveTo(-r + r * 0.03, -r, -r + r * 0.2, -r);
  ctx.fill();
  ctx.strokeStyle = PAL.paperLight;
  ctx.lineWidth = size * 0.085;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, -0.75, Math.PI * 2 - 1.45);
  ctx.stroke();
  // worn patches, as on a real stamp
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (const [px, py, pr] of [[-0.6, 0.5, 0.09], [0.55, -0.62, 0.07], [0.7, 0.66, 0.06], [-0.3, -0.8, 0.05]]) {
    ctx.beginPath();
    ctx.arc(px * r, py * r, pr * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
