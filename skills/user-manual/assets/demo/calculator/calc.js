// The calculator's logic, apart from its screen: the manual's steps are
// tested against it. Keys are the symbols on the keypad.

const SYMBOL = { '+': '+', '-': '−', '−': '−', '×': '×', '÷': '÷' };

/** A number as the display shows it: at most 12 significant digits, "." as the decimal point. */
export function format(value) {
  const rounded = Number(value.toPrecision(12));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

function apply(a, op, b) {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '×') return a * b;
  if (b === 0) return null; // ÷ by zero
  return a / b;
}

export function createCalculator() {
  let entry = ''; // what is being typed, or the last result when `done`
  let acc = null; // the first operand
  let op = null;
  let done = false; // the display shows a result: a digit starts a new number
  let err = null;
  const past = [];

  const value = () => (entry === '' || entry === '-' ? 0 : Number(entry));

  const finish = (expression, result) => {
    if (result === null) {
      err = 'divideByZero';
      return;
    }
    const shown = format(result);
    past.unshift({ expression, result: shown });
    entry = shown;
    acc = null;
    op = null;
    done = true;
  };

  const press = (key) => {
    if (key === 'AC') {
      entry = '';
      acc = null;
      op = null;
      done = false;
      err = null;
      return;
    }
    if (err) return; // only AC leaves an error
    if (/^[0-9]$/.test(key)) {
      if (done) {
        entry = '';
        done = false;
      }
      if (entry.replace(/[-.]/g, '').length >= 12) return;
      entry = entry === '0' ? key : entry === '-0' ? `-${key}` : entry + key;
      return;
    }
    if (key === '.') {
      if (done) {
        entry = '';
        done = false;
      }
      if (!entry.includes('.')) entry = (entry === '' || entry === '-' ? `${entry}0` : entry) + '.';
      return;
    }
    if (key === '⌫') {
      if (done) return;
      entry = entry.slice(0, -1);
      if (entry === '-') entry = '';
      return;
    }
    if (key === '±') {
      if (entry === '') entry = acc !== null && op === null ? format(-acc) : '-';
      else entry = entry.startsWith('-') ? entry.slice(1) : `-${entry}`;
      return;
    }
    if (key in SYMBOL) {
      const next = SYMBOL[key];
      if (op !== null && entry !== '') {
        const result = apply(acc, op, value());
        if (result === null) {
          err = 'divideByZero';
          return;
        }
        acc = Number(format(result));
      } else if (op === null) {
        acc = value();
      }
      op = next;
      entry = '';
      done = false;
      return;
    }
    if (key === '%') {
      const p = value();
      if (op === null) {
        entry = format(p / 100);
        return;
      }
      const expression = `${format(acc)} ${op} ${format(p)} %`;
      if (op === '+' || op === '−') entry = format((acc * p) / 100);
      else if (op === '×') finish(expression, (acc * p) / 100);
      else finish(expression, p === 0 ? null : acc / (p / 100));
      return;
    }
    if (key === '=') {
      if (op === null) return;
      const b = entry === '' ? acc : value();
      finish(`${format(acc)} ${op} ${format(b)}`, apply(acc, op, b));
    }
  };

  return {
    press,
    display: () => (entry !== '' && entry !== '-' ? entry : acc !== null ? format(acc) : entry === '-' ? '-0' : '0'),
    error: () => err,
    history: () => past.map((h) => ({ ...h })),
    reuse(index) {
      const h = past[index];
      if (!h) return;
      entry = h.result;
      acc = null;
      op = null;
      done = true;
      err = null;
    },
    pending: () => (op === null ? null : `${format(acc)} ${op}`),
  };
}
