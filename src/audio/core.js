// The kit: what every sound in the game is built from. A Kit wraps one AudioContext (the live one, or an
// OfflineAudioContext when dev/audio.html measures), owns the shared noise buffers, the buses, the two reverbs and the
// master chain, and offers small helpers for sources and envelopes. Nothing in src/audio touches a global context.
//
//   sound -> [its own gain + pan] -> bus (sfx | voice | music | amb) -> mix -> compressor -> soft ceiling -> mute -> out
//                              \-> send -> near room + far space (convolvers) -> mix

export const TAU = Math.PI * 2;
/** A stop time for sources that run until told otherwise. */
export const FOREVER = 1e8;
export const dB = (x) => Math.pow(10, x / 20);
export const toDb = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, u) => a + (b - a) * u;
/** Seconds of a -60 dB decay -> the time constant for setTargetAtTime. */
export const tc = (t60) => t60 / 6.91;

export function hash(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small random helper around a 0..1 source. */
export function dice(rnd) {
  const R = () => rnd();
  R.r = (a, b) => a + (b - a) * rnd();
  R.i = (a, b) => Math.floor(a + (b - a + 1) * rnd());
  R.pick = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];
  R.chance = (p) => rnd() < p;
  /** roughly normal, -1..1 */
  R.n = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  /** multiply by up to +-cents */
  R.detune = (c) => Math.pow(2, ((rnd() * 2 - 1) * c) / 1200);
  return R;
}

/** Noise and room responses are the same for every context of one sample rate: made once, copied after. */
const CACHE = {};

/** The ceiling of the master, linear. Nothing leaves louder than this (-3.1 dBFS). */
export const CEILING = 0.7;
/** The compressor's own make-up gain (the Web Audio spec applies one: it depends only on threshold, knee and ratio),
 *  taken out again so that quiet sounds pass at exactly unity. Measured in dev/audio.html (?measure=master). */
const COMP = { threshold: -12, knee: 9, ratio: 5, attack: 0.004, release: 0.2 };
const COMP_MAKEUP_DB = 3.9;

export class Kit {
  /** o: { seed, offline } */
  constructor(ac, o = {}) {
    this.ac = ac;
    this.sr = ac.sampleRate;
    this.offline = !!o.offline;
    this.noRooms = !!o.noRooms;
    this.R = dice(mulberry(o.seed ?? (Date.now() ^ 0x5bd1e995) >>> 0));
    this._bufs = {};
    this._waves = {};
    this._trash = [];
    this._scope = null;
    this.live = 0;
    this._graph();
  }

  get now() {
    return this.ac.currentTime;
  }

  // ------------------------------------------------------------ the graph

  _graph() {
    const ac = this.ac;
    const g = (v) => {
      const n = ac.createGain();
      n.gain.value = v;
      return n;
    };
    this.mix = g(1);
    this.bus = { sfx: g(1), voice: g(1), music: g(1), amb: g(1) };
    for (const k in this.bus) this.bus[k].connect(this.mix);

    // two rooms: 'near' is a small wooden room, 'far' is a valley, a cave, the inside of a great quiet thing
    this.send = g(1);
    this.nearRet = g(0.25);
    this.farRet = g(0.5);
    this._conv = [];
    try {
      if (this.noRooms) throw new Error('no rooms asked');
      const near = ac.createConvolver();
      near.normalize = false;
      near.buffer = makeIR(ac, 0.5, { t60: 0.35, dark: 0.55, pre: 0.004, seed: 11 });
      const far = ac.createConvolver();
      far.normalize = false;
      far.buffer = makeIR(ac, 3.2, { t60: 2.6, dark: 0.8, pre: 0.028, seed: 23 });
      this.send.connect(near).connect(this.nearRet).connect(this.mix);
      this.send.connect(far).connect(this.farRet).connect(this.mix);
      this._conv = [near, far];
    } catch (e) {
      /* no reverb, then */
    }

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = COMP.threshold;
    comp.knee.value = COMP.knee;
    comp.ratio.value = COMP.ratio;
    comp.attack.value = COMP.attack;
    comp.release.value = COMP.release;
    const unmake = g(dB(-COMP_MAKEUP_DB));
    const shaper = ac.createWaveShaper();
    shaper.curve = ceilingCurve();
    this.muteGain = g(1);
    this.mix.connect(comp).connect(unmake).connect(shaper).connect(this.muteGain).connect(ac.destination);
    this.comp = comp;
  }

