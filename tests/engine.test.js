import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, CalcError } from '../src/engine.js';

const close = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < eps, `expected ${expected}, got ${actual}`);

const throwsWith = (input, message, options) =>
  assert.throws(() => calculate(input, options), (err) => err instanceof CalcError && err.message === message);

test('basic arithmetic and precedence', () => {
  assert.equal(calculate('1+2×3'), 7);
  assert.equal(calculate('(1+2)×3'), 9);
  assert.equal(calculate('8÷4−1'), 1);
  assert.equal(calculate('2*3-4/2'), 4);
});

test('power is right-associative and binds tighter than unary minus', () => {
  assert.equal(calculate('2^3^2'), 512);
  assert.equal(calculate('−2^2'), -4);
  assert.equal(calculate('(−2)^2'), 4);
  assert.equal(calculate('2^−1'), 0.5);
});

test('implicit multiplication', () => {
  assert.equal(calculate('3(4+1)'), 15);
  close(calculate('2π'), 2 * Math.PI);
  assert.equal(calculate('(1+1)(2+1)'), 6);
  close(calculate('2sin(30)+√16'), 5);
});

test('scientific notation, factorial and percent', () => {
  assert.equal(calculate('1.2E5'), 120000);
  assert.equal(calculate('1.5E−3'), 0.0015);
  assert.equal(calculate('5!'), 120);
  assert.equal(calculate('0!'), 1);
  assert.equal(calculate('50%'), 0.5);
});

test('trig in degrees and radians', () => {
  close(calculate('sin(30)'), 0.5);
  assert.equal(calculate('sin(180)'), 0);
  assert.equal(calculate('cos(90)'), 0);
  close(calculate('tan(45)'), 1);
  assert.equal(calculate('sin(π)', { angle: 'rad' }), 0);
  close(calculate('asin(1)'), 90);
  close(calculate('asin(1)', { angle: 'rad' }), Math.PI / 2);
  close(calculate('atan(1)'), 45);
});

test('logs, roots and constants', () => {
  assert.equal(calculate('ln(e)'), 1);
  assert.equal(calculate('log(1000)'), 3);
  assert.equal(calculate('√16'), 4);
  assert.equal(calculate('∛(−27)'), -3);
  close(calculate('e^(2)'), Math.E ** 2);
  assert.equal(calculate('10^(3)'), 1000);
});

test('function without brackets applies to the following power', () => {
  close(calculate('sin 30^2'), Math.sin((900 * Math.PI) / 180));
  close(calculate('sin30+1'), 1.5);
});

test('Ans uses the supplied previous answer', () => {
  assert.equal(calculate('Ans×2', { ans: 21 }), 42);
  assert.equal(calculate('Ans'), 0);
});

test('math errors', () => {
  throwsWith('tan(90)', 'Math error');
  throwsWith('tan(270)', 'Math error');
  throwsWith('tan(π÷2)', 'Math error', { angle: 'rad' });
  throwsWith('ln(−1)', 'Math error');
  throwsWith('log(0)', 'Math error');
  throwsWith('asin(2)', 'Math error');
  throwsWith('acos(−1.5)', 'Math error');
  throwsWith('(−1)!', 'Math error');
  throwsWith('2.5!', 'Math error');
  throwsWith('171!', 'Math error');
  throwsWith('√(−4)', 'Math error');
  throwsWith('10^400', 'Math error');
});

test('division by zero', () => {
  throwsWith('1÷0', 'Cannot divide by 0');
  throwsWith('5/(2−2)', 'Cannot divide by 0');
});

test('syntax errors', () => {
  throwsWith('3×(4+', 'Missing )');
  throwsWith('sin(30', 'Missing )');
  throwsWith('2++', 'Syntax error');
  throwsWith('2+3)', 'Syntax error');
  throwsWith('×2', 'Syntax error');
  throwsWith('', 'Syntax error');
  throwsWith('2#3', 'Syntax error');
});
