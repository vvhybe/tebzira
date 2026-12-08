// Tests for skills/user-manual/scripts/capture.mjs and encode.mjs, run against the demo calculator.
// Skipped when Playwright can't be resolved (run skills/user-manual/scripts/setup.sh first).
// Run: node --test tests/user-manual-capture.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const skill = join(here, '..', 'skills', 'user-manual');
const demo = join(skill, 'assets', 'demo', 'calculator');
const capture = join(skill, 'scripts', 'capture.mjs');
const { resolvePlaywright } = await import(capture);
const { encodeClip } = await import(join(skill, 'scripts', 'encode.mjs'));

let found = true;
try {
  await resolvePlaywright(demo);
} catch {
  found = false;
}
const browser = { skip: found ? false : 'Playwright not found: run skills/user-manual/scripts/setup.sh', timeout: 120000 };
const hasFfmpeg = !spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).error;

const freePort = () =>
  new Promise((ok) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

const key = (id) => ({ role: 'button', name: `key.${id}.name` });
const tap = (id, extra = {}) => ({ tap: key(id), ...extra });
const firstSum = {
  id: 'first-sum-1',
  route: '?lang={lang}',
  actions: [tap('one'), tap('two'), tap('plus')],
  highlight: [{ target: key('equals'), n: 1 }],
  crop: null,
};

async function demoManual({ shots = [firstSum], clips = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'umc-'));
  const manual = {
    app: 'Calculator', client: 'Demo', languages: ['en', 'fr'], audience: 'phone', page: null,
    messages: { en: join(demo, 'messages', 'en.json'), fr: join(demo, 'messages', 'fr.json') },
    app_url: `http://127.0.0.1:${await freePort()}/`, serve: demo,
    brand: { accent: '#C2410C', ink: '#1C1917', paper: '#FFFFFF', logo: null, fonts: [] },
    web: { enabled: false }, cover_shot: null,
    chapters: [{ id: 'start', title: { en: 'First steps', fr: 'Premiers pas' }, pages: ['first-sum'] }], terms: [],
  };
  writeFileSync(join(dir, 'manual.json'), JSON.stringify(manual));
  writeFileSync(join(dir, 'shots.json'), JSON.stringify({ device: { width: 390, height: 844, scale: 3, mobile: true }, clock: '2026-01-15T09:30:00', shots, clips }));
  return dir;
}

const run = (dir, ...args) => spawnSync(process.execPath, [capture, join(dir, 'manual.json'), ...args], { encoding: 'utf8', timeout: 120000 });
const pngSize = (file) => {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};
const pixel = async (file, x, y) => {
  const { inflateSync } = await import('node:zlib');
  const b = readFileSync(file);
  const { width } = pngSize(file);
  const chunks = [];
  for (let i = 8; i < b.length; ) {
    const len = b.readUInt32BE(i);
    if (b.toString('latin1', i + 4, i + 8) === 'IDAT') chunks.push(b.subarray(i + 8, i + 8 + len));
    i += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(chunks));
  const bpp = b[25] === 6 ? 4 : 3;
  const stride = width * bpp + 1;
  // Undo the PNG row filters up to row y, then read the pixel.
  const rows = [];
  for (let r = 0; r <= y; r++) {
    const filter = raw[r * stride];
    const row = Buffer.from(raw.subarray(r * stride + 1, (r + 1) * stride));
    const up = rows[r - 1];
    for (let i = 0; i < row.length; i++) {
      const a = i >= bpp ? row[i - bpp] : 0;
      const u = up ? up[i] : 0;
      const c = up && i >= bpp ? up[i - bpp] : 0;
      const p = a + u - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      row[i] = (row[i] + [0, a, u, (a + u) >> 1, paeth][filter]) & 255;
    }
    rows.push(row);
  }
  return [...rows[y].subarray(x * bpp, x * bpp + 3)];
};

// The delay of a GIF's last frame, in hundredths of a second (from its last Graphic Control Extension).
const lastGifDelay = (b) => {
  const i = b.lastIndexOf(Buffer.from([0x21, 0xf9, 0x04]));
  return b.readUInt16LE(i + 4);
};

