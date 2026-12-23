/* Speicher des Spickzettels. Unbrauchbare Werte werden durch Vorgaben ersetzt. */
(() => {
  'use strict';

  const { storage, shortcutTable, practiceSets } = window.Studio;
  const areaIds = shortcutTable.areas.map(({ id }) => id);

  function createSheetStore(key) {
    return {
      load() {
        const { sym, cats, known, set, sound } = storage.read(key);
        const areas = Array.isArray(cats) ? areaIds.filter((id) => cats.includes(id)) : [];
        const successes = Object.entries(known && typeof known === 'object' ? known : {}).filter(([, value]) => Number.isFinite(value) && value >= 0);
        return {
          hasSymbols: sym === true,
          areas: areas.length ? areas : areaIds,
          known: Object.fromEntries(successes),
          set: practiceSets.some(({ id }) => id === set) ? set : practiceSets[0].id,
          hasSound: sound !== false,
        };
      },
      saveSymbols: (sym) => storage.write(key, { sym }),
      saveAreas: (cats) => storage.write(key, { cats }),
      saveKnown: (known) => storage.write(key, { known }),
      saveSet: (set) => storage.write(key, { set }),
      saveSound: (sound) => storage.write(key, { sound }),
    };
  }

  window.Studio.createSheetStore = createSheetStore;
})();
