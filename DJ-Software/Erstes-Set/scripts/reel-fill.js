/* Was auf den Spulen liegt: links das Band, das noch kommt, rechts das, was schon durchgelaufen ist. */
(() => {
  'use strict';

  const { reelMap, segmentsOf, TAPE_LENGTH } = window.Studio;
  const { BLANK, SILENCE } = reelMap;

  const colorOf = ({ song }) => song?.color ?? SILENCE;

  /**
   * @param {object | null} tape
   * @param {number} position Sekunden, die schon rechts liegen
   */
  function fillReels(tape, position) {
    const pieces = tape ? segmentsOf(tape) : [];
    const length = tape?.length ?? 0;
    const passed = pieces.filter(({ from }) => from < position);
    const ahead = pieces.filter(({ to }) => to > position);
    return {
      // Von innen nach außen. Links liegt das Ende des Bands ganz innen.
      reels: [
        [{ seconds: TAPE_LENGTH - length, color: BLANK }, ...ahead.map((piece) => ({ seconds: piece.to - Math.max(piece.from, position), color: colorOf(piece) })).reverse()],
        passed.map((piece) => ({ seconds: Math.min(piece.to, position) - piece.from, color: colorOf(piece) })),
      ],
      tapeColor: passed.length ? colorOf(passed.at(-1)) : BLANK,
    };
  }

  window.Studio.fillReels = fillReels;
})();
