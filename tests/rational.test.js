import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  abs,
  add,
  compare,
  div,
  equals,
  isTerminating,
  isZero,
  mul,
  neg,
  parseDecimal,
  parseNumber,
  rational,
  sub,
  toNumber,
  toRational,
} from '../js/lib/rational.js';

/** @param {import('../js/lib/rational.js').Rational | null} r */
const show = (r) => (r === null ? null : `${r.n}/${r.d}`);

describe('rational', () => {
  it('reduces and keeps the sign on the numerator', () => {
    assert.equal(show(rational(6n, 8n)), '3/4');
    assert.equal(show(rational(3n, -9n)), '-1/3');
    assert.equal(show(rational(-4n, -2n)), '2/1');
    assert.equal(show(rational(0n, 5n)), '0/1');
  });

  it('refuses a zero denominator', () => {
    assert.throws(() => rational(1n, 0n), RangeError);
  });
});

describe('parseDecimal', () => {
  const cases = [
    ['0', '0/1'],
    ['12', '12/1'],
    ['-0.5', '-1/2'],
    ['+.25', '1/4'],
    ['3.', '3/1'],
    ['0.3048', '381/1250'],
    ['1.5e3', '1500/1'],
    ['2E-4', '1/5000'],
    ['-1.25e-2', '-1/80'],
    ['0.1', '1/10'],
  ];
  for (const [text, expected] of cases) {
    it(`reads ${text}`, () => assert.equal(show(parseDecimal(text)), expected));
  }

  it('rejects text that is not a decimal', () => {
    for (const text of ['', '.', '-', 'e5', '1e', '1..2', 'abc', '1,5', '0x10', '1e999']) {
      assert.equal(parseDecimal(text), null, text);
    }
  });
});

describe('parseNumber', () => {
  const cases = [
    ['  42  ', '42/1'],
    ['1,234,567.5', '2469135/2'],
    ['1,00,000', '100000/1'],
    ['12,34,567.5', '2469135/2'],
    ['-1,00,00,000', '-10000000/1'],
    ['1 234 567', '1234567/1'],
    ['1_000_000', '1000000/1'],
    ['−5', '-5/1'],
    ['3/4', '3/4'],
    ['1 1/2', '3/2'],
    ['-2 3/8', '-19/8'],
    ['10 / 4', '5/2'],
    ['6.02e23', '602000000000000000000000/1'],
  ];
  for (const [text, expected] of cases) {
    it(`reads ${JSON.stringify(text)}`, () => assert.equal(show(parseNumber(text)), expected));
  }

  it('rejects empty, malformed and non-string input', () => {
    for (const text of ['', '   ', '1/0', '12,34', '1,2345', '1,00,00', '123,45,678', '1,234,56,789', 'ten', '1 2 3/', '--1']) {
      assert.equal(parseNumber(text), null, text);
    }
    assert.equal(parseNumber(/** @type {any} */ (12)), null);
    assert.equal(parseNumber(/** @type {any} */ (null)), null);
  });
});

describe('toRational', () => {
  it('accepts strings, integers, bigints and rationals', () => {
    assert.equal(show(toRational('1609.344')), '201168/125');
    assert.equal(show(toRational('5/9')), '5/9');
    assert.equal(show(toRational('1e3')), '1000/1');
    assert.equal(show(toRational(12)), '12/1');
    assert.equal(show(toRational(7n)), '7/1');
    const r = rational(1n, 3n);
    assert.equal(toRational(r), r);
  });

  it('accepts decimal fractions such as 1609.344/3600', () => {
    assert.equal(show(toRational('1609.344/3600')), '1397/3125');
  });

  it('throws on bad factors so mistakes in unit tables fail loudly', () => {
    assert.throws(() => toRational('1/0'), TypeError);
    assert.throws(() => toRational('1/2/3'), TypeError);
    assert.throws(() => toRational('abc'), TypeError);
    assert.throws(() => toRational(0.1), TypeError);
  });
});

describe('arithmetic', () => {
  const third = rational(1n, 3n);
  const half = rational(1n, 2n);

  it('adds, subtracts, multiplies and divides exactly', () => {
    assert.equal(show(add(third, half)), '5/6');
    assert.equal(show(sub(third, half)), '-1/6');
    assert.equal(show(mul(third, half)), '1/6');
    assert.equal(show(div(third, half)), '2/3');
  });

  it('keeps 0.1 + 0.2 equal to 0.3', () => {
    const sum = add(toRational('0.1'), toRational('0.2'));
    assert.ok(equals(sum, toRational('0.3')));
  });

  it('refuses division by zero', () => {
    assert.throws(() => div(third, rational(0n)), RangeError);
  });

  it('negates, takes absolute values and compares', () => {
    assert.equal(show(neg(third)), '-1/3');
    assert.equal(show(abs(neg(third))), '1/3');
    assert.equal(compare(third, half), -1);
    assert.equal(compare(half, third), 1);
    assert.equal(compare(rational(2n, 4n), half), 0);
    assert.ok(isZero(sub(half, half)));
    assert.ok(!isZero(half));
  });
});

describe('isTerminating', () => {
  it('detects finite decimal expansions', () => {
    assert.ok(isTerminating(rational(1n, 8n)));
    assert.ok(isTerminating(rational(3n, 40n)));
    assert.ok(isTerminating(rational(7n)));
    assert.ok(!isTerminating(rational(1n, 3n)));
    assert.ok(!isTerminating(rational(5n, 18n)));
  });
});

describe('toNumber', () => {
  it('returns the nearest JavaScript number', () => {
    assert.equal(toNumber(rational(1n, 4n)), 0.25);
    assert.equal(toNumber(rational(-3n, 2n)), -1.5);
    assert.ok(Math.abs(toNumber(rational(1n, 3n)) - 1 / 3) < 1e-15);
  });

  it('handles parts too large for a double', () => {
    const huge = rational(10n ** 400n + 1n, 10n ** 399n);
    assert.ok(Math.abs(toNumber(huge) - 10) < 1e-12);
  });

  it('keeps small values whose parts are too large for a double', () => {
    // Numerator fits in a double, denominator does not.
    const small = rational(10n ** 300n + 1n, 10n ** 350n);
    assert.ok(Math.abs(toNumber(small) / 1e-50 - 1) < 1e-12);
    assert.ok(Math.abs(toNumber(neg(small)) / -1e-50 - 1) < 1e-12);
    // Both parts too large.
    const tiny = rational(3n * 10n ** 400n + 1n, 10n ** 700n);
    assert.ok(Math.abs(toNumber(tiny) / 3e-300 - 1) < 1e-12);
  });

  it('handles results beyond the range of a double', () => {
    assert.equal(toNumber(rational(1n, 10n ** 400n)), 0);
    assert.equal(toNumber(rational(10n ** 400n)), Infinity);
    assert.equal(toNumber(rational(-(10n ** 400n))), -Infinity);
  });
});
