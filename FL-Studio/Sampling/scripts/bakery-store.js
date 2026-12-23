/* Merkt sich Laib, Schnitt und Brett im Browser. */
(() => {
  'use strict';

  const { STEPS, MAX_SLICES, recordings, cutModes, patterns, putSlice, storage } = window.Studio;

  const limits = { pitch: { min: -12, max: 12 }, tempo: { min: 60, max: 180 } }; // Halbtöne, Schläge pro Minute
  const FIELD = 'bakery';

  const isBetween = (value, { min, max }) => Number.isInteger(value) && value >= min && value <= max;

  /** Gespeichertes kann von einer alten Fassung stammen oder verändert sein. Was nicht passt, fällt weg. */
  function readPlace(place) {
    if (!place || !isBetween(place.slice, { min: 0, max: MAX_SLICES - 1 })) return null;
    return putSlice(place.slice, { pitch: isBetween(place.pitch, limits.pitch) ? place.pitch : 0, isReversed: Boolean(place.isReversed) });
  }

  function createBakeryStore(key) {
    return {
      /** @returns {{ source, mode, tempo, isCutItself, isDeclicked, pattern, board }} `board` ist null, solange nichts belegt wurde */
      load() {
        const saved = storage.read(key)[FIELD] ?? {};
        const source = saved.source in recordings ? saved.source : 'beat';
        const isUsable = saved.source === source && Array.isArray(saved.board) && saved.board.length === STEPS;
        return {
          source,
          mode: cutModes.some(({ name }) => name === saved.mode) ? saved.mode : 'medium',
          tempo: isBetween(saved.tempo, limits.tempo) ? saved.tempo : recordings[source].tempo,
          isCutItself: saved.isCutItself !== false,
          isDeclicked: saved.isDeclicked !== false,
          pattern: patterns.some(({ name }) => name === saved.pattern) ? saved.pattern : null,
          board: isUsable ? saved.board.map(readPlace) : null,
        };
      },
      save(state) {
        if (!(state.source in recordings)) return; // Eigene Dateien bleiben nicht erhalten, ihr Brett also auch nicht.
        storage.write(key, { [FIELD]: state });
      },
    };
  }

  Object.assign(window.Studio, { createBakeryStore, limits });
})();
