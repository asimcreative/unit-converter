import { convert, convertAll, toBase } from './lib/convert.js';
import { affineFormula } from './lib/describe.js';
import { MAX_DIGITS, MIN_DIGITS, formatRational } from './lib/format.js';
import { ONE, ZERO, compare, mul, parseNumber, toRational } from './lib/rational.js';
import { parseQuery, searchUnits } from './lib/search.js';
import { isTextField, shortcutFor } from './lib/shortcuts.js';
import {
  STORAGE_KEY,
  applyHash,
  normalizeState,
  parseState,
  stateToHash,
  swapUnits,
  switchCategory,
  validMarla,
} from './lib/state.js';
import { MARLA_SIZES, findUnit, getCategories, getCategory } from './lib/units.js';
import { byId, copyText, createToast, debounce } from './ui/dom.js';
import { createSearchBox } from './ui/search-box.js';
import { renderTable } from './ui/table.js';
import { initTheme } from './ui/theme.js';

/** @typedef {import('./lib/state.js').State} State */
/** @typedef {import('./lib/units.js').Category} Category */
/** @typedef {import('./lib/units.js').Unit} Unit */

initTheme(/** @type {HTMLButtonElement | null} */ (document.getElementById('theme-toggle')));

const ui = {
  categories: byId('categories'),
  value: /** @type {HTMLInputElement} */ (byId('value')),
  from: /** @type {HTMLSelectElement} */ (byId('from')),
  to: /** @type {HTMLSelectElement} */ (byId('to')),
  swap: /** @type {HTMLButtonElement} */ (byId('swap')),
  result: byId('result'),
  copy: /** @type {HTMLButtonElement} */ (byId('copy')),
  problem: byId('value-problem'),
  sentence: byId('sentence'),
  formula: byId('formula'),
  marlaBox: byId('marla-box'),
  marla: /** @type {HTMLSelectElement} */ (byId('marla')),
  marlaCustomField: byId('marla-custom-field'),
  marlaCustom: /** @type {HTMLInputElement} */ (byId('marla-custom')),
  marlaDetail: byId('marla-detail'),
  note: byId('category-note'),
  noteText: byId('category-note-text'),
  mode: /** @type {HTMLSelectElement} */ (byId('mode')),
  digits: /** @type {HTMLInputElement} */ (byId('digits')),
  group: /** @type {HTMLInputElement} */ (byId('group')),
  share: /** @type {HTMLButtonElement} */ (byId('share')),
  allTitle: byId('all-title'),
  allSub: byId('all-sub'),
  allBody: /** @type {HTMLTableSectionElement} */ (byId('all-body')),
  searchInput: /** @type {HTMLInputElement} */ (byId('search-input')),
  searchList: /** @type {HTMLUListElement} */ (byId('search-list')),
};

const toast = createToast(byId('toast'));

/* ---------- State ---------- */

/** @returns {string | null} */
function readStorage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

const save = debounce((/** @type {State} */ state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or disabled: the converter still works for this visit.
  }
}, 300);

let state = applyHash(location.hash, parseState(readStorage()));

/** @returns {Category} */
const currentCategory = () => /** @type {Category} */ (getCategory(state.category, { marla: state.marla }));

/** @param {string} id */
const unitIn = (id) => /** @type {Unit} */ (findUnit(currentCategory(), id));

/**
 * @param {Partial<State>} patch
 * @param {{ rebuild?: boolean }} [options]
 */
function setState(patch, options = {}) {
  state = normalizeState({ ...state, ...patch });
  if (options.rebuild) buildCategoryControls();
  render();
  save(state);
}

/* ---------- Controls ---------- */

function buildCategoryTabs() {
  for (const category of getCategories()) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'category';
    input.value = category.id;
    const span = document.createElement('span');
    span.textContent = category.name;
    label.append(input, span);
    ui.categories.append(label);
  }
  ui.categories.addEventListener('change', (event) => {
    const target = /** @type {HTMLInputElement} */ (event.target);
    state = switchCategory(state, target.value);
    buildCategoryControls();
    render();
    save(state);
  });
}

