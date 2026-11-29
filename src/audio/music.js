// The music: someone alone, playing to themselves. A Player composes one short phrase at a time, plays it, and then
// waits; most of the music is the waiting. Nothing repeats: every phrase is drawn fresh from the mood.
//
// A spec: { mode, mood, density, voices }
//   mode     the tone the phrases rest on: 'gong' | 'shang' | 'jue' | 'zhi' | 'yu' (the same five pitches, another home)
//   mood     'morning' | 'walk' | 'forest' | 'height' | 'dusk' | 'night' | 'void' | 'home'
//   density  0..1: how soon the next phrase comes. 0.2 is a phrase now and then. 0 is none.
//   voices   optional list of instruments to keep to: 'qin' | 'xiao' | 'bowl' | 'bell' | 'pure'
//
// Pitches are scale steps: 0 is gong in the home octave (D4), 5 the gong above, -5 the gong below.

import { step, stepOf } from './tuning.js';

/**
 * unit: seconds of one beat of the phrase. lift: where melodies lean (+ up, - down). gap: [shortest, longest] rest
 * between phrases in seconds (density slides between them). harm: how often the qin plays harmonics. reg: shifts all
 * registers by scale steps. exact: the Circle's way (no rubato, even lengths, mirrored shapes, just intonation).
 */
export const MUSIC_MOODS = {
  morning: { voices: { qin: 5, xiao: 2, bell: 1 }, unit: 0.62, lift: 0.3, gap: [3, 15], harm: 0.15, reg: 0 },
  walk: { voices: { qin: 6, bell: 1, xiao: 1 }, unit: 0.46, lift: 0.1, gap: [2, 10], harm: 0.1, reg: 0, steady: 1 },
  forest: { voices: { xiao: 4, bowl: 2, qin: 3 }, unit: 0.82, lift: -0.1, gap: [4, 18], harm: 0.25, reg: -2 },
  height: { voices: { xiao: 4, bell: 3, qin: 1 }, unit: 0.92, lift: 0.2, gap: [5, 20], harm: 0.6, reg: 3 },
  dusk: { voices: { qin: 5, bowl: 2, xiao: 2 }, unit: 0.78, lift: -0.4, gap: [4, 16], harm: 0.12, reg: -3 },
  night: { voices: { bowl: 3, qin: 3, bell: 1 }, unit: 1.0, lift: -0.1, gap: [6, 24], harm: 0.7, reg: 0 },
  void: { voices: { pure: 1 }, unit: 1.5, lift: 0, gap: [3, 15], harm: 0, reg: 0, exact: true },
  home: { voices: { qin: 5, xiao: 3, bowl: 1, pure: 2 }, unit: 0.66, lift: 0.1, gap: [3, 13], harm: 0.2, reg: 0 },
};

export function normSpec(spec) {
  if (!spec) return null;
  const mood = MUSIC_MOODS[spec.mood] ? spec.mood : 'morning';
  return {
    mode: stepOf(spec.mode ?? 'gong'),
    mood,
    density: Math.max(0, Math.min(1, spec.density ?? 0.4)),
    voices: Array.isArray(spec.voices) && spec.voices.length ? spec.voices.map((v) => (v === 'bells' ? 'bell' : v === 'guqin' ? 'qin' : v === 'sine' || v === 'circle' ? 'pure' : v)) : null,
  };
}

export class Player {
  /** play(note): the engine's way to sound one note: { t, instr, f, o } */
  constructor(k, play) {
    this.k = k;
    this.play = play;
    this.spec = null;
    this.queue = [];
    this.nextPhrase = 0;
    this.last = null;
  }

  set(spec, t) {
    const was = this.spec;
    this.spec = spec;
    if (!was) this.nextPhrase = t + (this.k.offline ? 0.3 : this.k.R.r(0.8, 2.2));
    else if (was.mood !== spec.mood || was.density < spec.density) {
      // a change of weather: do not make it wait out a long rest that belonged to the old spec
      this.nextPhrase = Math.min(this.nextPhrase, this.phraseEnd(t) + this.rest(spec) * 0.6);
    }
  }

