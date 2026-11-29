// The one-shot sounds. Each is a function (k, out, t, o) that builds its sound on the kit `k`, connected to `out`,
// starting at time `t`, with the caller's options `o`. SFX at the bottom is the table the engine reads:
//   name: [fn, longest duration in s, target peak in dBFS, reverb send, one line on how it is made]
// The engine scales each sound so its peak lands on the target (src/audio/levels.js holds the measured trims).

import { freq, pitch, TONES, TUNINGS } from './tuning.js';
import { modal, burst, bubble, wobble, perc, swell, line, tc, clamp } from './core.js';

// ------------------------------------------------------------ porcelain

/** Where Ting rings: two octaves above the tones' home octave (D6 1175 Hz ... A6 1762 Hz). */
export const TING_OCTAVE = 2;

/**
 * Ting's ring: a small porcelain bowl, tapped. A struck bowl rings in its (2,0) mode; the next modes of a bowl lie near
 * 2.7x and 5.2x. Because the rim is chipped, the bowl is not quite round, and its main mode is split into two a few
 * cents apart: they beat slowly against each other. That faint waver is the chip, and it is what a perfect bowl lacks.
 * Water lowers the pitch (the scene picks the tone) and damps the ring (a full bowl rings shorter).
 * o: { tone, octave, vel, perfect (no chip: no beat, no strike noise) }
 */
export function ting(k, out, t, o = {}) {
  const tone = o.tone ?? 'zhi';
  const f = pitch(o, 'zhi', TING_OCTAVE);
  const R = k.R;
  const vel = o.vel ?? 1;
  // fuller bowl: shorter ring. zhi (empty) ~0.95 s, jue ~0.8 s, gong (full) ~0.65 s
  const fill = tone === 'gong' ? 1 : tone === 'jue' ? 0.5 : tone === 'zhi' ? 0 : 0.4;
  const d = (0.95 - 0.3 * fill) * (o.long ? 2.2 : 1);
  const hit = 0.85 + 0.3 * R(); // where and how hard the tap falls: the upper modes change a little every time
  const parts = o.perfect
    ? [
        { f, a: 1, d: d * 1.6 },
        { f: f * 2, a: 0.12, d: d * 1.6 },
      ]
    : [
        { f, a: 1, d, bend: 5, bendT: 0.02 },
        { f: f * Math.pow(2, 6.5 / 1200), a: 0.3, d: d * 0.9 }, // the chip's twin
        { f: f * 2.71, a: 0.2 * hit, d: d * 0.32 },
        { f: f * 2.71 * 1.004, a: 0.07 * hit, d: d * 0.3 },
        { f: f * 5.15, a: 0.05 * hit * hit, d: d * 0.12 },
      ];
  let end = modal(k, out, t, parts, { gain: 0.7 * vel, attack: 0.0012 });
  if (!o.perfect) {
    // the fingernail on the glaze: the "t" of ting
    burst(k, out, t, { f: 3200 + 800 * R(), q: 1.2, a: 0.16 * vel, attack: 0.0005, d: 0.012 });
  }
  return end;
}

/** The bowl with something solid in it: the wall cannot ring. A short, low, damped knock. */
function thud(k, out, t, o = {}) {
  const R = k.R;
  modal(k, out, t, [
    { f: 310 * R.detune(40), a: 0.8, d: 0.07, bend: 60, bendT: 0.012 },
    { f: 640 * R.detune(40), a: 0.3, d: 0.04 },
    { f: 1480 * R.detune(60), a: 0.08, d: 0.02 },
  ]);
  return burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 900, q: 0.5, a: 0.5, attack: 0.001, d: 0.045 });
}

/** A ceramic foot landing after a hop: a firm, dry tap with a little weight under it. */
function tok(k, out, t, o = {}) {
  const R = k.R;
  const p = R.detune(70);
  modal(k, out, t, [
    { f: 1060 * p, a: 0.7, d: 0.05 },
    { f: 2380 * p, a: 0.28, d: 0.03 },
    { f: 3900 * p, a: 0.1, d: 0.015 },
    { f: 190, a: 0.5, d: 0.06, bend: 200, bendT: 0.01 },
  ]);
  return burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 700, q: 0.5, a: 0.3, attack: 0.001, d: 0.04 });
}

let stepFoot = 0;
/**
 * A tiny ceramic footfall. Left and right feet differ, and every step varies. o.on: 'stone' (default) | 'wood' | 'soft' | 'wet'.
 */
function step(k, out, t, o = {}) {
  const R = k.R;
  const foot = stepFoot++ & 1;
  const on = o.on || 'stone';
  const p = (foot ? 1.12 : 1) * R.detune(110);
  const tick = on === 'soft' ? 0.15 : on === 'wood' ? 0.6 : 1;
  modal(k, out, t, [
    { f: 1750 * p, a: 0.5 * tick, d: 0.022 },
    { f: 2900 * p, a: 0.16 * tick, d: 0.012 },
  ]);
  if (on === 'wood') modal(k, out, t, [{ f: 230 * R.detune(80), a: 0.6, d: 0.06 }, { f: 410 * R.detune(80), a: 0.2, d: 0.04 }]);
  if (on === 'wet') bubble(k, out, t + 0.01, R.r(700, 1300), 0.3, 0.6);
  return burst(k, out, t, { kind: 'pink', type: 'lowpass', f: on === 'soft' ? 380 : 620, q: 0.5, a: on === 'soft' ? 0.6 : 0.3, attack: 0.0015, d: 0.03 });
}

/** The spring of a hop: a breath of air and a small rising note. */
function hop(k, out, t, o = {}) {
  const g = k.gain(0);
  const stop = perc(g.gain, t, 0.22, 0.02, 0.12);
  const os = k.osc('sine', 420, t, stop);
  os.frequency.setValueAtTime(420, t);
  os.frequency.exponentialRampToValueAtTime(820, t + 0.11);
  os.connect(g).connect(out);
  return burst(k, out, t, { kind: 'pink', f: 500, f1: 1900, q: 1.1, a: 0.5, attack: 0.03, d: 0.13, sweepT: 0.13 });
}

