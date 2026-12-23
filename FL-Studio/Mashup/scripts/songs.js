/* Die zwei Songs der Nummer: beide mit vier Takten in Schleife. A steht in a-Moll, B in e-Moll. */
(() => {
  'use strict';

  const STEPS_PER_BAR = 16;
  const LOOP_STEPS = 64;
  const TEMPO = 124;

  const every = (distance, first = 0) => Array.from({ length: Math.ceil((STEPS_PER_BAR - first) / distance) }, (_, index) => first + index * distance);
  const toMelody = (notes) => notes.map(([step, note, length, vowel]) => ({ step, note, length, vowel }));

  /** `trims` gleicht die Lautstärke der Klänge untereinander ab, `formant` macht den Mund größer oder kleiner. */
  const songs = {
    a: {
      name: 'a-Moll',
      chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      bass: [33, 29, 36, 31],
      drums: { kick: every(4), clap: [4, 12], openHat: every(4, 2) },
      bassSteps: every(4, 2),
      stabs: { voice: 'piano', steps: [0, 3, 6, 10, 13], trim: 0.75 },
      trims: { kick: 0.5, clap: 0.5, openHat: 0.62, bass: 0.62, strings: 0.9 },
      formant: 0.9,
      melody: toMelody([[0, 64, 2, 'a'], [2, 62, 2, 'e'], [4, 60, 5, 'o'], [10, 57, 2, 'a'], [12, 60, 3, 'e'], [16, 60, 2, 'a'], [18, 62, 2, 'o'], [20, 64, 7, 'a'],
        [28, 62, 3, 'e'], [32, 64, 2, 'a'], [34, 67, 2, 'e'], [36, 64, 5, 'o'], [42, 62, 2, 'a'], [44, 60, 3, 'e'], [48, 62, 4, 'a'], [52, 60, 4, 'o'], [56, 57, 7, 'a']]),
    },
    b: {
      name: 'e-Moll',
      chords: [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]],
      bass: [28, 36, 31, 38],
      drums: { kick: every(4), snare: [4, 12], hat: every(2), shaker: every(2, 1) },
      bassSteps: [0, 3, 6, 8, 11, 14],
      stabs: { voice: 'pluck', steps: every(2), trim: 1, isArpeggio: true },
      trims: { kick: 0.5, snare: 0.6, hat: 0.5, shaker: 0.7, bass: 0.62, strings: 0.9 },
      formant: 1.14,
      melody: toMelody([[0, 71, 3, 'i'], [4, 71, 2, 'a'], [6, 74, 2, 'e'], [8, 76, 5, 'a'], [14, 74, 2, 'i'], [16, 72, 3, 'a'], [20, 71, 2, 'e'], [22, 67, 7, 'o'],
        [32, 71, 3, 'i'], [36, 71, 2, 'a'], [38, 74, 2, 'e'], [40, 79, 5, 'a'], [46, 78, 2, 'i'], [48, 76, 4, 'a'], [52, 74, 2, 'e'], [54, 71, 8, 'a']]),
    },
  };

  /** Abstand bis zum nächsten Anschlag, der letzte klingt bis zum Taktende. */
  const lengthAt = (hits, step) => (hits.find((hit) => hit > step) ?? STEPS_PER_BAR) - step;

  /** Stelle in der Schleife, auch für Schritte vor dem Anfang. */
  const placeOf = (step) => ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;

  /**
   * Plant die Instrumente eines Songs für ein Sechzehntel.
   * @param {{ step: number, time: number, duration: number, shift: number }} moment `shift` verschiebt die Tonhöhe in Halbtönen
   */
  function playBand(synth, song, { step, time, duration, shift = 0 }) {
    const place = placeOf(step);
    const beat = place % STEPS_PER_BAR;
    const bar = Math.floor(place / STEPS_PER_BAR);
    const chord = song.chords[bar].map((note) => note + shift);
    const play = (voice, options) => synth.play(voice, { time, trim: song.trims[voice], velocity: 0.8, ...options });

    Object.entries(song.drums).forEach(([voice, hits]) => { if (hits.includes(beat)) play(voice, {}); });
    if (song.bassSteps.includes(beat)) play('bass', { notes: [song.bass[bar] + shift], duration: Math.min(lengthAt(song.bassSteps, beat), 4) * duration * 0.85 });
    const { voice, steps, trim, isArpeggio } = song.stabs;
    if (steps.includes(beat)) {
      const notes = isArpeggio ? [chord[(beat / 2) % chord.length] + 12] : chord;
      play(voice, { notes, trim, duration: lengthAt(steps, beat) * duration * 0.8 });
    }
    if (beat === 0) chord.forEach((note) => play('strings', { notes: [note], duration: STEPS_PER_BAR * duration }));
  }

  const noteAt = (song, step) => song.melody.find((note) => note.step === placeOf(step));

  /** Wie weit steht der Mund offen? @param {number} step Stelle im Song, mit Nachkommastellen */
  function mouthAt(song, step) {
    const place = placeOf(step);
    const note = song.melody.find(({ step: start, length }) => place >= start && place < start + length - 0.4);
    if (!note) return 0;
    return (note.vowel === 'a' ? 0.95 : 0.62) + 0.1 * Math.sin(place * 4);
  }

  Object.assign(window.Studio, { songs, playBand, noteAt, mouthAt, songGrid: { STEPS_PER_BAR, LOOP_STEPS, TEMPO } });
})();
