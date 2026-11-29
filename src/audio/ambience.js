// The beds of sound under a scene. Each layer is a maker (k, out, t) that starts its steady parts (noise through
// filters that never hold still) and returns { tick(t0, t1), stop(at) }: tick schedules the layer's events (a bird, a
// drip, a spark) that fall in the window t0..t1. Live, the engine calls tick a few times a second, a little ahead;
// offline, once for the whole render. Nothing here loops audibly: the steady parts are shaped by slow random
// swells, and the events are drawn fresh.
//
// LAYERS at the bottom: name: [maker, target RMS dBFS at level 1, send, how it is made].

import { FOREVER, burst, bubble, wobble, modal, line, clamp } from './core.js';
import { knock, croak, creak, spark } from './sfx.js';
import { tchack } from './voices.js';
import { ROOT } from './tuning.js';

/** Common scaffolding: collects the sources a layer starts so they can be stopped, and gives three places to put events. */
function layer(k, out, t, build) {
  const L = { k, next: {}, tickFns: [] };
  const srcs = k.scoped(() => {
    L.left = k.pan(-0.5);
    L.mid = k.pan(0);
    L.right = k.pan(0.5);
    L.left.connect(out);
    L.mid.connect(out);
    L.right.connect(out);
    L.spot = () => k.R.pick([L.left, L.mid, L.right]);
    build(L);
  });
  return {
    tick(t0, t1) {
      for (const fn of L.tickFns) fn(t0, t1);
    },
    stop(at) {
      for (const s of srcs) {
        try {
          s.stop(at);
        } catch (e) {
          /* already stopped */
        }
      }
      L.tickFns = [];
    },
  };
}

/** Events at random intervals: every(L, 'key', t, () => seconds to the next, (when) => { ... }). */
function every(L, key, t, gap, fn) {
  L.next[key] = t + gap() * L.k.R();
  L.tickFns.push((t0, t1) => {
    let guard = 0;
    while (L.next[key] < t1 && guard++ < 400) {
      const when = Math.max(L.next[key], t0);
      fn(when);
      L.next[key] = when + Math.max(0.01, gap());
    }
  });
}

/** One steady strand of noise: kind -> filters -> wobbles -> pan. f: [[type, hz, q], ...]; w: wobble options list. */
function strand(k, t, dest, kind, filters, wobbles = [], gain = 1, rate = 1) {
  let n = k.noise(kind, t, FOREVER, rate);
  const first = [];
  for (const [type, hz, q] of filters) {
    const f = k.filter(type, hz, q ?? 0.7);
    n.connect(f);
    n = f;
    first.push(f);
  }
  for (const w of wobbles) {
    const g = wobble(k, t, FOREVER, w);
    n.connect(g);
    n = g;
  }
  const g = k.gain(gain);
  n.connect(g).connect(dest);
  return first;
}

/** A slow random drift on a parameter (a filter's frequency, say): cents or Hz, by the unit of the param. */
function drift(k, t, param, rate, depth, kind = 'brown') {
  k.noise(kind, t, FOREVER, rate).connect(k.gain(depth)).connect(param);
}

// ------------------------------------------------------------ air

function wind(k, out, t) {
  return layer(k, out, t, (L) => {
    for (const [side, rate] of [[L.left, 0.93], [L.right, 1.07]]) {
      const [bp] = strand(k, t, side, 'pink', [['bandpass', 420, 0.9], ['lowpass', 1500, 0.5]], [{ kind: 'brown', rate: 0.0022, depth: 2.6 }], 1, rate);
      drift(k, t, bp.detune, 0.002, 2400);
    }
    strand(k, t, L.mid, 'brown', [['lowpass', 220, 0.5]], [{ kind: 'brown', rate: 0.0015, depth: 2 }], 0.5);
  });
}

function heights(k, out, t) {
  return layer(k, out, t, (L) => {
    for (const [side, f] of [[L.left, 1150], [L.right, 1480]]) {
      const [bp] = strand(k, t, side, 'pink', [['bandpass', f, 2.6]], [{ kind: 'brown', rate: 0.003, depth: 2.8 }], 1);
      drift(k, t, bp.detune, 0.0025, 3200);
    }
    // the whistle of wind over an edge of rock
    const [wh] = strand(k, t, L.mid, 'white', [['bandpass', 2300, 16]], [{ kind: 'brown', rate: 0.004, depth: 4 }], 0.35);
    drift(k, t, wh.detune, 0.003, 2200);
    strand(k, t, L.mid, 'brown', [['lowpass', 160, 0.5]], [{ kind: 'brown', rate: 0.002, depth: 2 }], 0.6);
  });
}

