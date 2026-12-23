/*
 * Lautheit nach ITU-R BS.1770: erst hören wie das Ohr (K-Filter), dann mitteln, leise Stellen zählen nicht mit.
 * Arbeitet auf fertigen Aufnahmen, deshalb ist das Ergebnis genauer als eine mitlaufende Anzeige.
 */
(() => {
  'use strict';

  const BLOCK = 0.4; // Sekunden
  const OVERLAP = 4; // jeder Block beginnt ein Viertel später
  const SILENCE = -70; // LUFS, absolute Schwelle
  const RELATIVE_GATE = -10; // LU unter dem Mittel

  const toDecibels = (factor) => 20 * Math.log10(Math.max(factor, 1e-6));
  const toFactor = (decibels) => 10 ** (decibels / 20);
  const toLoudness = (power) => -0.691 + 10 * Math.log10(Math.max(power, 1e-12));
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

  /** Die zwei Filter der Norm: Höhenanhebung für die Wirkung des Kopfes, dann ein Hochpass. */
  function createKFilters(rate) {
    const shelfK = Math.tan((Math.PI * 1681.9744509555319) / rate);
    const shelfQ = 0.7071752369554193;
    const high = 10 ** (3.99984385397 / 20);
    const band = high ** 0.499666774155;
    const shelfScale = 1 + shelfK / shelfQ + shelfK * shelfK;
    const passK = Math.tan((Math.PI * 38.13547087613982) / rate);
    const passQ = 0.5003270373253953;
    const passScale = 1 + passK / passQ + passK * passK;
    return [
      {
        b: [(high + (band * shelfK) / shelfQ + shelfK * shelfK) / shelfScale, (2 * (shelfK * shelfK - high)) / shelfScale, (high - (band * shelfK) / shelfQ + shelfK * shelfK) / shelfScale],
        a: [(2 * (shelfK * shelfK - 1)) / shelfScale, (1 - shelfK / shelfQ + shelfK * shelfK) / shelfScale],
      },
      { b: [1, -2, 1], a: [(2 * (passK * passK - 1)) / passScale, (1 - passK / passQ + passK * passK) / passScale] },
    ];
  }

  function applyFilter(samples, { b, a }) {
    const result = new Float32Array(samples.length);
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < samples.length; i++) {
      const y = b[0] * samples[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
      [x2, x1, y2, y1] = [x1, samples[i], y1, y];
      result[i] = y;
    }
    return result;
  }

  /** @returns {number[]} Leistung je Block, beide Kanäle zusammen */
  function measureBlocks(channels, rate) {
    const filters = createKFilters(rate);
    const weighted = channels.map((samples) => filters.reduce(applyFilter, samples));
    const size = Math.round(BLOCK * rate);
    const count = Math.max(1, Math.floor(((channels[0].length - size) * OVERLAP) / size) + 1);
    return Array.from({ length: count }, (_, index) => {
      const start = Math.round((index * size) / OVERLAP);
      return weighted.reduce((total, samples) => total + mean(samples.subarray(start, start + size).map((value) => value * value)), 0);
    });
  }

  /** Mittlere Lautheit einer Stereoaufnahme in LUFS. */
  function measureLoudness(channels, rate) {
    const audible = measureBlocks(channels, rate).filter((power) => toLoudness(power) > SILENCE);
    if (!audible.length) return SILENCE;
    const gate = toLoudness(mean(audible)) + RELATIVE_GATE;
    return toLoudness(mean(audible.filter((power) => toLoudness(power) > gate)));
  }

  /** Höchster Ausschlag in Dezibel. Über 0 übersteuert die Datei. */
  const measurePeak = (channels) => toDecibels(Math.max(...channels.map(window.Studio.singer.peakOf)));

  /** Bringt eine Aufnahme auf die gewünschte Lautheit, wie ein Streamingdienst. */
  function normalize(channels, rate, target) {
    const factor = toFactor(target - measureLoudness(channels, rate));
    return channels.map((samples) => window.Studio.singer.scaled(samples, factor));
  }

  window.Studio.loudness = { measureLoudness, measurePeak, normalize, toFactor };
})();