/** Porcelain chipping: a dry snap, the high splinter-ring of the glaze, and the shard skipping away. */
function crack(k, out, t, o = {}) {
  const R = k.R;
  burst(k, out, t, { type: 'highpass', f: 1800, q: 0.7, a: 0.6, attack: 0.0004, d: 0.012 });
  burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 500, q: 0.6, a: 0.5, attack: 0.001, d: 0.04 });
  modal(k, out, t, [
    { f: 2350, a: 0.4, d: 0.11 },
    { f: 3620, a: 0.18, d: 0.07 },
    { f: 6230, a: 0.14, d: 0.05 },
    { f: 8100, a: 0.07, d: 0.03 },
  ]);
  // the shard: two small bounces, each higher and smaller
  let end = t;
  [0.11, 0.2, 0.26].forEach((dt, i) => {
    end = modal(k, out, t + dt, [
      { f: 2700 * (1 + 0.09 * i) * R.detune(30), a: 0.16 / (1 + i), d: 0.09 },
      { f: 5700 * (1 + 0.09 * i), a: 0.05 / (1 + i), d: 0.04 },
    ]);
  });
  return end;
}

/** Two cups touching: porcelain on porcelain. */
function clink(k, out, t, o = {}) {
  const R = k.R;
  const p = R.detune(100);
  modal(k, out, t, [
    { f: 1880 * p, a: 0.5, d: 0.2 },
    { f: 2930 * p, a: 0.22, d: 0.14 },
    { f: 5300 * p, a: 0.1, d: 0.06 },
  ]);
  return burst(k, out, t, { f: 3600, q: 1, a: 0.2, attack: 0.0005, d: 0.01 });
}

// ------------------------------------------------------------ water

function drip(k, out, t, o = {}) {
  const R = k.R;
  const tuned = o.tone || o.hz;
  const f = tuned ? pitch(o, 'zhi', 2) : R.r(900, 1500);
  burst(k, out, t, { f: 2600, q: 1.5, a: 0.07, attack: 0.0005, d: 0.006 });
  return bubble(k, out, t + 0.004, f, 0.6, tuned ? 0 : 0.45);
}

function plop(k, out, t, o = {}) {
  const R = k.R;
  burst(k, out, t, { kind: 'pink', f: 900, f1: 400, q: 0.8, a: 0.3, attack: 0.003, d: 0.07 });
  bubble(k, out, t + 0.012, R.r(240, 300), 0.8, 1.1);
  return bubble(k, out, t + 0.09, R.r(520, 760), 0.2, 0.5);
}

function splash(k, out, t, o = {}) {
  const R = k.R;
  burst(k, out, t, { kind: 'white', f: 1600, f1: 700, q: 0.6, a: 0.42, attack: 0.006, d: 0.3 });
  burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 500, q: 0.6, a: 0.5, attack: 0.004, d: 0.12 });
  let end = t;
  const n = 9;
  for (let i = 0; i < n; i++) end = Math.max(end, bubble(k, out, t + 0.03 + R() * R() * 0.45, R.r(380, 1500), R.r(0.1, 0.3), R.r(0.3, 1)));
  return end;
}

/** The bowl dipping into water and coming up full. */
function scoop(k, out, t, o = {}) {
  const R = k.R;
  burst(k, out, t, { kind: 'pink', f: 700, f1: 1500, q: 0.7, a: 0.3, attack: 0.04, d: 0.22 });
  let end = t;
  [0, 0.07, 0.13, 0.21, 0.3].forEach((dt, i) => {
    end = bubble(k, out, t + dt + R() * 0.02, 300 + i * 90 + R() * 80, 0.42 - i * 0.05, 0.8);
  });
  return end;
}

/**
 * Water running into a vessel. A thin fall of noise, a run of bubbles, and under them the note of the air left in the
 * vessel, which climbs as the water does. o: { dur (1.2), rise (how far that note climbs: 0 none ... 1 an octave) }
 */
function pourInto(k, out, t, o, rise) {
  const R = k.R;
  const dur = clamp(o.dur ?? (o.short ? 0.5 : 1.2), 0.2, 8);
  const end = t + dur + 0.25;
  const src = k.noise('white', t, end);
  const bp = k.filter('bandpass', 2300, 0.8);
  const lp = k.filter('lowpass', 5200, 0.5);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.07, 0.11], [dur * 0.8, 0.09], [dur, 0]]);
  // burble: a slow random wobble on the fall of water
  src.connect(bp).connect(lp).connect(wobble(k, t, end, { kind: 'brown', rate: 0.012, depth: 1.6 })).connect(g).connect(out);
  // the vessel's own note
  const res = k.filter('bandpass', 420, 9);
  res.frequency.setValueAtTime(420, t);
  res.frequency.exponentialRampToValueAtTime(420 * Math.pow(2, rise), t + dur);
  const rg = k.gain(0);
  line(rg.gain, t, [[0, 0], [0.1, 0.5], [dur * 0.85, 0.5], [dur, 0]]);
  src.connect(res).connect(rg).connect(out);
  const n = Math.floor(dur * 16);
  for (let i = 0; i < n; i++) {
    const u = (i + R()) / n;
    bubble(k, out, t + 0.04 + u * (dur - 0.08), (420 + R() * 700) * Math.pow(2, rise * u), R.r(0.1, 0.28), R.r(0.2, 0.8));
  }
  return end;
}
const pour = (k, out, t, o = {}) => pourInto(k, out, t, o, o.rise ?? 0.35);
const fill = (k, out, t, o = {}) => pourInto(k, out, t, { dur: 1.8, ...o }, o.rise ?? 1);

