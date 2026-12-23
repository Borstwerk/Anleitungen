/* Das bisschen Notenlehre, das der Grundkurs braucht: Namen, Abstände, Akkorde, Pentatonik. Töne sind MIDI-Nummern, 60 ist c'. */
(() => {
  'use strict';

  const ENGLISH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const GERMAN = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
  const INTERVALS = [
    'derselbe Ton', 'ein Halbton', 'ein Ganzton', 'kleine Terz, das Herz von Moll', 'große Terz, das Herz von Dur', 'Quarte',
    'Tritonus, er reibt', 'Quinte, das Gerüst fast jedes Akkords', 'kleine Sexte', 'große Sexte', 'kleine Septime', 'große Septime', 'Oktave',
  ];

  const pitchOf = (note) => note % 12;

  /** Auswahl aus den zwölf Tönen. `root` ist der Grundton. */
  const scales = [
    { name: 'major', label: 'C-Dur', root: 0, pitches: [0, 2, 4, 5, 7, 9, 11], text: 'C-Dur: nur weiße Tasten, C ist zu Hause. Klingt hell.' },
    { name: 'minor', label: 'A-Moll', root: 9, pitches: [0, 2, 4, 5, 7, 9, 11], text: 'A-Moll: dieselben sieben Töne, aber A ist zu Hause. Klingt dunkler.' },
    { name: 'pentatonic', label: 'A-Moll-Pentatonik', root: 9, pitches: [0, 2, 4, 7, 9], text: 'Fünf Töne aus A-Moll. Die zwei, die am ehesten reiben, fehlen. Daraus besteht das Melodieraster unten.' },
  ];

  const triads = {
    major: { label: 'Dur', notes: [60, 64, 67], text: 'C, E, G: erst 4 Halbtöne, dann 3. Das ist C-Dur.' },
    minor: { label: 'Moll', notes: [60, 63, 67], text: 'C, D#, G: erst 3 Halbtöne, dann 4. Nur der mittlere Ton ist gewandert, schon ist es C-Moll.' },
  };

  /** Akkorde, die alle zu A-Moll gehören. `bass` ist der Grundton eine Etage tiefer. */
  const CHORDS = {
    Am: { bass: 45, notes: [57, 60, 64] },
    C: { bass: 36, notes: [55, 60, 64] },
    Dm: { bass: 38, notes: [57, 62, 65] },
    Em: { bass: 40, notes: [55, 59, 64] },
    F: { bass: 41, notes: [57, 60, 65] },
    G: { bass: 43, notes: [55, 59, 62] },
  };

  const progressions = [
    { name: 'epic', label: 'Am F C G', chords: ['Am', 'F', 'C', 'G'] },
    { name: 'pop', label: 'C G Am F', chords: ['C', 'G', 'Am', 'F'] },
    { name: 'dark', label: 'Am Dm Em Am', chords: ['Am', 'Dm', 'Em', 'Am'] },
  ];

  /** Zeilen des Melodierasters, der höchste Ton zuerst. */
  const MELODY_NOTES = [81, 79, 76, 74, 72, 69];

  function describeInterval(from, to) {
    const distance = Math.abs(to - from);
    if (distance > 12) return `${distance} Halbtöne, mehr als eine Oktave.`;
    const count = distance === 1 ? '1 Halbton' : `${distance} Halbtöne`;
    return distance === 0 ? 'Derselbe Ton.' : `${count}: ${INTERVALS[distance]}.`;
  }

  /** Name wie in FL Studio und, wo er abweicht, auf Deutsch. */
  function nameOf(note) {
    const english = ENGLISH[pitchOf(note)];
    const german = GERMAN[pitchOf(note)];
    return { english, german, isDifferent: english !== german };
  }

  window.Studio.theory = { scales, triads, CHORDS, progressions, MELODY_NOTES, pitchOf, describeInterval, nameOf };
})();