function leaves(k, out, t) {
  return layer(k, out, t, (L) => {
    for (const side of [L.left, L.right]) {
      strand(k, t, side, 'pink', [['bandpass', 4600, 0.45], ['highpass', 1800, 0.5]], [{ rate: 0.016, lp: 40, depth: 1.5 }, { kind: 'brown', rate: 0.0018, depth: 3.2 }], 1);
    }
    strand(k, t, L.mid, 'pink', [['bandpass', 900, 0.6]], [{ kind: 'brown', rate: 0.0018, depth: 3 }], 0.25);
    // far off, culms knock together, and now and then one creaks
    every(L, 'knock', t, () => k.R.r(5, 16), (when) => {
      const n = k.R.i(1, 2);
      for (let i = 0; i < n; i++) knock(k, L.spot(), when + i * k.R.r(0.12, 0.3), { hz: k.R.r(280, 520), vel: k.R.r(0.12, 0.3) });
    });
    every(L, 'creak', t, () => k.R.r(14, 40), (when) => {
      const g = k.gain(0.12);
      g.connect(L.spot());
      creak(k, g, when, { dur: k.R.r(0.4, 0.9), pitch: k.R.r(0.6, 0.9) });
    });
  });
}

// ------------------------------------------------------------ water

function stream(k, out, t) {
  return layer(k, out, t, (L) => {
    strand(k, t, L.left, 'pink', [['bandpass', 950, 1.1], ['lowpass', 3600, 0.5]], [{ kind: 'brown', rate: 0.035, depth: 2 }], 1);
    strand(k, t, L.right, 'pink', [['bandpass', 1500, 1.2], ['lowpass', 3600, 0.5]], [{ kind: 'brown', rate: 0.045, depth: 2 }], 0.9);
    strand(k, t, L.mid, 'pink', [['bandpass', 480, 0.8]], [{ kind: 'brown', rate: 0.02, depth: 1.6 }], 0.7);
    every(L, 'bub', t, () => k.R.r(0.03, 0.2), (when) => {
      bubble(k, L.spot(), when, 380 * Math.pow(4.2, k.R()), k.R.r(0.05, 0.2), k.R.r(0.2, 0.9));
    });
  });
}

function falls(k, out, t) {
  return layer(k, out, t, (L) => {
    for (const [side, rate] of [[L.left, 0.95], [L.right, 1.05]]) {
      strand(k, t, side, 'pink', [['lowpass', 2800, 0.5], ['highpass', 100, 0.5]], [{ kind: 'brown', rate: 0.004, depth: 0.7 }], 1, rate);
    }
    strand(k, t, L.mid, 'brown', [['lowpass', 190, 0.5]], [{ kind: 'brown', rate: 0.003, depth: 1 }], 1.6);
    strand(k, t, L.mid, 'white', [['bandpass', 3600, 0.5]], [{ kind: 'brown', rate: 0.01, depth: 1.5 }], 0.07);
  });
}

function rain(k, out, t) {
  return layer(k, out, t, (L) => {
    for (const side of [L.left, L.right]) {
      strand(k, t, side, 'pink', [['bandpass', 3000, 0.35], ['highpass', 700, 0.5]], [{ kind: 'brown', rate: 0.003, depth: 0.8 }], 0.9);
    }
    strand(k, t, L.mid, 'pink', [['lowpass', 700, 0.5]], [{ kind: 'brown', rate: 0.003, depth: 1 }], 0.7);
    every(L, 'drop', t, () => k.R.r(0.04, 0.3), (when) => {
      if (k.R.chance(0.3)) bubble(k, L.spot(), when, k.R.r(900, 2400), k.R.r(0.05, 0.14), 0.4);
      else burst(k, L.spot(), when, { f: k.R.r(1800, 5200), q: 3, a: k.R.r(0.05, 0.2), attack: 0.0006, d: 0.008 });
    });
  });
}

/** A cave, a wet wood: a few drippers, each with its own slow beat and its own note, falling in and out of step. */
function drips(k, out, t) {
  return layer(k, out, t, (L) => {
    strand(k, t, L.mid, 'brown', [['lowpass', 240, 0.5]], [{ kind: 'brown', rate: 0.002, depth: 1.5 }], 0.35);
    const R = k.R;
    for (let i = 0; i < 3; i++) {
      const period = R.r(1.3, 3.9);
      const f = R.r(850, 1700);
      const place = [L.left, L.mid, L.right][i];
      const a = R.r(0.35, 0.7);
      every(L, 'drip' + i, t, () => period * R.r(0.93, 1.07), (when) => {
        burst(k, place, when, { f: 2600, q: 1.5, a: 0.05 * a, attack: 0.0005, d: 0.006 });
        bubble(k, place, when + 0.004, f * R.r(0.97, 1.03), a, 0.4);
      });
    }
  });
}

