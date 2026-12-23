/*
 * Harmonielehre als reine Regeln: Tonarten, Stufenakkorde, Stimmführung. Kennt weder Klang noch Anzeige.
 * Tonhöhen sind MIDI-Nummern, 60 ist das mittlere C.
 */
(() => {
  'use strict';

  const OCTAVE = 12;
  const SCALE_STEPS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const NATURAL_PITCHES = [0, 2, 4, 5, 7, 9, 11];
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'H'];
  const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

  /** Übliche Schreibweise der zwölf Grundtöne: [Buchstabe, Vorzeichen], von C aufwärts in Halbtönen. */
  const ROOTS = {
    major: [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]],
    minor: [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]],
  };

  /** So beschriftet FL Studio die Tasten: englisch und immer mit Kreuz. */
  const FL_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const QUALITIES = {
    major: { suffix: '', name: 'Dur' },
    minor: { suffix: 'm', name: 'Moll' },
    diminished: { suffix: '°', name: 'vermindert' },
  };

  const pitchClassOf = (note) => ((note % OCTAVE) + OCTAVE) % OCTAVE;

  /** Deutscher Notenname. B und H, Es und As fallen aus der Reihe. */
  function spell(letter, accidental) {
    const base = LETTERS[letter];
    if (accidental > 0) return base + 'is'.repeat(accidental);
    if (accidental === 0) return base;
    if (base === 'H') return 'B';
    return base + (base === 'E' || base === 'A' ? 's' : 'es');
  }

  function spellDegrees(root, mode) {
    const [firstLetter] = ROOTS[mode][root];
    return SCALE_STEPS[mode].map((step, index) => {
      const letter = (firstLetter + index) % LETTERS.length;
      const pitchClass = pitchClassOf(root + step);
      const accidental = pitchClassOf(pitchClass - NATURAL_PITCHES[letter] + 6) - 6;
      return { pitchClass, name: spell(letter, accidental) };
    });
  }

  function qualityOf([root, third, fifth]) {
    if (pitchClassOf(fifth - root) === 6) return 'diminished';
    return pitchClassOf(third - root) === 4 ? 'major' : 'minor';
  }

  /** Dreiklang einer Stufe: der Ton selbst und zweimal der übernächste. */
  function buildChord(degrees, degree) {
    const tones = [0, 2, 4].map((offset) => degrees[(degree + offset) % degrees.length]);
    const quality = qualityOf(tones.map(({ pitchClass }) => pitchClass));
    const { suffix, name } = QUALITIES[quality];
    const rootName = tones[0].name;
    const numeral = quality === 'major' ? NUMERALS[degree] : NUMERALS[degree].toLowerCase();
    return {
      degree, quality, tones,
      numeral: numeral + (quality === 'diminished' ? '°' : ''),
      symbol: rootName + suffix,
      fullName: quality === 'diminished' ? `${rootName} ${name}` : `${quality === 'major' ? rootName : rootName.toLowerCase()}-${name}`,
    };
  }

  /**
   * @param {number} root Halbtöne über C, 0 bis 11
   * @param {'major' | 'minor'} mode
   */
  function createKey(root, mode) {
    const degrees = spellDegrees(root, mode);
    const rootName = degrees[0].name;
    return {
      root, mode, degrees,
      name: mode === 'major' ? `${rootName}-Dur` : `${rootName.toLowerCase()}-Moll`,
      flName: `${FL_NOTES[root]}, ${mode === 'major' ? 'Major (Ionian)' : 'Minor (Aeolian)'}`,
      chords: degrees.map((_, degree) => buildChord(degrees, degree)),
    };
  }

  const rootNames = (mode) => ROOTS[mode].map(([letter, accidental]) => {
    const name = spell(letter, accidental);
    return mode === 'major' ? name : name.toLowerCase();
  });

  /** Stufe eines Tons in der Tonart, -1 für leiterfremde Töne. */
  const degreeOf = (key, note) => key.degrees.findIndex(({ pitchClass }) => pitchClass === pitchClassOf(note));

  /** Name eines Tons, leiterfremde Töne in der Schreibweise mit Kreuz. */
  function noteName(key, note) {
    const degree = degreeOf(key, note);
    if (degree >= 0) return key.degrees[degree].name;
    const letter = NATURAL_PITCHES.indexOf(pitchClassOf(note));
    return letter >= 0 ? spell(letter, 0) : spell(NATURAL_PITCHES.indexOf(pitchClassOf(note) - 1), 1);
  }

  /* ---------- Töne für die Klaviatur ---------- */

  const nextAbove = (note, pitchClass) => note + 1 + pitchClassOf(pitchClass - note - 1);

  /** Schichtet Töne von unten nach oben, jeder so nah wie möglich über dem vorigen. */
  const stack = (lowest, pitchClasses) => pitchClasses.reduce(
    (notes, pitchClass) => [...notes, nextAbove(notes.at(-1), pitchClass)], [lowest]);

  const pitchClasses = (chord) => chord.tones.map(({ pitchClass }) => pitchClass);

  /** Grundstellung mit dem Grundton ab `lowest`. */
  function inRootPosition(chord, lowest = 52) {
    const [root, ...upper] = pitchClasses(chord);
    return stack(nextAbove(lowest - 1, root), upper);
  }

  const NEAR_RANGE = { min: 50, max: 74 };
  const distance = (from, to) => from.reduce((sum, note, voice) => sum + Math.abs(note - to[voice]), 0);

  /** Alle Umkehrungen in einem bequemen Bereich, davon die mit dem kürzesten Weg. */
  function nearestTo(previous, chord) {
    const tones = pitchClasses(chord);
    const candidates = [];
    for (let inversion = 0; inversion < tones.length; inversion++) {
      const [lowest, ...upper] = [...tones.slice(inversion), ...tones.slice(0, inversion)];
      for (let note = nextAbove(NEAR_RANGE.min - 1, lowest); note < NEAR_RANGE.max; note += OCTAVE) {
        const notes = stack(note, upper);
        if (notes.at(-1) <= NEAR_RANGE.max) candidates.push(notes);
      }
    }
    return candidates.reduce((best, notes) => (distance(previous, notes) < distance(previous, best) ? notes : best));
  }

  /** @param {'root' | 'near'} voicing Grundstellung oder Umkehrungen mit kurzen Wegen */
  function voice(chords, voicing) {
    if (voicing === 'root') return chords.map((chord) => inRootPosition(chord));
    return chords.reduce((voiced, chord) => (
      [...voiced, voiced.length ? nearestTo(voiced.at(-1), chord) : inRootPosition(chord)]), []);
  }

  /** Wie viele Halbtöne alle Stimmen zusammen von Akkord zu Akkord zurücklegen. */
  const travel = (voiced) => voiced.slice(1).reduce((sum, notes, index) => sum + distance(voiced[index], notes), 0);

  const bassNote = (chord) => 36 + chord.tones[0].pitchClass;

  window.Studio.harmony = {
    createKey, rootNames, degreeOf, noteName, inRootPosition, voice, travel, bassNote, pitchClassOf,
  };
})();
