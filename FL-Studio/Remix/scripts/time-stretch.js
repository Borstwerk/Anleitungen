/*
 * Längt oder kürzt eine Aufnahme, ohne die Tonhöhe zu ändern (Verfahren WSOLA).
 * Sie wird in kurze Stücke zerlegt, die neu überlappt werden. Jedes Stück darf ein wenig rutschen,
 * bis seine Welle zur vorigen passt. Bei starkem Strecken hört man das, wie bei echten Programmen auch.
 */
(() => {
  'use strict';

  const FRAME = 1764; // 40 Millisekunden bei 44,1 kHz
  const HOP = FRAME / 2;
  const SLACK = 440; // so weit darf ein Stück rutschen
  const STRIDE = 4; // beim Vergleichen genügt jeder vierte Wert

  const fadeCurve = Float32Array.from({ length: FRAME }, (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / FRAME));

  /** Wie ähnlich sind sich zwei Stellen? */
  function similarity(samples, a, b) {
    let sum = 0;
    for (let i = 0; i < HOP; i += STRIDE) sum += (samples[a + i] ?? 0) * (samples[b + i] ?? 0);
    return sum;
  }

  /** Sucht rund um `center` das Stück, das `wanted` am besten fortsetzt. */
  function findMatch(samples, center, wanted) {
    let best = center;
    let bestScore = -Infinity;
    for (let start = Math.max(0, center - SLACK); start <= center + SLACK; start += STRIDE) {
      const score = similarity(samples, start, wanted);
      if (score > bestScore) { best = start; bestScore = score; }
    }
    return best;
  }

  /**
   * @param {Float32Array} samples
   * @param {number} factor 2 heißt doppelt so lang
   */
  function stretchTime(samples, factor) {
    const result = new Float32Array(Math.round(samples.length * factor));
    let position = 0;
    for (let start = -HOP; start < result.length; start += HOP) {
      const center = Math.max(0, Math.round((start + HOP) / factor) - HOP);
      position = start < 0 ? center : findMatch(samples, center, position + HOP);
      for (let i = Math.max(0, -start); i < FRAME && start + i < result.length; i++) {
        result[start + i] += (samples[position + i] ?? 0) * fadeCurve[i];
      }
    }
    return result;
  }

  window.Studio.stretchTime = stretchTime;
})();