function bubbles(k, out, t) {
  return layer(k, out, t, (L) => {
    strand(k, t, L.mid, 'brown', [['bandpass', 240, 1]], [{ kind: 'brown', rate: 0.02, depth: 2 }], 1.2);
    strand(k, t, L.mid, 'white', [['bandpass', 6200, 0.7]], [{ kind: 'brown', rate: 0.01, depth: 1.5 }], 0.012);
    every(L, 'bub', t, () => k.R.r(0.02, 0.13), (when) => {
      bubble(k, L.mid, when, k.R.r(170, 540), k.R.r(0.06, 0.24), k.R.r(0.4, 1.3));
    });
  });
}

// ------------------------------------------------------------ fire and rooms

function fire(k, out, t) {
  return layer(k, out, t, (L) => {
    strand(k, t, L.mid, 'brown', [['lowpass', 260, 0.5]], [{ kind: 'brown', rate: 0.006, depth: 2 }], 1.2);
    strand(k, t, L.mid, 'pink', [['bandpass', 850, 0.6]], [{ rate: 0.01, lp: 30, depth: 2 }], 0.2);
    every(L, 'spark', t, () => -Math.log(1 - k.R() * 0.98) * 0.2, (when) => {
      spark(k, k.R.chance(0.7) ? L.mid : L.spot(), when, 0.06 + 0.94 * Math.pow(k.R(), 5));
    });
  });
}

/** A quiet interior: the hush of a small room, and once in a long while the house settling. */
function room(k, out, t) {
  return layer(k, out, t, (L) => {
    strand(k, t, L.mid, 'brown', [['lowpass', 260, 0.5]], [{ kind: 'brown', rate: 0.001, depth: 1 }], 1);
    strand(k, t, L.mid, 'pink', [['bandpass', 500, 0.5]], [], 0.12);
    every(L, 'settle', t, () => k.R.r(9, 24), (when) => {
      modal(k, L.spot(), when, [{ f: k.R.r(240, 420), a: 0.25, d: 0.05 }, { f: k.R.r(700, 1100), a: 0.08, d: 0.025 }], { attack: 0.002 });
    });
  });
}

// ------------------------------------------------------------ living things

function tweet(k, dest, t, f0, f1, dur, a) {
  const g = k.gain(0);
  line(g.gain, t, [[0, 0], [Math.min(0.02, dur * 0.3), a], [dur * 0.7, a * 0.8], [dur, 0]]);
  const os = k.osc('sine', f0, t, t + dur + 0.01);
  os.frequency.setValueAtTime(f0, t);
  os.frequency.exponentialRampToValueAtTime(f1, t + dur);
  os.connect(g).connect(dest);
}

/** Morning birds, at a distance: a bush warbler, a dove, a tit, a small trill. Never two of the same in a row. */
function birds(k, out, t) {
  return layer(k, out, t, (L) => {
    const R = k.R;
    let lastKind = -1;
    every(L, 'bird', t, () => R.r(1.4, 5.5), (when) => {
      let kind = R.i(0, 3);
      if (kind === lastKind) kind = (kind + 1) % 4;
      lastKind = kind;
      const d = L.spot();
      const p = R.detune(120);
      if (kind === 0) {
        // bush warbler: a long held note swelling, then a quick tumble
        const g = k.gain(0);
        line(g.gain, when, [[0, 0], [0.5, 0.2], [0.72, 0.5], [0.78, 0]]);
        k.osc('sine', 1560 * p, when, when + 0.8).connect(g).connect(d);
        tweet(k, d, when + 0.82, 2300 * p, 2500 * p, 0.07, 0.5);
        tweet(k, d, when + 0.92, 3100 * p, 2100 * p, 0.11, 0.5);
        tweet(k, d, when + 1.05, 2350 * p, 1900 * p, 0.12, 0.4);
      } else if (kind === 1) {
        // dove: low and round, in fours
        const f = 520 * p;
        [[0, 1, 0.2], [0.3, 1, 0.2], [0.62, 0.84, 0.32], [1.0, 0.84, 0.36]].forEach(([dt, r, len]) => tweet(k, d, when + dt, f * r * 1.03, f * r, len, 0.4));
      } else if (kind === 2) {
        // tit: two notes, said two or three times
        const n = R.i(2, 3);
        for (let i = 0; i < n; i++) {
          tweet(k, d, when + i * 0.3, 3300 * p, 3200 * p, 0.09, 0.3);
          tweet(k, d, when + i * 0.3 + 0.13, 2600 * p, 2500 * p, 0.11, 0.35);
        }
      } else {
        // a little trill running down
        const n = R.i(7, 12);
        for (let i = 0; i < n; i++) tweet(k, d, when + i * 0.062, (i & 1 ? 2900 : 2500) * p * (1 - i * 0.012), (i & 1 ? 2700 : 2650) * p, 0.045, 0.32 * (1 - i / (n * 1.5)));
      }
    });
  });
}

