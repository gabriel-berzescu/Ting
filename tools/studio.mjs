#!/usr/bin/env node
/**
 * The studio: one local server for working on Ting.
 *
 *   node tools/studio.mjs            (port 4780, or TING_PORT)
 *
 * It does two things:
 *
 * 1. Serves the repo as static files (the game needs http for ES modules): http://127.0.0.1:4780/
 *
 * 2. Looks at pages for you, through ONE headless Chrome that stays open for the server's whole life:
 *      GET /__shot?path=<page path and query>&out=<file>[&w=1920&h=1080&wait=ms&ready=0|1&eval=js&clip=x,y,w,h&timeout=ms]
 *    opens the page in a new tab, waits for `window.__ready === true` (unless ready=0), runs `eval` in the page if given,
 *    waits `wait` ms, writes a PNG (or JPEG, by extension) to `out`, and answers with JSON:
 *      { ok, out, result, logs }    `logs` holds page errors, console errors and warnings, and console lines starting "[ting]".
 *    Leave `out` away to only run `eval` (tests use this).
 *    `tools/shot.mjs` is the command-line face of this.
 *
 * Why one Chrome that stays open: on this laptop every Chrome launch with a brand-new profile costs one failed Windows sign-in
 * (Chrome probes for a blank password), and a batch of launches locked the owner's account once. So: one launch, with a profile
 * seeded from a template where that probe has already run. Never launch Chrome yourself for screenshots; ask the studio.
 */
import http from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { existsSync, mkdirSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { extname, join, resolve, dirname, isAbsolute, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.TING_PORT || 4780);
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
};

// ---------------------------------------------------------------- Chrome, once

const SEEDS = ['Local State', join('Default', 'Preferences')];
const TEMPLATES = [join(ROOT, '.cache', 'chrome-profile', 'template'), resolve(ROOT, '..', 'ebb', '.cache', 'chrome-profile', 'template')];
let chromePromise = null;
let profileDir = null;

async function loadPlaywright() {
  const places = [join(ROOT, 'node_modules', 'playwright-core', 'index.mjs'), resolve(ROOT, '..', 'Xeno-Racer', 'node_modules', 'playwright-core', 'index.mjs')];
  for (const p of places) if (existsSync(p)) return import(pathToFileURL(p).href);
  throw new Error('playwright-core not found: run `npm i -D playwright-core` in the repo');
}

async function chrome() {
  if (chromePromise) return chromePromise;
  chromePromise = (async () => {
    const { chromium } = await loadPlaywright();
    let template = TEMPLATES.find((t) => SEEDS.every((f) => existsSync(join(t, f))));
    if (!template) {
      // Make our own template: this costs the one failed sign-in, once ever.
      template = TEMPLATES[0];
      mkdirSync(template, { recursive: true });
      const c = await chromium.launchPersistentContext(template, { channel: 'chrome', headless: true });
      const p = c.pages()[0] ?? (await c.newPage());
      await p.goto('about:blank');
      await new Promise((r) => setTimeout(r, 6000));
      await c.close();
    }
    profileDir = mkdtempSync(join(tmpdir(), 'ting-chrome-'));
    mkdirSync(join(profileDir, 'Default'), { recursive: true });
    for (const f of SEEDS) if (existsSync(join(template, f))) copyFileSync(join(template, f), join(profileDir, f));
    return chromium.launchPersistentContext(profileDir, {
      channel: 'chrome',
      headless: true,
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'],
    });
  })();
  chromePromise.catch(() => (chromePromise = null));
  return chromePromise;
}

function safeOut(out) {
  const abs = isAbsolute(out) ? out : resolve(ROOT, out);
  const inRoot = !relative(ROOT, abs).startsWith('..');
  const inTmp = !relative(tmpdir(), abs).startsWith('..');
  if (!inRoot && !inTmp) throw new Error('out must be inside the repo or the temp folder: ' + abs);
  return abs;
}

