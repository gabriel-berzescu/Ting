// The tuning of the world. Everything pitched in the game takes its frequencies from here.
//
// The five tones are degrees 1 2 3 5 6 of a pentatonic scale on D:
//   gong 宮 D   shang 商 E   jue 角 F#   zhi 徵 A   yu 羽 B
//
// Two temperaments, and the difference between them is part of the story:
//
// 'valley'  三分損益 (sanfen sunyi), the old Chinese way of cutting bamboo pipes by thirds: up a fifth, down a fourth,
//           again and again. Every interval is made of fifths (3/2). Its thirds are wide and bright, and they beat a
//           little when held together: handmade, alive. gong 1, shang 9/8, jue 81/64, zhi 3/2, yu 27/16.
// 'pure'    five-limit just intonation, the Circle's: the thirds are 5/4 and 5/3, exact, and a chord of them is
//           perfectly still. gong 1, shang 9/8, jue 5/4, zhi 3/2, yu 5/3.
//
// gong, shang and zhi are the same in both. jue and yu differ by a syntonic comma (81/80, 21.5 cents): the Circle's jue
// and yu sit that much lower than the valley's. That is where the two worlds rub, and where they can meet: a pure tone
// can bend up to the valley's (sfx 'pure' with { to: 'valley' }).

/** gong at octave 0: D4. */
export const ROOT = 293.6648;

export const TONES = ['gong', 'shang', 'jue', 'zhi', 'yu'];

export const TUNINGS = {
  valley: { gong: 1, shang: 9 / 8, jue: 81 / 64, zhi: 3 / 2, yu: 27 / 16 },
  pure: { gong: 1, shang: 9 / 8, jue: 5 / 4, zhi: 3 / 2, yu: 5 / 3 },
};

/**
 * Hz of a tone. tone: one of TONES, or a number (taken as Hz, only the octave shift is applied).
 * octave: whole octaves up or down from the octave of D4. tuning: 'valley' (default) or 'pure'.
 */
export function freq(tone, octave = 0, tuning = 'valley') {
  const o = Number.isFinite(octave) ? octave : 0;
  if (typeof tone === 'number' && Number.isFinite(tone) && tone > 0) return tone * Math.pow(2, o);
  const T = TUNINGS[tuning] || TUNINGS.valley;
  return ROOT * (T[tone] || 1) * Math.pow(2, o);
}

/** Hz of a scale step: 0 is gong at octave 0, 1 shang, ... 5 gong an octave up, -1 yu below. For melodies that walk the scale. */
export function step(i, tuning = 'valley') {
  const n = Math.round(i);
  const oct = Math.floor(n / 5);
  return freq(TONES[n - oct * 5], oct, tuning);
}

/** The scale step of a tone name (gong 0 ... yu 4). */
export function stepOf(tone) {
  const i = TONES.indexOf(tone);
  return i < 0 ? 0 : i;
}

/** Cents from frequency a up to b. */
export function cents(a, b) {
  return 1200 * Math.log2(b / a);
}

/**
 * The pitch a sound should have, from its options: o.hz wins; a numeric o.tone is Hz (o.octave still shifts it);
 * otherwise the named tone (or defTone) in the sound's own home octave baseOct, shifted by o.octave, in o.tuning (or defTuning).
 */
export function pitch(o, defTone = 'gong', baseOct = 0, defTuning = 'valley') {
  if (o && o.hz > 0) return o.hz;
  const tone = (o && o.tone) ?? defTone;
  const oct = (o && Number.isFinite(o.octave) && o.octave) || 0;
  if (typeof tone === 'number') return freq(tone, oct);
  return freq(tone, baseOct + oct, (o && o.tuning) ?? defTuning);
}
