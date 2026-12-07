// Tests for skills/user-manual/scripts (the Node half). Run: node --test tests/user-manual.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const skill = join(here, '..', 'skills', 'user-manual');
const manifest = await import(join(skill, 'scripts', 'manifest.mjs'));
const { loadManual, flatten, checkManual, checkShots, pageRefs, checkRefs, resolveTarget } = manifest;

const catalogues = {
  en: { app: { title: 'Calculator' }, key: { one: { label: '1', name: 'One' }, equals: { label: '=', name: 'Equals' } }, history: { open: 'History' } },
  fr: { app: { title: 'Calculatrice' }, key: { one: { label: '1', name: 'Un' }, equals: { label: '=', name: 'Égal' } }, history: { open: 'Historique' } },
};

function baseManual() {
  return {
    app: 'Calculator', client: 'Demo', languages: ['en', 'fr'], audience: 'phone', page: null,
    messages: { en: 'messages/en.json', fr: 'messages/fr.json' },
    app_url: 'http://127.0.0.1:4173/', serve: null,
    brand: { accent: '#C2410C', ink: '#1C1917', paper: '#FFFFFF', logo: null, fonts: [] },
    web: { enabled: true, base: 'https://example.com/manual/' },
    cover_shot: 'first-sum-1',
    chapters: [{ id: 'start', title: { en: 'First steps', fr: 'Premiers pas' }, pages: ['first-sum'] }],
    terms: ['+', '='],
  };
}

function baseShots() {
  return {
    device: { width: 390, height: 844, scale: 3, mobile: true },
    clock: '2026-01-15T09:30:00',
    shots: [{
      id: 'first-sum-1', route: '?lang={lang}',
      actions: [{ tap: { role: 'button', name: 'key.one.name' } }],
      highlight: [{ target: { role: 'button', name: 'key.equals.name' }, n: 1 }],
      crop: null,
    }],
    clips: [{
      id: 'reuse', route: '?lang={lang}',
      actions: [
        { tap: { role: 'button', name: 'key.one.name' }, frame: true },
        { tap: { role: 'button', name: 'history.open' }, frame: true },
      ],
    }],
  };
}

const page = '# Add two numbers\n\nType the first number.\n\n1. Tap **1**.\n\n![The keypad](shot:first-sum-1)\n';

// Writes a whole manual folder; `tweak` edits the objects before they are written.
function makeManual(tweak = () => {}, at = null) {
  const dir = at ?? mkdtempSync(join(tmpdir(), 'um-'));
  if (at) mkdirSync(at, { recursive: true });
  const m = baseManual();
  const s = baseShots();
  const pages = { en: { 'first-sum': page }, fr: { 'first-sum': page } };
  const cats = structuredClone(catalogues);
  tweak({ m, s, pages, cats });
  mkdirSync(join(dir, 'messages'));
  for (const [lang, cat] of Object.entries(cats)) writeFileSync(join(dir, 'messages', `${lang}.json`), JSON.stringify(cat));
  for (const [lang, files] of Object.entries(pages)) {
    mkdirSync(join(dir, lang));
    for (const [id, md] of Object.entries(files)) writeFileSync(join(dir, lang, `${id}.md`), md);
  }
  writeFileSync(join(dir, 'manual.json'), JSON.stringify(m));
  writeFileSync(join(dir, 'shots.json'), JSON.stringify(s));
  return { dir, file: join(dir, 'manual.json'), shots: s };
}

