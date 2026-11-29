// The spirits' voices: wordless, mouth-made, each one a character.
//
// A voice is a buzzing source (the folds) and a breath of noise, sent through three moving band-pass filters (the
// mouth: formants), and shaped syllable by syllable: a pitch that glides, a vowel that opens or closes, an onset that
// stands in for a consonant (a murmur for m, a low start for b and w, a puff for h, a tick of noise for t and k).
// A kind's preset says who is speaking (how big the mouth, how high and how rough the voice, how fast, which sounds it
// likes); a mood writes the little sentence (how many syllables, where the pitch goes). Unknown kinds get a preset
// drawn from the hash of their name, so every new spirit has a voice of its own, the same each time.
//
// A few are not mouths at all and have their own makers: the jackdaw (a real bird's call), the oriole (a whistled
// phrase), the cricket (wing pulses), the Circle (sines in exact ratios, until it learns better).

import { step, freq } from './tuning.js';
import { modal, burst, bubble, perc, swell, line, tc, clamp, hash, mulberry, dice } from './core.js';

/** F1 F2 F3 of the vowels for a mouth of human size. x is the neutral "uh". */
const VOWELS = {
  a: [730, 1090, 2440],
  e: [530, 1840, 2480],
  i: [290, 2250, 2900],
  o: [570, 840, 2410],
  u: [320, 870, 2240],
  x: [500, 1400, 2450],
};

export const MOODS = ['wake', 'chat', 'happy', 'grumpy', 'sad', 'surprised', 'sleepy', 'laugh', 'yes', 'no'];

// f: home pitch (Hz). size: mouth scale (formants are multiplied by it: small creatures > 1, great ones < 1).
// wave, tilt: the buzz and how dull it is (a low-pass, Hz). breath: share of noise. rate: slowness (multiplies durations).
// vowels, on: the sounds it likes (onsets: - none, b d plosive, m murmur, w glide, h puff, t k tick, s hush, ' glottal catch).
// vib: [Hz, cents]. range: how far the pitch moves (1 = as written). bias: semitones the voice drifts per syllable.
// lv: dB offset from the common level. send: how much room. fx: what makes it not a mouth.
const P = (f, size, wave, tilt, breath, rate, vowels, on, more = {}) => ({ f, size, wave, tilt, breath, rate, vowels, on, vib: [5.2, 10], range: 1, bias: 0, lv: 0, send: 0.14, q: 6, fx: {}, ...more });

export const VOICES = {
  cup: P(430, 1.38, 'sawtooth', 3000, 0.04, 0.9, 'eia', 'bdm-', { range: 0.9, fx: { nasal: 0.5, ring: [2300, 0.05] } }),
  kettle: P(520, 1.28, 'sawtooth', 3400, 0.3, 0.72, 'ieax', 'tdbs', { vib: [7, 14], fx: { nasal: 0.8, puff: 0.5 } }),
  stove: P(108, 0.74, 'sawtooth', 900, 0.12, 1.5, 'oua', 'mbw-', { vib: [4, 8], range: 0.8, send: 0.1 }),
  ladle: P(292, 1.05, 'triangle', 2600, 0.08, 1.12, 'aoe', 'mwn-', { vib: [5, 16], wave2: 'sawtooth' }),
  broom: P(236, 1.1, 'sawtooth', 2500, 0.7, 0.84, 'axi', 'hst-', { vib: [0, 0], fx: { whisper: 0.6 } }),
  candle: P(610, 1.62, 'triangle', 2800, 0.25, 1.0, 'iue', 'hw-', { lv: -3, fx: { tremolo: [9, 0.3] } }),
  spoon: P(690, 1.5, 'sawtooth', 3600, 0.03, 0.78, 'iea', 'tdk', { fx: { ring: [3100, 0.14] } }),
  lid: P(470, 1.3, 'square', 2600, 0.05, 0.9, 'aex', 'bdk', { fx: { ring: [1650, 0.18], tremolo: [23, 0.35] } }),
  stone: P(62, 0.6, 'sawtooth', 520, 0.05, 2.2, 'oux', "m'-", { vib: [0, 0], range: 0.5, fx: { jitter: 90 }, send: 0.12 }),
  frog: P(176, 1.0, 'sawtooth', 1900, 0.04, 0.9, 'oa', 'wbg', { range: 1.2, fx: { tremolo: [46, 0.75] } }),
  snail: P(770, 2.0, 'triangle', 3000, 0.1, 1.75, 'ui', 'mw-', { lv: -5, vib: [3.5, 22], range: 0.7, glide: 1 }),
  well: P(84, 0.62, 'sawtooth', 700, 0.14, 1.6, 'ou', 'whm', { range: 0.7, send: 0.5, fx: { echo: [0.23, 0.48], drops: 1 } }),
  lantern: P(96, 0.7, 'sawtooth', 800, 0.2, 1.5, 'oxa', 'hm-', { vib: [4.3, 45], range: 0.7, fx: { jitter: 50 } }),
  bamboo: P(262, 1.0, 'square', 1700, 0.06, 0.95, 'oua', 'tkd', { vib: [0, 0], fx: { knock: 1 } }),
  wind: P(520, 1.0, 'noise', 3000, 1, 1.5, 'uoi', 'h-', { range: 1.6, lv: -2, send: 0.3, glide: 1 }),
  mushroom: P(524, 1.5, 'triangle', 2400, 0.08, 1.05, 'uoa', 'mb-', { vib: [5, 12], fx: { choir: 3 }, send: 0.3, wave2: 'sawtooth' }),
  elder: P(148, 0.95, 'sawtooth', 1500, 0.5, 1.5, 'oaxe', 'hmw', { vib: [4.6, 40], range: 0.8, fx: { wheeze: 1 }, send: 0.25 }),
  pine: P(70, 0.66, 'sawtooth', 900, 0.08, 2.0, 'ao', "-'h", { vib: [0, 0], range: 0.6, fx: { jitter: 140, creak: 1 }, send: 0.2 }),
  axe: P(205, 1.0, 'sawtooth', 2600, 0.1, 1.2, 'exu', "dn'", { bias: -1.6, fx: { tremolo: [71, 0.5], scrape: 1 } }),
  carp: P(232, 1.1, 'triangle', 700, 0.02, 1.0, 'ou', 'bw', { vib: [0, 0], wave2: 'sawtooth', fx: { bubbles: 2 } }),
  dragon: P(338, 1.2, 'sawtooth', 3000, 0.1, 0.85, 'aioe', 'wbl', { vib: [6.5, 22], range: 1.3, bias: 1, fx: { bubbles: 1, choir: 2 }, send: 0.25 }),
  lion: P(102, 0.7, 'sawtooth', 1500, 0.12, 1.1, 'aox', 'ghb', { range: 0.9, fx: { tremolo: [28, 0.55], silly: 1 } }),
  bell: P(55, 0.56, 'sawtooth', 600, 0.03, 2.4, 'ou', 'bmd', { vib: [1.1, 10], range: 0.35, send: 0.45, fx: { bronze: 1 } }),
  pebble: P(560, 1.7, 'square', 3200, 0.04, 0.7, 'iex', 'tkd', { vib: [0, 0], fx: { ring: [2700, 0.02] } }),
  turtle: P(128, 0.86, 'triangle', 1100, 0.2, 1.8, 'uox', 'mnh', { vib: [3.5, 12], range: 0.6, wave2: 'sawtooth' }),
  hedgehog: P(378, 1.3, 'sawtooth', 2600, 0.45, 0.8, 'xiu', 'hnt', { fx: { sniff: 1 } }),
  spider: P(655, 1.8, 'triangle', 3200, 0.5, 0.82, 'ix', 'tks', { lv: -4, vib: [0, 0], fx: { ring: [3900, 0.03] } }),
  firefly: P(1080, 2.2, 'sine', 4000, 0.02, 1.2, 'ui', '-w', { lv: -5, vib: [3, 14], raw: 1, slow: 1, send: 0.3 }),
  circle: P(freq('gong', 0, 'pure'), 0.9, 'triangle', 1800, 0.06, 1.5, 'ou', '-m', { vib: [4.4, 9], range: 0.8, send: 0.35, wave2: 'sawtooth' }),
};

