/* Schneidet eine Aufnahme in Scheiben: im festen Raster oder dort, wo ein neuer Schlag anfängt. */
(() => {
  'use strict';

  const { stepLength } = window.Studio;
  const { RATE, peakOf } = window.Studio.singer;

  const MAX_SLICES = 16;
  const WINDOW = 512;
  const HOP = 128;
  const HISTORY = 14; // so viele Fenster davor sagen, wie laut es bisher war
  const ATTACK_SHARE = 0.12; // ab diesem Anteil des Ausschlags hat der Schlag begonnen
  const LEAD_IN = 0.0015; // Sekunden Luft vor dem Schlag

  /**
   * `rise`: So viel mehr Energie als zuvor gilt als neuer Schlag. `floor`: Leiseres zählt nicht, gemessen am lautesten Fenster.
   * `gap`: Mindestabstand in Sekunden. Grob, mittel und fein entsprechen Dull, Medium und Sharp in FL Studio nur dem Sinn nach.
   */
  const cutModes = [
    { name: 'dull', label: 'grob', rise: 3, floor: 0.14, gap: 0.22 },
    { name: 'medium', label: 'mittel', rise: 2.1, floor: 0.03, gap: 0.12 },
    { name: 'sharp', label: 'fein', rise: 1.6, floor: 0.006, gap: 0.085 },
    { name: 'quarter', label: 'Raster: Viertel', steps: 4 },
    { name: 'eighth', label: 'Raster: Achtel', steps: 2 },
  ];

  function measureEnergy(samples) {
    const count = Math.max(Math.floor((samples.length - WINDOW) / HOP), 1);
    return Float32Array.from({ length: count }, (_, index) => {
      let sum = 0;
      for (let i = index * HOP; i < index * HOP + WINDOW; i++) sum += samples[i] * samples[i];
      return sum / WINDOW;
    });
  }

  /** Sucht rund um ein auffälliges Fenster den genauen Anfang des Schlags. */
  function refineStart(samples, around) {
    const from = Math.max(around - WINDOW, 0);
    const part = samples.subarray(from, around + 2 * WINDOW);
    const before = peakOf(samples.subarray(Math.max(from - WINDOW, 0), from + 1));
    const threshold = before + (peakOf(part) - before) * ATTACK_SHARE;
    const offset = part.findIndex((value) => Math.abs(value) > threshold);
    return Math.max(from + Math.max(offset, 0) - Math.round(LEAD_IN * RATE), 0);
  }

  function findHits(samples, { rise, floor, gap }) {
    const energy = measureEnergy(samples);
    const quietest = energy.reduce((highest, value) => Math.max(highest, value), 0) * floor;
    const distance = gap * RATE;
    const hits = [{ start: 0, strength: Infinity }];
    for (let index = 1; index < energy.length; index++) {
      const history = energy.subarray(Math.max(index - HISTORY, 0), index);
      const average = history.reduce((sum, value) => sum + value, 0) / history.length;
      const isHit = energy[index] > quietest && energy[index] > average * rise;
      if (!isHit || index * HOP - hits.at(-1).start < distance) continue;
      const start = refineStart(samples, index * HOP);
      if (start - hits.at(-1).start >= distance / 2) hits.push({ start, strength: energy[index] });
    }
    // Sind es zu viele, bleiben die lautesten.
    const kept = hits.sort((a, b) => b.strength - a.strength).slice(0, MAX_SLICES);
    return kept.map(({ start }) => start).sort((a, b) => a - b);
  }

  function findGrid({ samples, tempo }, { steps }) {
    const size = steps * stepLength(tempo) * RATE;
    return Array.from({ length: Math.ceil(samples.length / size - 0.1) }, (_, index) => Math.round(index * size));
  }

  /**
   * @param {{ samples: Float32Array, tempo: number }} recording
   * @param {string} modeName Name aus `cutModes`
   * @returns {{ start: number, end: number, step: number }[]} Grenzen als Position in der Aufnahme, `step` ist der nächstliegende Schritt
   */
  function cutRecording(recording, modeName) {
    const mode = cutModes.find(({ name }) => name === modeName);
    const toStep = (start) => Math.round(start / RATE / stepLength(recording.tempo));
    const found = (mode.steps ? findGrid(recording, mode) : findHits(recording.samples, mode)).slice(0, MAX_SLICES);
    // Zwei Schnitte im selben Sechzehntel hätten auf dem Brett nur einen Platz.
    const starts = found.filter((start, index) => index === 0 || toStep(start) !== toStep(found[index - 1]));
    return starts.map((start, index) => ({ start, end: starts[index + 1] ?? recording.samples.length, step: toStep(start) }));
  }

  Object.assign(window.Studio, { cutModes, cutRecording, MAX_SLICES });
})();
