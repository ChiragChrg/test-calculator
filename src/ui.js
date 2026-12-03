import { initialState, reduce, display, expression } from './calculator.js';

const valueEl = document.getElementById('value');
const expressionEl = document.getElementById('expression');
const keysEl = document.querySelector('.keys');
const themeToggle = document.getElementById('theme-toggle');

let state = initialState();

function render() {
  valueEl.textContent = display(state);
  expressionEl.textContent = expression(state);
}

function dispatch(action) {
  state = reduce(state, action);
  render();
}

// Buttons: each carries data-action and, for digits/operators, data-value.
keysEl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const action = { type: button.dataset.action };
  if (button.dataset.value) action.value = button.dataset.value;
  dispatch(action);
});

// Keyboard.
const KEY_ACTIONS = {
  '.': { type: 'decimal' },
  ',': { type: 'decimal' },
  '+': { type: 'operator', value: '+' },
  '-': { type: 'operator', value: '-' },
  '*': { type: 'operator', value: '*' },
  'x': { type: 'operator', value: '*' },
  '/': { type: 'operator', value: '/' },
  '=': { type: 'equals' },
  'Enter': { type: 'equals' },
  'Backspace': { type: 'backspace' },
  'Escape': { type: 'clear' },
  'Delete': { type: 'clear' },
  '%': { type: 'percent' },
};

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  let action = null;
  if (/^[0-9]$/.test(event.key)) action = { type: 'digit', value: event.key };
  else action = KEY_ACTIONS[event.key] ?? null;
  if (!action) return;
  event.preventDefault(); // e.g. stop '/' opening quick-find, Enter re-clicking a focused button
  dispatch(action);
});

// Theme: follow the system unless the user picked one; the choice is saved.
const THEME_KEY = 'calc-theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  return document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light');
}

function updateToggle() {
  const dark = currentTheme() === 'dark';
  themeToggle.textContent = dark ? '☀' : '☾';
  themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeToggle.title = themeToggle.getAttribute('aria-label');
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch {}
  updateToggle();
});

systemDark.addEventListener('change', updateToggle);

updateToggle();
render();
