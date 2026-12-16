import { div, mul, toRational } from './rational.js';

/**
 * Unit tables. Every factor says how many base units one unit is, written
 * as an exact decimal or fraction (international definitions: 1 ft is
 * exactly 0.3048 m, 1 lb is exactly 453.59237 g, and so on).
 *
 * Temperature units also carry an offset: base = (value + offset) * factor.
 *
 * @typedef {import('./rational.js').Rational} Rational
 * @typedef {{
 *   id: string,
 *   name: string,
 *   symbol: string,
 *   factor: Rational,
 *   offset: Rational | null,
 *   aliases: string[],
 *   note?: string,
 * }} Unit
 * @typedef {{
 *   id: string,
 *   name: string,
 *   base: string,
 *   defaults: { from: string, to: string },
 *   keywords: string[],
 *   note?: string,
 *   units: Unit[],
 * }} Category
 */

/**
 * @param {string} id
 * @param {string} name
 * @param {string} symbol
 * @param {string | number | Rational} factor
 * @param {string[]} [aliases]
 * @param {{ offset?: string, note?: string }} [extra]
 * @returns {Unit}
 */
function unit(id, name, symbol, factor, aliases = [], extra = {}) {
  /** @type {Unit} */
  const result = {
    id,
    name,
    symbol,
    factor: toRational(factor),
    offset: extra.offset === undefined ? null : toRational(extra.offset),
    aliases,
  };
  if (extra.note) result.note = extra.note;
  return result;
}

/* ---------- Length (base: metre) ---------- */

const FOOT = toRational('0.3048');

const LENGTH = {
  id: 'length',
  name: 'Length',
  base: 'm',
  defaults: { from: 'm', to: 'ft' },
  keywords: ['distance', 'height', 'width'],
  units: [
    unit('km', 'Kilometre', 'km', 1000, ['kilometer', 'kilometers', 'kilometres', 'kms']),
    unit('m', 'Metre', 'm', 1, ['meter', 'meters', 'metres']),
    unit('dm', 'Decimetre', 'dm', '0.1', ['decimeter']),
    unit('cm', 'Centimetre', 'cm', '0.01', ['centimeter', 'centimeters', 'cms']),
    unit('mm', 'Millimetre', 'mm', '0.001', ['millimeter', 'millimeters']),
    unit('um', 'Micrometre', 'µm', '1e-6', ['micrometer', 'micron', 'microns', 'um']),
    unit('nm', 'Nanometre', 'nm', '1e-9', ['nanometer']),
    unit('angstrom', 'Ångström', 'Å', '1e-10', ['angstrom', 'angstroms']),
    unit('mi', 'Mile', 'mi', '1609.344', ['miles', 'statute mile']),
    unit('yd', 'Yard (gaz)', 'yd', '0.9144', ['yard', 'yards', 'gaz']),
    unit('ft', 'Foot', 'ft', FOOT, ['feet', 'foot', "'"]),
    unit('in', 'Inch', 'in', '0.0254', ['inch', 'inches', '"']),
    unit('mil', 'Thou (mil)', 'mil', '0.0000254', ['thou', 'mils']),
    unit('nmi', 'Nautical mile', 'nmi', 1852, ['nautical miles', 'nm sea']),
    unit('fur', 'Furlong', 'fur', '201.168', ['furlongs']),
    unit('ch', 'Chain', 'ch', '20.1168', ['chains', "gunter's chain"]),
    unit('karam', 'Karam', 'karam', mul(toRational('5.5'), FOOT), ['kadam', 'karm'], {
      note: 'Traditional land-survey length of 5.5 feet used in Pakistan and North India. A square karam is 30.25 sq ft.',
    }),
    unit('au', 'Astronomical unit', 'au', 149597870700, ['astronomical units', 'ua']),
    unit('ly', 'Light-year', 'ly', 9460730472580800, ['light year', 'light years', 'lightyear']),
  ],
};

/* ---------- Mass (base: gram) ---------- */

const GRAIN = toRational('0.06479891');