/** The preset of a kind; an unknown kind's is drawn from its name. */
export function presetOf(kind) {
  if (VOICES[kind]) return VOICES[kind];
  const R = dice(mulberry(hash('voice:' + kind)));
  const f = 90 * Math.pow(8, R());
  const size = clamp(0.7 + 0.9 * Math.log2(f / 90) / 3 + R.r(-0.15, 0.15), 0.6, 2.1);
  const vs = 'aeioux';
  const os = "bdmwhtk-'";
  const take = (s, n) => {
    let r = '';
    for (let i = 0; i < n; i++) r += s[Math.floor(R() * s.length)];
    return r;
  };
  return P(f, size, R.pick(['sawtooth', 'sawtooth', 'triangle', 'square']), R.r(900, 3200) * Math.sqrt(size), R.r(0, 0.4), R.r(0.75, 1.6), take(vs, 3), take(os, 3), {
    vib: [R.r(3.5, 7), R.r(0, 25)],
    range: R.r(0.6, 1.3),
    wave2: 'sawtooth',
  });
}

// ------------------------------------------------------------ what is said

/**
 * A mood's little sentence. Pitches are semitones from the kind's home pitch; durations are seconds before `rate`.
 * R is a seeded dice: the same kind and mood (and variant) say the same thing every time.
 */
function utter(Pz, mood, R) {
  const v = () => R.pick(Pz.vowels.split(''));
  const on = () => R.pick(Pz.on.split(''));
  const S = (o, vv, p0, p1, d, more) => ({ on: o, v: vv, p0, p1, d, a: 1, gap: 0.03, ...more });
  switch (mood) {
    case 'wake':
      return [S('m', 'x', -3, -2, 0.2, { a: 0.6, gap: 0.05 }), S(R.pick(['-', 'h']), R.pick(['a', 'o']), -1, 5, 0.3)];
    case 'happy':
      return [S(on(), v(), 0, 2, 0.12), S(on(), v(), 4, 5, 0.12), S(on(), R.pick(['a', 'i', 'e']), 7, 10, 0.26, { v2: 'i' })];
    case 'grumpy':
      return [S(on(), R.pick(['x', 'o', 'u']), -2, -4, 0.24, { growl: 1 }), S(R.pick(['m', "'"]), R.pick(['x', 'u']), -5, -8, 0.3, { growl: 1 })];
    case 'sad':
      return [S(R.pick(['m', 'h', '-']), R.pick(['o', 'u']), 3, 1, 0.34, { a: 0.8, gap: 0.08 }), S('-', R.pick(['u', 'x']), 0, -5, 0.55, { a: 0.7, soft: 1 })];
    case 'surprised':
      return [S(R.pick(['h', "'"]), R.pick(['o', 'a']), 0, 11, 0.2, { v2: 'a', a: 1.1 })];
    case 'sleepy':
      return [S('m', R.pick(['x', 'u']), 0, -2, 0.5, { a: 0.7, soft: 1, gap: 0.06 }), S('-', 'u', -2, -8, 0.75, { a: 0.5, soft: 1 })];
    case 'laugh': {
      const n = R.i(4, 6);
      const vv = R.pick(['a', 'e', 'i', 'a']);
      const out = [];
      for (let i = 0; i < n; i++) out.push(S('h', vv, 8 - i * 1.6, 6.5 - i * 1.6, 0.085, { gap: 0.055, a: 1 - i * 0.08 }));
      return out;
    }
    case 'yes':
      return [S('m', 'x', -2, -2, 0.13, { gap: 0.04 }), S(R.pick(['m', 'h']), R.pick(['x', 'a']), 3, 5, 0.22)];
    case 'no':
      return [S("'", 'x', 3, 3, 0.13, { gap: 0.07, stop: 1 }), S("'", R.pick(['x', 'o']), -2, -4, 0.22)];
    default: {
      // chat: three or four syllables wandering, the last one turning up or down
      const n = R.i(3, 4);
      const out = [];
      let p = R.r(-1, 2);
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        const to = last ? p + R.pick([-4, -3, 3, 4]) : p + R.r(-2, 2);
        out.push(S(on(), v(), p, to, last ? 0.22 : R.r(0.11, 0.17), last && R.chance(0.4) ? { v2: v() } : {}));
        p = to + R.r(-2, 3);
      }
      return out;
    }
  }
}

