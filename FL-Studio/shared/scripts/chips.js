/* Reihe kleiner Knöpfe, von denen einer oder mehrere gedrückt sein können. */
(() => {
  'use strict';

  /**
   * @template {{ label: string }} Entry
   * @param {HTMLElement} container
   * @param {Entry[]} entries
   * @param {(entry: Entry) => void} onPress
   * @returns {(Entry & { chip: HTMLButtonElement })[]}
   */
  function createChips(container, entries, onPress) {
    return entries.map((entry) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = entry.label;
      chip.addEventListener('click', () => onPress(entry));
      container.append(chip);
      return { ...entry, chip };
    });
  }

  window.Studio.createChips = createChips;
})();