  /** How much of each room is heard. name: 'room' | 'open' | 'forest' | 'cave' | 'heights' | 'void' | 'dry'. */
  space(name, fade = 1.5) {
    const S = SPACES[name] || SPACES.open;
    const t = this.now;
    this.nearRet.gain.setTargetAtTime(S[0], t, fade / 3);
    this.farRet.gain.setTargetAtTime(S[1], t, fade / 3);
    this.spaceName = SPACES[name] ? name : 'open';
  }

  // ------------------------------------------------------------ shared material

  /** 'white' | 'pink' | 'brown' noise, made once and shared by every sound. */
  buf(kind = 'white') {
    if (this._bufs[kind]) return this._bufs[kind];
    const sec = kind === 'white' ? 3 : 6;
    const n = Math.floor(this.sr * sec);
    const b = this.ac.createBuffer(1, n, this.sr);
    const ck = kind + '@' + this.sr;
    if (CACHE[ck]) {
      b.getChannelData(0).set(CACHE[ck]);
      this._bufs[kind] = b;
      return b;
    }
    const d = b.getChannelData(0);
    const rnd = mulberry(kind === 'white' ? 101 : kind === 'pink' ? 202 : 303);
    if (kind === 'white') {
      for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    } else if (kind === 'pink') {
      // Paul Kellet's filter
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < n; i++) {
        const w = rnd() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let y = 0;
      for (let i = 0; i < n; i++) {
        y = (y + 0.02 * (rnd() * 2 - 1)) / 1.02;
        d[i] = y * 3.5;
      }
    }
    // the loop point must not click: fade the last 20 ms into the first
    const f = Math.floor(this.sr * 0.02);
    for (let i = 0; i < f; i++) {
      const u = i / f;
      d[n - f + i] = d[n - f + i] * (1 - u) + d[i] * u;
    }
    CACHE[ck] = new Float32Array(d);
    this._bufs[kind] = b;
    return b;
  }

  /** A periodic wave from harmonic amplitudes (index 0 is the fundamental). Cached by key. */
  wave(key, amps) {
    if (this._waves[key]) return this._waves[key];
    const n = amps.length + 1;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let i = 0; i < amps.length; i++) im[i + 1] = amps[i];
    const w = this.ac.createPeriodicWave(re, im, { disableNormalization: false });
    this._waves[key] = w;
    return w;
  }

  // ------------------------------------------------------------ nodes

  gain(v = 1) {
    const n = this.ac.createGain();
    n.gain.value = v;
    return n;
  }

  /** An oscillator that starts at t0 and stops at t1. type: 'sine' | 'triangle' | 'sawtooth' | 'square' | a PeriodicWave. */
  osc(type, f, t0, t1) {
    const o = this.ac.createOscillator();
    if (typeof type === 'string') o.type = type;
    else o.setPeriodicWave(type);
    o.frequency.value = f;
    o.start(t0);
    o.stop(t1);
    if (this._scope) this._scope.push(o);
    return o;
  }

  /** A looping piece of the shared noise, from a random place in it. rate < 1 makes slow, low noise (also a cheap random LFO). */
  noise(kind, t0, t1, rate = 1) {
    const s = this.ac.createBufferSource();
    const b = this.buf(kind);
    s.buffer = b;
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(t0, this.R() * (b.duration - 0.1));
    s.stop(t1);
    if (this._scope) this._scope.push(s);
    return s;
  }

  filter(type, f, q = 0.7, gainDb = 0) {
    const n = this.ac.createBiquadFilter();
    n.type = type;
    n.frequency.value = Math.min(f, this.sr * 0.45);
    n.Q.value = q;
    n.gain.value = gainDb;
    return n;
  }

  /** A stereo place from a stage x (0..1920), gently: the edges of the stage are 55% to a side. Returns a node with .pan, or a plain gain. */
  panner(x) {
    return this.pan(panOf(x));
  }
  /** A stereo place from -1 (left) to 1 (right). */
  pan(p) {
    if (this.ac.createStereoPanner) {
      const n = this.ac.createStereoPanner();
      n.pan.value = p;
      return n;
    }
    return this.gain(1);
  }

  /**
   * The way out for one sound: returns a gain to connect into. o: { bus (or dest: a node), x, gain (linear), send (0..1 into the rooms), dur }.
   * After `dur` seconds from `t` (plus a little) the chain is taken apart.
   */
  out(t, o = {}) {
    const g = this.gain(o.gain ?? 1);
    const p = this.panner(o.x);
    if (o.dull) {
      // far or muffled: the highs do not arrive
      const lp = this.filter('lowpass', o.dull, 0.5);
      g.connect(lp).connect(p);
      g._lp = lp;
    } else g.connect(p);
    p.connect(o.dest || this.bus[o.bus] || this.bus.sfx);
    let s = null;
    const send = o.send ?? 0.15;
    if (send > 0) {
      s = this.gain(send);
      p.connect(s);
      s.connect(this.send);
    }
    this.live++;
    const item = { t: t + (o.dur ?? 2) + 0.25, nodes: s ? [g, p, s] : [g, p] };
    if (g._lp) item.nodes.push(g._lp);
    this._trash.push(item);
    g._pan = p;
    g._item = item;
    return g;
  }

  /** A soft ceiling for one voice: straight up to -11 dBFS, bending toward -7. Loud syllables are rounded off, not clipped. */
  softCurve() {
    if (this._soft) return this._soft;
    const n = 2049;
    const c = new Float32Array(n);
    const knee = 0.28;
    const room = 0.17;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      const a = Math.abs(x);
      const y = a <= knee ? a : knee + room * Math.tanh((a - knee) / room);
      c[i] = x < 0 ? -y : y;
    }
    this._soft = c;
    return c;
  }

  /** Disconnect what has finished. Called by the ticker (live); offline contexts are simply dropped. */
  sweepTrash() {
    const now = this.now;
    const keep = [];
    for (const it of this._trash) {
      if (it.t < now) {
        for (const n of it.nodes) {
          try {
            n.disconnect();
          } catch (e) {
            /* already gone */
          }
        }
        this.live--;
      } else keep.push(it);
    }
    this._trash = keep;
  }

  /** Collect the sources made while fn runs, so a held note can be stopped early. */
  scoped(fn) {
    const prev = this._scope;
    const list = [];
    this._scope = list;
    try {
      fn();
    } finally {
      this._scope = prev;
    }
    return list;
  }
}