const MASS = {
  id: 'mass',
  name: 'Weight',
  base: 'g',
  defaults: { from: 'kg', to: 'lb' },
  keywords: ['mass', 'weight', 'heavy'],
  units: [
    unit('t', 'Tonne (metric ton)', 't', 1000000, ['tonne', 'tonnes', 'metric ton', 'metric tons', 'ton']),
    unit('q', 'Quintal', 'q', 100000, ['quintals', 'qtl']),
    unit('kg', 'Kilogram', 'kg', 1000, ['kilogram', 'kilograms', 'kilo', 'kilos', 'kgs']),
    unit('g', 'Gram', 'g', 1, ['gram', 'grams', 'gm', 'gms']),
    unit('mg', 'Milligram', 'mg', '0.001', ['milligram', 'milligrams']),
    unit('ug', 'Microgram', 'µg', '1e-6', ['microgram', 'mcg', 'ug']),
    unit('lb', 'Pound', 'lb', '453.59237', ['pound', 'pounds', 'lbs']),
    unit('oz', 'Ounce', 'oz', '28.349523125', ['ounce', 'ounces']),
    unit('st', 'Stone', 'st', '6350.29318', ['stone', 'stones']),
    unit('ton-us', 'Short ton (US)', 'ton (US)', '907184.74', ['short ton', 'us ton']),
    unit('ton-uk', 'Long ton (UK)', 'ton (UK)', '1016046.9088', ['long ton', 'imperial ton', 'uk ton']),
    unit('ozt', 'Troy ounce', 'oz t', '31.1034768', ['troy ounce', 'troy oz', 'ozt']),
    unit('gr', 'Grain', 'gr', GRAIN, ['grain', 'grains']),
    unit('ct', 'Carat', 'ct', '0.2', ['carat', 'carats', 'karat (weight)']),
  ],
};

/* ---------- Temperature (base: kelvin) ---------- */

const TEMPERATURE = {
  id: 'temperature',
  name: 'Temperature',
  base: 'K',
  defaults: { from: 'C', to: 'F' },
  keywords: ['heat', 'weather', 'fever', 'oven'],
  units: [
    unit('C', 'Celsius', '°C', 1, ['celsius', 'centigrade', 'c', 'degc', 'deg c'], { offset: '273.15' }),
    unit('F', 'Fahrenheit', '°F', '5/9', ['fahrenheit', 'f', 'degf', 'deg f'], { offset: '459.67' }),
    unit('K', 'Kelvin', 'K', 1, ['kelvin', 'k'], { offset: '0' }),
    unit('R', 'Rankine', '°R', '5/9', ['rankine', 'degr'], { offset: '0' }),
    unit('Re', 'Réaumur', '°Ré', '5/4', ['reaumur', 'réaumur'], { offset: '218.52' }),
  ],
};

/* ---------- Area (base: square metre) ---------- */

const SQ_FOOT = mul(FOOT, FOOT);
const ACRE = toRational('4046.8564224');

/**
 * Size of one marla in square feet. It is not the same everywhere in
 * Pakistan, so the visitor chooses.
 */
export const MARLA_SIZES = [
  {
    id: '272.25',
    sqft: '272.25',
    label: '272.25 sq ft (traditional revenue marla)',
    detail: 'Used in land revenue (patwari) records, much of rural Punjab, Islamabad and Rawalpindi. 160 of these marla make exactly one acre.',
  },
  {
    id: '250',
    sqft: '250',
    label: '250 sq ft (some housing societies)',
    detail: 'Used by a number of private housing schemes. Check the allotment letter or society bylaws.',
  },
  {
    id: '225',
    sqft: '225',
    label: '225 sq ft (Lahore LDA and many Lahore schemes)',
    detail: 'Used by the Lahore Development Authority and many Lahore housing schemes, where 1 kanal is 4,500 sq ft.',
  },
];

export const DEFAULT_MARLA = '272.25';

/**
 * @param {Rational} marlaSqFt
 */
