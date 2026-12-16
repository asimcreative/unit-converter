/**
 * The "in every unit" table.
 *
 * @param {{
 *   body: HTMLTableSectionElement,
 *   rows: { id: string, name: string, symbol: string, text: string, copyText: string }[],
 *   fromId: string,
 *   toId: string,
 *   onPick: (unitId: string) => void,
 *   onCopy: (text: string, label: string) => void,
 * }} config
 */
export function renderTable({ body, rows, fromId, toId, onPick, onCopy }) {
  const fragment = document.createDocumentFragment();
  for (const row of rows) {
    const tr = document.createElement('tr');
    if (row.id === fromId) tr.classList.add('is-from');
    if (row.id === toId) tr.classList.add('is-to');

    const unitCell = document.createElement('td');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'unit-pick';
    pick.setAttribute('aria-label', `Convert to ${row.name}`);
    if (row.id === toId) pick.setAttribute('aria-current', 'true');
    pick.append(row.name);
    if (row.symbol && row.symbol.toLowerCase() !== row.name.toLowerCase()) {
      const sym = document.createElement('span');
      sym.className = 'sym';
      sym.textContent = ` ${row.symbol}`;
      pick.append(sym);
    }
    pick.addEventListener('click', () => onPick(row.id));
    unitCell.append(pick);

    const valueCell = document.createElement('td');
    valueCell.textContent = row.text;

    const copyCell = document.createElement('td');
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'icon-btn';
    copy.setAttribute('aria-label', `Copy value in ${row.name}`);
    copy.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>';
    copy.addEventListener('click', () => onCopy(row.copyText, row.name));
    copyCell.append(copy);

    tr.append(unitCell, valueCell, copyCell);
    fragment.append(tr);
  }
  body.replaceChildren(fragment);
}
