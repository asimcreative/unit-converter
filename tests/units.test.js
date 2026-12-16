import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convert } from '../js/lib/convert.js';
import { formatText } from '../js/lib/format.js';
import { equals, parseNumber, toRational } from '../js/lib/rational.js';
import {
  CATEGORY_IDS,
  DEFAULT_MARLA,
  MARLA_SIZES,
  TOLA,
  findUnit,
  getCategories,
  getCategory,
  marlaSqFt,
} from '../js/lib/units.js';

/**
 * One of every unit, in the category's base unit, written out by hand from
 * the published definitions (NIST SP 811, BIPM, IEC 80000-13 and the
 * Indian Weights of 1871 / Pakistani revenue tables). Every unit in the
 * tables must appear here, so a new unit cannot ship without a check.
 */
const ONE_UNIT_IN_BASE = {
  length: {
    km: '1000',
    m: '1',
    dm: '0.1',
    cm: '0.01',
    mm: '0.001',
    um: '0.000001',
    nm: '0.000000001',
    angstrom: '0.0000000001',
    mi: '1609.344',
    yd: '0.9144',
    ft: '0.3048',
    in: '0.0254',
    mil: '0.0000254',
    nmi: '1852',
    fur: '201.168',
    ch: '20.1168',
    karam: '1.6764',
    au: '149597870700',
    ly: '9460730472580800',
  },
  mass: {
    t: '1000000',
    q: '100000',
    kg: '1000',
    g: '1',
    mg: '0.001',
    ug: '0.000001',
    lb: '453.59237',
    oz: '28.349523125',
    st: '6350.29318',
    'ton-us': '907184.74',
    'ton-uk': '1016046.9088',
    ozt: '31.1034768',
    gr: '0.06479891',
    ct: '0.2',
  },
  // Temperature is checked separately (offsets), these are the factors.
  temperature: {
    C: '1',
    F: '5/9',
    K: '1',
    R: '5/9',
    Re: '5/4',
  },
  area: {
    km2: '1000000',
    ha: '10000',
    m2: '1',
    cm2: '0.0001',
    mm2: '0.000001',
    mi2: '2589988.110336',
    murabba: '101171.41056',
    acre: '4046.8564224',
    kanal: '505.8570528',
    marla: '25.29285264',
    sarsai: '2.81031696',
    yd2: '0.83612736',
    ft2: '0.09290304',
    in2: '0.00064516',
  },
  volume: {
    m3: '1000',
    L: '1',
    dL: '0.1',
    cL: '0.01',
    mL: '0.001',
    cm3: '0.001',
    'gal-us': '3.785411784',
    'qt-us': '0.946352946',
    'pt-us': '0.473176473',
    'cup-us': '0.2365882365',
    'floz-us': '0.0295735295625',
    'tbsp-us': '0.01478676478125',
    'tsp-us': '0.00492892159375',
    'gal-uk': '4.54609',
    'qt-uk': '1.1365225',
    'pt-uk': '0.56826125',
    'floz-uk': '0.0284130625',
    'cup-metric': '0.25',
    'tbsp-metric': '0.015',
    'tsp-metric': '0.005',
    ft3: '28.316846592',
    in3: '0.016387064',
    yd3: '764.554857984',
    bbl: '158.987294928',
  },
  speed: {
    'm/s': '1',
    'km/h': '5/18',
    mph: '0.44704',
    kn: '463/900',
    'ft/s': '0.3048',
    'ft/min': '0.00508',
    'km/s': '1000',
    c: '299792458',
  },
  data: {
    bit: '1',
    nibble: '4',
    B: '8',
    kbit: '1000',
    kB: '8000',
    Mbit: '1000000',
    MB: '8000000',
    Gbit: '1000000000',
    GB: '8000000000',
    Tbit: '1000000000000',
    TB: '8000000000000',
    PB: '8000000000000000',
    Kibit: '1024',
    KiB: '8192',
    Mibit: '1048576',
    MiB: '8388608',
    Gibit: '1073741824',
    GiB: '8589934592',
    TiB: '8796093022208',
    PiB: '9007199254740992',
  },
  time: {
    ns: '0.000000001',
    us: '0.000001',
    ms: '0.001',
    s: '1',
    min: '60',
    h: '3600',
    d: '86400',
    wk: '604800',
    fortnight: '1209600',
    mo: '2629746',
    yr: '31556952',
    'yr-365': '31536000',
    'yr-julian': '31557600',
    decade: '315569520',
    century: '3155695200',
    millennium: '31556952000',
  },
  traditional: {
    'maund-40kg': '40000',
    maund: '37324.17216',
    seer: '933.104304',
    pao: '233.276076',
    chatak: '58.319019',
    tola: '11.6638038',
    masha: '0.97198365',
    ratti: '0.12149795625',
    kg: '1000',
    g: '1',
    mg: '0.001',
    ozt: '31.1034768',
    oz: '28.349523125',
    lb: '453.59237',
    gr: '0.06479891',
    ct: '0.2',
  },
};

