/*
 * Das Stück für die Rille „Stems“. Die Decks spielen nur ganze Songs, deshalb wird es fertig gemischt
 * und in die ersten 32 Schläge von Song A gepresst. Dieses Intro braucht auf der Platte sonst niemand.
 */
(() => {
  'use strict';

  const { STEMS, stemParts, PIECE_BEATS } = window.Studio;
  const { partsOf } = stemParts;

  const LEVEL = 0.7; // auf die Lautheit der anderen Rillen abgeglichen
  const FADE = 0.004 * STEMS.rate;
  const BODY = ['drums', 'bass', 'music'];
  const SECTION = PIECE_BEATS / 4;
  /** Was nacheinander zu hören ist, je acht Schläge. */
  const SECTIONS = [partsOf('a'), partsOf('a', ...BODY), [...partsOf('a', 'vocals'), ...partsOf('b', ...BODY)], partsOf('b')];

  const sampleAt = (beat) => Math.round(((beat * 60) / STEMS.tempo) * STEMS.rate);

  /**
   * @param {{ channels: Float32Array[] }} song wird am Anfang überschrieben
   * @param {Map<string, { channels: Float32Array[] }>} stems
   */
  function pressStemPiece(song, stems) {
    song.channels.forEach((target, side) => {
      target.fill(0, 0, sampleAt(PIECE_BEATS));
      SECTIONS.forEach((ids, index) => {
        const [from, to] = [sampleAt(index * SECTION), sampleAt((index + 1) * SECTION)];
        ids.forEach((id) => {
          const loop = stems.get(id).channels[side];
          for (let i = from; i < to; i++) {
            const edge = Math.min(1, (i - from) / FADE, (to - i) / FADE); // ohne Knacken an den Schnitten
            target[i] += loop[i % loop.length] * edge * LEVEL;
          }
        });
      });
    });
  }

  window.Studio.pressStemPiece = pressStemPiece;
})();
