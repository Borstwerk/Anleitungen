/*
 * Was auf dem Brett liegt: 32 Plätze, je leer (null) oder mit einer Scheibe belegt: { slice, pitch, isReversed }.
 * `pitch` in Halbtönen.
 */
(() => {
  'use strict';

  const { STEPS } = window.Studio;

  const put = (slice, settings) => ({ slice, pitch: 0, isReversed: false, ...settings });
  const emptyBoard = () => new Array(STEPS).fill(null);

  function original(slices) {
    const board = emptyBoard();
    slices.forEach(({ step }, index) => { if (step < STEPS) board[step] ??= put(index); });
    return board;
  }

  /** Belegt dieselben Plätze wie im Original, aber mit anderen Scheiben. */
  function reorder(slices, pick) {
    const board = original(slices);
    const order = board.filter(Boolean).map(({ slice }) => slice);
    let next = 0;
    return board.map((place) => (place ? put(pick(order, next++)) : null));
  }

  function stutter(slices) {
    const board = original(slices);
    for (let half = 8; half < STEPS; half += 16) {
      const first = board.slice(half, half + 8).find(Boolean);
      if (first) for (let step = 0; step < 8; step++) board[half + step] = step % 2 ? null : { ...first };
    }
    return board;
  }

  const halftime = (slices) => original(slices).slice(0, STEPS / 2).flatMap((place) => [place, null]);

  /** Fertige Umbauten. `from` nennt die Stelle in der Aufnahme, so passen sie zu jedem Schnitt. */
  const RECIPES = {
    beat: {
      tempo: 160,
      steps: [
        { at: 0, from: 0 }, { at: 4, from: 4 }, { at: 7, from: 9 }, { at: 9, from: 9 }, { at: 10, from: 10 }, { at: 12, from: 12 }, { at: 14, from: 7 },
        { at: 16, from: 0 }, { at: 18, from: 18 }, { at: 20, from: 4 }, { at: 23, from: 9 }, { at: 24, from: 28, pitch: 3 }, { at: 26, from: 28, pitch: 3 },
        { at: 28, from: 12 }, { at: 30, from: 28, pitch: -5, isReversed: true },
      ],
    },
    piano: {
      tempo: 84,
      steps: [
        { at: 0, from: 16 }, { at: 3, from: 20 }, { at: 6, from: 6 }, { at: 8, from: 26 }, { at: 12, from: 3, pitch: -2 }, { at: 14, from: 14 },
        { at: 16, from: 0 }, { at: 19, from: 3 }, { at: 22, from: 6 }, { at: 24, from: 26, pitch: 2 }, { at: 28, from: 20, pitch: -5 }, { at: 30, from: 0, isReversed: true },
      ],
    },
    voice: {
      tempo: 104,
      steps: [
        { at: 0, from: 8 }, { at: 3, from: 8 }, { at: 6, from: 4, pitch: 5 }, { at: 8, from: 0 }, { at: 11, from: 6, pitch: 3 }, { at: 14, from: 4 },
        { at: 16, from: 8, pitch: 3 }, { at: 19, from: 8, pitch: 3 }, { at: 22, from: 16 }, { at: 24, from: 24, pitch: 7 }, { at: 28, from: 24, isReversed: true },
      ],
    },
  };

  function followRecipe(slices, source) {
    const board = emptyBoard();
    const sliceAt = (step) => Math.max(slices.findLastIndex((slice) => slice.step <= step), 0);
    RECIPES[source].steps.forEach(({ at, from, ...settings }) => { board[at] = put(sliceAt(from), settings); });
    return board;
  }

  /** `arrange(slices, source)` belegt das Brett neu. */
  const patterns = [
    { name: 'original', label: 'Original', arrange: original },
    { name: 'reverse', label: 'Letzte zuerst', arrange: (slices) => reorder(slices, (order, index) => order.at(-1 - index)) },
    { name: 'random', label: 'Zufall', arrange: (slices) => reorder(slices, (order) => order[Math.floor(Math.random() * order.length)]) },
    { name: 'stutter', label: 'Stottern', arrange: stutter },
    { name: 'halftime', label: 'Halbes Tempo', arrange: halftime },
    { name: 'recipe', label: 'Rezept des Hauses', arrange: followRecipe, isAvailable: (source) => source in RECIPES, tempoFor: (source) => RECIPES[source].tempo },
    { name: 'empty', label: 'Leer', arrange: emptyBoard },
  ];

  const isSamePlace = (a, b) => a?.slice === b?.slice && a?.pitch === b?.pitch && a?.isReversed === b?.isReversed;

  Object.assign(window.Studio, { patterns, putSlice: put, isSamePlace });
})();
