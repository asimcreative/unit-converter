/**
 * Maps a key press to an action.
 *
 * - "/" jumps to the unit search (not while typing in a field).
 * - Alt+S swaps the units, Alt+C copies the result. Both work everywhere,
 *   including inside the value box, and ignore key repeat.
 * - Escape is handled by the search box itself.
 *
 * @typedef {object} KeyInfo
 * @property {string} key
 * @property {string} [code]       Physical key, so Alt+S works on layouts where Alt changes the character.
 * @property {boolean} [ctrlKey]
 * @property {boolean} [metaKey]
 * @property {boolean} [altKey]
 * @property {boolean} [shiftKey]
 * @property {boolean} [repeat]
 * @property {boolean} [inField]   Focus is in a text-like field.
 *
 * @param {KeyInfo} info
 * @returns {'search' | 'swap' | 'copy' | null}
 */
export function shortcutFor(info) {
  if (info.ctrlKey || info.metaKey || info.repeat) return null;

  if (info.altKey && !info.shiftKey) {
    const letter = info.code ? info.code.replace(/^Key/, '').toLowerCase() : info.key.toLowerCase();
    if (letter === 's') return 'swap';
    if (letter === 'c') return 'copy';
    return null;
  }

  if (!info.altKey && info.key === '/' && !info.inField) return 'search';
  return null;
}

/** Input types where letters are typed rather than toggled. */
const TEXT_INPUTS = new Set(['text', 'number', 'search', 'email', 'url', 'tel', 'password']);

/**
 * @param {{ tagName?: string, type?: string, isContentEditable?: boolean } | null} el
 */
export function isTextField(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return TEXT_INPUTS.has((el.type || 'text').toLowerCase());
  return Boolean(el.isContentEditable);
}
