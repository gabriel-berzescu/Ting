// The engine: everything the game can ask for, on one AudioContext given from outside. The live game wraps it in
// createAudio() (index.js); dev/audio.html also builds one on an OfflineAudioContext to render and measure.

import { Kit, dB, clamp } from './core.js';
import { SFX } from './sfx.js';
import { VOICE_SFX, voice as speak, voiceMix, sing } from './voices.js';
import { NOTES } from './instruments.js';
import { LAYERS } from './ambience.js';
import { Player, normSpec, STINGERS, MUSIC_MOODS } from './music.js';
import { freq, pitch, step } from './tuning.js';
import { TRIM } from './levels.js';

/** Sounds that may be dropped when a great many things are already sounding. */
const SMALL = { step: 1, tick: 1, drip: 1, rustle: 1, glint: 1 };
const warned = new Set();
function warnOnce(what, name) {
  const key = what + ':' + name;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn('[audio] unknown ' + what, name);
}

export class Engine {
  /** o: { seed, offline, raw (ignore the measured trims: for calibrating) } */
  constructor(ac, o = {}) {
    this.k = new Kit(ac, o);
    this.trim = o.raw ? {} : TRIM;
    this.layers = {};
    this.dying = [];
    this.player = null;
    this.oldPlayers = [];
    this.lastAt = {};
    this.mode = 0;
    this.lead = o.offline ? 0.03 : 0.015;
  }

  _trim(group, name, fallback = 0) {
    const g = this.trim[group];
    return dB(g && Number.isFinite(g[name]) ? g[name] : fallback);
  }

  // ------------------------------------------------------------ one-shots

  /** Returns how long the sound lasts, in seconds. */
  sfx(name, o = {}) {
    const k = this.k;
    let key = name;
    let def = SFX[name] || VOICE_SFX[name];
    if (!def) {
      warnOnce('sfx', name);
      key = 'tick';
      def = SFX.tick;
    }
    const [fn, max, , send] = def;
    const now = k.now;
    if (!k.offline) {
      if (now - (this.lastAt[key] ?? -1) < 0.025) return 0;
      if (k.live > 40 && SMALL[key]) return 0;
      this.lastAt[key] = now;
    }
    const t = now + this.lead + Math.max(0, o.delay || 0);
    const c = colour(o);
    const out = k.out(t, { bus: 'sfx', x: o.x, gain: this._trim('sfx', key) * vol(o) * c.gain, send: (o.send ?? send) * c.send, dull: c.dull, dur: max });
    const end = fn(k, out, t, o);
    out._item.t = end + 0.3;
    return end - now;
  }

  voice(kind, mood, o = {}) {
    const k = this.k;
    const now = k.now;
    const key = String(kind);
    if (!k.offline) {
      if (now - (this.lastAt['v:' + key] ?? -1) < 0.06) return 0;
      this.lastAt['v:' + key] = now;
    }
    const mix = voiceMix(key);
    const t = now + this.lead + Math.max(0, o.delay || 0);
    const c = colour(o);
    const out = k.out(t, { bus: 'voice', x: o.x, gain: dB(mix.lv) * vol(o) * c.gain, send: (o.send ?? mix.send) * c.send, dull: c.dull, dur: 6 });
    // formants make some syllables jump out: each voice passes a soft ceiling of its own before it is placed
    const pre = k.gain(this._trim('voice', key, this.trim.voiceDefault ?? 0));
    const soft = k.ac.createWaveShaper();
    soft.curve = k.softCurve();
    pre.connect(soft).connect(out);
    out._item.nodes.push(pre, soft);
    const end = speak(k, pre, t, key, mood, o);
    out._item.t = end + 0.3;
    return end - now;
  }

