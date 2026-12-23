/* Die gedruckte Liste: nach Bereichen, mit Suche und Filter. */
(() => {
  'use strict';

  const { shortcutTable, notation, createChips, guideUrl } = window.Studio;
  const { areas, shortcuts } = shortcutTable;

  /**
   * @param {{ search: HTMLInputElement, chips: HTMLElement, count: HTMLElement, groups: HTMLElement }} elements
   * @param {{ areas: string[], onAreas: (areas: string[]) => void }} options
   */
  function createKeyList({ search, chips, count, groups }, { areas: chosenAreas, onAreas }) {
    let chosen = chosenAreas;
    let look = { system: 'macOS', hasSymbols: false };
    const texts = new Map(shortcuts.map((shortcut) => [shortcut, notation.searchText(shortcut)]));
    const areaChips = createChips(chips, areas, ({ id }) => toggle(id));

    /** Mindestens ein Bereich bleibt gewählt. */
    function toggle(id) {
      const next = chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id];
      chosen = next.length ? next : [id];
      onAreas(chosen);
      render();
    }

    const rowHtml = (shortcut) => `<tr><td>${notation.shortcutHtml(shortcut, look.system, look.hasSymbols)}</td><td>${shortcut.text}</td></tr>`;

    const groupHtml = ({ label, guide }, rows) => `
      <section class="group">
        <h3>${label}</h3>
        <p>Erklärt in <a href="${guideUrl(guide.folder)}">${guide.title}</a></p>
        <table><thead class="visually-hidden"><tr><th scope="col">Tasten</th><th scope="col">Wirkung</th></tr></thead><tbody>${rows.map(rowHtml).join('')}</tbody></table>
      </section>`;

    function render() {
      const query = notation.simplify(search.value);
      const found = shortcuts.filter((shortcut) => chosen.includes(shortcut.area.id) && texts.get(shortcut).includes(query));
      groups.innerHTML = areas.map((area) => ({ area, rows: found.filter((shortcut) => shortcut.area === area) }))
        .filter(({ rows }) => rows.length).map(({ area, rows }) => groupHtml(area, rows)).join('');
      areaChips.forEach(({ id, chip }) => chip.setAttribute('aria-pressed', chosen.includes(id)));
      count.textContent = found.length ? `${found.length} von ${shortcuts.length} Einträgen` : 'Nichts gefunden. Probier ein anderes Wort, etwa „Marker“ oder „quantize“, oder wähl mehr Bereiche.';
    }

    search.addEventListener('input', render);

    return {
      show(next) {
        look = next;
        render();
      },
    };
  }

  window.Studio.createKeyList = createKeyList;
})();
