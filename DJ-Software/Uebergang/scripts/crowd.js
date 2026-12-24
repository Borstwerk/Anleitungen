/* Die Gäste: Wer zu hören ist, auf dessen Zug wird getanzt. Beim Überblenden steigt einer nach dem anderen um. */
(() => {
  'use strict';

  /** Platz in Takten links oder rechts von „Jetzt“ und Farbe. */
  const PLACES = [
    [-4.6, '#ee6a34'], [-3.5, '#a9d6bf'], [0.9, '#f0e2c4'], [1.8, '#8fbcd6'], [2.7, '#ee6a34'], [3.6, '#b7a0d8'], [4.5, '#a9d6bf'],
  ];
  /** Reihenfolge, in der umgestiegen wird. */
  const ORDER = [3, 1, 5, 0, 4, 2, 6];
  const SLACK = 0.03; // damit niemand hin und her springt

  function createCrowd() {
    const guests = PLACES.map(([x, color]) => ({ x, color, isOnB: false }));

    /** @param {{ a: number, b: number }} levels hörbare Lautstärke je Song */
    function update({ a, b }) {
      if (a + b < 0.02) return guests; // bei Stille bleibt jeder, wo er ist
      const share = b / (a + b);
      guests.forEach((guest, index) => {
        const turn = (ORDER.indexOf(index) + 0.5) / PLACES.length;
        guest.isOnB = share > turn + (guest.isOnB ? -SLACK : SLACK);
      });
      return guests;
    }

    return { guests, update };
  }

  window.Studio.createCrowd = createCrowd;
})();