/** A kettle at a rolling boil for a moment. o.dur (2) */
function boil(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 2, 0.3, 10);
  const end = t + dur + 0.3;
  const src = k.noise('brown', t, end);
  const bp = k.filter('bandpass', 260, 0.9);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [dur * 0.3, 0.8], [dur * 0.8, 0.8], [dur + 0.2, 0]]);
  src.connect(bp).connect(wobble(k, t, end, { kind: 'brown', rate: 0.02, depth: 2 })).connect(g).connect(out);
  const n = Math.floor(dur * 22);
  for (let i = 0; i < n; i++) {
    const u = (i + R()) / n;
    const a = Math.sin(Math.PI * Math.min(1, u * 1.15)) * R.r(0.08, 0.3);
    bubble(k, out, t + u * dur, R.r(180, 620), a, R.r(0.3, 1.2));
  }
  return end;
}

/** Steam let go. Kept above the ear's sore band, and soft. o.dur (0.8) */
function hiss(k, out, t, o = {}) {
  const dur = clamp(o.dur ?? 0.8, 0.1, 6);
  const end = t + dur + 0.4;
  const src = k.noise('white', t, end);
  const bp = k.filter('bandpass', 6800, 0.7);
  const hp = k.filter('highpass', 3800, 0.5);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.06, 0.5], [dur * 0.5, 0.36], [dur + 0.3, 0]]);
  bp.frequency.setValueAtTime(7400, t);
  bp.frequency.linearRampToValueAtTime(5600, t + dur);
  src.connect(bp).connect(hp).connect(g).connect(out);
  return end;
}

/**
 * The kettle's whistle: steam through a small hole. An edge tone: mostly one sine with a breath of noise at the same
 * pitch, a second faint tone a little off (two holes never agree), climbing as the pressure builds.
 * o: { tone, octave, dur (1.5) }
 */
export function whistle(k, out, t, o = {}) {
  const f = pitch(o, 'zhi', 2);
  const dur = clamp(o.dur ?? 1.5, 0.2, 8);
  const end = t + dur + 0.35;
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [dur * 0.25, 0.22], [dur * 0.7, 0.3], [dur, 0.25], [dur + 0.25, 0]]);
  const bend = (p) => {
    p.setValueAtTime(-260, t);
    p.setTargetAtTime(0, t, dur * 0.16);
    p.setTargetAtTime(-140, t + dur, 0.09);
  };
  const o1 = k.osc('sine', f, t, end);
  const o2 = k.osc('sine', f * 1.013, t, end);
  const g2 = k.gain(0.22);
  bend(o1.detune);
  bend(o2.detune);
  o1.connect(g);
  o2.connect(g2).connect(g);
  // a nervous flutter: the pressure is never steady
  const fl = k.noise('brown', t, end, 0.05);
  const fg = k.gain(60);
  fl.connect(fg);
  fg.connect(o1.detune);
  fg.connect(o2.detune);
  const n = k.noise('white', t, end);
  const bp = k.filter('bandpass', f, 14);
  bend(bp.detune);
  const ng = k.gain(1.6);
  n.connect(bp).connect(ng).connect(g);
  g.connect(out);
  return end;
}

/** A bamboo water spout (shishi-odoshi): the trickle, the tip, the hollow clack on stone, the water let go. */
function spout(k, out, t, o = {}) {
  const R = k.R;
  for (let i = 0; i < 7; i++) bubble(k, out, t + i * 0.055 + R() * 0.03, R.r(700, 1300) * (1 + i * 0.05), 0.12, 0.5);
  burst(k, out, t + 0.36, { kind: 'pink', f: 500, f1: 1100, q: 1, a: 0.2, attack: 0.05, d: 0.08 });
  clack(k, out, t + 0.52, o);
  burst(k, out, t + 0.56, { kind: 'white', f: 1500, f1: 800, q: 0.7, a: 0.12, attack: 0.02, d: 0.25 });
  let end = t;
  for (let i = 0; i < 4; i++) end = bubble(k, out, t + 0.6 + R() * 0.2, R.r(500, 1000), 0.1, 0.6);
  return Math.max(end, t + 1.1);
}

// ------------------------------------------------------------ bamboo and wood

/** Where bamboo sounds: one octave above the home octave (D5 587 Hz ... B5 991 Hz). */
export const BAMBOO_OCTAVE = 1;

/**
 * A length of bamboo, knocked. A culm is a pipe closed by its nodes: its air sounds the fundamental and the odd
 * harmonics, which is what "hollow" is. Over that, the short dry click of the wall itself.
 * o: { tone, octave, vel }
 */
export function knock(k, out, t, o = {}) {
  const f = pitch(o, 'gong', BAMBOO_OCTAVE) * (o.detune ?? 1);
  const R = k.R;
  const vel = o.vel ?? 1;
  const low = clamp(600 / f, 0.7, 1.8); // big culms ring longer
  const end = modal(k, out, t, [
    { f, a: 1, d: 0.36 * low, bend: 14, bendT: 0.015 },
    { f: f * 3.0, a: 0.2, d: 0.14 * low },
    { f: f * 5.02, a: 0.06, d: 0.07 * low },
    { f: f * 2.0, a: 0.05, d: 0.1 * low },
  ], { gain: 0.6 * vel, attack: 0.0015 });
  burst(k, out, t, { kind: 'pink', f: f * 2.6, q: 2.5, a: 0.5 * vel, attack: 0.0008, d: 0.03 });
  burst(k, out, t, { f: 2600 + 500 * R(), q: 1.2, a: 0.1 * vel, attack: 0.0005, d: 0.008 });
  return end;
}

/** Hollow bamboo on stone, untuned: the spout's knock. */
function clack(k, out, t, o = {}) {
  return knock(k, out, t, { hz: 520 * k.R.detune(60), vel: 1 });
}