test('captures a still at scale 3 with its highlight inside the image', browser, async () => {
  const dir = await demoManual();
  try {
    const r = run(dir, '--only', 'first-sum-1', '--lang', 'en');
    assert.equal(r.status, 0, r.stderr);
    const png = join(dir, 'build', 'shots', 'en', 'first-sum-1.png');
    assert.deepEqual(pngSize(png), { width: 390 * 3, height: 844 * 3 });
    const meta = JSON.parse(readFileSync(png.replace(/\.png$/, '.json'), 'utf8'));
    assert.equal(meta.scale, 3);
    assert.equal(meta.highlights.length, 1);
    for (const h of meta.highlights) {
      assert.equal(h.n, 1);
      assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.w <= 390 && h.y + h.h <= 844, JSON.stringify(h));
    }
    assert.ok(!existsSync(join(dir, 'build', 'shots', 'fr')), '--lang en captures English only');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a missing target exits 1 naming it', browser, async () => {
  const dir = await demoManual({ shots: [{ ...firstSum, actions: [{ tap: { role: 'button', text: 'Nope' } }] }] });
  try {
    const r = run(dir, '--lang', 'en');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /shot first-sum-1 \(en\): no button named "Nope"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('French capture finds the French names', browser, async () => {
  const dir = await demoManual();
  try {
    const r = run(dir, '--lang', 'fr');
    assert.equal(r.status, 0, r.stderr);
    const meta = JSON.parse(readFileSync(join(dir, 'build', 'shots', 'fr', 'first-sum-1.json'), 'utf8'));
    assert.equal(meta.highlights.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a crop keeps its highlight inside, and a mask is a solid paper fill', browser, async () => {
  const shot = {
    ...firstSum,
    crop: { target: { role: 'group', name: 'app.keypad' }, pad: 8 },
    highlight: [{ target: key('equals') }],
    mask: [{ testId: 'display' }],
  };
  const masked = { id: 'masked', route: '?lang={lang}', actions: [tap('nine')], mask: [{ testId: 'display' }], crop: null };
  const dir = await demoManual({ shots: [shot, masked] });
  try {
    const r = run(dir, '--lang', 'en');
    assert.equal(r.status, 0, r.stderr);
    const meta = JSON.parse(readFileSync(join(dir, 'build', 'shots', 'en', 'first-sum-1.json'), 'utf8'));
    assert.ok(meta.width < 390 && meta.height < 844, 'the crop is smaller than the screen');
    assert.deepEqual(pngSize(join(dir, 'build', 'shots', 'en', 'first-sum-1.png')), { width: meta.width * 3, height: meta.height * 3 });
    const [h] = meta.highlights;
    assert.equal(h.n, null);
    assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.w <= meta.width && h.y + h.h <= meta.height, JSON.stringify(h));
    const box = JSON.parse(readFileSync(join(dir, 'build', 'shots', 'en', 'masked.json'), 'utf8')).masks[0];
    const png = join(dir, 'build', 'shots', 'en', 'masked.png');
    assert.deepEqual(await pixel(png, Math.round((box.x + box.w / 2) * 3), Math.round((box.y + box.h / 2) * 3)), [255, 255, 255]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a clip sets its scene off camera, then records only the job', browser, async () => {
  const clip = {
    id: 'reuse',
    route: '?lang={lang}',
    before: [tap('four'), tap('plus'), tap('four'), tap('equals'), tap('clear')],
    actions: [{ tap: { role: 'button', name: 'history.open' }, frame: true }, { tap: { role: 'button', text: '4 + 4 = 8' }, frame: true }],
  };
  const dir = await demoManual({ shots: [], clips: [clip] });
  try {
    const r = run(dir, '--lang', 'en');
    assert.equal(r.status, 0, r.stderr);
    const meta = JSON.parse(readFileSync(join(dir, 'build', 'clips', 'en', 'reuse.json'), 'utf8'));
    assert.equal(meta.frames, 3);
    assert.ok(meta.duration_ms < 7000, `two taps and the result, got ${meta.duration_ms} ms`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('captures a clip: a video and its frames, the last one on the result', browser, async () => {
  const clip = {
    id: 'reuse',
    route: '?lang={lang}',
    actions: [tap('four', { frame: true }), tap('plus'), tap('four'), tap('equals', { frame: true }), { tap: { role: 'button', name: 'history.open' }, frame: true }],
  };
  const dir = await demoManual({ shots: [], clips: [clip] });
  try {
    const r = run(dir, '--lang', 'en');
    assert.equal(r.status, 0, r.stderr);
    const out = join(dir, 'build', 'clips', 'en');
    assert.ok(existsSync(join(out, 'reuse.webm')));
    const meta = JSON.parse(readFileSync(join(out, 'reuse.json'), 'utf8'));
    assert.equal(meta.frames, 4);
    assert.ok(meta.duration_ms <= 20000);
    for (let k = 1; k <= 4; k++) assert.deepEqual(pngSize(join(out, `reuse-${k}.png`)), { width: 1170, height: 2532 });
    assert.ok(JSON.parse(readFileSync(join(out, 'reuse-1.json'), 'utf8')).tap.w > 0, 'a marked frame knows where the tap lands');
    assert.equal(JSON.parse(readFileSync(join(out, 'reuse-4.json'), 'utf8')).tap, null);
    if (hasFfmpeg) {
      const made = encodeClip(join(out, 'reuse.webm'));
      const gif = readFileSync(made.gif);
      assert.equal(gif.toString('latin1', 0, 6), 'GIF89a');
      assert.ok(gif.length < 1_000_000, `a short clip makes a light GIF, got ${gif.length} bytes`);
      assert.ok(lastGifDelay(gif) >= 120, `the GIF holds on the result before it loops, got ${lastGifDelay(gif)} cs`);
      assert.equal(readFileSync(made.mp4).toString('latin1', 4, 8), 'ftyp');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The files of a clip captured before, which a failed capture must leave as they were.
function lastGoodClip(dir) {
  const out = join(dir, 'build', 'clips', 'en');
  mkdirSync(out, { recursive: true });
  const files = { 'reuse.webm': 'good video', 'reuse.json': '{"frames":1}', 'reuse-1.png': 'good frame', 'reuse-1.json': '{"tap":null}' };
  for (const [name, body] of Object.entries(files)) writeFileSync(join(out, name), body);
  return () => {
    for (const [name, body] of Object.entries(files)) assert.ok(readFileSync(join(out, name)).equals(Buffer.from(body)), `${name} is the last good one`);
    assert.deepEqual(readdirSync(out).filter((f) => f.startsWith('.')), [], 'no half-made clip is left behind');
  };
}

test('a clip over 20 s stops the capture and keeps the last good clip', browser, async () => {
  const wait = { wait: 10000 };
  const clip = { id: 'reuse', route: '?lang={lang}', actions: [tap('one', { frame: true }), wait, wait, tap('two', { frame: true })] };
  const dir = await demoManual({ shots: [], clips: [clip] });
  try {
    const unchanged = lastGoodClip(dir);
    const r = run(dir, '--lang', 'en');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /split it so each clip stays under 20 s/);
    unchanged();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a clip whose button is gone keeps the last good clip', browser, async () => {
  const clip = { id: 'reuse', route: '?lang={lang}', actions: [tap('one', { frame: true }), { tap: { role: 'button', text: 'Gone' }, frame: true }] };
  const dir = await demoManual({ shots: [], clips: [clip] });
  try {
    const unchanged = lastGoodClip(dir);
    const r = run(dir, '--lang', 'en');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /Gone/);
    unchanged();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('encodeClip without ffmpeg throws the install message', () => {
  const saved = process.env.PATH;
  process.env.PATH = '';
  try {
    assert.throws(() => encodeClip('/nowhere/clip.webm'), /ffmpeg is required for clips; install it or build with --no-clips/);
  } finally {
    process.env.PATH = saved;
  }
});
