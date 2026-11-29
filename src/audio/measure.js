// Measuring without ears. Renders any sound of the engine on an OfflineAudioContext, through the same graph the game
// uses (buses, rooms, compressor, ceiling), and reads the result: peak, RMS, length, brightness, how much of it sits in
// the ear's sore band (2-5 kHz), how fast it begins, and what pitch it has. Used by dev/audio.html?measure=1.

import { Engine } from './engine.js';
import { toDb } from './core.js';

export const SR = 48000;

/**
 * Render what `setup(engine)` starts. setup may return the sound's length in seconds; with `seconds` unset the render
 * is that long plus `tail`. o: { seconds, tail (1.2), raw, seed, space }
 */
export async function render(setup, o = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let seconds = o.seconds;
  if (!seconds) {
    // a dry run on a context that is never rendered, only to learn how long the sound is
    const dry = new OAC(2, 128, SR);
    const e0 = new Engine(dry, { offline: true, seed: o.seed ?? 1, raw: o.raw, noRooms: true });
    const d = setup(e0);
    seconds = (Number.isFinite(d) && d > 0 ? d : 2) + (o.tail ?? 1.2);
  }
  seconds = Math.min(seconds, 130);
  const ac = new OAC(2, Math.ceil(SR * seconds), SR);
  const eng = new Engine(ac, { offline: true, seed: o.seed ?? 1, raw: o.raw });
  if (o.space) eng.space(o.space, 0.001);
  setup(eng);
  eng.tick(0, seconds);
  return ac.startRendering();
}

// ------------------------------------------------------------ analysis

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let x = re[i];
      re[i] = re[j];
      re[j] = x;
      x = im[i];
      im[i] = im[j];
      im[j] = x;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const a = i + j;
        const b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

const hann = {};
function window_(n) {
  if (!hann[n]) {
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    hann[n] = w;
  }
  return hann[n];
}

/** Power spectrum of x[from .. from+len) (Hann window, zero-padded to n). */
function spectrum(x, from, len, n) {
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const L = Math.min(len, n, x.length - from);
  if (L < 16) return new Float64Array(n / 2);
  const w = window_(L);
  for (let i = 0; i < L; i++) re[i] = x[from + i] * w[i];
  fft(re, im);
  const p = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return p;
}

/** The strongest peak of power spectrum p between bins lo and hi, refined by a parabola through its neighbours. Returns [bin, power]. */
function peakIn(p, lo, hi) {
  let b = -1;
  let m = 0;
  for (let i = Math.max(2, Math.floor(lo)); i < Math.min(p.length - 2, Math.ceil(hi)); i++) {
    if (p[i] > m && p[i] >= p[i - 1] && p[i] >= p[i + 1]) {
      m = p[i];
      b = i;
    }
  }
  if (b < 0) return [0, 0];
  const a = Math.log(p[b - 1] + 1e-30);
  const c = Math.log(p[b] + 1e-30);
  const d = Math.log(p[b + 1] + 1e-30);
  const off = (0.5 * (a - d)) / (a - 2 * c + d || 1);
  return [b + off, m];
}

/** YIN (de Cheveigné & Kawahara 2002): the fundamental of x[from .. from+w), or 0. */
function yin(x, from, w, sr, fmin = 45, fmax = 4200) {
  const maxLag = Math.min(Math.floor(sr / fmin), Math.floor(w / 2));
  const minLag = Math.max(2, Math.floor(sr / fmax));
  if (from + w + maxLag >= x.length) return 0;
  const d = new Float64Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let s = 0;
    for (let i = 0; i < w - maxLag; i++) {
      const df = x[from + i] - x[from + i + tau];
      s += df * df;
    }
    d[tau] = s;
  }
  let run = 0;
  const c = new Float64Array(maxLag + 1);
  c[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) {
    run += d[tau];
    c[tau] = run > 0 ? (d[tau] * tau) / run : 1;
  }
  let tau = -1;
  for (let i = minLag; i < maxLag; i++) {
    if (c[i] < 0.12) {
      while (i + 1 < maxLag && c[i + 1] < c[i]) i++;
      tau = i;
      break;
    }
  }
  if (tau < 0) {
    let m = 1;
    for (let i = minLag; i < maxLag; i++) if (c[i] < m) (m = c[i]), (tau = i);
    if (m > 0.35) return 0;
  }
  const a = c[tau - 1];
  const b = c[tau];
  const e = c[tau + 1];
  const off = (0.5 * (a - e)) / (a - 2 * b + e || 1);
  return sr / (tau + off);
}

const r1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : null);

/**
 * Read a rendered buffer. o: { expect (Hz: the pitch it should have), bed (true for ambience and music: RMS over the
 * whole render after `skip` seconds, and a gated RMS over only the parts that sound), skip }
 */
