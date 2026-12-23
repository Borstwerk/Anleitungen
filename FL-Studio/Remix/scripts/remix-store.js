/* Merkt sich Remix, gefundene Töne und gelöste Aufträge. Im Speicher heißen die Akkorde `ch` und die gefundenen Töne `finder`. */
(() => {
  'use strict';

  const { storage, remixRules, band } = window.Studio;
  const { LIMITS, NOTES, chordSets } = remixRules;

  const nameIn = (entries, name) => (entries.some((entry) => entry.name === name) ? name : entries[0].name);

  function numberIn({ min, max }, value, fallback) {
    return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
  }

  window.Studio.createRemixStore = (key) => ({
    /** Übernimmt nur, was zur Form passt. */
    load() {
      const saved = storage.read(key);
      return {
        tempo: numberIn(LIMITS.tempo, saved.tempo, 100),
        mode: saved.mode === 'resample' ? 'resample' : 'stretch',
        pitch: numberIn(LIMITS.pitch, saved.pitch, 0),
        chords: nameIn(chordSets, saved.ch),
        beat: nameIn(band.beats, saved.beat),
      };
    },
    save: ({ tempo, mode, pitch, chords, beat }) => storage.write(key, { tempo, mode, pitch, ch: chords, beat }),
    loadNotes() {
      const { finder } = storage.read(key);
      return Array.isArray(finder) ? NOTES.map((_, index) => index).filter((index) => finder.includes(index)) : [];
    },
    saveNotes: (notes) => storage.write(key, { finder: notes }),
    loadSolved() {
      const { solved } = storage.read(key);
      return Array.isArray(solved) ? solved : [];
    },
    saveSolved: (solved) => storage.write(key, { solved }),
  });
})();