// ------------------------------------------------------------ the mouth

/**
 * Speak syllables `U` with preset `Pz` at home pitch `base`. Returns the end time.
 * A syllable: { on, v, v2, p0, p1, d, gap, a, att, rel, growl, soft, stop }.
 */
function speak(k, out, t, Pz, U, base, o = {}) {
  const R = k.R;
  const fx = Pz.fx || {};
  const rate = (Pz.rate || 1) * (o.rate ?? 1);
  const size = Pz.size * (o.size ?? 1);
  let total = 0;
  for (const s of U) total += s.d * rate + (s.gap ?? 0.03) * rate;
  const tail = fx.echo ? 1.6 : 0.25;
  const end = t + total + tail;
  const noisy = Pz.wave === 'noise';

  // the source
  const src = k.gain(1);
  const oscs = [];
  const nv = fx.choir || 1;
  if (noisy) {
    const n = k.noise('pink', t, end);
    const whistle = k.filter('bandpass', base, 5);
    n.connect(whistle).connect(src);
    src.gain.value = 5;
    oscs.push({ frequency: whistle.frequency, detune: whistle.detune });
  } else {
    for (let i = 0; i < nv; i++) {
      const os = k.osc(Pz.wave, base, t, end);
      os.detune.value = nv > 1 ? (i - (nv - 1) / 2) * 9 + R.r(-2, 2) : 0;
      os.connect(src);
      oscs.push(os);
      if (Pz.wave2) {
        // a little of a brighter wave under a soft one: enough edge for the mouth to shape
        const o2 = k.osc(Pz.wave2, base, t, end);
        o2.detune.value = os.detune.value;
        o2.connect(k.gain(0.3)).connect(src);
        oscs.push(o2);
      }
    }
    src.gain.value = 1 / Math.sqrt(nv);
  }
  const tilt = k.filter('lowpass', Pz.tilt, 0.5);
  const amp = k.gain(0);
  src.connect(tilt).connect(amp);
  const mouth = k.gain(1);
  amp.connect(mouth);
  // breath: some rides with the voice, some is free for puffs and whispers
  const breath = k.noise('white', t, end);
  const bTilt = k.filter('lowpass', 5000, 0.5);
  breath.connect(bTilt);
  if (Pz.breath > 0 && !noisy) bTilt.connect(k.gain(Pz.breath * 0.5)).connect(amp);
  const puff = k.gain(0);
  bTilt.connect(puff).connect(mouth);

  const post = k.gain(1);
  const F = [];
  if (Pz.raw) {
    amp.connect(post);
  } else {
    const fg = [1, 0.6, fx.nasal ? 0.22 : 0.3];
    for (let i = 0; i < 3; i++) {
      const bp = k.filter('bandpass', 500 * (i + 1), i === 0 ? Pz.q * 0.7 : Pz.q);
      mouth.connect(bp).connect(k.gain(fg[i])).connect(post);
      F.push(bp.frequency);
    }
    // the chest: what is below the first formant still reaches the air a little
    const chest = k.filter('lowpass', 420 * size, 0.6);
    amp.connect(chest).connect(k.gain(0.22)).connect(post);
    if (fx.nasal) {
      // a pinched nose: a fixed resonance near 1 kHz and less of the open mouth
      const nb = k.filter('bandpass', 1050 * size, 8);
      mouth.connect(nb).connect(k.gain(fx.nasal * 0.7)).connect(post);
    }
  }
  // consonant ticks and hushes bypass the mouth
  const cons = k.filter('bandpass', 4000, 1.4);
  const cg = k.gain(0);
  breath.connect(cons).connect(cg).connect(post);

  let last = post;
  if (fx.tremolo || U.some((s) => s.growl)) {
    const tr = k.gain(1);
    const [hz, depth] = fx.tremolo || [31, 0];
    const lfo = k.osc('sawtooth', hz * R.r(0.95, 1.05), t, end);
    const lg = k.gain(depth * 0.5);
    lfo.connect(lg).connect(tr.gain);
    tr.gain.value = 1 - depth * 0.5;
    // a growl is a tremolo that belongs to a syllable
    let tt = t;
    for (const s of U) {
      if (s.growl && !fx.tremolo) {
        lg.gain.setValueAtTime(0.4, tt);
        lg.gain.setValueAtTime(0, tt + s.d * rate);
      }
      tt += (s.d + (s.gap ?? 0.03)) * rate;
    }
    last.connect(tr);
    last = tr;
  }
  last.connect(out);
  if (fx.echo && k.ac.createDelay) {
    const [dt, fb] = fx.echo;
    const dl = k.ac.createDelay(1);
    dl.delayTime.value = dt;
    const fbg = k.gain(fb);
    const lp = k.filter('lowpass', 1300, 0.5);
    last.connect(dl);
    dl.connect(lp).connect(fbg).connect(dl);
    dl.connect(k.gain(0.7)).connect(out);
    // close the loop's mouth at the end, so nothing circles on
    fbg.gain.setValueAtTime(fb, end - 0.3);
    fbg.gain.linearRampToValueAtTime(0, end - 0.05);
  }

  // vibrato and the unsteadiness of old or rough voices
  const [vHz, vCents] = Pz.vib || [0, 0];
  if (vCents > 0 && vHz > 0) {
    const lfo = k.osc('sine', vHz * R.r(0.92, 1.08), t, end);
    const lg = k.gain(0);
    lg.gain.setValueAtTime(vCents * 0.25, t);
    lg.gain.linearRampToValueAtTime(vCents, t + Math.min(total, 0.5));
    lfo.connect(lg);
    for (const os of oscs) lg.connect(os.detune);
  }
  if (fx.jitter) {
    const j = k.noise('white', t, end, 0.004);
    const jg = k.gain(fx.jitter);
    j.connect(jg);
    for (const os of oscs) jg.connect(os.detune);
  }

  // the syllables
  let ts = t;
  let prevV = null;
  const A = amp.gain;
  A.setValueAtTime(0, t);
  const setF = (vow, at, glide, scale = [1, 1, 1]) => {
    const f = VOWELS[vow] || VOWELS.x;
    for (let i = 0; i < F.length; i++) {
      const hz = Math.min(f[i] * size * scale[i], k.sr * 0.4);
      if (glide <= 0) F[i].setValueAtTime(hz, at);
      else F[i].setTargetAtTime(hz, at, glide);
    }
  };
  U.forEach((s, idx) => {
    const d = s.d * rate;
    const te = ts + d;
    const a = (s.a ?? 1) * 0.5;
    const drift = (Pz.bias || 0) * idx;
    const hz = (p) => base * Math.pow(2, ((p * (Pz.range ?? 1) + drift) / 12));
    const slow = Pz.slow || s.soft;
    let att = s.att ?? (slow ? Math.min(0.12, d * 0.4) : 0.03);
    let rel = s.rel ?? Math.min(slow ? 0.2 : 0.06, d * 0.4);
    let open = ts; // when the mouth is open on the vowel
    let murmur = false;
    const c = s.on;
    if (c === 'b' || c === 'd' || c === 'g') {
      att = 0.009;
      setF(s.v, ts, 0, c === 'b' ? [0.45, 0.7, 0.9] : c === 'd' ? [0.45, 1.25, 1] : [0.5, 1.1, 0.8]);
      setF(s.v, ts + 0.004, 0.016);
    } else if (c === 'm' || c === 'n' || c === 'l') {
      const m = Math.min(0.07 * rate, d * 0.4);
      setF('u', ts, 0, c === 'm' ? [0.8, 1.1, 1] : [0.8, 1.7, 1]);
      A.setValueAtTime(0, ts);
      A.linearRampToValueAtTime(a * (c === 'l' ? 0.5 : 0.32), ts + 0.02);
      A.setValueAtTime(a * (c === 'l' ? 0.5 : 0.32), ts + m);
      open = ts + m;
      murmur = true;
      att = 0.02;
      setF(s.v, open, 0.014);
    } else if (c === 'w') {
      att = 0.05;
      setF('u', ts, 0, [0.9, 0.8, 1]);
      setF(s.v, ts + 0.01, 0.035);
    } else if (c === 'h' || c === 's') {
      const hush = c === 's' ? 0.07 : 0.05;
      if (c === 's') {
        cons.frequency.setValueAtTime(Math.min(5200 * Math.sqrt(size), 7000), ts);
        line(cg.gain, ts, [[0, 0], [0.015, 0.1], [hush, 0.06], [hush + 0.03, 0]]);
      } else {
        line(puff.gain, ts, [[0, 0], [0.012, 0.5], [hush, 0.3], [hush + 0.04, 0]]);
      }
      setF(s.v, ts, prevV ? 0.02 : 0);
      open = ts + hush * 0.7;
      att = 0.04;
    } else if (c === 't' || c === 'k') {
      cons.frequency.setValueAtTime(Math.min((c === 't' ? 4300 : 2100) * Math.sqrt(size), 6500), ts);
      line(cg.gain, ts, [[0, 0], [0.002, 0.16], [0.014, 0.03], [0.03, 0]]);
      setF(s.v, ts, 0, c === 't' ? [0.6, 1.2, 1] : [0.6, 1.05, 0.85]);
      setF(s.v, ts + 0.01, 0.014);
      open = ts + 0.012;
      att = 0.01;
    } else if (c === "'") {
      att = 0.005;
      setF(s.v, ts, 0);
    } else {
      setF(s.v, Math.max(t, ts - 0.02), prevV ? (Pz.glide ? 0.07 : 0.03) : 0);
    }
    if (s.v2) setF(s.v2, open + (te - open) * 0.4, (te - open) * 0.22);
    if (s.stop) rel = 0.012;
    att = Math.min(att, (te - open) * 0.45);
    rel = Math.min(rel, (te - open) * 0.45);
    if (!murmur) A.setValueAtTime(0, open);
    A.linearRampToValueAtTime(a, open + att);
    A.linearRampToValueAtTime(a * (slow ? 0.9 : 0.75), te - rel);
    A.linearRampToValueAtTime(0, te);
    // pitch
    for (const os of oscs) {
      const fq = os.frequency;
      if (Pz.glide && idx > 0) fq.linearRampToValueAtTime(hz(s.p0), ts + Math.min(0.08, d * 0.3));
      else fq.setValueAtTime(hz(s.p0), ts);
      fq.linearRampToValueAtTime(hz(s.p1), te);
    }
    // the things that are not a mouth
    if (fx.ring) modal(k, out, open, [{ f: fx.ring[0] * R.detune(60), a: 0.12 * a, d: fx.ring[1] + 0.04 }, { f: fx.ring[0] * 1.52, a: 0.05 * a, d: fx.ring[1] * 0.6 + 0.02 }]);
    if (fx.knock) {
      modal(k, out, open, [{ f: hz(s.p0) * 2, a: 0.3 * a, d: 0.07 }, { f: hz(s.p0) * 6, a: 0.07 * a, d: 0.03 }]);
      burst(k, out, open, { kind: 'pink', f: 1500, q: 2, a: 0.2 * a, attack: 0.001, d: 0.015 });
    }
    if (fx.bubbles) for (let i = 0; i < fx.bubbles; i++) bubble(k, out, ts + R() * d, R.r(500, 1400), 0.12 * a, 0.7);
    if (fx.drops && R.chance(0.6)) bubble(k, out, te + R() * 0.3, R.r(900, 1500), 0.1, 0.4);
    if (fx.scrape) burst(k, out, ts, { f: R.r(2400, 3400), q: 6, a: 0.08 * a, attack: 0.004, d: 0.05 });
    if (fx.puff && R.chance(fx.puff)) burst(k, out, te - 0.01, { type: 'highpass', f: 4200, q: 0.6, a: 0.05 * a, attack: 0.01, d: 0.06 });
    if (fx.sniff && idx === 0) {
      burst(k, out, ts - 0.16, { f: 1900, f1: 3000, q: 1.6, a: 0.12, attack: 0.03, d: 0.03 });
      burst(k, out, ts - 0.07, { f: 2100, f1: 3200, q: 1.6, a: 0.14, attack: 0.03, d: 0.03 });
    }
    if (fx.wheeze) burst(k, out, ts, { f: 2300 * R.detune(100), q: 14, a: 0.05 * a, attack: d * 0.3, d: d * 0.5 });
    if (fx.creak && idx === 0) {
      // the pine's voice begins in its wood
      const cr = k.gain(0.5);
      cr.connect(out);
      creakInto(k, cr, ts - 0.05, d + 0.2);
    }
    if (fx.bronze) modal(k, out, open, [{ f: base * 2 * 2.0, a: 0.1 * a, d: 1.2 }, { f: base * 2 * 2.95, a: 0.06 * a, d: 0.8 }, { f: base * 2 * 4.16, a: 0.03 * a, d: 0.5 }], { attack: 0.01 });
    if (fx.whisper) line(puff.gain, ts, [[0, 0], [0.03, fx.whisper * 0.35 * a], [Math.max(0.04, d - 0.03), fx.whisper * 0.25 * a], [d, 0]]);
    prevV = s.v2 || s.v;
    ts = te + (s.gap ?? 0.03) * rate;
  });
  return end;
}