  /**
   * One note. instr: a name in NOTES, or any voice kind (that spirit sings the note in its own register).
   * tone: a tone name or Hz. o: { octave, tuning, dur, vel, x, delay, ...the instrument's own }.
   * Returns { dur, stop(fade) }: a long note (give it a long dur) can be let go early.
   */
  note(instr, tone, o = {}) {
    const def = NOTES[instr];
    const f = def ? pitch({ tone, octave: o.octave, tuning: o.tuning, hz: o.hz }, 'gong', def[1], def[2]) : pitch({ tone, octave: o.octave, tuning: o.tuning, hz: o.hz }, 'gong', 0);
    return this.play(instr, f, o, this.k.now + this.lead + Math.max(0, o.delay || 0), null);
  }

  /** Sound instrument `instr` at f Hz at time t, into `dest` (a node) or the sfx bus. */
  play(instr, f, o, t, dest, gain = 1) {
    const k = this.k;
    const def = NOTES[instr];
    let fn, max, send, trim;
    if (def) {
      [fn, , , max, , send] = def;
      if (o.dur) max = Math.min(max, o.dur * 1.2 + 4);
      trim = this._trim('note', instr);
    } else {
      const kind = String(instr);
      const dur = o.dur ?? 1.2;
      fn = (kk, out, tt, ff, oo) => sing(kk, out, tt, kind, ff, dur, oo);
      max = dur + 3;
      const mix = voiceMix(kind);
      send = mix.send + 0.1;
      trim = this._trim('voice', kind, this.trim.voiceDefault ?? 0) * dB(mix.lv - 3);
    }
    const c = colour(o);
    const out = k.out(t, { dest, bus: 'sfx', x: o.x, gain: trim * gain * vol(o) * c.gain, send: (o.send ?? send) * c.send, dull: c.dull, dur: max });
    let end = t;
    const srcs = k.scoped(() => {
      end = fn(k, out, t, f, o);
    });
    out._item.t = end + 0.3;
    return {
      dur: end - k.now,
      stop(fade = 0.5) {
        const now = k.now;
        try {
          out.gain.cancelScheduledValues(now);
          out.gain.setTargetAtTime(0, now, Math.max(0.01, fade / 4));
          for (const s of srcs) s.stop(now + fade * 1.5 + 0.05);
          out._item.t = now + fade * 1.5 + 0.3;
        } catch (e) {
          /* it had already ended */
        }
      },
    };
  }

  /** A short musical figure. o: { mode (a tone name; default: the music's mode), x, vol } */
  stinger(name, o = {}) {
    let fig = STINGERS[name];
    if (!fig) {
      warnOnce('stinger', name);
      fig = STINGERS.step;
    }
    const k = this.k;
    const m = o.mode ? normSpec({ mode: o.mode }).mode : this.mode;
    const t = k.now + this.lead + Math.max(0, o.delay || 0);
    let end = 0;
    for (const [dt, instr, s, opts] of fig) {
      const h = this.play(instr, step(m + s), { ...opts, x: o.x }, t + dt, k.bus.music, this._trim('music', 'stinger') * vol(o));
      end = Math.max(end, h.dur);
    }
    return end;
  }

  // ------------------------------------------------------------ beds

  /** mix: { layer: level 0..1 }. Layers not named fade away. o.fade: seconds (2). */
  ambience(mix, o = {}) {
    const k = this.k;
    const t = k.now;
    const fade = Math.max(0.01, o.fade ?? 2);
    const want = {};
    if (mix && typeof mix === 'object') {
      for (const name of Object.keys(mix)) {
        if (!LAYERS[name]) {
          warnOnce('ambience layer', name);
          continue;
        }
        const lv = clamp(Number(mix[name]) || 0, 0, 1);
        if (lv > 0) want[name] = lv;
      }
    }
    for (const name of Object.keys(this.layers)) {
      if (want[name]) continue;
      const L = this.layers[name];
      delete this.layers[name];
      L.gain.gain.cancelScheduledValues(t);
      L.gain.gain.setTargetAtTime(0, t, fade / 4);
      L.until = t + fade * 1.6;
      L.layer.stop(L.until);
      this.dying.push(L);
    }
    for (const name of Object.keys(want)) {
      let L = this.layers[name];
      const target = this._trim('amb', name) * Math.pow(want[name], 1.5);
      if (!L) {
        const [make, , send] = LAYERS[name];
        const gain = k.gain(0);
        gain.connect(k.bus.amb);
        const s = k.gain(send);
        gain.connect(s).connect(k.send);
        L = this.layers[name] = { gain, send: s, layer: make(k, gain, t + 0.02) };
        if (fade <= 0.02) gain.gain.setValueAtTime(target, t);
      }
      L.level = want[name];
      if (fade > 0.02) {
        L.gain.gain.cancelScheduledValues(t);
        L.gain.gain.setTargetAtTime(target, t, fade / 3);
      }
    }
  }

