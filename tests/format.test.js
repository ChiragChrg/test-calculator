import { test } from 'node:test';
import assert from 'node:assert/strict';
import { format } from '../src/format.js';

test('hides floating-point noise', () => {
  assert.equal(format(0.1 + 0.2), '0.3');
  assert.equal(format(2 * Math.sin((30 * Math.PI) / 180) + 4), '5');
});

test('rounds to 12 significant digits', () => {
  assert.equal(format(2 * Math.PI), '6.28318530718');
  assert.equal(format(1 / 3), '0.333333333333');
  assert.equal(format(123456789012), '123456789012');
});

test('uses a real minus sign', () => {
  assert.equal(format(-5), '−5');
  assert.equal(format(-0.25), '−0.25');
  assert.equal(format(-0), '0');
});

test('switches to E-notation for very large and very small numbers', () => {
  assert.equal(format(2 ** 100), '1.2676506E30');
  assert.equal(format(1e12), '1E12');
  assert.equal(format(-1.5e20), '−1.5E20');
  assert.equal(format(1.5e-10), '1.5E−10');
});

test('small numbers above 1e-9 stay as plain decimals', () => {
  assert.equal(format(1.23e-7), '0.000000123');
  assert.equal(format(-2e-9), '−0.000000002');
});
