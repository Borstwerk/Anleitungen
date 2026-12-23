/* Speicher der angehakten Ziele. Unbekannte Kürzel fallen weg. */
(() => {
  'use strict';

  const { storage, goals } = window.Studio;
  const DEFAULT_GOALS = ['beats', 'rec', 'tune', 'stems', 'chops'];

  window.Studio.createEditionStore = (key) => ({
    loadGoals() {
      const saved = storage.read(key).goals;
      return Array.isArray(saved) ? goals.map(({ id }) => id).filter((id) => saved.includes(id)) : DEFAULT_GOALS;
    },
    saveGoals: (chosen) => storage.write(key, { goals: chosen }),
  });
})();
