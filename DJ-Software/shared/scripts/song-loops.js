/* Berechnet die Schleifen der Songs vorab, alle gleich laut. */
(() => {
  'use strict';

  const { renderPiece, RENDER_RATE: RATE, crateSongs, toAudioBuffer } = window.Studio;

  const TAIL = 1.5 * RATE; // Nachklang
  const BARS = 2;
  const STEPS_PER_BAR = 16;
  const LOUDNESS = 0.13; // Effektivwert, auf den jeder Song gebracht wird
  const PEAK = 0.9;
  const BASS_RANGE = { lowest: 28, size: 12 };
  const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11] };
  const TRIMS = {
    kick: 0.5, snare: 0.5, clap: 0.45, rim: 0.7, hat: 0.5, openHat: 0.55, shaker: 0.8, congaHigh: 0.7, congaLow: 0.7,
    bass: 0.6, piano: 0.75, pluck: 0.7, strings: 0.8, brass: 0.6, lead: 0.4, bell: 0.45, choir: 0.6,
  };

  const beatsPerLoop = BARS * 4;
  const loopLength = ({ tempo }) => Math.round(((beatsPerLoop * 60) / tempo) * RATE);

  /** Dreiklang auf einer Stufe der Tonleiter. */
  function triadOf({ root, isMinor }, degree) {
    const scale = SCALES[isMinor ? 'minor' : 'major'];
    return [0, 2, 4].map((third) => {
      const step = degree + third;
      return root + scale[step % scale.length] + 12 * Math.floor(step / scale.length);
    });
  }

  const toBass = (note) => BASS_RANGE.lowest + ((note - BASS_RANGE.lowest) % BASS_RANGE.size);
  const lengthAt = (steps, place) => (steps.find((next) => next > place) ?? STEPS_PER_BAR) - place;

  /** `isBeatOnly` lässt Bass und Akkorde weg. Zwei Songs reiben sich dann nicht, solange es nur um den Takt geht. */
  function planLoop(synth, song, isBeatOnly) {
    const step = 60 / song.tempo / 4;
    const { voice, steps, isArpeggio, octave = 0 } = song.chord;
    for (let bar = 0; bar < BARS; bar++) {
      const at = (place) => (bar * STEPS_PER_BAR + place) * step;
      Object.entries(song.drums).forEach(([drum, places]) => places.forEach((place) => synth.play(drum, { time: at(place), trim: TRIMS[drum] })));
      if (isBeatOnly) continue;
      const triad = triadOf(song, song.chords[bar]);
      song.bass.forEach((place) => synth.play('bass', {
        time: at(place), notes: [toBass(triad[0])], duration: Math.min(lengthAt(song.bass, place), 3) * step * 0.9, trim: TRIMS.bass,
      }));
      steps.forEach((place, index) => {
        const notes = triad.map((note) => note + octave);
        const played = isArpeggio ? [notes[index % notes.length]] : notes;
        const duration = lengthAt(steps, place) * step * 0.8;
        // Streicher und Bläser nehmen nur einen Ton auf einmal gut an, deshalb jeder einzeln.
        played.forEach((note) => synth.play(voice, { time: at(place), notes: [note], duration, trim: TRIMS[voice] }));
      });
    }
  }

  /** Bringt alle Songs auf dieselbe Lautheit. Wer lauter ist, wirkt sonst schneller und besser. */
  function level(channels) {
    let sum = 0;
    let peak = 0;
    channels.forEach((samples) => samples.forEach((value) => {
      sum += value * value;
      peak = Math.max(peak, Math.abs(value));
    }));
    const loudness = Math.sqrt(sum / (channels.length * channels[0].length));
    const gain = Math.min(LOUDNESS / loudness, PEAK / peak);
    channels.forEach((samples) => samples.forEach((value, index) => { samples[index] = value * gain; }));
  }

  /** @returns {Promise<Float32Array[]>} zwei Kanäle, nahtlos wiederholbar */
  async function renderLoop(song, isBeatOnly) {
    const length = loopLength(song);
    const pieces = await renderPiece({ tempo: song.tempo, length, tail: TAIL }, (synth) => planLoop(synth, song, isBeatOnly));
    const channels = pieces.map((whole) => {
      const loop = whole.slice(0, length);
      // Der Nachklang gehört an den Anfang der Schleife.
      whole.subarray(length).forEach((value, index) => { loop[index % length] += value; });
      return loop;
    });
    level(channels);
    return channels;
  }

  /** Vorrat an Schleifen. Jede wird nur einmal berechnet. */
  function createLoopShelf({ isBeatOnly = false } = {}) {
    const loops = new Map();
    const get = (song) => {
      if (!loops.has(song)) loops.set(song, renderLoop(song, isBeatOnly));
      return loops.get(song);
    };
    return {
      get,
      getBuffer: async (context, song) => toAudioBuffer(context, await get(song), RATE),
      /** Nacheinander, damit die Seite dabei flüssig bleibt. */
      async prepare() { for (const song of crateSongs) await get(song); },
    };
  }

  Object.assign(window.Studio, { createLoopShelf, LOOP: { beats: beatsPerLoop, rate: RATE } });
})();
