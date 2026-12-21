import { clampDigits } from './format.js';
import { CATEGORY_IDS, DEFAULT_MARLA, MARLA_SIZES, findUnit, getCategory } from './units.js';

/**
 * What the page remembers between visits (localStorage) and what a shared
 * link carries (the URL hash). Everything read back is validated, so a
 * stale or hand-edited value can never break the page.
 *
 * @typedef {{ from: string, to: string }} Pair
 * @typedef {{
 *   category: string,
 *   from: string,
 *   to: string,
 *   value: string,
 *   mode: 'sig' | 'dp',
 *   digits: number,
 *   group: boolean,
 *   marla: string,
 *   pairs: Record<string, Pair>,
 * }} State
 */

export const STORAGE_KEY = 'unit-converter-state';
export const MAX_VALUE_LENGTH = 80;

/** @returns {State} */
export function defaultState() {
  const length = /** @type {import('./units.js').Category} */ (getCategory('length'));
  return {
    category: 'length',
    from: length.defaults.from,
    to: length.defaults.to,
    value: '1',
    mode: 'sig',
    digits: 10,
    group: true,
    marla: DEFAULT_MARLA,
    pairs: {},
  };
}

/**
 * A custom marla must be a plain number of square feet between 100 and
 * 1000; presets are always fine.
 *
 * @param {unknown} marla
 */
export function validMarla(marla) {
  if (typeof marla !== 'string') return false;
  if (MARLA_SIZES.some((size) => size.id === marla)) return true;
  if (!/^\d{3,4}(\.\d{1,4})?$/.test(marla)) return false;
  const n = Number(marla);
  return n >= 100 && n <= 1000;
}

/**
 * @param {string} categoryId
 * @param {unknown} pair
 * @returns {Pair | null}
 */
function validPair(categoryId, pair) {
  const category = getCategory(categoryId);
  if (!category || !pair || typeof pair !== 'object') return null;
  const { from, to } = /** @type {Record<string, unknown>} */ (pair);
  if (typeof from !== 'string' || typeof to !== 'string') return null;
  if (!findUnit(category, from) || !findUnit(category, to)) return null;
  return { from, to };
}

/**
 * Turns anything (parsed JSON, a partial object, junk) into a valid state.
 *
 * @param {unknown} raw
 * @returns {State}
 */
export function normalizeState(raw) {
  const state = defaultState();
  if (!raw || typeof raw !== 'object') return state;
  const input = /** @type {Record<string, unknown>} */ (raw);

  if (input.pairs && typeof input.pairs === 'object') {
    for (const id of CATEGORY_IDS) {
      const pair = validPair(id, /** @type {Record<string, unknown>} */ (input.pairs)[id]);
      if (pair) state.pairs[id] = pair;
    }
  }

  if (typeof input.category === 'string' && CATEGORY_IDS.includes(input.category)) {
    state.category = input.category;
  }
  const category = /** @type {import('./units.js').Category} */ (getCategory(state.category));
  const pair =
    validPair(state.category, { from: input.from, to: input.to }) ?? state.pairs[state.category] ?? category.defaults;
  state.from = pair.from;
  state.to = pair.to;

  if (typeof input.value === 'string' && input.value.length <= MAX_VALUE_LENGTH) state.value = input.value;
  if (input.mode === 'sig' || input.mode === 'dp') state.mode = input.mode;
  state.digits = clampDigits(state.mode, input.digits ?? (state.mode === 'dp' ? 4 : 10));
  if (typeof input.group === 'boolean') state.group = input.group;
  if (validMarla(input.marla)) state.marla = /** @type {string} */ (input.marla);

  return state;
}

/**
 * Reads the saved state from a JSON string (null when nothing is saved).
 *
 * @param {string | null} json
 */
export function parseState(json) {
  if (!json) return defaultState();
  try {
    return normalizeState(JSON.parse(json));
  } catch {
    return defaultState();
  }
}

/**
 * Switches category, restoring the last pair used there.
 *
 * @param {State} state
 * @param {string} categoryId
 * @returns {State}
 */
export function switchCategory(state, categoryId) {
  const category = getCategory(categoryId);
  if (!category) return state;
  const pairs = { ...state.pairs, [state.category]: { from: state.from, to: state.to } };
  const pair = pairs[categoryId] ?? category.defaults;
  return { ...state, category: categoryId, from: pair.from, to: pair.to, pairs };
}

/**
 * @param {State} state
 * @returns {State}
 */
export function swapUnits(state) {
  return { ...state, from: state.to, to: state.from };
}

/**
 * The part of the state worth sharing, as a URL hash such as
 * #c=area&f=marla&t=ft2&v=10, plus &marla=225 when the marla size is not
 * the default.
 *
 * @param {State} state
 */
export function stateToHash(state) {
  const params = new URLSearchParams({ c: state.category, f: state.from, t: state.to, v: state.value });
  if (state.category === 'area' && state.marla !== DEFAULT_MARLA) params.set('marla', state.marla);
  return `#${params.toString()}`;
}

/**
 * Applies a shared link's hash on top of a state. Unknown or invalid parts
 * are ignored.
 *
 * @param {string} hash
 * @param {State} state
 * @returns {State}
 */
export function applyHash(hash, state) {
  const text = hash.replace(/^#/, '');
  if (!text) return state;
  const params = new URLSearchParams(text);
  const category = params.get('c');
  if (!category || !CATEGORY_IDS.includes(category)) return state;
  // stateToHash() leaves the default marla out, so an area link without one
  // means the default, not whatever size this visitor used last.
  const marla = params.get('marla') ?? (category === 'area' ? DEFAULT_MARLA : state.marla);
  return normalizeState({
    ...state,
    category,
    from: params.get('f'),
    to: params.get('t'),
    value: params.get('v') ?? state.value,
    marla,
  });
}