function creakInto(k, out, t, dur) {
  const R = k.R;
  const end = t + dur + 0.1;
  const os = k.osc('sawtooth', 30, t, end);
  os.frequency.setValueAtTime(26, t);
  const n = Math.max(3, Math.floor(dur * 10));
  for (let i = 1; i <= n; i++) os.frequency.linearRampToValueAtTime(24 + 40 * R(), t + (i / n) * dur);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.05, 0.5], [dur * 0.7, 0.35], [dur, 0]]);
  const hp = k.filter('highpass', 250, 0.7);
  os.connect(hp);
  for (const [f, q, a] of [[520, 8, 1], [1180, 9, 0.5]]) hp.connect(k.filter('bandpass', f * R.detune(80), q)).connect(k.gain(a)).connect(g);
  g.connect(out);
}

// ------------------------------------------------------------ the ones that are not mouths

/**
 * One "tchack" of a jackdaw (Coloeus monedula). Held to measurements of real birds: the contact call is 157 ± 22 ms
 * long with a mean fundamental of 709 ± 116 Hz, falling, with a turn part-way (Szipl, Baotic & Kotrschal 2025, Animal
 * Cognition 29:2); the contour is the one used by the jackdaw in the CHIMERA synth (800 -> 715 Hz in 85 ms, then faster
 * down to 580 Hz), whose mean is that 709 Hz. A songbird's syrinx has two sides, here two buzzes a hair apart; the beak
 * snaps open and shut, which moves the upper resonance; the windpipe (9 cm) gives the fixed ones.
 * pitch: scales the call. noisy: the other form of the call, which starts clear and turns rough.
 */