  phraseEnd(t) {
    return this.queue.length ? Math.max(t, this.queue[this.queue.length - 1].t) : t;
  }

  rest(spec) {
    const M = MUSIC_MOODS[spec.mood];
    const R = this.k.R;
    const [g0, g1] = M.gap;
    const base = g0 + (g1 - g0) * Math.pow(1 - spec.density, 1.5);
    if (M.exact) return Math.round(base / M.unit) * M.unit;
    return base * R.r(0.7, 1.35);
  }

  tick(t0, t1) {
    let guard = 0;
    while (guard++ < 200) {
      if (this.queue.length) {
        if (this.queue[0].t >= t1) break;
        const n = this.queue.shift();
        if (n.t < t0 - 0.05) continue; // long overdue (the tab slept): let it go
        this.play({ ...n, t: Math.max(n.t, t0) });
        continue;
      }
      if (!this.spec || this.spec.density <= 0 || this.nextPhrase >= t1) break;
      const start = Math.max(this.nextPhrase, t0);
      const end = this.compose(start);
      this.nextPhrase = end + (this.over ? this.k.R.r(0.4, 1.4) : this.rest(this.spec));
      this.over = false;
    }
  }

  /** Write one phrase starting at t into the queue. Returns when its last note begins to ring out. */
  compose(t) {
    const k = this.k;
    const R = k.R;
    const spec = this.spec;
    const M = MUSIC_MOODS[spec.mood];
    const m = spec.mode;
    // who plays
    let W = Object.entries(M.voices);
    if (spec.voices) {
      W = spec.voices.map((v) => [v, M.voices[v] ?? 2]);
    }
    let instr = pickWeighted(R, W);
    if (W.length > 1 && instr === this.last && R.chance(0.35)) instr = pickWeighted(R, W);
    if (W.length > 1 && instr === 'pure' && this.last === 'pure' && !M.exact) instr = pickWeighted(R, W.filter(([v]) => v !== 'pure'));
    this.last = instr;
    const notes = [];
    const push = (dt, ins, s, o = {}, tuning) => notes.push({ t: t + dt, instr: ins, f: step(s, tuning ?? (M.exact ? 'pure' : 'valley')), o });
    const rub = () => (M.exact ? 1 : R.r(0.93, 1.08));
    /** the nearest step to `near` that is the home tone or (maybe) its fifth */
    const rest = (near, fifthToo) => {
      const cands = [];
      for (let o = -3; o <= 3; o++) {
        cands.push(m + 5 * o);
        if (fifthToo) cands.push(m + 3 + 5 * o);
      }
      return cands.reduce((a, b) => (Math.abs(b - near) < Math.abs(a - near) ? b : a));
    };
    const walk = (s, lo, hi) => {
      const mv = R.pick([-2, -1, -1, 1, 1, 2]) + (R.chance(Math.abs(M.lift)) ? Math.sign(M.lift) : 0);
      let x = s + (mv === 0 ? 1 : mv);
      if (x > hi) x = s - 1;
      if (x < lo) x = s + 1;
      return x;
    };
    let dt = 0;
    let lastDt = 0;

    if (instr === 'qin') {
      const lo = -5 + M.reg;
      const hi = 5 + M.reg;
      const n = 2 + Math.floor(Math.pow(R(), 1.2) * 4);
      let s = clampInt(rest(-1 + M.reg, true) + R.pick([0, 0, 2, -2, 3]), lo, hi);
      if (R.chance(0.3)) push(0, 'qin', rest(-6 + M.reg, true), { vel: 0.5 }); // an open low string under the first note
      for (let i = 0; i < n; i++) {
        const lastNote = i === n - 1;
        if (lastNote) s = rest(s, R.chance(0.4));
        const harm = R.chance(M.harm);
        const o = { vel: R.r(0.55, 0.9) * (lastNote ? 0.9 : 1) };
        let from = s;
        if (harm) o.harmonic = true;
        else if (R.chance(0.24)) {
          // slide into the note from its neighbour
          from = s + R.pick([-1, -1, 1]);
          o.slide = step(s);
          o.slideAt = R.r(0.16, 0.3);
        } else if (lastNote || R.chance(0.2)) o.vib = true;
        push(dt, 'qin', from, o);
        lastDt = dt;
        if (lastNote && R.chance(0.22)) push(dt + 0.02, 'qin', s - 5, { vel: o.vel * 0.6 });
        const len = M.steady ? R.pick([1, 1, 1, 2, 0.5, 0.5]) : R.pick([1, 1, 1.5, 2, 2.5, 0.5]);
        dt += M.unit * len * rub();
        if (!lastNote) s = walk(s, lo, hi);
      }
      // sometimes the flute answers the qin's last note
      if (W.some(([v]) => v === 'xiao') && R.chance(0.22)) {
        const d = M.unit * R.r(2.5, 4);
        push(lastDt + M.unit * R.r(1.5, 2.5), 'xiao', rest(s + 5, true), { dur: d, vel: 0.55 });
        lastDt += M.unit * 2 + d * 0.5;
      }
    } else if (instr === 'xiao') {
      const lo = 2 + M.reg;
      const hi = 10 + M.reg;
      const n = R.pick([1, 2, 2, 3]);
      let s = clampInt(rest(5 + M.reg, true) + R.pick([0, 1, 2, -1]), lo, hi);
      for (let i = 0; i < n; i++) {
        const lastNote = i === n - 1;
        if (lastNote) s = rest(s, R.chance(0.5));
        const len = M.unit * (lastNote ? R.r(3, 5) : R.pick([1, 1.5, 2])) * rub();
        push(dt, 'xiao', s, { dur: len * (lastNote ? 1 : 0.92), vel: R.r(0.5, 0.8) });
        lastDt = dt + len * 0.6;
        dt += len;
        if (!lastNote) s = walk(s, lo, hi);
      }
    } else if (instr === 'bowl') {
      push(0, 'bowl', rest(R.pick([-5, 0]) + M.reg, R.chance(0.4)), { vel: R.r(0.5, 0.8) });
      lastDt = M.unit * 3;
    } else if (instr === 'bell') {
      const n = R.pick([1, 2, 2, 3]);
      let s = rest(10 + M.reg, true) + R.pick([0, 1, 2]);
      for (let i = 0; i < n; i++) {
        push(dt, 'bell', s, { vel: R.r(0.35, 0.7) });
        lastDt = dt;
        dt += R.r(0.18, 0.7);
        s = walk(s, 8 + M.reg, 16 + M.reg);
      }
    } else if (instr === 'pure' && M.exact) {
      // the Circle: mirrored shapes, even lengths, fifths and octaves sounding exactly together
      const shapes = [[0, 2, 3, 2, 0], [0, 3, 5, 3, 0], [0, 3], [5, 3, 0], [0, 2, 3], [3, 0, 3], [0, 5]];
      const sh = R.pick(shapes);
      const u = M.unit;
      const base = m + R.pick([0, 0, 5]);
      sh.forEach((d, i) => {
        push(i * u, 'pure', base + d, { dur: u * 0.82, vel: 0.6, attack: 0.08, release: 0.5 }, 'pure');
        if (i === 0 && R.chance(0.5)) push(0, 'pure', base - 5, { dur: u * sh.length * 0.95, vel: 0.5, attack: 0.3, release: 0.6 }, 'pure');
      });
      lastDt = sh.length * u;
      this.queueUp(notes);
      return t + lastDt;
    } else if (instr === 'pure') {
      // home: the Circle has learned to sit in: one long quiet tone under whatever comes next, in the valley's tuning
      push(0, 'pure', rest(R.pick([0, 5]), true), { dur: R.r(4, 7), vel: 0.35, attack: 1.2, release: 2, tuning: 'valley' }, 'valley');
      this.queueUp(notes);
      this.over = true; // and the next phrase is played over it
      return t + 1.2;
    } else {
      // an instrument the mood does not know: let the engine sing or play it, one note
      push(0, instr, rest(0 + M.reg, true), { dur: M.unit * 3, vel: 0.6 });
      lastDt = M.unit * 3;
    }
    this.queueUp(notes);
    return t + lastDt;
  }

