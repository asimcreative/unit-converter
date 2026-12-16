import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { equals, parseNumber } from '../js/lib/rational.js';
import { normalize, parseQuery, resolveUnit, searchUnits } from '../js/lib/search.js';
import { getCategories } from '../js/lib/units.js';

const categories = getCategories();

/** @param {string} text */
const ids = (text) => resolveUnit(text, categories).map(({ category, unit }) => `${category.id}:${unit.id}`);

describe('normalize', () => {
  it('folds case, accents, superscripts, micro and degree signs', () => {
    assert.equal(normalize('  Ångström '), 'angstrom');
    assert.equal(normalize('m²'), 'm2');
    assert.equal(normalize('ft³'), 'ft3');
    assert.equal(normalize('µm'), 'um');
    assert.equal(normalize('°C'), 'c');
    assert.equal(normalize('Réaumur'), 'reaumur');
    assert.equal(normalize('sq   ft'), 'sq ft');
  });
});

describe('resolveUnit', () => {
  it('treats exact symbols case-sensitively', () => {
    assert.deepEqual(ids('MB'), ['data:MB']);
    assert.deepEqual(ids('Mbit'), ['data:Mbit']);
    assert.deepEqual(ids('B'), ['data:B', 'data:bit']);
    assert.deepEqual(ids('b'), ['data:bit', 'data:B']);
    assert.deepEqual(ids('kB'), ['data:kB']);
    assert.deepEqual(ids('KB'), ['data:kB']);
  });

  it('falls back to case-insensitive symbols, names and aliases', () => {
    assert.deepEqual(ids('mb'), ['data:MB']);
    assert.deepEqual(ids('gib'), ['data:GiB']);
    assert.deepEqual(ids('kilometres'), ['length:km']);
    assert.deepEqual(ids('sq ft'), ['area:ft2']);
    assert.deepEqual(ids('ft²'), ['area:ft2']);
    assert.deepEqual(ids('gaz'), ['length:yd', 'area:yd2']);
    assert.deepEqual(ids('killa'), ['area:acre']);
    assert.deepEqual(ids('tola'), ['traditional:tola']);
    assert.deepEqual(ids('°F'), ['temperature:F']);
    assert.deepEqual(ids('kmph'), ['speed:km/h']);
  });

  it('returns every unit the text could mean, exact symbols first', () => {
    assert.deepEqual(ids('g'), ['mass:g', 'traditional:g']);
    assert.deepEqual(ids('c'), ['speed:c', 'temperature:C']);
    assert.deepEqual(ids('C'), ['temperature:C', 'speed:c']);
  });

  it('accepts simple plurals', () => {
    assert.deepEqual(ids('kanals'), ['area:kanal']);
    assert.deepEqual(ids('mashas'), ['traditional:masha']);
    assert.deepEqual(ids('knots'), ['speed:kn']);
  });

  it('returns nothing for unknown text', () => {
    assert.deepEqual(ids(''), []);
    assert.deepEqual(ids('parsec'), []);
  });
});

describe('searchUnits', () => {
  /** @param {string} q */
  const top = (q) => searchUnits(q, categories).units.map((hit) => `${hit.category.id}:${hit.unit.id}`);

  it('puts exact matches first', () => {
    assert.equal(top('kg')[0], 'mass:kg');
    assert.equal(top('marla')[0], 'area:marla');
    assert.equal(top('°C')[0], 'temperature:C');
    assert.equal(top('MiB')[0], 'data:MiB');
  });

  it('matches name prefixes and words inside names', () => {
    assert.ok(top('kil').includes('length:km'));
    assert.ok(top('kil').includes('mass:kg'));
    assert.ok(top('ounce').includes('mass:ozt'));
    assert.ok(top('gallon').includes('volume:gal-uk'));
    assert.ok(top('seer').includes('traditional:seer'));
  });

  it('shows a unit that lives in two categories once', () => {
    const grams = top('gram').filter((id) => id.endsWith(':g'));
    assert.deepEqual(grams, ['mass:g']);
  });

  it('finds categories by name and keyword', () => {
    const names = (q) => searchUnits(q, categories).categories.map((hit) => hit.category.id);
    assert.equal(names('temperature')[0], 'temperature');
    assert.equal(names('gold')[0], 'traditional');
    assert.equal(names('land')[0], 'area');
    assert.equal(names('storage')[0], 'data');
    assert.deepEqual(names('zzz'), []);
  });

  it('limits results and ignores blank queries', () => {
    assert.ok(searchUnits('e', categories, 5).units.length <= 5);
    assert.deepEqual(searchUnits('   ', categories), { categories: [], units: [] });
  });
});

