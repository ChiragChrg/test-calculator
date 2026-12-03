import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalculator } from '../src/calculator.js';

const pressAll = (calc, ...keys) => keys.forEach((k) => calc.press(k));

test('live preview while typing, final result after =', () => {
  const c = createCalculator();
  assert.deepEqual(c.view().result, { text: '0', kind: 'preview' });
  pressAll(c, '2', 'sin', '3', '0', ')', '+', 'sqrt', '1', '6', ')');
  assert.equal(c.view().expr, '2sin(30)+√(16)');
  assert.deepEqual(c.view().result, { text: '5', kind: 'preview' });
  c.press('=');
  assert.deepEqual(c.view().result, { text: '5', kind: 'final' });
  assert.equal(c.view().done, true);
});

test('incomplete expression shows an empty preview, error only on =', () => {
  const c = createCalculator();
  pressAll(c, '3', '×', '(', '4', '+');
  assert.equal(c.view().result.text, '');
  c.press('=');
  assert.deepEqual(c.view().result, { text: 'Missing )', kind: 'error' });
  assert.equal(c.view().history.length, 0);
  c.press(')'); // editing clears the error
  assert.equal(c.view().result.kind, 'preview');
});

test('2nd swaps to inverse functions for one key only', () => {
  const c = createCalculator();
  pressAll(c, '2nd', 'sin', '1', ')');
  assert.equal(c.view().expr, 'asin(1)');
  assert.equal(c.view().second, false);
  assert.equal(c.view().result.text, '90');
  pressAll(c, 'ac', '2nd', 'ln', '1', ')', 'ac', 'sin');
  assert.equal(c.view().expr, 'sin(');
  pressAll(c, 'ac', '2nd', 'sq');
  assert.equal(c.view().expr, '^3');
});

test('2nd and angle toggles do not consume 2nd', () => {
  const c = createCalculator();
  pressAll(c, '2nd', 'angle');
  assert.equal(c.view().second, true);
  assert.equal(c.view().angle, 'rad');
});

test('DEG/RAD changes trig results', () => {
  const c = createCalculator();
  pressAll(c, 'sin', 'π', ')');
  assert.equal(c.view().result.text, '0.0548036651488');
  c.press('angle');
  assert.equal(c.view().result.text, '0');
});

test('after =, a digit starts fresh and an operator continues from Ans', () => {
  const c = createCalculator();
  pressAll(c, '2', '+', '3', '=');
  pressAll(c, '×', '2');
  assert.equal(c.view().expr, 'Ans×2');
  c.press('=');
  assert.equal(c.view().result.text, '10');
  c.press('7');
  assert.equal(c.view().expr, '7');
  pressAll(c, '=', 'sq');
  assert.equal(c.view().expr, 'Ans^2');
});

test('backspace removes function names in one press', () => {
  const c = createCalculator();
  pressAll(c, '2', 'cos', 'bs');
  assert.equal(c.view().expr, '2');
  pressAll(c, 'Ans', 'bs', 'bs');
  assert.equal(c.view().expr, '');
  pressAll(c, '1', '=', 'bs');
  assert.equal(c.view().expr, '');
  assert.equal(c.view().done, false);
});

test('memory: M+, M−, MR, MC', () => {
  const c = createCalculator();
  assert.equal(c.view().hasMemory, false);
  pressAll(c, '5', '=', 'm+');
  assert.equal(c.view().hasMemory, true);
  pressAll(c, '8', 'm-'); // uses the current (un-evaluated) value
  pressAll(c, 'ac', '1', '+', 'mr');
  assert.equal(c.view().expr, '1+(−3)');
  assert.equal(c.view().result.text, '−2');
  c.press('mc');
  assert.equal(c.view().hasMemory, false);
});

test('M+ ignores an expression that cannot be evaluated', () => {
  const c = createCalculator();
  pressAll(c, '2', '+', 'm+');
  assert.equal(c.view().hasMemory, false);
});

test('history: newest first, reusable, clearable', () => {
  const c = createCalculator();
  pressAll(c, '1', '+', '1', '=', '2', '×', '3', '=');
  assert.deepEqual(c.view().history, [
    { expr: '2×3', result: '6' },
    { expr: '1+1', result: '2' },
  ]);
  c.useHistory(1);
  assert.equal(c.view().expr, '1+1');
  assert.equal(c.view().done, false);
  c.clearHistory();
  assert.equal(c.view().history.length, 0);
});

test('AC clears the expression but keeps memory and history', () => {
  const c = createCalculator();
  pressAll(c, '4', '=', 'm+', '9', 'ac');
  assert.equal(c.view().expr, '');
  assert.equal(c.view().hasMemory, true);
  assert.equal(c.view().history.length, 1);
});
