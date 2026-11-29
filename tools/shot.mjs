#!/usr/bin/env node
/**
 * Look at a page of the game through the studio (start it first: `node tools/studio.mjs`).
 *
 *   node tools/shot.mjs "<path and query>" [out.png] [--w 1920] [--h 1080] [--wait ms] [--eval "js"] [--clip x,y,w,h]
 *                                                    [--no-ready] [--timeout ms]
 *
 * Examples
 *   node tools/shot.mjs "/?scene=garden" .shots/garden.png
 *   node tools/shot.mjs "/?scene=garden&step=2&t=1.5" .shots/garden-2.png --clip 600,300,800,500
 *   node tools/shot.mjs "/dev/kit.html" .shots/kit.png
 *   node tools/shot.mjs "/?scene=garden&autoplay=1" --eval "window.__result" --timeout 120000
 *
 * Prints the page's errors, warnings and "[ting]" lines, then the eval result if any. Exit code 1 when the page had errors.
 * Then open the PNG with the Read tool to see it.
 */
const PORT = Number(process.env.TING_PORT || 4780);
const args = process.argv.slice(2);
const pos = [];
const flags = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--no-ready') flags.ready = '0';
  else if (a.startsWith('--')) flags[a.slice(2)] = args[++i];
  else pos.push(a);
}
if (!pos[0]) {
  console.error('usage: node tools/shot.mjs "<path?query>" [out.png] [--w] [--h] [--wait] [--eval] [--clip] [--no-ready] [--timeout]');
  process.exit(2);
}
const q = new URLSearchParams({ path: pos[0], ...flags });
if (pos[1]) q.set('out', pos[1]);
let r;
try {
  const res = await fetch(`http://127.0.0.1:${PORT}/__shot?${q}`);
  r = await res.json();
} catch (e) {
  console.error(`The studio is not answering on port ${PORT}. Start it: node tools/studio.mjs\n(${e.message})`);
  process.exit(2);
}
for (const l of r.logs) console.log(l);
if (r.result !== undefined) console.log(typeof r.result === 'string' ? r.result : JSON.stringify(r.result, null, 2));
console.log(r.ok ? `ok${r.out ? ' -> ' + r.out : ''}` : 'FAILED');
process.exit(r.ok ? 0 : 1);