describe('parseQuery', () => {
  /** @param {string} text */
  const q = (text) => {
    const result = parseQuery(text, categories);
    if (!result) return null;
    return {
      value: result.valueText,
      category: result.category.id,
      from: result.from.id,
      to: result.to ? result.to.id : null,
    };
  };

  it('reads "<number> <unit> to <unit>"', () => {
    assert.deepEqual(q('5 kg to lb'), { value: '5', category: 'mass', from: 'kg', to: 'lb' });
    assert.deepEqual(q('1 kanal in sq ft'), { value: '1', category: 'area', from: 'kanal', to: 'ft2' });
    assert.deepEqual(q('98.6 F to C'), { value: '98.6', category: 'temperature', from: 'F', to: 'C' });
    assert.deepEqual(q('100 km/h -> mph'), { value: '100', category: 'speed', from: 'km/h', to: 'mph' });
    assert.deepEqual(q('1 TB = GiB'), { value: '1', category: 'data', from: 'TB', to: 'GiB' });
    assert.deepEqual(q('2.5e3 m into km'), { value: '2.5e3', category: 'length', from: 'm', to: 'km' });
  });

  it('works without a space after the number', () => {
    assert.deepEqual(q('5kg to lb'), { value: '5', category: 'mass', from: 'kg', to: 'lb' });
    assert.deepEqual(q('-40c to f'), { value: '-40', category: 'temperature', from: 'C', to: 'F' });
  });

  it('keeps "in" as inches when it is the unit', () => {
    assert.deepEqual(q('12 in in cm'), { value: '12', category: 'length', from: 'in', to: 'cm' });
    assert.deepEqual(q('12 in to cm'), { value: '12', category: 'length', from: 'in', to: 'cm' });
  });

  it('reads fractions, mixed numbers and grouped numbers', () => {
    assert.deepEqual(q('1 1/2 cups to ml'), { value: '1 1/2', category: 'volume', from: 'cup-us', to: 'mL' });
    assert.deepEqual(q('3/4 tola to g'), { value: '3/4', category: 'traditional', from: 'tola', to: 'g' });
    assert.deepEqual(q('1,500 sq ft in marla'), { value: '1,500', category: 'area', from: 'ft2', to: 'marla' });
  });

  it('picks the category both units share', () => {
    assert.deepEqual(q('10 tola to g'), { value: '10', category: 'traditional', from: 'tola', to: 'g' });
    assert.deepEqual(q('10 g to oz'), { value: '10', category: 'mass', from: 'g', to: 'oz' });
    assert.deepEqual(q('1 c to km/h'), { value: '1', category: 'speed', from: 'c', to: 'km/h' });
  });

  it('accepts a value and unit alone', () => {
    assert.deepEqual(q('10 marla'), { value: '10', category: 'area', from: 'marla', to: null });
  });

  it('returns the exact value', () => {
    const result = parseQuery('1 1/2 cups to ml', categories);
    assert.ok(result && equals(result.value, /** @type {any} */ (parseNumber('3/2'))));
  });

  it('returns null for text that is not a query', () => {
    assert.equal(q('kg to lb'), null);
    assert.equal(q('5'), null);
    assert.equal(q('5 parsec to m'), null);
    assert.equal(q('5 kg to m'), null);
    assert.equal(q(''), null);
  });
});
