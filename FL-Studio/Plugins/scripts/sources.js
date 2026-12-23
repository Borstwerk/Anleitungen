/*
 * Was in die Pedale hineinläuft: das Arpeggio des Songs, eine gesungene Zeile oder ein Beat.
 * Alle Fassungen sind acht Schläge lang und liegen gleich im Takt.
 */
(() => {
  'use strict';

  const { RATE, render, filter, gain, sing, hiss, toFrequency } = window.Studio.singer;
  const { kick, pad } = window.Studio.backing;

  const TEMPO = 96;
  const BEAT = 60 / TEMPO;
  const BEATS = 8;
  const DURATION = BEATS * BEAT;
  const LENGTH = Math.round(DURATION * RATE);

  /** Zwei Takte: a-Moll und F-Dur. Arpeggio, Stimme und Vocoder benutzen dieselben Akkorde. */
  const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64]];
  const ARPEGGIO_ORDER = [0, 2, 1, 3, 2, 0, 3, 1];
  const chordAt = (beat) => CHORDS[Math.floor(beat / 4)];

  const MELODY = [
    { beat: 0, length: 0.9, note: 64, vowel: 'a' }, { beat: 1, length: 0.45, note: 62, vowel: 'o', isSharp: true },
    { beat: 1.5, length: 0.45, note: 60, vowel: 'e' }, { beat: 2, length: 1.6, note: 64, vowel: 'a' },
    { beat: 4, length: 0.9, note: 65, vowel: 'o', isSharp: true }, { beat: 5, length: 0.45, note: 64, vowel: 'e' },
    { beat: 5.5, length: 0.45, note: 62, vowel: 'i', isSharp: true }, { beat: 6, length: 1.6, note: 60, vowel: 'a' },
  ];

  /**
   * @param {object} options
   * @param {number[]} options.notes andere Töne für dieselben Silben
   * @param {number[]} options.cents Verstimmung je Silbe
   * @param {number} options.transpose Halbtöne
   * @param {number} options.formant Größe des Mundraums, siehe singer.js
   * @param {boolean} options.isHard springt von Ton zu Ton, wie bei harter Korrektur
   */
  function renderVoice({ notes = [], cents = [], transpose = 0, formant = 1, isHard = false } = {}) {
    return render(LENGTH, (context, destination) => {
      const output = gain(context, 0.95, destination);
      MELODY.forEach(({ beat, length, note, vowel, isSharp }, index) => {
        const start = beat * BEAT + 0.02;
        sing(context, output, {
          start, end: start + length * BEAT, note: (notes[index] ?? note) + transpose, vowel, loudness: 0.9, cents: cents[index], formant, isHard,
        });
        if (isSharp) hiss(context, output, { start: start - 0.08, duration: 0.11, loudness: 0.12, type: 'highpass', frequency: 5600 });
      });
    });
  }

  function pluck(context, destination, note, time, velocity) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(velocity, time + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
    const tone = filter(context, 'lowpass', 1200, 3, envelope);
    tone.frequency.setValueAtTime(5200, time);
    tone.frequency.exponentialRampToValueAtTime(900, time + 0.14);
    [['triangle', 1, 0], ['square', 0.3, 6]].forEach(([type, level, detune]) => {
      const string = context.createOscillator();
      Object.assign(string, { type });
      string.frequency.value = toFrequency(note);
      string.detune.value = detune;
      string.connect(gain(context, level, tone));
      string.start(time);
      string.stop(time + 0.28);
    });
  }

  const renderArpeggio = () => render(LENGTH, (context, destination) => {
    for (let step = 0; step < BEATS * 4; step++) {
      const note = chordAt(step / 4)[ARPEGGIO_ORDER[step % ARPEGGIO_ORDER.length]] + 12;
      pluck(context, destination, note, step * (BEAT / 4), step % 3 === 0 ? 0.5 : 0.3);
    }
  });

  function drums(context, destination) {
    for (let beat = 0; beat < BEATS; beat++) {
      if (beat % 2 === 0) kick(context, destination, beat * BEAT);
      else hiss(context, destination, { start: beat * BEAT, duration: 0.14, loudness: 0.75, type: 'bandpass', frequency: 1900 });
      [0, 0.5].forEach((offset) => hiss(context, destination, { start: (beat + offset) * BEAT, duration: 0.03, loudness: 0.3, type: 'highpass', frequency: 8500 }));
    }
    kick(context, destination, 5.5 * BEAT);
  }

  const renderBeat = () => render(LENGTH, (context, destination) => drums(context, gain(context, 0.7, destination)));

  /** Akkorde und leiser Beat unter den Gesangstricks. */
  const renderBacking = () => render(LENGTH, (context, destination) => {
    const output = gain(context, 0.38, destination);
    drums(context, output);
    CHORDS.forEach((notes, index) => notes.forEach((note) => pad(context, output, toFrequency(note), index * 4 * BEAT, (index * 4 + 3.8) * BEAT)));
  });

  window.Studio.sources = { RATE, BEAT, BEATS, DURATION, LENGTH, MELODY, chordAt, renderVoice, renderArpeggio, renderBeat, renderBacking };
})();
