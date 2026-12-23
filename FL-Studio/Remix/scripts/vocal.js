/* Der Gesang als Aufnahme: einmal berechnet, danach nur noch gestreckt oder schneller abgespielt. */
(() => {
  'use strict';

  const { remixRules, stretchTime } = window.Studio;
  const { RATE, render, sing, scaled, peakOf } = window.Studio.singer;
  const { SOURCE, LOOP_STEPS, melody } = remixRules;

  const PEAK = 0.7;
  const STEP = 60 / SOURCE.tempo / 4;
  const LENGTH = Math.round(LOOP_STEPS * STEP * RATE);

  /** @returns {Promise<Float32Array>} vier Takte im Tempo der Aufnahme */
  async function renderVocal() {
    const samples = await render(LENGTH, (context, destination) => melody.forEach(({ step, note, length, vowel }) => {
      const start = step * STEP + 0.005;
      sing(context, destination, { start, end: start + length * STEP - 0.03, note, vowel, loudness: 0.8 });
    }));
    return scaled(samples, PEAK / peakOf(samples));
  }

  /**
   * Passt die Aufnahme an Tempo und Tonhöhe an.
   * @returns {{ samples: Float32Array, rate: number }} mit dieser Geschwindigkeit abgespielt, füllt sie genau vier Takte
   */
  function fitVocal(source, { tempo, mode, pitch }) {
    const speed = tempo / SOURCE.tempo;
    if (mode === 'resample') return { samples: source, rate: speed };
    const rate = 2 ** (pitch / 12);
    const factor = rate / speed;
    return { samples: factor === 1 ? source : stretchTime(source, factor), rate };
  }

  /** Wie weit steht der Mund offen? @param {number} step Stelle in Sechzehnteln, mit Nachkommastellen */
  function mouthAt(step) {
    const current = melody.find(({ step: start, length }) => step >= start && step < start + length);
    if (!current) return 0;
    const wobble = 0.12 * Math.sin(step * 4);
    return (current.vowel === 'a' ? 0.95 : 0.65) + wobble;
  }

  Object.assign(window.Studio, { renderVocal, fitVocal, mouthAt });
})();