// Every check over one manual folder, as the CLI runs them.
function allErrors(tweak) {
  const { dir, file, shots } = makeManual(tweak);
  try {
    const L = loadManual(file);
    return [...checkManual(L).errors, ...checkShots(shots, L).errors, ...checkRefs(L, shots)];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const has = (errors, text) => assert.ok(errors.some((e) => e.includes(text)), `expected "${text}" in:\n  ${errors.join('\n  ')}`);

test('the base fixture is valid', () => {
  assert.deepEqual(allErrors(), []);
});

test('flatten turns nested keys into dotted ones', () => {
  assert.deepEqual(flatten({ a: { b: 'x', c: { d: 'y' } }, e: 'z' }), { 'a.b': 'x', 'a.c.d': 'y', e: 'z' });
});

test('a language without a catalogue is an error', () => {
  has(allErrors(({ m }) => { m.languages.push('de'); }), 'language "de" has no message catalogue');
});

test('a page citing an unknown shot is an error', () => {
  has(allErrors(({ pages }) => { pages.en['first-sum'] = page.replace('shot:first-sum-1', 'shot:nope'); }), 'en/first-sum.md: unknown shot "nope"');
});

test('a page citing an unknown clip is an error', () => {
  has(allErrors(({ pages }) => { pages.fr['first-sum'] = `${page}\n![Reuse](clip:nada)\n`; }), 'fr/first-sum.md: unknown clip "nada"');
});

test('a target naming an unknown catalogue key is an error', () => {
  has(allErrors(({ s }) => { s.shots[0].actions[0].tap.name = 'key.nine.nam'; }), 'shot first-sum-1: unknown message key "key.nine.nam"');
});

test('a key missing from one language only is an error naming that language', () => {
  has(allErrors(({ cats }) => { delete cats.fr.history.open; }), 'clip reuse: unknown message key "history.open" (fr)');
});

test('duplicate shot ids are an error', () => {
  has(allErrors(({ s }) => { s.shots.push(structuredClone(s.shots[0])); }), 'duplicate shot id "first-sum-1"');
});

test('a clip and a shot may not share an id', () => {
  has(allErrors(({ s }) => { s.clips[0].id = 'first-sum-1'; }), 'duplicate shot id "first-sum-1"');
});

test('a missing page file is an error', () => {
  has(allErrors(({ pages }) => { delete pages.fr['first-sum']; }), 'fr/first-sum.md: page file is missing');
});

test('web.enabled without web.base is an error', () => {
  has(allErrors(({ m }) => { m.web = { enabled: true }; }), 'web.enabled needs web.base');
});

test('web.base must end with a slash', () => {
  has(allErrors(({ m }) => { m.web.base = 'https://example.com/manual'; }), 'web.base must end with "/"');
});

test('the app name may be one string or one per language', () => {
  assert.deepEqual(allErrors(({ m }) => { m.app = { en: 'Calculator', fr: 'Calculatrice' }; }), []);
  has(allErrors(({ m }) => { m.app = { en: 'Calculator' }; }), 'app: no name in "fr"');
});

test('version is optional text', () => {
  assert.deepEqual(allErrors(({ m }) => { m.version = '1.0'; }), []);
  has(allErrors(({ m }) => { m.version = 1; }), 'version must be text, like "1.4"');
});

test('audience must be phone or desk', () => {
  has(allErrors(({ m }) => { m.audience = 'tablet'; }), 'audience must be "phone" or "desk"');
});

test('a chapter kind must be job, trouble or glossary', () => {
  has(allErrors(({ m }) => { m.chapters[0].kind = 'faq'; }), 'chapter start: kind must be "job", "trouble" or "glossary"');
});

test('a chapter title is needed in every language', () => {
  has(allErrors(({ m }) => { delete m.chapters[0].title.fr; }), 'chapter start: no title in "fr"');
});

test('an unknown cover shot is an error', () => {
  has(allErrors(({ m }) => { m.cover_shot = 'cover'; }), 'cover_shot: unknown shot "cover"');
});

test('an action must be one of tap, type, wait or goto', () => {
  has(allErrors(({ s }) => { s.shots[0].actions.push({ swipe: 'left' }); }), 'shot first-sum-1: action 2 must be one of tap, type, wait, goto');
});

test('a clip marks two or three frames, and the result frame is added', () => {
  has(allErrors(({ s }) => { s.clips[0].actions[1].frame = false; }), 'clip reuse: needs 2 or 3 frame marks (the result frame is added), has 1');
  assert.deepEqual(allErrors(({ s }) => { s.clips[0].actions.push({ wait: 100, frame: true }); }), []);
});

test('a clip may set the scene before it records, without frame marks', () => {
  const four = { tap: { role: 'button', name: 'key.one.name' } };
  assert.deepEqual(allErrors(({ s }) => { s.clips[0].before = [four, { wait: 100 }]; }), []);
  has(allErrors(({ s }) => { s.clips[0].before = four; }), 'clip reuse: before must be a list');
  has(allErrors(({ s }) => { s.clips[0].before = [{ jump: 1 }]; }), 'clip reuse: before 1 must be one of');
  has(allErrors(({ s }) => { s.clips[0].before = [{ ...four, frame: true }]; }), 'clip reuse: frame marks go in actions; before is not recorded');
});

test('a language must be a code like "fr" or "pt-BR"', () => {
  const errors = allErrors(({ m }) => {
    m.languages = ['en', '../../escaped'];
    m.messages['../../escaped'] = 'messages/en.json';
  });
  has(errors, '"../../escaped" is not a language code');
});

// An app's repository with its manual in docs/manual, and a file outside it.
function inApp(brand) {
  const outer = mkdtempSync(join(tmpdir(), 'um-app-'));
  const app = join(outer, 'app');
  mkdirSync(join(app, '.git'), { recursive: true });
  mkdirSync(join(app, 'public'));
  writeFileSync(join(app, 'public', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(app, 'public', 'Brand-Bold.woff2'), 'font');
  writeFileSync(join(app, '.env'), 'SECRET=1');
  writeFileSync(join(outer, 'secret.png'), 'png');
  const { file, shots } = makeManual(({ m }) => Object.assign(m.brand, brand), join(app, 'docs', 'manual'));
  try {
    const L = loadManual(file);
    return [...checkManual(L).errors, ...checkShots(shots, L).errors].filter((e) => e.startsWith('brand'));
  } finally {
    rmSync(outer, { recursive: true, force: true });
  }
}

test("brand files may come from anywhere in the app's repository", () => {
  assert.deepEqual(inApp({ logo: '../../public/logo.svg', fonts: ['../../public/Brand-Bold.woff2'] }), []);
});

test("a brand file outside the app's repository is an error", () => {
  has(inApp({ logo: '../../../secret.png' }), 'brand.logo: ../../../secret.png is outside the app');
});

test('brand files must be a picture and font files', () => {
  has(inApp({ fonts: ['../../.env'] }), 'brand.fonts: ../../.env must be one of');
  has(inApp({ logo: '../../.env' }), 'brand.logo: ../../.env must be one of');
});

test('a time zone must be a real one', () => {
  has(allErrors(({ s }) => { s.timezone = 'Mars/Base'; }), 'timezone "Mars/Base" is not a time zone like "Europe/Paris"');
  assert.deepEqual(allErrors(({ s }) => { s.timezone = 'Europe/Paris'; }), []);
});

test('a target needs role and name, role and text, or testId', () => {
  has(allErrors(({ s }) => { s.shots[0].highlight[0].target = { name: 'key.equals.name' }; }), 'shot first-sum-1: a target needs {role, name}, {role, text} or {testId}');
});

test('pageRefs finds shots and clips in order', () => {
  const md = '![a](shot:one)\ntext ![b](clip:two) and ![c](shot:three)\n![d](picture.png)';
  assert.deepEqual(pageRefs(md), { shots: ['one', 'three'], clips: ['two'] });
});

test('resolveTarget maps key names per language', () => {
  const { dir, file } = makeManual();
  try {
    const L = loadManual(file);
    const target = { role: 'button', name: 'key.equals.name' };
    assert.deepEqual(resolveTarget(target, L.messages.en), { role: 'button', name: 'Equals' });
    assert.deepEqual(resolveTarget(target, L.messages.fr), { role: 'button', name: 'Égal' });
    assert.deepEqual(resolveTarget({ role: 'link', text: 'Help' }, L.messages.fr), { role: 'link', name: 'Help' });
    assert.deepEqual(resolveTarget({ testId: 'display' }, L.messages.fr), { testId: 'display' });
    assert.throws(() => resolveTarget({ role: 'button', name: 'key.nope' }, L.messages.fr), /unknown message key "key.nope"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a manual.json that is not JSON names the file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'um-'));
  writeFileSync(join(dir, 'manual.json'), '{ "app": ');
  assert.throws(() => loadManual(join(dir, 'manual.json')), /manual\.json is not valid JSON/);
  rmSync(dir, { recursive: true, force: true });
});

test('the shot template passes the shape checks', () => {
  const read = (f) => JSON.parse(readFileSync(join(skill, 'assets', 'templates', f), 'utf8'));
  const m = read('manual.json');
  assert.deepEqual(checkShots(read('shots.json'), { manual: m, messages: {} }).errors, []);
  assert.deepEqual(m.chapters.map((c) => c.kind ?? 'job'), ['job', 'trouble', 'glossary']);
});

// ---- lint.mjs (Task 3) ----
const { lintPage, fixTypography } = await import(join(skill, 'scripts', 'lint.mjs'));
const rules = (md, lang = 'en', kind = 'job') => lintPage(md, { lang, kind });
const ruleIds = (md, lang, kind) => rules(md, lang, kind).map((p) => p.rule);
const jobEn = (title, body = 'Use this when a sale has more than one item.') => `# ${title}\n\n${body}\n\n1. Tap **1**.\n2. Tap **Equals**.\n   → The total shows.\n`;
const jobFr = (title, body = 'Faites-le quand une vente a plusieurs articles.') => `# ${title}\n\n${body}\n\n1. Touchez **1**.\n2. Touchez **Égal**.\n   → Le total s’affiche.\n`;
const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

test('a clean english job page has no problems', () => {
  assert.deepEqual(rules(jobEn('Add two numbers')), []);
});

test('a clean french job page has no problems', () => {
  assert.deepEqual(rules(jobFr('Additionner deux nombres'), 'fr'), []);
});

test('en noun title is flagged', () => {
  assert.ok(ruleIds(jobEn('The history screen')).includes('title-noun'));
  assert.ok(ruleIds(jobEn('History')).includes('title-noun'));
});

test('fr infinitive title passes', () => {
  assert.ok(!ruleIds(jobFr('Réutiliser un résultat'), 'fr').includes('title-noun'));
  assert.ok(!ruleIds(jobFr('Se connecter'), 'fr').includes('title-noun'));
  assert.ok(!ruleIds(jobFr('S’inscrire'), 'fr').includes('title-noun'));
  assert.ok(ruleIds(jobFr('L’historique'), 'fr').includes('title-noun'));
});

test('title rules apply to jobs only', () => {
  assert.ok(!ruleIds('# When something goes wrong\n\n## Cannot divide by zero\n\nTap **AC**.\n', 'en', 'trouble').includes('title-noun'));
});

test('fr cliquez is banned', () => {
  assert.ok(ruleIds(jobFr('Effacer un calcul', 'Cliquez ensuite sur la touche.'), 'fr').includes('banned-word'));
});

test('fr "on" is banned but "bonjour" is not', () => {
  assert.ok(ruleIds(jobFr('Effacer un calcul', 'On efface tout le calcul.'), 'fr').includes('banned-word'));
  assert.ok(ruleIds(jobFr('Effacer un calcul', 'Si l’on se trompe, recommencez.'), 'fr').includes('banned-word'));
  assert.ok(!ruleIds(jobFr('Effacer un calcul', 'Bonjour, voici la touche.'), 'fr').includes('banned-word'));
});

test('en "simply" is banned', () => {
  assert.ok(ruleIds(jobEn('Clear a sum', 'Simply start again.')).includes('banned-word'));
});

test('a label in bold is never a banned word', () => {
  assert.ok(!ruleIds(jobFr('Effacer un calcul', 'Touchez **On** pour allumer.'), 'fr').includes('banned-word'));
});

test('a 21-word sentence is an error, a 16-word step is a warning', () => {
  const long = rules(jobEn('Add two numbers', `${words(20)} end.`));
  assert.ok(long.some((p) => p.rule === 'sentence-length' && p.level === 'error' && p.line === 3));
  const step = rules(`# Add two numbers\n\nFor a sale.\n\n1. ${words(15)} end.\n`);
  assert.ok(step.some((p) => p.rule === 'step-length' && p.level === 'warning' && p.line === 5));
  assert.ok(!step.some((p) => p.rule === 'sentence-length'));
});

test('lengths ignore bold labels and result lines', () => {
  const md = `# Add two numbers\n\nFor a sale.\n\n1. Tap **${words(30)}** now.\n   → ${words(30)}.\n`;
  assert.deepEqual(rules(md).filter((p) => p.rule.endsWith('-length')), []);
});

test('fixTypography adds the narrow no-break space', () => {
  assert.equal(fixTypography('Résultat : 4 !', 'fr'), 'Résultat : 4 !');
  assert.equal(fixTypography('Le bouton « Effacer » ; ensuite ?', 'fr'), 'Le bouton « Effacer » ; ensuite ?');
  assert.equal(fixTypography('Résultat : 4 !', 'en'), 'Résultat : 4 !');
});

test('fixTypography leaves labels, pictures, links and times alone', () => {
  const md = 'Touchez **Total:** à 12:53 ![Le clavier](shot:first-sum-1) [aide](https://example.com/?a=1).';
  assert.equal(fixTypography(md, 'fr'), md);
  assert.equal(fixTypography('C\'est l\'heure.', 'fr'), 'C’est l’heure.');
});

test('alert markers are not French punctuation', () => {
  assert.equal(fixTypography('> [!TIP]\n> Gardez le ticket.', 'fr'), '> [!TIP]\n> Gardez le ticket.');
  assert.equal(fixTypography('> [!IF] « Erreur »', 'fr'), '> [!IF] «\u00A0Erreur\u00A0»');
});

test('fr-typography flags a plain space before a colon', () => {
  assert.ok(ruleIds(jobFr('Effacer un calcul', 'Le total : 42.'), 'fr').includes('fr-typography'));
  assert.ok(!ruleIds(jobFr('Effacer un calcul', 'Le total : 42.'), 'fr').includes('fr-typography'));
});

test('alt-missing on ![](shot:x)', () => {
  assert.ok(ruleIds(`${jobEn('Add two numbers')}\n![](shot:x)\n`).includes('alt-missing'));
});

test('job without numbered steps fails no-steps', () => {
  assert.ok(ruleIds('# Add two numbers\n\nType both numbers and the total shows.\n').includes('no-steps'));
});

test('a job needs a line before its first step', () => {
  assert.ok(ruleIds('# Add two numbers\n\n1. Tap **1**.\n').includes('no-intro'));
});

test('more than nine steps is a warning', () => {
  const steps = Array.from({ length: 10 }, (_, i) => `${i + 1}. Tap **${i}**.`).join('\n');
  const found = rules(`# Add many numbers\n\nFor a long sale.\n\n${steps}\n`).find((p) => p.rule === 'too-many-steps');
  assert.equal(found?.level, 'warning');
});

// ---- labels.mjs (Task 4) ----
const { boldLabels, checkLabels } = await import(join(skill, 'scripts', 'labels.mjs'));
function labelProblems(tweak) {
  const { dir, file } = makeManual(tweak);
  try {
    return checkLabels(loadManual(file));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('boldLabels lists every bold text, trimmed', () => {
  assert.deepEqual(boldLabels('Tap **History** then ** Equals ** and **1**.\n```\n**code**\n```'), ['History', 'Equals', '1']);
});

test('a label from the catalogue passes', () => {
  assert.deepEqual(labelProblems(({ pages }) => { pages.en['first-sum'] = `${page}\nTap **History**, then **Equals**.\n`; }), []);
});

test('a misspelt label fails with its page', () => {
  const found = labelProblems(({ pages }) => { pages.en['first-sum'] = `${page}\nTap **Histroy**.\n`; });
  assert.deepEqual(found, [{ page: 'en/first-sum.md', label: 'Histroy' }]);
});

test('labels are case-sensitive', () => {
  assert.equal(labelProblems(({ pages }) => { pages.en['first-sum'] = `${page}\nTap **history**.\n`; }).length, 1);
});

test('terms pass', () => {
  assert.deepEqual(labelProblems(({ pages }) => { pages.en['first-sum'] = `${page}\nThe **+** key adds.\n`; }), []);
});

test('a French page is checked against fr.json, not en.json', () => {
  const found = labelProblems(({ pages }) => { pages.fr['first-sum'] = `${page.replace('**1**', '**Égal**')}\nTouchez **History**.\n`; });
  assert.deepEqual(found, [{ page: 'fr/first-sum.md', label: 'History' }]);
});

test('a placeholder in the catalogue matches its filled form', () => {
  const found = labelProblems(({ cats, pages }) => {
    cats.en.history.count = '{count} calculations';
    pages.en['first-sum'] = `${page}\nThe list says **3 calculations**, not **calculations**.\n`;
  });
  assert.deepEqual(found, [{ page: 'en/first-sum.md', label: 'calculations' }]);
});

test('a value that is only a placeholder does not let any label pass', () => {
  const found = labelProblems(({ cats, pages }) => {
    cats.en.greet = '{name}';
    pages.en['first-sum'] = `${page}\nTap **Histroy**.\n`;
  });
  assert.deepEqual(found, [{ page: 'en/first-sum.md', label: 'Histroy' }]);
});

test('placeholders joined by a space or a sign do not let any label pass', () => {
  const found = labelProblems(({ cats, pages }) => {
    cats.en.amount = '{value} {currency}';
    cats.en.ratio = '{a}/{b}';
    pages.en['first-sum'] = `${page}\nRead **Totally wrong** and **this/that**.\n`;
  });
  assert.deepEqual(found.map((p) => p.label), ['Totally wrong', 'this/that']);
});

test('a no-break space matches a plain one', () => {
  assert.deepEqual(labelProblems(({ cats, pages }) => {
    cats.fr.history.total = 'Total :';
    pages.fr['first-sum'] = `${page}\nLisez **Total :**.\n`;
  }), []);
});

// ---- capture.mjs, without a browser ----
const { capture, resolvePlaywright, CaptureError } = await import(join(skill, 'scripts', 'capture.mjs'));

test('capture refuses a language that is not a code', async () => {
  const { dir, file } = makeManual(({ m }) => { m.messages['../x'] = 'messages/en.json'; });
  try {
    await assert.rejects(capture(file, { lang: '../x' }), (e) => e instanceof CaptureError && /not a language code/.test(e.message));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// A folder whose node_modules holds a stand-in Playwright of the given version.
function fakePlaywright(version) {
  const dir = mkdtempSync(join(tmpdir(), 'um-pw-'));
  const pkg = join(dir, 'node_modules', 'playwright');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{ "private": true }');
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: 'playwright', version, main: 'index.js' }));
  writeFileSync(join(pkg, 'index.js'), `exports.chromium = { version: ${JSON.stringify(version)} };`);
  return dir;
}

test("an app's Playwright older than 1.65 is passed over for the skill's own", async () => {
  const app = fakePlaywright('1.40.0');
  const cache = mkdtempSync(join(tmpdir(), 'um-cache-'));
  const own = fakePlaywright('1.65.2');
  const before = process.env.USER_MANUAL_CACHE;
  try {
    process.env.USER_MANUAL_CACHE = cache;
    await assert.rejects(resolvePlaywright(app), (e) => e instanceof CaptureError && /1\.40\.0/.test(e.message) && /1\.65/.test(e.message));
    rmSync(cache, { recursive: true, force: true });
    process.env.USER_MANUAL_CACHE = own;
    // the cache layout is <cache>/node/node_modules/playwright
    mkdirSync(join(own, 'node'));
    writeFileSync(join(own, 'node', 'package.json'), '{ "private": true }');
    const { renameSync } = await import('node:fs');
    renameSync(join(own, 'node_modules'), join(own, 'node', 'node_modules'));
    assert.equal((await resolvePlaywright(app)).chromium.version, '1.65.2');
  } finally {
    if (before === undefined) delete process.env.USER_MANUAL_CACHE;
    else process.env.USER_MANUAL_CACHE = before;
    for (const d of [app, cache, own]) rmSync(d, { recursive: true, force: true });
  }
});

// ---- assets/web.js: the web edition's one script ----
const { runInNewContext } = await import('node:vm');

// Runs web.js as a phone would after scanning the QR code for #reuse; returns whether the clip played.
function openFromQr({ reducedMotion }) {
  let played = false;
  let ready = null;
  const video = { play: () => { played = true; return Promise.resolve(); } };
  runInNewContext(readFileSync(join(skill, 'assets', 'web.js'), 'utf8'), {
    addEventListener: (name, fn) => { if (name === 'DOMContentLoaded') ready = fn; },
    location: { hash: '#reuse' },
    document: { getElementById: (id) => (id === 'reuse' ? { querySelector: () => video } : null) },
    matchMedia: (query) => ({ matches: reducedMotion && query.includes('prefers-reduced-motion: reduce') }),
  });
  ready?.();
  return played;
}

test('a clip opened from its QR code plays', () => {
  assert.equal(openFromQr({ reducedMotion: false }), true);
});

test('a clip opened from its QR code waits for a tap when the phone asks for less motion', () => {
  assert.equal(openFromQr({ reducedMotion: true }), false);
});

// ---- build.sh (Task 7) ----
const { spawnSync } = await import('node:child_process');
const buildSh = join(skill, 'scripts', 'build.sh');

test('the shell scripts parse', () => {
  for (const script of ['build.sh', 'setup.sh']) {
    const r = spawnSync('bash', ['-n', join(skill, 'scripts', script)], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${script}: ${r.stderr}`);
  }
});

test('build.sh without a manual prints its usage and exits 2', () => {
  const r = spawnSync('bash', [buildSh], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: build\.sh <manual\.json>/);
  assert.match(spawnSync('bash', [buildSh, 'x.json', '--fast'], { encoding: 'utf8' }).stderr, /unknown option: --fast/);
});

test('build.sh names the stage that failed', () => {
  const { dir, file } = makeManual(({ pages }) => { pages.en['first-sum'] = page.replace('shot:first-sum-1', 'shot:nope'); });
  try {
    const r = spawnSync('bash', [buildSh, file, '--no-capture', '--no-clips'], { encoding: 'utf8' });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /stopped at: (1\/9 setup|2\/9 manifests)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
