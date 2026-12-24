/* Berechnet beide Songs einmal vorab und misst ihre Wellenformen, getrennt nach Tiefen, Mitten und Höhen. */
(() => {
  'use strict';

  const { renderPiece, RENDER_RATE: RATE, tracks, playBlock, trackGrid } = window.Studio;

  const TAIL = 2 * RATE; // Nachklang
  const COLUMNS_PER_BEAT = 32;
  const BANDS = { low: 180, high: 2600 }; // Hertz

  /**
   * Läuft B so schnell wie A, sinkt seine Tonhöhe, denn die Platte dreht langsamer. Dafür ist er von vornherein höher gestimmt:
   * Im Tempo von A stimmen beide genau zusammen.
   */
  const tuningOf = (track) => 12 * Math.log2(track.tempo / tracks.a.tempo);

  const samplesOf = (track, beats) => Math.round(((beats * 60) / track.tempo) * RATE);

  /**
   * Am Stück dauert ein Song über zwanzig Sekunden, weil alle Töne von Anfang an im Rechenweg hängen.
   * Deshalb entstehen vier kurze Blöcke gleichzeitig und werden danach zusammengesetzt.
   */
  async function renderTrack(track) {
    const { totalBeats, BLOCK_BEATS, PHRASE_BEATS } = trackGrid;
    const shift = tuningOf(track);
    const [crash, ...blocks] = await Promise.all([
      renderPiece({ tempo: track.tempo, length: RATE, tail: TAIL }, (synth) => synth.play('crash', { time: 0, velocity: 0.8, trim: 0.7 })),
      ...track.layers.map((_, phrase) => renderPiece({ tempo: track.tempo, length: samplesOf(track, BLOCK_BEATS), tail: TAIL }, (synth) => playBlock(synth, track, phrase, shift))),
    ]);

    const length = samplesOf(track, totalBeats);
    const channels = [new Float32Array(length), new Float32Array(length)];
    /** Was über das Ende hinausklingt, landet am Anfang, damit die Schleife nahtlos ist. */
    const add = (piece, beat) => channels.forEach((samples, side) => {
      const start = samplesOf(track, beat);
      piece[side].forEach((value, index) => { samples[(start + index) % length] += value; });
    });
    for (let beat = 0; beat < totalBeats; beat += BLOCK_BEATS) {
      add(blocks[Math.floor(beat / PHRASE_BEATS)], beat);
      if (beat % PHRASE_BEATS === 0) add(crash, beat);
    }
    return { ...track, channels, wave: measureWave(channels), rate: RATE };
  }

  /** Spitzen je Spalte und Frequenzbereich, von 0 bis 1. */
  function measureWave([left, right]) {
    const columns = trackGrid.totalBeats * COLUMNS_PER_BEAT;
    const wave = { columnsPerBeat: COLUMNS_PER_BEAT, low: new Float32Array(columns), mid: new Float32Array(columns), high: new Float32Array(columns) };
    const smoothing = Object.fromEntries(Object.entries(BANDS).map(([band, frequency]) => [band, 1 - Math.exp((-2 * Math.PI * frequency) / RATE)]));
    let low = 0;
    let belowHigh = 0;
    for (let i = 0; i < left.length; i++) {
      const value = (left[i] + right[i]) / 2;
      low += (value - low) * smoothing.low;
      belowHigh += (value - belowHigh) * smoothing.high;
      const column = Math.min(columns - 1, Math.floor((i / left.length) * columns));
      wave.low[column] = Math.max(wave.low[column], Math.abs(low));
      wave.mid[column] = Math.max(wave.mid[column], Math.abs(belowHigh - low));
      wave.high[column] = Math.max(wave.high[column], Math.abs(value - belowHigh));
    }
    ['low', 'mid', 'high'].forEach((band) => {
      const peak = wave[band].reduce((highest, value) => Math.max(highest, value), 0.001);
      wave[band].forEach((value, index) => { wave[band][index] = value / peak; });
    });
    return wave;
  }

  /** @returns {Promise<{ a: object, b: object }>} */
  async function renderTracks() {
    const [a, b] = await Promise.all([renderTrack(tracks.a), renderTrack(tracks.b)]);
    return { a, b };
  }

  Object.assign(window.Studio, { renderTracks, TRACK_RATE: RATE });
})();
