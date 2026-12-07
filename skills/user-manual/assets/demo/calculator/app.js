// The calculator's screen. Every word on it comes from messages/<lang>.json,
// the catalogue the manual's labels are checked against.
import { createCalculator } from './calc.js';

const lang = new URLSearchParams(location.search).get('lang') === 'fr' ? 'fr' : 'en';
const messages = await (await fetch(`messages/${lang}.json`)).json();
const t = (key) => key.split('.').reduce((o, k) => o?.[k], messages) ?? key;
const local = (s) => (lang === 'fr' ? s.replace(/\./g, ',') : s);

document.documentElement.lang = lang;
document.title = t('app.title');
for (const el of document.querySelectorAll('[data-text]')) el.textContent = t(el.dataset.text);
for (const el of document.querySelectorAll('[data-name]')) el.setAttribute('aria-label', t(el.dataset.name));
for (const button of document.querySelectorAll('[data-key]')) {
  button.textContent = t(`key.${button.dataset.id}.label`);
  button.setAttribute('aria-label', t(`key.${button.dataset.id}.name`));
  button.type = 'button';
}

const calc = createCalculator();
const display = document.querySelector('.display');
const pending = document.querySelector('.pending');
const error = document.querySelector('.error');
const sheet = document.querySelector('.sheet');
const list = document.querySelector('.sheet-list');
const empty = document.querySelector('.sheet-empty');

function render() {
  const failed = calc.error();
  error.hidden = !failed;
  error.textContent = failed ? t(`error.${failed}`) : '';
  display.hidden = Boolean(failed);
  display.textContent = local(calc.display());
  display.classList.toggle('long', calc.display().length > 9);
  pending.textContent = failed ? '' : local(calc.pending() ?? '');
}

for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('click', () => {
    calc.press(button.dataset.key);
    render();
  });
}

function openHistory() {
  const past = calc.history();
  list.replaceChildren(
    ...past.map((h, i) => {
      const item = document.createElement('li');
      const pick = document.createElement('button');
      pick.type = 'button';
      const expr = document.createElement('span');
      expr.className = 'expr';
      expr.textContent = local(h.expression);
      const res = document.createElement('span');
      res.className = 'res';
      res.textContent = `= ${local(h.result)}`;
      pick.append(expr, res);
      pick.addEventListener('click', () => {
        calc.reuse(i);
        closeHistory();
        render();
      });
      item.append(pick);
      return item;
    }),
  );
  empty.hidden = past.length > 0;
  document.querySelector('.sheet-hint').hidden = past.length === 0;
  sheet.hidden = false;
  sheet.querySelector('.sheet-close').focus();
}

function closeHistory() {
  sheet.hidden = true;
}

document.querySelector('.history-open').addEventListener('click', openHistory);
document.querySelector('.sheet-close').addEventListener('click', closeHistory);
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) closeHistory();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheet.hidden) closeHistory();
});

render();
document.body.dataset.ready = 'true';
