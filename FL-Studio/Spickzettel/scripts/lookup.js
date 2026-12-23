/* Rückwärts nachschlagen: Was tut diese Kombination, und welche Tasten führen von hier aus weiter? */
(() => {
  'use strict';

  const { shortcutTable, notation } = window.Studio;

  function createLookup(system) {
    const byCombo = new Map();
    const combos = [];
    for (const shortcut of shortcutTable.shortcuts) {
      for (const combo of notation.combosOf(shortcut, system)) {
        const name = notation.comboName(combo);
        byCombo.set(name, [...(byCombo.get(name) ?? []), shortcut]);
        combos.push(combo);
      }
    }

    return {
      /** Kürzel, die diese Kombination auslöst, in der Reihenfolge der Bereiche. */
      meanings: (combo) => byCombo.get(notation.comboName(combo)) ?? [],
      /** Tasten, die mit genau diesen gehaltenen Tasten etwas tun, dazu Umschalttasten, die noch passen. */
      usefulKeys(held) {
        const matching = combos.filter(({ modifiers }) => held.every((modifier) => modifiers.includes(modifier)));
        return new Set(matching.flatMap(({ modifiers, key }) => (modifiers.length === held.length ? [key] : modifiers)));
      },
    };
  }

  window.Studio.createLookup = createLookup;
})();
