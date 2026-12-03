// Builds the keypad, connects clicks and keyboard input, and draws the calculator state.

import { createCalculator } from './calculator.js';

// [label, style class, action, aria-label]; null = empty cell.
const KEYS = [
  ['MC', 'mem', 'mc', 'memory clear'], ['MR', 'mem', 'mr', 'memory recall'],
  ['M+', 'mem', 'm+', 'memory add'], ['M−', 'mem', 'm-', 'memory subtract'], null, null,
  ['2nd', 'fn', '2nd', 'second functions'], ['DEG', 'fn', 'angle', 'angle mode'],
  ['(', 'fn', '(', 'open bracket'], [')', 'fn', ')', 'close bracket'], ['%', 'fn', '%', 'percent'],
  ['AC', 'clr', 'ac', 'all clear'],
  ['sin', 'fn', 'sin', 'sine'], ['cos', 'fn', 'cos', 'cosine'], ['tan', 'fn', 'tan', 'tangent'],
  ['ln', 'fn', 'ln', 'natural log'], ['log', 'fn', 'log', 'log base 10'], ['⌫', 'clr', 'bs', 'backspace'],
  ['x²', 'fn', 'sq', 'square'], ['√', 'fn', 'sqrt', 'square root'],
  ['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ['÷', 'op', '÷', 'divide'],
  ['xʸ', 'fn', 'pow', 'power'], ['x!', 'fn', '!', 'factorial'],
  ['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['×', 'op', '×', 'multiply'],
  ['π', 'fn', 'π', 'pi'], ['e', 'fn', 'e', 'Euler’s number'],
  ['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['−', 'op', '−', 'minus'],
  ['1/x', 'fn', 'inv', 'reciprocal'], ['EXP', 'fn', 'E', 'times ten to the power'], ['±', 'fn', 'neg', 'negate'],
  ['0', '', '0'], ['.', '', '.', 'decimal point'], ['+', 'op', '+', 'plus'],
  ['Ans', 'fn', 'Ans', 'previous answer'], ['=', 'eq wide', '=', 'equals'],
];

// Labels and aria-labels shown while 2nd is active.
const SECOND = {
  sin: ['sin⁻¹', 'inverse sine'], cos: ['cos⁻¹', 'inverse cosine'], tan: ['tan⁻¹', 'inverse tangent'],
  ln: ['eˣ', 'e to the power'], log: ['10ˣ', 'ten to the power'],
  sq: ['x³', 'cube'], sqrt: ['∛', 'cube root'], pow: ['ʸ√x', 'y-th root'],
};

const KEYBOARD = {
  '+': '+', '-': '−', '*': '×', '/': '÷', '^': 'pow', '(': '(', ')': ')', '.': '.', ',': '.',
  '%': '%', '!': '!', Enter: '=', '=': '=', Backspace: 'bs', Escape: 'ac',
  s: 'sin', c: 'cos', t: 'tan', l: 'ln', p: 'π',
};

const $ = (id) => document.getElementById(id);
const calc = createCalculator();
const keysEl = $('keys');
const buttons = new Map();

for (const key of KEYS) {
  if (!key) {
    keysEl.appendChild(document.createElement('span'));
    continue;
  }
  const [label, cls, action, aria] = key;
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.dataset.action = action;
  if (cls) b.className = cls;
  b.setAttribute('aria-label', aria ?? label);
  keysEl.appendChild(b);
  buttons.set(action, { el: b, label, aria: aria ?? label });
}

function render() {
  const v = calc.view();

  const exprEl = $('expr');
  exprEl.textContent = v.expr + (v.done ? ' =' : '');
  if (!v.done) {
    const caret = document.createElement('span');
    caret.className = 'caret';
    exprEl.appendChild(caret);
  }

  const resultEl = $('result');
  resultEl.className = `result ${v.result.kind === 'final' ? '' : v.result.kind}`.trim();
  resultEl.textContent = v.result.text;

  $('s-angle').textContent = v.angle.toUpperCase();
  $('s-2nd').classList.toggle('on', v.second);
  $('s-mem').classList.toggle('on', v.hasMemory);

  for (const [action, { el, label, aria }] of buttons) {
    if (SECOND[action]) {
      const [l2, a2] = SECOND[action];
      el.textContent = v.second ? l2 : label;
      el.setAttribute('aria-label', v.second ? a2 : aria);
    }
  }
  const second = buttons.get('2nd').el;
  second.classList.toggle('on', v.second);
  second.setAttribute('aria-pressed', String(v.second));
  buttons.get('angle').el.textContent = v.angle.toUpperCase();

  renderHistory(v.history);
}

function renderHistory(history) {
  const ol = $('hist');
  ol.replaceChildren();
  if (!history.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No calculations yet';
    ol.appendChild(li);
    return;
  }
  history.forEach((h, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.index = String(i);
    b.setAttribute('aria-label', `Reuse ${h.expr} equals ${h.result}`);
    const e = document.createElement('span');
    e.className = 'h-e';
    e.textContent = `${h.expr} =`;
    const r = document.createElement('span');
    r.className = 'h-r';
    r.textContent = h.result;
    b.append(e, r);
    li.appendChild(b);
    ol.appendChild(li);
  });
}

keysEl.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b) return;
  // After a mouse click, drop focus so a following Enter means "=" rather than repeating this key.
  if (event.detail > 0) b.blur();
  calc.press(b.dataset.action);
  render();
});

$('hist').addEventListener('click', (event) => {
  const b = event.target.closest('button[data-index]');
  if (!b) return;
  calc.useHistory(Number(b.dataset.index));
  render();
});

$('h-clear').addEventListener('click', () => {
  calc.clearHistory();
  render();
});

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  // Let Enter/Space activate a focused button normally (keyboard users tabbing through keys).
  if ((key === 'Enter' || key === ' ') && event.target instanceof HTMLButtonElement) return;
  const action = /^\d$/.test(key) ? key : KEYBOARD[key];
  if (!action) return;
  event.preventDefault();
  calc.press(action);
  render();
});

render();
