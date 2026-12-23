/*
 * Macht aus Tonart, Akkordfolge und Melodie eine Notenrolle.
 * Zeiten in Achteln vom Anfang der vier Takte. Spieler, Papierrolle und Labor lesen dieselben Noten.
 */
(() => {
  'use strict';

  const { harmony, melody: melodyRules } = window.Studio;
  const { EIGHTHS, LENGTH } = melodyRules;

  const LONGEST_MELODY_NOTE = 2;
  const BASS_RHYTHM = [{ at: 0, length: 2.8 }, { at: 3, length: 0.9 }, { at: 4, length: 3.6 }];
  const DRUM_BAR = {
    kick: [0, 4],
    snare: [2, 6],
    hat: [0, 1, 2, 3, 4, 5, 6, 7],
  };
  const DRUM_LEVELS = { kick: 0.85, snare: 0.6, hat: 0.4 };

  const chordsOf = (key, degrees) => degrees.map((degree) => key.chords[degree]);

  function chordNotes(chords, voicing) {
    return harmony.voice(chords, voicing).flatMap((notes, bar) => notes.map((note) => (
      { track: 'chords', note, start: bar * EIGHTHS, length: EIGHTHS - 0.3, quality: chords[bar].quality })));
  }

  /** Ein Melodieton klingt bis zum nächsten, aber höchstens eine Viertel lang. */
  function melodyNotes(key, melody) {
    return melody.flatMap((row, start) => {
      if (row === null) return [];
      const next = melody.findIndex((other, index) => index > start && other !== null);
      const gap = (next === -1 ? LENGTH : next) - start;
      return [{ track: 'melody', note: melodyRules.noteOf(key, row), start, length: Math.min(gap, LONGEST_MELODY_NOTE) - 0.15 }];
    });
  }

  const bassNotes = (chords) => chords.flatMap((chord, bar) => BASS_RHYTHM.map(({ at, length }) => (
    { track: 'bass', note: harmony.bassNote(chord), start: bar * EIGHTHS + at, length })));

  /** @returns {{ track, note, start, length, quality? }[]} */
  function createRoll({ key, degrees, voicing, melody }) {
    const chords = chordsOf(key, degrees);
    return [...chordNotes(chords, voicing), ...bassNotes(chords), ...melodyNotes(key, melody)];
  }

  const drumsAt = (eighth) => Object.entries(DRUM_BAR)
    .filter(([, hits]) => hits.includes(eighth % EIGHTHS))
    .map(([voice]) => ({ voice, velocity: DRUM_LEVELS[voice] }));

  window.Studio.arrangement = { createRoll, chordsOf, drumsAt };
})();
