import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isTextField, shortcutFor } from '../js/lib/shortcuts.js';

describe('shortcutFor', () => {
  it('"/" opens the search outside fields only', () => {
    assert.equal(shortcutFor({ key: '/' }), 'search');
    assert.equal(shortcutFor({ key: '/', inField: true }), null);
    assert.equal(shortcutFor({ key: '/', ctrlKey: true }), null);
  });

  it('Alt+S swaps and Alt+C copies, even inside fields', () => {
    assert.equal(shortcutFor({ key: 's', code: 'KeyS', altKey: true }), 'swap');
    assert.equal(shortcutFor({ key: 'c', code: 'KeyC', altKey: true, inField: true }), 'copy');
  });

  it('uses the physical key when Alt changes the character (macOS)', () => {
    assert.equal(shortcutFor({ key: 'ß', code: 'KeyS', altKey: true }), 'swap');
    assert.equal(shortcutFor({ key: 'ç', code: 'KeyC', altKey: true }), 'copy');
    assert.equal(shortcutFor({ key: 'S', altKey: true }), 'swap');
  });

  it('ignores repeats, other modifiers and other keys', () => {
    assert.equal(shortcutFor({ key: 's', code: 'KeyS', altKey: true, repeat: true }), null);
    assert.equal(shortcutFor({ key: 's', code: 'KeyS', altKey: true, ctrlKey: true }), null);
    assert.equal(shortcutFor({ key: 'S', code: 'KeyS', altKey: true, shiftKey: true }), null);
    assert.equal(shortcutFor({ key: 's', code: 'KeyS', metaKey: true }), null);
    assert.equal(shortcutFor({ key: 'x', code: 'KeyX', altKey: true }), null);
    assert.equal(shortcutFor({ key: 's' }), null);
    assert.equal(shortcutFor({ key: 'Enter' }), null);
  });
});

describe('isTextField', () => {
  it('detects fields where typing happens', () => {
    assert.ok(isTextField({ tagName: 'INPUT', type: 'text' }));
    assert.ok(isTextField({ tagName: 'input', type: 'search' }));
    assert.ok(isTextField({ tagName: 'INPUT' }));
    assert.ok(isTextField({ tagName: 'TEXTAREA' }));
    assert.ok(isTextField({ tagName: 'SELECT' }));
    assert.ok(isTextField({ tagName: 'DIV', isContentEditable: true }));
  });

  it('ignores buttons, checkboxes and nothing', () => {
    assert.ok(!isTextField({ tagName: 'INPUT', type: 'checkbox' }));
    assert.ok(!isTextField({ tagName: 'BUTTON' }));
    assert.ok(!isTextField(null));
    assert.ok(!isTextField({}));
  });
});
