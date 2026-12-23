/*
 * Das Lied der Puppen: vier Takte, vier Mischungen. Jede Edition enthält die Teile aller kleineren.
 * Alles wird einmal vorab berechnet, danach lässt sich beim Spielen ohne Bruch von einer zur anderen wechseln.
 */
(() => {
  'use strict';

  const { singer, createSynth } = window.Studio;
  const { RATE, sing } = singer;

  const TEMPO = 126;
  const STEP = 60 / TEMPO / 4; // Sechzehntel in Sekunden
  const STEPS = 64;
  const LENGTH = Math.round(STEPS * STEP * RATE);
  const PEAK = 0.8;
  const TAIL = 0.03; // Pause vor dem nächsten Ton
  const MOUTH_VALUES = STEPS * 8;

  const CHORDS = [[62, 65, 69], [58, 62, 67], [61, 64, 69], [62, 65, 69]]; // d-Moll, g-Moll, A-Dur, d-Moll
  const BASSES = [[38, 45], [43, 38], [45, 40], [38, 45]];
  /** Schritt, Tonhöhe, Länge, Vokal, dazu ein Ton darüber und einer darunter für den Chor. */
  const MELODY = [
    [0, 69, 4, 'a', 74, 65], [4, 69, 2, 'e', 74, 65], [6, 70, 2, 'i', 74, 67], [8, 69, 4, 'a', 74, 65], [12, 65, 4, 'o', 69, 62],
    [16, 67, 4, 'a', 70, 62], [20, 67, 2, 'e', 70, 62], [22, 69, 2, 'i', 72, 65], [24, 67, 4, 'a', 70, 62], [28, 62, 4, 'o', 67, 58],
    [32, 64, 4, 'a', 69, 61], [36, 64, 2, 'e', 69, 61], [38, 65, 2, 'i', 69, 62], [40, 67, 4, 'a', 73, 64], [44, 64, 4, 'e', 69, 61],
    [48, 65, 3, 'a', 69, 62], [51, 64, 1, 'e', 69, 61], [52, 62, 4, 'o', 65, 57], [56, 62, 8, 'a', 69, 57],
  ];
  /** Stellen, an denen die Mischung ab Signature ein kurzes Stück wiederholt: Anfang, Länge und Stück in Schritten. */
  const STUTTERS = [{ start: 28, length: 4, slice: 1 }, { start: 56, length: 4, slice: 2 }, { start: 60, length: 4, slice: 0.5 }];

  /** Berechnet eine Schleife in Stereo. Sie läuft zweimal, damit der Nachhall vom Ende am Anfang mitklingt. */
  async function renderLoop(plan) {
    const context = new OfflineAudioContext(2, LENGTH * 2, RATE);
    const synth = createSynth(context);
    synth.setMastered(true, 0);
    synth.setDucking(false);
    synth.setTempo(TEMPO);
    [0, STEPS].forEach((offset) => plan({ context, synth, at: (step) => (step + offset) * STEP }));
    const buffer = await context.startRendering();
    return [0, 1].map((side) => buffer.getChannelData(side).slice(LENGTH));
  }

  /** Polka: Bass auf dem Schlag, Akkord dazwischen. */
  function playBand({ synth, at }) {
    for (let step = 0; step < STEPS; step += 2) {
      const bar = Math.floor(step / 16);
      const time = at(step);
      const isBeat = step % 4 === 0;
      if (isBeat) {
        synth.play('kick', { time, velocity: 0.8, trim: 0.55 });
        synth.play('bass', { time, notes: [BASSES[bar][(step / 4) % 2]], duration: STEP * 2.6, velocity: 0.75, trim: 0.7 });
      } else if (step % 4 === 2) {
        synth.play('piano', { time, notes: CHORDS[bar], duration: STEP * 1.2, velocity: 0.8, trim: 0.8 });
        synth.play('hat', { time, velocity: 0.7, trim: 0.7 });
      }
      if (step % 16 === 12) synth.play('snare', { time, velocity: 0.7, trim: 0.5 });
    }
  }

  /** @param {{ pitch: number, formant: number, loudness: number, pan: number }[]} parts `pitch` ist die Spalte in MELODY */
  const singParts = (parts) => ({ context, synth, at }) => parts.forEach(({ pitch, formant, loudness, pan }) => {
    const mouth = synth.createInput({ gain: 1, pan, reverb: 0.28 });
    MELODY.forEach((entry) => {
      const [step, , length, vowel] = entry;
      sing(context, mouth, { start: at(step), end: at(step + length) - TAIL, note: entry[pitch], vowel, formant, loudness });
    });
  });

  const LEAD = [{ pitch: 1, formant: 1.06, loudness: 0.62, pan: 0 }];
  const HARMONY = [{ pitch: 4, formant: 1.24, loudness: 0.36, pan: 0.5 }, { pitch: 5, formant: 0.84, loudness: 0.44, pan: -0.5 }];

  const add = (left, right) => left.map((channel, side) => channel.map((value, index) => value + right[side][index]));

  /** Welche Stelle der Aufnahme klingt? Beim Stottern eine frühere als die, an der das Lied gerade steht. */
  function heardStep(step) {
    const stutter = STUTTERS.find(({ start, length }) => step >= start && step < start + length);
    return stutter ? stutter.start + ((step - stutter.start) % stutter.slice) : step;
  }

  /** Wiederholt kurze Stücke, wie Gross Beat es mit seinem Puffer tut. Kurze Blenden vermeiden Knacken. */
  function stutter(channel) {
    const result = channel.slice();
    const fade = 0.004 * RATE;
    STUTTERS.forEach(({ start, length, slice }) => {
      const from = Math.round(start * STEP * RATE);
      const size = Math.round(slice * STEP * RATE);
      const end = Math.min(Math.round((start + length) * STEP * RATE), channel.length);
      for (let i = from; i < end; i++) {
        const place = (i - from) % size;
        result[i] = channel[from + place] * Math.min(1, place / fade, (size - place) / fade);
      }
    });
    return result;
  }

  const toMono = ([left, right]) => left.map((value, index) => (value + right[index]) / 2);

  /** Wie weit der Mund aufgeht, im Verhältnis zur lautesten Stelle. */
  function mouthOf(channels) {
    const values = singer.measureMouth(toMono(channels), MOUTH_VALUES);
    const loudest = Math.max(...values);
    return values.map((value) => value / loudest);
  }

  /** @returns {Promise<{ mixes: Record<string, Float32Array[]>, mouthsAt: (share: number) => Record<string, number>, isStuttering: (share: number) => boolean }>} */
  async function renderChoir() {
    const [band, lead, harmony] = await Promise.all([renderLoop(playBand), renderLoop(singParts(LEAD)), renderLoop(singParts(HARMONY))]);
    const withVoice = add(band, lead);
    const withChoir = add(withVoice, harmony);
    const raw = { F: band, P: withVoice, S: withVoice.map(stutter), A: withChoir.map(stutter) };
    // Ein Faktor für alle, damit die Unterschiede in der Lautstärke echt bleiben.
    const factor = PEAK / Math.max(...Object.values(raw).flat().map(singer.peakOf));
    const mixes = Object.fromEntries(Object.entries(raw).map(([id, channels]) => [id, channels.map((channel) => singer.scaled(channel, factor))]));
    const mouths = { F: mouthOf(band), P: mouthOf(lead), S: mouthOf(lead), A: mouthOf(harmony) };
    const isStuttering = (share) => heardStep(share * STEPS) !== share * STEPS;

    /** @param {number} share Stelle in der Schleife von 0 bis 1 */
    function mouthsAt(share) {
      const read = (values, step) => values[Math.floor((step / STEPS) * MOUTH_VALUES) % MOUTH_VALUES];
      const heard = heardStep(share * STEPS);
      return {
        F: read(mouths.F, share * STEPS), P: read(mouths.P, share * STEPS),
        S: isStuttering(share) ? read(mouths.S, heard) : 0, // singt nur, wenn es stottert
        A: read(mouths.A, share * STEPS),
      };
    }

    return { mixes, mouthsAt, isStuttering };
  }

  Object.assign(window.Studio, { renderChoir, choirSong: { RATE, STEPS, DURATION: LENGTH / RATE, BEATS: STEPS / 4 } });
})();