/** Jackdaws somewhere along the cliff, talking. */
function jackdaws(k, out, t) {
  return layer(k, out, t, (L) => {
    const R = k.R;
    every(L, 'call', t, () => R.r(2.5, 9), (when) => {
      const n = R.pick([1, 1, 2, 2, 3]);
      const d = L.spot();
      let dt = 0.02;
      for (let i = 0; i < n; i++) {
        const g = k.gain(R.r(0.3, 1));
        g.connect(R.chance(0.7) ? d : L.spot());
        tchack(k, g, when + dt, R.r(0.88, 1.16), R.chance(0.15), 1, R.r(0.9, 1.15));
        dt += R.r(0.22, 0.5);
      }
    });
  });
}

/**
 * Crickets (tree crickets on a cool night, which sing low), with no scheduling at all: each is a tone near 2.5 kHz, chopped into pulses by one slow oscillator and
 * gated into chirps by a slower one. Three of them at three tempos never line up the same way twice.
 */
function crickets(k, out, t) {
  return layer(k, out, t, (L) => {
    const R = k.R;
    const gateCurve = new Float32Array(257);
    for (let i = 0; i < 257; i++) {
      const x = (i / 256) * 2 - 1;
      gateCurve[i] = clamp((x - 0.88) / 0.07, 0, 1);
    }
    const pulseCurve = new Float32Array(257);
    for (let i = 0; i < 257; i++) {
      const x = (i / 256) * 2 - 1;
      pulseCurve[i] = clamp((x + 0.1) / 0.6, 0, 1);
    }
    [L.left, L.mid, L.right].forEach((place, i) => {
      const car = k.osc('sine', (2380 + i * 150) * R.detune(50), t, FOREVER);
      const pulse = k.gain(0);
      const gate = k.gain(0);
      const pl = k.osc('sine', 58 + i * 5, t, FOREVER);
      const ps = k.ac.createWaveShaper();
      ps.curve = pulseCurve;
      pl.connect(ps).connect(pulse.gain);
      const gl = k.osc('sine', R.r(1.2, 1.9), t, FOREVER);
      const gs = k.ac.createWaveShaper();
      gs.curve = gateCurve;
      gl.connect(gs).connect(gate.gain);
      drift(k, t, gl.detune, 0.001, 500);
      car.connect(pulse).connect(gate).connect(k.gain(i === 1 ? 0.6 : 1)).connect(place);
    });
  });
}

/** Frogs by the water: a few, each with its own note, calling in bouts and setting each other off. */
function frogs(k, out, t) {
  return layer(k, out, t, (L) => {
    const R = k.R;
    const pond = [0, 1, 2, 3].map((i) => ({ hz: R.r(480, 900), place: [L.left, L.mid, L.right, L.mid][i], a: R.r(0.4, 1) }));
    every(L, 'bout', t, () => R.r(1.2, 5), (when) => {
      const who = R.pick(pond);
      const n = R.i(2, 5);
      const gap = R.r(0.3, 0.44);
      for (let i = 0; i < n; i++) {
        const g = k.gain(who.a);
        g.connect(who.place);
        croak(k, g, when + i * gap, { hz: who.hz * R.detune(20), dur: R.r(0.16, 0.24) });
      }
      if (R.chance(0.45)) {
        const other = R.pick(pond);
        if (other !== who) {
          const g = k.gain(other.a * 0.8);
          g.connect(other.place);
          for (let i = 0; i < 2; i++) croak(k, g, when + gap * 0.5 + (i + 1) * gap, { hz: other.hz, dur: 0.2 });
        }
      }
    });
  });
}

