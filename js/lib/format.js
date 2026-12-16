import { abs, compare, equals, rational } from './rational.js';

/**
 * @typedef {'sig' | 'dp'} PrecisionMode
 * @typedef {{ mode?: PrecisionMode, digits?: number, group?: boolean }} FormatOptions
 * @typedef {{ text: string, exact: boolean }} Formatted
 */

export const MIN_DIGITS = { sig: 1, dp: 0 };
export const MAX_DIGITS = { sig: 30, dp: 30 };

/** Plain notation is used for 10^-6 <= |x| < 10^21, like JavaScript. */
const SCI_LARGE = 21;
const SCI_SMALL = -7;

/** @param {bigint} n */
const digitCount = (n) => (n < 0n ? -n : n).toString().length;

/** @param {number} k */
const pow10 = (k) => 10n ** BigInt(k);

/**
 * Exponent e with 10^e <= a < 10^(e+1), for a positive rational a.
 *
 * @param {import('./rational.js').Rational} a
 */
export function decimalExponent(a) {
  const guess = digitCount(a.n) - digitCount(a.d);
  const boundary = guess >= 0 ? rational(pow10(guess)) : rational(1n, pow10(-guess));
  return compare(a, boundary) >= 0 ? guess : guess - 1;
}

/**
 * Rounds a positive rational times 10^scale to the nearest integer, halves
 * away from zero.
 *
 * @param {import('./rational.js').Rational} a
 * @param {number} scale
 */
function roundScaled(a, scale) {
  const n = scale >= 0 ? a.n * pow10(scale) : a.n;
  const d = scale >= 0 ? a.d : a.d * pow10(-scale);
  return (2n * n + d) / (2n * d);
}

/** @param {string} int */
function groupThousands(int) {
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Writes q * 10^-scale as plain decimal text without trailing zeros.
 *
 * @param {bigint} q non-negative
 * @param {number} scale
 * @param {boolean} group
 */
function plain(q, scale, group) {
  let int;
  let frac = '';
  if (scale <= 0) {
    int = (q * pow10(-scale)).toString();
  } else {
    const s = q.toString().padStart(scale + 1, '0');
    int = s.slice(0, -scale);
    frac = s.slice(-scale).replace(/0+$/, '');
  }
  if (group) int = groupThousands(int);
  return frac ? `${int}.${frac}` : int;
}

/**
 * Writes q (with `digits` significant digits) as d.ddde+X text.
 *
 * @param {bigint} q
 * @param {number} exponent
 */
function scientific(q, exponent) {
  const s = q.toString();
  const rest = s.slice(1).replace(/0+$/, '');
  return `${s[0]}${rest ? `.${rest}` : ''}e${exponent >= 0 ? '+' : ''}${exponent}`;
}

/**
 * Clamps a digit setting into the allowed range for the mode.
 *
 * @param {PrecisionMode} mode
 * @param {unknown} digits
 */
export function clampDigits(mode, digits) {
  const n = Math.round(Number(digits));
  const fallback = mode === 'dp' ? 4 : 10;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_DIGITS[mode], Math.max(MIN_DIGITS[mode], n));
}

/**
 * Formats an exact rational for people.
 *
 * - `sig` mode rounds to a number of significant digits (default 10).
 * - `dp` mode rounds to a number of decimal places.
 * - Trailing zeros are dropped; very large or very small values use
 *   scientific notation (1.5e+24) so the text stays readable.
 * - `exact` is true when no rounding happened, so the UI can show "=" or "≈".
 *
 * @param {import('./rational.js').Rational} value
 * @param {FormatOptions} [options]
 * @returns {Formatted}
 */
export function formatRational(value, options = {}) {
  const mode = options.mode === 'dp' ? 'dp' : 'sig';
  const digits = clampDigits(mode, options.digits ?? (mode === 'dp' ? 4 : 10));
  const group = options.group ?? false;

  if (value.n === 0n) return { text: '0', exact: true };

  const a = abs(value);
  const negative = value.n < 0n;
  let exponent = decimalExponent(a);

  let scale;
  let q;
  if (mode === 'dp' && exponent < SCI_LARGE) {
    scale = digits;
    q = roundScaled(a, scale);
  } else {
    const sig = mode === 'dp' ? 15 : digits;
    scale = sig - 1 - exponent;
    q = roundScaled(a, scale);
    if (q === pow10(sig)) {
      // 9.99... rounded up to the next power of ten.
      q /= 10n;
      scale -= 1;
      exponent += 1;
    }
  }

  const rounded = scale >= 0 ? rational(q, pow10(scale)) : rational(q * pow10(-scale));
  const exact = equals(rounded, a);
  const sign = negative && q !== 0n ? '-' : '';

  if (q === 0n) return { text: '0', exact };

  const useScientific =
    (mode === 'sig' && (exponent >= SCI_LARGE || exponent <= SCI_SMALL)) ||
    (mode === 'dp' && exponent >= SCI_LARGE);
  const body = useScientific ? scientific(q, exponent) : plain(q, scale, group);
  return { text: sign + body, exact };
}

/**
 * Shorthand returning only the text.
 *
 * @param {import('./rational.js').Rational} value
 * @param {FormatOptions} [options]
 */
export function formatText(value, options) {
  return formatRational(value, options).text;
}
