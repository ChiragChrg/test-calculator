// Calculator state and key handling. No DOM code: ui.js calls press() and draws view().

import { calculate } from './engine.js';
import { format } from './format.js';

const FUNCTIONS = { sin: 'sin(', cos: 'cos(', tan: 'tan(', ln: 'ln(', log: 'log(', sqrt: '√(' };
const SECOND_FUNCTIONS = { sin: 'asin(', cos: 'acos(', tan: 'atan(', ln: 'e^(', log: '10^(', sqrt: '∛(' };
// Input that continues from Ans when typed straight after "=".
const CONTINUES_ANS = /^[+−×÷^!%]/;
// ⌫ removes these as a whole; anything else one character at a time.
const BACKSPACE_TOKEN = /(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|√\(|∛\(|Ans|.)$/u;

export function createCalculator() {
  const state = {
    expr: '',
    second: false,
    angle: 'deg',
    ans: 0,
    memory: null,
    history: [], // newest first: { expr, value }
    done: false, // just pressed "=" successfully
    error: null, // message from the last failed "="
  };

  const options = () => ({ angle: state.angle, ans: state.ans });

  function tryCalculate(expr) {
    try {
      return { value: calculate(expr, options()) };
    } catch (err) {
      return { error: err.message };
    }
  }

  function insert(text) {
    if (state.done) {
      state.expr = CONTINUES_ANS.test(text) ? 'Ans' : '';
      state.done = false;
    }
    state.expr += text;
  }

  function currentValue() {
    if (state.done) return state.ans;
    if (!state.expr) return null;
    const r = tryCalculate(state.expr);
    return r.error ? null : r.value;
  }

  function equals() {
    if (!state.expr || state.done) return;
    const r = tryCalculate(state.expr);
    if (r.error) {
      state.error = r.error;
      return;
    }
    state.ans = r.value;
    state.history.unshift({ expr: state.expr, value: r.value });
    state.done = true;
  }

  function press(action) {
    const wasSecond = state.second;
    state.error = null;

    switch (action) {
      case '2nd': state.second = !state.second; return;
      case 'angle': state.angle = state.angle === 'deg' ? 'rad' : 'deg'; return;
      case 'ac': state.expr = ''; state.done = false; break;
      case 'bs':
        if (state.done) { state.expr = ''; state.done = false; }
        else state.expr = state.expr.replace(BACKSPACE_TOKEN, '');
        break;
      case 'sq': insert(wasSecond ? '^3' : '^2'); break;
      case 'pow': insert(wasSecond ? '^(1÷' : '^'); break;
      case 'inv': insert('^(−1)'); break;
      case 'neg': insert('−'); break;
      case 'mc': state.memory = null; break;
      case 'mr':
        if (state.memory !== null) {
          const text = format(state.memory);
          insert(state.memory < 0 ? `(${text})` : text);
        }
        break;
      case 'm+':
      case 'm-': {
        const v = currentValue();
        if (v !== null) state.memory = (state.memory ?? 0) + (action === 'm+' ? v : -v);
        break;
      }
      case '=': equals(); break;
      default:
        if (FUNCTIONS[action]) insert(wasSecond ? SECOND_FUNCTIONS[action] : FUNCTIONS[action]);
        else insert(action);
    }
    state.second = false; // 2nd applies to one key only
  }

  function useHistory(index) {
    const entry = state.history[index];
    if (!entry) return;
    state.expr = entry.expr;
    state.done = false;
    state.error = null;
  }

  function clearHistory() {
    state.history = [];
  }

  // What the display should show.
  function view() {
    let result;
    if (state.error) result = { text: state.error, kind: 'error' };
    else if (state.done) result = { text: format(state.ans), kind: 'final' };
    else if (!state.expr) result = { text: '0', kind: 'preview' };
    else {
      const r = tryCalculate(state.expr);
      result = { text: r.error ? '' : format(r.value), kind: 'preview' };
    }
    return {
      expr: state.expr,
      done: state.done,
      result,
      second: state.second,
      angle: state.angle,
      hasMemory: state.memory !== null,
      history: state.history.map((h) => ({ expr: h.expr, result: format(h.value) })),
    };
  }

  return { press, useHistory, clearHistory, view, state };
}
