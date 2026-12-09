#!/usr/bin/env node
// Every label a page puts in bold must be text the app really shows, in that page's language:
// a value of the app's message catalogue, or one of manual.terms. A label that drifts from
// the app ("Histroy", or last year's button name) fails here, before the manual ships.
// Usage: node labels.mjs <manual.json>
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManual, pageList } from './manifest.mjs';

const same = (s) => s.replace(/\s+/g, ' ').trim();
const PLACEHOLDER = /\{\{?\s*[\w.]+\s*\}\}?/; // {count} or {{count}}
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function boldLabels(markdown) {
  const labels = [];
  let fenced = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    else if (!fenced) for (const [, text] of line.matchAll(/\*\*([^*]+)\*\*/g)) labels.push(text.trim());
  }
  return labels;
}

// What a catalogue lets a page quote: exact values, plus a pattern for each value with a placeholder.
function vocabulary(flat, terms) {
  const exact = new Set(terms.map(same));
  const patterns = [];
  for (const value of Object.values(flat)) {
    if (typeof value !== 'string') continue;
    const text = same(value);
    exact.add(text);
    if (PLACEHOLDER.test(text)) {
      const parts = text.split(new RegExp(PLACEHOLDER, 'g'));
      // "{name}" or "{value} {currency}" would match anything: a value earns a pattern
      // only when its fixed text has words of its own.
      if ((parts.join('').match(/\p{L}/gu) ?? []).length < 2) continue;
      patterns.push(new RegExp(`^${parts.map(escape).join('.+')}$`, 'u'));
    }
  }
  return (label) => exact.has(same(label)) || patterns.some((re) => re.test(same(label)));
}

export function checkLabels({ manual: m, dir, messages }) {
  const problems = [];
  const terms = Array.isArray(m.terms) ? m.terms : [];
  for (const lang of m.languages ?? []) {
    if (!messages[lang]) continue;
    const known = vocabulary(messages[lang], terms);
    for (const { id } of pageList(m)) {
      const file = join(dir, lang, `${id}.md`);
      if (!existsSync(file)) continue;
      const page = `${lang}/${id}.md`;
      const seen = new Set();
      for (const label of boldLabels(readFileSync(file, 'utf8'))) {
        if (seen.has(label) || known(label)) continue;
        seen.add(label);
        problems.push({ page, label });
      }
    }
  }
  return problems;
}

// Run as a script, also through a linked skill folder: Node resolves the link in import.meta.url.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node labels.mjs <manual.json>');
    process.exit(2);
  }
  const problems = checkLabels(loadManual(file));
  for (const { page, label } of problems) console.error(`${page}: "${label}" is not a label in the app`);
  if (problems.length) {
    console.error('Quote the app exactly, or add the text to "terms" in manual.json when it is not a label.');
    process.exit(1);
  }
  console.log('every bold label is in the app');
}
