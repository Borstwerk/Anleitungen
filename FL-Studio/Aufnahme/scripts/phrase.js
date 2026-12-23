/*
 * Die gesungene Phrase, einmal im Voraus berechnet und in ihre Bestandteile zerlegt.
 * Aus den Bestandteilen mischt booth.js jede Aufnahme, deshalb reagiert die Seite sofort auf jeden Regler.
 */
(() => {
  'use strict';

  const { RATE, render: renderSamples, noiseSource, filter, gain, sing, measureMouth, peakOf, energyOf, scaled } = window.Studio.singer;

  const TEMPO = 92;
  const BEATS = 8;
  const DURATION = (BEATS * 60) / TEMPO;
  const LENGTH = Math.round(DURATION * RATE);
  const MOUTH_RATE = 60; // Werte pro Sekunde für die Mundbewegung

  /** [Schlag, Länge in Schlägen, Ton, Vokal, Lautstärke, beginnt mit P?] */
  const SYLLABLES = [
    [0, 0.45, 62, 'a', 0.7, true], [0.5, 0.45, 64, 'a', 0.6, false], [1, 0.9, 66, 'o', 0.8, true],
    [2, 1.4, 69, 'a', 1, true], [3.5, 0.45, 66, 'e', 0.65, false], [4, 0.9, 67, 'o', 0.85, true],
    [5, 0.45, 66, 'a', 0.65, false], [5.5, 0.45, 64, 'e', 0.6, false], [6, 1.6, 62, 'a', 0.85, true],
  ];

  const seconds = (beats) => (beats * 60) / TEMPO;

  const render = (draw) => renderSamples(LENGTH, draw);

  function singSyllable(context, destination, [beat, length, note, vowel, loudness]) {
    sing(context, destination, { start: seconds(beat), end: seconds(beat + length), note, vowel, loudness });
  }

  /** Luftstoß eines P: ein dumpfer Schlag, der nur entsteht, wenn er das Mikrofon direkt trifft. */
  function popSyllable(context, destination, [beat]) {
    const start = seconds(beat);
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(1, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    const push = context.createOscillator();
    push.frequency.setValueAtTime(95, start);
    push.frequency.exponentialRampToValueAtTime(38, start + 0.12);
    push.connect(envelope);
    push.start(start);
    push.stop(start + 0.17);
    const air = noiseSource(context, 0.17);
    air.connect(filter(context, 'lowpass', 260, 0.7, gain(context, 1.6, envelope)));
    air.start(start);
  }

  /** Nachhall eines Zimmers. Die Phrase läuft in Schleife, deshalb klingt ihr Ende in den Anfang hinein. */
  function reverberate(dry, { decay, brightness }) {
    return render((context, destination) => {
      const impulse = context.createBuffer(1, Math.ceil(decay * RATE), RATE);
      const samples = impulse.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const time = i / RATE;
        samples[i] = time < 0.004 ? 0 : (Math.random() * 2 - 1) * Math.exp((-6.9 * time) / decay);
      }
      const convolver = context.createConvolver();
      convolver.buffer = impulse;
      convolver.connect(filter(context, 'lowpass', brightness, 0.5, destination));
      const source = context.createBufferSource();
      source.buffer = context.createBuffer(1, LENGTH, RATE);
      source.buffer.copyToChannel(dry, 0);
      source.loop = true;
      source.connect(convolver);
      source.start(0, DURATION - Math.min(decay, DURATION / 2));
      source.loopStart = 0;
    }).then((wet) => rotate(wet, Math.min(decay, DURATION / 2)));
  }

  /** Der Hall startet mit dem Ende der Phrase. Danach rückt der Anfang wieder an die erste Stelle. */
  function rotate(samples, offset) {
    const shift = Math.round(offset * RATE);
    const turned = new Float32Array(samples.length);
    turned.set(samples.subarray(shift));
    // Dieses Stück ist noch ohne vollen Vorlauf berechnet. Es liegt am leisen Ende und fällt nicht auf.
    turned.set(samples.subarray(0, shift), samples.length - shift);
    return turned;
  }

  /**
   * Alle Bestandteile der Phrase. Die Stimme erreicht höchstens 1, der Hall ist auf ihre Energie bezogen.
   * @returns {Promise<{ voice, body, pop, bareRoom, softRoom, mouth }>}
   */
  async function createPhrase() {
    const raw = await render((context, destination) => SYLLABLES.forEach((syllable) => singSyllable(context, destination, syllable)));
    const voice = scaled(raw, 1 / peakOf(raw));
    const energy = energyOf(voice);
    const matched = (samples) => scaled(samples, energy / energyOf(samples));
    const [body, pop, bareRoom, softRoom] = await Promise.all([
      render((context, destination) => {
        const source = context.createBufferSource();
        source.buffer = context.createBuffer(1, LENGTH, RATE);
        source.buffer.copyToChannel(voice, 0);
        source.connect(filter(context, 'lowpass', 320, 0.7, destination));
        source.start();
      }),
      render((context, destination) => SYLLABLES.filter(([, , , , , isPlosive]) => isPlosive).forEach((syllable) => popSyllable(context, destination, syllable))),
      reverberate(voice, { decay: 0.95, brightness: 5200 }),
      reverberate(voice, { decay: 0.16, brightness: 2600 }),
    ]);
    return { voice, body, pop: scaled(pop, 1 / peakOf(pop)), bareRoom: matched(bareRoom), softRoom: matched(softRoom), mouth: measureMouth(voice, Math.round(DURATION * MOUTH_RATE)) };
  }

  Object.assign(window.Studio, { createPhrase, phraseFormat: { RATE, DURATION, LENGTH } });
})();
