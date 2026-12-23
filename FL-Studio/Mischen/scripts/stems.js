/*
 * Sechs Spuren eines kurzen Songs, vier Takte lang, ohne Samples berechnet.
 * Hats, Clap, Akkorde und Stimme tragen absichtlich Dreck in den Tiefen, damit ein Low-Cut etwas aufzuräumen hat.
 */
(() => {
  'use strict';

  const { RATE, render, filter, gain, sing, hiss, scaled, peakOf, toFrequency } = window.Studio.singer;
  const { kick } = window.Studio.backing;

  const TEMPO = 100;
  const BEAT = 60 / TEMPO;
  const STEP = BEAT / 4;
  const BARS = 4;
  const STEPS = 16;
  const LENGTH = Math.round(BARS * 4 * BEAT * RATE);

  /** a-Moll, F-Dur, C-Dur, G-Dur. */
  const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]];
  const ROOTS = [33, 29, 36, 31];
  const KICK_STEPS = [0, 4, 8, 10, 12];
  const BASS_NOTES = [{ step: 0, length: 3 }, { step: 6, length: 2 }, { step: 8, length: 3 }, { step: 14, length: 2 }];

  /** Gesungene Zeile, `step` zählt Sechzehntel ab dem Anfang. Die Silben sind ungleich laut, wie bei einer echten Aufnahme. */
  const MELODY = [
    { step: 0, length: 3, note: 64, vowel: 'a', loudness: 1 }, { step: 4, length: 2, note: 62, vowel: 'o', loudness: 0.3 },
    { step: 6, length: 6, note: 60, vowel: 'e', loudness: 0.85 },
    { step: 16, length: 3, note: 65, vowel: 'o', loudness: 0.35 }, { step: 20, length: 2, note: 64, vowel: 'e', loudness: 1 },
    { step: 22, length: 6, note: 60, vowel: 'a', loudness: 0.4 },
    { step: 32, length: 3, note: 67, vowel: 'a', loudness: 1 }, { step: 36, length: 2, note: 65, vowel: 'i', loudness: 0.35 },
    { step: 38, length: 6, note: 64, vowel: 'o', loudness: 0.9 },
    { step: 48, length: 3, note: 62, vowel: 'e', loudness: 0.4 }, { step: 52, length: 2, note: 59, vowel: 'o', loudness: 0.9 },
    { step: 54, length: 7, note: 62, vowel: 'a', loudness: 0.45 },
  ];

  /** Höchster Ausschlag jeder Spur bei Regler 0. */
  const PEAKS = { kick: 0.72, clap: 0.5, hat: 0.3, bass: 0.42, pad: 0.42, lead: 0.62 };

  const eachBar = (draw) => Array.from({ length: BARS }, (_, bar) => draw(bar, bar * STEPS * STEP));

  /** Kurzer tiefer Ton, der sofort verklingt. */
  function thud(context, destination, { time, frequency, loudness, duration }) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(loudness, time);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    const tone = context.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    tone.connect(envelope);
    tone.start(time);
    tone.stop(time + duration);
  }

  /** Gehaltener Sägezahn hinter einem Tiefpass. */
  function hold(context, destination, { type = 'sawtooth', note, cents = 0, start, end, attack, loudness, cutoff }) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(loudness, start + attack);
    envelope.gain.setValueAtTime(loudness, end - 0.04);
    envelope.gain.linearRampToValueAtTime(0, end);
    const tone = context.createOscillator();
    tone.type = type;
    tone.frequency.value = toFrequency(note);
    tone.detune.value = cents;
    tone.connect(filter(context, 'lowpass', cutoff, 0.7, envelope));
    tone.start(start);
    tone.stop(end);
  }

  const DRAWINGS = {
    kick: (context, destination) => eachBar((_, start) => KICK_STEPS.forEach((step) => kick(context, destination, start + step * STEP))),
    clap: (context, destination) => eachBar((_, start) => [4, 12].forEach((step) => {
      const time = start + step * STEP;
      hiss(context, destination, { start: time, duration: 0.16, loudness: 1, type: 'bandpass', frequency: 1500 });
      thud(context, destination, { time, frequency: 105, loudness: 0.7, duration: 0.24 });
    })),
    hat: (context, destination) => eachBar((_, start) => {
      for (let step = 0; step < STEPS; step += 2) {
        const time = start + step * STEP;
        hiss(context, destination, { start: time, duration: step === 14 ? 0.2 : 0.05, loudness: step % 4 ? 0.7 : 1, type: 'highpass', frequency: 7600 });
        thud(context, destination, { time, frequency: 170, loudness: 0.4, duration: 0.2 });
      }
    }),
    bass: (context, destination) => eachBar((bar, start) => BASS_NOTES.forEach(({ step, length }) => {
      const times = { start: start + step * STEP, end: start + (step + length) * STEP, attack: 0.01 };
      hold(context, destination, { ...times, note: ROOTS[bar], loudness: 0.35, cutoff: 480 });
      hold(context, destination, { ...times, type: 'sine', note: ROOTS[bar], loudness: 0.6, cutoff: 2000 });
    })),
    pad: (context, destination) => eachBar((bar, start) => {
      const times = { start, end: start + STEPS * STEP, attack: 0.12 };
      CHORDS[bar].forEach((note) => [-7, 7].forEach((cents) => hold(context, destination, { ...times, note, cents, loudness: 0.12, cutoff: 2600 })));
      hold(context, destination, { ...times, note: CHORDS[bar][0] - 12, loudness: 0.85, cutoff: 420 });
    }),
    lead: (context, destination) => MELODY.forEach(({ step, length, note, vowel, loudness }) => {
      const start = step * STEP + 0.01;
      sing(context, destination, { start, end: start + length * STEP - 0.03, note, vowel, loudness });
      if (length > 2) thud(context, destination, { time: start, frequency: 75, loudness: 0.4, duration: 0.26 }); // Luftstoß ins Mikrofon
    }),
  };

  /** @returns {Promise<Record<string, Float32Array>>} eine Tonspur je Name */
  async function renderStems() {
    const entries = await Promise.all(Object.entries(DRAWINGS).map(async ([name, draw]) => {
      const samples = await render(LENGTH, draw);
      return [name, scaled(samples, PEAKS[name] / peakOf(samples))];
    }));
    return Object.fromEntries(entries);
  }

  const kickTimes = eachBar((_, start) => KICK_STEPS.map((step) => start + step * STEP)).flat();

  window.Studio.stems = { RATE, LENGTH, kickTimes, renderStems };
})();