/** Unit lists, marla box and note for the current category. */
function buildCategoryControls() {
  const category = currentCategory();
  for (const input of ui.categories.querySelectorAll('input')) {
    input.checked = input.value === category.id;
  }

  for (const select of [ui.from, ui.to]) {
    select.replaceChildren(
      ...category.units.map((unit) => {
        const option = document.createElement('option');
        option.value = unit.id;
        option.textContent = unit.symbol === unit.name.toLowerCase() ? unit.name : `${unit.name} (${unit.symbol})`;
        return option;
      }),
    );
  }

  ui.marlaBox.hidden = category.id !== 'area';
  ui.note.hidden = !category.note;
  ui.noteText.textContent = category.note ?? '';
  ui.allTitle.textContent = `In every ${category.name.toLowerCase()} unit`;
}

function buildMarlaSelect() {
  ui.marla.replaceChildren(
    ...MARLA_SIZES.map((size) => new Option(size.label, size.id)),
    new Option('Custom size…', 'custom'),
  );
  ui.marla.addEventListener('change', () => {
    if (ui.marla.value === 'custom') {
      ui.marlaCustomField.hidden = false;
      ui.marlaCustom.focus();
      if (validMarla(ui.marlaCustom.value.trim())) setState({ marla: ui.marlaCustom.value.trim() }, { rebuild: true });
      else renderMarla();
      return;
    }
    setState({ marla: ui.marla.value }, { rebuild: true });
  });
  ui.marlaCustom.addEventListener('input', () => {
    const value = ui.marlaCustom.value.trim();
    const ok = validMarla(value);
    ui.marlaCustom.setAttribute('aria-invalid', String(!ok && value !== ''));
    if (ok) setState({ marla: value }, { rebuild: true });
  });
}

function renderMarla() {
  const preset = MARLA_SIZES.find((size) => size.id === state.marla);
  const custom = ui.marla.value === 'custom' || !preset;
  ui.marla.value = custom ? 'custom' : state.marla;
  ui.marlaCustomField.hidden = !custom;
  if (!preset && document.activeElement !== ui.marlaCustom) ui.marlaCustom.value = state.marla;

  if (!custom && preset) {
    ui.marlaDetail.textContent = preset.detail;
  } else if (preset) {
    ui.marlaDetail.textContent = `Still using ${preset.sqft} sq ft until you enter a size between 100 and 1000.`;
  } else {
    const kanal = mul(toRational(state.marla), toRational(20));
    ui.marlaDetail.textContent = `Using ${state.marla} sq ft per marla, so 1 kanal is ${formatRational(kanal, { group: true }).text} sq ft.`;
  }
}

/* ---------- Rendering ---------- */

/** @param {import('./lib/rational.js').Rational} value */
const show = (value) => formatRational(value, { mode: state.mode, digits: state.digits, group: state.group });

/** @param {import('./lib/rational.js').Rational} value */
const plain = (value) => formatRational(value, { mode: state.mode, digits: state.digits, group: false }).text;

/** Holds the text the copy button copies. */
let copyValue = '';

