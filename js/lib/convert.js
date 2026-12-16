import { ZERO, add, div, mul, sub } from './rational.js';

/**
 * Conversion through the category's base unit, done with exact fractions:
 *
 *   base  = (value + offset_from) * factor_from
 *   value = base / factor_to - offset_to
 *
 * Only temperature units have offsets; for every other unit this is a plain
 * ratio of factors.
 *
 * @typedef {import('./rational.js').Rational} Rational
 * @typedef {import('./units.js').Unit} Unit
 * @typedef {import('./units.js').Category} Category
 */

/**
 * @param {Rational} value
 * @param {Unit} unit
 */
export function toBase(value, unit) {
  return mul(unit.offset ? add(value, unit.offset) : value, unit.factor);
}

/**
 * @param {Rational} base
 * @param {Unit} unit
 */
export function fromBase(base, unit) {
  const scaled = div(base, unit.factor);
  return unit.offset ? sub(scaled, unit.offset) : scaled;
}

/**
 * @param {Rational} value
 * @param {Unit} from
 * @param {Unit} to
 */
export function convert(value, from, to) {
  if (from === to) return value;
  return fromBase(toBase(value, from), to);
}

/**
 * The value expressed in every unit of the category, in table order.
 *
 * @param {Rational} value
 * @param {Category} category
 * @param {Unit} from
 * @returns {{ unit: Unit, value: Rational }[]}
 */
export function convertAll(value, category, from) {
  const base = toBase(value, from);
  return category.units.map((unit) => ({ unit, value: unit === from ? value : fromBase(base, unit) }));
}

/**
 * The straight-line rule behind a conversion: to = from * slope + intercept.
 * The intercept is zero for everything except temperature scales.
 *
 * @param {Unit} from
 * @param {Unit} to
 * @returns {{ slope: Rational, intercept: Rational }}
 */
export function linearMap(from, to) {
  const intercept = convert(ZERO, from, to);
  const slope = div(from.factor, to.factor);
  return { slope, intercept };
}
