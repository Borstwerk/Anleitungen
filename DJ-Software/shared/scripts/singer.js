/*
 * Eine Stimme ohne Text: Ein Sägezahn läuft durch Filter, die wie Mund und Rachen klingen (Formanten).
 * Zwischen zwei Silben schließt sich der Mund kurz, dadurch klingt es nach „la“ und „no“ statt nach Orgel.
 */
(() => {
  'use strict';

  /** Frequenzen der ersten Formanten in Hertz, für eine tiefe Stimme. */
  const VOWELS = { a: [730, 1090, 2440, 3400], o: [570, 840, 2410, 3300], e: [530, 1840, 2480, 3500], i: [300, 2200, 2950, 3600] };
  const CLOSED = [280, 1000, 2300, 3300]; // Zunge oder Lippen zu
  const FORMANT = { gains: [1, 0.55, 0.3, 0.16], widths: [90, 110, 150, 220] };
  const VIBRATO = { speed: 5.2, depth: 16, delay: 0.18 }; // Tiefe in Cent
  const OPENING = 0.07; // Sekunden, bis der Mund offen ist
  const GLIDE = 0.035;
  const CONSONANT = 0.3; // Restlautstärke zwischen zwei Silben
  const LEVEL = 0.5;
  const ROOM = { time: 1.1, share: 0.22 };

  const frequencyOf = (note) => 440 * 2 ** ((note - 69) / 12);

  /** Kurzer Hall aus abklingendem Rauschen. Der Zufall ist festgelegt, damit jede Berechnung gleich klingt. */
  function createRoom(context) {
    const buffer = context.createBuffer(2, context.sampleRate * ROOM.time, context.sampleRate);
    let seed = 7;
    for (const side of [0, 1]) {
      const samples = buffer.getChannelData(side);
      for (let i = 0; i < samples.length; i++) {
        seed = (seed * 16807) % 2147483647;
        samples[i] = ((seed / 2147483647) * 2 - 1) * (1 - i / samples.length) ** 3;
      }
    }
    const room = context.createConvolver();
    room.buffer = buffer;
    return room;
  }

  /**
   * @param {BaseAudioContext} context
   * @param {{ time: number, note: number, duration: number, vowel: string }[]} syllables nach Zeit geordnet
   * @param {{ mouth: number }} voice Größe des Mundraums, 1 ist tief, 1.18 hell
   */
  function sing(context, syllables, { mouth }) {
    const end = Math.max(...syllables.map(({ time, duration }) => time + duration)) + 0.3;
    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    const wobble = context.createOscillator();
    wobble.frequency.value = VIBRATO.speed;
    const depth = context.createGain();
    wobble.connect(depth).connect(voice.detune);
    const breath = context.createGain();
    breath.gain.value = 0;

    const sum = context.createGain();
    sum.gain.value = LEVEL;
    const formants = CLOSED.map((frequency, index) => {
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency * mouth;
      const gain = context.createGain();
      gain.gain.value = FORMANT.gains[index];
      breath.connect(filter).connect(gain).connect(sum);
      return filter;
    });
    voice.connect(breath);
    const room = createRoom(context);
    const wet = context.createGain();
    wet.gain.value = ROOM.share;
    sum.connect(context.destination);
    sum.connect(room).connect(wet).connect(context.destination);

    syllables.forEach(({ time, note, duration, vowel }) => {
      voice.frequency.setTargetAtTime(frequencyOf(note), time - 0.01, GLIDE);
      depth.gain.setTargetAtTime(0, time, 0.02);
      depth.gain.setTargetAtTime(VIBRATO.depth, time + VIBRATO.delay, 0.12);
      breath.gain.setTargetAtTime(1, time + 0.012, 0.022);
      breath.gain.setTargetAtTime(CONSONANT, time + duration * 0.86, 0.03);
      breath.gain.setTargetAtTime(0, time + duration + 0.06, 0.05);
      formants.forEach((filter, index) => {
        const open = VOWELS[vowel][index] * mouth;
        filter.Q.setValueAtTime(open / FORMANT.widths[index], time);
        filter.frequency.setTargetAtTime(CLOSED[index] * mouth, Math.max(0, time - 0.05), 0.015);
        filter.frequency.setTargetAtTime(open, time + 0.01, OPENING / 3);
      });
    });
    voice.frequency.setValueAtTime(frequencyOf(syllables[0].note), 0);
    [voice, wobble].forEach((source) => { source.start(0); source.stop(end); });
  }

  window.Studio.sing = sing;
})();