function areaCategory(marlaSqFt) {
  const marla = mul(marlaSqFt, SQ_FOOT);
  const kanal = mul(marla, toRational(20));
  return {
    id: 'area',
    name: 'Area',
    base: 'm2',
    defaults: { from: 'marla', to: 'ft2' },
    keywords: ['land', 'plot', 'property', 'size', 'zameen'],
    note:
      'Marla and kanal sizes differ across Pakistan: 225, 250 or 272.25 sq ft per marla depending on the city, ' +
      'authority and when the land was laid out. 1 kanal is always 20 marla, but 8 kanal equals 1 acre only with ' +
      'the 272.25 sq ft marla. Confirm with the society, development authority or land record before buying.',
    units: [
      unit('km2', 'Square kilometre', 'km²', 1000000, ['sq km', 'square kilometer', 'km2']),
      unit('ha', 'Hectare', 'ha', 10000, ['hectare', 'hectares']),
      unit('m2', 'Square metre', 'm²', 1, ['sq m', 'square meter', 'square meters', 'm2', 'sqm']),
      unit('cm2', 'Square centimetre', 'cm²', '0.0001', ['sq cm', 'square centimeter', 'cm2']),
      unit('mm2', 'Square millimetre', 'mm²', '0.000001', ['sq mm', 'square millimeter', 'mm2']),
      unit('mi2', 'Square mile', 'mi²', mul(toRational('1609.344'), toRational('1609.344')), ['sq mi', 'square miles', 'mi2']),
      unit('murabba', 'Murabba (25 acres)', 'murabba', mul(ACRE, toRational(25)), ['murabba', 'muraba', 'square (land)'], {
        note: 'Punjab canal-colony square of 25 acres (killa).',
      }),
      unit('acre', 'Acre (killa)', 'ac', ACRE, ['acre', 'acres', 'killa', 'qila', 'kila']),
      unit('kanal', 'Kanal', 'kanal', kanal, ['kanal', 'kanals'], { note: '1 kanal = 20 marla.' }),
      unit('marla', 'Marla', 'marla', marla, ['marla', 'marlas', 'mrla'], {
        note: 'Size depends on the marla definition chosen.',
      }),
      unit('sarsai', 'Sarsai', 'sarsai', div(marla, toRational(9)), ['sarsahi', 'sirsai'], { note: '1 marla = 9 sarsai.' }),
      unit('yd2', 'Square yard (gaz)', 'yd²', mul(toRational('0.9144'), toRational('0.9144')), [
        'sq yd',
        'square yard',
        'square yards',
        'gaz',
        'sq gaz',
        'square gaz',
        'yd2',
      ], { note: 'Plot sizes in Karachi are usually quoted in square yards, often called gaz (120 gaz, 240 gaz).' }),
      unit('ft2', 'Square foot', 'ft²', SQ_FOOT, ['sq ft', 'square feet', 'sqft', 'ft2', 'feet square']),
      unit('in2', 'Square inch', 'in²', '0.00064516', ['sq in', 'square inches', 'in2']),
    ],
  };
}

/* ---------- Volume (base: litre) ---------- */

const VOLUME = {
  id: 'volume',
  name: 'Volume',
  base: 'L',
  defaults: { from: 'L', to: 'gal-us' },
  keywords: ['capacity', 'liquid', 'cooking', 'fuel'],
  units: [
    unit('m3', 'Cubic metre', 'm³', 1000, ['cubic meter', 'cubic meters', 'm3', 'cbm']),
    unit('L', 'Litre', 'L', 1, ['liter', 'liters', 'litres', 'l', 'ltr']),
    unit('dL', 'Decilitre', 'dL', '0.1', ['deciliter', 'dl']),
    unit('cL', 'Centilitre', 'cL', '0.01', ['centiliter', 'cl']),
    unit('mL', 'Millilitre', 'mL', '0.001', ['milliliter', 'milliliters', 'ml']),
    unit('cm3', 'Cubic centimetre', 'cm³', '0.001', ['cc', 'cubic centimeter', 'cm3']),
    unit('gal-us', 'Gallon (US)', 'gal (US)', '3.785411784', ['gallon', 'gallons', 'us gallon', 'gal']),
    unit('qt-us', 'Quart (US)', 'qt (US)', '0.946352946', ['quart', 'quarts', 'us quart', 'qt']),
    unit('pt-us', 'Pint (US)', 'pt (US)', '0.473176473', ['pint', 'pints', 'us pint', 'pt']),
    unit('cup-us', 'Cup (US)', 'cup (US)', '0.2365882365', ['cup', 'cups', 'us cup']),
    unit('floz-us', 'Fluid ounce (US)', 'fl oz (US)', '0.0295735295625', ['fluid ounce', 'fl oz', 'us fluid ounce']),
    unit('tbsp-us', 'Tablespoon (US)', 'tbsp (US)', '0.01478676478125', ['tablespoon', 'tbsp', 'us tablespoon']),
    unit('tsp-us', 'Teaspoon (US)', 'tsp (US)', '0.00492892159375', ['teaspoon', 'tsp', 'us teaspoon']),
    unit('gal-uk', 'Gallon (UK)', 'gal (UK)', '4.54609', ['imperial gallon', 'uk gallon']),
    unit('qt-uk', 'Quart (UK)', 'qt (UK)', '1.1365225', ['imperial quart', 'uk quart']),
    unit('pt-uk', 'Pint (UK)', 'pt (UK)', '0.56826125', ['imperial pint', 'uk pint']),
    unit('floz-uk', 'Fluid ounce (UK)', 'fl oz (UK)', '0.0284130625', ['imperial fluid ounce', 'uk fluid ounce']),
    unit('cup-metric', 'Cup (metric)', 'cup', '0.25', ['metric cup']),
    unit('tbsp-metric', 'Tablespoon (metric)', 'tbsp', '0.015', ['metric tablespoon']),
    unit('tsp-metric', 'Teaspoon (metric)', 'tsp', '0.005', ['metric teaspoon']),
    unit('ft3', 'Cubic foot', 'ft³', '28.316846592', ['cubic feet', 'cubic foot', 'cu ft', 'cft', 'ft3']),
    unit('in3', 'Cubic inch', 'in³', '0.016387064', ['cubic inches', 'cu in', 'in3']),
    unit('yd3', 'Cubic yard', 'yd³', '764.554857984', ['cubic yards', 'cu yd', 'yd3']),
    unit('bbl', 'Barrel (oil)', 'bbl', '158.987294928', ['barrel', 'barrels', 'oil barrel']),
  ],
};

