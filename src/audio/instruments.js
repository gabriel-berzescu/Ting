// The instruments: what note() and the music play. Each maker is (k, out, t, f, o) -> end time, with f in Hz.
// NOTES at the bottom is the table: name: [fn, home octave, tuning, longest s, target peak dBFS, send, how it is made].

import { modal, burst, perc, swell, line, tc, clamp } from './core.js';
import { ting, knock, chime, bong, pure, croak, whistle, TING_OCTAVE, BAMBOO_OCTAVE, BELL_OCTAVE } from './sfx.js';
import { orioleNote, sing, ORIOLE_OCTAVE } from './voices.js';
import { bubble } from './core.js';

/**
 * Guqin: a silk string over a long hollow board, plucked near the bridge. Dark, close, long. The pluck gives every
 * harmonic at once and the high ones die first, so the tone starts bright and mellows; silk has little brilliance to
 * begin with. Two things make it a qin and not a harp: the slide (the left hand glides along the string while it
 * rings, with a whisper of finger on silk) and the harmonics (a finger resting on a node: a bell-clear octave).
 * o: { vel, slide (Hz to glide to), slideAt (s), harmonic, vib, dur (scales the ring) }
 */
export function qin(k, out, t, f, o = {}) {
  const R = k.R;
  const vel = o.vel ?? 0.8;
  const harm = !!o.harmonic;
  const f0 = harm ? f * 2 : f;
  const d = (harm ? 2.4 : 3.4) * clamp(Math.pow(260 / f0, 0.4), 0.55, 1.6) * (o.dur ?? 1);
  const amps = [];
  for (let n = 1; n <= 18; n++) amps.push((Math.abs(Math.sin(n * Math.PI * 0.16)) + 0.05) / Math.pow(n, 1.35));
  const w = harm ? k.wave('qinH', [1, 0.12, 0.05, 0.02]) : k.wave('qin', amps);
  const g = k.gain(0);
  const stop = perc(g.gain, t, 0.55 * vel, 0.004, d);
  const lp = k.filter('lowpass', f0 * 9, 0.5);
  if (!harm) {
    lp.frequency.setValueAtTime(Math.min(f0 * (5 + 6 * vel), 9000), t);
    lp.frequency.setTargetAtTime(clamp(f0 * 2.2, 650, 3000), t, 0.35);
  }
  const oscs = [];
  for (const [dc, a] of [[0, 1], [2.2, 0.45]]) {
    const os = k.osc(w, f0, t, stop);
    // a plucked string starts a touch sharp and settles
    os.detune.setValueAtTime(dc + 9 * vel, t);
    os.detune.setTargetAtTime(dc, t, 0.045);
    os.connect(k.gain(a)).connect(lp);
    oscs.push(os);
  }
  lp.connect(g).connect(out);
  // the nail on silk, and the board answering
  burst(k, out, t, { kind: 'pink', f: harm ? 2200 : 1250, q: 1, a: 0.2 * vel, attack: 0.0015, d: 0.014 });
  if (!harm) modal(k, out, t, [{ f: 176, a: 0.16 * vel, d: 0.11 }, { f: 311, a: 0.07 * vel, d: 0.07 }], { attack: 0.003 });
  if (o.slide && !harm) {
    const at = o.slideAt ?? 0.28;
    const len = 0.16 + 0.1 * R();
    for (const os of oscs) {
      os.frequency.setValueAtTime(f0, t + at);
      os.frequency.exponentialRampToValueAtTime(o.slide, t + at + len);
    }
    // finger on silk
    burst(k, out, t + at, { kind: 'white', f: 2400, q: 1.2, a: 0.022 * vel, attack: len * 0.5, d: len * 0.6 });
  }
  if (o.vib && !harm) {
    // yin: the finger rocking on the string, beginning a moment after the pluck and tiring
    const lfo = k.osc('sine', 5.2 * R.r(0.9, 1.1), t + 0.25, stop);
    const lg = k.gain(0);
    line(lg.gain, t + 0.25, [[0, 0], [0.3, 16], [1.4, 0]]);
    lfo.connect(lg);
    for (const os of oscs) lg.connect(os.detune);
  }
  return stop;
}

/**
 * Xiao: the end-blown bamboo flute. Quiet, hollow, a lot of air. The note is found, not hit: it begins a little under
 * pitch with a puff of breath and rises into place; the vibrato comes late and slowly; the end droops.
 * o: { dur (1.4), vel }
 */
