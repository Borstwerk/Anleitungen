/* Abfragen: wählt das nächste Kürzel und urteilt. Gekonnte kommen seltener. */
(() => {
  'use strict';

  const { shortcutTable, notation } = window.Studio;
  const { areas, shortcuts } = shortcutTable;
  const KNOWN_WEIGHT = 3; // wie viel seltener ein Kürzel mit jedem Erfolg kommt

  const sets = [
    { id: 'start', label: 'Zehn für den Anfang', pool: shortcuts.filter(({ isStarter }) => isStarter) },
    ...areas.filter(({ id }) => id !== 'mouse').map((area) => ({ id: area.id, label: area.label, pool: shortcuts.filter((shortcut) => shortcut.area === area) })),
    { id: 'all', label: 'Alles', pool: shortcuts.filter(({ mouse }) => !mouse) },
  ];

  /** @param {Record<string, number>} known Erfolge je Kürzel */
  function createPractice(known, { onKnown }) {
    let set = sets[0];
    let task = null;
    let isClean = true; // noch ohne Fehler und ohne Hilfe

    const isKnown = ({ id }) => (known[id] ?? 0) > 0;

    function next() {
      const candidates = set.pool.filter((shortcut) => shortcut !== task);
      const weights = candidates.map(({ id }) => 1 / (1 + KNOWN_WEIGHT * (known[id] ?? 0)));
      let rest = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
      const index = weights.findIndex((weight) => (rest -= weight) <= 0);
      task = candidates.at(index);
      isClean = true;
      return task;
    }

    function rate(successes) {
      known[task.id] = successes;
      onKnown(known);
    }

    return {
      next,
      choose(id) { set = sets.find((entry) => entry.id === id) ?? sets[0]; return next(); },
      /** Nimmt eine Kombination als Antwort. Ein Erfolg zählt nur beim ersten Versuch. */
      answer(combo, system) {
        const name = notation.comboName(combo);
        const isRight = notation.combosOf(task, system).some((expected) => notation.comboName(expected) === name);
        if (!isRight) this.giveUp();
        else if (isClean) rate((known[task.id] ?? 0) + 1);
        return isRight;
      },
      giveUp() {
        isClean = false;
        rate(0);
      },
      reset() {
        for (const { id } of set.pool) delete known[id];
        onKnown(known);
      },
      get task() { return task; },
      get setId() { return set.id; },
      score: () => ({ known: set.pool.filter(isKnown).length, total: set.pool.length }),
    };
  }

  Object.assign(window.Studio, { createPractice, practiceSets: sets });
})();
