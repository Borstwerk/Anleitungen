/* Die Wegweiser neben dem Pult: Nummern, Text und Link zur gewählten Station. Weiß nichts von 3D. */
(() => {
  'use strict';

  const { createChips } = window.Studio;

  /**
   * @param {{ steps, title, text, open, close }} elements
   * @param {object[]} stations mit `folder`, `title`, `number` und `desk`
   * @param {() => void} onChange nach jedem Wechsel
   */
  function createGuide(elements, stations, onChange) {
    let chosen = null; // Station oder null, dann sind die Wegweiser weg

    const chips = createChips(elements.steps, stations.map((station) => ({ ...station, label: String(station.number) })), ({ folder }) => open(folder));
    chips.forEach(({ chip, title, number, color }) => {
      chip.setAttribute('aria-label', `Station ${number}: ${title}`);
      chip.style.setProperty('--sign', color);
    });

    function show() {
      if (!chosen) return;
      const { folder, title, number, desk } = chosen;
      elements.title.textContent = title;
      elements.text.textContent = desk.why;
      elements.open.textContent = `Station ${number} öffnen`;
      elements.open.href = `../${folder}/index.html`;
      chips.forEach((entry) => entry.chip.setAttribute('aria-current', entry.folder === folder ? 'step' : 'false'));
    }

    /** @param {string} [folder] ohne Angabe die erste Station */
    function open(folder = stations[0].folder) {
      chosen = stations.find((station) => station.folder === folder) ?? chosen;
      show();
      onChange();
    }

    function close() {
      chosen = null;
      onChange();
    }

    elements.close.addEventListener('click', close);

    return {
      open, close,
      has: (folder) => stations.some((station) => station.folder === folder),
      get isOpen() { return Boolean(chosen); },
      get folder() { return chosen?.folder ?? null; },
    };
  }

  window.Studio.createGuide = createGuide;
})();
