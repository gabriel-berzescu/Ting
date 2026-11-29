// Time. Every scene has a Clock; all waiting and moving goes through it (never setTimeout),
// so the game can be paused, warped for tests, and a scene's scripts simply stop when the scene is left.

export const ease = {
  lin: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  io: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in3: (t) => t * t * t,
  out3: (t) => 1 - Math.pow(1 - t, 3),
  io3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  /** overshoots a little, then settles */
  back: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  /** springy arrival */
  elastic: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  bounce: (t) => {
    const n = 7.5625;
    const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
  /** there and back: 0 -> 1 -> 0 */
  arc: (t) => Math.sin(Math.PI * t),
};

export class Clock {
  constructor() {
    this.t = 0;
    this.stopped = false;
    this._tasks = [];
  }

  tick(dt) {
    if (this.stopped) return;
    this.t += dt;
    const tasks = this._tasks;
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      if (task.dead) continue;
      let done = false;
      try {
        done = task.fn(dt) === true;
      } catch (e) {
        console.error(e);
        done = true;
      }
      if (done) task.dead = true;
    }
    if (tasks.some((t) => t.dead)) this._tasks = tasks.filter((t) => !t.dead);
  }

  /** Add a per-tick function. It is removed when it returns true. Returns a function that removes it. */
  every(fn) {
    const task = { fn, dead: false };
    this._tasks.push(task);
    return () => (task.dead = true);
  }

  /** Resolves after `sec` seconds of this clock. */
  wait(sec) {
    return new Promise((res) => {
      let left = sec;
      this.every((dt) => {
        left -= dt;
        if (left <= 0) {
          res();
          return true;
        }
      });
    });
  }

  /** Calls fn(k, raw) every tick with k = e(progress), progress going 0 -> 1 over `dur` seconds. Resolves at the end. */
  run(dur, fn, e = ease.lin) {
    return new Promise((res) => {
      let t = 0;
      fn(e(0), 0);
      if (dur <= 0) {
        fn(e(1), 1);
        res();
        return;
      }
      this.every((dt) => {
        t += dt;
        const k = Math.min(1, t / dur);
        fn(e(k), k);
        if (k >= 1) {
          res();
          return true;
        }
      });
    });
  }

  /** Moves numeric properties of obj to the given values over `dur` seconds. */
  tween(obj, props, dur, e = ease.io) {
    const from = {};
    for (const k in props) from[k] = obj[k] ?? 0;
    return this.run(
      dur,
      (k) => {
        for (const p in props) obj[p] = from[p] + (props[p] - from[p]) * k;
      },
      e,
    );
  }

  /** Resolves when pred() becomes true. */
  until(pred) {
    return new Promise((res) => {
      if (pred()) return res();
      this.every(() => {
        if (pred()) {
          res();
          return true;
        }
      });
    });
  }

  stop() {
    this.stopped = true;
    this._tasks = [];
  }
}