/** [near, far] return levels. */
export const SPACES = {
  dry: [0, 0],
  room: [0.5, 0.12],
  open: [0.25, 0.5],
  forest: [0.3, 0.75],
  cave: [0.25, 1.3],
  heights: [0.1, 0.9],
  void: [0, 1.6],
};

export function panOf(x) {
  if (!Number.isFinite(x)) return 0;
  return clamp((x / 1920 - 0.5) * 1.1, -0.55, 0.55);
}

/** Linear until 0.5, then bending softly toward CEILING: the last line of defence after the compressor. */
function ceilingCurve() {
  const n = 4097;
  const c = new Float32Array(n);
  const knee = 0.5;
  const room = CEILING - 0.004 - knee;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + room * Math.tanh((a - knee) / room);
    c[i] = x < 0 ? -y : y;
  }
  return c;
}

/**
 * A room, made of noise: stereo, decaying exponentially, growing darker as it decays. Each channel is scaled to unit
 * energy, so a send of 1 returns roughly the level that went in.
 */
export function makeIR(ac, seconds, o = {}) {
  const sr = ac.sampleRate;
  const n = Math.floor(sr * seconds);
  const b = ac.createBuffer(2, n, sr);
  const pre = Math.floor((o.pre ?? 0.01) * sr);
  const t60 = o.t60 ?? seconds * 0.8;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    const ck = ['ir', sr, seconds, t60, o.dark, o.pre, o.seed, ch].join('/');
    if (CACHE[ck]) {
      d.set(CACHE[ck]);
      continue;
    }
    const rnd = mulberry((o.seed ?? 1) * 7919 + ch * 104729);
    let lp = 0;
    let e = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr;
      const env = Math.pow(10, (-3 * t) / t60);
      // the one-pole lowpass closes as the tail goes on: from bright to the colour of far-off things
      const a = clamp(1 - (o.dark ?? 0.7) * (0.35 + 0.65 * Math.min(1, t / (t60 * 0.5))), 0.03, 1);
      lp += a * (rnd() * 2 - 1 - lp);
      // a soft swell over the first few ms instead of a click
      const on = Math.min(1, t / 0.004);
      d[i] = lp * env * on;
      e += d[i] * d[i];
    }
    const k = 1 / Math.sqrt(e || 1);
    for (let i = 0; i < n; i++) d[i] *= k;
    CACHE[ck] = new Float32Array(d);
  }
  return b;
}

// ------------------------------------------------------------ envelopes

