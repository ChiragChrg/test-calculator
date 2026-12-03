# Scientific calculator

A scientific calculator in plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

Type a full expression (for example `2sin(30)+√16`). The result is previewed while you type and shown in full when you press **=**.

## Run it

The code uses ES modules, which most browsers refuse to load from a `file://` address. Serve the folder with any static server and open the address it prints, for example:

```sh
npx serve .
# or
python -m http.server
```

In VS Code, the Live Server extension also works.

## Run the tests

Needs Node 18 or newer. There is nothing to install.

```sh
npm test
```

## Features

- `+ − × ÷`, powers `xʸ` (right-associative: `2^3^2 = 512`), `x²`, `√`, `x!`, `%`, `1/x`, `±`
- `sin cos tan` in DEG or RAD mode; `ln`, `log` (base 10)
- **2nd** switches keys to their inverses for one key press: `sin⁻¹ cos⁻¹ tan⁻¹ eˣ 10ˣ x³ ∛ ʸ√x`
- Constants `π`, `e`, and `Ans` (the last result); `EXP` for scientific notation (`1.2E5`)
- Implicit multiplication: `2π`, `3(4+1)`
- One memory slot: `MC MR M+ M−` (M+/M− use the current result)
- History, newest first: click an entry to reuse its expression
- After `=`, typing a digit starts a new expression; typing an operator continues from `Ans`
- Results are shown to 12 significant digits (`0.1+0.2` shows `0.3`). E-notation is used at 1E12 and above or below 1E−9.
- Errors: `Math error`, `Cannot divide by 0`, `Missing )`, `Syntax error`

A function typed without brackets applies to the power that follows it: `sin 30^2` means `sin(30²)`.

## Keyboard

| Key | Action |
| --- | --- |
| `0`–`9`, `.` | digits |
| `+ - * / ^ ( ) % !` | operators |
| `Enter` or `=` | evaluate |
| `Backspace` | delete (removes a whole function name such as `sin(` at once) |
| `Esc` | clear |
| `s` `c` `t` `l` `p` | sin, cos, tan, ln, π |

## Project layout

| File | Purpose |
| --- | --- |
| `index.html` | Page shell |
| `src/engine.js` | Tokenizer, parser and evaluator (no DOM code) |
| `src/format.js` | Number formatting for the display |
| `src/calculator.js` | Calculator state and key handling (no DOM code) |
| `src/ui.js` | Keypad, keyboard input and drawing |
| `src/styles.css` | Styles |
| `tests/` | Tests for the engine, formatter and calculator state |
