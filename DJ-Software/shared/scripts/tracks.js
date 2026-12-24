/* Die zwei Songs zum Auflegen: je 32 Takte in vier Teilen zu acht Takten. A steht in a-Moll, B in e-Moll. */
(() => {
  'use strict';

  const BEATS_PER_BAR = 4;
  const STEPS_PER_BAR = 16;
  const BARS = 32;
  const PHRASE_BARS = 8;
  const PART_NAMES = ['Intro', 'Aufbau', 'Höhepunkt', 'Ausklang'];
  const PART_SHADES = [0.72, 0.86, 1, 0.62]; // Helligkeit im Bild, der Höhepunkt leuchtet am stärksten
  const BLOCK_BARS = 4; // nach so vielen Takten wiederholt sich ein Teil

  const every = (distance, first = 0) => Array.from({ length: Math.ceil((STEPS_PER_BAR - first) / distance) }, (_, index) => first + index * distance);

  /** `layers` nennt je Teil die Spuren, die mitspielen. `melody`: Schritt in vier Takten, Note, Länge. */
  const tracks = {
    a: {
      name: 'Nachtbus', key: 'a-Moll', code: '8A', tempo: 124, color: '#f0ac1c',
      layers: [
        ['kick', 'openHat', 'shaker', 'bass'],
        ['kick', 'openHat', 'shaker', 'clap', 'bass', 'chords'],
        ['kick', 'openHat', 'shaker', 'clap', 'bass', 'chords', 'pad', 'melody'],
        ['kick', 'openHat', 'clap', 'bass'],
      ],
      drums: { kick: every(4), clap: [4, 12], openHat: every(4, 2), shaker: every(2, 1) },
      chords: { voice: 'piano', steps: [0, 3, 6, 11, 14], notes: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [52, 55, 59, 62]] },
      bass: { steps: [2, 6, 10, 13], notes: [33, 29, 36, 28] },
      melody: {
        voice: 'chop',
        notes: [[0, 69, 3], [4, 72, 2], [7, 71, 3], [12, 67, 3], [16, 69, 3], [20, 72, 2], [23, 76, 5], [32, 76, 3], [36, 74, 2], [39, 72, 3], [44, 67, 3], [48, 71, 3], [52, 69, 2], [55, 67, 5]],
      },
      trims: { kick: 0.5, clap: 0.5, openHat: 0.6, shaker: 0.8, bass: 0.62, chords: 0.72, pad: 0.8, melody: 0.62 },
    },
    b: {
      name: 'Morgenlicht', key: 'e-Moll', code: '9A', tempo: 128, color: '#f08aa6',
      layers: [
        ['kick', 'hat', 'congaHigh', 'congaLow', 'bass'],
        ['kick', 'hat', 'congaHigh', 'congaLow', 'snare', 'bass', 'chords'],
        ['kick', 'hat', 'congaHigh', 'congaLow', 'snare', 'bass', 'chords', 'pad', 'melody'],
        ['kick', 'hat', 'snare', 'bass', 'congaHigh', 'congaLow'],
      ],
      drums: { kick: every(4), snare: [4, 12], hat: every(2), congaHigh: [3, 6, 11], congaLow: [8, 14] },
      chords: { voice: 'pluck', steps: every(2), isArpeggio: true, notes: [[64, 67, 71, 76], [60, 64, 67, 72], [67, 71, 74, 79], [62, 66, 69, 74]] },
      bass: { steps: [0, 3, 6, 8, 11, 14], notes: [28, 36, 31, 38] },
      melody: {
        voice: 'bell',
        notes: [[0, 83, 4], [6, 79, 4], [12, 76, 4], [16, 79, 4], [22, 76, 6], [32, 83, 4], [38, 86, 4], [44, 83, 4], [48, 81, 4], [54, 78, 8]],
      },
      trims: { kick: 0.5, snare: 0.55, hat: 0.5, congaHigh: 0.8, congaLow: 0.8, bass: 0.6, chords: 0.8, pad: 0.8, melody: 0.5 },
    },
  };

  /** Abstand bis zum nächsten Anschlag, der letzte klingt bis zum Taktende. */
  const lengthAt = (steps, step) => (steps.find((next) => next > step) ?? STEPS_PER_BAR) - step;

  /**
   * Plant die vier Takte, aus denen ein Teil des Songs besteht.
   * @param {number} phrase Nummer des Teils, 0 bis 3
   * @param {number} shift verschiebt alle Töne um Halbtöne, auch um Bruchteile
   */
  function playBlock(synth, track, phrase, shift) {
    const step = 60 / track.tempo / 4;
    const layers = track.layers[phrase];
    const has = (layer) => layers.includes(layer);
    for (let bar = 0; bar < BLOCK_BARS; bar++) {
      const start = bar * STEPS_PER_BAR * step;
      const at = (place) => start + place * step;

      Object.entries(track.drums).filter(([voice]) => has(voice)).forEach(([voice, steps]) => {
        steps.forEach((place) => synth.play(voice, { time: at(place), velocity: 0.8, trim: track.trims[voice] }));
      });
      if (has('bass')) {
        const { steps, notes } = track.bass;
        steps.forEach((place) => synth.play('bass', {
          time: at(place), notes: [notes[bar] + shift], duration: Math.min(lengthAt(steps, place), 3) * step * 0.9, trim: track.trims.bass,
        }));
      }
      const chord = track.chords.notes[bar].map((note) => note + shift);
      if (has('chords')) {
        const { voice, steps, isArpeggio } = track.chords;
        steps.forEach((place, index) => synth.play(voice, {
          time: at(place), notes: isArpeggio ? [chord[index % chord.length]] : chord, duration: lengthAt(steps, place) * step * 0.7, trim: track.trims.chords,
        }));
      }
      if (has('pad')) chord.forEach((note) => synth.play('strings', { time: start, notes: [note], duration: STEPS_PER_BAR * step, trim: track.trims.pad }));
      if (has('melody')) {
        const first = (bar) * STEPS_PER_BAR;
        track.melody.notes.filter(([place]) => place >= first && place < first + STEPS_PER_BAR).forEach(([place, note, length]) => {
          synth.play(track.melody.voice, { time: at(place - first), notes: [note + shift], duration: length * step, trim: track.trims.melody });
        });
      }
    }
  }

  /** Abstand zum nächsten Vielfachen von `size`, negativ heißt davor. */
  const wrapped = (distance, size) => ((((distance + size / 2) % size) + size) % size) - size / 2;

  const totalBeats = BARS * BEATS_PER_BAR;
  Object.assign(window.Studio, { tracks, playBlock, wrapped, PART_NAMES, PART_SHADES, PART_BEATS: PHRASE_BARS * BEATS_PER_BAR, trackGrid: { BEATS_PER_BAR, BLOCK_BEATS: BLOCK_BARS * BEATS_PER_BAR, PHRASE_BEATS: PHRASE_BARS * BEATS_PER_BAR, totalBeats } });
})();
