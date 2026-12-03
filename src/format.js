// Display formatting. Rounds to 12 significant digits (hides float noise such as 0.1+0.2),
// switches to E-notation for very large or very small numbers, and uses a real minus sign.

const MINUS = '−';
const SIGNIFICANT = 12;
const E_DIGITS = 7; // digits after the point in E-notation (8 significant)

function plainDecimal(n) {
  const s = String(n);
  if (!s.includes('e')) return s;
  // String() uses exponents for |n| < 1e-6; expand them to plain decimals.
  const [mantissa, exp] = n.toExponential().split('e');
  const digits = mantissa.replace('-', '').replace('.', '');
  const sign = n < 0 ? '-' : '';
  return `${sign}0.${'0'.repeat(-Number(exp) - 1)}${digits}`;
}

export function format(n) {
  if (!Number.isFinite(n)) return 'Math error';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  let out;
  if (abs >= 1e12 || abs < 1e-9) {
    out = n
      .toExponential(E_DIGITS)
      .replace(/\.?0+e/, 'e') // drop trailing zeros in the mantissa
      .replace('e+', 'E')
      .replace('e-', 'E-');
  } else {
    const rounded = parseFloat(n.toPrecision(SIGNIFICANT));
    if (rounded === 0) return '0';
    out = plainDecimal(rounded);
  }
  return out.replace(/-/g, MINUS);
}
