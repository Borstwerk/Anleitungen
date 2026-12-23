/*
 * Hörbeispiele für „Fünf Dinge zum Hinhören“, jeweils als Paar.
 * Jedes liefert Noten in Achteln: { voice, notes, start, length, velocity }.
 */
(() => {
  'use strict';

  const { harmony, arrangement } = window.Studio;

  const HALF = 4;
  const TONIC = 0;
  const MELODY_LEVEL = 0.8;

  const chordHit = (notes, start, length = HALF) => ({ voice: 'piano', notes, start, length: length - 0.2, velocity: 0.8 });
  const bassHit = (chord, start, length = HALF) => ({ voice: 'bass', notes: [harmony.bassNote(chord)], start, length: length - 0.2, velocity: 0.7 });

  /** Akkorde nacheinander, je eine halbe Note. */
  function play(chords, voicing = 'near') {
    return harmony.voice(chords, voicing).flatMap((notes, index) => (
      [chordHit(notes, index * HALF), bassHit(chords[index], index * HALF)]));
  }

  function tonicChord(root, mode) {
    return play([harmony.createKey(root, mode).chords[TONIC]]);
  }

  /** Vier Takte gehaltener Akkord, darüber eine Linie aus Tonhöhen. */
  function lineOver(chord, line) {
    const notes = harmony.inRootPosition(chord);
    const tonic = notes[0] + 12;
    return [
      chordHit(notes, 0, 8), bassHit(chord, 0, 8),
      ...line.map(({ interval, start, length }) => (
        { voice: 'lead', notes: [tonic + interval], start, length, velocity: MELODY_LEVEL })),
    ];
  }

  function arpeggio(chords) {
    return harmony.voice(chords, 'near').flatMap((notes, index) => {
      const [low, middle, high] = notes;
      return [
        bassHit(chords[index], index * HALF),
        ...[low, middle, high, middle].map((note, step) => chordHit([note], index * HALF + step, 1.6)),
      ];
    });
  }

  const third = (key) => harmony.pitchClassOf(key.degrees[2].pitchClass - key.root);

  /** @type {Record<string, { a: (song) => object[], b: (song) => object[] }>} `song` hat `key` und `degrees`. */
  window.Studio.demos = {
    mode: {
      a: ({ key }) => tonicChord(key.root, 'major'),
      b: ({ key }) => tonicChord(key.root, 'minor'),
    },
    tension: {
      a: ({ key }) => play(arrangement.chordsOf(key, [0, 3, 4])),
      b: ({ key }) => play(arrangement.chordsOf(key, [0, 3, 4, 0])),
    },
    voicing: {
      a: ({ key, degrees }) => play(arrangement.chordsOf(key, degrees), 'root'),
      b: ({ key, degrees }) => play(arrangement.chordsOf(key, degrees), 'near'),
    },
    // Links liegen leiterfremd wirkende Zwischentöne lang auf 1 und 3, rechts Akkordtöne.
    anchor: {
      a: ({ key }) => lineOver(key.chords[TONIC], [{ interval: 5, start: 0, length: 3.8 }, { interval: 2, start: 4, length: 3.8 }]),
      b: ({ key }) => lineOver(key.chords[TONIC], [
        { interval: third(key), start: 0, length: 2.9 }, { interval: 2, start: 3, length: 0.9 }, { interval: 0, start: 4, length: 3.8 }]),
    },
    motion: {
      a: ({ key, degrees }) => play(arrangement.chordsOf(key, degrees)),
      b: ({ key, degrees }) => arpeggio(arrangement.chordsOf(key, degrees)),
    },
  };
})();
