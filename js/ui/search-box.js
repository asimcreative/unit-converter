/**
 * Accessible combobox for the unit search (WAI-ARIA combobox with a
 * listbox popup). The caller supplies the options for a query; this module
 * only handles rendering, the keyboard and focus.
 *
 * @typedef {{ main: string, sub?: string, tag?: string, run: () => void }} SearchOption
 */

/**
 * @param {{
 *   input: HTMLInputElement,
 *   list: HTMLUListElement,
 *   options: (query: string) => SearchOption[],
 *   onDone?: () => void,
 * }} config
 */
export function createSearchBox({ input, list, options, onDone }) {
  /** @type {SearchOption[]} */
  let current = [];
  let active = -1;

  const close = () => {
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    current = [];
    active = -1;
  };

  /** @param {number} index */
  const highlight = (index) => {
    active = index;
    const items = list.querySelectorAll('[role="option"]');
    items.forEach((item, i) => item.setAttribute('aria-selected', String(i === index)));
    const item = items[index];
    if (item) {
      input.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };

  /** @param {number} index */
  const choose = (index) => {
    const option = current[index];
    if (!option) return;
    option.run();
    input.value = '';
    close();
    onDone?.();
  };

  const render = () => {
    const query = input.value;
    if (!query.trim()) {
      close();
      return;
    }
    current = options(query);
    list.replaceChildren();

    if (!current.length) {
      const empty = document.createElement('li');
      empty.className = 'opt-empty';
      empty.textContent = 'No units found. Try a name like "kanal" or a question like "5 kg to lb".';
      list.append(empty);
    }

    current.forEach((option, index) => {
      const item = document.createElement('li');
      item.id = `search-opt-${index}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');

      const main = document.createElement('span');
      main.className = 'opt-main';
      main.textContent = option.main;
      if (option.sub) {
        const sub = document.createElement('span');
        sub.className = 'opt-sub';
        sub.textContent = ` ${option.sub}`;
        main.append(sub);
      }
      item.append(main);

      if (option.tag) {
        const tag = document.createElement('span');
        tag.className = 'opt-tag';
        tag.textContent = option.tag;
        item.append(tag);
      }

      // mousedown keeps focus in the input; click does the work.
      item.addEventListener('mousedown', (event) => event.preventDefault());
      item.addEventListener('click', () => choose(index));
      list.append(item);
    });

    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    highlight(current.length ? 0 : -1);
  };

  input.addEventListener('input', render);
  input.addEventListener('focus', () => {
    if (input.value.trim()) render();
  });
  input.addEventListener('blur', () => close());

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (list.hidden) render();
      else if (current.length) highlight((active + 1) % current.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (current.length) highlight((active - 1 + current.length) % current.length);
    } else if (event.key === 'Home' && !list.hidden && current.length) {
      event.preventDefault();
      highlight(0);
    } else if (event.key === 'End' && !list.hidden && current.length) {
      event.preventDefault();
      highlight(current.length - 1);
    } else if (event.key === 'Enter') {
      if (!list.hidden && active >= 0) {
        event.preventDefault();
        choose(active);
      }
    } else if (event.key === 'Escape') {
      if (!list.hidden) {
        event.preventDefault();
        close();
      } else if (input.value) {
        event.preventDefault();
        input.value = '';
      }
    }
  });

  return { close };
}
