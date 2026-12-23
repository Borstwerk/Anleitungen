/*
 * Die Regeln des Tresors: Der Gesang passt, wenn jeder gesungene Ton in der Tonleiter der Akkorde vorkommt.
 * Töne sind Zahlen wie bei MIDI, Tonklassen laufen von 0 (C) bis 11 (B, im Deutschen H).
 */
(() => {
  'use strict';

  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const OCTAVE = 12;
  const MINOR = [0, 2, 3, 5, 7, 8, 10];
  const RELATIVE_MAJOR = 3; // Halbtöne von a-Moll zu C-Dur, beide haben dieselben Töne

  const SOURCE = { tempo: 100, root: 9 }; // so wurde der Gesang aufgenommen
  const LIMITS = { tempo: { min: 70, max: 150 }, pitch: { min: -6, max: 6 } };
  const TOLERANCE = 10; // Hundertstel eines Halbtons, darüber klingt es verstimmt
  const NATURAL_STRETCH = 15; // Prozent, Faustregel für Gesang

  /** Der Gesang, 64 Sechzehntel lang. */
  const melody = [
    { step: 0, note: 69, length: 3, vowel: 'a' }, { step: 4, note: 72, length: 2, vowel: 'o' }, { step: 6, note: 71, length: 2, vowel: 'e' },
    { step: 8, note: 69, length: 5, vowel: 'a' }, { step: 14, note: 67, length: 2, vowel: 'o' }, { step: 16, note: 64, length: 7, vowel: 'e' },
    { step: 24, note: 67, length: 2, vowel: 'a' }, { step: 26, note: 69, length: 5, vowel: 'o' }, { step: 32, note: 72, length: 3, vowel: 'a' },
    { step: 36, note: 74, length: 2, vowel: 'i' }, { step: 38, note: 72, length: 2, vowel: 'e' }, { step: 40, note: 76, length: 7, vowel: 'a' },
    { step: 48, note: 74, length: 2, vowel: 'o' }, { step: 50, note: 72, length: 2, vowel: 'e' }, { step: 52, note: 71, length: 2, vowel: 'o' },
    { step: 54, note: 69, length: 9, vowel: 'a' },
  ];
  const LOOP_STEPS = 64;

  /** `root` ist der Grundton der Molltonleiter, `name` steht so im Speicher und darf sich nicht ändern. */
  const chordSets = [
    { name: 'orig', label: 'Original', symbols: 'Am F C G', root: 9, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]] },
    { name: 'sad', label: 'Traurig', symbols: 'F G Em Am', root: 9, chords: [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]] },
    { name: 'maj', label: 'Fröhlich', symbols: 'C G Am F', root: 9, isMajor: true, chords: [[48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60]] },
    { name: 'cm', label: 'c-Moll', symbols: 'Cm G# D# A#', root: 0, chords: [[48, 51, 55], [56, 60, 63], [51, 55, 58], [58, 62, 65]] },
    { name: 'wrong', label: 'a#-Moll', symbols: 'A#m F# C# G#', root: 10, chords: [[58, 61, 65], [54, 58, 61], [49, 53, 56], [56, 60, 63]] },
  ];

  const wrap = (value) => ((value % OCTAVE) + OCTAVE) % OCTAVE;
  const scaleOf = (root) => MINOR.map((interval) => wrap(root + interval));
  const minorName = (root) => `${NOTES[wrap(root)].toLowerCase()}-Moll`;
  const majorName = (root) => `${NOTES[wrap(root + RELATIVE_MAJOR)]}-Dur`;
  const findChords = (name) => chordSets.find((set) => set.name === name) ?? chordSets[0];
  const keyOf = ({ root, isMajor }) => (isMajor ? majorName(root) : minorName(root));

  /** Halbtöne, um die ein Plattenspieler bei diesem Tempo höher oder tiefer klingt. */
  const semitonesOf = (tempo) => OCTAVE * Math.log2(tempo / SOURCE.tempo);

  const sungNotes = [...new Set(melody.map(({ note }) => wrap(note)))];

  /**
   * Prüft, ob der Gesang in die Akkorde passt.
   * @param {{ tempo: number, mode: 'stretch' | 'resample', pitch: number, chords: string }} remix
   * @returns `shift` in Halbtönen, `bolts` je gesungenem Ton, `isOpen`, wenn alles passt
   */
  function inspect({ tempo, mode, pitch, chords }) {
    const set = findChords(chords);
    const scale = scaleOf(set.root);
    const shift = mode === 'resample' ? semitonesOf(tempo) : pitch;
    const nearest = Math.round(shift);
    const cents = Math.round((shift - nearest) * 100);
    const isDetuned = Math.abs(cents) > TOLERANCE;
    const bolts = sungNotes.map((origin) => {
      const lands = wrap(origin + nearest);
      return { origin, lands, isBlocked: isDetuned || !scale.includes(lands) };
    });
    const blocked = bolts.filter(({ isBlocked }) => isBlocked).length;
    return { set, scale, shift, nearest, cents, isDetuned, bolts, blocked, isOpen: blocked === 0, stretch: (tempo / SOURCE.tempo - 1) * 100 };
  }

  /** Tonarten, die alle angegebenen Tonklassen enthalten. */
  const keysWith = (pitchClasses) => NOTES.map((_, root) => root)
    .filter((root) => pitchClasses.every((note) => scaleOf(root).includes(note)))
    .map((root) => ({ root, label: `${majorName(root)} oder ${minorName(root)}` }));

  window.Studio.remixRules = {
    NOTES, SOURCE, LIMITS, NATURAL_STRETCH, LOOP_STEPS, melody, chordSets, sungNotes,
    findChords, keyOf, minorName, semitonesOf, inspect, keysWith,
  };
})();
