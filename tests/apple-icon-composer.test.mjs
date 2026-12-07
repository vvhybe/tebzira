// Tests for skills/apple-icon-composer/scripts. Run: node --test tests/
// Set ICON_CORPUS=<dir of icon.json files> to also check real files saved by Icon Composer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const skill = join(here, '..', 'skills', 'apple-icon-composer');
const { checkIconJson, checkBundle } = await import(join(skill, 'scripts', 'check-icon.mjs'));
const { decodePng, encodePng, fillCorners, cropCenter, packIco } = await import(join(skill, 'scripts', 'png.mjs'));
const { flatSvg } = await import(join(skill, 'scripts', 'flat.mjs'));
const { previewHtml } = await import(join(skill, 'scripts', 'preview.mjs'));
const { sheetHtml } = await import(join(skill, 'scripts', 'sheet.mjs'));
const { exportWebIcons } = await import(join(skill, 'scripts', 'web-icons.mjs'));

const sample = join(skill, 'assets', 'sample', 'Sample.icon');
const sample27 = join(skill, 'assets', 'sample', 'Sample27.icon');
const tmp = () => mkdtempSync(join(tmpdir(), 'aic-'));
const base = () => ({
  'supported-platforms': { circles: ['watchOS'], squares: 'shared' },
  fill: { 'automatic-gradient': 'srgb:0.91765,0.56078,0.17255,1.00000' },
  groups: [{ layers: [{ 'image-name': 'a.svg', name: 'a', glass: true }] }],
});
const errorsOf = (doc) => checkIconJson(doc).errors;

// A square RGBA image: an opaque rounded tile on transparent corners, like an ictool render.
function tile(size, radius = 0.22) {
  const data = new Uint8Array(size * size * 4);
  const r = size * radius;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.max(r - x, x - (size - 1 - r), 0);
      const dy = Math.max(r - y, y - (size - 1 - r), 0);
      const inside = dx * dx + dy * dy <= r * r;
      const i = (y * size + x) * 4;
      data.set(inside ? [230, 140, 40 + Math.round((y / size) * 60), 255] : [0, 0, 0, 0], i);
    }
  }
  return { width: size, height: size, data };
}

test('the sample bundles pass the checker', () => {
  for (const b of [sample, sample27]) {
    const r = checkBundle(b);
    assert.deepEqual(r.errors, [], `${b}: ${r.errors.join('; ')}`);
    assert.deepEqual(r.warnings, []);
  }
  assert.ok(checkBundle(sample27).notes.some((n) => n.includes('Xcode 27')));
  assert.equal(checkBundle(sample).notes.length, 0);
});

test('forms that Icon Composer itself writes are accepted', () => {
  const doc = base();
  doc['color-space-for-untagged-svg-colors'] = 'display-p3';
  doc['supported-platforms'] = { squares: ['iOS'] };
  doc.features = ['refractivity', 'specular-location'];
  doc['fill-specializations'] = [{ value: { 'linear-gradient': ['display-p3:0.1,0.2,0.3,1.0', 'extended-gray:1.00000,1.00000'], orientation: { start: { x: 0.5, y: 0 }, stop: { x: 0.5, y: 1.318 } } } }, { appearance: 'dark', value: 'system-dark' }];
  Object.assign(doc.groups[0], {
    'blur-material': null,
    shadow: { kind: 'layer-color', opacity: 2.4 },
    specular: 'inside',
    refractivity: { enabled: true, strength: -0.92, depth: 0.95 },
    'translucency-specializations': [{ value: { enabled: true, value: 0.5 } }, { appearance: 'tinted', value: { enabled: false, value: 0.5 } }],
    'position-specializations': [{ idiom: 'watchOS', value: { scale: 1.2, 'translation-in-points': [0, 12] } }],
    lighting: 'individual',
  });
  doc.groups.push({ layers: [] }); // an empty group (a warning, not an error)
  Object.assign(doc.groups[0].layers[0], { 'blend-mode': 'plus-lighter', 'hidden-specializations': [{ appearance: 'tinted', value: true }], fill: { solid: 'extended-gray:1.00000,1.00000' } });
  const r = checkIconJson(doc);
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes('empty group')));
});