/** Knuckles on wood: a door, a table, a lid. */
function tap(k, out, t, o = {}) {
  const R = k.R;
  modal(k, out, t, [
    { f: 190 * R.detune(60), a: 0.8, d: 0.09, bend: 80, bendT: 0.01 },
    { f: 437 * R.detune(60), a: 0.35, d: 0.06 },
    { f: 890 * R.detune(60), a: 0.1, d: 0.03 },
  ]);
  return burst(k, out, t, { kind: 'pink', f: 1100, q: 0.8, a: 0.25, attack: 0.001, d: 0.02 });
}

/**
 * Wood under strain: stick and slip. A train of little releases, never quite even, that speeds up and slows as the
 * strain changes, heard through the wood's own resonances. o: { dur (0.6), pitch (1) }
 */
export function creak(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 0.6, 0.15, 8);
  const p = o.pitch ?? 1;
  const end = t + dur + 0.1;
  const os = k.osc('sawtooth', 40, t, end);
  const steps = Math.max(4, Math.floor(dur * 14));
  os.frequency.setValueAtTime(34 * p, t);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    os.frequency.linearRampToValueAtTime((38 + 70 * Math.sin(Math.PI * u) * R.r(0.5, 1.1) + 14 * R()) * p, t + u * dur);
  }
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.04, 0.5], [dur * 0.7, 0.4], [dur, 0]]);
  const hp = k.filter('highpass', 300, 0.7);
  os.connect(hp);
  for (const [f, q, a] of [[640, 7, 1], [1480, 9, 0.5], [2550, 8, 0.2]]) {
    const bp = k.filter('bandpass', f * p * R.detune(80), q);
    const bg = k.gain(a);
    hp.connect(bp).connect(bg).connect(g);
  }
  g.connect(out);
  return end;
}

// ------------------------------------------------------------ air, paper, small things

/**
 * The scene change: one great brush stroke across paper. Bristles dragging (a low, grainy rush that swells and thins
 * as the brush lifts) and the paper's dry whisper above it. It crosses from left to right.
 */
function sweep(k, out, t, o = {}) {
  const dur = clamp(o.dur ?? 0.95, 0.3, 3);
  const end = t + dur + 0.2;
  const src = k.noise('pink', t, end);
  const bp = k.filter('bandpass', 420, 0.7);
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.linearRampToValueAtTime(1100, t + dur * 0.35);
  bp.frequency.linearRampToValueAtTime(520, t + dur);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [dur * 0.22, 0.9], [dur * 0.55, 0.6], [dur, 0]]);
  // the grain of a dry brush: a fast random flutter in the level
  const grain = wobble(k, t, end, { rate: 0.012, lp: 60, depth: 1.3 });
  src.connect(bp).connect(grain).connect(g).connect(out);
  const paper = k.noise('white', t, end);
  const hp = k.filter('bandpass', 5200, 0.9);
  const pg = k.gain(0);
  line(pg.gain, t, [[0, 0], [dur * 0.3, 0.05], [dur * 0.8, 0.03], [dur, 0]]);
  paper.connect(hp).connect(wobble(k, t, end, { rate: 0.02, lp: 80, depth: 1.5 })).connect(pg).connect(out);
  const pan = out._pan && out._pan.pan;
  if (pan && !Number.isFinite(o.x)) {
    pan.setValueAtTime(-0.45, t);
    pan.linearRampToValueAtTime(0.45, t + dur);
  }
  return end;
}

/**
 * A wet brush writing on paper: softer and darker than the sweep, with the small drag of bristles. One stroke by
 * default (0.5 s); { dur } for a longer one, { strokes: n } for a whole character (strokes of uneven length, a lift
 * between each), which lasts about 0.75 s per stroke.
 */
function brush(k, out, t, o = {}) {
  const R = k.R;
  const n = clamp(o.strokes ?? 1, 1, 12);
  let at = t;
  let end = t;
  for (let i = 0; i < n; i++) {
    const dur = clamp((o.dur ?? 0.5) * (n > 1 ? R.r(0.7, 1.5) : 1), 0.12, 6);
    end = at + dur + 0.15;
    const src = k.noise('pink', at, end);
    const bp = k.filter('bandpass', 520, 0.8);
    bp.frequency.setValueAtTime(R.r(380, 520), at);
    bp.frequency.linearRampToValueAtTime(R.r(700, 950), at + dur * 0.4);
    bp.frequency.linearRampToValueAtTime(R.r(420, 560), at + dur);
    const g = k.gain(0);
    line(g.gain, at, [[0, 0], [Math.min(0.06, dur * 0.3), 0.8], [dur * 0.6, 0.55], [dur, 0]]);
    src.connect(bp).connect(wobble(k, at, end, { rate: 0.01, lp: 45, depth: 1.1 })).connect(g).connect(out);
    // the wet tip touching down
    burst(k, out, at, { kind: 'pink', type: 'lowpass', f: 420, q: 0.5, a: 0.12, attack: 0.004, d: 0.04 });
    at += dur + R.r(0.12, 0.3);
  }
  return end;
}

/** The seal pressed onto paper: the red stamp. A padded thump, and the small stick of the ink letting go. */
function seal(k, out, t, o = {}) {
  modal(k, out, t, [
    { f: 118, a: 0.9, d: 0.12, bend: 300, bendT: 0.012 },
    { f: 262, a: 0.25, d: 0.06 },
  ], { attack: 0.003 });
  burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 1300, q: 0.5, a: 0.45, attack: 0.002, d: 0.035 });
  return burst(k, out, t + 0.13, { f: 1900, q: 1.4, a: 0.05, attack: 0.004, d: 0.03 });
}

