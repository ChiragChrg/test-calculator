// Expression engine: tokenize -> parse (recursive descent, builds a tree) -> evaluate.
// No DOM code here, so it can be tested on its own.

export class CalcError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalcError';
  }
}

const SYNTAX = 'Syntax error';
const MISSING_PAREN = 'Missing )';
const MATH = 'Math error';
const DIV_ZERO = 'Cannot divide by 0';

// Longest names first so "asin" wins over "sin".
const IDENTIFIERS = ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'ln', 'log', 'Ans', 'π', 'e', '√', '∛'];
const FUNCTIONS = new Set(['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'ln', 'log', '√', '∛']);
const OPERATOR_ALIASES = { '×': '*', '÷': '/', '−': '-', '*': '*', '/': '/', '-': '-', '+': '+', '^': '^', '(': '(', ')': ')', '!': '!', '%': '%' };
const NUMBER_RE = /^(\d+\.?\d*|\.\d+)(E[-+−]?\d+)?/;

export function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) { i++; continue; }
    const rest = input.slice(i);
    const num = rest.match(NUMBER_RE);
    if (num) {
      tokens.push({ type: 'num', value: parseFloat(num[0].replace('E', 'e').replace('−', '-')) });
      i += num[0].length;
      continue;
    }
    const id = IDENTIFIERS.find((name) => rest.startsWith(name));
    if (id) {
      tokens.push({ type: FUNCTIONS.has(id) ? 'fn' : 'const', value: id });
      i += id.length;
      continue;
    }
    if (OPERATOR_ALIASES[ch]) {
      tokens.push({ type: 'op', value: OPERATOR_ALIASES[ch] });
      i++;
      continue;
    }
    throw new CalcError(SYNTAX);
  }
  return tokens;
}

// Grammar, lowest to highest precedence:
//   expr    := term (('+' | '-') term)*
//   term    := unary (('*' | '/') unary | <implicit ×> unary)*
//   unary   := ('-' | '+') unary | power
//   power   := postfix ('^' unary)?          (right-associative; −2^2 = −4)
//   postfix := primary ('!' | '%')*
//   primary := number | constant | fn '(' expr ')' | fn unary | '(' expr ')'
export function parse(tokens) {
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const isOp = (t, ...ops) => t && t.type === 'op' && ops.includes(t.value);
  const startsOperand = (t) => t && (t.type === 'num' || t.type === 'const' || t.type === 'fn' || isOp(t, '('));

  function expr() {
    let node = term();
    while (isOp(peek(), '+', '-')) {
      const op = tokens[pos++].value;
      node = { type: 'bin', op, left: node, right: term() };
    }
    return node;
  }

  function term() {
    let node = unary();
    for (;;) {
      const t = peek();
      if (isOp(t, '*', '/')) {
        pos++;
        node = { type: 'bin', op: t.value, left: node, right: unary() };
      } else if (startsOperand(t)) {
        node = { type: 'bin', op: '*', left: node, right: unary() };
      } else {
        return node;
      }
    }
  }

  function unary() {
    const t = peek();
    if (isOp(t, '-')) { pos++; return { type: 'neg', arg: unary() }; }
    if (isOp(t, '+')) { pos++; return unary(); }
    return power();
  }

  function power() {
    const base = postfix();
    if (isOp(peek(), '^')) {
      pos++;
      return { type: 'bin', op: '^', left: base, right: unary() };
    }
    return base;
  }

  function postfix() {
    let node = primary();
    while (isOp(peek(), '!', '%')) {
      node = { type: 'post', op: tokens[pos++].value, arg: node };
    }
    return node;
  }

  function parenthesised() {
    pos++; // '('
    depth++;
    const inner = expr();
    const close = peek();
    if (!close) throw new CalcError(MISSING_PAREN);
    if (!isOp(close, ')')) throw new CalcError(SYNTAX);
    pos++;
    depth--;
    return inner;
  }

  function primary() {
    const t = peek();
    if (!t) throw new CalcError(depth > 0 ? MISSING_PAREN : SYNTAX);
    if (t.type === 'num') { pos++; return { type: 'num', value: t.value }; }
    if (t.type === 'const') { pos++; return { type: 'const', name: t.value }; }
    if (t.type === 'fn') {
      pos++;
      // Without brackets a function applies to the following power: sin 30^2 = sin(30²).
      const arg = isOp(peek(), '(') ? parenthesised() : unary();
      return { type: 'call', fn: t.value, arg };
    }
    if (isOp(t, '(')) return parenthesised();
    throw new CalcError(SYNTAX);
  }

  if (tokens.length === 0) throw new CalcError(SYNTAX);
  const tree = expr();
  if (pos < tokens.length) throw new CalcError(SYNTAX);
  return tree;
}

const EPS = 1e-12;
const clean = (x) => (Math.abs(x) < EPS ? 0 : x);

function factorial(n) {
  if (n < 0 || n > 170 || !Number.isInteger(n)) throw new CalcError(MATH);
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

export function evaluate(tree, { angle = 'deg', ans = 0 } = {}) {
  const deg = angle === 'deg';
  // Reduce degrees modulo 360 before converting, which keeps sin(180) etc. exact enough to clean to 0.
  const toRad = (x) => (deg ? ((x % 360) * Math.PI) / 180 : x);
  const fromRad = (x) => (deg ? (x * 180) / Math.PI : x);
  const inUnitRange = (x) => { if (x < -1 || x > 1) throw new CalcError(MATH); return x; };
  const positive = (x) => { if (x <= 0) throw new CalcError(MATH); return x; };

  const FN = {
    sin: (x) => clean(Math.sin(toRad(x))),
    cos: (x) => clean(Math.cos(toRad(x))),
    tan: (x) => {
      const r = toRad(x);
      if (Math.abs(Math.cos(r)) < EPS) throw new CalcError(MATH);
      return clean(Math.tan(r));
    },
    asin: (x) => fromRad(Math.asin(inUnitRange(x))),
    acos: (x) => fromRad(Math.acos(inUnitRange(x))),
    atan: (x) => fromRad(Math.atan(x)),
    ln: (x) => Math.log(positive(x)),
    log: (x) => Math.log10(positive(x)),
    '√': (x) => { if (x < 0) throw new CalcError(MATH); return Math.sqrt(x); },
    '∛': (x) => Math.cbrt(x),
  };
  const CONST = { 'π': Math.PI, e: Math.E, Ans: ans };

  function ev(node) {
    switch (node.type) {
      case 'num': return node.value;
      case 'const': return CONST[node.name];
      case 'neg': return -ev(node.arg);
      case 'call': return FN[node.fn](ev(node.arg));
      case 'post': {
        const v = ev(node.arg);
        return node.op === '%' ? v / 100 : factorial(v);
      }
      case 'bin': {
        const a = ev(node.left);
        const b = ev(node.right);
        switch (node.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': if (b === 0) throw new CalcError(DIV_ZERO); return a / b;
          case '^': {
            const r = Math.pow(a, b);
            if (Number.isNaN(r)) throw new CalcError(MATH);
            return r;
          }
        }
      }
    }
    throw new CalcError(SYNTAX);
  }

  const result = ev(tree);
  if (!Number.isFinite(result)) throw new CalcError(MATH);
  return result === 0 ? 0 : result; // normalise −0
}

// Convenience: evaluate a typed expression string in one call.
export function calculate(input, options) {
  return evaluate(parse(tokenize(input)), options);
}