/** Night: far air, a thin shimmer of insects, and a scops owl's single note, every three seconds, for a while. */
function night(k, out, t) {
  return layer(k, out, t, (L) => {
    const R = k.R;
    strand(k, t, L.mid, 'pink', [['bandpass', 260, 0.5]], [{ kind: 'brown', rate: 0.0015, depth: 1.5 }], 1);
    for (const [place, f, hz] of [[L.left, 5600, 21], [L.right, 4500, 15]]) {
      // a band of hiss whose level shivers: the trill of something small, far away
      const n = k.noise('white', t, FOREVER);
      const shiver = k.gain(0.5);
      k.osc('sine', hz, t, FOREVER).connect(k.gain(0.5)).connect(shiver.gain);
      n.connect(k.filter('bandpass', f, 7)).connect(shiver).connect(wobble(k, t, FOREVER, { kind: 'brown', rate: 0.002, depth: 2 })).connect(k.gain(0.22)).connect(place);
    }
    let left = 0;
    const owlAt = R.pick([L.left, L.right]);
    every(L, 'owl', t, () => (left > 0 ? R.r(2.8, 3.2) : R.r(9, 26)), (when) => {
      if (left <= 0) left = R.i(3, 6);
      left--;
      tweet(k, owlAt, when, 690, 640, 0.3, 0.35);
    });
  });
}

/**
 * The void: inside the Circle. Sines on D in exact ratios (1 : 3/2 : 2 : 3 : 4), each breathing at its own exact slow
 * rate. Nothing beats, nothing drifts, nothing is ever a little off. Low: the top partials are there so that a small
 * speaker has something to say.
 */
function void_(k, out, t) {
  return layer(k, out, t, (L) => {
    const f = ROOT / 4;
    [[1, 1, 1 / 16], [3 / 2, 0.5, 1 / 24], [2, 0.5, 1 / 12], [3, 0.22, 1 / 18], [4, 0.14, 1 / 9]].forEach(([r, a, hz], i) => {
      const g = k.gain(a * 0.6);
      const lfo = k.osc('sine', hz, t, FOREVER);
      lfo.connect(k.gain(a * 0.35)).connect(g.gain);
      k.osc('sine', f * r, t, FOREVER).connect(g).connect([L.mid, L.left, L.right][i % 3]);
    });
  });
}

/** Layers made of separate events (silence between): their level is measured only while they sound. */
export const SPARSE = { birds: 1, frogs: 1, jackdaws: 1 };

/** name: [maker, RMS dBFS at level 1, send, how it is made] */
export const LAYERS = {
  wind: [wind, -26, 0.05, 'pink noise through a wandering band near 420 Hz, in slow random gusts, left and right apart'],
  stream: [stream, -26, 0.05, 'three burbling bands of pink noise (480, 950, 1500 Hz) and a steady scatter of rising bubbles'],
  birds: [birds, -27, 0.35, 'now and then a far bird: a bush warbler\'s held note and tumble, a dove in fours, a tit, a small trill'],
  crickets: [crickets, -36, 0.1, 'three tones near 2.5 kHz, each pulsed at ~60 Hz and gated into chirps by its own slow oscillator'],
  fire: [fire, -28, 0.03, 'a low breathing rumble, a flutter of flame, and sparks at random, mostly small'],
  rain: [rain, -27, 0.05, 'a wide soft band of pink noise, a low patter, and near drops as ticks and plinks'],
  falls: [falls, -27, 0.08, 'broad pink noise under 2.8 kHz left and right, a low rumble, a little spray'],
  leaves: [leaves, -30, 0.08, 'grainy high noise in long gusts; far off, bamboo culms knock and sometimes creak'],
  drips: [drips, -34, 0.6, 'three drippers, each with its own period and pitch, in a low hush'],
  room: [room, -42, 0.1, 'almost nothing: a low hush, and rarely the house settling'],
  frogs: [frogs, -27, 0.2, 'four frogs with their own notes calling in bouts, answering each other'],
  night: [night, -36, 0.3, 'far low air, two thin bands of insect shimmer, a scops owl\'s note every three seconds for a while'],
  heights: [heights, -28, 0.1, 'narrow bands of wind near 1.3 kHz wandering widely, a faint whistle over rock, a low push'],
  void: [void_, -30, 0.3, 'sines on D2 in exact ratios 1 : 3/2 : 2 : 3 : 4, each breathing at its own exact rate'],
  bubbles: [bubbles, -30, 0.03, 'the kettle before the boil: a low rumble and a patter of low bubbles'],
  jackdaws: [jackdaws, -28, 0.4, 'jackdaws along the cliff: one to three calls at a time, far, with the valley\'s echo'],
};