/* ---------- Speed (base: metre per second) ---------- */

const SPEED = {
  id: 'speed',
  name: 'Speed',
  base: 'm/s',
  defaults: { from: 'km/h', to: 'mph' },
  keywords: ['velocity', 'pace'],
  units: [
    unit('m/s', 'Metre per second', 'm/s', 1, ['meters per second', 'mps', 'ms-1']),
    unit('km/h', 'Kilometre per hour', 'km/h', '1000/3600', ['kmh', 'kph', 'kmph', 'kilometers per hour', 'km per hour']),
    unit('mph', 'Mile per hour', 'mph', '1609.344/3600', ['miles per hour', 'mi/h']),
    unit('kn', 'Knot', 'kn', '1852/3600', ['knot', 'knots', 'kt', 'kts']),
    unit('ft/s', 'Foot per second', 'ft/s', '0.3048', ['feet per second', 'fps']),
    unit('ft/min', 'Foot per minute', 'ft/min', '0.00508', ['feet per minute', 'fpm']),
    unit('km/s', 'Kilometre per second', 'km/s', 1000, ['kilometers per second']),
    unit('c', 'Speed of light', 'c', 299792458, ['light speed', 'speed of light']),
  ],
};

/* ---------- Digital storage (base: bit) ---------- */

const KI = 1024n;

const DATA = {
  id: 'data',
  name: 'Data',
  base: 'bit',
  defaults: { from: 'MB', to: 'MiB' },
  keywords: ['storage', 'file size', 'bytes', 'memory', 'bandwidth'],
  note:
    'Decimal units (kB, MB, GB) step by 1,000, as used by drive makers, networks and most operating systems on phones. ' +
    'Binary units (KiB, MiB, GiB) step by 1,024, which Windows shows as "KB", "MB" and "GB".',
  units: [
    unit('bit', 'Bit', 'bit', 1, ['bits', 'b']),
    unit('nibble', 'Nibble', 'nibble', 4, ['nibbles']),
    unit('B', 'Byte', 'B', 8, ['byte', 'bytes', 'octet']),
    unit('kbit', 'Kilobit', 'kbit', 1000, ['kilobit', 'kilobits', 'kbps']),
    unit('kB', 'Kilobyte', 'kB', 8000, ['kilobyte', 'kilobytes', 'KB']),
    unit('Mbit', 'Megabit', 'Mbit', 1000000, ['megabit', 'megabits', 'mbps']),
    unit('MB', 'Megabyte', 'MB', 8000000, ['megabyte', 'megabytes']),
    unit('Gbit', 'Gigabit', 'Gbit', 1000000000, ['gigabit', 'gigabits', 'gbps']),
    unit('GB', 'Gigabyte', 'GB', 8000000000, ['gigabyte', 'gigabytes', 'gigs']),
    unit('Tbit', 'Terabit', 'Tbit', 1000000000000, ['terabit', 'terabits', 'tbps']),
    unit('TB', 'Terabyte', 'TB', 8000000000000, ['terabyte', 'terabytes']),
    unit('PB', 'Petabyte', 'PB', 8000000000000000, ['petabyte', 'petabytes']),
    unit('Kibit', 'Kibibit', 'Kibit', KI, ['kibibit', 'kibibits']),
    unit('KiB', 'Kibibyte', 'KiB', 8n * KI, ['kibibyte', 'kibibytes']),
    unit('Mibit', 'Mebibit', 'Mibit', KI ** 2n, ['mebibit', 'mebibits']),
    unit('MiB', 'Mebibyte', 'MiB', 8n * KI ** 2n, ['mebibyte', 'mebibytes']),
    unit('Gibit', 'Gibibit', 'Gibit', KI ** 3n, ['gibibit', 'gibibits']),
    unit('GiB', 'Gibibyte', 'GiB', 8n * KI ** 3n, ['gibibyte', 'gibibytes']),
    unit('TiB', 'Tebibyte', 'TiB', 8n * KI ** 4n, ['tebibyte', 'tebibytes']),
    unit('PiB', 'Pebibyte', 'PiB', 8n * KI ** 5n, ['pebibyte', 'pebibytes']),
  ],
};