/** The interface's small sound, and what an unknown name gets: a soft wooden tick. */
export function tick(k, out, t, o = {}) {
  const R = k.R;
  modal(k, out, t, [
    { f: 820 * R.detune(50), a: 0.5, d: 0.03 },
    { f: 1630 * R.detune(50), a: 0.15, d: 0.015 },
  ], { attack: 0.002 });
  return burst(k, out, t, { kind: 'pink', f: 1200, q: 1, a: 0.2, attack: 0.001, d: 0.012 });
}

function pop(k, out, t, o = {}) {
  const R = k.R;
  const g = k.gain(0);
  const stop = perc(g.gain, t, 0.7, 0.002, 0.07);
  const f = R.r(330, 420);
  const os = k.osc('sine', f, t, stop);
  os.frequency.setValueAtTime(f, t);
  os.frequency.exponentialRampToValueAtTime(f * 2.3, t + 0.03);
  os.connect(g).connect(out);
  return burst(k, out, t, { f: 1500, q: 1, a: 0.12, attack: 0.0005, d: 0.008 });
}

function whoosh(k, out, t, o = {}) {
  const dur = clamp(o.dur ?? 0.45, 0.15, 3);
  return burst(k, out, t, { kind: 'pink', f: 380, f1: 2100, q: 1.3, a: 0.8, attack: dur * 0.45, d: dur * 0.6, sweepT: dur * 0.5 });
}

/** Wings: a few soft beats of pushed air. o.n (4) */
function flap(k, out, t, o = {}) {
  const R = k.R;
  const n = clamp(o.n ?? 4, 1, 12);
  let end = t;
  for (let i = 0; i < n; i++) {
    const tt = t + i * (0.085 + 0.012 * i) + R() * 0.008;
    const a = 0.7 * Math.pow(0.86, i) * R.r(0.8, 1);
    end = burst(k, out, tt, { kind: 'pink', type: 'lowpass', f: 1300, f1: 420, q: 0.8, a, attack: 0.012, d: 0.06, sweepT: 0.05 });
    burst(k, out, tt + 0.03, { kind: 'white', f: 2600, q: 0.8, a: a * 0.05, attack: 0.01, d: 0.03 });
  }
  return end;
}

/** Many wings at once: a flock going up. o.dur (1.6) */
function flutter(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 1.6, 0.4, 6);
  let end = t;
  const n = Math.floor(dur * 26);
  for (let i = 0; i < n; i++) {
    const u = R();
    const a = 0.4 * Math.sin(Math.PI * Math.pow(u, 0.6)) * R.r(0.4, 1);
    end = Math.max(end, burst(k, out, t + u * dur, { kind: 'pink', type: 'lowpass', f: R.r(900, 1700), f1: 400, q: 0.8, a, attack: 0.012, d: 0.055, sweepT: 0.05 }));
  }
  return end;
}

/** Leaves, grass, paper, a sleeve: dry small things moved. */
function rustle(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 0.45, 0.1, 4);
  const end = t + dur + 0.15;
  const src = k.noise('white', t, end);
  const bp = k.filter('bandpass', 5600, 0.6);
  const hp = k.filter('highpass', 2200, 0.5);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [dur * 0.3, 0.16], [dur, 0]]);
  src.connect(bp).connect(hp).connect(wobble(k, t, end, { rate: 0.02, lp: 45, depth: 1.8 })).connect(g).connect(out);
  for (let i = 0; i < 5; i++) burst(k, out, t + R() * dur, { f: R.r(2500, 5000), q: 2, a: 0.05, attack: 0.001, d: 0.01 });
  return end;
}

/** Something round and heavy rolling: a low rumble that turns over and over. o.dur (1) */
function roll(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 1, 0.2, 6);
  const end = t + dur + 0.2;
  const src = k.noise('brown', t, end);
  const lp = k.filter('lowpass', 420, 0.8);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.08, 0.7], [dur * 0.8, 0.6], [dur + 0.1, 0]]);
  const turn = k.osc('sine', 5, t, end);
  turn.frequency.setValueAtTime(4, t);
  turn.frequency.linearRampToValueAtTime(9, t + dur * 0.6);
  turn.frequency.linearRampToValueAtTime(5, t + dur);
  turn.connect(k.gain(0.35)).connect(g.gain);
  src.connect(lp).connect(g).connect(out);
  const n = Math.floor(dur * 9);
  for (let i = 0; i < n; i++) {
    burst(k, out, t + R() * dur, { kind: 'pink', f: R.r(500, 1400), q: 2, a: R.r(0.05, 0.22), attack: 0.001, d: 0.02 });
  }
  return end;
}

/** Stone on stone, a lid pushed aside: a grainy drag. o.dur (0.5) */
function slide(k, out, t, o = {}) {
  const dur = clamp(o.dur ?? 0.5, 0.15, 4);
  const end = t + dur + 0.15;
  const src = k.noise('pink', t, end);
  const bp = k.filter('bandpass', 760, 1.6);
  bp.frequency.setValueAtTime(620, t);
  bp.frequency.linearRampToValueAtTime(980, t + dur);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.05, 0.7], [dur * 0.8, 0.6], [dur, 0]]);
  src.connect(bp).connect(wobble(k, t, end, { rate: 0.03, lp: 90, depth: 1.8 })).connect(g).connect(out);
  return end;
}

/** A few sparks from the fire. */
function crackle(k, out, t, o = {}) {
  const R = k.R;
  let end = t;
  const n = o.n ?? 6;
  for (let i = 0; i < n; i++) end = Math.max(end, spark(k, out, t + R() * R() * 0.6, R.r(0.2, 1)));
  return end;
}
export function spark(k, out, t, a) {
  const R = k.R;
  burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 600, q: 0.6, a: a * 0.4, attack: 0.0006, d: 0.02 });
  return burst(k, out, t, { f: R.r(1300, 3600), q: R.r(1.5, 4), a: a * 0.5, attack: 0.0004, d: R.r(0.004, 0.016) });
}

