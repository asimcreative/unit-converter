import { linearMap } from './convert.js';
import { formatRational } from './format.js';
import { div, isTerminating, isZero, neg } from './rational.js';

/**
 * Short text for a factor in a formula: exact decimals as they are, small
 * fractions such as 5/9 as fractions, anything else rounded.
 *
 * @param {import('./rational.js').Rational} r
 */
function nice(r) {
  if (isTerminating(r)) return formatRational(r, { digits: 20 }).text;
  if (r.d <= 1000n && (r.n < 0n ? -r.n : r.n) <= 100000n) return `${r.n}/${r.d}`;
  return formatRational(r, { digits: 10 }).text;
}

/**
 * The rule between two units, written for people:
 * "°F = °C × 1.8 + 32", "°C = (°F − 32) × 5/9", "°C = K − 273.15".
 * Returns null for plain ratios, which read better as "1 ft = 0.3048 m".
 *
 * @param {import('./units.js').Unit} from
 * @param {import('./units.js').Unit} to
 */
export function affineFormula(from, to) {
  const { slope, intercept } = linearMap(from, to);
  if (isZero(intercept)) return null;

  const x = from.symbol;
  const one = slope.n === slope.d;
  const minus = intercept.n < 0n;
  const scaled = one ? x : `${x} × ${nice(slope)}`;

  if (one || (isTerminating(slope) && isTerminating(intercept))) {
    return `${to.symbol} = ${scaled} ${minus ? '−' : '+'} ${nice(minus ? neg(intercept) : intercept)}`;
  }

  const shift = div(intercept, slope);
  if (isTerminating(shift)) {
    const negative = shift.n < 0n;
    return `${to.symbol} = (${x} ${negative ? '−' : '+'} ${nice(negative ? neg(shift) : shift)}) × ${nice(slope)}`;
  }
  return `${to.symbol} = ${scaled} ${minus ? '−' : '+'} ${nice(minus ? neg(intercept) : intercept)}`;
}
