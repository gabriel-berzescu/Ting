// Seeded randomness and noise. Everything painted in Ting is seeded, so a scene paints the same way every time.

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toSeed(seed) {
  if (typeof seed === 'string') return hashStr(seed) || 1;
  return (Math.floor(seed * 2654435761) >>> 0) || 1;
}

/**
 * rng(seed) -> R
 *   R.f()        float in [0, 1)
 *   R.r(a, b)    float in [a, b)   (R.r(a) is [0, a))
 *   R.i(a, b)    integer in [a, b]
 *   R.g()        gaussian, mean 0, sd 1
 *   R.pick(arr)  one element
 *   R.chance(p)  true with probability p
 *   R.fork(k)    an independent generator derived from this seed and k (does not advance this one)
 */
export function rng(seed = 1) {
  const s0 = toSeed(seed);
  let s = s0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    f,
    r: (a = 1, b) => (b === undefined ? f() * a : a + f() * (b - a)),
    i: (a, b) => Math.floor(a + f() * (b - a + 1)),
    g: () => {
      let u = 0;
      while (!u) u = f();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * f());
    },
    pick: (arr) => arr[Math.floor(f() * arr.length)],
    chance: (p) => f() < p,
    fork: (k) => rng((s0 ^ Math.imul(toSeed(k), 0x9e3779b1)) >>> 0),
  };
}

function ih(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1] along a line. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const t = fade(x - i);
  return ih(i, 0, seed) * (1 - t) + ih(i + 1, 0, seed) * t;
}

/** Smooth value noise in [0, 1] over the plane. */
export function noise2(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = fade(x - ix);
  const ty = fade(y - iy);
  const a = ih(ix, iy, seed);
  const b = ih(ix + 1, iy, seed);
  const c = ih(ix, iy + 1, seed);
  const d = ih(ix + 1, iy + 1, seed);
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

/** Fractal noise in [0, 1]: `oct` octaves of noise1. */
export function fbm1(x, oct = 4, seed = 0) {
  let v = 0;
  let a = 0.5;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    v += a * noise1(x, seed + o * 17);
    n += a;
    x *= 2;
    a *= 0.5;
  }
  return v / n;
}

/** Fractal noise in [0, 1]: `oct` octaves of noise2. */
export function fbm2(x, y, oct = 4, seed = 0) {
  let v = 0;
  let a = 0.5;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    v += a * noise2(x, y, seed + o * 17);
    n += a;
    x *= 2;
    y *= 2;
    a *= 0.5;
  }
  return v / n;
}

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
