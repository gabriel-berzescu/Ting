#!/usr/bin/env node
/**
 * How long does a frame take in each scene? (The studio must be running.)
 *
 *   node tools/perf.mjs [scene ...]        default: every scene of the story
 *
 * For each scene it enters the scene, lets the opening beats pass, then times 90 frames of update + draw.
 * The studio's Chrome is headless and draws on the CPU, so the numbers are pessimistic; they are for comparing scenes
 * with each other and for catching a scene that costs several times what the others do.
 */
const PORT = Number(process.env.TING_PORT || 4780);
const all = ['hut', 'garden', 'stream', 'bamboo', 'hollow', 'pine', 'falls', 'terrace', 'summit', 'scroll', 'tray', 'opening', 'descent', 'greeting', 'waters', 'tea'];
const scenes = process.argv.slice(2).length ? process.argv.slice(2) : all;
const js = `(async () => {
  const g = ting;
  g.frozen = true;
  const n = 90;
  let upd = 0, drw = 0;
  for (let i = 0; i < n; i++) {
    const a = performance.now();
    g._tick(1 / 60);
    const b = performance.now();
    g._render();
    g.ctx.getImageData(0, 0, 1, 1); // make the canvas finish its work
    const c = performance.now();
    upd += b - a; drw += c - b;
  }
  return { update: +(upd / n).toFixed(2), draw: +(drw / n).toFixed(2), actors: g.scene.actors.length };
})()`;
for (const sc of scenes) {
  const q = new URLSearchParams({ path: `/?scene=${sc}&t=8&freeze=0`, eval: js, timeout: '120000' });
  try {
    const r = await (await fetch(`http://127.0.0.1:${PORT}/__shot?${q}`)).json();
    const v = r.result || {};
    console.log(`${sc.padEnd(9)} update ${String(v.update ?? '?').padStart(6)} ms   draw ${String(v.draw ?? '?').padStart(6)} ms   actors ${v.actors ?? '?'}${r.ok ? '' : '   ' + r.logs.filter((l) => !l.startsWith('[warning]')).join(' | ')}`);
  } catch (e) {
    console.log(`${sc}: ${e.message}`);
  }
}