// ------------------------------------------------------------ bronze and bells

/**
 * The great bell. A temple bell struck by a swinging beam: no clang, a deep padded blow, and then the hum. Its
 * partials are not harmonic (about 1 : 2.07 : 2.95 : 4.16 : 5.43 : 6.8) and each is split in two by the casting's
 * unevenness, so the low ones swell and fade slowly against themselves for as long as the bell sounds.
 * o: { tone, octave, vel }
 */
export function bong(k, out, t, o = {}) {
  const f = pitch(o, 'gong', -2);
  const vel = o.vel ?? 1;
  const L = o.long ?? 1;
  const parts = [];
  const P = [
    [1, 1.0, 13, 0.37],
    [2.0, 0.85, 10, 0.53],
    [2.95, 0.5, 6.5, 0.9],
    [4.16, 0.3, 4, 1.3],
    [5.43, 0.16, 2.6, 0],
    [6.8, 0.09, 1.7, 0],
    [8.3, 0.04, 1.1, 0],
  ];
  for (const [r, a, d, beat] of P) {
    parts.push({ f: f * r, a, d: d * L, attack: 0.012 });
    if (beat) parts.push({ f: f * r + beat, a: a * 0.55, d: d * L * 0.92, attack: 0.012 });
  }
  const end = modal(k, out, t, parts, { gain: 0.36 * vel });
  // the beam: wood on bronze
  burst(k, out, t, { kind: 'brown', type: 'lowpass', f: 300, q: 0.6, a: 0.9 * vel, attack: 0.004, d: 0.12 });
  burst(k, out, t, { kind: 'pink', f: 900, q: 0.8, a: 0.12 * vel, attack: 0.002, d: 0.05 });
  return end;
}

/**
 * The great bell humming in sympathy, unstruck: its lowest partials rise out of nothing and sink again.
 * o: { level 1 | 2 | 3 (each stronger and richer), tone, octave, dur }
 */
function hum(k, out, t, o = {}) {
  const f = pitch(o, 'gong', -2);
  const lv = clamp(o.level ?? 1, 1, 3);
  const dur = o.dur ?? 1.6 + lv * 0.5;
  const amp = [0.4, 0.65, 1][lv - 1];
  const rise = 0.5;
  let end = t;
  const P = [
    [1, 1, 0.37],
    [2.0, 0.9, 0.53],
    [2.95, 0.35 * (lv - 0.5), 0.9],
    [4.16, 0.12 * (lv - 1), 1.3],
  ];
  for (const [r, a, beat] of P) {
    if (a <= 0) continue;
    for (const [df, aa] of [[0, 1], [beat, 0.55]]) {
      const g = k.gain(0);
      const stop = swell(g.gain, t, a * aa * amp * 0.4, rise, dur * 0.3, dur);
      k.osc('sine', f * r + df, t, stop).connect(g).connect(out);
      end = Math.max(end, stop);
    }
  }
  return end;
}

/** Where small bells sound (D6 ...). */
export const BELL_OCTAVE = 2;

/** A small bell or a wind chime: a struck bar's partials (1 : 2.76 : 5.40), bright and quick to thin. o: { tone, octave, vel } */
export function chime(k, out, t, o = {}) {
  const f = pitch(o, 'yu', BELL_OCTAVE) * k.R.detune(4);
  const vel = o.vel ?? 1;
  return modal(k, out, t, [
    { f, a: 1, d: 1.5 },
    { f: f * 1.0025, a: 0.35, d: 1.3 },
    { f: f * 2.76, a: 0.22, d: 0.5 },
    { f: f * 5.4, a: 0.05, d: 0.16 },
  ], { gain: 0.6 * vel, attack: 0.002 });
}

/** High, but not into the band where the ear is sorest: above 3 kHz a note comes down an octave. */
const under3k = (f) => (f > 3000 ? f / 2 : f);

/** One point of light: a single tiny high note. */
function glint(k, out, t, o = {}) {
  const R = k.R;
  const f = under3k(pitch(o, R.pick(TONES), 3)) * R.detune(6);
  return modal(k, out, t, [{ f, a: 0.5, d: 0.35 }, { f: f * 2.01, a: 0.05, d: 0.1 }], { attack: 0.004 });
}

/** A scatter of points of light, on the five tones. o: { dur (0.9), n (10), tuning } */
function shimmer(k, out, t, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 0.9, 0.2, 6);
  const n = clamp(o.n ?? 10, 1, 40);
  let end = t;
  for (let i = 0; i < n; i++) {
    const f = under3k(freq(R.pick(TONES), R.pick([2, 3, 3]), o.tuning)) * (o.tuning === 'pure' ? 1 : R.detune(7));
    end = Math.max(end, modal(k, out, t + ((i + R()) / n) * dur, [{ f, a: R.r(0.15, 0.4), d: R.r(0.25, 0.5) }], { attack: 0.005 }));
  }
  return end;
}

// ------------------------------------------------------------ the Circle

/**
 * The Circle's tone: one sine, exactly on a just ratio. No noise, no waver, no beating, the same every time.
 * o: { tone, octave, dur (1.2), to: 'valley' (bend to the valley's tuning of the same tone: the Circle listening), tuning }
 */
export function pure(k, out, t, o = {}) {
  const tuning = o.tuning ?? 'pure';
  const f = pitch(o, 'gong', 1, 'pure');
  const dur = clamp(o.dur ?? 1.2, 0.05, 120);
  const g = k.gain(0);
  const stop = swell(g.gain, t, 0.5 * (o.vel ?? 1), o.attack ?? 0.12, dur, o.release ?? 0.7);
  const os = k.osc('sine', f, t, stop);
  if (o.to) {
    const name = typeof o.tone === 'string' && TUNINGS.pure[o.tone] ? o.tone : 'gong';
    const f1 = TUNINGS[o.to] ? (f * TUNINGS[o.to][name]) / (TUNINGS[tuning] || TUNINGS.pure)[name] : pitch({ tone: o.to, octave: o.octave }, 'gong', 1, tuning);
    os.frequency.setValueAtTime(f, t + dur * 0.35);
    os.frequency.linearRampToValueAtTime(f1, t + dur * 0.9);
  }
  os.connect(g).connect(out);
  return stop;
}