function render() {
  const category = currentCategory();
  const from = unitIn(state.from);
  const to = unitIn(state.to);

  if (document.activeElement !== ui.value) ui.value.value = state.value;
  ui.from.value = from.id;
  ui.to.value = to.id;
  ui.mode.value = state.mode;
  ui.digits.min = String(MIN_DIGITS[state.mode]);
  ui.digits.max = String(MAX_DIGITS[state.mode]);
  if (document.activeElement !== ui.digits) ui.digits.value = String(state.digits);
  ui.group.checked = state.group;
  if (category.id === 'area') renderMarla();

  const value = parseNumber(state.value);
  const empty = state.value.trim() === '';
  ui.value.setAttribute('aria-invalid', String(!value && !empty));

  if (!value) {
    ui.problem.hidden = empty;
    ui.problem.textContent = 'Enter a number such as 12, 1.5, 1,234.5, 3/4, 1 1/2 or 2.5e6.';
    ui.result.textContent = '–';
    ui.sentence.textContent = '';
    ui.formula.textContent = '';
    copyValue = '';
    renderAll(category, from, ONE, true);
    return;
  }

  const result = convert(value, from, to);
  const formatted = show(result);
  copyValue = plain(result);

  if (category.id === 'temperature' && compare(toBase(value, from), ZERO) < 0) {
    ui.problem.hidden = false;
    ui.problem.textContent = 'This is below absolute zero (0 K), which is not physically possible.';
  } else {
    ui.problem.hidden = true;
  }

  ui.result.textContent = formatted.text;

  const sign = formatted.exact ? '=' : '≈';
  ui.sentence.replaceChildren(
    `${show(value).text} ${from.symbol} `,
    Object.assign(document.createElement('span'), { className: 'eq', textContent: sign }),
    ` ${formatted.text} ${to.symbol}`,
  );
  ui.sentence.title = formatted.exact ? 'Exact' : 'Rounded to your precision setting';

  const rule = affineFormula(from, to);
  if (rule) {
    ui.formula.textContent = rule;
  } else if (from === to) {
    ui.formula.textContent = '';
  } else {
    const forward = formatRational(convert(ONE, from, to), { digits: 12, group: state.group });
    const back = formatRational(convert(ONE, to, from), { digits: 12, group: state.group });
    ui.formula.textContent =
      `1 ${from.symbol} ${forward.exact ? '=' : '≈'} ${forward.text} ${to.symbol}` +
      ` · 1 ${to.symbol} ${back.exact ? '=' : '≈'} ${back.text} ${from.symbol}`;
  }

  renderAll(category, from, value, false);
}

/**
 * @param {Category} category
 * @param {Unit} from
 * @param {import('./lib/rational.js').Rational} value
 * @param {boolean} placeholder
 */
function renderAll(category, from, value, placeholder) {
  ui.allSub.textContent = placeholder ? '' : `for ${show(value).text} ${from.symbol}`;
  const rows = convertAll(value, category, from).map(({ unit, value: v }) => ({
    id: unit.id,
    name: unit.name,
    symbol: unit.symbol,
    text: placeholder ? '–' : show(v).text,
    copyText: placeholder ? '' : `${plain(v)}`,
  }));
  renderTable({
    body: ui.allBody,
    rows,
    fromId: state.from,
    toId: state.to,
    onPick: (unitId) => {
      setState({ to: unitId });
      ui.to.focus({ preventScroll: true });
      toast(`Converting to ${unitIn(unitId).name}`);
    },
    onCopy: (text, name) => copy(text, `Copied the value in ${name}`),
  });
}

/* ---------- Actions ---------- */

/**
 * @param {string} text
 * @param {string} message
 */
async function copy(text, message) {
  if (!text) {
    toast('Nothing to copy yet');
    return;
  }
  toast((await copyText(text)) ? message : 'Copy failed. Select the text and copy it by hand.');
}

function swap() {
  state = swapUnits(state);
  render();
  save(state);
}