async function shot(q) {
  const path = q.get('path') || '/';
  const w = Number(q.get('w') || 1920);
  const h = Number(q.get('h') || 1080);
  const wait = Number(q.get('wait') || 0);
  const timeout = Number(q.get('timeout') || 45000);
  const ready = q.get('ready') !== '0';
  const js = q.get('eval');
  const out = q.get('out') ? safeOut(q.get('out')) : null;
  const logs = [];
  const ctx = await chrome();
  const page = await ctx.newPage();
  let result;
  let ok = true;
  try {
    page.on('console', (m) => {
      const t = m.type();
      const text = m.text();
      if (t === 'error' || t === 'warning') logs.push(`[${t}] ${text}`);
      else if (text.startsWith('[ting]')) logs.push(text);
    });
    page.on('pageerror', (e) => logs.push('[pageerror] ' + (e.stack || e.message)));
    page.on('requestfailed', (r) => logs.push('[requestfailed] ' + r.url()));
    page.on('response', (r) => {
      if (r.status() >= 400) logs.push(`[http ${r.status()}] ${r.url()}`);
    });
    await page.setViewportSize({ width: w, height: h });
    // a full address looks at the published game instead of the local one
    const remote = /^https?:\/\//.test(path);
    const address = remote ? path : `http://${HOST}:${PORT}${path.startsWith('/') ? path : '/' + path}`;
    // The published site lets browsers keep its files for ten minutes. Routing every request turns this tab's cache off,
    // so a look at the published game right after a push sees the new code.
    if (remote) await page.route('**/*', (route) => route.continue());
    await page.goto(address, { waitUntil: 'load', timeout });
    if (ready) await page.waitForFunction('window.__ready === true', null, { timeout });
    if (js) result = await page.evaluate(js);
    if (wait) await page.waitForTimeout(wait);
    if (out) {
      await mkdir(dirname(out), { recursive: true });
      const opts = { path: out, type: /\.jpe?g$/i.test(out) ? 'jpeg' : 'png' };
      if (opts.type === 'jpeg') opts.quality = 88;
      if (q.get('clip')) {
        const [x, y, cw, ch] = q.get('clip').split(',').map(Number);
        opts.clip = { x, y, width: cw, height: ch };
      }
      await page.screenshot(opts);
    }
  } catch (e) {
    ok = false;
    logs.push('[studio] ' + (e.message || String(e)));
  } finally {
    await page.close().catch(() => {});
  }
  if (logs.some((l) => l.startsWith('[error]') || l.startsWith('[pageerror]') || l.startsWith('[http') || l.startsWith('[requestfailed]'))) ok = false;
  return { ok, out, result, logs };
}

// ---------------------------------------------------------------- the server

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  try {
    if (url.pathname === '/__shot') {
      const r = await shot(url.searchParams);
      res.writeHead(200, { 'content-type': MIME['.json'] });
      res.end(JSON.stringify(r, null, 2));
      return;
    }
    if (url.pathname === '/__ping') {
      res.writeHead(200, { 'content-type': MIME['.json'] });
      res.end(JSON.stringify({ ok: true, root: ROOT, pid: process.pid }));
      return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = resolve(ROOT, '.' + p);
    if (relative(ROOT, file).startsWith('..')) throw Object.assign(new Error('outside'), { code: 'ENOENT' });
    const s = await stat(file);
    if (s.isDirectory()) {
      res.writeHead(302, { location: url.pathname + '/' });
      res.end();
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (e) {
    const missing = e.code === 'ENOENT' || e.code === 'EISDIR';
    res.writeHead(missing ? 404 : 500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(missing ? 'not found' : String(e.stack || e));
  }
});

server.listen(PORT, HOST, () => console.log(`[studio] http://${HOST}:${PORT}/  (root ${ROOT}, pid ${process.pid})`));

async function shutdown() {
  server.close();
  try {
    if (chromePromise) await (await chromePromise).close();
  } catch {
    /* already gone */
  }
  try {
    if (profileDir) rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    /* Windows cleans the temp folder */
  }
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
