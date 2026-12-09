#!/usr/bin/env node
// Checks manual pages against the writing rules: a title that names the job, one short
// sentence at a time, no filler words, and French spacing done right.
// Usage: node lint.mjs <manual.json> [--fix]   (--fix corrects French spacing and apostrophes in place)
import { readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManual, pageList, LANGUAGES_WITH_RULES } from './manifest.mjs';

const MAX_SENTENCE = 20;
const MAX_STEP_SENTENCE = 15;
const MAX_STEPS = 9;
const MASK = '';

const word = (w) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${w})(?![\\p{L}\\p{N}])`, 'iu');
const BANNED = {
  en: [
    [word('simply|just'), 'delete it: the step reads the same without it'],
    [word('please'), 'give the instruction alone, in the imperative'],
    [word('click here'), 'name the thing to tap or click'],
    [word('easy|easily'), 'delete it: whether it is easy is for the reader to judge'],
    [word('above|below'), 'name the thing or the picture: pages reflow and "above" moves'],
  ],
  fr: [
    [word('on'), 'address the reader as « vous »'],
    [word('cliqu(?:ez|er|e|ant|é|ée|és|ées)'), 'say « touchez » on a phone, « choisissez » or « sélectionnez » on a computer'],
    [word('simplement'), 'delete it: the step reads the same without it'],
    [word('il suffit'), 'give the action itself, in the imperative'],
    [word('veuillez'), 'use the imperative: « Touchez », not « Veuillez toucher »'],
    [word('facile(?:s|ment)?'), 'delete it: whether it is easy is for the reader to judge'],
  ],
};
const DETERMINERS = new Set(['the', 'a', 'an', 'your', 'my', 'this', 'these', 'those', 'our', 'its', 'their', 'some']);

// Parts of a line that are not the writer's prose: code, UI labels in bold, link and picture
// targets, the "![" of a picture, alert markers like [!TIP], HTML, entities, URLs and bare web
// addresses (exemple.fr/guide?lang=fr).
const PROTECTED = /(`[^`]*`|\*\*[^*]+\*\*|\]\([^)]*\)|!\[|\[![A-Za-z]+\]|<[^>]+>|&[a-z]+;|&#\d+;|https?:\/\/\S+|[\w-]+(?:\.[\w-]+)+(?::\d+)?\/\S*)/g;
// A table's alignment row, like | :--- | ---: |, is syntax, not prose.
const TABLE_RULE = /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*(:?-{3,}:?)?\s*$/;
const mask = (line) => line.replace(PROTECTED, MASK);

function frenchSpacing(s) {
  let out = '';
  const trimEnd = () => out.replace(/[   ]+$/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'") out += '’';
    else if (';!?'.includes(c)) {
      out = trimEnd();
      const prev = out.at(-1);
      out += (prev === undefined || ';!?('.includes(prev) ? '' : ' ') + c;
    } else if (c === ':') {
      if (/\d/.test(s[i - 1] ?? '') && /\d/.test(s[i + 1] ?? '')) out += c;
      else {
        out = trimEnd();
        out += (out === '' ? '' : ' ') + c;
      }
    } else if (c === '«') {
      out += '« ';
      while (/[   ]/.test(s[i + 1] ?? '')) i++;
    } else if (c === '»') {
      out = trimEnd();
      out += (out === '' ? '' : ' ') + '»';
    } else out += c;
  }
  return out;
}

function fixLine(line) {
  const kept = [];
  const masked = line.replace(PROTECTED, (m) => {
    kept.push(m);
    return String.fromCharCode(0xe100 + kept.length - 1);
  });
  return frenchSpacing(masked).replace(/[-]/g, (ch) => kept[ch.charCodeAt(0) - 0xe100]);
}

// French spacing before « : ; ! ? », inside « », and the typographic apostrophe.
// Labels, pictures, links, code and times like 12:53 are left as they are.
export function fixTypography(markdown, lang) {
  if (lang !== 'fr') return markdown;
  let fenced = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) fenced = !fenced;
      return fenced || /^\s*```/.test(line) || TABLE_RULE.test(line) ? line : fixLine(line);
    })
    .join('\n');
}

const countWords = (text) => text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;

// Text as it is read, for counting: no pictures, no labels, no code, links as their text,
// and nothing after a "→" (the result of a step is not part of the instruction).
function readable(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`[^`]*`|\*\*[^*]+\*\*|<[^>]+>/g, MASK)
    .split('→')[0];
}

