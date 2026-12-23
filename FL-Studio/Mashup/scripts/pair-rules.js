/* Passen zwei Songs zusammen? Rechnet mit Tempo und Tonart. Kennungen wie 8A stammen aus der Camelot-Schreibweise vieler DJ-Programme. */
(() => {
  'use strict';

  // Notennamen wie in FL Studio: B ist das deutsche H.
  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FIFTH = 7;
  const FIRST = { A: 8, B: 11 }; // 1A ist g#-Moll, 1B ist B-Dur
  const TEMPO = { min: 40, max: 250 };
  const EASY = 6; // Prozent
  const POSSIBLE = 12;
  const SHIFTS = [-2, -1, 1, 2];

  const keys = Array.from({ length: 12 }, (_, index) => ['A', 'B'].map((mode) => {
    const root = (FIRST[mode] + index * FIFTH) % 12;
    const isMinor = mode === 'A';
    return { id: `${index + 1}${mode}`, number: index + 1, isMinor, root, note: isMinor ? NOTES[root].toLowerCase() : NOTES[root], name: isMinor ? `${NOTES[root].toLowerCase()}-Moll` : `${NOTES[root]}-Dur` };
  })).flat();

  const findKey = (id) => keys.find((key) => key.id === id);

  /** `grade` ist 'good', 'okay' oder 'bad'. */
  function relate(a, b) {
    const steps = Math.min((a.number - b.number + 12) % 12, (b.number - a.number + 12) % 12);
    const isSameMode = a.isMinor === b.isMinor;
    if (a.id === b.id) return { grade: 'good', title: 'Gleiche Tonart', detail: 'Passt immer.' };
    if (isSameMode && steps === 1) return { grade: 'good', title: 'Nachbarn im Rad', detail: 'Sechs von sieben Tönen sind gleich.' };
    if (steps === 0) return { grade: 'good', title: 'Parallele Tonarten', detail: 'Dieselben Töne, nur eine andere Stimmung.' };
    if (steps === 1) return { grade: 'okay', title: 'Schräg benachbart', detail: 'Geht oft. Halt die Überlappung kurz.' };
    if (a.root === b.root) return { grade: 'okay', title: 'Gleicher Grundton, Dur gegen Moll', detail: 'Geht für einen kurzen Übergang, nicht übereinander.' };
    return { grade: 'bad', title: 'Zu weit auseinander', detail: 'Klingen beide gleichzeitig, reibt es.' };
  }

  /** Um wie viele Halbtöne muss B verschoben werden, damit es passt? */
  function findShifts(a, b) {
    return SHIFTS.map((shift) => ({ shift, key: keys.find((key) => key.isMinor === b.isMinor && key.root === (b.root + shift + 12) % 12) }))
      .filter(({ key }) => relate(a, key).grade === 'good');
  }

  /** Vergleicht die Tempi. B darf auch halb oder doppelt gezählt werden. */
  function compareTempo(a, b) {
    const options = [1, 2, 0.5].map((factor) => ({ factor, tempo: b * factor, stretch: (a / (b * factor) - 1) * 100 }));
    const best = options.reduce((left, right) => (Math.abs(right.stretch) < Math.abs(left.stretch) ? right : left));
    const size = Math.abs(best.stretch);
    const middle = (a + best.tempo) / 2;
    return {
      ...best, middle,
      grade: size <= EASY ? 'good' : (size <= POSSIBLE ? 'okay' : 'bad'),
      /** Schläge, die beide ohne Anpassung nach acht Takten auseinanderliegen. */
      drift: 32 * Math.abs(1 - best.tempo / a),
    };
  }

  window.Studio.pairRules = { TEMPO, keys, findKey, relate, findShifts, compareTempo };
})();
