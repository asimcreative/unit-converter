import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clampDigits, decimalExponent, formatRational, formatText } from '../js/lib/format.js';
import { parseNumber, rational } from '../js/lib/rational.js';

/** @param {string} text */
const r = (text) => {
  const value = parseNumber(text);
  if (!value) throw new Error(`bad test value ${text}`);
  return value;
};

describe('decimalExponent', () => {
  const cases = [
    ['1', 0],
    ['9.99', 0],
    ['10', 1],
    ['0.1', -1],
    ['0.0999', -2],
    ['123456', 5],
    ['1/3', -1],
    ['100/3', 1],
  ];
  for (const [text, expected] of cases) {
    it(`${text} -> ${expected}`, () => assert.equal(decimalExponent(r(String(text))), expected));
  }
});

describe('formatRational in significant-digit mode', () => {
  const cases = [
    // value, digits, text, exact
    ['0', 10, '0', true],
    ['0.3048', 10, '0.3048', true],
    ['1/3', 10, '0.3333333333', false],
    ['2/3', 4, '0.6667', false],
    ['-2/3', 4, '-0.6667', false],
    ['123456789', 3, '123000000', false],
    ['99999', 3, '100000', false],
    ['0.000999951', 4, '0.001', false],
    ['1234.5', 10, '1234.5', true],
    ['5/18', 6, '0.277778', false],
    ['1e21', 10, '1e+21', true],
    ['1.5e24', 10, '1.5e+24', true],
    ['123456789012345678901234', 5, '1.2346e+23', false],
    ['0.000001', 10, '0.000001', true],
    ['0.0000001', 10, '1e-7', true],
    ['-2.5e-9', 10, '-2.5e-9', true],
  ];
  for (const [value, digits, text, exact] of cases) {
    it(`${value} @ ${digits} sig -> ${text}`, () => {
      assert.deepEqual(formatRational(r(String(value)), { mode: 'sig', digits: Number(digits) }), { text, exact });
    });
  }
});

describe('formatRational in decimal-places mode', () => {
  const cases = [
    ['1/3', 2, '0.33', false],
    ['2/3', 0, '1', false],
    ['2.5', 0, '3', false],
    ['-2.5', 0, '-3', false],
    ['1.005', 2, '1.01', false],
    ['1.50', 2, '1.5', true],
    ['12345.6789', 2, '12345.68', false],
    ['0.0004', 2, '0', false],
    ['-0.0004', 2, '0', false],
    ['1e25', 2, '1e+25', true],
  ];
  for (const [value, digits, text, exact] of cases) {
    it(`${value} @ ${digits} dp -> ${text}`, () => {
      assert.deepEqual(formatRational(r(String(value)), { mode: 'dp', digits: Number(digits) }), { text, exact });
    });
  }
});

describe('grouping', () => {
  it('adds thousands separators to the whole part only', () => {
    assert.equal(formatText(r('1234567.891'), { group: true }), '1,234,567.891');
    assert.equal(formatText(r('-1000'), { group: true }), '-1,000');
    assert.equal(formatText(r('999'), { group: true }), '999');
    assert.equal(formatText(r('0.12345'), { group: true }), '0.12345');
    assert.equal(formatText(r('12345.5'), { mode: 'dp', digits: 0, group: true }), '12,346');
  });

  it('is off by default', () => {
    assert.equal(formatText(r('1234567')), '1234567');
  });
});

describe('defaults and clamping', () => {
  it('uses 10 significant digits by default', () => {
    assert.equal(formatText(rational(1n, 7n)), '0.1428571429');
  });

  it('clamps digit settings into range', () => {
    assert.equal(clampDigits('sig', 0), 1);
    assert.equal(clampDigits('sig', 99), 30);
    assert.equal(clampDigits('dp', -3), 0);
    assert.equal(clampDigits('dp', 'x'), 4);
    assert.equal(clampDigits('sig', undefined), 10);
    assert.equal(clampDigits('dp', 2.6), 3);
  });

  it('can show many digits without float noise', () => {
    assert.equal(formatText(r('0.1'), { digits: 30 }), '0.1');
    assert.equal(formatText(rational(1n, 3n), { digits: 25 }), '0.3333333333333333333333333');
  });
});
