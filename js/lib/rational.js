/**
 * Exact rational numbers built on BigInt.
 *
 * Every unit factor and every value typed by the visitor is kept as a
 * fraction n / d, so "1 ft in m" is exactly 3048 / 10000 and never
 * 0.30479999999999996. Values are rounded only once, when they are shown.
 *
 * @typedef {{ n: bigint, d: bigint }} Rational  d is always > 0, n/d is reduced.
 */

/** @param {bigint} a @param {bigint} b @returns {bigint} */
function gcd(a, b) {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

/**
 * @param {bigint | number} n
 * @param {bigint | number} [d]
 * @returns {Rational}
 */
export function rational(n, d = 1n) {
  let num = BigInt(n);
  let den = BigInt(d);
  if (den === 0n) throw new RangeError('Division by zero');
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  if (g > 1n) {
    num /= g;
    den /= g;
  }
  return { n: num, d: den };
}

export const ZERO = rational(0n);
export const ONE = rational(1n);

const DECIMAL = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i;

/** Largest exponent accepted in scientific input; keeps BigInt sizes sane. */
export const MAX_EXPONENT = 400;

/**
 * Parses a decimal string ("12", "-0.5", ".25", "1.5e-3") into an exact
 * rational. Returns null when the text is not a number.
 *
 * @param {string} text
 * @returns {Rational | null}
 */
export function parseDecimal(text) {
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const [, sign, intPart, fracPart = '', expPart] = match;
  if (intPart === '' && fracPart === '') return null;
  const exp = expPart === undefined ? 0 : Number(expPart);
  if (!Number.isFinite(exp) || Math.abs(exp) > MAX_EXPONENT) return null;

  let n = BigInt((intPart || '0') + fracPart);
  if (sign === '-') n = -n;
  const shift = exp - fracPart.length;
  return shift >= 0 ? rational(n * 10n ** BigInt(shift)) : rational(n, 10n ** BigInt(-shift));
}

/**
 * Parses what a person types into the value box. Accepts:
 * - decimals and scientific notation: 12, -0.5, 1.5e3, 2E-4
 * - thousands separators and spaces: 1,234,567.8 or 1 234 567.8 or 1_000
 * - lakh and crore grouping: 12,34,567.8
 * - Unicode minus (U+2212) and a leading plus
 * - simple fractions and mixed numbers: 3/4, 1 1/2, -2 3/8
 *
 * @param {string} input
 * @returns {Rational | null}
 */
export function parseNumber(input) {
  if (typeof input !== 'string') return null;
  let text = input.trim().replace(/−/g, '-');
  if (text === '') return null;

  // Mixed number "1 1/2" or a plain fraction "3/4".
  const fraction = /^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(text);
  if (fraction) {
    const [, sign, whole = '0', top, bottom] = fraction;
    if (BigInt(bottom) === 0n) return null;
    const value = add(rational(BigInt(whole)), rational(BigInt(top), BigInt(bottom)));
    return sign === '-' ? neg(value) : value;
  }

  // Grouping: commas, underscores, spaces and thin spaces between digits.
  if (/^[+-]?(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3})(\.\d*)?(e[+-]?\d+)?$/i.test(text)) {
    text = text.replace(/,/g, '');
  }
  text = text.replace(/(\d)[_\s   ]+(?=\d)/g, '$1');
  return parseDecimal(text);
}

/**
 * Converts a value from source code (string, integer or rational) into a
 * rational. Strings may be decimals or "a/b" fractions. Used for unit
 * factors, so invalid input throws instead of returning null.
 *
 * @param {string | number | bigint | Rational} value
 * @returns {Rational}
 */
export function toRational(value) {
  if (typeof value === 'object' && value !== null && 'n' in value) return value;
  if (typeof value === 'bigint') return rational(value);
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) throw new TypeError(`Use a string for non-integer ${value}`);
    return rational(BigInt(value));
  }
  const text = String(value);
  const parts = text.split('/');
  const top = parseDecimal(parts[0].trim());
  const bottom = parts.length === 2 ? parseDecimal(parts[1].trim()) : parts.length === 1 ? ONE : null;
  if (!top || !bottom || bottom.n === 0n) throw new TypeError(`Not a number: ${value}`);
  return div(top, bottom);
}

/** @param {Rational} a @param {Rational} b */
export function add(a, b) {
  return rational(a.n * b.d + b.n * a.d, a.d * b.d);
}

/** @param {Rational} a @param {Rational} b */
export function sub(a, b) {
  return rational(a.n * b.d - b.n * a.d, a.d * b.d);
}

/** @param {Rational} a @param {Rational} b */
export function mul(a, b) {
  return rational(a.n * b.n, a.d * b.d);
}

/** @param {Rational} a @param {Rational} b */
export function div(a, b) {
  if (b.n === 0n) throw new RangeError('Division by zero');
  return rational(a.n * b.d, a.d * b.n);
}

/** @param {Rational} a */
export function neg(a) {
  return { n: -a.n, d: a.d };
}

/** @param {Rational} a */
export function abs(a) {
  return a.n < 0n ? neg(a) : a;
}

/** @param {Rational} a @param {Rational} b @returns {-1 | 0 | 1} */
export function compare(a, b) {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
}

/** @param {Rational} a @param {Rational} b */
export function equals(a, b) {
  return a.n === b.n && a.d === b.d;
}

/** @param {Rational} a */
export function isZero(a) {
  return a.n === 0n;
}

/**
 * True when the fraction has a finite decimal expansion (the reduced
 * denominator has no prime factors other than 2 and 5).
 *
 * @param {Rational} a
 */
export function isTerminating(a) {
  let d = a.d;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  return d === 1n;
}

/**
 * Nearest JavaScript number. Precise enough for charts or sorting; use the
 * formatter for anything shown to people.
 *
 * @param {Rational} a
 */
export function toNumber(a) {
  const top = Number(a.n);
  const bottom = Number(a.d);
  if (Number.isFinite(top) && Number.isFinite(bottom)) return top / bottom;
  // Very large parts: divide to about 20 significant digits, scaled by the
  // difference in length of the two parts, and let Number() place the
  // decimal point. A fixed scale would turn small values such as
  // (10^300 + 1) / 10^350, about 1e-50, into 0.
  const sign = a.n < 0n ? '-' : '';
  const n = a.n < 0n ? -a.n : a.n;
  const shift = 20 + a.d.toString().length - n.toString().length;
  const digits = shift >= 0 ? (n * 10n ** BigInt(shift)) / a.d : n / (a.d * 10n ** BigInt(-shift));
  return Number(`${sign}${digits}e${-shift}`);
}
