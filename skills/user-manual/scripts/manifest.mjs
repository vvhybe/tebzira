#!/usr/bin/env node
// Reads and checks the two files a manual is built from:
//   manual.json  what the manual says, in which languages, for whom
//   shots.json   how each picture is taken from the running app
// Usage: node manifest.mjs <manual.json>   (prints problems; exits 1 on any error)
import { readFileSync, existsSync, statSync, realpathSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LANGUAGES_WITH_RULES = ['en', 'fr'];
const KINDS = ['job', 'trouble', 'glossary'];
const ACTIONS = ['tap', 'type', 'wait', 'goto'];
const PAGE_SIZES = ['A4', 'A5', 'letter'];
const ID = /^[a-z0-9][a-z0-9-]*$/;
const COLOUR = /^#[0-9a-f]{6}$/i;
// ![alt](shot:<id>) or ![alt](clip:<id> "title"); the alt text may hold [brackets].
const REF = /!\[(?:[^[\]]|\[[^[\]]*\])*\]\((shot|clip):([^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
// A capture clock: a date and a time, like 2026-06-13T08:30:00, with an optional offset.
const CLOCK = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
// A language is a folder name in build/ and an HTML lang: a code like "fr" or "pt-BR", nothing else.
export const LANGUAGE_CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const BRAND_TYPES = { logo: ['.svg', '.png', '.jpg', '.jpeg', '.webp'], fonts: ['.ttf', '.otf', '.woff', '.woff2'] };

// The app's repository: the nearest folder holding .git, from the manual's folder up; the manual's folder without one.
export function appRoot(dir) {
  for (let at = resolve(dir); ; at = dirname(at)) {
    if (existsSync(join(at, '.git'))) return at;
    if (dirname(at) === at) return resolve(dir);
  }
}

// A logo or font file: of its kind and inside the app's repository, because the PDF reads it and
// the web edition publishes it. Returns the problem, or null.
function brandFileProblem(key, value, dir, root) {
  const at = resolve(dir, String(value));
  const inside = relative(root, at);
  if (!BRAND_TYPES[key].includes(extname(at).toLowerCase())) return `brand.${key}: ${value} must be one of ${BRAND_TYPES[key].join(', ')}`;
  if (inside.startsWith('..') || isAbsolute(inside)) return `brand.${key}: ${value} is outside the app's repository (${root})`;
  if (!existsSync(at) || !statSync(at).isFile()) return `brand.${key}: no file at ${value}`;
  return null;
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function readJson(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`${file}: cannot be read (${e.code ?? e.message})`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

// { a: { b: 'x' } } -> { 'a.b': 'x' }: catalogue keys as the manifests name them.
export function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isObject(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

export function loadManual(path) {
  const file = resolve(path);
  const dir = dirname(file);
  const manual = readJson(file);
  const messages = {};
  for (const [lang, rel] of Object.entries(isObject(manual.messages) ? manual.messages : {})) {
    const at = resolve(dir, String(rel));
    if (existsSync(at)) messages[lang] = flatten(readJson(at));
  }
  return { manual, dir, messages };
}

export function loadShots(dir) {
  return readJson(join(dir, 'shots.json'));
}

// Every page of the manual, in reading order.
export function pageList(manual) {
  const chapters = Array.isArray(manual.chapters) ? manual.chapters : [];
  return chapters.flatMap((c) => (Array.isArray(c.pages) ? c.pages.map((id) => ({ chapter: c, id })) : []));
}

export function checkManual({ manual: m, dir, messages }) {
  const errors = [];
  const warnings = [];
  for (const key of ['client', 'app_url']) if (!isText(m[key])) errors.push(`${key} is required`);
  if (m.version != null && !isText(m.version)) errors.push('version must be text, like "1.4"');
  // The app's name as staff see it: one string, or one per language when the app translates it.
  if (isObject(m.app)) {
    for (const lang of Array.isArray(m.languages) ? m.languages : []) if (!isText(m.app[lang])) errors.push(`app: no name in "${lang}"`);
  } else if (!isText(m.app)) errors.push('app is required');
  if (isText(m.app_url) && !/^https?:\/\//.test(m.app_url)) errors.push('app_url must start with http:// or https://');

  const langs = Array.isArray(m.languages) ? m.languages : [];
  if (langs.length === 0) errors.push('languages must list at least one language');
  for (const lang of langs) {
    if (typeof lang !== 'string' || !LANGUAGE_CODE.test(lang)) {
      errors.push(`"${lang}" is not a language code like "fr" or "pt-BR"`);
      continue;
    }
    if (!isObject(m.messages) || !isText(m.messages[lang])) errors.push(`language "${lang}" has no message catalogue`);
    else if (!messages[lang]) errors.push(`language "${lang}": no message catalogue at ${m.messages[lang]}`);
    if (!LANGUAGES_WITH_RULES.includes(lang)) warnings.push(`language "${lang}" has no writing rules; its pages are not linted`);
  }

  if (!['phone', 'desk'].includes(m.audience)) errors.push('audience must be "phone" or "desk"');
  if (m.page != null && !PAGE_SIZES.includes(m.page)) errors.push('page must be null, "A4", "A5" or "letter"');
  if (m.serve != null) {
    const at = resolve(dir, String(m.serve));
    if (!existsSync(at) || !statSync(at).isDirectory()) errors.push(`serve: no folder at ${m.serve}`);
  }

  const brand = isObject(m.brand) ? m.brand : {};
  for (const key of ['accent', 'ink', 'paper']) {
    if (!COLOUR.test(brand[key] ?? '')) errors.push(`brand.${key} must be a colour like "#C2410C"`);
  }
  const root = appRoot(dir);
  const named = [...(brand.logo != null ? [['logo', brand.logo]] : []), ...(Array.isArray(brand.fonts) ? brand.fonts : []).map((f) => ['fonts', f])];
  for (const [key, value] of named) {
    const problem = brandFileProblem(key, value, dir, root);
    if (problem) errors.push(problem);
  }

  const web = isObject(m.web) ? m.web : { enabled: false };
  if (web.enabled === true) {
    if (!isText(web.base)) errors.push('web.enabled needs web.base');
    else {
      if (!/^https?:\/\//.test(web.base)) errors.push('web.base must start with http:// or https://');
      if (!web.base.endsWith('/')) errors.push('web.base must end with "/"');
    }
  } else if (web.enabled !== false) errors.push('web.enabled must be true or false');

  const chapters = Array.isArray(m.chapters) ? m.chapters : [];
  if (chapters.length === 0) errors.push('chapters must list at least one chapter');
  const chapterIds = new Set();
  const pageIds = new Set();
  for (const c of chapters) {
    if (!isText(c.id) || !ID.test(c.id)) {
      errors.push(`chapter id "${c.id}" must use a-z, 0-9 and -`);
      continue;
    }
    if (chapterIds.has(c.id)) errors.push(`duplicate chapter id "${c.id}"`);
    chapterIds.add(c.id);
    if (c.kind !== undefined && !KINDS.includes(c.kind)) errors.push(`chapter ${c.id}: kind must be "job", "trouble" or "glossary"`);
    for (const lang of langs) if (!isText(c.title?.[lang])) errors.push(`chapter ${c.id}: no title in "${lang}"`);
    if (!Array.isArray(c.pages) || c.pages.length === 0) {
      errors.push(`chapter ${c.id}: pages must list at least one page`);
      continue;
    }
    for (const id of c.pages) {
      if (!isText(id) || !ID.test(id)) {
        errors.push(`chapter ${c.id}: page id "${id}" must use a-z, 0-9 and -`);
        continue;
      }
      if (pageIds.has(id)) errors.push(`page "${id}" is listed twice`);
      pageIds.add(id);
      for (const lang of langs) {
        if (!existsSync(join(dir, lang, `${id}.md`))) errors.push(`${lang}/${id}.md: page file is missing`);
      }
    }
  }
  if (chapters.length && !chapters.some((c) => c.kind === 'trouble')) {
    warnings.push('no chapter has kind "trouble": staff who meet an error have nowhere to look it up');
  }

  if (m.terms !== undefined && !(Array.isArray(m.terms) && m.terms.every(isText))) errors.push('terms must be a list of strings');
  return { errors, warnings };
}

export function checkShots(shots, { manual: m, messages }) {
  const errors = [];
  const warnings = [];
  const d = isObject(shots.device) ? shots.device : {};
  if (!(Number.isInteger(d.width) && d.width > 0 && Number.isInteger(d.height) && d.height > 0)) {
    errors.push('device needs a whole-number width and height');
  }
  if (d.scale !== undefined && !(typeof d.scale === 'number' && d.scale >= 1 && d.scale <= 4)) errors.push('device.scale must be between 1 and 4');
  else if (typeof d.scale === 'number' && d.scale < 2) warnings.push(`device.scale ${d.scale}: pictures print soft below 2; use 3 for phones`);
  if (shots.clock != null && !(typeof shots.clock === 'string' && CLOCK.test(shots.clock) && !Number.isNaN(Date.parse(shots.clock)))) {
    errors.push(`clock "${shots.clock}" must be a date and time like "2026-06-13T08:30:00"`);
  }
  if (shots.timezone !== undefined) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: shots.timezone });
    } catch {
      errors.push(`timezone "${shots.timezone}" is not a time zone like "Europe/Paris"`);
    }
  }

  const langs = (Array.isArray(m.languages) ? m.languages : []).filter((l) => messages[l]);
  const target = (where, t) => {
    if (isObject(t) && 'testId' in t) {
      if (!isText(t.testId)) errors.push(`${where}: testId must be text`);
      return;
    }
    if (!isObject(t) || !isText(t.role) || !(isText(t.name) || isText(t.text))) {
      errors.push(`${where}: a target needs {role, name}, {role, text} or {testId}`);
      return;
    }
    if (!isText(t.name) || langs.length === 0) return;
    const missing = langs.filter((l) => typeof messages[l][t.name] !== 'string');
    if (missing.length === langs.length) errors.push(`${where}: unknown message key "${t.name}"`);
    else if (missing.length) errors.push(`${where}: unknown message key "${t.name}" (${missing.join(', ')})`);
  };

  const seen = new Set();
  for (const [kind, list] of [['shot', shots.shots], ['clip', shots.clips]]) {
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      errors.push(`${kind}s must be a list`);
      continue;
    }
    for (const [i, s] of list.entries()) {
      if (!isObject(s)) {
        errors.push(`${kind} ${i + 1} must be an object with an id`);
        continue;
      }
      if (!isText(s.id) || !ID.test(s.id)) {
        errors.push(`${kind} id "${s.id}" must use a-z, 0-9 and -`);
        continue;
      }
      const where = `${kind} ${s.id}`;
      if (seen.has(s.id)) errors.push(`duplicate shot id "${s.id}"`);
      seen.add(s.id);
      if (typeof s.route !== 'string') errors.push(`${where}: route is required ("" for the start page)`);

      const steps = (list, name, label) => {
        list.forEach((a, i) => {
          const verbs = isObject(a) ? Object.keys(a).filter((k) => k !== 'frame') : [];
          if (verbs.length !== 1 || !ACTIONS.includes(verbs[0])) {
            errors.push(`${where}: ${label} ${i + 1} must be one of ${ACTIONS.join(', ')}`);
            return;
          }
          const [verb] = verbs;
          if (verb === 'tap') target(where, a.tap);
          if (verb === 'type' && typeof a.type !== 'string') errors.push(`${where}: ${label} ${i + 1} types text, given as a string`);
          if (verb === 'wait' && !(Number.isFinite(a.wait) && a.wait >= 0 && a.wait <= 10000)) errors.push(`${where}: ${label} ${i + 1} waits 0 to 10000 ms`);
          if (verb === 'goto' && typeof a.goto !== 'string') errors.push(`${where}: ${label} ${i + 1} goes to a route, given as a string`);
        });
      };
      const actions = s.actions ?? [];
      if (!Array.isArray(actions)) errors.push(`${where}: actions must be a list`);
      else steps(actions, 'actions', 'action');

      if (kind === 'clip') {
        // "before" sets the scene off camera, so the clip shows only the job (2 to 4 actions).
        if (s.before !== undefined) {
          if (!Array.isArray(s.before)) errors.push(`${where}: before must be a list`);
          else {
            steps(s.before, 'before', 'before');
            if (s.before.some((a) => isObject(a) && a.frame)) errors.push(`${where}: frame marks go in actions; before is not recorded`);
          }
        }
        // A frame is taken just before each marked action, then one more on the result:
        // 2 or 3 marks make the 3 or 4 frames the printed strip shows.
        const marks = Array.isArray(actions) ? actions.filter((a) => isObject(a) && a.frame === true).length : 0;
        if (marks < 2 || marks > 3) errors.push(`${where}: needs 2 or 3 frame marks (the result frame is added), has ${marks}`);
        continue;
      }
      if (Array.isArray(actions) && actions.some((a) => isObject(a) && a.frame)) warnings.push(`${where}: frame marks only matter in clips`);
      for (const key of ['highlight', 'mask']) {
        if (s[key] !== undefined && !Array.isArray(s[key])) errors.push(`${where}: ${key} must be a list`);
      }
      if (s.crop != null && !isObject(s.crop)) errors.push(`${where}: crop must be an object with a target`);
      const marks = new Set();
      for (const h of Array.isArray(s.highlight) ? s.highlight : []) {
        target(where, h?.target);
        if (h?.n === undefined) continue;
        if (!(Number.isInteger(h.n) && h.n > 0)) errors.push(`${where}: highlight number must be a whole number from 1`);
        else if (marks.has(h.n)) errors.push(`${where}: highlight number ${h.n} is used twice`);
        marks.add(h.n);
      }
      if (isObject(s.crop)) {
        target(where, s.crop.target);
        if (s.crop.pad !== undefined && !(Number.isFinite(s.crop.pad) && s.crop.pad >= 0)) errors.push(`${where}: crop.pad must be 0 or more`);
      }
      for (const t of Array.isArray(s.mask) ? s.mask : []) target(where, t);
    }
  }
  return { errors, warnings };
}

// The pictures a page cites: ![alt](shot:<id>) and ![alt](clip:<id>), in order.
export function pageRefs(markdown) {
  const refs = { shots: [], clips: [] };
  for (const [, kind, id] of markdown.matchAll(REF)) refs[`${kind}s`].push(id);
  return refs;
}

export function checkRefs({ manual: m, dir }, shots) {
  const errors = [];
  const ids = {
    shot: new Set((Array.isArray(shots.shots) ? shots.shots : []).filter(isObject).map((s) => s.id)),
    clip: new Set((Array.isArray(shots.clips) ? shots.clips : []).filter(isObject).map((c) => c.id)),
  };
  for (const lang of Array.isArray(m.languages) ? m.languages : []) {
    for (const { id } of pageList(m)) {
      const file = join(dir, lang, `${id}.md`);
      if (!existsSync(file)) continue;
      const refs = pageRefs(readFileSync(file, 'utf8'));
      for (const kind of ['shot', 'clip']) {
        for (const ref of refs[`${kind}s`]) {
          if (!ids[kind].has(ref)) errors.push(`${lang}/${id}.md: unknown ${kind} "${ref}"`);
        }
      }
    }
  }
  if (m.cover_shot != null && !ids.shot.has(m.cover_shot)) errors.push(`cover_shot: unknown shot "${m.cover_shot}"`);
  return errors;
}

// A target as Playwright looks it up in one language: a catalogue key becomes that language's text.
export function resolveTarget(t, flatMessages) {
  if ('testId' in t) return { testId: t.testId };
  if (isText(t.text)) return { role: t.role, name: t.text };
  const name = flatMessages[t.name];
  if (typeof name !== 'string') throw new Error(`unknown message key "${t.name}"`);
  return { role: t.role, name };
}

// Shots and clips no page shows (nor the cover): captured on every build for nothing.
export function unusedShots({ manual: m, dir }, shots) {
  const cited = new Set(m.cover_shot != null ? [`shot:${m.cover_shot}`] : []);
  for (const lang of Array.isArray(m.languages) ? m.languages : []) {
    for (const { id } of pageList(m)) {
      const file = join(dir, lang, `${id}.md`);
      if (!existsSync(file)) continue;
      const refs = pageRefs(readFileSync(file, 'utf8'));
      for (const kind of ['shot', 'clip']) for (const ref of refs[`${kind}s`]) cited.add(`${kind}:${ref}`);
    }
  }
  const warnings = [];
  for (const [kind, list] of [['shot', shots.shots], ['clip', shots.clips]]) {
    for (const s of Array.isArray(list) ? list : []) {
      if (isObject(s) && isText(s.id) && !cited.has(`${kind}:${s.id}`)) warnings.push(`${kind} "${s.id}" is in shots.json but no page shows it; it is captured on every build`);
    }
  }
  return warnings;
}

// Every check, as the build runs them before taking a single picture.
export function checkAll(path) {
  const L = loadManual(path);
  const shots = loadShots(L.dir);
  const a = checkManual(L);
  const b = checkShots(shots, L);
  return {
    L, shots,
    errors: [...a.errors, ...b.errors, ...checkRefs(L, shots)],
    warnings: [...a.warnings, ...b.warnings, ...unusedShots(L, shots)],
  };
}

// Run as a script, also through a linked skill folder: Node resolves the link in import.meta.url.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node manifest.mjs <manual.json>');
    process.exit(2);
  }
  try {
    const { L, shots, errors, warnings } = checkAll(file);
    for (const w of warnings) console.warn(`warning: ${w}`);
    for (const e of errors) console.error(`error: ${e}`);
    if (errors.length) process.exit(1);
    const pages = pageList(L.manual).length;
    console.log(`ok: ${pages} pages in ${L.manual.languages.join(', ')}; ${(shots.shots ?? []).length} shots, ${(shots.clips ?? []).length} clips`);
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exit(1);
  }
}
