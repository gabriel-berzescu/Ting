# The sound of Ting

Every sound in the game is made in the browser with the Web Audio API. There are no audio files.

The sound tells the same story as the picture. The valley's sounds are handmade: breathy, a few cents off, noisy at the edges, never twice the same. The Circle's sounds are sines in exact ratios: beautiful, and still. In the last act the two meet.

Nobody who made this could hear it. It was designed from acoustics and then measured (see "How it was measured"). Gabriel is the listener; "Where to listen first" says where his ears are most needed.

To hear everything: start the studio and open `http://127.0.0.1:4780/dev/audio.html`. Every name below is a button there.

## Interface

```js
import { createAudio, freq } from './audio/index.js';
const audio = createAudio();
```

| call | what it does |
|---|---|
| `unlock()` | Makes the AudioContext on the first call and wakes it on later ones. Safe on every pointerdown. (The module also listens for pointerup, touchend, click and keydown itself, because on a phone a touch's pointerdown does not yet count as a user gesture.) |
| `setMuted(bool)` | Fades out and then suspends the context, so a muted game costs nothing. |
| `sfx(name, opts)` | A one-shot. Returns its length in seconds. Unknown names play `tick` and warn once. |
| `voice(kind, mood, opts)` | A spirit says something. Returns its length in seconds. Unknown kinds get a voice drawn from the hash of their name; unknown moods are `chat`. |
| `note(instr, tone, opts)` | One note. `tone` is a tone name or Hz. Returns `{ dur, stop(fade) }`. `instr` may also be any voice kind: that spirit sings the note. |
| `ambience(mix, opts)` | The bed: `{ wind: 0.3, stream: 0.6 }`. Layers not named fade out. `opts.fade` seconds (2). |
| `music(spec, opts)` | `{ mode, mood, density, voices }` or `null`. Calling again with a changed spec shifts at the next phrase. `opts.fade` (3) for stopping. |
| `stinger(name, opts)` | A short figure, in the music's mode (or `opts.mode`). |
| `space(name)` | **Added.** The room everything sounds in. See "Spaces". |
| `freq(tone, octave, tuning)` | Hz of a tone. Also exported from the module, with `step`, `pitch`, `cents`, `ROOT`, `TONES`, `TUNINGS`, `NAMES`. |

Also there: `audio.names` (every name, as lists), `audio.state` (`'waiting'` before the first touch, then the context's state, `'none'` where there is no Web Audio), `audio.muted`, `audio.engine`, `audio.dispose()`.

No method throws. Before the first touch, while muted, and while the tab is hidden, one-shots are dropped; the last `ambience`, `music` and `space` asked for are remembered and begin when sound becomes possible.

### Options every one-shot understands (`sfx`, `voice`, `note`)

| option | meaning |
|---|---|
| `x` | stage x, 0..1920: where it sits between the speakers (gently: the stage's edges are 55% to a side) |
| `delay` | seconds from now |
| `vol` (or `gain`) | 0..2, multiplies the level |
| `soft` | half as loud, a little duller |
| `far` | much quieter, duller, more of the room |
| `muffled` | heard through something: a low-pass at 900 Hz |
| `big`, `hard` | a little louder; `small` a little quieter |
| `send` | 0..1, how much goes to the rooms (each sound has its own default) |

Sounds with a pitch also take `tone` (a tone name, or Hz), `octave` (whole octaves from the sound's own home octave) and `tuning` (`'valley'` or `'pure'`).

## Tuning

Defined in `tuning.js`. Root: **D**. gong 宮 D, shang 商 E, jue 角 F#, zhi 徵 A, yu 羽 B. Octave 0 is the octave of D4 (293.66 Hz).

| tone | valley (三分損益, made of fifths) | Hz at octave 0 | pure (five-limit just) | Hz at octave 0 |
|---|---|---|---|---|
| gong | 1 | 293.66 | 1 | 293.66 |
| shang | 9/8 | 330.37 | 9/8 | 330.37 |
| jue | 81/64 | 371.67 | 5/4 | 367.08 |
| zhi | 3/2 | 440.50 | 3/2 | 440.50 |
| yu | 27/16 | 495.56 | 5/3 | 489.44 |

The valley uses sanfen sunyi, the old way of cutting bamboo pipes by thirds: every interval is made of fifths, and the thirds come out wide and bright and beat a little when held. The Circle uses just intonation: its thirds are exact and its chords stand still. gong, shang and zhi are the same in both. jue and yu differ by a syntonic comma (21.5 cents): the Circle's are lower. That is where the two worlds rub, and where they can meet: `sfx('pure', { tone: 'jue', to: 'valley', dur: 3 })` is a pure tone bending up to the valley's.

On top of the temperament, valley instruments are humanized by a few cents per note (bells and glints ±4 to 7; plucked strings start 9 cents sharp and settle). Ting's ring is not randomized in pitch.

Home octaves (what `octave: 0` means for each sound):

| sound | home octave | range of the five tones |
|---|---|---|
| `ting` | +2 | D6 1175 Hz .. B6 1982 Hz (zhi, the empty bowl: 1762 Hz) |
| `knock`, `bamboo` | +1 | D5 587 .. B5 991 |
| `chime`, `bell`, `oriole`, `kettle`/`whistle`, `drop`/`drip` | +2 | D6 .. B6 |
| `pure`, `croak`/`frog`, `xiao`, `mushroom` | +1 | D5 .. B5 |
| `bowl` | 0 | D4 .. B4 |
| `qin` | -1 | D3 147 .. B3 248 |
| `bong`, `hum`, `bronze` | -2 | D2 73 (with strong partials at 147, 217 and 305 Hz) |

To change the root or a ratio, edit `ROOT` or `TUNINGS` in `tuning.js`: everything follows.

## The room, the buses, the master

```
sound -> its own gain and pan -> bus (sfx | voice | music | amb) -> mix -> compressor -> soft ceiling -> mute -> out
                           \-> send -> two rooms (convolvers with generated responses) -> mix
```

- Two rooms, both made of shaped noise: `near` (0.35 s, a small wooden room) and `far` (2.6 s, a valley, a cave). `space(name)` sets how much of each returns.
- The compressor is gentle (threshold -12 dB, ratio 5, knee 9); its built-in make-up gain (3.9 dB, fixed by the Web Audio spec for these settings) is taken out again, so quiet sounds pass at exactly unity.
- After it, a soft ceiling: a curve that is a straight line up to 0.5 and bends toward 0.7. Nothing can leave louder than -3.1 dBFS.
- Each voice also passes a small soft ceiling of its own (straight to -11 dBFS, bending toward -7), because formants make some syllables jump out.
- When more than 40 one-shots are sounding, the smallest ones (`step`, `tick`, `drip`, `rustle`, `glint`) are dropped. The same effect asked twice within 25 ms plays once.
- Noise is three shared buffers (white 3 s, pink 6 s, brown 6 s). No AudioWorklet anywhere.

### Spaces: `space(name)`

| name | near room | far room | for |
|---|---|---|---|
| `dry` | 0 | 0 | nothing at all |
| `room` | 0.5 | 0.12 | the hut |
| `open` (default) | 0.25 | 0.5 | garden, stream |
| `forest` | 0.3 | 0.75 | grove, pine |
| `cave` | 0.25 | 1.3 | the mushroom hollow, the well |
| `heights` | 0.1 | 0.9 | cliff, terrace, summit |
| `void` | 0 | 1.6 | inside the Circle |

`sfx('perfect')` sends nothing to the rooms on purpose: a perfected thing gets no echo.

## Music: `music({ mode, mood, density, voices })`

Someone alone, playing to themselves. A player composes one short phrase, plays it, and waits; nothing repeats.

- `mode`: the tone phrases come to rest on (the same five pitches, another home). `'yu'` sounds minor, `'gong'` and `'zhi'` open and bright.
- `density` 0..1: how soon the next phrase comes. The rest between phrases slides between the mood's shortest and longest. `0` plays nothing.
- `voices`: optional list to keep to: `'qin'`, `'xiao'`, `'bowl'`, `'bell'`, `'pure'`.

| mood | who plays | pace | rest between phrases (density 1 .. 0) | character |
|---|---|---|---|---|
| `morning` | qin, some xiao, a bell | 0.62 s | 3 .. 15 s | phrases lean upward |
| `walk` | qin, a bell, a little xiao | 0.46 s | 2 .. 10 s | steadier rhythm |
| `forest` | xiao, qin, bowl | 0.82 s | 4 .. 18 s | lower, slower |
| `height` | xiao, bells, qin harmonics | 0.92 s | 5 .. 20 s | high and thin |
| `dusk` | qin, bowl, xiao | 0.78 s | 4 .. 16 s | low, phrases lean downward |
| `night` | bowl, qin harmonics, a bell | 1.0 s | 6 .. 24 s | very sparse |
| `void` | pure sines only, just intonation | 1.5 s exactly | 3 .. 15 s, in whole beats | mirrored shapes, even lengths, exact fifths: no rubato at all |
| `home` | qin, xiao, bowl, and one long quiet sine under them | 0.66 s | 3 .. 13 s | the two worlds together; the sine is in the valley's tuning |

The qin slides into about a quarter of its notes, plays harmonics, adds a low open string under some phrases, and sometimes the xiao answers its last note.

Stingers: `solve` (a thing comes right: three rising qin harmonics, a bell, a bowl under), `step` (a small thing comes right: two harmonics), `wonder` (xiao rising, bells scattered above, a low bowl), `arrive` (a low qin octave settling onto the home tone), `sad` (xiao falling yu, zhi, jue over a low qin), `act` (a chapter turns: bowl, a rising qin arpeggio, xiao, bells). Unknown names play `step`. Extra options such as `{ act }` are ignored.

## Voices

`voice(kind, mood, opts)`. Moods: `wake`, `chat`, `happy`, `grumpy`, `sad`, `surprised`, `sleepy`, `laugh`, `yes`, `no`. Each kind and mood has three sayings that take turns. Options: `pitch` (multiplies the home pitch), `rate`, `variant` (0, 1, 2), and for the circle `alive` (0..1).

A voice is a buzz and a breath through three moving band-pass filters (formants), shaped syllable by syllable. The kind sets the mouth's size, the pitch, the roughness, the favourite vowels and onsets; the mood writes the sentence.

| kind | character |
|---|---|
| `cup` | smug, pinched nose, a small ceramic ring on each syllable |
| `kettle` | fussy, nasal, quick, with puffs of steam |
| `stove` | low, warm, slow |
| `ladle` | a kind aunt: soft, round, gentle vibrato |
| `broom` | dry and whiskery: mostly whisper |
| `candle` | small, breathy, flickering |
| `spoon` | bright and quick, with a metal ping |
| `lid` | clattering: a square buzz that rattles |
| `stone` | very low, very slow, unsteady in pitch |
| `frog` | pulsed like a croak, bouncy |
| `snail` | tiny, slow, gliding from note to note |
| `well` | deep, with its own echo and the odd drip |
| `lantern` | old stone: low, trembling |
| `bamboo` | hollow (odd harmonics), with a woody knock on each syllable |
| `oriole` | not a mouth: a whistled phrase on the five tones (D6..B6 and above) |
| `wind` | no voice at all: whistling noise that glides |
| `mushroom` | three small voices at once, a few cents apart |
| `elder` | wise and wheezy: half breath, a tremble, a thin whistle in the chest |
| `pine` | ancient: the voice begins in a creak of wood |
| `axe` | rusty (a rough flutter), sorry for itself: every sentence droops |
| `carp` | under water: dull, with bubbles |
| `dragon` | young, bright, two voices at once, bubbles, sentences that climb |
| `lion` | gruff and growling; when happy, laughing, surprised or saying yes it forgets itself and squeaks, two and a half times higher |
| `bell` | huge and slow, with bronze partials ringing after each syllable |
| `jackdaw` | not a mouth: the real bird's "tchack" (see below) |
| `circle` | not a mouth: sines in exact ratios, every tone the same length. With `{ alive: 0..1 }` a sung vowel and a breath come in under them |
| `pebble` | small, quick, clicky |
| `turtle` | low, slow, soft |
| `cricket` | not a mouth: chirps of wing pulses near 3.3 kHz |
| `hedgehog` | snuffly: two sniffs before it speaks |
| `spider` | tiny and whispery, with a plucked-thread tick |
| `firefly` | a soft sine that glows on and off |
| anything else | a preset drawn from the hash of the name: the same every time (`hermit`, `teapot`, ...) |

**The jackdaw** is held to measurements of real birds. The contact call is 157 ± 22 ms long with a mean fundamental of 709 ± 116 Hz, falling, with a turn part-way (Szipl, Baotic & Kotrschal 2025, Animal Cognition 29:2). The contour used is 800 → 715 Hz over the first 54% of the call, then faster down to 580 Hz, as in the jackdaw of the CHIMERA synth (`git-repos\chimera-vocal-synth`, branch `jackdaw`), which Gabriel has heard and approved. Here it is a much simpler model: two buzzes 18 cents apart (the two sides of the syrinx) through three resonances (windpipe near 950 and 2850 Hz, a beak cavity that opens from 1250 to 1950 Hz and closes again), a breath of noise before. The rough form of the call lets the two sides drift apart. The resonances are estimates, not measurements.

Voiced effects use a kind's voice: `sfx('yawn', { kind: 'stove' })`, also `sneeze`, `sigh`, `gulp`; `snore` takes `{ pitch }`.

## Levels

Every sound has a target level in its table (`SFX`, `VOICE_SFX`, `NOTES`, `LAYERS`; voices aim at -14 dBFS peak plus the kind's `lv`; music at -26 dBFS RMS while sounding). `levels.js` holds the trims that put each sound on its target. It is generated: to change a level, change the target, run `node tools/shot.mjs "/dev/audio.html?measure=1" --eval "window.__result" --timeout 400000`, and take `trims` from the result (each is the old trim minus how far the sound was off).

Ambience levels: a layer at level 1 has the RMS in its table; the gain follows level^1.5 (0.5 is 9 dB down, 0.3 is 16 dB down). Beds are meant to sit near -32 dBFS as a whole.

## How it was measured

`dev/audio.html?measure=1` renders every sound on an `OfflineAudioContext` through the same graph the game uses (buses, rooms in the `open` space, compressor, ceiling) and reads the result into `window.__result` (`rows`, `flags`, `trims`). Narrow it with `measure=sfx,note` (groups: sfx, voice, note, amb, bed, music, stinger, master) and `only=<part of a name>`; `raw=1` ignores the trims.

What each column means:

- **peak dBFS**: the largest sample in either channel. A centred sound is 3 dB down in each channel (equal-power pan); at the stage's edge the near channel is 2.3 dB up.
- **ms to -60 dB**: from the first moment to the last that are within 60 dB of the loudest, rooms included (the `open` space adds about a second of tail to short sounds).
- **attack ms**: from 10% to 90% of the envelope's peak (2 ms resolution).
- **centroid Hz**: the power-weighted mean frequency.
- **2-5 kHz share dB**: how much of the sound's power lies where the ear is sorest (0 = all of it, -10 = a tenth).
- **cents off**: the partial nearest the intended pitch, found on a 65536-point FFT of up to 0.68 s after the attack, against the intended frequency. **YIN f0** is an independent estimate (de Cheveigné & Kawahara 2002); it is unreliable for bells and bowls, whose partials are not harmonic.

## Every name, with its measured numbers

Second measuring pass, 48 kHz, space `open`. See "What is measured" below for what changed after it.

### Effects: `sfx(name, opts)`

| name | how it is made | peak dBFS | ms to -60 dB | attack ms | centroid Hz | 2-5 kHz share dB |
|---|---|---|---|---|---|---|
| `ting` | porcelain bowl: a split (2,0) mode that beats faintly (the chip), partials at 2.71x and 5.15x, a 12 ms noise tap. { tone, octave, vel, perfect, long } | -10 | 1880 | 2 | 1776 | -23.6 |
| `thud` | the bowl with something solid in it: damped 310/640 Hz knock and low noise, no ring | -13.6 | 1242 | 2 | 321 | -49.5 |
| `tok` | a ceramic foot landing: damped modes at 1.06/2.4/3.9 kHz over a 190 Hz weight | -14.4 | 1244 | 0 | 768 | -15.3 |
| `step` | tiny ceramic footfall: two damped high modes and a low pat; feet alternate, each step varies. { on: stone | wood | soft | wet } | -26.9 | 1006 | 0 | 2040 | -3.5 |
| `hop` | a rising sine (420 to 820 Hz) inside a rising breath of noise | -20 | 1364 | 14 | 547 | -23.2 |
| `scoop` | five bubbles climbing in pitch and a swell of low noise | -16 | 1664 | 92 | 540 | -33.7 |
| `pour` | thin noise, a run of bubbles, and the vessel's resonance creeping up. { dur, rise } | -18 | 2446 | 444 | 1170 | -9.9 |
| `fill` | as pour, but the vessel's note climbs an octave: you can hear it fill. { dur, rise } | -18 | 2862 | 806 | 1348 | -8.5 |
| `drip` | one bubble (van den Doel) after a tiny tick; random pitch, or { tone, octave } for a tuned drop | -17.8 | 1272 | 2 | 1372 | -42.3 |
| `splash` | a falling burst of noise and nine bubbles after it | -13 | 1512 | 88 | 1191 | -17.7 |
| `plop` | one big low bubble (270 Hz, rising) and a small one after | -13.6 | 1456 | 4 | 287 | -60.4 |
| `spout` | shishi-odoshi: trickle, tip, the hollow clack, water let go | -13.5 | 2158 | 502 | 565 | -27.8 |
| `sweep` | the scene change: grainy low noise swelling and thinning, a paper whisper above, moving left to right. { dur } | -17 | 2086 | 258 | 1557 | -9.1 |
| `brush` | a wet brush on paper: a soft low band of grainy noise per stroke, a small touch-down. { dur } one stroke, { strokes: n } a whole character | -20 | 1792 | 86 | 916 | -12.3 |
| `seal` | padded 118 Hz thump, a slap of low noise, a small sticky release | -12.9 | 1332 | 8 | 126 | -31.8 |
| `tick` | soft wooden tick (820 Hz, 30 ms). Also what unknown names play | -23.9 | 890 | 2 | 839 | -41.2 |
| `pop` | a sine sweeping up 2.3x in 30 ms | -15.6 | 1200 | 2 | 677 | -49.3 |
| `knock` | tuned bamboo: fundamental + odd harmonics (a stopped pipe), a dry wall click. { tone, octave, vel } | -11.9 | 1646 | 2 | 592 | -43.1 |
| `clack` | untuned hollow bamboo on stone (the spout's knock alone) | -13.4 | 1710 | 2 | 529 | -41.6 |
| `tap` | knuckles on wood: 190/437/890 Hz, damped | -14.4 | 1220 | 0 | 203 | -54.1 |
| `creak` | stick-slip: an uneven 35-110 Hz pulse train through three wood resonances. { dur, pitch } | -18 | 1874 | 76 | 674 | -20.4 |
| `whoosh` | a band of pink noise sweeping 380 to 2100 Hz. { dur } | -18 | 1516 | 156 | 1669 | -6.2 |
| `flap` | wing beats: low-passed noise puffs, slowing and fading. { n } | -17 | 1484 | 104 | 331 | -23 |
| `flutter` | a flock rising: many wing puffs scattered over { dur } | -17 | 2548 | 640 | 201 | -27.4 |
| `crack` | porcelain chipping: a dry snap, glaze modes at 2.9/4.4/6.2 kHz, the shard bouncing three times | -12.7 | 1338 | 0 | 2852 | -0.2 |
| `clink` | two cups touching: short high modes | -16.5 | 1206 | 0 | 1988 | -11.3 |
| `boil` | a rolling boil: low rumble and dense low bubbles. { dur } | -17.2 | 2998 | 504 | 345 | -32.6 |
| `hiss` | steam: noise above 4 kHz, falling a little. { dur } | -25.6 | 1630 | 70 | 8381 | -8.1 |
| `whistle` | the kettle: a sine with a breath of noise at the same pitch and a faint twin 1.3% above, climbing, fluttering. { tone, octave, dur } | -20 | 3038 | 650 | 1748 | -28.9 |
| `crackle` | a few sparks: very short resonant noise ticks. { n } | -18 | 1152 | 254 | 475 | -12.4 |
| `bong` | the great bell: seven inharmonic partials from D2, the low ones split so they beat slowly; a padded wooden blow. { tone, octave, vel } | -6.4 | 11704 | 40 | 108 | -82 |
| `hum` | the bell humming in sympathy: its low partials swelling from nothing. { level 1..3 } | -19.9 | 4480 | 204 | 105 | -118.2 |
| `chime` | small bell: bar partials 1 : 2.76 : 5.4 with a faint twin. { tone, octave } | -15.4 | 1978 | 12 | 2008 | -21.6 |
| `glint` | one point of light: a single high sine, three octaves up | -23.8 | 1628 | 4 | 1757 | -31.4 |
| `shimmer` | a scatter of glints on the five tones. { dur, n, tuning } | -21.7 | 2578 | 4 | 2223 | -2.9 |
| `rustle` | leaves or paper: grainy high noise and a few ticks. { dur } | -24 | 1326 | 120 | 7612 | -5.7 |
| `roll` | low rumble turning over 4-9 times a second, small knocks. { dur } | -16.6 | 2320 | 66 | 176 | -46.4 |
| `slide` | stone on stone: grainy band of noise near 800 Hz. { dur } | -19 | 1676 | 182 | 919 | -14.4 |
| `croak` | frog: a triangle tone chopped at ~55 Hz, sliding up into place. { tone, octave } makes it sing | -16 | 1484 | 86 | 691 | -23.1 |
| `pure` | the Circle: one sine on an exact just ratio. { tone, octave, dur, to: 'valley' bends it to the valley's tuning } | -15.4 | 2938 | 108 | 587 | -105.9 |
| `perfect` | a breath drawn in and cut; then sines at 1 : 3/2 : 2 : 5/2, all at once, dying evenly, closed after 0.6 s. No reverb | -11.4 | 724 | 4 | 1471 | -8.4 |
| `unperfect` | the same chord, faint, parting into pairs that beat; breath returns; a low warm tone opens with a waver | -11.3 | 3182 | 814 | 553 | -34 |
| `sneeze` | a spirit sneezes: two breaths in, then a squeak falling an octave inside a burst of noise. { kind } | -14 | 2212 | 588 | 1397 | -9 |
| `yawn` | the voice opening upward and sinking a long way, breathy. { kind } | -16 | 2804 | 258 | 1036 | -14.4 |
| `sigh` | one falling breathy vowel. { kind } | -19 | 2140 | 70 | 1017 | -14.4 |
| `gulp` | two glottal blips down and up, and a bubble. { kind } | -17 | 1442 | 82 | 475 | -20.6 |
| `snore` | a rattling breath in (noise at 330 Hz chopped 24 times a second), a soft whistle out. { pitch } | -19 | 3078 | 928 | 808 | -35.6 |

### Pitched effects, tone by tone

| sound | intended Hz | found Hz | cents off | YIN f0 Hz | peak dBFS |
|---|---|---|---|---|---|
| `ting:gong` | 1174.7 | 1174.95 | 0.4 | 1174.5 | -10.1 |
| `ting:shang` | 1321.5 | 1321.28 | -0.3 | 1320.9 | -9.9 |
| `ting:jue` | 1486.7 | 1486.93 | 0.3 | 1484.9 | -9.9 |
| `ting:zhi` | 1762 | 1761.83 | -0.2 | 1760.7 | -10 |
| `ting:yu` | 1982.2 | 1982.51 | 0.2 | 1981.3 | -10 |
| `drip:gong` | 1174.7 | 1177.37 | 4 | 1175.5 | -17.6 |
| `drip:zhi` | 1762 | 1768.21 | 6.1 | 1763.6 | -17.9 |
| `knock:gong` | 587.3 | 585.26 | -6.1 | 587.5 | -11.9 |
| `knock:shang` | 660.7 | 661.69 | 2.5 | 661.2 | -12.1 |
| `knock:jue` | 743.3 | 741.86 | -3.4 | 743.7 | -12 |
| `knock:zhi` | 881 | 879.09 | -3.8 | 881.9 | -12 |
| `knock:yu` | 991.1 | 993.14 | 3.5 | 991.3 | -12 |
| `whistle:zhi` | 1762 | 1761.24 | -0.7 | 1764.5 | -20 |
| `bong:gong` | 73.4 | 73.59 | 4.2 | 73.5 | -6.4 |
| `chime:gong` | 1174.7 | 1175.44 | 1.2 | 1171.5 | -14.6 |
| `chime:yu` | 1982.2 | 1983.32 | 0.9 | 1976.8 | -15.4 |
| `croak:gong` | 587.3 | 585.65 | -5 | 588.9 | -15.9 |
| `croak:jue` | 743.3 | 741.94 | -3.3 | 744.2 | -16 |
| `croak:zhi` | 881 | 879.95 | -2 | 882 | -15.8 |
| `pure:gong` | 587.3 | 587.33 | 0 | 587.4 | -15.4 |
| `pure:shang` | 660.7 | 660.74 | 0 | 660.8 | -15.9 |
| `pure:jue` | 734.2 | 734.16 | 0 | 734.2 | -15.5 |
| `pure:zhi` | 881 | 880.99 | 0 | 881 | -15.5 |
| `pure:yu` | 978.9 | 978.89 | 0 | 979.1 | -16.1 |
| `ting:perfect` | 1762 | 1761.93 | -0.1 | 1763 | -11.1 |
| `pure:jue>valley` | 743.3 | 743.34 | 0 | 743.4 | -14.9 |

### Voices: `voice(kind, mood, opts)`

| kind | home pitch Hz | mouth | peak dBFS, mean of the ten moods (min .. max) | centroid Hz (mean) | 2-5 kHz share dB (mean) |
|---|---|---|---|---|---|
| `cup` | 430 | 1.38 | -14.1 (-18.6 .. -11.2) | 1001 | -11.7 |
| `kettle` | 520 | 1.28 | -14.1 (-17.8 .. -11.2) | 909 | -15.5 |
| `stove` | 108 | 0.74 | -14.1 (-15.5 .. -12.1) | 333 | -34.8 |
| `ladle` | 292 | 1.05 | -14.4 (-18.8 .. -10) | 463 | -25.6 |
| `broom` | 236 | 1.1 | -14.1 (-16.9 .. -11.3) | 621 | -14.5 |
| `candle` | 610 | 1.62 | -17.2 (-24 .. -12.9) | 821 | -21.3 |
| `spoon` | 690 | 1.5 | -14.1 (-16.5 .. -10.5) | 1143 | -12.5 |
| `lid` | 470 | 1.3 | -14.1 (-18.3 .. -10) | 806 | -16.0 |
| `stone` | 62 | 0.6 | -14.1 (-15.8 .. -11.4) | 219 | -43.8 |
| `frog` | 176 | 1 | -14.2 (-15.7 .. -11.4) | 536 | -20.1 |
| `snail` | 770 | 2 | -19.1 (-23.9 .. -14.4) | 939 | -20.6 |
| `well` | 84 | 0.62 | -14.0 (-16.2 .. -12.3) | 275 | -36.5 |
| `lantern` | 96 | 0.7 | -14.1 (-16.8 .. -11.8) | 337 | -29.5 |
| `bamboo` | 262 | 1 | -14.1 (-17.2 .. -9.7) | 550 | -21.5 |
| `wind` | 520 | 1 | -16.1 (-19.9 .. -13.1) | 689 | -24.5 |
| `mushroom` | 524 | 1.5 | -14.2 (-19.5 .. -9.5) | 682 | -21.4 |
| `elder` | 148 | 0.95 | -14.1 (-16.9 .. -12.1) | 480 | -19.1 |
| `pine` | 70 | 0.66 | -14.1 (-16.3 .. -11.1) | 290 | -31.6 |
| `axe` | 205 | 1 | -14.0 (-18 .. -10.6) | 539 | -17.8 |
| `carp` | 232 | 1.1 | -14.5 (-17.5 .. -9.6) | 369 | -36.7 |
| `dragon` | 338 | 1.2 | -14.1 (-16.7 .. -12.5) | 800 | -13.8 |
| `lion` | 102 | 0.7 | -14.0 (-17.9 .. -11.2) | 504 | -23.0 |
| `bell` | 55 | 0.56 | -14.0 (-17.1 .. -12) | 197 | -44.3 |
| `pebble` | 560 | 1.7 | -13.8 (-20.3 .. -10.4) | 937 | -15.1 |
| `turtle` | 128 | 0.86 | -14.1 (-16.6 .. -12) | 193 | -28.4 |
| `hedgehog` | 378 | 1.3 | -14.1 (-18.2 .. -11.2) | 889 | -14.2 |
| `spider` | 655 | 1.8 | -18.1 (-24.3 .. -14.7) | 923 | -18.4 |
| `firefly` | 1080 | 2.2 | -17.8 (-20.1 .. -15.5) | 1195 | -47.5 |
| `circle` | 294 | 0.9 | -14.6 (-15.6 .. -14.1) | 767 | -82.7 |
| `jackdaw` | 709 (falling 800 to 580) |  | -14.0 (-19.3 .. -11.8) | 1815 | -5.0 |
| `oriole` | 1300-2350 |  | -14.8 (-15.4 .. -14.3) | 1905 | -12.6 |
| `cricket` | 3300 |  | -21.6 (-22.5 .. -21.3) | 3263 | 0.0 |
| `a-new-spirit` | from its name |  | -14.0 (-16.5 .. -11.5) | 858 | -15.0 |
| `teapot` | from its name |  | -14.0 (-15.5 .. -12) | 376 | -27.5 |

### Instruments: `note(instr, tone, opts)`

| instrument | home octave | tuning | how it is made | peak dBFS | cents off, tone by tone |
|---|---|---|---|---|---|
| `qin` | -1 | valley | guqin: a pluck-shaped spectrum through a closing low-pass, two strings 2 cents apart, nail tick and board thump. { slide: Hz, harmonic, vib, vel } | -12.7 | gong 0.4, shang 0.9, jue 0.5, zhi 0.7, yu 0.9 |
| `xiao` | 1 | valley | bamboo flute: a soft wave that scoops up into pitch, late vibrato, breath noise held at the note. { dur, vel } | -17.7 | gong 0, shang 0, jue 0, zhi 0, yu 0.1 |
| `bowl` | 0 | valley | singing bowl: partials 1 : 2.71 : 5.15 in slowly beating pairs, padded strike. { vel, dur } | -14.1 | gong 0.8, zhi 0.6 |
| `bell` | 2 | valley | small bell (the chime) | -15.6 | gong 1.2, zhi 1.2 |
| `bamboo` | 1 | valley | the tuned bamboo (same as sfx knock) | -11.8 | gong -6.1, zhi -3.8 |
| `ting` | 2 | valley | the bowl's own ring on any tone | -9.9 | gong 0.2, zhi -0.2 |
| `bronze` | -2 | valley | the great bell on any tone | -6.5 | gong 4.2, zhi 2.5 |
| `pure` | 1 | pure | the Circle's sine, just intonation. { dur } | -15.4 | gong 0, zhi 0 |
| `oriole` | 2 | valley | one whistled note, sliding up into place. { dur } | -14.2 | gong 0, shang 0.3, jue -0.1, zhi 0, yu 0 |
| `frog` | 1 | valley | a croak on a tone | -15.9 | gong 0, zhi 0 |
| `kettle` | 2 | valley | the kettle's whistle on a tone. { dur } | -19.9 | gong -1, zhi -0.7 |
| `drop` | 2 | valley | a tuned drop of water | -17.6 | gong 4.3, zhi 6.3 |
| `mushroom` | 1 | valley | three small voices singing "oo" together, a few cents apart. { dur } | -17.5 | gong 9.6, shang -5.7, jue 8.5, zhi -2.1, yu 8.6 |

### Ambience layers: `ambience({ layer: level })`

| layer | how it is made | RMS dBFS at level 1 (sparse layers: while sounding) | centroid Hz | 2-5 kHz share dB |
|---|---|---|---|---|
| `wind` | pink noise through a wandering band near 420 Hz, in slow random gusts, left and right apart | -25.4 | 346 | -26.8 |
| `stream` | three burbling bands of pink noise (480, 950, 1500 Hz) and a steady scatter of rising bubbles | -25.9 | 1132 | -9.2 |
| `birds` | now and then a far bird: a bush warbler's held note and tumble, a dove in fours, a tit, a small trill | -26.3 | 1269 | -5.1 |
| `crickets` | three tones near 2.5 kHz, each pulsed at ~60 Hz and gated into chirps by its own slow oscillator | -31.1 | 2557 | 0 |
| `fire` | a low breathing rumble, a flutter of flame, and sparks at random, mostly small | -26.3 | 138 | -31.8 |
| `rain` | a wide soft band of pink noise, a low patter, and near drops as ticks and plinks | -26.2 | 2025 | -6.9 |
| `falls` | broad pink noise under 2.8 kHz left and right, a low rumble, a little spray | -23.3 | 365 | -13.6 |
| `leaves` | grainy high noise in long gusts; far off, bamboo culms knock and sometimes creak | -27.5 | 5026 | -3 |
| `drips` | three drippers, each with its own period and pitch, in a low hush | -33.8 | 370 | -37.2 |
| `room` | almost nothing: a low hush, and rarely the house settling | -41.5 | 135 | -37.6 |
| `frogs` | four frogs with their own notes calling in bouts, answering each other | -27.0 | 723 | -23.1 |
| `night` | far low air, two thin bands of insect shimmer, a scops owl's note every three seconds for a while | -35.8 | 734 | -14.5 |
| `heights` | narrow bands of wind near 1.3 kHz wandering widely, a faint whistle over rock, a low push | -27.7 | 631 | -10.4 |
| `void` | sines on D2 in exact ratios 1 : 3/2 : 2 : 3 : 4, each breathing at its own exact rate | -24.4 | 96 | -119.4 |
| `bubbles` | the kettle before the boil: a low rumble and a patter of low bubbles | -29.6 | 268 | -31.5 |
| `jackdaws` | jackdaws along the cliff: one to three calls at a time, far, with the valley's echo | -29.3 | 1787 | -4.8 |

Likely scene beds, measured as a whole (target: near -32):

| bed | RMS dBFS | peak dBFS |
|---|---|---|
| hut at dawn | -35 | -19.8 |
| garden | -33.7 | -16.2 |
| stream | -30 | -14.3 |
| bamboo grove | -33.3 | -14.1 |
| mushroom hollow | -37.5 | -16.5 |
| pine on the cliff | -32.6 | -16.6 |
| waterfall | -26.1 | -11.7 |
| bell terrace | -33.9 | -16.7 |
| summit | -44.9 | -29.7 |
| inside the Circle | -27.3 | -18.4 |
| garden at night | -36.1 | -18.4 |
| rain | -30.8 | -16.4 |

### Music and stingers

| mood | RMS dBFS while sounding | % of the time sounding (density 0.8) | peak dBFS | centroid Hz |
|---|---|---|---|---|
| morning | -31.4 | 61.3 | -13.4 | 524 |
| walk | -30.1 | 78.3 | -12.5 | 442 |
| forest | -33 | 62.3 | -19.5 | 436 |
| height | -32.7 | 39.5 | -14.5 | 1147 |
| dusk | -31.9 | 66.4 | -14.1 | 309 |
| night | -32 | 43.5 | -12.1 | 330 |
| void | -32 | 59.7 | -23.7 | 392 |
| home | -31.9 | 67.7 | -13.1 | 484 |
| morning, density 0.2 | -31.4 | 29.2 | -13.4 | 532 |
| dusk in yu | -32.2 | 66 | -15.7 | 306 |

| stinger | peak dBFS | ms to -60 dB |
|---|---|---|
| `solve` | -13.3 | 6964 |
| `step` | -17 | 2116 |
| `wonder` | -19.4 | 6964 |
| `arrive` | -16.1 | 5026 |
| `sad` | -19.5 | 5158 |
| `act` | -12 | 7620 |

### The master

| test | peak dBFS | RMS dBFS |
|---|---|---|
| a quiet sine passes at unity | -30.5 | -33.8 |
| a full-scale sine meets the ceiling | -6.3 | -9.5 |
| a sine at +12 dB meets the ceiling | -3.9 | -6.9 |
| everything at once | -3.4 | -18.9 |
| a busy but likely moment | -7.8 | -23.8 |

## What is measured and what is only reasoned

Measured (offline renders, numbers above):

- Nothing leaves above -3.1 dBFS, even with everything playing at once (-3.4) or a sine 12 dB over full scale (-3.9). Quiet sounds pass the master at unity.
- `ting` peaks at -10 dBFS and is within 0.4 cents on all five tones. Every other pitched sound is within 6.3 cents by the nearest partial (within 1 cent where the note is long enough to measure well: xiao, pure, oriole, qin), except the mushroom choir, whose three voices are 9 cents apart on purpose (up to 9.6).
- Levels: after the second pass every effect was within 0.5 dB of its target except `bong`, `chime`, `perfect` (+1.6) and `unperfect` (+3.7).

Applied but not measured again: the tables show the second measuring pass. The corrections it gave were written into `levels.js` afterwards: music up 4 to 7 dB (to reach -26), stingers up 0 to 6.5 dB (to -13), and the layers `void` (-5.6), `crickets` (-4.9), `falls` (-3.7), `leaves` (-2.5), `fire` (-1.7) and the four effects above down to their targets. These are plain gains, so the next measurement should show them on target, and the beds that use those layers that much lower (waterfall near -30, inside the Circle near -33).

Known to be off the brief's targets:

- Beds are not all near -32 dBFS: `summit` ({ night: 0.4, heights: 0.2 }) is -45, which may be right for "near silence"; `mushroom hollow` -37.5; `garden at night` -36. These are mixes I guessed; the scenes set their own levels.
- Voices: the mean peak of a kind is at -14 dBFS (plus its `lv`), but single sayings range from 7 dB under to 4.6 dB over it, and only the first of each mood's three sayings was measured. A kind made from a hash has no trim of its own: it uses the median trim and may be up to 6 dB off.
- Sounds whose power is mostly between 2 and 5 kHz, by their nature: `crack` (porcelain breaking), the jackdaw (share -3.5 dB, centroid near 1.9 kHz), `crickets`, `shimmer`, `step`, `leaves`. All are short or quiet. `glint` and `shimmer` fold any note above 3 kHz down an octave.
- `note('mushroom', tone)` is uneven from tone to tone (gong 6.7 dB under its target, zhi 6.5 dB over): the mouth's resonances are fixed while the pitch moves. For the choir puzzle this may need evening out.
- Sparse layers (`birds`, `frogs`, `jackdaws`) have high peaks for their level: a jackdaw call at layer level 1 peaks near -7.5 dBFS. Use them at 0.3 to 0.6.

Only reasoned, never heard: everything about how it sounds. Timbre, whether a voice is funny or merely odd, whether the music breathes, whether the rooms are too wet. The live path (unlock, mute, hidden tab, phone) was run in headless Chrome through the game's autoplay (two scenes, context running, no errors) but never on a phone.

## Where to listen first

In the order I would want Gabriel's ears:

1. **`ting`**, all three tones, twenty times in a row. Is it a small porcelain bowl? Is the octave right (D6 to A6), or is it tiring? Is the slow waver (the chip) audible and pleasant, or a flaw? If it is too high, `TING_OCTAVE` in `sfx.js` moves it; if too long, the `d` in `ting()`.
2. **The voices.** This is the least certain thing here. Formant synthesis can sound like a mouth or like a wah pedal. Listen to `stove`, `kettle`, `cup`, `ladle` (scene 1) through all ten moods. Are they characters? Are moods readable (is `no` a no)? Too synthetic? The same engine speaks for every kind, so a fault here is a fault everywhere.
3. **The jackdaw.** It follows the real call's length and pitch contour, but the model is far simpler than CHIMERA's, which Gabriel knows by ear. Does `voice('jackdaw', 'chat')` say "tchack"?
4. **The valley's tuning.** I chose sanfen sunyi (Pythagorean) thirds, 22 cents wider than pure. In melodies this is traditional and bright; held in chords (the mushroom choir, the great chord of scene 14) it will beat. Is that alive, or sour? The "great chord" button on the test page is the test. One line in `tuning.js` changes it.
5. **`knock`** on the five tones: is the pitch clear enough for the bamboo puzzle, on a phone speaker too? And the oriole's four notes against it.
6. **`bong` and `hum`**: is it a great bell or a low synth? Its lowest partial is 73 Hz, which a phone cannot play; the partials at 147, 217 and 305 Hz have to carry it there.
7. **`perfect` and `unperfect`**: the story's two hinges. Does `perfect` feel cold and final, and `unperfect` like breath returning?
8. **The qin and the xiao**, in `music` `morning` and `dusk`: do they suggest the instruments? Is the music too busy or too empty at density 0.4? Is the reverb too much?
9. **The beds**: `stream`, `leaves` and `rain` are shaped noise and can easily sound like hiss. `fire`'s sparks, the `birds`, the `frogs`.
10. **Loudness between kinds of things**: ting against voices against music against beds. The numbers follow the brief; whether the balance feels right is for ears.

## Files

| file | what is in it |
|---|---|
| `index.js` | `createAudio()`: the live context, unlock, mute, the hidden tab, and the safety around every call |
| `engine.js` | the engine on a given context: one-shots, beds, music, the ticker |
| `core.js` | the kit: buses, rooms, master, shared noise, envelopes, struck things, bubbles |
| `tuning.js` | the root, the two temperaments, `freq`, `step`, `pitch` |
| `sfx.js` | every effect, and the `SFX` table |
| `voices.js` | the mouth, the presets, the moods, the jackdaw, oriole, cricket and Circle, the voiced effects |
| `instruments.js` | qin, xiao, bowl and the `NOTES` table |
| `ambience.js` | the layers and the `LAYERS` table |
| `music.js` | the phrase composer, the moods, the stingers |
| `levels.js` | the measured trims (generated) |
| `measure.js` | offline rendering and analysis, for `dev/audio.html?measure=1` |
