# Unit Converter: free online unit converter with marla, kanal and tola

Unit Converter is a free, open-source online unit converter that gives exact answers for length, weight, temperature, area, volume, speed, data and time, including the units used in Pakistan: **marla, kanal, gaz and acre** for land, **tola, masha and ratti** for gold and **seer and maund** for grain. Convert marla to square feet, kanal to acre, tola to grams or °F to °C in a single static page that runs entirely in your browser. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

**Live demo:** https://asimcreative.github.io/unit-converter/

**Run locally:** `git clone https://github.com/asimcreative/unit-converter.git && cd unit-converter && npx serve .`

[![CI](https://github.com/asimcreative/unit-converter/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/unit-converter/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/license-MIT-00a67d) ![No build step](https://img.shields.io/badge/build-none-00a67d) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-00a67d) ![Units: 130+](https://img.shields.io/badge/units-130%2B-00a67d) ![Works offline](https://img.shields.io/badge/works-offline-00a67d)

![Unit Converter converting 1 kanal to 5,445 square feet, with the marla size picker and the value in every area unit](docs/screenshot.png)

## Features

- **Nine categories, 130+ units:** length, weight, temperature, area, volume, speed, data (decimal kB/MB/GB and binary KiB/MiB/GiB, bits and bytes), time, and gold & grain.
- **Exact arithmetic:** every unit factor and every value you type is kept as an exact fraction using `BigInt`, so 1 inch is exactly 2.54 cm, 0.1 + 0.2 is 0.3, and converting there and back always returns what you typed. The answer is rounded once, when it is shown.
- **= or ≈:** the result line tells you whether the answer is exact or rounded to your precision.
- **Pakistani land units with a choice of marla size:** 272.25 sq ft (traditional revenue marla), 250 sq ft (some housing societies), 225 sq ft (Lahore LDA) or a custom size. Kanal (20 marla), sarsai (1/9 marla), murabba (25 acres), acre (killa) and square yard (gaz) follow.
- **Gold and grain weights:** tola (11.6638038 g), masha, ratti, seer, pao, chatak, traditional maund (40 seer) and the 40 kg trade maund, alongside grams, troy ounces, grains and carats.
- **Temperature done right:** Celsius, Fahrenheit, Kelvin, Rankine and Réaumur with offsets, the formula shown in plain words (`°C = (°F − 32) × 5/9`), and a warning below absolute zero.
- **Search and quick questions:** type a unit name, symbol or alias (`gaz`, `killa`, `kmph`, `cc`), or a whole question such as `10 tola to g`, `1 kanal in sq ft`, `98.6 F to C` or `1 1/2 cups to ml`, and press Enter.
- **Flexible input:** decimals, `1,234,567.8`, `1 234 567`, lakh and crore grouping (`12,34,567`), scientific notation (`2.5e6`), fractions (`3/4`) and mixed numbers (`1 1/2`).
- **Precision control:** significant digits (1 to 30) or decimal places (0 to 30), with optional thousands grouping.
- **Every unit at once:** a table lists the value in every unit of the category, with a copy button per row. Press a unit name to make it the target.
- **Swap, copy and share:** swap units, copy the result, or copy a link that opens the same conversion (`#c=area&f=kanal&t=ft2&v=1`).
- **Remembers you:** the last conversion, the pair used in each category, the marla size and precision are kept in `localStorage` on your device.
- **Private and offline:** no server, no tracking, no external requests.
- Dark and light themes (follows your system until you choose), responsive down to 360px, keyboard accessible, screen reader friendly, high contrast and reduced motion support.

## Examples

| You type | You get |
| --- | --- |
| `1 kanal in sq ft` | 1 kanal = 5,445 ft² (272.25 sq ft marla) or 4,500 ft² (225 sq ft marla) |
| `8 kanal to acre` | 8 kanal = 1 ac (272.25 sq ft marla) |
| `10 marla to gaz` | 10 marla = 302.5 yd² (272.25) or 250 yd² (225) |
| `10 tola to g` | 10 tola = 116.638038 g |
| `1 ozt to tola` | 1 oz t ≈ 2.666666667 tola (exactly 8/3) |
| `1 maund to kg` | 1 maund = 37.32417216 kg |
| `98.6 F to C` | 98.6 °F = 37 °C |
| `1 TB to GiB` | 1 TB ≈ 931.3225746 GiB |
| `100 km/h to mph` | 100 km/h ≈ 62.13711922 mph |

## Marla and kanal sizes

A kanal is always 20 marla, but a marla is not the same size everywhere in Pakistan:

| Marla | 1 kanal | Where you see it |
| --- | --- | --- |
| 272.25 sq ft (30.25 sq yd) | 5,445 sq ft | Revenue (patwari) records, rural Punjab, Islamabad and Rawalpindi. 8 kanal = 1 acre exactly. |
| 250 sq ft | 5,000 sq ft | Some private housing societies. |
| 225 sq ft (25 sq yd) | 4,500 sq ft | Lahore Development Authority and many Lahore schemes. |

Plots in Karachi are usually quoted in square yards (gaz). Sizes vary between societies and over time, so always confirm with the society, development authority or land record before you buy. The converter lets you set any marla size from 100 to 1000 sq ft.

## Gold and grain weights

| Unit | Equals | Grams |
| --- | --- | --- |
| 1 tola | 12 masha = 96 ratti = 180 grains | 11.6638038 |
| 1 masha | 8 ratti | 0.97198365 |
| 1 ratti | | 0.12149795625 |
| 1 seer | 80 tola = 4 pao = 16 chatak | 933.104304 |
| 1 maund (traditional) | 40 seer | 37,324.17216 |
| 1 maund (trade) | 40 kg | 40,000 |

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| <kbd>/</kbd> | Search units |
| <kbd>Alt</kbd> + <kbd>S</kbd> | Swap units |
| <kbd>Alt</kbd> + <kbd>C</kbd> | Copy the result |
| <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd> <kbd>Esc</kbd> | Move through, use or close search results |

## Run locally

ES modules do not load from `file://`, so serve the folder over HTTP:

```bash
git clone https://github.com/asimcreative/unit-converter.git
cd unit-converter
npm start            # runs: npx serve .
```

Any static server works, for example `python -m http.server`. There is nothing to install or build.

Run the tests (Node.js 20 or newer, no dependencies):

```bash
npm test
```

The tests check one of every unit against a hand-written reference value in its base unit, known relations (1 mi = 5280 ft, 1 gal = 231 in³, 1 tola = 12 masha, 8 kanal = 1 acre and more), temperature fixed points on all five scales, exact round trips for every unit pair in every category, number parsing and formatting, search, quick queries, saved settings and share links.

## Use the library in your own code

The conversion code is plain ES modules with no DOM access:

```js
import { getCategory, findUnit } from './js/lib/units.js';
import { convert } from './js/lib/convert.js';
import { parseNumber } from './js/lib/rational.js';
import { formatRational } from './js/lib/format.js';

const area = getCategory('area', { marla: '225' });
const kanal = findUnit(area, 'kanal');
const sqft = findUnit(area, 'ft2');

const result = convert(parseNumber('2.5'), kanal, sqft);
formatRational(result, { group: true }); // { text: '11,250', exact: true }
```

## Project structure

```
index.html            page, SEO tags and reference sections
css/style.css         dark and light themes, layout
js/lib/rational.js    exact fractions with BigInt, number parsing
js/lib/format.js      significant digits, decimal places, grouping
js/lib/units.js       unit tables and marla sizes
js/lib/convert.js     conversion through base units
js/lib/describe.js    readable temperature formulas
js/lib/search.js      unit search and "5 kg to lb" queries
js/lib/state.js       saved settings and share links
js/lib/shortcuts.js   keyboard shortcuts
js/ui/                DOM code: search box, table, theme, clipboard
js/main.js            wiring
tests/                node:test suites
```

## FAQ

### How many square feet are in 1 marla?

272.25 sq ft with the traditional revenue marla, 250 sq ft in some housing societies and 225 sq ft in Lahore (LDA). Pick the marla size that matches your area in the converter.

### How many marla make 1 kanal, and how many kanal make 1 acre?

1 kanal is always 20 marla. 8 kanal make exactly 1 acre (43,560 sq ft) only with the 272.25 sq ft marla; with a 225 sq ft marla an acre is 9.68 kanal.

### How many grams are in 1 tola of gold?

11.6638038 g. A 10 tola bar is 116.638038 g, and a troy ounce is exactly 8/3 tola.

### How do I convert Fahrenheit to Celsius?

°C = (°F − 32) × 5/9, so 98.6 °F is 37 °C. The converter shows the formula for every temperature pair and also handles Kelvin, Rankine and Réaumur.

### Why does my 1 TB drive show 931 GB in Windows?

Drive makers use 1 TB = 10¹² bytes; Windows divides by 1,024 and labels the result GB. 1 TB is 931.32 GiB.

### How are month and year defined?

As Gregorian calendar averages: a year of 365.2425 days and a month of one twelfth of that. A 365-day year and the Julian year (365.25 days) are listed too.

### Is it free, and does it work offline?

Yes. It is MIT licensed, makes no network requests and has no trackers, so once the page has loaded it works without a connection. Only your settings are kept, in this browser.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Built by [Asim Saleem](https://www.asimsaleem.dev)