export function xiao(k, out, t, f, o = {}) {
  const R = k.R;
  const dur = clamp(o.dur ?? 1.4, 0.2, 60);
  const vel = o.vel ?? 0.8;
  const att = Math.min(0.16, dur * 0.3);
  const g = k.gain(0);
  const stop = swell(g.gain, t, 0.42 * vel, att, dur - att, 0.32);
  const w = k.wave('xiao', [1, 0.22, 0.13, 0.03, 0.02]);
  const os = k.osc(w, f, t, stop);
  os.detune.setValueAtTime(-38, t);
  os.detune.setTargetAtTime(0, t, 0.05);
  os.detune.setTargetAtTime(-28, t + dur, 0.12);
  const trem = k.gain(1);
  if (dur > 0.7) {
    const lfo = k.osc('sine', 4.5 * R.r(0.92, 1.08), t, stop);
    const lg = k.gain(0);
    line(lg.gain, t, [[0, 0], [0.4, 0], [Math.min(dur, 1.1), 13]]);
    lfo.connect(lg).connect(os.detune);
    const tg = k.gain(0);
    line(tg.gain, t, [[0, 0], [0.4, 0], [Math.min(dur, 1.1), 0.08]]);
    lfo.connect(tg).connect(trem.gain);
  }
  os.connect(k.filter('lowpass', f * 5, 0.5)).connect(trem).connect(g);
  // breath: air that has the note's shape (noise held near the pitch and its octave), strongest at the start
  const n = k.noise('white', t, stop);
  const ng = k.gain(0);
  line(ng.gain, t, [[0, 0], [0.03, 0.55 * vel], [0.18, 0.2 * vel], [dur, 0.16 * vel], [dur + 0.25, 0]]);
  n.connect(k.filter('bandpass', f, 5)).connect(ng);
  n.connect(k.filter('bandpass', f * 2.02, 3)).connect(k.gain(0.5)).connect(ng);
  n.connect(k.filter('bandpass', 5200, 0.7)).connect(k.gain(0.03)).connect(ng);
  ng.connect(g);
  g.connect(out);
  return stop;
}

/**
 * A singing bowl, struck with a padded stick: three partials (1 : 2.71 : 5.15), each a pair a fraction of a hertz
 * apart, so the sound slowly turns as it fades. o: { vel, dur (scales the ring) }
 */
export function bowl(k, out, t, f, o = {}) {
  const vel = o.vel ?? 0.8;
  const L = o.dur ?? 1;
  const R = k.R;
  burst(k, out, t, { kind: 'pink', type: 'lowpass', f: 600, q: 0.5, a: 0.12 * vel, attack: 0.004, d: 0.05 });
  return modal(k, out, t, [
    { f, a: 1, d: 9 * L },
    { f: f + R.r(0.4, 0.8), a: 0.6, d: 8 * L },
    { f: f * 2.71, a: 0.34, d: 4.5 * L },
    { f: f * 2.71 + R.r(0.8, 1.4), a: 0.2, d: 4 * L },
    { f: f * 5.15, a: 0.07, d: 1.6 * L },
  ], { gain: 0.42 * vel, attack: 0.018 });
}

/** A drop falling into still water, on a pitch. */
function drop(k, out, t, f, o = {}) {
  burst(k, out, t, { f: 2600, q: 1.5, a: 0.06, attack: 0.0005, d: 0.006 });
  return bubble(k, out, t + 0.004, f, 0.6 * (o.vel ?? 1), 0);
}

const via = (fn) => (k, out, t, f, o = {}) => fn(k, out, t, { ...o, hz: f });
const voiced = (kind, dur) => (k, out, t, f, o = {}) => sing(k, out, t, kind, f, o.dur ?? dur, { ...o, nofold: true });

/** name: [fn, home octave, tuning, longest s, target peak dBFS, send, how it is made] */
export const NOTES = {
  qin: [qin, -1, 'valley', 7, -14, 0.22, 'guqin: a pluck-shaped spectrum through a closing low-pass, two strings 2 cents apart, nail tick and board thump. { slide: Hz, harmonic, vib, vel }'],
  xiao: [xiao, 1, 'valley', 62, -18, 0.3, 'bamboo flute: a soft wave that scoops up into pitch, late vibrato, breath noise held at the note. { dur, vel }'],
  bowl: [bowl, 0, 'valley', 12, -16, 0.35, 'singing bowl: partials 1 : 2.71 : 5.15 in slowly beating pairs, padded strike. { vel, dur }'],
  bell: [via(chime), BELL_OCTAVE, 'valley', 2.2, -18, 0.3, 'small bell (the chime)'],
  bamboo: [via(knock), BAMBOO_OCTAVE, 'valley', 1.2, -11, 0.18, 'the tuned bamboo (same as sfx knock)'],
  ting: [via(ting), TING_OCTAVE, 'valley', 2.6, -10, 0.2, 'the bowl\'s own ring on any tone'],
  bronze: [via(bong), -2, 'valley', 17, -8, 0.35, 'the great bell on any tone'],
  pure: [via(pure), 1, 'pure', 125, -16, 0.1, 'the Circle\'s sine, just intonation. { dur }'],
  oriole: [(k, out, t, f, o = {}) => orioleNote(k, out, t, f, o), ORIOLE_OCTAVE, 'valley', 1.2, -15, 0.3, 'one whistled note, sliding up into place. { dur }'],
  frog: [via(croak), 1, 'valley', 0.6, -16, 0.12, 'a croak on a tone'],
  kettle: [via(whistle), 2, 'valley', 9, -20, 0.12, 'the kettle\'s whistle on a tone. { dur }'],
  drop: [drop, 2, 'valley', 0.6, -18, 0.35, 'a tuned drop of water'],
  mushroom: [voiced('mushroom', 1.2), 1, 'valley', 62, -18, 0.35, 'three small voices singing "oo" together, a few cents apart. { dur }'],
};

export { sing };
