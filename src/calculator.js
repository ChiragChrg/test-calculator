// Pure calculator logic. No DOM access here, so it can be unit-tested in Node.
//
// Evaluation is "immediate execution", like a pocket calculator:
// 2 + 3 × 4 = 20 (each operator applies as soon as the next one is pressed).

export const MAX_DIGITS = 16;
const PRECISION = 12;

export const OPERATOR_SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

export function initialState() {
  return {
    current: '0', // text of the number being shown / typed
    previous: null, // left operand (number) while an operator is pending
    operator: null, // pending operator: '+', '-', '*', '/'
    waiting: false, // true right after an operator: next digit starts a new number
    lastOperator: null, // remembered for repeated '='
    lastOperand: null,
    justEvaluated: false, // true right after '=': next digit starts over
    error: false,
  };
}

/** Apply a binary operator. Returns null when the result is undefined (÷ 0). */
export function compute(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? null : a / b;
    default: throw new Error(`Unknown operator: ${op}`);
  }
}

/** Format a number for display, rounding away floating-point noise. */
export function format(n) {
  if (n === null || !Number.isFinite(n)) return null;
  const rounded = Number(n.toPrecision(PRECISION));
  if (Object.is(rounded, -0) || rounded === 0) return '0';
  return String(rounded);
}

function errorState() {
  return { ...initialState(), error: true };
}

function digitCount(text) {
  return text.replace(/[-.]/g, '').length;
}

function startsNewNumber(state) {
  return state.waiting || state.justEvaluated;
}

function enterDigit(state, d) {
  if (state.justEvaluated) {
    return { ...initialState(), current: d };
  }
  if (state.waiting) {
    return { ...state, current: d, waiting: false };
  }
  const { current } = state;
  if (current === '0') return { ...state, current: d };
  if (current === '-0') return { ...state, current: `-${d}` };
  if (digitCount(current) >= MAX_DIGITS) return state;
  return { ...state, current: current + d };
}

function enterDecimal(state) {
  if (state.justEvaluated) return { ...initialState(), current: '0.' };
  if (state.waiting) return { ...state, current: '0.', waiting: false };
  if (state.current.includes('.')) return state;
  return { ...state, current: `${state.current}.` };
}

function enterOperator(state, op) {
  if (!(op in OPERATOR_SYMBOLS)) return state;
  // Pressing operators back to back just replaces the pending one.
  if (state.operator && state.waiting) return { ...state, operator: op };

  let left = Number(state.current);
  if (state.operator) {
    const result = format(compute(state.previous, state.operator, left));
    if (result === null) return errorState();
    left = Number(result);
    state = { ...state, current: result };
  }
  return {
    ...state,
    previous: left,
    operator: op,
    waiting: true,
    justEvaluated: false,
  };
}

function evaluate(state) {
  let a, op, b;
  if (state.operator) {
    a = state.previous;
    op = state.operator;
    b = Number(state.current); // "5 + =" uses 5 as both operands
  } else if (state.justEvaluated && state.lastOperator) {
    a = Number(state.current);
    op = state.lastOperator;
    b = state.lastOperand;
  } else {
    return state;
  }
  const result = format(compute(a, op, b));
  if (result === null) return errorState();
  return {
    ...initialState(),
    current: result,
    lastOperator: op,
    lastOperand: b,
    justEvaluated: true,
  };
}

function backspace(state) {
  if (startsNewNumber(state)) return state;
  let next = state.current.slice(0, -1);
  if (next === '' || next === '-' || next === '-0') next = '0';
  return { ...state, current: next };
}

function negate(state) {
  const { current } = state;
  const next = current.startsWith('-') ? current.slice(1) : `-${current}`;
  if (state.waiting) {
    // "5 + ±" turns the shown 5 into the right operand -5.
    return { ...state, current: next === '-0' ? '0' : next, waiting: false };
  }
  return { ...state, current: next };
}

function percent(state) {
  const value = Number(state.current);
  // With + or − pending, x% means x percent of the left operand: 200 + 10% → 200 + 20.
  const result =
    state.operator === '+' || state.operator === '-'
      ? (state.previous * value) / 100
      : value / 100;
  return { ...state, current: format(result), waiting: false };
}

/**
 * Return the next state for an action.
 * Actions: {type:'digit', value:'0'..'9'}, {type:'decimal'}, {type:'operator', value:'+'|'-'|'*'|'/'},
 * {type:'equals'}, {type:'clear'}, {type:'backspace'}, {type:'negate'}, {type:'percent'}.
 */
export function reduce(state, action) {
  if (action.type === 'clear') return initialState();
  if (state.error) {
    // After an error the next key resets; digits and '.' also start a new number.
    const fresh = initialState();
    return action.type === 'digit' || action.type === 'decimal' ? reduce(fresh, action) : fresh;
  }
  switch (action.type) {
    case 'digit':
      return /^[0-9]$/.test(action.value) ? enterDigit(state, action.value) : state;
    case 'decimal':
      return enterDecimal(state);
    case 'operator':
      return enterOperator(state, action.value);
    case 'equals':
      return evaluate(state);
    case 'backspace':
      return backspace(state);
    case 'negate':
      return negate(state);
    case 'percent':
      return percent(state);
    default:
      return state;
  }
}

/** Main display text. */
export function display(state) {
  return state.error ? 'Error' : state.current;
}

/** Small line above the display, e.g. "12 ×". */
export function expression(state) {
  if (state.error || state.operator === null) return '';
  return `${format(state.previous)} ${OPERATOR_SYMBOLS[state.operator]}`;
}