/* ---------- Time (base: second) ---------- */

const DAY = 86400;

const TIME = {
  id: 'time',
  name: 'Time',
  base: 's',
  defaults: { from: 'h', to: 'min' },
  keywords: ['duration', 'age', 'hours'],
  note:
    'Month and year are Gregorian calendar averages (a year of 365.2425 days, a month of one twelfth of that). ' +
    'The Julian year of 365.25 days is the one used for light-years.',
  units: [
    unit('ns', 'Nanosecond', 'ns', '1e-9', ['nanosecond', 'nanoseconds']),
    unit('us', 'Microsecond', 'µs', '1e-6', ['microsecond', 'microseconds', 'us']),
    unit('ms', 'Millisecond', 'ms', '0.001', ['millisecond', 'milliseconds', 'msec']),
    unit('s', 'Second', 's', 1, ['second', 'seconds', 'sec', 'secs']),
    unit('min', 'Minute', 'min', 60, ['minute', 'minutes', 'mins']),
    unit('h', 'Hour', 'h', 3600, ['hour', 'hours', 'hr', 'hrs']),
    unit('d', 'Day', 'd', DAY, ['day', 'days']),
    unit('wk', 'Week', 'wk', 7 * DAY, ['week', 'weeks']),
    unit('fortnight', 'Fortnight', 'fortnight', 14 * DAY, ['fortnights']),
    unit('mo', 'Month (average)', 'mo', 2629746, ['month', 'months']),
    unit('yr', 'Year (Gregorian average)', 'yr', 31556952, ['year', 'years', 'yrs']),
    unit('yr-365', 'Year (365 days)', 'yr (365 d)', 365 * DAY, ['common year', 'calendar year']),
    unit('yr-julian', 'Year (Julian)', 'a', 31557600, ['julian year']),
    unit('decade', 'Decade', 'decade', 315569520, ['decades']),
    unit('century', 'Century', 'century', 3155695200, ['centuries']),
    unit('millennium', 'Millennium', 'millennium', 31556952000, ['millennia', 'millenniums']),
  ],
};

/* ---------- Gold and grain (base: gram) ---------- */

/** The British-India tola of 180 grains: 11.6638038 g. */
export const TOLA = mul(GRAIN, toRational(180));
const SEER = mul(TOLA, toRational(80));

