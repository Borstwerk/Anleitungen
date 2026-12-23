/* Die Brote der Klangbäckerei: drei Aufnahmen von zwei Takten, ohne Samples berechnet. */
(() => {
  'use strict';

  const { RATE, render, noiseSource, filter, gain, sing, hiss, scaled, peakOf, toFrequency } = window.Studio.singer;
  const { kick } = window.Studio.backing;

  const STEPS = 32; // Sechzehntel in zwei Takten
  const LOUDEST = 0.8;

  const stepLength = (tempo) => 60 / tempo / 4;
  const lengthOf = (tempo) => Math.round(STEPS * stepLength(tempo) * RATE);

  /* ---------- Schlagzeug ---------- */

  /** `weight` ist die Lautstärke von 0 bis 1. Die leisen Schläge dazwischen machen den Beat lebendig. */
  const BEAT = {
    kick: [0, 10, 16, 18, 26],
    snare: [{ step: 4, weight: 1 }, { step: 7, weight: 0.25 }, { step: 9, weight: 0.3 }, { step: 12, weight: 1 },
      { step: 20, weight: 1 }, { step: 23, weight: 0.25 }, { step: 25, weight: 0.3 }, { step: 28, weight: 1 }, { step: 31, weight: 0.6 }],
    openHats: [14, 30],
  };

  /** Rauschen mit hartem Anschlag, `hiss` dagegen schwillt weich an. */
  function burst(context, destination, { start, duration, loudness, type, frequency }) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(loudness, start);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    const noise = noiseSource(context, duration);
    noise.connect(filter(context, type, frequency, 0.8, envelope));
    noise.start(start);
  }

  function snare(context, destination, time, weight) {
    burst(context, destination, { start: time, duration: 0.19, loudness: 0.9 * weight, type: 'bandpass', frequency: 1900 });
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0.6 * weight, time);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    const drum = context.createOscillator();
    drum.type = 'triangle';
    drum.frequency.setValueAtTime(230, time);
    drum.frequency.exponentialRampToValueAtTime(165, time + 0.08);
    drum.connect(envelope);
    drum.start(time);
    drum.stop(time + 0.12);
  }

  /** @param {number} swing Anteil eines Sechzehntels, um den jeder zweite Schritt später kommt */
  function drawBeat(context, destination, tempo, swing = 0) {
    const at = (step) => (step + (step % 2 ? swing : 0)) * stepLength(tempo);
    BEAT.kick.forEach((step) => kick(context, destination, at(step)));
    BEAT.snare.forEach(({ step, weight }) => snare(context, destination, at(step), weight));
    for (let step = 0; step < STEPS; step += 2) {
      burst(context, destination, { start: at(step), duration: 0.06, loudness: step % 4 ? 0.34 : 0.2, type: 'highpass', frequency: 7800 });
    }
    BEAT.openHats.forEach((step) => burst(context, destination, { start: at(step), duration: 0.24, loudness: 0.3, type: 'highpass', frequency: 6800 }));
  }

  /* ---------- Klavier ---------- */

  const CHORDS = [[45, 57, 60, 64, 67], [45, 57, 60, 64, 67], [41, 57, 60, 64, 65], [43, 55, 59, 62, 65]];
  const STABS = [{ step: 0, length: 5 }, { step: 6, length: 3 }, { step: 10, length: 5 }, { step: 16, length: 5 }, { step: 22, length: 3 }, { step: 26, length: 6 }];
  const TOP_NOTES = [{ step: 3, note: 76 }, { step: 8, note: 74 }, { step: 14, note: 72 }, { step: 20, note: 79 }, { step: 24, note: 77 }, { step: 30, note: 74 }];

  function strike(context, destination, note, time, duration, loudness) {
    [[1, 1], [2, 0.34], [3, 0.16], [5, 0.05]].forEach(([harmonic, level]) => {
      const envelope = gain(context, 0, destination);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(loudness * level, time + 0.004);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration / Math.sqrt(harmonic));
      const string = context.createOscillator();
      string.type = harmonic === 1 ? 'triangle' : 'sine';
      string.frequency.value = toFrequency(note) * harmonic;
      string.connect(envelope);
      string.start(time);
      string.stop(time + duration);
    });
  }

  function drawPiano(context, destination, tempo) {
    const step = stepLength(tempo);
    STABS.forEach(({ step: at, length }) => CHORDS[Math.floor(at / 8)].forEach((note) => strike(context, destination, note, at * step, length * step * 1.5, 0.2)));
    TOP_NOTES.forEach(({ step: at, note }) => strike(context, destination, note, at * step, step * 5, 0.24));
  }

  /* ---------- Stimme ---------- */

  const LINE = [
    { step: 0, length: 3.4, note: 64, vowel: 'a' }, { step: 4, length: 1.7, note: 67, vowel: 'e', isSharp: true },
    { step: 6, length: 1.7, note: 64, vowel: 'o' }, { step: 8, length: 5, note: 69, vowel: 'a', isSharp: true },
    { step: 16, length: 2.6, note: 67, vowel: 'o' }, { step: 19, length: 2.6, note: 64, vowel: 'i', isSharp: true },
    { step: 22, length: 1.7, note: 62, vowel: 'e' }, { step: 24, length: 6, note: 60, vowel: 'a' },
  ];

  function drawVoice(context, destination, tempo) {
    const step = stepLength(tempo);
    LINE.forEach(({ step: at, length, note, vowel, isSharp }) => {
      sing(context, destination, { start: at * step, end: (at + length) * step, note, vowel, loudness: 0.9 });
      if (isSharp) hiss(context, destination, { start: Math.max(at * step - 0.03, 0), duration: 0.07, loudness: 0.2, type: 'highpass', frequency: 5600 });
    });
  }

  /* ---------- Vorrat ---------- */

  const recordings = {
    beat: { label: 'Beat', tempo: 96, draw: drawBeat },
    piano: { label: 'Klavier', tempo: 84, draw: drawPiano },
    voice: { label: 'Stimme', tempo: 92, draw: drawVoice },
  };

  /** @returns {Promise<{ samples: Float32Array, tempo: number }>} */
  async function renderRecording(name, ...options) {
    const { tempo, draw } = recordings[name];
    const samples = await render(lengthOf(tempo), (context, destination) => draw(context, destination, tempo, ...options));
    return { samples: scaled(samples, LOUDEST / peakOf(samples)), tempo };
  }

  /** Macht aus einer eigenen Datei eine Aufnahme wie die anderen: mono, ab dem Anfang, höchstens zwei Takte. */
  function fromBuffer(buffer, tempo) {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
    const length = Math.min(Math.round((lengthOf(tempo) / RATE) * buffer.sampleRate), buffer.length);
    const samples = new Float32Array(length).map((_, index) => channels.reduce((sum, channel) => sum + channel[index], 0) / channels.length);
    return { samples: scaled(samples, LOUDEST / Math.max(peakOf(samples), 0.01)), tempo };
  }

  Object.assign(window.Studio, { recordings, renderRecording, fromBuffer, STEPS, stepLength });
})();
