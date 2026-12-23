/*
 * Preise von der Preisseite von Image-Line, in Euro. Beim Aktualisieren nur diese Datei ändern:
 * neues Datum, `now` und, falls gerade eine Aktion läuft, `regular`.
 */
(() => {
  'use strict';

  window.Studio.editionPrices = {
    date: '23.12.2026',
    source: 'https://www.image-line.com/fl-studio/pricing',
    prices: {
      F: { now: 99, regular: 99 },
      P: { now: 169, regular: 229 },
      S: { now: 239, regular: 319 },
      A: { now: 269, regular: 539 },
    },
  };
})();