const TRADITIONAL = {
  id: 'traditional',
  name: 'Gold & grain',
  base: 'g',
  defaults: { from: 'tola', to: 'g' },
  keywords: ['gold', 'silver', 'jewellery', 'jewelry', 'sona', 'grain', 'wheat', 'gandum', 'desi', 'pakistan', 'india'],
  note:
    'Tola, masha and ratti are the jewellers\' weights used for gold and silver in Pakistan and India: 1 tola = 12 masha = 96 ratti = 11.6638038 g. ' +
    'Seer and maund are the traditional grain weights (1 maund = 40 seer). Grain markets and government wheat prices in Pakistan now use a 40 kg maund.',
  units: [
    unit('maund-40kg', 'Maund (40 kg, Pakistan trade)', 'maund (40 kg)', 40000, ['mann', 'mun', 'man 40 kg', '40 kg maund'], {
      note: 'The metric maund used for wheat, rice and other crop prices in Pakistan.',
    }),
    unit('maund', 'Maund (traditional, 40 seer)', 'maund', mul(SEER, toRational(40)), ['maunds', 'old maund', 'traditional maund']),
    unit('seer', 'Seer (80 tola)', 'seer', SEER, ['ser', 'seer', 'sair']),
    unit('pao', 'Pao (quarter seer)', 'pao', div(SEER, toRational(4)), ['pav', 'paw', 'pau']),
    unit('chatak', 'Chatak (1/16 seer)', 'chatak', div(SEER, toRational(16)), ['chhatank', 'chattak', 'chatank']),
    unit('tola', 'Tola', 'tola', TOLA, ['tola', 'tolas', 'tolah', 'tole', 'bhori'], {
      note: '180 grains = 11.6638038 g. Gold bars in Pakistan are commonly sold as 1 tola and 10 tola.',
    }),
    unit('masha', 'Masha', 'masha', div(TOLA, toRational(12)), ['masha', 'mashas', 'masa', 'maasha']),
    unit('ratti', 'Ratti', 'ratti', div(TOLA, toRational(96)), ['ratti', 'rati', 'rattis']),
    unit('kg', 'Kilogram', 'kg', 1000, ['kilogram', 'kilo', 'kgs']),
    unit('g', 'Gram', 'g', 1, ['gram', 'grams', 'gm']),
    unit('mg', 'Milligram', 'mg', '0.001', ['milligram', 'milligrams']),
    unit('ozt', 'Troy ounce', 'oz t', '31.1034768', ['troy ounce', 'troy oz', 'ozt']),
    unit('oz', 'Ounce', 'oz', '28.349523125', ['ounce', 'ounces']),
    unit('lb', 'Pound', 'lb', '453.59237', ['pound', 'pounds', 'lbs']),
    unit('gr', 'Grain', 'gr', GRAIN, ['grain', 'grains']),
    unit('ct', 'Carat', 'ct', '0.2', ['carat', 'carats']),
  ],
};

/* ---------- Registry ---------- */

/** Category order as shown in the tabs. */
export const CATEGORY_IDS = ['length', 'mass', 'temperature', 'area', 'volume', 'speed', 'data', 'time', 'traditional'];

const STATIC = { length: LENGTH, mass: MASS, temperature: TEMPERATURE, volume: VOLUME, speed: SPEED, data: DATA, time: TIME, traditional: TRADITIONAL };

/** @type {Map<string, Category>} */
const areaCache = new Map();

/**
 * Resolves a marla setting ("272.25", "250", "225" or a custom number of
 * square feet) to a rational. Falls back to the default for bad input.
 *
 * @param {string | undefined} marla
 */
export function marlaSqFt(marla) {
  const preset = MARLA_SIZES.find((size) => size.id === marla);
  if (preset) return toRational(preset.sqft);
  if (typeof marla === 'string' && /^\d{2,4}(\.\d{1,4})?$/.test(marla.trim())) {
    const value = toRational(marla.trim());
    if (value.n > 0n) return value;
  }
  return toRational(DEFAULT_MARLA);
}

/**
 * @param {string} id
 * @param {{ marla?: string }} [options]
 * @returns {Category | undefined}
 */
export function getCategory(id, options = {}) {
  if (id === 'area') {
    const sqft = marlaSqFt(options.marla);
    const key = `${sqft.n}/${sqft.d}`;
    let category = areaCache.get(key);
    if (!category) {
      category = areaCategory(sqft);
      areaCache.set(key, category);
    }
    return category;
  }
  return /** @type {Record<string, Category>} */ (STATIC)[id];
}

/**
 * @param {{ marla?: string }} [options]
 * @returns {Category[]}
 */
export function getCategories(options = {}) {
  return CATEGORY_IDS.map((id) => /** @type {Category} */ (getCategory(id, options)));
}

/**
 * @param {Category} category
 * @param {string} unitId
 * @returns {Unit | undefined}
 */
export function findUnit(category, unitId) {
  return category.units.find((u) => u.id === unitId);
}