/**
 * A thing made perfect. What was alive is drawn in (a short breath, rising, cut off), and in its place stands a chord
 * of sines in exact ratios (1 : 3/2 : 2 : 5/2), every part beginning in the same instant and dying at the same rate,
 * which nothing struck by a hand ever does. Then nothing: this sound is given no room to echo in.
 */
function perfect(k, out, t, o = {}) {
  const f = pitch(o, 'gong', 2, 'pure');
  const t1 = t + 0.14;
  burst(k, out, t, { kind: 'pink', f: 500, f1: 3000, q: 2, a: 0.25, attack: 0.13, d: 0.012, sweepT: 0.13 });
  let end = t1;
  for (const [r, a] of [[1, 1], [3 / 2, 0.5], [2, 0.4], [5 / 2, 0.22], [4, 0.06]]) {
    const g = k.gain(0);
    g.gain.setValueAtTime(0, t1);
    g.gain.linearRampToValueAtTime(a * 0.4, t1 + 0.003);
    g.gain.setTargetAtTime(0, t1 + 0.003, tc(0.8));
    // and it does not ring out: it is closed, evenly, like a lid
    g.gain.setValueAtTime(a * 0.4 * Math.exp(-0.55 / tc(0.8)), t1 + 0.55);
    g.gain.linearRampToValueAtTime(0, t1 + 0.6);
    end = t1 + 0.62;
    k.osc('sine', f * r, t1, end).connect(g).connect(out);
  }
  return end;
}

/**
 * A thing coming back to life. The cold chord again, faint; then each of its tones comes apart into two that drift a
 * few cents from each other and begin to beat; a breath comes in under them; a low warm tone opens with a slow waver.
 */
function unperfect(k, out, t, o = {}) {
  const R = k.R;
  const f = pitch(o, 'gong', 1, 'pure');
  const dur = 1.5;
  let end = t;
  for (const [r, a] of [[1, 1], [3 / 2, 0.5], [2, 0.4], [5 / 2, 0.2]]) {
    for (const side of [-1, 1]) {
      const g = k.gain(0);
      const stop = swell(g.gain, t, a * 0.2, 0.12, dur * 0.5, dur * 0.7);
      const os = k.osc('sine', f * r, t, stop);
      // exact at first; then the pair parts, toward the valley's tuning and a little past
      os.detune.setValueAtTime(0, t + 0.25);
      os.detune.linearRampToValueAtTime(side * R.r(5, 11) + (r === 5 / 2 ? 21.5 : 0), t + 1.1);
      os.connect(g).connect(out);
      end = Math.max(end, stop);
    }
  }
  // breath returning
  const n = k.noise('pink', t, t + dur + 0.6);
  const bp = k.filter('bandpass', 500, 0.9);
  bp.frequency.setValueAtTime(380, t);
  bp.frequency.linearRampToValueAtTime(1100, t + 0.8);
  bp.frequency.linearRampToValueAtTime(700, t + dur);
  const ng = k.gain(0);
  line(ng.gain, t, [[0, 0], [0.3, 0.0], [0.85, 0.45], [dur + 0.3, 0]]);
  n.connect(bp).connect(ng).connect(out);
  // warmth: a low tone with a slow, human waver
  const wg = k.gain(0);
  const wstop = swell(wg.gain, t + 0.35, 0.3, 0.4, 0.5, 0.9);
  const w = k.osc('triangle', f / 2, t + 0.35, wstop);
  const vib = k.osc('sine', 4.6, t + 0.35, wstop);
  vib.connect(k.gain(9)).connect(w.detune);
  const wl = k.filter('lowpass', 1200, 0.5);
  w.connect(wl).connect(wg).connect(out);
  return Math.max(end, wstop);
}

// ------------------------------------------------------------ small animals (the pitched croak; voices are in voices.js)

/**
 * A frog's croak, on a tone when asked: a note chopped into fast pulses by the frog's throat, sliding up into place.
 * o: { tone, octave, vel }
 */
export function croak(k, out, t, o = {}) {
  const R = k.R;
  const f = o.tone || o.hz ? pitch(o, 'gong', 1) : R.r(520, 780);
  const dur = o.dur ?? 0.24;
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.015, 0.6], [dur * 0.7, 0.5], [dur, 0]]);
  const end = t + dur + 0.05;
  const car = k.osc('triangle', f, t, end);
  car.frequency.setValueAtTime(f * 0.86, t);
  car.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  const am = k.gain(0.5);
  const pulse = k.osc('sawtooth', R.r(48, 60), t, end);
  pulse.connect(k.gain(0.5)).connect(am.gain);
  const bp = k.filter('bandpass', f * 1.5, 1.2);
  car.connect(am).connect(bp).connect(g).connect(out);
  const lowp = k.filter('lowpass', f * 1.2, 0.7);
  am.connect(lowp).connect(k.gain(0.6)).connect(g);
  return end;
}

// ------------------------------------------------------------ the table