  /** spec: { mode, mood, density, voices } or null. o.fade: seconds for stopping (3). */
  music(spec, o = {}) {
    const k = this.k;
    const t = k.now;
    const s = normSpec(spec);
    if (!s) {
      if (this.player) {
        const P = this.player;
        this.player = null;
        const fade = Math.max(0.05, o.fade ?? 3);
        P.spec = null;
        P.queue = [];
        P.gain.gain.cancelScheduledValues(t);
        P.gain.gain.setTargetAtTime(0, t, fade / 4);
        P.until = t + fade * 1.6;
        this.oldPlayers.push(P);
      }
      return;
    }
    this.mode = s.mode;
    if (!this.player) {
      const gain = k.gain(1);
      gain.connect(k.bus.music);
      const P = new Player(k, (n) => {
        const mood = P.spec ? P.spec.mood : 'morning';
        this.play(n.instr, n.f, n.o, n.t, gain, this._trim('music', mood));
      });
      P.gain = gain;
      this.player = P;
    }
    this.player.set(s, t);
  }

  // ------------------------------------------------------------ time

  /** Schedule whatever falls between t0 and t1: ambience events, the music's next notes. */
  tick(t0, t1) {
    for (const name in this.layers) this.layers[name].layer.tick(t0, t1);
    if (this.player) this.player.tick(t0, t1);
  }

  /** Live: called a few times a second. Schedules a little ahead and clears away what has ended. */
  pump() {
    const k = this.k;
    const now = k.now;
    this.tick(now + 0.03, now + 0.5);
    k.sweepTrash();
    if (this.dying.length) {
      this.dying = this.dying.filter((L) => {
        if (L.until > now) return true;
        try {
          L.gain.disconnect();
          L.send.disconnect();
        } catch (e) {
          /* gone */
        }
        return false;
      });
    }
    if (this.oldPlayers.length) {
      this.oldPlayers = this.oldPlayers.filter((P) => {
        if (P.until > now) return true;
        try {
          P.gain.disconnect();
        } catch (e) {
          /* gone */
        }
        return false;
      });
    }
  }

  space(name, fade) {
    this.k.space(name, fade);
  }
}

/**
 * Options any one-shot understands: soft (quieter, a little duller), far (quieter, duller, more of the room),
 * muffled (heard through something: a low-pass), big (a little louder), small (a little quieter).
 */
function colour(o) {
  let gain = 1;
  let send = 1;
  let dull = 0;
  if (o.soft) (gain *= 0.5), (dull = 4200);
  if (o.small) gain *= 0.7;
  if (o.big || o.hard) gain *= 1.3;
  if (o.far) (gain *= 0.4), (send *= 2.5), (dull = Math.min(dull || 9e9, 2400));
  if (o.muffled) (gain *= 0.8), (dull = Math.min(dull || 9e9, 900));
  return { gain, send, dull };
}

function vol(o) {
  const v = o.vol ?? o.gain ?? 1;
  return Number.isFinite(v) ? clamp(v, 0, 2) : 1;
}

export { freq, MUSIC_MOODS };
