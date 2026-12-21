import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_VALUE_LENGTH,
  applyHash,
  defaultState,
  normalizeState,
  parseState,
  stateToHash,
  swapUnits,
  switchCategory,
  validMarla,
} from '../js/lib/state.js';

describe('defaultState', () => {
  it('starts with 1 metre in feet, 10 significant digits and grouping', () => {
    assert.deepEqual(defaultState(), {
      category: 'length',
      from: 'm',
      to: 'ft',
      value: '1',
      mode: 'sig',
      digits: 10,
      group: true,
      marla: '272.25',
      pairs: {},
    });
  });
});

describe('normalizeState', () => {
  it('keeps valid values', () => {
    const state = normalizeState({
      category: 'area',
      from: 'kanal',
      to: 'marla',
      value: '2.5',
      mode: 'dp',
      digits: 2,
      group: false,
      marla: '225',
      pairs: { mass: { from: 'lb', to: 'kg' } },
    });
    assert.deepEqual(state, {
      category: 'area',
      from: 'kanal',
      to: 'marla',
      value: '2.5',
      mode: 'dp',
      digits: 2,
      group: false,
      marla: '225',
      pairs: { mass: { from: 'lb', to: 'kg' } },
    });
  });

  it('falls back to defaults for junk', () => {
    for (const raw of [null, undefined, 42, 'x', [], {}]) {
      assert.deepEqual(normalizeState(raw), defaultState());
    }
  });

  it('drops unknown categories, units and pairs', () => {
    const state = normalizeState({
      category: 'nope',
      from: 'kanal',
      to: 'ft',
      pairs: { length: { from: 'm', to: 'parsec' }, area: { from: 'marla', to: 'kanal' }, bogus: { from: 'a', to: 'b' } },
    });
    assert.equal(state.category, 'length');
    assert.equal(state.from, 'm');
    assert.equal(state.to, 'ft');
    assert.deepEqual(state.pairs, { area: { from: 'marla', to: 'kanal' } });
  });

  it('uses the remembered pair, then the category default, when units do not fit', () => {
    assert.deepEqual(
      (({ from, to }) => ({ from, to }))(normalizeState({ category: 'mass', from: 'm', to: 'ft', pairs: { mass: { from: 'st', to: 'kg' } } })),
      { from: 'st', to: 'kg' },
    );
    assert.deepEqual(
      (({ from, to }) => ({ from, to }))(normalizeState({ category: 'temperature', from: 1, to: 2 })),
      { from: 'C', to: 'F' },
    );
  });

  it('clamps digits and rejects bad modes, values and marla sizes', () => {
    const state = normalizeState({ mode: 'fancy', digits: 500, value: 'x'.repeat(MAX_VALUE_LENGTH + 1), group: 'yes', marla: '5' });
    assert.equal(state.mode, 'sig');
    assert.equal(state.digits, 30);
    assert.equal(state.value, '1');
    assert.equal(state.group, true);
    assert.equal(state.marla, '272.25');
    assert.equal(normalizeState({ mode: 'dp', digits: -4 }).digits, 0);
    assert.equal(normalizeState({ mode: 'dp' }).digits, 4);
  });

  it('keeps any text value so a half-typed number survives a reload', () => {
    assert.equal(normalizeState({ value: '12.' }).value, '12.');
    assert.equal(normalizeState({ value: '' }).value, '');
  });
});

describe('validMarla', () => {
  it('accepts presets and sensible custom sizes', () => {
    for (const ok of ['272.25', '250', '225', '270', '300.5', '1000']) assert.ok(validMarla(ok), ok);
  });
  it('rejects everything else', () => {
    for (const bad of ['', '0', '99', '1001', '-250', '250sqft', '2.5e2', 250, null]) assert.ok(!validMarla(bad), String(bad));
  });
});

describe('parseState', () => {
  it('reads saved JSON and survives broken storage', () => {
    assert.equal(parseState(JSON.stringify({ category: 'time', from: 'h', to: 's' })).to, 's');
    assert.deepEqual(parseState(null), defaultState());
    assert.deepEqual(parseState('{not json'), defaultState());
  });
});

describe('switchCategory and swapUnits', () => {
  it('remembers the pair of the category being left', () => {
    let state = normalizeState({ category: 'length', from: 'km', to: 'mi' });
    state = switchCategory(state, 'mass');
    assert.equal(state.category, 'mass');
    assert.deepEqual([state.from, state.to], ['kg', 'lb']);
    state = switchCategory(state, 'length');
    assert.deepEqual([state.from, state.to], ['km', 'mi']);
  });

  it('ignores unknown categories', () => {
    const state = defaultState();
    assert.equal(switchCategory(state, 'nope'), state);
  });

  it('swaps from and to', () => {
    const state = swapUnits(defaultState());
    assert.deepEqual([state.from, state.to], ['ft', 'm']);
  });
});

describe('share links', () => {
  it('round-trips through the URL hash', () => {
    const original = normalizeState({ category: 'area', from: 'kanal', to: 'ft2', value: '1 1/2', marla: '225' });
    const hash = stateToHash(original);
    assert.equal(hash, '#c=area&f=kanal&t=ft2&v=1+1%2F2&marla=225');
    const restored = applyHash(hash, defaultState());
    assert.equal(restored.category, 'area');
    assert.equal(restored.from, 'kanal');
    assert.equal(restored.to, 'ft2');
    assert.equal(restored.value, '1 1/2');
    assert.equal(restored.marla, '225');
  });

  it('opens a link without a marla size with the default, not the last size used', () => {
    const sent = normalizeState({ category: 'area', from: 'marla', to: 'ft2', value: '10' });
    const visitor = normalizeState({ marla: '225' });
    assert.equal(applyHash(stateToHash(sent), visitor).marla, '272.25');
    // Links to other categories do not touch the saved size.
    assert.equal(applyHash('#c=length&f=m&t=ft&v=1', visitor).marla, '225');
  });

  it('leaves the default marla out of the link', () => {
    assert.equal(stateToHash(normalizeState({ category: 'area', from: 'marla', to: 'ft2', value: '5' })), '#c=area&f=marla&t=ft2&v=5');
  });

  it('ignores empty or invalid hashes', () => {
    const state = defaultState();
    assert.equal(applyHash('', state), state);
    assert.equal(applyHash('#c=nope', state), state);
    assert.equal(applyHash('#hello', state), state);
    const partial = applyHash('#c=mass&f=parsec', state);
    assert.deepEqual([partial.category, partial.from, partial.to], ['mass', 'kg', 'lb']);
  });
});
