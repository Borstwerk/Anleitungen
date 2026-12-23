/* Hörvergleiche, im Voraus berechnet. Fassungen eines Vergleichs sind gleich laut. */
(() => {
  'use strict';

  const { createSynth, playPiece, fitVocal, toAudioBuffer, band, stretchTime, remixRules, VOCAL_CHANNEL } = window.Studio;
  const { RATE, render, filter, gain, scaled, energyOf, toFrequency } = window.Studio.singer;
  const { kick } = window.Studio.backing;
  const { SOURCE, LOOP_STEPS } = remixRules;

  const LOUDNESS = 0.13; // mittlere Energie aller Beispiele
  const CEILING = 0.95;
  const HOUSE = 124;
  const LOW_CUT = 160; // Hertz
  const SWEEP = { from: 260, to: 9000 };
  const PIECE = 4;

  const stepOf = (tempo) => 60 / tempo / 4;
  /** Durch vier teilbar, damit ein Takt eine ganze Zahl von Werten hat. */
  const loopLength = (tempo) => Math.round((LOOP_STEPS * stepOf(tempo) * RATE) / 4) * 4;
  const HOUSE_SCENE = { tempo: HOUSE, mode: 'stretch', pitch: 0, chords: 'orig', beat: 'house' };

  /**
   * Band und Gesang als Schleife. Der letzte Takt läuft einmal vorweg, damit sein Hall schon am Anfang liegt.
   * @param {{ samples: Float32Array, rate: number }} vocal
   */
  async function mix(scene, vocal) {
    const length = loopLength(scene.tempo);
    const lead = length / 4;
    const context = new OfflineAudioContext(1, length + lead, RATE);
    const synth = createSynth(context);
    synth.setMastered(true, 0);
    synth.setTempo(scene.tempo);
    const input = synth.createInput(VOCAL_CHANNEL);
    const fitted = { buffer: toAudioBuffer(context, [vocal.samples], RATE), rate: vocal.rate };
    const duration = stepOf(scene.tempo);
    for (let position = -LOOP_STEPS / 4; position < LOOP_STEPS; position++) {
      const step = { place: (position + LOOP_STEPS) % LOOP_STEPS, time: lead / RATE + position * duration, duration };
      band.playBand(synth, scene, step);
      if (step.place % PIECE === 0) playPiece(context, input, fitted, step);
    }
    return (await context.startRendering()).getChannelData(0).slice(lead);
  }

  const houseMix = (vocal, changes = {}) => {
    const scene = { ...HOUSE_SCENE, ...changes };
    return mix(scene, fitVocal(vocal, scene));
  };

  const alone = (vocal, tempo) => fitVocal(vocal, { tempo, mode: 'stretch', pitch: 0 }).samples;

  /** Schickt eine Aufnahme durch Effekte, die `draw` aufbaut. */
  const process = (samples, draw) => render(samples.length, (context, destination) => {
    const source = context.createBufferSource();
    source.buffer = toAudioBuffer(context, [samples], RATE);
    draw(source, context, destination);
    source.start();
  });

  /** Silben, neu zusammengesetzt: [Schritt im Takt, Anfang in der Aufnahme, Länge]. */
  const CHOPS = [[0, 40, 2], [3, 40, 2], [6, 36, 2], [8, 32, 2], [11, 32, 1], [12, 40, 3]];

  function chopUp(vocal) {
    const step = stepOf(HOUSE);
    return render(loopLength(HOUSE), (context, destination) => {
      const buffer = toAudioBuffer(context, [vocal], RATE);
      for (let bar = 0; bar < 4; bar++) {
        CHOPS.forEach(([at, from, length]) => {
          const start = (bar * 16 + at) * step;
          const end = start + length * step * 0.92;
          const level = gain(context, 0, destination);
          level.gain.setValueAtTime(0, start);
          level.gain.linearRampToValueAtTime(1, start + 0.006);
          level.gain.setValueAtTime(1, end - 0.02);
          level.gain.linearRampToValueAtTime(0, end);
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(level);
          source.start(start, from * stepOf(SOURCE.tempo) + 0.02, length * step);
        });
      }
    });
  }

  /** Der letzte lange Ton läuft rückwärts, schwillt also auf die nächste Eins zu. */
  function turnLastNote(samples) {
    const [from, to] = [54, 64].map((step) => Math.round((step / LOOP_STEPS) * samples.length));
    const turned = samples.slice();
    turned.set(samples.slice(from, to).reverse(), from);
    for (let i = from; i < to; i++) turned[i] *= 0.15 + 0.85 * ((i - from) / (to - from)) ** 1.5;
    return turned;
  }

  /** Gesang aus einer Stem-Trennung: Reste von Kick und Bass des alten Songs hängen noch daran. */
  const withLeftovers = (vocal) => process(vocal, (source, context, destination) => {
    source.connect(destination);
    const step = stepOf(SOURCE.tempo);
    for (let beat = 0; beat < LOOP_STEPS / 4; beat++) {
      kick(context, gain(context, 0.4, destination), beat * 4 * step);
      const hum = context.createOscillator();
      hum.type = 'triangle';
      hum.frequency.value = toFrequency([45, 41, 48, 43][Math.floor(beat / 4)]);
      const level = gain(context, 0, destination);
      const start = (beat * 4 + 2) * step;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(0.22, start + 0.02);
      level.gain.linearRampToValueAtTime(0, start + 2 * step);
      hum.connect(level);
      hum.start(start);
      hum.stop(start + 2 * step);
    }
  });

  const cutLows = (samples) => process(samples, (source, context, destination) => {
    // Zwei Filter hintereinander trennen steiler, ohne an der Stimme zu ziehen.
    source.connect(filter(context, 'highpass', LOW_CUT, 0.54, filter(context, 'highpass', LOW_CUT, 1.3, destination)));
  });

  const openFilter = (samples) => process(samples, (source, context, destination) => {
    const curtain = filter(context, 'lowpass', SWEEP.from, 1.4, destination);
    curtain.frequency.setValueAtTime(SWEEP.from, 0);
    curtain.frequency.exponentialRampToValueAtTime(SWEEP.to, samples.length / RATE);
    source.connect(curtain);
  });

  const EXAMPLES = {
    'stretch:original': (vocal) => vocal,
    'stretch:little': (vocal) => alone(vocal, 112),
    'stretch:much': (vocal) => stretchTime(vocal, 1.6),
    'chords:major': (vocal) => houseMix(vocal, { chords: 'maj' }),
    'chords:minor': (vocal) => houseMix(vocal, { chords: 'sad' }),
    'chops:whole': (vocal) => houseMix(vocal),
    'chops:cut': async (vocal) => mix(HOUSE_SCENE, { samples: await chopUp(vocal), rate: 1 }),
    'reverse:off': (vocal) => houseMix(vocal),
    'reverse:on': (vocal) => mix(HOUSE_SCENE, { samples: turnLastNote(alone(vocal, HOUSE)), rate: 1 }),
    'filter:off': (vocal) => houseMix(vocal),
    'filter:on': async (vocal) => openFilter(await houseMix(vocal)),
    'clean:raw': withLeftovers,
    'clean:cut': async (vocal) => cutLows(await withLeftovers(vocal)),
  };

  /** Bringt alle auf dieselbe Lautheit und drückt nur die höchsten Spitzen unter die Decke. */
  function level(samples) {
    return scaled(samples, LOUDNESS / energyOf(samples)).map((value) => CEILING * Math.tanh(value / CEILING));
  }

  const finished = new Map();

  /**
   * Was einmal berechnet ist, bleibt fertig.
   * @param {string} name Gruppe und Fassung, etwa 'chops:cut'
   */
  async function renderExample(vocal, name) {
    if (!finished.has(name)) finished.set(name, level(await EXAMPLES[name](vocal)));
    return finished.get(name);
  }

  window.Studio.renderExample = renderExample;
})();