/** Straight lines through points: [[dt, value], ...] with dt measured from t. The first point sets the value. */
export function line(param, t, pts) {
  param.setValueAtTime(pts[0][1], t + pts[0][0]);
  for (let i = 1; i < pts.length; i++) param.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
}

/** Struck or plucked: up to `peak` in `attack`, then an exponential fall that is 60 dB down after `t60`. Returns when to stop the source. */
export function perc(param, t, peak, attack, t60) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setTargetAtTime(0, t + attack, tc(t60));
  return t + attack + t60 * 1.25;
}

/** Blown or sung: a soft rise, a held level, a soft fall. Returns when to stop the source. */
export function swell(param, t, peak, attack, hold, release) {
  param.setValueAtTime(0, t);
  param.setTargetAtTime(peak, t, attack / 3);
  param.setTargetAtTime(0, t + attack + hold, release / 4);
  return t + attack + hold + release * 1.6;
}

// ------------------------------------------------------------ small sound-makers shared by several files

/**
 * A bank of decaying sines: the sound of a struck thing. parts: [{ f, a, d }] (Hz, amplitude, -60 dB time).
 * o: { attack (s), gain }. Returns the time the last partial ends.
 */
export function modal(k, out, t, parts, o = {}) {
  const attack = o.attack ?? 0.001;
  let end = t;
  for (const p of parts) {
    if (p.f >= k.sr * 0.45 || p.a <= 0) continue;
    const g = k.gain(0);
    const stop = perc(g.gain, t + (p.at || 0), p.a * (o.gain ?? 1), p.attack ?? attack, p.d);
    const os = k.osc('sine', p.f, t + (p.at || 0), stop);
    if (p.bend) {
      // the pitch settles from a little off (cents) in the first moments
      os.detune.setValueAtTime(p.bend, t);
      os.detune.setTargetAtTime(0, t, p.bendT || 0.03);
    }
    os.connect(g).connect(out);
    if (stop > end) end = stop;
  }
  return end;
}

/**
 * A burst of filtered noise. o: { kind, type, f, f1 (sweep to), q, a (peak), attack, d (t60), hold, sweepT }.
 */
export function burst(k, out, t, o = {}) {
  const attack = o.attack ?? 0.002;
  const hold = o.hold ?? 0;
  const d = o.d ?? 0.05;
  const end = t + attack + hold + d * 1.25;
  const src = k.noise(o.kind || 'white', t, end, o.rate ?? 1);
  const flt = k.filter(o.type || 'bandpass', o.f ?? 1000, o.q ?? 1);
  if (o.f1) {
    flt.frequency.setValueAtTime(o.f ?? 1000, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + (o.sweepT ?? attack + hold + d * 0.6));
  }
  const g = k.gain(0);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(o.a ?? 0.5, t + attack);
  if (hold > 0) g.gain.setValueAtTime(o.a ?? 0.5, t + attack + hold);
  g.gain.setTargetAtTime(0, t + attack + hold, tc(d));
  src.connect(flt).connect(g).connect(out);
  return end;
}

/**
 * One bubble of air in water (after van den Doel): a sine whose pitch rises as the bubble nears the surface.
 * f0 follows the bubble's radius (3/r Hz, r in metres) and so does the damping. rise: how much the pitch climbs (0.1..1.5).
 */
export function bubble(k, out, t, f0, a = 0.3, rise = 0.5) {
  const r = 3 / f0;
  const damp = 0.13 / r + 0.0072 * Math.pow(r, -1.5);
  const t60 = clamp(6.91 / damp, 0.012, 0.4);
  const g = k.gain(0);
  const stop = perc(g.gain, t, a, 0.002 + 0.4 / f0, t60);
  const os = k.osc('sine', f0, t, stop);
  os.frequency.setValueAtTime(f0, t);
  os.frequency.linearRampToValueAtTime(f0 * (1 + rise), t + t60);
  os.connect(g).connect(out);
  return stop;
}

/**
 * A gain that is never still: 1 plus slowed-down noise. Put it in a chain to give a sound grain (a dry brush, leaves)
 * or a slow random swell (water, wind). o: { kind ('white'), rate (playback rate of the noise: 0.01 = very slow), lp (Hz, optional), depth }
 */
export function wobble(k, t, end, o = {}) {
  const g = k.gain(1);
  const n = k.noise(o.kind || 'white', t, end, o.rate ?? 0.02);
  const d = k.gain(o.depth ?? 1);
  if (o.lp) n.connect(k.filter('lowpass', o.lp, 0.5)).connect(d);
  else n.connect(d);
  d.connect(g.gain);
  return g;
}
