#!/usr/bin/env node
// Takes every picture the manual shows from the running app, the same way every time:
// a fixed clock, a fixed device, no caret, no motion in stills, and a missing button is a hard stop.
// Usage: node capture.mjs <manual.json> [--lang en] [--only <id>] [--out <dir>]
//   stills -> <out>/shots/<lang>/<id>.png + <id>.json  { width, height, scale, highlights, masks }
//   clips  -> <out>/clips/<lang>/<id>.webm, <id>-<k>.png + .json { ..., tap }, <id>.json { frames, duration_ms }
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, statSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadManual, loadShots, checkShots, resolveTarget, LANGUAGE_CODE } from './manifest.mjs';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const HOLD_MS = 1200; // on screen before each tap, and on the result
const MAX_CLIP_MS = 20000;
const TARGET_TIMEOUT_MS = 5000;

export class CaptureError extends Error {}

const cacheDir = () => process.env.USER_MANUAL_CACHE ?? join(homedir(), '.cache', 'user-manual');

// The oldest Playwright the captures are proven on: clips need page.screencast, stills page.clock.
const PLAYWRIGHT_MIN = [1, 65];

// The version of the package a resolved entry file belongs to, or null.
function packageVersion(entry) {
  for (let at = dirname(entry), i = 0; i < 6; i++, at = dirname(at)) {
    const pkg = join(at, 'package.json');
    if (!existsSync(pkg)) continue;
    const { name, version } = JSON.parse(readFileSync(pkg, 'utf8'));
    if (['playwright', '@playwright/test', 'playwright-core'].includes(name)) return version ?? null;
  }
  return null;
}

const recentEnough = (version) => {
  const [major, minor] = String(version ?? '').split('.').map(Number);
  return major > PLAYWRIGHT_MIN[0] || (major === PLAYWRIGHT_MIN[0] && minor >= PLAYWRIGHT_MIN[1]);
};

// Playwright from, in order: $USER_MANUAL_PLAYWRIGHT, the app's own node_modules, the skill's cache.
// A copy older than PLAYWRIGHT_MIN is passed over: it would fail halfway through a clip.
export async function resolvePlaywright(appDir) {
  const old = [];
  const tries = [];
  if (process.env.USER_MANUAL_PLAYWRIGHT) tries.push([createRequire(import.meta.url), resolve(process.env.USER_MANUAL_PLAYWRIGHT)]);
  for (const from of [join(appDir, 'package.json'), join(cacheDir(), 'node', 'package.json')]) {
    const req = createRequire(from);
    tries.push([req, 'playwright'], [req, '@playwright/test']);
  }
  for (const [req, id] of tries) {
    let path;
    try {
      path = req.resolve(id);
    } catch {
      continue;
    }
    const version = packageVersion(path);
    if (!recentEnough(version)) {
      old.push(`${version ?? 'unknown version'} at ${dirname(path)}`);
      continue;
    }
    const mod = await import(pathToFileURL(path).href);
    const pw = mod.chromium ? mod : mod.default;
    if (pw?.chromium) return pw;
  }
  const min = PLAYWRIGHT_MIN.join('.');
  if (old.length) throw new CaptureError(`Playwright ${min} or later is needed; found only ${[...new Set(old)].join(', ')}. Run ${join(SCRIPTS, 'setup.sh')}`);
  throw new CaptureError(`Playwright not found: run ${join(SCRIPTS, 'setup.sh')}`);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// A static server for manual.serve, bound to app_url's host and port. Paths never leave the root.
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

export function serveStatic(root, url) {
  const base = resolve(root);
  if (!LOOPBACK.has(url.hostname)) {
    return Promise.reject(new CaptureError(`app_url's host is ${url.hostname}: the app folder is served to this computer only; use 127.0.0.1 or localhost`));
  }
  return new Promise((ok, fail) => {
    const server = createServer((req, res) => {
      let path;
      try {
        path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      } catch {
        res.writeHead(400).end();
        return;
      }
      let file = normalize(join(base, path));
      if (file !== base && !file.startsWith(base + sep)) {
        res.writeHead(403).end();
        return;
      }
      if (file.slice(base.length).split(sep).some((part) => part.startsWith('.'))) {
        res.writeHead(404).end('not found'); // .env, .git: never part of the app the pictures show
        return;
      }
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file) || !statSync(file).isFile()) {
        res.writeHead(404).end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(readFileSync(file));
    });
    server.once('error', (e) =>
      fail(new CaptureError(e.code === 'EADDRINUSE' ? `port ${url.port} is busy: stop what runs there, or change app_url in manual.json` : e.message)),
    );
    server.listen(Number(url.port || 80), url.hostname, () => ok(server));
  });
}

