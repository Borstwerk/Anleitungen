/*
 * Melodie-Regeln: vier Takte in Achteln, höchstens ein Ton pro Achtel, nur Töne der Tonleiter.
 * Eine Melodie ist eine Liste mit 32 Einträgen: Zeile im Raster oder `null` für eine Pause.
 */
(() => {
  'use strict';

  const { harmony } = window.Studio;

  const ROWS = 10; // Tonleiterstufen vom Grundton aufwärts, die obersten drei eine Oktave höher
  const DEGREES = 7;
  const EIGHTHS = 8;
  const LENGTH = 4 * EIGHTHS;
  const STRONG_SHARE = 0.7;
  const LEAP = 4;
  const MAX_LEAPS = 2;
  const MIN_SPAN = 3;

  /** Rhythmen für Takt 1 bis 3, 1 = Ton. Takt 4 bekommt einen ruhigen Schluss. */
  const RHYTHMS = [
    [1, 0, 1, 1, 0, 1, 0, 0],
    [1, 0, 0, 1, 0, 1, 1, 0],
    [1, 1, 0, 1, 1, 0, 1, 0],
    [1, 0, 1, 0, 1, 1, 0, 0],
  ];
  const ENDING = [1, 0, 1, 0, 1, 0, 0, 0];

  const empty = () => Array(LENGTH).fill(null);
  const barOf = (eighth) => Math.floor(eighth / EIGHTHS);
  /** Die Zählzeiten 1 und 3 tragen das Gewicht. */
  const isStrong = (eighth) => eighth % 4 === 0;

  const nameOf = (key, row) => key.degrees[row % DEGREES].name;

  function noteOf(key, row) {
    const lowest = key.root <= 4 ? 60 + key.root : 48 + key.root;
    const octave = Math.floor(row / DEGREES) * 12;
    return lowest + octave + harmony.pitchClassOf(key.degrees[row % DEGREES].pitchClass - key.root);
  }

  /** Gehört der Ton dieser Zeile zum Akkord? Akkordtöne sind die Stufe selbst, die dritte und die fünfte darüber. */
  const isChordTone = (chord, row) => [0, 2, 4].includes((row - chord.degree + 2 * DEGREES) % DEGREES);

  /* ---------- Prüfen ---------- */

  function judge(chords, melody) {
    const notes = melody.flatMap((row, eighth) => (row === null ? [] : [{ row, eighth }]));
    if (notes.length < 4) return null;
    const strong = notes.filter(({ eighth }) => isStrong(eighth));
    const stable = strong.filter(({ row, eighth }) => isChordTone(chords[barOf(eighth)], row));
    const leaps = notes.slice(1).filter(({ row }, index) => Math.abs(row - notes[index].row) >= LEAP);
    const rows = notes.map(({ row }) => row);
    const rhythmOf = (bar) => melody.slice(bar * EIGHTHS, (bar + 1) * EIGHTHS).map((row) => (row === null ? '-' : 'x')).join('');
    return [
      { isMet: strong.length > 0 && stable.length / strong.length >= STRONG_SHARE, text: `${stable.length} von ${strong.length} Tönen auf 1 und 3 sind Akkordtöne` },
      { isMet: leaps.length <= MAX_LEAPS, text: leaps.length === 1 ? '1 großer Sprung' : `${leaps.length} große Sprünge` },
      { isMet: rhythmOf(0) === rhythmOf(2) && rhythmOf(0).includes('x'), text: 'Takt 3 wiederholt den Rhythmus von Takt 1' },
      { isMet: rows.at(-1) % DEGREES === 0, text: 'Der letzte Ton ist der Grundton' },
      { isMet: Math.max(...rows) - Math.min(...rows) >= MIN_SPAN, text: 'Die Melodie bewegt sich über mindestens vier Tonleitertöne' },
    ];
  }

  /* ---------- Vorschlagen ---------- */

  const pickFrom = (list) => list[Math.floor(Math.random() * list.length)];
  const nearestRow = (rows, target) => rows.reduce((best, row) => (Math.abs(row - target) < Math.abs(best - target) ? row : best));
  const chordRows = (chord) => Array.from({ length: ROWS }, (_, row) => row).filter((row) => isChordTone(chord, row));

  function draft(chords) {
    const rhythm = pickFrom(RHYTHMS);
    const pattern = [...rhythm, ...pickFrom(RHYTHMS), ...rhythm, ...ENDING];
    const last = pattern.lastIndexOf(1);
    let row = 2 + Math.floor(Math.random() * 4);
    return pattern.map((isNote, eighth) => {
      if (!isNote) return null;
      const step = pickFrom([-1, 1]) * (Math.random() < 0.8 ? 1 : 2);
      const next = Math.min(ROWS - 1, Math.max(0, row + step));
      if (eighth === last) row = nearestRow([0, DEGREES], row);
      else row = isStrong(eighth) ? nearestRow(chordRows(chords[barOf(eighth)]), next) : next;
      return row;
    });
  }

  /** Würfelt so lange, bis der eigene Regel-Check zufrieden ist. */
  function suggest(chords) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const melody = draft(chords);
      if (judge(chords, melody).every(({ isMet }) => isMet)) return melody;
    }
    return draft(chords);
  }

  window.Studio.melody = { ROWS, EIGHTHS, LENGTH, empty, barOf, isStrong, nameOf, noteOf, isChordTone, judge, suggest };
})();
