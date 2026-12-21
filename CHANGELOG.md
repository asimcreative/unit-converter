# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## 1.0.1 - 2026-12-21

### Fixed

- Numbers written with lakh and crore commas, such as `1,00,000` or `12,50,000`, were refused as "not a number" in the value box and in quick questions. They are now read correctly.
- A shared area link made with the default 272.25 sq ft marla opened with the visitor's own saved marla size, so "10 marla" could show 2,250 sq ft instead of the 2,722.5 the sender saw. A link without `marla=` now always means the default size.
- `toNumber()` in `js/lib/rational.js` no longer returns 0 for small values whose numerator or denominator is too large for a double, such as (10^300 + 1) / 10^350, which is about 1e-50. It now scales by the size of the two parts instead of a fixed 40 digits.

## 1.0.0 - 2026-12-16

### Added

- Nine categories with 130+ units: length, weight, temperature, area, volume, speed, data, time, and gold & grain.
- Exact conversions with `BigInt` fractions; results are rounded once, when shown, and marked `=` (exact) or `≈` (rounded).
- Pakistani land units: marla, kanal, sarsai, murabba, acre (killa) and square yard (gaz), with a choice of 272.25, 250 or 225 sq ft marla or a custom size, and a note on regional differences.
- Gold and grain weights: tola, masha, ratti, seer, pao, chatak, the traditional 40 seer maund and the 40 kg trade maund.
- Temperature in Celsius, Fahrenheit, Kelvin, Rankine and Réaumur with readable formulas and a below-absolute-zero warning.
- Unit search by name, symbol or alias, and quick questions such as `10 tola to g` or `1 kanal in sq ft`.
- Input with grouping, scientific notation, fractions and mixed numbers.
- Precision in significant digits or decimal places, thousands grouping.
- Table of the value in every unit of the category, with per-row copy.
- Swap, copy, share links, keyboard shortcuts and saved settings.
- Dark and light themes, responsive layout down to 360px, accessible combobox search, high contrast and reduced motion support.
- `node:test` suites for every unit, conversion, parser and helper.
