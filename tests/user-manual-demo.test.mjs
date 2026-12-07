// The demo calculator that user-manual's own manual is written for.
// Its behaviour is what the manual's steps promise, so it is tested here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const demo = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'user-manual', 'assets', 'demo', 'calculator');
const { createCalculator } = await import(join(demo, 'calc.js'));

const run = (keys) => {
  const c = createCalculator();
  for (const k of keys) c.press(k);
  return c;
};

test('12 + 30 = shows 42', () => {
  assert.equal(run(['1', '2', '+', '3', '0', '=']).display(), '42');
});

test('0.1 + 0.2 = shows 0.3', () => {
  assert.equal(run(['0', '.', '1', '+', '0', '.', '2', '=']).display(), '0.3');
});

test('150 × 20 % shows 30', () => {
  assert.equal(run(['1', '5', '0', '×', '2', '0', '%']).display(), '30');
});

test('8 ÷ 0 = sets error divideByZero and AC clears it', () => {
  const c = run(['8', '÷', '0', '=']);
  assert.equal(c.error(), 'divideByZero');
  c.press('AC');
  assert.equal(c.error(), null);
  assert.equal(c.display(), '0');
});

test('123 ⌫ shows 12', () => {
  assert.equal(run(['1', '2', '3', '⌫']).display(), '12');
});

test('history keeps the newest first', () => {
  const c = run(['2', '+', '2', '=', '3', '×', '3', '=']);
  assert.deepEqual(c.history()[0], { expression: '3 × 3', result: '9' });
  assert.equal(c.history().length, 2);
});

test('reuse(1) puts 4 in the display', () => {
  const c = run(['2', '+', '2', '=', '3', '×', '3', '=']);
  c.reuse(1);
  assert.equal(c.display(), '4');
});

test('en.json and fr.json have the same keys', () => {
  const keys = (lang) => {
    const flat = {};
    const walk = (o, p) => {
      for (const [k, v] of Object.entries(o)) {
        if (v && typeof v === 'object') walk(v, `${p}${k}.`);
        else flat[`${p}${k}`] = v;
      }
    };
    walk(JSON.parse(readFileSync(join(demo, 'messages', `${lang}.json`), 'utf8')), '');
    return Object.keys(flat).sort();
  };
  assert.deepEqual(keys('fr'), keys('en'));
  assert.ok(keys('en').includes('error.divideByZero'));
  assert.ok(keys('en').includes('key.equals.name'));
});