/** @param {string} text */
const r = (text) => {
  const value = parseNumber(text);
  if (!value) throw new Error(`bad test value ${text}`);
  return value;
};

/**
 * @param {string} categoryId
 * @param {string} amount
 * @param {string} fromId
 * @param {string} toId
 * @param {{ marla?: string }} [options]
 */
function run(categoryId, amount, fromId, toId, options) {
  const category = getCategory(categoryId, options);
  assert.ok(category, categoryId);
  const from = findUnit(category, fromId);
  const to = findUnit(category, toId);
  assert.ok(from, `${categoryId}:${fromId}`);
  assert.ok(to, `${categoryId}:${toId}`);
  return convert(r(amount), from, to);
}

/**
 * Asserts an exact result.
 *
 * @param {string} categoryId
 * @param {string} amount
 * @param {string} fromId
 * @param {string} expected exact decimal or fraction
 * @param {string} toId
 * @param {{ marla?: string }} [options]
 */
function exact(categoryId, amount, fromId, expected, toId, options) {
  const got = run(categoryId, amount, fromId, toId, options);
  const want = toRational(expected);
  assert.ok(equals(got, want), `${amount} ${fromId} -> ${toId}: got ${got.n}/${got.d}, want ${expected}`);
}

describe('registry', () => {
  it('lists the nine categories in tab order', () => {
    assert.deepEqual(CATEGORY_IDS, ['length', 'mass', 'temperature', 'area', 'volume', 'speed', 'data', 'time', 'traditional']);
    assert.deepEqual(
      getCategories().map((c) => c.id),
      CATEGORY_IDS,
    );
  });

  it('returns undefined for unknown categories and units', () => {
    assert.equal(getCategory('nope'), undefined);
    assert.equal(findUnit(/** @type {any} */ (getCategory('length')), 'parsec'), undefined);
  });

  for (const category of getCategories()) {
    it(`${category.id}: unit ids are unique and defaults exist`, () => {
      const ids = category.units.map((u) => u.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.ok(findUnit(category, category.defaults.from));
      assert.ok(findUnit(category, category.defaults.to));
      assert.ok(findUnit(category, category.base), 'base unit is in the list');
      assert.ok(category.units.every((u) => u.factor.n > 0n), 'factors are positive');
    });

    it(`${category.id}: every unit has a reference value in this test`, () => {
      const table = /** @type {Record<string, Record<string, string>>} */ (ONE_UNIT_IN_BASE)[category.id];
      assert.deepEqual(Object.keys(table).sort(), category.units.map((u) => u.id).sort());
    });
  }
});

describe('one of each unit in the base unit', () => {
  for (const [categoryId, table] of Object.entries(ONE_UNIT_IN_BASE)) {
    if (categoryId === 'temperature') continue;
    const base = /** @type {import('../js/lib/units.js').Category} */ (getCategory(categoryId)).base;
    for (const [unitId, expected] of Object.entries(table)) {
      it(`${categoryId}: 1 ${unitId} = ${expected} ${base}`, () => {
        exact(categoryId, '1', unitId, expected, base);
        exact(categoryId, expected, base, '1', unitId);
      });
    }
  }

  for (const [unitId, factor] of Object.entries(ONE_UNIT_IN_BASE.temperature)) {
    it(`temperature: ${unitId} has a step of ${factor} K`, () => {
      const unit = findUnit(/** @type {any} */ (getCategory('temperature')), unitId);
      assert.ok(unit && equals(unit.factor, toRational(factor)));
    });
  }
});

describe('length relations', () => {
  it('imperial chain: 1 mi = 1760 yd = 5280 ft = 63360 in', () => {
    exact('length', '1', 'mi', '1760', 'yd');
    exact('length', '1', 'mi', '5280', 'ft');
    exact('length', '1', 'mi', '63360', 'in');
    exact('length', '1', 'yd', '3', 'ft');
    exact('length', '1', 'ft', '12', 'in');
    exact('length', '1', 'fur', '660', 'ft');
    exact('length', '1', 'ch', '66', 'ft');
    exact('length', '1', 'mi', '8', 'fur');
    exact('length', '1000', 'mil', '1', 'in');
  });

  it('metric and survey units', () => {
    exact('length', '1', 'in', '2.54', 'cm');
    exact('length', '5.5', 'ft', '1', 'karam');
    exact('length', '1', 'nmi', '1.852', 'km');
    exact('length', '10', 'angstrom', '1', 'nm');
    exact('length', '1', 'um', '1000', 'nm');
  });

  it('a light-year is a Julian year of light travel', () => {
    exact('length', '1', 'ly', String(31557600n * 299792458n), 'm');
  });

  it('6 ft in cm and 100 m in yd', () => {
    exact('length', '6', 'ft', '182.88', 'cm');
    assert.equal(formatText(run('length', '100', 'm', 'yd'), { digits: 8 }), '109.36133');
  });
});

describe('weight relations', () => {
  it('avoirdupois: 1 lb = 16 oz = 7000 gr, 1 st = 14 lb', () => {
    exact('mass', '1', 'lb', '16', 'oz');
    exact('mass', '1', 'lb', '7000', 'gr');
    exact('mass', '1', 'st', '14', 'lb');
    exact('mass', '1', 'ton-us', '2000', 'lb');
    exact('mass', '1', 'ton-uk', '2240', 'lb');
  });

  it('troy and metric', () => {
    exact('mass', '1', 'ozt', '480', 'gr');
    exact('mass', '1', 't', '1000', 'kg');
    exact('mass', '1', 'q', '100', 'kg');
    exact('mass', '5', 'ct', '1', 'g');
    exact('mass', '1', 'mg', '1000', 'ug');
  });

  it('70 kg in lb', () => {
    assert.equal(formatText(run('mass', '70', 'kg', 'lb'), { digits: 8 }), '154.32358');
  });
});

describe('temperature', () => {
  const points = [
    // name, C, F, K, R, Re
    ['absolute zero', '-273.15', '-459.67', '0', '0', '-218.52'],
    ['water freezes', '0', '32', '273.15', '491.67', '0'],
    ['body temperature', '37', '98.6', '310.15', '558.27', '29.6'],
    ['water boils', '100', '212', '373.15', '671.67', '80'],
    ['minus forty', '-40', '-40', '233.15', '419.67', '-32'],
  ];
  const ids = ['C', 'F', 'K', 'R', 'Re'];
  for (const [name, ...values] of points) {
    it(`${name} agrees on every scale`, () => {
      for (let i = 0; i < ids.length; i += 1) {
        for (let j = 0; j < ids.length; j += 1) {
          exact('temperature', values[i], ids[i], values[j], ids[j]);
        }
      }
    });
  }

  it('handles fractional and very low values', () => {
    exact('temperature', '1', 'F', '-155/9', 'C');
    assert.equal(formatText(run('temperature', '1', 'F', 'C'), { digits: 6 }), '-17.2222');
    exact('temperature', '-500', 'F', '-2660/9', 'C');
  });
});

describe('area and Pakistani land units', () => {
  it('uses the 272.25 sq ft revenue marla by default', () => {
    assert.equal(DEFAULT_MARLA, '272.25');
    exact('area', '1', 'marla', '272.25', 'ft2');
    exact('area', '1', 'marla', '30.25', 'yd2');
    exact('area', '1', 'kanal', '5445', 'ft2');
    exact('area', '1', 'kanal', '20', 'marla');
    exact('area', '1', 'marla', '9', 'sarsai');
    exact('area', '1', 'sarsai', '30.25', 'ft2');
  });

  it('8 kanal = 1 acre and 160 marla = 1 acre with the revenue marla', () => {
    exact('area', '8', 'kanal', '1', 'acre');
    exact('area', '160', 'marla', '1', 'acre');
    exact('area', '1', 'murabba', '25', 'acre');
    exact('area', '1', 'murabba', '200', 'kanal');
  });

  it('225 sq ft marla (Lahore LDA)', () => {
    const lda = { marla: '225' };
    exact('area', '1', 'marla', '225', 'ft2', lda);
    exact('area', '1', 'marla', '25', 'yd2', lda);
    exact('area', '1', 'kanal', '4500', 'ft2', lda);
    exact('area', '1', 'kanal', '500', 'yd2', lda);
    exact('area', '10', 'marla', '2250', 'ft2', lda);
    exact('area', '1', 'acre', '43560/225', 'marla', lda);
    exact('area', '1', 'marla', '20.903184', 'm2', lda);
  });

  it('250 sq ft marla', () => {
    const society = { marla: '250' };
    exact('area', '1', 'marla', '250', 'ft2', society);
    exact('area', '1', 'kanal', '5000', 'ft2', society);
    exact('area', '1', 'marla', '23.22576', 'm2', society);
  });

  it('accepts a custom marla size and ignores nonsense', () => {
    exact('area', '1', 'marla', '270', 'ft2', { marla: '270' });
    exact('area', '1', 'marla', '272.25', 'ft2', { marla: 'abc' });
    exact('area', '1', 'marla', '272.25', 'ft2', { marla: '0' });
    exact('area', '1', 'marla', '272.25', 'ft2', { marla: '99999' });
    assert.ok(equals(marlaSqFt('272.25'), toRational('272.25')));
    assert.ok(equals(marlaSqFt(' 260.5 '), toRational('260.5')));
    assert.ok(equals(marlaSqFt(undefined), toRational('272.25')));
  });

  it('offers the three common marla sizes', () => {
    assert.deepEqual(
      MARLA_SIZES.map((m) => m.id),
      ['272.25', '250', '225'],
    );
  });

  it('caches area tables per marla size', () => {
    assert.equal(getCategory('area', { marla: '225' }), getCategory('area', { marla: '225' }));
    assert.notEqual(getCategory('area', { marla: '225' }), getCategory('area', { marla: '250' }));
  });

  it('Karachi plot sizes in gaz and international units', () => {
    exact('area', '120', 'yd2', '1080', 'ft2');
    exact('area', '1', 'acre', '4840', 'yd2');
    exact('area', '1', 'acre', '43560', 'ft2');
    exact('area', '1', 'ha', '10000', 'm2');
    exact('area', '1', 'mi2', '640', 'acre');
    exact('area', '1', 'ft2', '144', 'in2');
    exact('area', '1', 'km2', '100', 'ha');
    exact('area', '1', 'cm2', '100', 'mm2');
    assert.equal(formatText(run('area', '1', 'ha', 'acre'), { digits: 8 }), '2.4710538');
  });
});

describe('volume relations', () => {
  it('US customary: 1 gal = 231 in³ = 4 qt = 8 pt = 16 cup = 128 fl oz', () => {
    exact('volume', '1', 'gal-us', '231', 'in3');
    exact('volume', '1', 'gal-us', '4', 'qt-us');
    exact('volume', '1', 'gal-us', '8', 'pt-us');
    exact('volume', '1', 'gal-us', '16', 'cup-us');
    exact('volume', '1', 'gal-us', '128', 'floz-us');
    exact('volume', '1', 'floz-us', '2', 'tbsp-us');
    exact('volume', '1', 'tbsp-us', '3', 'tsp-us');
    exact('volume', '1', 'bbl', '42', 'gal-us');
  });

  it('imperial: 1 gal = 4 qt = 8 pt = 160 fl oz', () => {
    exact('volume', '1', 'gal-uk', '4', 'qt-uk');
    exact('volume', '1', 'gal-uk', '8', 'pt-uk');
    exact('volume', '1', 'pt-uk', '20', 'floz-uk');
  });

  it('metric and cubic', () => {
    exact('volume', '1', 'm3', '1000', 'L');
    exact('volume', '1', 'cm3', '1', 'mL');
    exact('volume', '1', 'L', '10', 'dL');
    exact('volume', '1', 'dL', '10', 'cL');
    exact('volume', '1', 'cup-metric', '250', 'mL');
    exact('volume', '1', 'tbsp-metric', '3', 'tsp-metric');
    exact('volume', '1', 'ft3', '1728', 'in3');
    exact('volume', '1', 'yd3', '27', 'ft3');
    assert.equal(formatText(run('volume', '1', 'gal-uk', 'gal-us'), { digits: 8 }), '1.2009499');
  });
});

describe('speed relations', () => {
  it('road and sea speeds', () => {
    exact('speed', '36', 'km/h', '10', 'm/s');
    exact('speed', '1', 'mph', '1.609344', 'km/h');
    exact('speed', '1', 'kn', '1.852', 'km/h');
    exact('speed', '60', 'mph', '88', 'ft/s');
    exact('speed', '1', 'ft/s', '60', 'ft/min');
    exact('speed', '1', 'km/s', '3600', 'km/h');
    exact('speed', '1', 'c', '1079252848.8', 'km/h');
    assert.equal(formatText(run('speed', '100', 'km/h', 'mph'), { digits: 6 }), '62.1371');
    assert.equal(formatText(run('speed', '100', 'km/h', 'm/s'), { digits: 6 }), '27.7778');
  });
});

describe('data relations', () => {
  it('decimal and binary prefixes', () => {
    exact('data', '1', 'B', '8', 'bit');
    exact('data', '1', 'B', '2', 'nibble');
    exact('data', '1', 'kB', '1000', 'B');
    exact('data', '1', 'KiB', '1024', 'B');
    exact('data', '1', 'MiB', '1024', 'KiB');
    exact('data', '1', 'GiB', '1073741824', 'B');
    exact('data', '1', 'TiB', '1024', 'GiB');
    exact('data', '1', 'PiB', '1024', 'TiB');
    exact('data', '1', 'TB', '1000', 'GB');
    exact('data', '1', 'PB', '1000', 'TB');
    exact('data', '1', 'MB', '1000', 'kB');
    exact('data', '1', 'Kibit', '1024', 'bit');
    exact('data', '1', 'Mibit', '1024', 'Kibit');
    exact('data', '1', 'Gibit', '1024', 'Mibit');
    exact('data', '1', 'Mbit', '1000', 'kbit');
    exact('data', '1', 'Gbit', '1000', 'Mbit');
    exact('data', '1', 'Tbit', '1000', 'Gbit');
  });

  it('why a 1 TB drive shows about 931 GiB', () => {
    assert.equal(formatText(run('data', '1', 'TB', 'GiB'), { digits: 6 }), '931.323');
    exact('data', '100', 'Mbit', '12.5', 'MB');
  });
});

describe('time relations', () => {
  it('calendar steps', () => {
    exact('time', '1', 'h', '60', 'min');
    exact('time', '1', 'min', '60', 's');
    exact('time', '1', 'd', '24', 'h');
    exact('time', '1', 'wk', '7', 'd');
    exact('time', '1', 'fortnight', '2', 'wk');
    exact('time', '1', 'yr', '365.2425', 'd');
    exact('time', '1', 'yr', '12', 'mo');
    exact('time', '1', 'yr-365', '365', 'd');
    exact('time', '1', 'yr-julian', '365.25', 'd');
    exact('time', '1', 'decade', '10', 'yr');
    exact('time', '1', 'century', '100', 'yr');
    exact('time', '1', 'millennium', '1000', 'yr');
    exact('time', '1', 's', '1000', 'ms');
    exact('time', '1', 'ms', '1000', 'us');
    exact('time', '1', 'us', '1000', 'ns');
  });
});

describe('gold and grain weights', () => {
  it('jewellers\' units: 1 tola = 12 masha = 96 ratti = 11.6638038 g', () => {
    exact('traditional', '1', 'tola', '12', 'masha');
    exact('traditional', '1', 'masha', '8', 'ratti');
    exact('traditional', '1', 'tola', '96', 'ratti');
    exact('traditional', '1', 'tola', '11.6638038', 'g');
    exact('traditional', '1', 'tola', '180', 'gr');
    assert.ok(equals(TOLA, toRational('11.6638038')));
  });

  it('grain units: 1 maund = 40 seer, 1 seer = 4 pao = 16 chatak = 80 tola', () => {
    exact('traditional', '1', 'maund', '40', 'seer');
    exact('traditional', '1', 'seer', '4', 'pao');
    exact('traditional', '1', 'seer', '16', 'chatak');
    exact('traditional', '1', 'seer', '80', 'tola');
    exact('traditional', '1', 'pao', '4', 'chatak');
    exact('traditional', '1', 'maund', '37.32417216', 'kg');
    exact('traditional', '1', 'maund-40kg', '40', 'kg');
  });

  it('everyday questions', () => {
    // A 10 tola gold bar.
    exact('traditional', '10', 'tola', '116.638038', 'g');
    assert.equal(formatText(run('traditional', '1', 'ozt', 'tola'), { digits: 6 }), '2.66667');
    exact('traditional', '3', 'ozt', '8', 'tola');
    assert.equal(formatText(run('traditional', '100', 'g', 'tola'), { digits: 6 }), '8.57353');
    exact('traditional', '1', 'kg', '1000', 'g');
    assert.equal(formatText(run('traditional', '1', 'maund-40kg', 'maund'), { digits: 6 }), '1.07169');
  });
});