test('mistakes are caught with a fix in the message', () => {
  const cases = [
    [(d) => (d.groups[0]['specular-highlight-placement'] = 'inside'), /specular.*inside/],
    [(d) => (d.groups[0].blur = 0.5), /blur-material/],
    [(d) => (d.groups[0].layers[0]['opacity-specializations'] = [{ appearance: 'mono', value: 1 }]), /no "mono"/],
    [(d) => (d.fill = { solid: 'srgb:1,0,0' }), /4 components/],
    [(d) => (d.groups[0].position = { scale: 1 }), /translation-in-points/],
    [(d) => (d.groups[0].shadow = { kind: 'soft', opacity: 0.5 }), /not one of neutral/],
    [(d) => (d.groups[0].translucency = { value: 0.5 }), /enabled/],
    [(d) => (d.groups[0].layers[0]['blend-mode'] = 'color-dodge'), /blend mode/],
    [(d) => (d.fill = { 'linear-gradient': ['srgb:1,0,0,1', 'srgb:0,1,0,1', 'srgb:0,0,1,1'] }), /exactly two/],
    [(d) => (d['color-space-for-untagged-svg-colors'] = 'srgb'), /display-p3/],
    [(d) => (d.features = ['animation']), /refuses unknown features/],
    [(d) => (d.groups[0].layers = [{ name: 'no image' }]), /image-name/],
    [(d) => delete d['supported-platforms'], /supported-platforms/],
    [(d) => (d.groups[0].specular = 'shiny'), /inside.*outside/],
  ];
  for (const [mutate, pattern] of cases) {
    const d = base();
    mutate(d);
    const e = errorsOf(d);
    assert.ok(e.some((m) => pattern.test(m)), `${pattern}: got ${JSON.stringify(e)}`);
  }
  const five = base();
  five.groups = Array.from({ length: 5 }, () => structuredClone(base().groups[0]));
  assert.ok(checkIconJson(five).warnings.some((w) => w.includes('5 groups')));
});

