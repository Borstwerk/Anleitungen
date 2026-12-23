/* Singstimme ohne Samples, im Voraus berechnet: Ein Sägezahn wird durch die Resonanzen des Mundraums zum Vokal. */
(() => {
  'use strict';

  const RATE = 44100;
  /** Resonanzen des Mundraums in Hertz. */
  const VOWELS = { a: [780, 1180, 2700], o: [480, 820, 2600], e: [430, 1950, 2700], i: [300, 2200, 2950] };

  const toFrequency = (note) => 440 * 2 ** ((note - 69) / 12);
  const peakOf = (samples) => samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
  const energyOf = (samples) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
  const scaled = (samples, factor) => samples.map((value) => value * factor);

  /** Lehmer-Generator: Zufall mit festem Anfang, von -1 bis 1. */
  let noiseState = 1;
  function nextNoise() {
    noiseState = (noiseState * 48271) % 2147483647;
    return (noiseState / 2147483647) * 2 - 1;
  }

  /** Berechnet eine Tonspur mit `length` Werten. `draw(context, destination)` baut den Klang auf. */
  async function render(length, draw) {
    const context = new OfflineAudioContext(1, length, RATE);
    noiseState = 1;
    draw(context, context.destination);
    return (await context.startRendering()).getChannelData(0);
  }

  /** Rauschen, das bei jeder Berechnung gleich ausfällt. Sonst fänden Schnitt und Messung jedes Mal andere Werte. */
  function noiseSource(context, duration) {
    const buffer = context.createBuffer(1, Math.ceil(duration * RATE), RATE);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = nextNoise();
    const source = context.createBufferSource();
    source.buffer = buffer;
    return source;
  }

  function filter(context, type, frequency, q, destination) {
    const node = context.createBiquadFilter();
    Object.assign(node, { type });
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(destination);
    return node;
  }

  function gain(context, value, destination) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(destination);
    return node;
  }

  /**
   * Ein gesungener Ton. Zeiten in Sekunden.
   * @param {object} note `cents` verstimmt den Ton, `isHard` lässt Anschleifen und Vibrato weg,
   *   `formant` verschiebt die Resonanzen: über 1 klingt nach kleinem, unter 1 nach großem Mund
   */
  function sing(context, destination, { start, end, note, vowel, loudness, cents = 0, isHard = false, formant = 1 }) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(loudness, start + 0.045);
    envelope.gain.setValueAtTime(loudness, Math.max(end - 0.09, start + 0.05));
    envelope.gain.linearRampToValueAtTime(0, end);

    const throat = gain(context, 1, gain(context, 0.12, envelope)); // etwas Brust unter den Vokalen
    VOWELS[vowel].forEach((frequency, index) => {
      throat.connect(filter(context, 'bandpass', frequency * formant, 7 + index * 2, gain(context, [1, 0.6, 0.28][index], envelope)));
    });

    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    voice.detune.value = cents;
    voice.frequency.setValueAtTime(toFrequency(note) * (isHard ? 1 : 0.95), start);
    voice.frequency.exponentialRampToValueAtTime(toFrequency(note), start + 0.07);
    voice.connect(throat);
    voice.start(start);
    voice.stop(end);
    if (!isHard) addVibrato(context, voice, start, end);

    const breath = noiseSource(context, end - start);
    breath.connect(filter(context, 'highpass', 3000, 0.7, gain(context, 0.02, envelope)));
    breath.start(start);
  }

  function addVibrato(context, voice, start, end) {
    const vibrato = context.createOscillator();
    vibrato.frequency.value = 5.4;
    const depth = context.createGain();
    depth.gain.setValueAtTime(0, start + 0.12);
    depth.gain.linearRampToValueAtTime(22, start + 0.45); // Hundertstel eines Halbtons
    vibrato.connect(depth).connect(voice.detune);
    vibrato.start(start);
    vibrato.stop(end);
  }

  /** Rauschen, das an- und abschwillt: scharfes S oder Atmer, je nach Filter. */
  function hiss(context, destination, { start, duration, loudness, type, frequency }) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(loudness, start + duration * 0.4);
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    const source = noiseSource(context, duration);
    source.connect(filter(context, type, frequency, 0.8, envelope));
    source.start(start);
  }

  /** Öffnung des Mundes von 0 bis 1, `count` Werte über die ganze Länge. */
  function measureMouth(voice, count) {
    const size = voice.length / count;
    return Array.from({ length: count }, (_, index) => (
      Math.min(1, peakOf(voice.subarray(Math.round(index * size), Math.round((index + 1) * size))) * 1.3)));
  }

  window.Studio.singer = { RATE, render, noiseSource, filter, gain, sing, hiss, measureMouth, peakOf, energyOf, scaled, toFrequency };
})();