export function tchack(k, out, t, pitch = 1, noisy = false, a = 1, len = 1) {
  const R = k.R;
  const d = 0.157 * len;
  const end = t + d + 0.05;
  const src = k.gain(0.5);
  const w = k.wave('syrinx', [1, 0.9, 0.75, 0.6, 0.5, 0.4, 0.3, 0.22, 0.16, 0.12, 0.08, 0.05]);
  for (const side of [0, 1]) {
    const os = k.osc(w, 800 * pitch, t, end);
    os.frequency.setValueAtTime(800 * pitch, t);
    os.frequency.linearRampToValueAtTime(715 * pitch, t + d * 0.54);
    os.frequency.linearRampToValueAtTime(580 * pitch, t + d);
    os.detune.setValueAtTime(side * 18, t);
    if (noisy) {
      os.detune.linearRampToValueAtTime(side * 18, t + d * 0.45);
      os.detune.linearRampToValueAtTime(side * 150 + R.r(-30, 30), t + d);
      const j = k.noise('white', t + d * 0.4, end, 0.03);
      j.connect(k.gain(260)).connect(os.detune);
    }
    os.connect(src);
  }
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.006, a * 0.6], [d * 0.5, a * 0.5], [d - 0.014, a * 0.36], [d, 0]]);
  const mix = k.gain(1);
  // windpipe: a 9 cm tube closed at the syrinx, about 950 and 2850 Hz; the beak's cavity opens from 1.25 to 1.95 kHz and back
  const beak = k.filter('bandpass', 1250, 3.5);
  beak.frequency.setValueAtTime(1250, t);
  beak.frequency.linearRampToValueAtTime(1950, t + 0.045 * len);
  beak.frequency.setValueAtTime(1950, t + d * 0.73);
  beak.frequency.linearRampToValueAtTime(1450, t + d);
  src.connect(beak).connect(k.gain(1)).connect(mix);
  src.connect(k.filter('bandpass', 950, 4)).connect(k.gain(0.55)).connect(mix);
  src.connect(k.filter('bandpass', 2850, 5)).connect(k.gain(0.22)).connect(mix);
  mix.connect(g).connect(out);
  // "tch": the air before the note, and more of it through the rough ending
  burst(k, out, t - 0.012, { f: 3000, q: 1.2, a: 0.1 * a, attack: 0.006, d: 0.02 });
  if (noisy) burst(k, out, t + d * 0.45, { f: 2400, q: 1, a: 0.12 * a, attack: d * 0.3, d: d * 0.4 });
  return end;
}