test('bundle checks: missing assets, folders in names, SVG problems, unused files', () => {
  const dir = join(tmp(), 'Bad.icon');
  mkdirSync(join(dir, 'Assets'), { recursive: true });
  const doc = base();
  doc.groups[0].layers.push({ 'image-name': '../escape.svg', name: 'escape' }, { 'image-name': 'gone.svg', name: 'gone' }, { 'image-name': 'a.svg', name: 'again' });
  writeFileSync(join(dir, 'icon.json'), JSON.stringify(doc));
  writeFileSync(join(dir, 'Assets', 'a.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><text>Hi</text><filter id="f"/></svg>');
  writeFileSync(join(dir, 'Assets', 'spare.svg'), '<svg viewBox="0 0 1024 1024"/>');
  const r = checkBundle(dir);
  assert.ok(r.errors.some((e) => e.includes('plain file name')));
  assert.ok(r.errors.some((e) => e.includes('gone.svg does not exist')));
  assert.equal(r.warnings.filter((w) => w.includes('live text')).length, 1, 'a file used twice is checked once');
  assert.ok(r.warnings.some((w) => w.includes('filter')));
  assert.ok(r.warnings.some((w) => w.includes('512×512')));
  assert.ok(r.warnings.some((w) => w.includes('spare.svg: not used')));
  const cli = spawnSync(process.execPath, [join(skill, 'scripts', 'check-icon.mjs'), dir], { encoding: 'utf8' });
  assert.equal(cli.status, 1);
});

test('png: reads a real 16-bit ictool render and round-trips 8-bit RGBA', () => {
  const img = decodePng(readFileSync(join(here, 'fixtures', 'apple-icon-composer', 'ictool-32.png')));
  assert.equal(img.width, 32);
  assert.equal(img.data[3], 0, 'the corner is transparent');
  assert.equal(img.data[(16 * 32 + 16) * 4 + 3], 255, 'the centre is opaque');
  const back = decodePng(encodePng(img));
  assert.deepEqual(Buffer.from(back.data), Buffer.from(img.data));
  const t = tile(64);
  assert.deepEqual(Buffer.from(decodePng(encodePng(t)).data), Buffer.from(t.data));
});

test('fillCorners makes a tile opaque and leaves its inside alone', () => {
  const t = tile(120);
  const f = fillCorners(t);
  for (let i = 3; i < f.data.length; i += 4) assert.equal(f.data[i], 255);
  const centre = (60 * 120 + 60) * 4;
  assert.deepEqual([...f.data.subarray(centre, centre + 4)], [...t.data.subarray(centre, centre + 4)]);
  assert.notDeepEqual([...f.data.subarray(0, 3)], [0, 0, 0], 'the corner takes the background, not black');
});

test('cropCenter and packIco', () => {
  const c = cropCenter(tile(704), 512);
  assert.equal(c.width, 512);
  for (let i = 3; i < c.data.length; i += 4) assert.equal(c.data[i], 255, 'the 8/11 crop clears the tile corners');
  const pngs = [16, 32, 48].map((s) => encodePng(tile(s)));
  const ico = packIco(pngs);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
  assert.equal(ico[6 + 16], 32, 'second entry is 32 px wide');
  assert.equal(ico.readUInt32LE(6 + 12), 6 + 16 * 3, 'first image follows the directory');
});

test('web export from a renders folder', () => {
  const root = tmp();
  const renders = join(root, 'Sample');
  const dir = join(renders, 'export', '27');
  mkdirSync(dir, { recursive: true });
  for (const s of [1024, 512, 192, 180, 48, 32, 16]) writeFileSync(join(dir, `${s}.png`), encodePng(tile(s)));
  for (const s of [704, 264]) writeFileSync(join(dir, `maskable-${s}.png`), encodePng(tile(s)));
  const out = join(root, 'web');
  const r = exportWebIcons({ renders, out, icon: sample, base: '/icons' });
  assert.equal(r.look, '27');
  for (const f of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-1024.png', 'maskable-192.png', 'maskable-512.png', 'favicon.ico', 'icon.svg']) {
    assert.ok(existsSync(join(out, f)), f);
  }
  const touch = decodePng(readFileSync(join(out, 'apple-touch-icon.png')));
  assert.equal(touch.width, 180);
  assert.equal(touch.data[3], 255, 'the touch icon is opaque');
  assert.equal(decodePng(readFileSync(join(out, 'icon-512.png'))).data[3], 0, 'the any icon keeps its rounded tile');
  assert.equal(decodePng(readFileSync(join(out, 'maskable-512.png'))).width, 512);
  assert.ok(r.head.some((h) => h.includes('sizes="180x180"')));
  assert.ok(r.manifest.every((m) => m.src.startsWith('/icons/')));
  assert.ok(!r.manifest.some((m) => m.src.endsWith('.svg')), 'the flat SVG stays out of the manifest');
  assert.throws(() => exportWebIcons({ renders, out, look: '26' }), /no look "26"/);
});

test('flat drawing, layout preview and contact sheet', () => {
  const svg = flatSvg(sample);
  assert.equal((svg.match(/<image/g) ?? []).length, 3);
  assert.ok(svg.indexOf('data-group="Star"') < svg.indexOf('data-group="Dot"'), 'back to front');
  assert.ok(flatSvg(sample, { appearance: 'dark' }).includes('url(#bg)'));
  const html = previewHtml(sample);
  for (const name of ['Dot', 'Roundel', 'Star']) assert.ok(html.includes(name));

  const root = tmp();
  const renders = join(root, 'Sample');
  for (const look of ['27', '26']) {
    mkdirSync(join(renders, 'review', look), { recursive: true });
    for (const r of ['Default', 'Dark', 'TintedLight', 'TintedDark', 'ClearLight', 'ClearDark']) writeFileSync(join(renders, 'review', look, `${r}.png`), encodePng(tile(8)));
  }
  const sheet = sheetHtml({ renders, out: join(root, 'sheet.html') });
  assert.ok(sheet.includes('The 27 look') && sheet.includes('The 26 look'));
  assert.ok(sheet.includes('src="Sample/review/27/ClearDark.png"'));
});

test('the workflow in this repo is the one the skill ships', () => {
  const shipped = readFileSync(join(skill, 'assets', 'render-icon.yml'), 'utf8');
  const used = readFileSync(join(here, '..', '.github', 'workflows', 'render-icon.yml'), 'utf8');
  assert.equal(used, shipped);
  assert.ok(!/\$\{\{\s*(inputs|github\.event)[^}]*\}\}/.test(shipped.split('run: |')[1] ?? ''), 'inputs reach the script through env only');
});

test('real files saved by Icon Composer pass (ICON_CORPUS)', { skip: !process.env.ICON_CORPUS }, () => {
  const sorted = (o) => (Array.isArray(o) ? o.every(sorted) : o && typeof o === 'object' ? JSON.stringify(Object.keys(o)) === JSON.stringify(Object.keys(o).sort()) && Object.values(o).every(sorted) : true);
  let n = 0;
  for (const f of readdirSync(process.env.ICON_CORPUS).filter((x) => x.endsWith('.json'))) {
    const raw = readFileSync(join(process.env.ICON_CORPUS, f), 'utf8');
    let doc;
    try {
      doc = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!(raw.includes('" : ') && sorted(doc))) continue; // hand-written files are not the reference
    n++;
    assert.deepEqual(checkIconJson(doc).errors, [], f);
  }
  assert.ok(n > 0, 'no Apple-saved files found');
});