// The clock's wall time in the shots' time zone, as an instant: the same picture on every machine.
export function clockInstant(clock, zone = 'UTC') {
  if (/[zZ]|[+-]\d\d:?\d\d$/.test(clock)) return Date.parse(clock);
  const guess = Date.parse(`${clock}Z`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(guess));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const shown = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return guess - (shown - guess);
}

const round = (b) => ({ x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +(b.w ?? b.width).toFixed(1), h: +(b.h ?? b.height).toFixed(1) });

class Session {
  constructor({ browser, shots, manual, flat, lang, out }) {
    Object.assign(this, { browser, shots, manual, flat, lang, out });
    this.device = shots.device;
    this.appUrl = manual.app_url;
    this.instant = clockInstant(shots.clock ?? '2026-01-15T09:30:00', shots.timezone ?? 'UTC');
  }

  url(route) {
    return new URL(route.replaceAll('{lang}', this.lang), this.appUrl).href;
  }

  async open(still) {
    const d = this.device;
    const context = await this.browser.newContext({
      viewport: { width: d.width, height: d.height },
      deviceScaleFactor: d.scale ?? 2,
      isMobile: Boolean(d.mobile),
      hasTouch: Boolean(d.mobile),
      locale: this.lang,
      timezoneId: this.shots.timezone ?? 'UTC',
      colorScheme: 'light',
      reducedMotion: still ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(this.instant);
    return { context, page };
  }

  async find(page, target, where) {
    let t;
    try {
      t = resolveTarget(target, this.flat);
    } catch (e) {
      throw new CaptureError(`${where}: ${e.message}`);
    }
    const loc = t.testId ? page.getByTestId(t.testId) : page.getByRole(t.role, { name: t.name, exact: true });
    const what = t.testId ? `element with test id "${t.testId}"` : `${t.role} named "${t.name}"`;
    try {
      await loc.first().waitFor({ state: 'visible', timeout: TARGET_TIMEOUT_MS });
    } catch {
      throw new CaptureError(`${where}: no ${what}`);
    }
    const count = await loc.count();
    if (count > 1) throw new CaptureError(`${where}: ${count} matches for ${what}; give the target a testId`);
    return loc;
  }

  async box(page, target, where) {
    const b = await (await this.find(page, target, where)).boundingBox();
    if (!b) throw new CaptureError(`${where}: the target has no size on screen`);
    return b;
  }

  // Waits for the network, the fonts and any finite animation, then two frames.
  async settle(page) {
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    await page.evaluate(async () => {
      await document.fonts.ready;
      const running = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity);
      await Promise.race([Promise.all(running.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  }

  async act(page, action, where, hold = 0) {
    if ('tap' in action) {
      const loc = await this.find(page, action.tap, where);
      if (hold) await page.waitForTimeout(hold);
      await loc.click();
    } else if ('type' in action) {
      if (hold) await page.waitForTimeout(hold);
      await page.keyboard.type(action.type, { delay: hold ? 70 : 0 });
    } else if ('wait' in action) await page.waitForTimeout(action.wait);
    else if ('goto' in action) await page.goto(this.url(action.goto), { waitUntil: 'load' });
  }

  async still(shot) {
    const where = `shot ${shot.id} (${this.lang})`;
    const { context, page } = await this.open(true);
    try {
      await page.goto(this.url(shot.route), { waitUntil: 'load' });
      await this.settle(page);
      for (const a of shot.actions ?? []) await this.act(page, a, where);
      await this.settle(page);

      const view = { x: 0, y: 0, width: this.device.width, height: this.device.height };
      let clip = view;
      if (shot.crop) {
        const b = await this.box(page, shot.crop.target, where);
        const pad = shot.crop.pad ?? 16;
        const x = Math.max(0, Math.floor(b.x - pad));
        const y = Math.max(0, Math.floor(b.y - pad));
        clip = { x, y, width: Math.min(view.width, Math.ceil(b.x + b.width + pad)) - x, height: Math.min(view.height, Math.ceil(b.y + b.height + pad)) - y };
      }
      const inside = (b) => round({ x: b.x - clip.x, y: b.y - clip.y, w: b.width, h: b.height });
      const highlights = [];
      for (const h of shot.highlight ?? []) {
        const r = inside(await this.box(page, h.target, where));
        if (r.x < -0.5 || r.y < -0.5 || r.x + r.w > clip.width + 0.5 || r.y + r.h > clip.height + 0.5) {
          throw new CaptureError(`${where}: highlight${h.n ? ` ${h.n}` : ''} falls outside the picture; scroll to it or widen the crop`);
        }
        highlights.push({ n: h.n ?? null, ...r });
      }
      const mask = [];
      const masks = [];
      for (const t of shot.mask ?? []) {
        mask.push(await this.find(page, t, where));
        masks.push(inside(await this.box(page, t, where)));
      }

      const dir = join(this.out, 'shots', this.lang);
      mkdirSync(dir, { recursive: true });
      await page.screenshot({
        path: join(dir, `${shot.id}.png`),
        clip: shot.crop ? clip : undefined,
        animations: 'disabled',
        caret: 'hide',
        scale: 'device',
        mask,
        maskColor: this.manual.brand?.paper ?? '#FFFFFF',
      });
      const meta = { width: clip.width, height: clip.height, scale: this.device.scale ?? 2, highlights, masks };
      writeFileSync(join(dir, `${shot.id}.json`), `${JSON.stringify(meta, null, 2)}\n`);
      return meta;
    } finally {
      await context.close();
    }
  }

  async clip(clip) {
    const where = `clip ${clip.id} (${this.lang})`;
    const accent = this.manual.brand?.accent ?? '#C2410C';
    const { context, page } = await this.open(false);
    const out = join(this.out, 'clips', this.lang);
    mkdirSync(out, { recursive: true });
    // Every file goes to a hidden folder first, and into place only once the clip is good:
    // a clip that fails, or runs too long, leaves the last good one as it was.
    const dir = mkdtempSync(join(out, `.${clip.id}-`));
    let made = null;
    try {
      await page.goto(this.url(clip.route), { waitUntil: 'load' });
      await this.settle(page);
      // The scene is set off camera: the recording starts where the job starts.
      for (const a of clip.before ?? []) await this.act(page, a, where);
      await this.settle(page);
      await page.screencast.start({ path: join(dir, `${clip.id}.webm`), size: { width: this.device.width, height: this.device.height } });
      await page.screencast.showActions({
        cursor: this.device.mobile ? 'none' : 'pointer',
        duration: 700,
        style: {
          point: `width: 46px; height: 46px; box-sizing: border-box; border-radius: 50%; border: 3px solid ${accent}; background: ${accent}40`,
          title: 'display: none',
        },
      });
      const started = Date.now();
      let k = 0;
      const frame = async (tap) => {
        k += 1;
        const name = `${clip.id}-${k}`;
        await page.screenshot({ path: join(dir, `${name}.png`), caret: 'hide', scale: 'device' });
        const meta = { width: this.device.width, height: this.device.height, scale: this.device.scale ?? 2, tap };
        writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
      };
      for (const a of clip.actions ?? []) {
        if (a.frame) {
          await this.settle(page);
          await frame('tap' in a ? round(await this.box(page, a.tap, where)) : null);
        }
        await this.act(page, a, where, HOLD_MS);
      }
      await this.settle(page);
      await page.waitForTimeout(HOLD_MS);
      await frame(null);
      const ms = Date.now() - started;
      await page.screencast.hideActions();
      await page.screencast.stop();
      writeFileSync(join(dir, `${clip.id}.json`), `${JSON.stringify({ frames: k, duration_ms: ms, video: `${clip.id}.webm` }, null, 2)}\n`);
      if (ms > MAX_CLIP_MS) throw new CaptureError(`${where}: runs ${(ms / 1000).toFixed(1)} s; split it so each clip stays under ${MAX_CLIP_MS / 1000} s`);
      made = { frames: k, duration_ms: ms };
    } finally {
      await context.close(); // the recording is whole once its page is closed
      try {
        if (made) for (const f of readdirSync(dir)) renameSync(join(dir, f), join(out, f));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
    return made;
  }
}

async function reachable(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch {
    throw new CaptureError(`the app does not answer at ${url}: start it, or set "serve" in manual.json`);
  }
}

export async function capture(file, { lang, only, out } = {}) {
  const L = loadManual(file);
  const shots = loadShots(L.dir);
  const { errors } = checkShots(shots, L);
  if (errors.length) throw new CaptureError(errors.join('\n'));
  const langs = lang ? [lang] : L.manual.languages;
  for (const l of langs) if (typeof l !== 'string' || !LANGUAGE_CODE.test(l)) throw new CaptureError(`"${l}" is not a language code like "fr" or "pt-BR"`);
  for (const l of langs) if (!L.messages[l]) throw new CaptureError(`language "${l}" has no message catalogue`);
  const stills = (shots.shots ?? []).filter((s) => !only || s.id === only);
  const clips = (shots.clips ?? []).filter((c) => !only || c.id === only);
  if (only && stills.length + clips.length === 0) throw new CaptureError(`--only ${only}: no shot or clip has this id`);

  const pw = await resolvePlaywright(L.dir);
  const appUrl = new URL(L.manual.app_url);
  const server = L.manual.serve != null ? await serveStatic(resolve(L.dir, L.manual.serve), appUrl) : null;
  const report = [];
  try {
    if (!server) await reachable(appUrl);
    const browser = await pw.chromium.launch();
    try {
      for (const l of langs) {
        const s = new Session({ browser, shots, manual: L.manual, flat: L.messages[l], lang: l, out: resolve(out ?? join(L.dir, 'build')) });
        for (const shot of stills) {
          const meta = await s.still(shot);
          report.push(`${l}  ${shot.id}  ${meta.width * meta.scale}×${meta.height * meta.scale}`);
        }
        for (const clip of clips) {
          const meta = await s.clip(clip);
          report.push(`${l}  ${clip.id}  ${meta.frames} frames, ${(meta.duration_ms / 1000).toFixed(1)} s`);
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    server?.close();
  }
  return report;
}

// Run as a script, also through a linked skill folder: Node resolves the link in import.meta.url.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { lang: { type: 'string' }, only: { type: 'string' }, out: { type: 'string' } },
  });
  if (positionals.length !== 1) {
    console.error('usage: node capture.mjs <manual.json> [--lang en] [--only <id>] [--out <dir>]');
    process.exit(2);
  }
  try {
    for (const line of await capture(positionals[0], values)) console.log(line);
  } catch (e) {
    console.error(e instanceof CaptureError ? e.message : e.stack ?? e.message);
    process.exit(1);
  }
}
