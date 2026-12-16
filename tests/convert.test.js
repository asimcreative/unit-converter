import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convert, convertAll, fromBase, linearMap, toBase } from '../js/lib/convert.js';
import { equals, parseNumber, toRational } from '../js/lib/rational.js';
import { MARLA_SIZES, findUnit, getCategories, getCategory } from '../js/lib/units.js';

/** @param {string} text */
const r = (text) => /** @type {import('../js/lib/rational.js').Rational} */ (parseNumber(text));

/** @param {string} c @param {string} u */
const unitOf = (c, u) => {
  const found = findUnit(/** @type {any} */ (getCategory(c)), u);
  assert.ok(found, `${c}:${u}`);
  return found;
};

describe('toBase and fromBase', () => {
  it('apply factor and offset', () => {
    assert.ok(equals(toBase(r('2'), unitOf('length', 'ft')), r('0.6096')));
    assert.ok(equals(fromBase(r('0.6096'), unitOf('length', 'ft')), r('2')));
    assert.ok(equals(toBase(r('25'), unitOf('temperature', 'C')), r('298.15')));
    assert.ok(equals(fromBase(r('298.15'), unitOf('temperature', 'F')), r('77')));
  });
});

describe('convert', () => {
  it('returns the same value when both units match', () => {
    const value = r('1.5');
    const ft = unitOf('length', 'ft');
    assert.equal(convert(value, ft, ft), value);
  });

  it('round-trips exactly between every pair of units in every category', () => {
    const samples = ['0', '1', '-3.75', '1/3', '123456.789', '2.5e-7'];
    const categories = [...getCategories(), ...MARLA_SIZES.map((m) => getCategory('area', { marla: m.id }))];
    let checked = 0;
    for (const category of categories) {
      assert.ok(category);
      for (const from of category.units) {
        for (const to of category.units) {
          for (const sample of samples) {
            const value = r(sample);
            const back = convert(convert(value, from, to), to, from);
            assert.ok(equals(back, value), `${category.id}: ${sample} ${from.id} -> ${to.id} -> back`);
            checked += 1;
          }
        }
      }
    }
    assert.ok(checked > 10000, `checked ${checked} round trips`);
  });

  it('is consistent: going through a third unit gives the same answer', () => {
    for (const category of getCategories()) {
      const [a, b, c] = [category.units[0], category.units[1], category.units[category.units.length - 1]];
      const value = r('42.42');
      const direct = convert(value, a, c);
      const viaB = convert(convert(value, a, b), b, c);
      assert.ok(equals(direct, viaB), category.id);
    }
  });

  it('avoids floating-point drift', () => {
    // 0.1 ft + 0.2 ft worth of metres converts back to exactly 0.3 ft.
    const m = convert(r('0.3'), unitOf('length', 'ft'), unitOf('length', 'm'));
    assert.ok(equals(m, r('0.09144')));
    // 1 inch is exactly 2.54 cm, not 2.5399999999999996.
    assert.ok(equals(convert(r('1'), unitOf('length', 'in'), unitOf('length', 'cm')), r('2.54')));
  });
});

describe('convertAll', () => {
  it('lists the value in every unit of the category, in table order', () => {
    const category = /** @type {import('../js/lib/units.js').Category} */ (getCategory('traditional'));
    const tola = unitOf('traditional', 'tola');
    const rows = convertAll(r('1'), category, tola);
    assert.equal(rows.length, category.units.length);
    assert.deepEqual(
      rows.map((row) => row.unit.id),
      category.units.map((u) => u.id),
    );
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row.value]));
    assert.ok(equals(byId.tola, r('1')));
    assert.ok(equals(byId.masha, r('12')));
    assert.ok(equals(byId.ratti, r('96')));
    assert.ok(equals(byId.g, r('11.6638038')));
  });

  it('works for temperature offsets', () => {
    const category = /** @type {import('../js/lib/units.js').Category} */ (getCategory('temperature'));
    const rows = convertAll(r('100'), category, unitOf('temperature', 'C'));
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row.value]));
    assert.ok(equals(byId.F, r('212')));
    assert.ok(equals(byId.K, r('373.15')));
    assert.ok(equals(byId.R, r('671.67')));
    assert.ok(equals(byId.Re, r('80')));
  });
});

describe('linearMap', () => {
  it('gives a plain ratio for ordinary units', () => {
    const { slope, intercept } = linearMap(unitOf('length', 'ft'), unitOf('length', 'in'));
    assert.ok(equals(slope, toRational(12)));
    assert.equal(intercept.n, 0n);
  });

  it('gives slope and offset for temperature', () => {
    const cToF = linearMap(unitOf('temperature', 'C'), unitOf('temperature', 'F'));
    assert.ok(equals(cToF.slope, toRational('9/5')));
    assert.ok(equals(cToF.intercept, toRational(32)));

    const fToC = linearMap(unitOf('temperature', 'F'), unitOf('temperature', 'C'));
    assert.ok(equals(fToC.slope, toRational('5/9')));
    assert.ok(equals(fToC.intercept, toRational('-160/9')));

    const kToC = linearMap(unitOf('temperature', 'K'), unitOf('temperature', 'C'));
    assert.ok(equals(kToC.slope, toRational(1)));
    assert.ok(equals(kToC.intercept, toRational('-273.15')));
  });
});
