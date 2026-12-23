/* Aufteilung einer Klaviatur: welche Taste ist schwarz, wo liegt ihre Mitte? Gilt für 3D, Papier und HTML. */
(() => {
  'use strict';

  const WHITE_BEFORE = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]; // weiße Tasten links davon in der Oktave
  const BLACK = [1, 3, 6, 8, 10];
  const WHITES_PER_OCTAVE = 7;

  /**
   * @param {number} lowest tiefste Taste, muss ein C sein
   * @param {number} octaves
   * @returns {{ whites: number, keys: { note, isBlack, center }[] }} `center` in weißen Tastenbreiten von links
   */
  function createKeyRange(lowest, octaves) {
    const keys = Array.from({ length: octaves * 12 }, (_, index) => {
      const pitch = index % 12;
      const isBlack = BLACK.includes(pitch);
      const before = Math.floor(index / 12) * WHITES_PER_OCTAVE + WHITE_BEFORE[pitch];
      return { note: lowest + index, isBlack, center: before + (isBlack ? 0 : 0.5) };
    });
    return { whites: octaves * WHITES_PER_OCTAVE, keys };
  }

  window.Studio.createKeyRange = createKeyRange;
})();