function jackdaw(k, out, t, mood) {
  const R = k.R;
  const one = (dt, p, noisy, a, len) => tchack(k, out, t + 0.02 + dt, p * R.r(0.97, 1.03), noisy, a, len);
  switch (mood) {
    case 'wake':
      return one(0, 0.94, false, 0.7, 1.05);
    case 'happy':
      one(0, 1.0, false, 0.9, 0.95);
      one(0.21, 1.07, false, 1, 0.95);
      return one(0.41, 1.15, false, 1, 1);
    case 'grumpy':
      one(0, 0.9, true, 1, 1.12);
      return one(0.36, 0.84, true, 0.95, 1.2);
    case 'sad':
      return one(0, 0.86, true, 0.75, 1.35);
    case 'surprised':
      return one(0, 1.2, false, 1, 0.9);
    case 'sleepy':
      return one(0, 0.84, false, 0.5, 1.2);
    case 'laugh': {
      let e = t;
      for (let i = 0; i < 5; i++) e = one(i * 0.17 + R() * 0.02, [1.1, 0.98, 1.14, 1.0, 0.92][i], i > 2, 1 - i * 0.07, 0.88);
      return e;
    }
    case 'yes':
      one(0, 0.95, false, 0.9, 0.9);
      return one(0.22, 1.1, false, 1, 0.95);
    case 'no':
      one(0, 1.06, false, 1, 0.9);
      return one(0.26, 0.88, true, 0.95, 1.15);
    default: {
      // chat: two or three, no two alike, as the birds do
      const n = R.i(2, 3);
      let e = t;
      let dt = 0;
      for (let i = 0; i < n; i++) {
        e = one(dt, R.r(0.9, 1.14), R.chance(0.15), R.r(0.8, 1), R.r(0.9, 1.12));
        dt += R.r(0.26, 0.44);
      }
      return e;
    }
  }
}

/** Where the oriole whistles: two octaves above home (D6 ...). */
export const ORIOLE_OCTAVE = 2;

/**
 * One whistled note of the oriole: nearly a sine, sliding quickly up into the note and tipping over at the end. Liquid.
 * o: { dur, from (Hz to slide from), vel }
 */
export function orioleNote(k, out, t, f, o = {}) {
  const d = o.dur ?? 0.26;
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.025, 0.5 * (o.vel ?? 1)], [d * 0.7, 0.42 * (o.vel ?? 1)], [d, 0]]);
  const end = t + d + 0.02;
  const os = k.osc('sine', f, t, end);
  os.frequency.setValueAtTime(o.from ?? f * 0.86, t);
  os.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.05, d * 0.3));
  os.frequency.setValueAtTime(f, t + d * 0.82);
  os.frequency.linearRampToValueAtTime(f * (o.fall ?? 0.97), t + d);
  const h = k.osc('sine', f * 2, t, end);
  h.frequency.setValueAtTime((o.from ?? f * 0.86) * 2, t);
  h.frequency.exponentialRampToValueAtTime(f * 2, t + Math.min(0.05, d * 0.3));
  os.connect(g);
  h.connect(k.gain(0.07)).connect(g);
  g.connect(out);
  return end;
}

function oriole(k, out, t, mood) {
  // scale steps (0 = gong of the oriole's octave) and lengths
  const PH = {
    wake: [[2, 0.2], [4, 0.34]],
    chat: [[3, 0.16], [5, 0.2], [4, 0.14], [2, 0.36]],
    happy: [[2, 0.12], [3, 0.12], [5, 0.16], [7, 0.34]],
    grumpy: [[3, 0.2], [1, 0.14], [0, 0.3]],
    sad: [[4, 0.36], [3, 0.3], [1, 0.55]],
    surprised: [[2, 0.1], [7, 0.28]],
    sleepy: [[3, 0.5], [2, 0.7]],
    laugh: [[5, 0.1], [4, 0.1], [5, 0.1], [3, 0.1], [4, 0.1], [2, 0.2]],
    yes: [[2, 0.14], [5, 0.28]],
    no: [[4, 0.16], [1, 0.3]],
  };
  const ph = PH[mood] || PH.chat;
  let tt = t + 0.02;
  let prev = null;
  let end = t;
  for (const [s, d] of ph) {
    const f = step(s + 5 * ORIOLE_OCTAVE);
    end = orioleNote(k, out, tt, f, { dur: d, from: prev ? prev * 0.5 + f * 0.5 : f * 0.84, vel: 1 });
    prev = f;
    tt += d + 0.035;
  }
  return end;
}