/** name: [fn, longest s, target peak dBFS, send, how it is made] */
export const SFX = {
  ting: [ting, 2.6, -10, 0.2, 'porcelain bowl: a split (2,0) mode that beats faintly (the chip), partials at 2.71x and 5.15x, a 12 ms noise tap. { tone, octave, vel, perfect, long }'],
  thud: [thud, 0.4, -14, 0.08, 'the bowl with something solid in it: damped 310/640 Hz knock and low noise, no ring'],
  tok: [tok, 0.4, -15, 0.12, 'a ceramic foot landing: damped modes at 1.06/2.4/3.9 kHz over a 190 Hz weight'],
  step: [step, 0.3, -27, 0.06, 'tiny ceramic footfall: two damped high modes and a low pat; feet alternate, each step varies. { on: stone | wood | soft | wet }'],
  hop: [hop, 0.5, -20, 0.1, 'a rising sine (420 to 820 Hz) inside a rising breath of noise'],
  scoop: [scoop, 0.9, -16, 0.12, 'five bubbles climbing in pitch and a swell of low noise'],
  pour: [pour, 9, -18, 0.1, 'thin noise, a run of bubbles, and the vessel\'s resonance creeping up. { dur, rise }'],
  fill: [fill, 9, -18, 0.1, 'as pour, but the vessel\'s note climbs an octave: you can hear it fill. { dur, rise }'],
  drip: [drip, 0.6, -18, 0.3, 'one bubble (van den Doel) after a tiny tick; random pitch, or { tone, octave } for a tuned drop'],
  splash: [splash, 1.2, -13, 0.15, 'a falling burst of noise and nine bubbles after it'],
  plop: [plop, 0.7, -14, 0.15, 'one big low bubble (270 Hz, rising) and a small one after'],
  spout: [spout, 1.8, -14, 0.2, 'shishi-odoshi: trickle, tip, the hollow clack, water let go'],
  sweep: [sweep, 3.5, -17, 0.1, 'the scene change: grainy low noise swelling and thinning, a paper whisper above, moving left to right. { dur }'],
  brush: [brush, 12, -20, 0.08, 'a wet brush on paper: a soft low band of grainy noise per stroke, a small touch-down. { dur } one stroke, { strokes: n } a whole character'],
  seal: [seal, 0.5, -13, 0.05, 'padded 118 Hz thump, a slap of low noise, a small sticky release'],
  tick: [tick, 0.2, -24, 0.03, 'soft wooden tick (820 Hz, 30 ms). Also what unknown names play'],
  pop: [pop, 0.3, -16, 0.08, 'a sine sweeping up 2.3x in 30 ms'],
  knock: [knock, 1.2, -11, 0.18, 'tuned bamboo: fundamental + odd harmonics (a stopped pipe), a dry wall click. { tone, octave, vel }'],
  clack: [clack, 1.2, -13, 0.25, 'untuned hollow bamboo on stone (the spout\'s knock alone)'],
  tap: [tap, 0.4, -15, 0.1, 'knuckles on wood: 190/437/890 Hz, damped'],
  creak: [creak, 8.5, -18, 0.12, 'stick-slip: an uneven 35-110 Hz pulse train through three wood resonances. { dur, pitch }'],
  whoosh: [whoosh, 3.5, -18, 0.12, 'a band of pink noise sweeping 380 to 2100 Hz. { dur }'],
  flap: [flap, 1.6, -17, 0.1, 'wing beats: low-passed noise puffs, slowing and fading. { n }'],
  flutter: [flutter, 7, -17, 0.15, 'a flock rising: many wing puffs scattered over { dur }'],
  crack: [crack, 0.8, -13, 0.12, 'porcelain chipping: a dry snap, glaze modes at 2.9/4.4/6.2 kHz, the shard bouncing three times'],
  clink: [clink, 0.5, -17, 0.15, 'two cups touching: short high modes'],
  boil: [boil, 11, -18, 0.05, 'a rolling boil: low rumble and dense low bubbles. { dur }'],
  hiss: [hiss, 7, -26, 0.05, 'steam: noise above 4 kHz, falling a little. { dur }'],
  whistle: [whistle, 9, -20, 0.12, 'the kettle: a sine with a breath of noise at the same pitch and a faint twin 1.3% above, climbing, fluttering. { tone, octave, dur }'],
  crackle: [crackle, 1, -18, 0.05, 'a few sparks: very short resonant noise ticks. { n }'],
  bong: [bong, 17, -8, 0.35, 'the great bell: seven inharmonic partials from D2, the low ones split so they beat slowly; a padded wooden blow. { tone, octave, vel }'],
  hum: [hum, 8, -20, 0.4, 'the bell humming in sympathy: its low partials swelling from nothing. { level 1..3 }'],
  chime: [chime, 2.2, -17, 0.3, 'small bell: bar partials 1 : 2.76 : 5.4 with a faint twin. { tone, octave }'],
  glint: [glint, 0.7, -24, 0.3, 'one point of light: a single high sine, three octaves up'],
  shimmer: [shimmer, 7, -22, 0.35, 'a scatter of glints on the five tones. { dur, n, tuning }'],
  rustle: [rustle, 4.5, -24, 0.08, 'leaves or paper: grainy high noise and a few ticks. { dur }'],
  roll: [roll, 6.5, -17, 0.08, 'low rumble turning over 4-9 times a second, small knocks. { dur }'],
  slide: [slide, 4.5, -19, 0.08, 'stone on stone: grainy band of noise near 800 Hz. { dur }'],
  croak: [croak, 0.5, -16, 0.12, 'frog: a triangle tone chopped at ~55 Hz, sliding up into place. { tone, octave } makes it sing'],
  pure: [pure, 125, -16, 0.1, 'the Circle: one sine on an exact just ratio. { tone, octave, dur, to: \'valley\' bends it to the valley\'s tuning }'],
  perfect: [perfect, 1, -13, 0, 'a breath drawn in and cut; then sines at 1 : 3/2 : 2 : 5/2, all at once, dying evenly, closed after 0.6 s. No reverb'],
  unperfect: [unperfect, 3.2, -15, 0.35, 'the same chord, faint, parting into pairs that beat; breath returns; a low warm tone opens with a waver'],
};