export function analyze(buf, o = {}) {
  const sr = buf.sampleRate;
  const L = buf.getChannelData(0);
  const Rr = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const n = L.length;
  const mono = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(L[i]);
    const b = Math.abs(Rr[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
    mono[i] = 0.5 * (L[i] + Rr[i]);
  }
  const out = { pk: r1(toDb(peak)) };
  if (peak < 1e-7) return { ...out, silent: true };

  // envelope: power in 2 ms windows
  const hop = Math.floor(sr * 0.002);
  const nw = Math.floor(n / hop);
  const env = new Float64Array(nw);
  let envPeak = 0;
  for (let w = 0; w < nw; w++) {
    let s = 0;
    for (let i = w * hop; i < (w + 1) * hop; i++) s += L[i] * L[i] + Rr[i] * Rr[i];
    env[w] = Math.sqrt(s / (2 * hop));
    if (env[w] > envPeak) envPeak = env[w];
  }
  let first = 0;
  while (first < nw && env[first] < envPeak * 0.001) first++;
  let last = nw - 1;
  while (last > first && env[last] < envPeak * 0.001) last--;
  const skip = o.bed ? Math.floor(((o.skip ?? 2) * sr) / hop) : first;
  const from = Math.min(skip, nw - 1) * hop;
  const to = o.bed ? n : Math.min(n, (last + 1) * hop);
  let sq = 0;
  for (let i = from; i < to; i++) sq += L[i] * L[i] + Rr[i] * Rr[i];
  out.rms = r1(toDb(Math.sqrt(sq / (2 * Math.max(1, to - from)))));
  if (o.bed) {
    // gated: only the 50 ms blocks above -60 dBFS count (music is mostly silence)
    const blk = Math.floor(sr * 0.05);
    let gs = 0;
    let gn = 0;
    for (let b = from; b + blk <= n; b += blk) {
      let s = 0;
      for (let i = b; i < b + blk; i++) s += L[i] * L[i] + Rr[i] * Rr[i];
      if (s / (2 * blk) > 1e-6) {
        gs += s;
        gn += 2 * blk;
      }
    }
    out.gated = gn ? r1(toDb(Math.sqrt(gs / gn))) : null;
    out.active = r1((gn / 2 / Math.max(1, n - from)) * 100);
  } else {
    out.dur = Math.round(((last - first + 1) * hop * 1000) / sr);
    // attack: from 10% of the envelope's peak to 90%
    let a0 = first;
    while (a0 < nw && env[a0] < envPeak * 0.1) a0++;
    let a1 = a0;
    while (a1 < nw && env[a1] < envPeak * 0.9) a1++;
    out.att = Math.round(((a1 - a0) * hop * 1000) / sr);
  }

  // long-term spectrum (Welch)
  const N = 4096;
  const acc = new Float64Array(N / 2);
  let frames = 0;
  for (let p = from; p + N <= Math.max(to, from + N) && p + N <= n; p += N / 2) {
    const s = spectrum(mono, p, N, N);
    for (let i = 0; i < N / 2; i++) acc[i] += s[i];
    frames++;
  }
  if (frames) {
    let tot = 0;
    let cen = 0;
    let sore = 0;
    for (let i = 1; i < N / 2; i++) {
      const f = (i * sr) / N;
      tot += acc[i];
      cen += acc[i] * f;
      if (f >= 2000 && f <= 5000) sore += acc[i];
    }
    out.cen = Math.round(cen / (tot || 1));
    // the share of the sound's power that lies between 2 and 5 kHz, in dB (0 = all of it)
    out.sore = r1(10 * Math.log10(sore / (tot || 1) + 1e-12));
    // and how loud that band is in itself: the level of the sound times that share
    out.soreDb = r1(out.rms + out.sore);
  }

  if (o.expect) {
    // pitch: the partial nearest the intended frequency, on a long window after the attack
    const N2 = 65536;
    const start = Math.min(n - 2048, first * hop + Math.floor(sr * (o.after ?? 0.03)));
    const len = Math.min(o.window ?? 32768, to - start);
    const p = spectrum(mono, start, len, N2);
    const bin = (f) => (f * N2) / sr;
    const [gb, gp] = peakIn(p, bin(40), bin(12000));
    const [nb, np] = peakIn(p, bin(o.expect * 0.89), bin(o.expect * 1.12));
    out.exp = r1(o.expect);
    out.top = r1((gb * sr) / N2);
    if (nb > 0) {
      out.near = Math.round(((nb * sr) / N2) * 100) / 100;
      out.cents = r1(1200 * Math.log2((nb * sr) / N2 / o.expect));
      out.rel = r1(10 * Math.log10(np / (gp || 1)));
    }
    const y = yin(mono, start, Math.min(8192, to - start - 2100), sr);
    out.yin = y ? r1(y) : null;
  }
  return out;
}

/** The whole measurement of one item: render, analyze. item: { g, n, run(engine), expect, bed, seconds, target, space } */
export async function measure(item, o = {}) {
  const buf = await render(item.run, { seconds: item.seconds, raw: o.raw, tail: item.tail, space: item.space });
  const a = analyze(buf, { expect: item.expect, bed: item.bed, after: item.after, window: item.window });
  const row = { g: item.g, n: item.n, ...a };
  if (item.target !== undefined && item.target !== null) {
    const got = item.bed ? (item.gate ? a.gated : a.rms) : a.pk;
    row.tgt = item.target;
    if (Number.isFinite(got)) row.off = r1(got - item.target);
  }
  return row;
}