  queueUp(notes) {
    notes.sort((a, b) => a.t - b.t);
    for (const n of notes) this.queue.push(n);
  }
}

function pickWeighted(R, W) {
  let sum = 0;
  for (const [, w] of W) sum += w;
  let x = R() * sum;
  for (const [v, w] of W) {
    x -= w;
    if (x <= 0) return v;
  }
  return W[0][0];
}
const clampInt = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(x)));

/**
 * The short figures. Each is a list of notes: [seconds, instrument, scale step from the mode's home tone, options].
 * solve: a thing comes right. step: a small thing comes right. wonder: look at that. arrive: a new place.
 * sad: a loss. act: a chapter turns.
 */
export const STINGERS = {
  solve: [
    [0, 'bowl', 0, { vel: 0.45 }],
    [0.0, 'qin', 3, { harmonic: true, vel: 0.7 }],
    [0.15, 'qin', 5, { harmonic: true, vel: 0.75 }],
    [0.3, 'qin', 7, { harmonic: true, vel: 0.85 }],
    [0.5, 'bell', 10, { vel: 0.6 }],
  ],
  step: [
    [0, 'qin', 2, { harmonic: true, vel: 0.6 }],
    [0.16, 'qin', 3, { harmonic: true, vel: 0.7 }],
  ],
  wonder: [
    [0, 'bowl', -5, { vel: 0.5 }],
    [0.1, 'xiao', 5, { dur: 1.1, vel: 0.6 }],
    [1.15, 'xiao', 7, { dur: 2.0, vel: 0.65 }],
    [0.7, 'bell', 12, { vel: 0.4 }],
    [1.3, 'bell', 14, { vel: 0.35 }],
    [1.75, 'bell', 13, { vel: 0.3 }],
    [2.4, 'bell', 15, { vel: 0.3 }],
  ],
  arrive: [
    [0, 'qin', -10, { vel: 0.7 }],
    [0.05, 'qin', -5, { vel: 0.6 }],
    [0.55, 'qin', -2, { vel: 0.65 }],
    [1.15, 'qin', 0, { vel: 0.8, vib: true }],
  ],
  sad: [
    [0, 'qin', -6, { vel: 0.5 }],
    [0.1, 'xiao', 4, { dur: 0.75, vel: 0.55 }],
    [0.9, 'xiao', 3, { dur: 0.7, vel: 0.5 }],
    [1.65, 'xiao', 2, { dur: 1.8, vel: 0.5 }],
  ],
  act: [
    [0, 'bowl', -5, { vel: 0.8 }],
    [0.1, 'qin', -10, { vel: 0.7 }],
    [0.32, 'qin', -7, { vel: 0.6 }],
    [0.52, 'qin', -5, { vel: 0.65 }],
    [0.7, 'qin', -2, { vel: 0.7 }],
    [0.86, 'qin', 0, { vel: 0.8 }],
    [1.02, 'qin', 2, { vel: 0.85, vib: true }],
    [1.3, 'xiao', 5, { dur: 2.6, vel: 0.6 }],
    [1.9, 'bell', 10, { vel: 0.5 }],
    [2.5, 'bell', 13, { vel: 0.4 }],
  ],
};
/** How long each stinger sounds, for the test page. */
export const STINGER_LEN = { solve: 6, step: 3.5, wonder: 6, arrive: 6, sad: 5, act: 9 };
