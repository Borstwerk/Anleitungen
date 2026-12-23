/* Nachschlagewerk aller Plugins: suchen, nach Sorte filtern, Edition wählen. */
(() => {
  'use strict';

  const { storage, catalog } = window.Studio;
  const { editions, groups } = catalog;
  const MANUAL = 'https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/';
  const KINDS = [{ kind: '', label: 'Alle' }, { kind: 'instrument', label: 'Instrumente' }, { kind: 'effect', label: 'Effekte' }, { kind: 'tool', label: 'Werkzeuge' }, { kind: 'old', label: 'Ältere' }];
  const RANKS = editions.map(({ key }) => key);

  /** Merkt sich die gewählte Edition. */
  function createMemory(storageKey) {
    return {
      read() {
        const { ed } = storage.read(storageKey);
        return RANKS.includes(ed) ? ed : 'A';
      },
      write: (edition) => storage.write(storageKey, { ed: edition }),
    };
  }

  /**
   * @param {object} elements search, kinds, editions, editionText, count, list
   * @param {string} storageKey
   */
  function createCatalogView(elements, storageKey) {
    const memory = createMemory(storageKey);
    let edition = memory.read();
    let kind = '';

    const chips = KINDS.map(({ kind: value, label }) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: label });
      chip.addEventListener('click', () => { kind = value; render(); });
      elements.kinds.append(chip);
      return { chip, value };
    });

    editions.forEach(({ key, label }) => {
      const option = document.createElement('label');
      option.innerHTML = `<input type="radio" name="edition" value="${key}"><span>${label}</span>`;
      const input = option.firstChild;
      input.checked = key === edition;
      input.addEventListener('change', () => { edition = key; memory.write(key); render(); });
      elements.editions.append(option);
    });

    const rows = groups.flatMap((group) => {
      const section = document.createElement('section');
      section.innerHTML = `<h3>${group.title}</h3><ul></ul>`;
      elements.list.append(section);
      return group.plugins.map((plugin) => {
        const row = document.createElement('li');
        row.innerHTML = `<a href="${MANUAL}${plugin.page}">${plugin.name}</a> <small></small><p>${plugin.text}</p>`;
        section.lastChild.append(row);
        return { ...plugin, kind: group.kind, section, row, badge: row.querySelector('small'), haystack: `${plugin.name} ${group.title} ${plugin.text}`.toLowerCase() };
      });
    });

    const labelOf = (key) => editions.find((entry) => entry.key === key)?.label;
    const isIncluded = (plugin) => plugin.edition && RANKS.indexOf(plugin.edition) <= RANKS.indexOf(edition);

    function render() {
      const query = elements.search.value.trim().toLowerCase();
      const matches = rows.filter((row) => (kind ? row.kind === kind : row.kind !== 'old' || query) && row.haystack.includes(query));
      rows.forEach((row) => {
        row.row.hidden = !matches.includes(row);
        row.row.classList.toggle('is-missing', Boolean(row.edition) && !isIncluded(row));
        row.badge.textContent = describeEdition(row);
      });
      new Set(rows.map(({ section }) => section)).forEach((section) => { section.hidden = !matches.some((row) => row.section === section); });
      chips.forEach(({ chip, value }) => chip.setAttribute('aria-pressed', String(value === kind)));
      const { label, count, text } = editions.find(({ key }) => key === edition);
      elements.editionText.innerHTML = `<b>${label}: ${count} Plugins.</b> ${text}`;
      elements.count.textContent = matches.length
        ? `${matches.length} Einträge, ${matches.filter(isIncluded).length} davon in ${label}` : 'Nichts gefunden. Such nach einem kürzeren Wort.';
    }

    function describeEdition(plugin) {
      if (!plugin.edition) return 'älter, nicht mehr in der Liste';
      return plugin.edition === 'F' ? '' : `ab ${labelOf(plugin.edition)}`;
    }

    elements.search.addEventListener('input', render);
    render();
    return { render };
  }

  window.Studio.createCatalogView = createCatalogView;
})();