ui.value.addEventListener('input', () => setState({ value: ui.value.value }));
ui.from.addEventListener('change', () => setState({ from: ui.from.value }));
ui.to.addEventListener('change', () => setState({ to: ui.to.value }));
ui.swap.addEventListener('click', swap);
ui.copy.addEventListener('click', () => copy(copyValue, 'Result copied'));
ui.mode.addEventListener('change', () => {
  const mode = ui.mode.value === 'dp' ? 'dp' : 'sig';
  setState({ mode, digits: mode === 'dp' ? 4 : 10 });
});
ui.digits.addEventListener('input', () => {
  if (ui.digits.value.trim() !== '') setState({ digits: Number(ui.digits.value) });
});
ui.digits.addEventListener('change', () => {
  ui.digits.value = String(state.digits);
});
ui.group.addEventListener('change', () => setState({ group: ui.group.checked }));
ui.share.addEventListener('click', () => {
  const url = `${location.origin}${location.pathname}${stateToHash(state)}`;
  history.replaceState(null, '', stateToHash(state));
  copy(url, 'Link copied');
});

/* ---------- Search ---------- */

/**
 * @param {Category} category
 * @param {Unit} unit
 */
function pickUnit(category, unit) {
  if (category.id === state.category) {
    if (unit.id === state.to) return;
    if (unit.id === state.from) swap();
    else setState({ to: unit.id });
    return;
  }
  state = switchCategory(state, category.id);
  const to = state.to === unit.id ? state.from : state.to;
  state = normalizeState({ ...state, from: unit.id, to });
  buildCategoryControls();
  render();
  save(state);
}

createSearchBox({
  input: ui.searchInput,
  list: ui.searchList,
  onDone: () => ui.value.focus({ preventScroll: true }),
  options: (query) => {
    const categories = getCategories({ marla: state.marla });
    /** @type {import('./ui/search-box.js').SearchOption[]} */
    const options = [];

    const parsed = parseQuery(query, categories);
    if (parsed) {
      const to =
        parsed.to ??
        (findUnit(parsed.category, parsed.category.defaults.to) === parsed.from
          ? /** @type {Unit} */ (findUnit(parsed.category, parsed.category.defaults.from))
          : /** @type {Unit} */ (findUnit(parsed.category, parsed.category.defaults.to)));
      const answer = show(convert(parsed.value, parsed.from, to));
      options.push({
        main: `${show(parsed.value).text} ${parsed.from.symbol} ${answer.exact ? '=' : '≈'} ${answer.text} ${to.symbol}`,
        sub: parsed.category.name,
        tag: 'Convert',
        run: () => {
          state = switchCategory(state, parsed.category.id);
          state = normalizeState({ ...state, value: parsed.valueText, from: parsed.from.id, to: to.id });
          buildCategoryControls();
          ui.value.value = state.value;
          render();
          save(state);
        },
      });
    }

    const { categories: categoryHits, units } = searchUnits(query, categories, 10);
    for (const { category } of categoryHits) {
      options.push({
        main: category.name,
        sub: `${category.units.length} units`,
        tag: 'Category',
        run: () => {
          state = switchCategory(state, category.id);
          buildCategoryControls();
          render();
          save(state);
        },
      });
    }
    for (const { category, unit } of units) {
      const same = category.id === state.category;
      options.push({
        main: `${unit.name} (${unit.symbol})`,
        sub: category.name,
        tag: same ? (unit.id === state.from ? 'Swap' : 'To') : 'From',
        run: () => pickUnit(category, unit),
      });
    }
    return options;
  },
});

/* ---------- Keyboard ---------- */

document.addEventListener('keydown', (event) => {
  const action = shortcutFor({
    key: event.key,
    code: event.code,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
    repeat: event.repeat,
    inField: isTextField(/** @type {HTMLElement | null} */ (document.activeElement)),
  });
  if (!action) return;
  event.preventDefault();
  if (action === 'search') {
    ui.searchInput.focus();
    ui.searchInput.select();
  } else if (action === 'swap') {
    swap();
  } else if (action === 'copy') {
    copy(copyValue, 'Result copied');
  }
});

window.addEventListener('hashchange', () => {
  state = applyHash(location.hash, state);
  ui.value.value = state.value;
  buildCategoryControls();
  render();
  save(state);
});

/* ---------- Start ---------- */

buildCategoryTabs();
buildMarlaSelect();
buildCategoryControls();
render();