/** A cricket: its wing's teeth give a tone near 3.3 kHz in short pulses; a chirp is three or four of them. */
function chirp(k, out, t, f, pulses, a) {
  let end = t;
  for (let i = 0; i < pulses; i++) {
    const g = k.gain(0);
    const tt = t + i * 0.017;
    line(g.gain, tt, [[0, 0], [0.004, a], [0.009, a * 0.8], [0.014, 0]]);
    end = tt + 0.016;
    k.osc('sine', f, tt, end).connect(g).connect(out);
  }
  return end;
}
function cricket(k, out, t, mood) {
  const R = k.R;
  const f = 3300 * R.detune(40);
  const M = { wake: [1, 0.3, 1], chat: [3, 0.16, 1], happy: [5, 0.11, 1.04], grumpy: [2, 0.3, 0.9], sad: [2, 0.5, 0.88], surprised: [1, 0.1, 1.1], sleepy: [2, 0.7, 0.92], laugh: [7, 0.075, 1.03], yes: [2, 0.13, 1.05], no: [2, 0.24, 0.93] };
  const [n, gap, p] = M[mood] || M.chat;
  let end = t;
  for (let i = 0; i < n; i++) end = chirp(k, out, t + 0.02 + i * gap, f * p * (mood === 'sad' ? 1 - i * 0.03 : 1), mood === 'surprised' ? 6 : 4, 0.4);
  return end;
}

/**
 * The Circle. It has no mouth: it answers in sines, in exact ratios, every tone the same length, evenly.
 * o.alive (0..1): at the end of the story it finds a voice. With alive > 0 a breath and a sung vowel come in under the sines.
 */
function circle(k, out, t, mood, o = {}) {
  const base = freq('gong', 1, 'pure');
  const M = {
    wake: [[1, 3 / 2], 0.3],
    chat: [[1, 5 / 4, 3 / 2, 5 / 4], 0.22],
    happy: [[1, 5 / 4, 3 / 2, 2], 0.2],
    grumpy: [[1, 1], 0.3],
    sad: [[3 / 2, 5 / 4, 1], 0.42],
    surprised: [[1, 2], 0.16],
    sleepy: [[1], 0.9],
    laugh: [[2, 3 / 2, 2, 3 / 2, 2], 0.11],
    yes: [[1, 3 / 2], 0.2],
    no: [[3 / 2, 1], 0.2],
  };
  const [ratios, d] = M[mood] || M.chat;
  const alive = clamp(o.alive ?? 0, 0, 1);
  let end = t;
  ratios.forEach((r, i) => {
    const tt = t + 0.02 + i * d;
    const g = k.gain(0);
    line(g.gain, tt, [[0, 0], [0.012, 0.5 * (1 - alive * 0.6)], [d - 0.03, 0.5 * (1 - alive * 0.6)], [d - 0.004, 0]]);
    end = tt + d;
    k.osc('sine', base * r, tt, end).connect(g).connect(out);
  });
  if (alive > 0) {
    const Pz = VOICES.circle;
    const U = ratios.map((r, i) => ({ on: i ? '-' : 'm', v: i & 1 ? 'u' : 'o', p0: 12 * Math.log2(r), p1: 12 * Math.log2(r), d: d / Pz.rate, gap: 0, a: alive, soft: 1 }));
    const vg = k.gain(1.6);
    vg.connect(out);
    end = Math.max(end, speak(k, vg, t + 0.02, { ...Pz, range: 1, vib: [4.4, 9 * alive] }, U, base / 2));
  }
  return end;
}

const SPECIAL = { jackdaw, oriole, cricket, circle };

// ------------------------------------------------------------ the doors

let variant = 0;

/**
 * Say something. Returns the end time. o: { variant (which of a mood's sayings: default cycles), pitch (multiplier), rate, alive (circle) }
 */
export function voice(k, out, t, kind, mood, o = {}) {
  const m = MOODS.includes(mood) ? mood : 'chat';
  if (SPECIAL[kind]) return SPECIAL[kind](k, out, t, m, o);
  let Pz = presetOf(kind);
  let base = Pz.f * (o.pitch ?? 1);
  if (Pz.fx.silly && (m === 'happy' || m === 'laugh' || m === 'surprised' || m === 'yes')) {
    // the stone lion forgets to be fierce: up into a squeak
    Pz = { ...Pz, size: 1.05, tilt: 2600, fx: { ...Pz.fx, tremolo: null } };
    base *= 2.6;
  }
  const v = o.variant ?? (k.offline ? 0 : variant++ % 3);
  const R = dice(mulberry(hash(kind + ':' + m + ':' + v)));
  // a sniff or a creak comes before the first syllable: leave it room
  const lead = Pz.fx.sniff ? 0.2 : Pz.fx.creak ? 0.08 : 0.02;
  return speak(k, out, t + lead, Pz, utter(Pz, m, R), base * (k.offline ? 1 : k.R.detune(25)), o);
}

/** The reverb send and level offset of a kind. */
export function voiceMix(kind) {
  const Pz = presetOf(kind);
  const spec = { jackdaw: [0.25, 0], oriole: [0.35, -2], cricket: [0.15, -8], circle: [0.3, -2] }[kind];
  return spec ? { send: spec[0], lv: spec[1] } : { send: Pz.send, lv: Pz.lv };
}

