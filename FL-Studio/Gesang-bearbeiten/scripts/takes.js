/*
 * Die Zeile „Süße Zähne singen laut“, im Voraus berechnet: als rohe Aufnahme, sauber oder mit gewollten Fehlern.
 * Alle Fassungen sind gleich lang und liegen gleich im Takt, deshalb lassen sie sich zerschneiden und tauschen.
 */
(() => {
  'use strict';

  const { RATE, render, filter, gain, noiseSource, sing, hiss, toFrequency } = window.Studio.singer;
  const { kick, pad } = window.Studio.backing;

  const TEMPO = 90;
  const BEATS = 8;
  const LEAD = 0.25; // Sekunden vor Schlag 1, damit das erste S und ein Atmer davor Platz haben
  const DURATION = (BEATS * 60) / TEMPO;
  const LENGTH = Math.round(DURATION * RATE);
  const VOICE_LEVEL = 0.62;

  /** Die vier Stücke, an deren Grenzen geschnitten wird. `from` in Schlägen. */
  const PARTS = [{ text: 'Süße', from: 0 }, { text: 'Zähne', from: 2 }, { text: 'singen', from: 4 }, { text: 'laut', from: 5.5 }];
  /** Unterschiedliche Lautstärken sind Absicht: Daran zeigt sich der Kompressor. */
  const SYLLABLES = [
    { part: 0, beat: 0, length: 0.9, note: 60, vowel: 'i', loudness: 0.95, isSharp: true },
    { part: 0, beat: 1, length: 0.72, note: 62, vowel: 'e', loudness: 0.42, isSharp: true },
    { part: 1, beat: 2, length: 1.35, note: 64, vowel: 'e', loudness: 1, isSharp: true },
    { part: 1, beat: 3.5, length: 0.3, note: 62, vowel: 'e', loudness: 0.4 },
    { part: 2, beat: 4, length: 0.85, note: 60, vowel: 'i', loudness: 0.8, isSharp: true },
    { part: 2, beat: 5, length: 0.3, note: 59, vowel: 'e', loudness: 0.38 },
    { part: 3, beat: 5.5, length: 1.75, note: 57, vowel: 'a', loudness: 1 },
  ];
  const CHORDS = [[45, 57, 60, 64], [41, 53, 57, 60]]; // Am, F

  const toTime = (beat) => LEAD + (beat * 60) / TEMPO;

  /**
   * @param {object} options
   * @param {{ cents, delay, breath }[]} options.parts Fehler je Stück: Verstimmung, Verspätung in Sekunden, Lautstärke des Atmers davor
   * @param {boolean} options.isHard Tonhöhe ohne Anschleifen und Vibrato, wie bei harter Korrektur
   * @param {number} options.noise Lautstärke des Rauschens
   * @param {number} options.hum Lautstärke des Brummens, ohne Angabe wie das Rauschen
   * @param {boolean} options.isDull Mulm und fehlende Höhen wie bei einer unbearbeiteten Aufnahme
   */
  function renderVoice({ parts = [], isHard = false, noise = 0, hum = noise, isDull = false, sharpness = 0.2 } = {}) {
    return render(LENGTH, (context, destination) => {
      const output = gain(context, VOICE_LEVEL, destination);
      const mouth = isDull ? muffle(context, output) : output;
      SYLLABLES.forEach(({ part, beat, length, note, vowel, loudness, isSharp }) => {
        const { cents = 0, delay = 0 } = parts[part] ?? {};
        const start = toTime(beat) + delay;
        sing(context, mouth, { start, end: start + (length * 60) / TEMPO, note, vowel, loudness, cents, isHard });
        // Das S geht am Mulm vorbei, sonst wäre es nach dem Dämpfen nicht mehr scharf.
        if (isSharp) hiss(context, output, { start: start - 0.09, duration: 0.13, loudness: sharpness, type: 'highpass', frequency: 5600 });
      });
      parts.forEach(({ breath = 0 }, index) => {
        if (breath) hiss(context, output, { start: toTime(PARTS[index].from) - 0.24, duration: 0.26, loudness: breath, type: 'bandpass', frequency: 1500 });
      });
      if (noise || hum) addRoomNoise(context, output, noise, hum);
    });
  }

  function muffle(context, destination) {
    const dark = filter(context, 'highshelf', 3500, 0, destination);
    dark.gain.value = -7;
    const mud = filter(context, 'peaking', 300, 1.1, dark);
    mud.gain.value = 9;
    return mud;
  }

  function addRoomNoise(context, destination, noise, hum) {
    const air = noiseSource(context, DURATION);
    air.connect(gain(context, noise * 0.32, destination));
    air.start();
    [50, 100, 150].forEach((frequency, index) => {
      const tone = context.createOscillator();
      tone.frequency.value = frequency;
      tone.connect(gain(context, hum * [1.6, 1.6, 0.7][index], destination));
      tone.start();
    });
  }

  /** Beat und Akkorde. Ohne sie wäre nicht zu hören, ob jemand zu spät oder schief singt. */
  function renderBacking() {
    return render(LENGTH, (context, destination) => {
      const output = gain(context, 0.5, destination);
      for (let beat = 0; beat < BEATS; beat++) {
        if (beat % 2 === 0) kick(context, output, toTime(beat));
        else hiss(context, output, { start: toTime(beat), duration: 0.12, loudness: 0.4, type: 'bandpass', frequency: 1900 });
        [0, 0.5].forEach((offset) => hiss(context, output, { start: toTime(beat + offset), duration: 0.03, loudness: 0.14, type: 'highpass', frequency: 8500 }));
      }
      CHORDS.forEach((notes, index) => notes.forEach((note) => pad(context, output, toFrequency(note), toTime(index * 4), toTime(index * 4 + 3.6))));
    });
  }

  /** Schnittpunkte in Werten. Geschnitten wird kurz vor der Silbe, damit das S zum richtigen Stück gehört. */
  const CUTS = PARTS.map(({ from }, index) => (index ? Math.round((toTime(from) - LEAD) * RATE) : 0));
  const cutRange = (index) => [CUTS[index], CUTS[index + 1] ?? LENGTH];
  const FADE = Math.round(0.008 * RATE);

  /** Setzt je Stück einen Take ein, mit kurzen Blenden an den Schnitten. */
  function splice(takes, choices) {
    const result = new Float32Array(LENGTH);
    choices.forEach((choice, index) => {
      if (choice === null) return;
      const [from, to] = cutRange(index);
      for (let i = from; i < to; i++) result[i] = takes[choice][i] * Math.min(1, (i - from) / FADE, (to - i) / FADE);
    });
    return result;
  }

  /** Zeitraum jedes scharfen S, als Anteil der ganzen Aufnahme. */
  const SHARP_SPANS = SYLLABLES.filter(({ isSharp }) => isSharp).map(({ beat }) => [-0.1, 0.05].map((offset) => (toTime(beat) + offset) / DURATION));

  const mix = (...tracks) => tracks[0].map((_, i) => tracks.reduce((sum, track) => sum + track[i], 0));

  window.Studio.takes = { RATE, TEMPO, DURATION, LENGTH, PARTS, SHARP_SPANS, renderVoice, renderBacking, cutRange, splice, mix };
})();