function titleProblem(title, lang) {
  const tokens = title.replace(/[*_`]/g, '').trim().split(/\s+/);
  if (lang === 'fr') {
    let first = tokens[0] ?? '';
    if (/^(se|ne)$/i.test(first)) first = tokens[1] ?? '';
    first = first.replace(/^s[’']/i, '').replace(/[^\p{L}-]/gu, '').toLowerCase();
    return /(er|ir|re|oir)$/.test(first) ? null : 'a job title starts with a verb in the infinitive, like « Réutiliser un résultat »';
  }
  if (tokens.length < 2 || DETERMINERS.has(tokens[0].toLowerCase())) {
    return 'a job title names the task with a verb, like "Use a result again"';
  }
  return null;
}

export function lintPage(markdown, { lang, kind = 'job' }) {
  const problems = [];
  const add = (line, rule, level, message) => problems.push({ line, rule, level, message });
  const lines = markdown.split('\n');
  const units = []; // { line, text, step, kind: 'para' | 'item' | 'bullet' | 'cell' }
  let title = null;
  let firstStep = null;
  let inList = false;
  let steps = 0;
  let fenced = false;
  let comment = false;
  let previousBlank = true;

  lines.forEach((raw, i) => {
    const n = i + 1;
    if (/^\s*```/.test(raw)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    if (comment || raw.includes('<!--')) {
      comment = !raw.includes('-->');
      return;
    }
    const blank = raw.trim() === '';
    const wasBlank = previousBlank;
    previousBlank = blank;
    if (blank) return;

    if (/!\[\s*\]\(/.test(raw)) add(n, 'alt-missing', 'error', 'every picture needs alt text that says what it shows');
    for (const [re, advice] of BANNED[lang] ?? []) {
      const hit = mask(raw).match(re);
      if (hit) add(n, 'banned-word', 'error', `"${hit[0]}": ${advice}`);
    }
    if (lang === 'fr' && fixTypography(raw, 'fr') !== raw) {
      add(n, 'fr-typography', 'error', 'French spacing: no-break space before « : », narrow one before « ; ! ? », inside « », and ’ for apostrophes (--fix corrects it)');
    }

    const heading = raw.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      inList = false;
      if (heading[1] === '#' && title === null) title = { line: n, text: heading[2] };
      return;
    }
    if (/^\s*→/.test(raw) || /^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(raw)) return;
    if (/^\s*\|?\s*:?-{3,}/.test(raw) && raw.includes('|')) return;

    const numbered = raw.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
    if (numbered) {
      const top = numbered[1].length < 2;
      if (top) {
        steps = Number(numbered[2]) === 1 ? 1 : steps + 1;
        if (steps === MAX_STEPS + 1) add(n, 'too-many-steps', 'warning', `more than ${MAX_STEPS} steps: split the job in two, or move a part into its own page`);
      }
      firstStep ??= n;
      inList = true;
      units.push({ line: n, text: numbered[3], step: true });
      return;
    }
    const bullet = raw.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bullet) {
      const nested = inList && bullet[1].length >= 2;
      if (!nested) inList = false;
      units.push({ line: n, text: bullet[2], step: nested });
      return;
    }
    if (raw.trimStart().startsWith('|')) {
      for (const cell of raw.split('|').slice(1, -1)) units.push({ line: n, text: cell, step: false });
      return;
    }
    const indented = /^\s{2,}/.test(raw);
    if (!indented) inList = false;
    const last = units.at(-1);
    if (!wasBlank && last) last.text += ` ${raw.trim()}`;
    else units.push({ line: n, text: raw.trim(), step: inList && indented, para: true });
  });

  for (const u of units) {
    for (const sentence of readable(u.text).split(/(?<=[.!?…])\s+/u)) {
      const count = countWords(sentence);
      if (count > MAX_SENTENCE) add(u.line, 'sentence-length', 'error', `${count} words in one sentence; keep it to ${MAX_SENTENCE} or fewer`);
      else if (u.step && count > MAX_STEP_SENTENCE) add(u.line, 'step-length', 'warning', `${count} words in one step sentence; aim for ${MAX_STEP_SENTENCE} or fewer`);
    }
  }

  if (title === null) add(1, 'no-title', 'error', 'a page starts with one "# " title');
  if (kind === 'job') {
    const problem = title && titleProblem(title.text, lang);
    if (problem) add(title.line, 'title-noun', 'error', problem);
    if (firstStep === null) add(title?.line ?? 1, 'no-steps', 'error', 'a job page lists its steps as a numbered list');
    else if (!units.some((u) => u.para && !u.step && u.line > (title?.line ?? 0) && u.line < firstStep)) {
      add(firstStep, 'no-intro', 'error', 'one line between the title and the first step says when to do this job');
    }
  }
  return problems.sort((a, b) => a.line - b.line);
}

// Run as a script, also through a linked skill folder: Node resolves the link in import.meta.url.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('usage: node lint.mjs <manual.json> [--fix]');
    process.exit(2);
  }
  const { manual: m, dir } = loadManual(file);
  let errors = 0;
  let warnings = 0;
  for (const lang of m.languages ?? []) {
    if (!LANGUAGES_WITH_RULES.includes(lang)) continue;
    for (const { chapter, id } of pageList(m)) {
      const path = join(dir, lang, `${id}.md`);
      if (!existsSync(path)) continue;
      let md = readFileSync(path, 'utf8');
      if (args.includes('--fix')) {
        const fixed = fixTypography(md, lang);
        if (fixed !== md) {
          writeFileSync(path, fixed);
          md = fixed;
          console.log(`fixed ${lang}/${id}.md`);
        }
      }
      for (const p of lintPage(md, { lang, kind: chapter.kind ?? 'job' })) {
        const line = `${lang}/${id}.md:${p.line} ${p.rule}: ${p.message}`;
        if (p.level === 'error') {
          errors++;
          console.error(`error ${line}`);
        } else {
          warnings++;
          console.warn(`warning ${line}`);
        }
      }
    }
  }
  console.log(`${errors} errors, ${warnings} warnings`);
  process.exit(errors ? 1 : 0);
}