/**
 * Sing one held note in a kind's voice (for note() with a spirit's name: the great chord of scene 14).
 * The pitch is moved by octaves into the kind's own register (unless o.nofold). Returns the end time.
 */
export function sing(k, out, t, kind, f, dur = 1.2, o = {}) {
  if (kind === 'jackdaw') return tchack(k, out, t + 0.02, fold(f, 709) / 709, false, 1, 1);
  if (kind === 'oriole') return orioleNote(k, out, t, fold(f, 1500), { dur: Math.min(dur, 0.6) });
  if (kind === 'cricket') return chirp(k, out, t, fold(f, 3300), 5, 0.4);
  const Pz = presetOf(kind);
  const base = o.nofold ? f : fold(f, Pz.f);
  const vow = Pz.vowels.includes('o') ? 'o' : Pz.vowels.includes('a') ? 'a' : Pz.vowels[0];
  const U = [{ on: Pz.on.includes('m') ? 'm' : '-', v: vow, p0: 0, p1: 0, d: dur / Pz.rate, gap: 0, a: o.vel ?? 0.9, att: Math.min(0.16, dur * 0.3), rel: Math.min(0.4, dur * 0.4) }];
  return speak(k, out, t + 0.02, { ...Pz, range: 1, bias: 0, fx: { ...Pz.fx, ring: null, knock: null, scrape: null, sniff: null, creak: null, drops: null } }, U, base);
}

/** f moved by whole octaves to lie within half an octave of `home`. */
export function fold(f, home) {
  let x = f;
  while (x > home * Math.SQRT2) x /= 2;
  while (x < home / Math.SQRT2) x *= 2;
  return x;
}

// ------------------------------------------------------------ voiced sound effects

const say = (U) => (k, out, t, o = {}) => {
  const Pz = presetOf(o.kind || 'cup');
  return speak(k, out, t + 0.02, { ...Pz, bias: 0 }, U, Pz.f * (o.pitch ?? 1), { rate: 1 / Pz.rate });
};

function sneeze(k, out, t, o = {}) {
  const end = say([
    { on: 'h', v: 'a', p0: 0, p1: 3, d: 0.15, gap: 0.1, a: 0.5 },
    { on: 'h', v: 'a', p0: 2, p1: 6, d: 0.2, gap: 0.13, a: 0.7 },
    { on: 't', v: 'i', v2: 'u', p0: 13, p1: 1, d: 0.2, gap: 0, a: 1.1 },
  ])(k, out, t, o);
  burst(k, out, t + 0.02 + 0.58, { f: 3600, f1: 1100, q: 0.9, a: 0.3, attack: 0.008, d: 0.2 });
  return end;
}
const yawn = say([
  { on: 'h', v: 'a', v2: 'o', p0: -3, p1: 5, d: 0.55, gap: 0, a: 0.8, soft: 1, rel: 0.02 },
  { on: '-', v: 'o', v2: 'u', p0: 5, p1: -8, d: 0.85, gap: 0, a: 0.75, soft: 1, att: 0.02 },
]);
const sigh = say([{ on: 'h', v: 'a', v2: 'x', p0: 3, p1: -6, d: 0.7, gap: 0, a: 0.6, soft: 1 }]);
const gulp = (k, out, t, o = {}) => {
  bubble(k, out, t + 0.1, 330, 0.3, 1.2);
  return say([
    { on: "'", v: 'u', p0: -4, p1: -11, d: 0.07, gap: 0.03, a: 0.8, stop: 1 },
    { on: "'", v: 'o', p0: -9, p1: 1, d: 0.09, gap: 0, a: 0.9 },
  ])(k, out, t, o);
};
/** A sleeper: the rattling breath in, the long soft whistle out. */
function snore(k, out, t, o = {}) {
  const R = k.R;
  const p = o.pitch ?? 1;
  const end = t + 0.75;
  const n = k.noise('pink', t, end);
  const bp = k.filter('bandpass', 330 * p, 1.6);
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [0.15, 0.7], [0.55, 0.6], [0.7, 0]]);
  const rattle = k.gain(0.5);
  const lfo = k.osc('sawtooth', 24 * R.r(0.9, 1.1), t, end);
  lfo.connect(k.gain(0.5)).connect(rattle.gain);
  n.connect(bp).connect(rattle).connect(g).connect(out);
  const wg = k.gain(0);
  const wend = swell(wg.gain, t + 0.85, 0.2, 0.15, 0.3, 0.5);
  const w = k.osc('sine', 880 * p, t + 0.85, wend);
  w.frequency.setValueAtTime(900 * p, t + 0.85);
  w.frequency.linearRampToValueAtTime(690 * p, t + 1.6);
  w.connect(wg).connect(out);
  burst(k, out, t + 0.85, { kind: 'pink', f: 1100, q: 1, a: 0.12, attack: 0.2, d: 0.6 });
  return wend;
}

export const VOICE_SFX = {
  sneeze: [sneeze, 1.4, -14, 0.12, 'a spirit sneezes: two breaths in, then a squeak falling an octave inside a burst of noise. { kind }'],
  yawn: [yawn, 2.2, -16, 0.12, 'the voice opening upward and sinking a long way, breathy. { kind }'],
  sigh: [sigh, 1.4, -19, 0.12, 'one falling breathy vowel. { kind }'],
  gulp: [gulp, 0.6, -17, 0.08, 'two glottal blips down and up, and a bubble. { kind }'],
  snore: [snore, 2.4, -19, 0.1, 'a rattling breath in (noise at 330 Hz chopped 24 times a second), a soft whistle out. { pitch }'],
};
