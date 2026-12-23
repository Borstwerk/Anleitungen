/*
 * Rechenregeln eines Klangs: Anteile der Oszillatoren, Hüllkurven, LFO und Filter.
 * Der Klangerzeuger und das sichtbare Klangband benutzen dieselben Formeln.
 */
(() => {
  'use strict';

  const TURN = Math.PI * 2;
  const MIN_ATTACK = 0.002;
  const LFO_REACH = { cutoff: 2, pitch: 0.6 }; // bei voller Stärke: Oktaven am Filter, Halbtöne an der Tonhöhe

  /** Zeitkonstante, mit der ein exponentieller Abfall nach `time` Sekunden fast fertig ist. */
  const settling = (time) => time / 3 + 0.001;

  const frequencyOf = (note) => 440 * 2 ** ((note - 69) / 12);

  /** Anteile der drei Oszillatoren wie in 3x Osc. Die Summe ist immer 1. */
  function sharesOf({ oscillators: [, second, third] }) {
    const two = second.mix / 100;
    const three = third.mix / 100;
    return [(1 - two) * (1 - three), two * (1 - three), three];
  }

  /* ---------- Verlauf einer Note. Zeiten in Sekunden seit dem Anschlag ---------- */

  function heldLevel({ attack, decay, sustain }, time) {
    if (time < 0) return 0;
    const rise = Math.max(MIN_ATTACK, attack);
    if (time < rise) return time / rise;
    return sustain + (1 - sustain) * Math.exp(-(time - rise) / settling(decay));
  }

  /** @param {number} heldFor Dauer bis zum Loslassen, `Infinity` solange die Taste unten ist */
  function levelAt(patch, time, heldFor = Infinity) {
    if (time <= heldFor) return heldLevel(patch, time);
    return heldLevel(patch, heldFor) * Math.exp(-(time - heldFor) / settling(patch.release));
  }

  const LFO_SHAPES = {
    sine: (phase) => Math.sin(phase * TURN),
    triangle: (phase) => 1 - 4 * Math.abs(((phase + 0.25) % 1) - 0.5),
    square: (phase) => (phase % 1 < 0.5 ? 1 : -1),
  };

  const lfoAt = ({ lfoWave, lfoRate }, time) => LFO_SHAPES[lfoWave](Math.max(0, time) * lfoRate);

  function cutoffAt(patch, time) {
    const rise = Math.max(MIN_ATTACK, patch.filterAttack);
    const envelope = time < rise ? Math.max(0, time) / rise : Math.exp(-(time - rise) / settling(patch.filterDecay));
    const wobble = patch.lfoTarget === 'cutoff' ? lfoAt(patch, time) * (patch.lfoDepth / 100) * LFO_REACH.cutoff : 0;
    return patch.cutoff * 2 ** (patch.filterAmount * envelope + wobble);
  }

  /** Abweichung von der gespielten Tonhöhe in Halbtönen, ohne die Verstimmung der Oszillatoren. */
  function bendAt(patch, time) {
    const drop = patch.pitchAmount * Math.exp(-Math.max(0, time) / settling(patch.pitchDecay));
    const vibrato = patch.lfoTarget === 'pitch' ? lfoAt(patch, time) * (patch.lfoDepth / 100) * LFO_REACH.pitch : 0;
    return drop + vibrato;
  }

  /** Tremolo als Faktor auf die Lautstärke. */
  function tremoloAt(patch, time) {
    if (patch.lfoTarget !== 'volume') return 1;
    const depth = patch.lfoDepth / 200;
    return 1 - depth + depth * lfoAt(patch, time);
  }

  /* ---------- Filter ---------- */

  const linear = (decibels) => 10 ** (decibels / 20);

  /** Wirkung des Filters auf eine Frequenz: Verstärkung und Phasendrehung. */
  function filterResponse({ filterType, resonance }, cutoff, frequency) {
    const ratio = frequency / cutoff;
    const damping = ratio / linear(resonance);
    const real = 1 - ratio * ratio;
    const size = real * real + damping * damping;
    const [upReal, upImaginary] = { lowpass: [1, 0], highpass: [-ratio * ratio, 0], bandpass: [0, damping] }[filterType];
    return {
      gain: Math.hypot(upReal, upImaginary) / Math.sqrt(size),
      phase: Math.atan2(upImaginary, upReal) - Math.atan2(damping, real),
    };
  }

  /* ---------- Wellenformen ---------- */

  const NOISE = Array.from({ length: 24 }, (_, index) => ({
    ratio: 0.9 + index * 1.37, amplitude: 0.26, phase: ((index * 7919) % 97) / 97,
  }));

  /** Teiltöne einer Wellenform: Vielfaches der Grundfrequenz und Stärke. */
  function partialsOf(wave) {
    if (wave === 'noise') return NOISE;
    const highest = 16; // Mehr löst das Klangband nicht auf.
    const numbers = Array.from({ length: highest }, (_, index) => index + 1);
    const strength = {
      sine: (n) => (n === 1 ? 1 : 0),
      triangle: (n) => (n % 2 ? (8 / Math.PI ** 2) * (n % 4 === 1 ? 1 : -1) / n ** 2 : 0),
      square: (n) => (n % 2 ? 4 / Math.PI / n : 0),
      saw: (n) => (2 / Math.PI) * (n % 2 ? 1 : -1) / n,
    }[wave];
    // Sanftes Auslaufen verhindert, dass die gekappte Reihe an den Kanten überschwingt.
    return numbers.map((n) => ({ ratio: n, amplitude: strength(n) * Math.cos((n / (highest + 1)) * (Math.PI / 2)), phase: 0 }))
      .filter(({ amplitude }) => amplitude !== 0);
  }

  /** Exakte Kurve einer Wellenform, `phase` von 0 bis 1, für Kurvenscheiben und Symbole. */
  const CURVES = {
    sine: (phase) => Math.sin(phase * TURN),
    triangle: LFO_SHAPES.triangle,
    square: LFO_SHAPES.square,
    saw: (phase) => 2 * ((phase + 0.5) % 1) - 1,
    noise: (phase) => Math.sin(phase * 53) * 0.5 + Math.sin(phase * 131 + 2) * 0.5,
  };

  window.Studio.patchRules = {
    LFO_REACH, MIN_ATTACK, CURVES, settling, frequencyOf, sharesOf, heldLevel, levelAt, cutoffAt, bendAt, lfoAt, tremoloAt, filterResponse, partialsOf,
  };
})();
