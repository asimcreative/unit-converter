import { parseNumber } from './rational.js';

/**
 * Unit search and quick queries such as "5 kg to lb" or "1 kanal in sq ft".
 *
 * @typedef {import('./units.js').Unit} Unit
 * @typedef {import('./units.js').Category} Category
 * @typedef {{ category: Category, unit: Unit, score: number }} UnitHit
 * @typedef {{ category: Category, score: number }} CategoryHit
 */

/**
 * Folds text for matching: lower case, no accents, plain digits for ² and
 * ³, "u" for the micro sign, no degree sign, single spaces.
 *
 * @param {string} text
 */
export function normalize(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[µμ]/g, 'u')
    .replace(/°/g, '')
    .toLowerCase()
    .replace(/[\s_]+/g, ' ')
    .trim();
}

/**
 * Words a unit can be found by.
 *
 * @param {Unit} unit
 */
function terms(unit) {
  return [unit.name, unit.id, ...unit.aliases].map(normalize);
}

/**
 * Scores how well a query matches a unit. 0 means no match.
 *
 * @param {string} query raw query
 * @param {string} q normalized query
 * @param {Unit} unit
 */
function scoreUnit(query, q, unit) {
  if (unit.symbol === query.trim()) return 100;
  const symbol = normalize(unit.symbol);
  if (symbol === q) return 90;
  const words = terms(unit);
  if (words.includes(q)) return 85;
  if (symbol.startsWith(q)) return 65;
  if (words.some((w) => w.startsWith(q))) return 60;
  if (words.some((w) => w.split(/[\s()/,-]+/).some((part) => part.startsWith(q)))) return 50;
  if (q.length >= 3 && words.some((w) => w.includes(q))) return 30;
  return 0;
}

/**
 * Finds categories and units matching the query, best first.
 *
 * @param {string} query
 * @param {Category[]} categories
 * @param {number} [limit]
 * @returns {{ categories: CategoryHit[], units: UnitHit[] }}
 */
export function searchUnits(query, categories, limit = 12) {
  const q = normalize(query);
  if (!q) return { categories: [], units: [] };

  /** @type {CategoryHit[]} */
  const categoryHits = [];
  /** @type {UnitHit[]} */
  const unitHits = [];

  categories.forEach((category, categoryIndex) => {
    const names = [category.name, category.id, ...category.keywords].map(normalize);
    let categoryScore = 0;
    if (names.includes(q)) categoryScore = 80;
    else if (names.some((n) => n.startsWith(q))) categoryScore = 55;
    else if (q.length >= 3 && names.some((n) => n.includes(q))) categoryScore = 25;
    if (categoryScore) categoryHits.push({ category, score: categoryScore - categoryIndex / 100 });

    category.units.forEach((unit, unitIndex) => {
      const score = scoreUnit(query, q, unit);
      // Earlier categories and units win ties, keeping the order stable.
      if (score) unitHits.push({ category, unit, score: score - categoryIndex / 100 - unitIndex / 10000 });
    });
  });

  categoryHits.sort((a, b) => b.score - a.score);
  unitHits.sort((a, b) => b.score - a.score);

  // The same unit (for example gram) can live in two categories; show it once.
  const seen = new Set();
  const units = unitHits.filter((hit) => {
    const key = `${hit.unit.name}|${hit.unit.symbol}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { categories: categoryHits.slice(0, 3), units: units.slice(0, limit) };
}

/**
 * Units a short piece of text could mean, most likely first. Exact symbols
 * rank highest and are case-sensitive ("MB" is megabyte, "Mbit" megabit,
 * "B" byte, "b" bit); looser matches that ignore case follow, so a query
 * such as "40 c to f" can still find Celsius after the speed of light.
 *
 * @param {string} text
 * @param {Category[]} categories
 * @returns {{ category: Category, unit: Unit }[]}
 */
export function resolveUnit(text, categories) {
  const raw = text.trim();
  const q = normalize(raw);
  if (!q) return [];

  /** @type {((unit: Unit) => boolean)[]} */
  const tiers = [
    (u) => u.symbol === raw,
    (u) => u.id === raw || u.aliases.includes(raw),
    (u) => normalize(u.symbol) === q || normalize(u.id) === q,
    (u) => terms(u).includes(q),
    // Plurals and simple forms: "metres", "kgs", "sq. ft".
    (u) => terms(u).includes(q.replace(/\.(?=\s|$)/g, '').replace(/s$/, '')),
  ];

  /** @type {{ category: Category, unit: Unit }[]} */
  const found = [];
  for (const test of tiers) {
    for (const category of categories) {
      for (const unit of category.units) {
        if (test(unit) && !found.some((hit) => hit.unit === unit)) found.push({ category, unit });
      }
    }
  }
  return found;
}

const SEPARATOR = /\s+(?:to|in|into|as|=|->|=>|→)(?=\s)/gi;

/**
 * Reads a quick query: "<number> <unit> [to|in|=|-> <unit>]".
 *
 * Examples: "5 kg to lb", "1 kanal in sq ft", "98.6 F to C", "12 in in cm",
 * "1 1/2 cups to ml", "10 tola". Returns null when the text is not a query.
 *
 * @param {string} text
 * @param {Category[]} categories
 * @returns {{
 *   value: import('./rational.js').Rational,
 *   valueText: string,
 *   category: Category,
 *   from: Unit,
 *   to: Unit | null,
 * } | null}
 */
export function parseQuery(text, categories) {
  const input = String(text).trim();
  if (!/^[+\-−.\d]/.test(input)) return null;

  // Split at the last separator, so "12 in in cm" keeps the first "in".
  let left = input;
  let right = '';
  let last = null;
  for (const match of input.matchAll(SEPARATOR)) last = match;
  if (last && last.index !== undefined) {
    left = input.slice(0, last.index);
    right = input.slice(last.index + last[0].length).trim();
  }

  // The longest numeric prefix whose rest names a unit.
  const prefix = /^[+\-−]?[\d.,_  /eE+\-]*/.exec(left)?.[0] ?? '';
  for (let i = prefix.length; i > 0; i -= 1) {
    const valueText = left.slice(0, i).trim();
    const value = parseNumber(valueText);
    if (!value) continue;
    const unitText = left.slice(i).trim();
    if (!unitText) continue;
    const fromCandidates = resolveUnit(unitText, categories);
    if (!fromCandidates.length) continue;

    if (!right) {
      const { category, unit } = fromCandidates[0];
      return { value, valueText, category, from: unit, to: null };
    }

    const toCandidates = resolveUnit(right, categories);
    for (const from of fromCandidates) {
      const to = toCandidates.find((candidate) => candidate.category === from.category);
      if (to) return { value, valueText, category: from.category, from: from.unit, to: to.unit };
    }
    return null;
  }
  return null;
}
