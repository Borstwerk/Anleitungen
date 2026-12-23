/* Merkt sich Nummer, Schalter und Songpaar. Im Speicher heißt die Nummer `tr`, und `bk` ist 1, wenn die Tonarten nicht passen. */
(() => {
  'use strict';

  const { storage, actRules, pairRules } = window.Studio;
  const { TEMPO, findKey } = pairRules;
  const START = { a: { bpm: 124, key: '8A' }, b: { bpm: 128, key: '9A' } };

  function readSong(saved, start) {
    const bpm = Number(saved?.bpm);
    return {
      bpm: bpm >= TEMPO.min && bpm <= TEMPO.max ? bpm : start.bpm,
      key: findKey(saved?.key) ? saved.key : start.key,
    };
  }

  window.Studio.createMashStore = (key) => ({
    /** Übernimmt nur, was zur Form passt. */
    load() {
      const saved = storage.read(key);
      return {
        scene: { act: actRules.findAct(saved.tr), isClash: saved.bk === 1, isLate: saved.late === true },
        pair: { a: readSong(saved.a, START.a), b: readSong(saved.b, START.b) },
      };
    },
    saveScene: ({ act, isClash, isLate }) => storage.write(key, { tr: act.name, bk: isClash ? 1 : 0, late: isLate }),
    savePair: ({ a, b }) => storage.write(key, { a, b }),
  });
})();
