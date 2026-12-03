import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce, display, expression, compute, format, MAX_DIGITS } from '../src/calculator.js';

// Turn a key string into actions: "12+3=" etc. Symbols: c=clear, b=backspace, n=negate, %=percent.
function press(keys, state = initialState()) {
  for (const k of keys) {
    let action;
    if (/[0-9]/.test(k)) action = { type: 'digit', value: k };
    else if (k === '.') action = { type: 'decimal' };
    else if ('+-*/'.includes(k)) action = { type: 'operator', value: k };
    else if (k === '=') action = { type: 'equals' };
    else if (k === 'c') action = { type: 'clear' };
    else if (k === 'b') action = { type: 'backspace' };
    else if (k === 'n') action = { type: 'negate' };
    else if (k === '%') action = { type: 'percent' };
    else throw new Error(`bad key ${k}`);
    state = reduce(state, action);
  }
  return state;
}
const show = (keys) => display(press(keys));

test('starts at 0', () => {
  assert.equal(display(initialState()), '0');
  assert.equal(expression(initialState()), '');
});

test('digit entry drops leading zeros', () => {
  assert.equal(show('007'), '7');
  assert.equal(show('120'), '120');
});

test('digit entry is capped', () => {
  assert.equal(show('1'.repeat(MAX_DIGITS + 5)), '1'.repeat(MAX_DIGITS));
});

test('decimal rules', () => {
  assert.equal(show('.5'), '0.5');
  assert.equal(show('1.2.3'), '1.23');
  assert.equal(show('0.0'), '0.0');
  assert.equal(show('3+.5='), '3.5');
});

test('each operator', () => {
  assert.equal(show('7+5='), '12');
  assert.equal(show('7-9='), '-2');
  assert.equal(show('6*7='), '42');
  assert.equal(show('9/4='), '2.25');
});

test('chaining evaluates left to right', () => {
  assert.equal(show('2+3*4='), '20');
  const s = press('2+3*');
  assert.equal(display(s), '5');
  assert.equal(expression(s), '5 ×');
});

test('pressing an operator twice replaces it', () => {
  assert.equal(show('5+-2='), '3');
  assert.equal(expression(press('5+-')), '5 −');
});

test('repeated equals repeats the last operation', () => {
  assert.equal(show('2+3=='), '8');
  assert.equal(show('2+3==='), '11');
  assert.equal(show('10/2=='), '2.5');
});

test('equals with no second operand reuses the first', () => {
  assert.equal(show('5+='), '10');
});

test('equals alone does nothing', () => {
  assert.equal(show('5='), '5');
});

test('a digit after equals starts a new calculation', () => {
  const s = press('2+3=4');
  assert.equal(display(s), '4');
  assert.equal(display(press('+1=', s)), '5');
});

test('an operator after equals continues from the result', () => {
  assert.equal(show('2+3=*2='), '10');
});

test('divide by zero shows Error and the next key resets', () => {
  assert.equal(show('7/0='), 'Error');
  assert.equal(show('7/0*'), 'Error');
  assert.equal(show('7/0=5'), '5');
  assert.equal(show('7/0=+'), '0');
  assert.equal(expression(press('7/0=')), '');
});

test('backspace', () => {
  assert.equal(show('123b'), '12');
  assert.equal(show('5bb'), '0');
  assert.equal(show('1.5b'), '1.');
  assert.equal(show('5nb'), '0');
  // Does nothing on a result or right after an operator.
  assert.equal(show('2+3=b'), '5');
  assert.equal(show('12+b'), '12');
});

test('negate', () => {
  assert.equal(show('5n'), '-5');
  assert.equal(show('5nn'), '5');
  assert.equal(show('n3'), '-3');
  assert.equal(show('8-3n='), '11');
  assert.equal(show('5+n='), '0'); // 5 + (-5)
  assert.equal(show('2+3=n'), '-5');
});

test('percent', () => {
  assert.equal(show('50%'), '0.5');
  assert.equal(show('200+10%='), '220');
  assert.equal(show('200-10%='), '180');
  assert.equal(show('200*10%='), '20');
});

test('clear resets everything', () => {
  const s = press('12+3c');
  assert.deepEqual(s, initialState());
});

test('floating-point results are rounded', () => {
  assert.equal(show('.1+.2='), '0.3');
  assert.equal(show('1/3='), '0.333333333333');
  assert.equal(show('1.1*3='), '3.3');
});

test('compute and format helpers', () => {
  assert.equal(compute(1, '/', 0), null);
  assert.equal(format(null), null);
  assert.equal(format(-0), '0');
  assert.equal(format(1e25), '1e+25');
});

test('unknown actions leave the state unchanged', () => {
  const s = press('12');
  assert.equal(reduce(s, { type: 'nope' }), s);
  assert.equal(reduce(s, { type: 'operator', value: '^' }), s);
});
