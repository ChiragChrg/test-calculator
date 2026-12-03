# Basic calculator

A simple in-browser calculator written in plain HTML, CSS and JavaScript (no framework, no build step).

- Digits, decimal point, `+ − × ÷`, `=`, clear, backspace, `±` and `%`
- Pocket-calculator evaluation: `2 + 3 × 4 =` gives `20` (left to right)
- Pressing `=` again repeats the last operation (`2 + 3 = =` gives `8`)
- Dividing by zero shows `Error`; the next key resets
- Results are rounded to 12 significant digits (`0.1 + 0.2` gives `0.3`)
- Keyboard: `0-9 . + - * / Enter = Backspace Escape %`
- Light and dark mode: follows your system theme; the ☾/☀ button switches it and remembers your choice

## Run

Browsers may refuse to load ES modules from `file://`, so serve the folder:

```sh
npm start        # runs: npx serve .
```

Then open the URL it prints. Any other static file server works too.

## Test

Requires Node 18 or later. No dependencies to install.

```sh
npm test
```

## Layout

| File | Purpose |
| --- | --- |
| `src/calculator.js` | Pure calculator logic: `initialState()`, `reduce(state, action)`, `display(state)`, `expression(state)` |
| `src/ui.js` | Connects buttons, keyboard and the theme toggle to the logic, and renders the display |
| `index.html`, `style.css` | The page and its light/dark styles |
| `test/calculator.test.js` | Unit tests for the logic |
