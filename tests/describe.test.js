import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { affineFormula } from '../js/lib/describe.js';
import { findUnit, getCategory } from '../js/lib/units.js';

/** @param {string} c @param {string} a @param {string} b */
const formula = (c, a, b) => {
  const category = /** @type {any} */ (getCategory(c));
  return affineFormula(/** @type {any} */ (findUnit(category, a)), /** @type {any} */ (findUnit(category, b)));
};

describe('affineFormula', () => {
  it('writes the familiar temperature rules', () => {
    assert.equal(formula('temperature', 'C', 'F'), '°F = °C × 1.8 + 32');
    assert.equal(formula('temperature', 'F', 'C'), '°C = (°F − 32) × 5/9');
    assert.equal(formula('temperature', 'C', 'K'), 'K = °C + 273.15');
    assert.equal(formula('temperature', 'K', 'C'), '°C = K − 273.15');
    assert.equal(formula('temperature', 'F', 'R'), '°R = °F + 459.67');
  });

  it('returns null when there is no offset', () => {
    assert.equal(formula('temperature', 'K', 'R'), null);
    assert.equal(formula('length', 'ft', 'm'), null);
    assert.equal(formula('temperature', 'C', 'C'), null);
    assert.equal(formula('temperature', 'C', 'Re'), null);
  });

  it('handles awkward pairs', () => {
    assert.equal(formula('temperature', 'K', 'F'), '°F = K × 1.8 − 459.67');
    assert.equal(formula('temperature', 'Re', 'F'), '°F = °Ré × 2.25 + 32');
    assert.equal(formula('temperature', 'F', 'Re'), '°Ré = (°F − 32) × 4/9');
  });
});
