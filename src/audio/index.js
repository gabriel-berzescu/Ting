// The sound of Ting. Every sound is made here, in code, with the Web Audio API: there are no audio files.
//
//   const audio = createAudio();
//   audio.unlock()                       on a touch: makes (or wakes) the AudioContext. Safe to call on every pointerdown.
//   audio.setMuted(bool)
//   audio.sfx(name, opts)                a one-shot effect; opts.x (stage x, 0..1920) places it
//   audio.voice(kind, mood, opts)        a spirit says something
//   audio.note(instr, tone, opts)        one musical note; returns { dur, stop(fade) }
//   audio.ambience(mix, opts)            the scene's bed: { wind: 0.3, stream: 0.6 }; opts.fade seconds
//   audio.music(spec, opts)              { mode, mood, density, voices } or null
//   audio.stinger(name, opts)            'solve' | 'step' | 'wonder' | 'arrive' | 'sad' | 'act'
//   audio.space(name)                    the room everything sounds in: 'room' | 'open' | 'forest' | 'cave' | 'heights' | 'void' | 'dry'
//   audio.freq(tone, octave, tuning)     Hz of a tone
//
// Every method can be called at any time: before the first touch, with names that do not exist, in a browser with no
// sound at all. None of them throws. See README.md for every name and how each sound is made.

import { Engine } from './engine.js';
import { freq, step, pitch, cents, ROOT, TONES, TUNINGS } from './tuning.js';
import { SFX } from './sfx.js';
import { VOICE_SFX, VOICES, MOODS } from './voices.js';
import { NOTES } from './instruments.js';
import { LAYERS } from './ambience.js';
import { MUSIC_MOODS, STINGERS } from './music.js';
import { SPACES } from './core.js';

export { freq, step, pitch, cents, ROOT, TONES, TUNINGS };

/** Every name the audio knows, for tools and tests. */
export const NAMES = {
  sfx: [...Object.keys(SFX), ...Object.keys(VOICE_SFX)],
  voices: [...Object.keys(VOICES), 'jackdaw', 'oriole', 'cricket'],
  moods: MOODS,
  instruments: Object.keys(NOTES),
  layers: Object.keys(LAYERS),
  music: Object.keys(MUSIC_MOODS),
  stingers: Object.keys(STINGERS),
  spaces: Object.keys(SPACES),
};

export function createAudio() {
  let ac = null;
  let eng = null;
  let timer = null;
  let muted = false;
  let dead = false; // no Web Audio here: stay silent for good
  // what the scene has asked for, kept so it can begin when sound becomes possible
  // (also while muted or hidden, when the context's clock stands still)
  const want = { amb: null, music: null, space: null };
  const dirty = { amb: false, music: false, space: false };

  const running = () => !!eng && ac.state === 'running';

  function apply() {
    if (!running()) return;
    if (dirty.space) eng.space(want.space.name, want.space.fade);
    if (dirty.amb) eng.ambience(want.amb.mix, want.amb.o);
    if (dirty.music) eng.music(want.music.spec, want.music.o);
    dirty.space = dirty.amb = dirty.music = false;
  }

  function start() {
    if (ac || dead) return;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) {
      dead = true;
      return;
    }
    try {
      ac = new AC({ latencyHint: 'interactive' });
      eng = new Engine(ac, {});
      eng.k.muteGain.gain.value = muted ? 0 : 1;
    } catch (e) {
      console.warn('[audio] no sound:', e && e.message);
      ac = null;
      eng = null;
      dead = true;
      return;
    }
    ac.onstatechange = () => safe(apply)();
    timer = setInterval(
      safe(() => {
        if (running()) eng.pump();
      }),
      120,
    );
    document.addEventListener(
      'visibilitychange',
      safe(() => {
        if (!ac) return;
        if (document.hidden) ac.suspend();
        else if (!muted) ac.resume();
      }),
    );
  }

  function unlock() {
    start();
    if (!ac) return;
    if (ac.state !== 'running' && !muted && !document.hidden) {
      const p = ac.resume();
      if (p && p.then) p.then(safe(apply), () => {});
    }
    apply();
  }

  // A touch's pointerdown is not yet a "user activation" for browsers: pointerup, touchend, click and keydown are.
  // So listen for those as well, or a phone's first tap would stay silent.
  if (typeof window !== 'undefined' && window.addEventListener) {
    let n = 0;
    const wake = safe(() => {
      if (ac && ac.state === 'running') {
        if (++n > 3) for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.removeEventListener(ev, wake, true);
        return;
      }
      unlock();
    });
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  }

  function safe(fn) {
    return (...args) => {
      try {
        return fn(...args);
      } catch (e) {
        console.warn('[audio]', e);
        return undefined;
      }
    };
  }

  const NO_NOTE = { dur: 0, stop() {} };

  return {
    unlock: safe(unlock),

    setMuted: safe((m) => {
      muted = !!m;
      if (!eng) return;
      const g = eng.k.muteGain.gain;
      const t = ac.currentTime;
      if (muted) {
        g.cancelScheduledValues(t);
        g.setTargetAtTime(0, t, 0.04);
        // a muted game should cost nothing: stop the clock once the fade is done
        setTimeout(safe(() => muted && ac && ac.state === 'running' && ac.suspend()), 300);
      } else {
        g.cancelScheduledValues(t);
        g.setTargetAtTime(1, t, 0.06);
        if (!document.hidden) {
          const p = ac.resume();
          if (p && p.then) p.then(safe(apply), () => {});
        }
      }
    }),

    get muted() {
      return muted;
    },

    sfx: safe((name, o) => (running() ? eng.sfx(name, o || {}) : 0)),
    voice: safe((kind, mood, o) => (running() ? eng.voice(kind, mood, o || {}) : 0)),
    note: safe((instr, tone, o) => (running() ? eng.note(instr, tone, o || {}) : NO_NOTE)),
    stinger: safe((name, o) => (running() ? eng.stinger(name, o || {}) : 0)),

    ambience: safe((mix, o) => {
      want.amb = { mix: mix || {}, o: o || {} };
      dirty.amb = true;
      apply();
    }),

    music: safe((spec, o) => {
      want.music = { spec: spec || null, o: o || {} };
      dirty.music = true;
      apply();
    }),

    space: safe((name, fade) => {
      want.space = { name, fade };
      dirty.space = true;
      apply();
    }),

    freq,
    names: NAMES,

    /** For tools: the engine and its context, once there is one. */
    get engine() {
      return eng;
    },
    get state() {
      return dead ? 'none' : ac ? ac.state : 'waiting';
    },
    dispose: safe(() => {
      if (timer) clearInterval(timer);
      if (ac) ac.close();
      ac = null;
      eng = null;
    }),
  };
}
