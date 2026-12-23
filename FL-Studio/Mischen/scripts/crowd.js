/* Wer auf der Bühne wo steht. Figuren mit demselben Platz schieben sich gegenseitig beiseite, so wird Gedränge sichtbar. */
(() => {
  'use strict';

  const ROUNDS = 40;
  const TIE_BREAK = 2.4; // Bogenmaß je Figur, damit genau gleiche Plätze in verschiedene Richtungen ausweichen
  const DEPTH_SHARE = 0.1; // Ausgewichen wird vor allem zur Seite. Vorn und hinten bedeutet Lautstärke und soll stimmen.

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /**
   * @param {{ x: number, z: number, isFixed: boolean }[]} wishes gewünschte Plätze
   * @param {{ left, right, back, front }} floor
   * @param {number} distance Mindestabstand
   * @returns {{ x: number, z: number }[]}
   */
  function spreadCrowd(wishes, floor, distance) {
    const places = wishes.map(({ x, z }) => ({ x, z }));
    for (let round = 0; round < ROUNDS; round++) {
      let isCrowded = false;
      places.forEach((a, first) => places.slice(first + 1).forEach((b, offset) => {
        const second = first + 1 + offset;
        const gap = Math.hypot(b.x - a.x, b.z - a.z);
        if (gap >= distance - 0.01) return;
        isCrowded = true;
        const angle = gap > 0.01 ? Math.atan2(b.z - a.z, b.x - a.x) : first * TIE_BREAK + second;
        const [holdsA, holdsB] = [wishes[first].isFixed, wishes[second].isFixed];
        const push = (distance - gap) * 0.5;
        const move = (place, amount) => {
          place.x = clamp(place.x + Math.cos(angle) * amount, floor.left, floor.right);
          place.z = clamp(place.z + Math.sin(angle) * amount * DEPTH_SHARE, floor.back, floor.front);
        };
        if (!holdsA) move(a, holdsB ? -2 * push : -push);
        if (!holdsB) move(b, holdsA ? 2 * push : push);
      }));
      if (!isCrowded) break;
    }
    return places;
  }

  window.Studio.spreadCrowd = spreadCrowd;
})();
