/* Hörvergleiche. Zusammengehörige Fassungen sind gleich laut. */
(() => {
  'use strict';

  const { stepLength, cutRecording, patterns, renderBoard, putSlice, renderRecording, toAudioBuffer } = window.Studio;
  const { RATE, render, filter, gain, scaled, energyOf } = window.Studio.singer;
  const { kick } = window.Studio.backing;

  const LOUDNESS = 0.08; // mittlere Energie, auf die alle Beispiele gebracht werden
  const CEILING = 0.95;
  const KNEE = 0.7; // ab hier werden Spitzen rund
  const FAST = 132;
  const SWING = 0.42;
  const LOFI = { levels: 14, hold: 6, cutoff: 3200 };

  const arrange = (name, slices, source) => patterns.find((pattern) => pattern.name === name).arrange(slices, source);

  function playThrough(samples, length, rate, draw = (source, context, destination) => source.connect(destination)) {
    return render(length, (context, destination) => {
      const source = context.createBufferSource();
      source.buffer = toAudioBuffer(context, [samples], RATE);
      source.playbackRate.value = rate;
      draw(source, context, destination);
      source.start();
    });
  }

  async function chop(name, mode, pattern, changes = {}, recording = null) {
    const loop = recording ?? await renderRecording(name);
    const slices = cutRecording(loop, mode);
    return renderBoard({ recording: loop, slices, board: arrange(pattern, slices, name), tempo: loop.tempo, ...changes });
  }

  /** Dieselbe Schleife schneller abgespielt: Alles wird höher. */
  async function speedUp() {
    const { samples, tempo } = await renderRecording('beat');
    const rate = FAST / tempo;
    return playThrough(samples, Math.round(samples.length / rate), rate);
  }

  const swungBeat = () => renderRecording('beat', SWING);

  /** Beat, bei dem vor jeder zweiten Snare eine Scheibe rückwärts läuft. */
  async function buildUp(isReversed) {
    const recording = await renderRecording('beat');
    const slices = cutRecording(recording, 'medium');
    const board = arrange('original', slices);
    const snare = slices.findIndex(({ step }) => step === 12);
    [10, 26].forEach((step) => { board[step] = isReversed ? putSlice(snare, { isReversed }) : board[step]; });
    return renderBoard({ recording, slices, board, tempo: recording.tempo });
  }

  /** Der alte Beat bekommt untenherum Platz und dort eine neue Kick. */
  async function layerKick(hasKick) {
    const { samples, tempo } = await renderRecording('beat');
    return playThrough(samples, samples.length, 1, (source, context, destination) => {
      source.connect(filter(context, 'highpass', 190, 0.7, destination)); // dünn, wie von einer alten Platte
      if (hasKick) [0, 10, 16, 18, 26].forEach((step) => kick(context, gain(context, 0.5, destination), step * stepLength(tempo)));
    });
  }

  async function makeLofi() {
    const { samples } = await renderRecording('piano');
    const crushed = samples.map((_, index) => Math.round(samples[index - (index % LOFI.hold)] * LOFI.levels) / LOFI.levels);
    return playThrough(crushed, crushed.length, 1, (source, context, destination) => source.connect(filter(context, 'lowpass', LOFI.cutoff, 0.7, destination)));
  }

  const EXAMPLES = {
    'tempo:original': async () => (await renderRecording('beat')).samples,
    'tempo:speed': speedUp,
    'tempo:slices': () => chop('beat', 'medium', 'original', { tempo: FAST }),
    'grid:grid': async () => chop('beat', 'eighth', 'reverse', {}, await swungBeat()),
    'grid:hits': async () => chop('beat', 'sharp', 'reverse', {}, await swungBeat()),
    'self:off': () => chop('piano', 'medium', 'original', { tempo: FAST, isCutItself: false }),
    'self:on': () => chop('piano', 'medium', 'original', { tempo: FAST }),
    'click:off': () => chop('piano', 'eighth', 'reverse', { isDeclicked: false }),
    'click:on': () => chop('piano', 'eighth', 'reverse'),
    'back:off': () => buildUp(false),
    'back:on': () => buildUp(true),
    'layer:off': () => layerKick(false),
    'layer:on': () => layerKick(true),
    'lofi:off': async () => (await renderRecording('piano')).samples,
    'lofi:on': makeLofi,
  };

  /** Drückt nur die höchsten Spitzen unter die Decke. */
  const round = (value) => (Math.abs(value) <= KNEE ? value : Math.sign(value) * (KNEE + (CEILING - KNEE) * Math.tanh((Math.abs(value) - KNEE) / (CEILING - KNEE))));

  /** Bringt alle Fassungen auf dieselbe Lautheit. */
  const level = (samples) => scaled(samples, LOUDNESS / energyOf(samples)).map(round);

  /** @param {string} name Gruppe und Fassung, etwa 'tempo:slices' */
  const renderExample = async (name) => level(await EXAMPLES[name]());

  /* ---------- Schnittübung ---------- */

  const DRILL_STEPS = 16;
  const DRILL_HITS = [4, 12];

  /** Stelle der geübten Snare, genau am Anfang des Schlags. */
  const drillStart = ({ tempo }) => Math.round(4 * stepLength(tempo) * RATE);

  /** Ein Takt Kick, dazu auf zwei und vier die Snare so, wie sie geschnitten wurde. `offset` in Sekunden, negativ ist zu früh. */
  function renderDrill({ samples, tempo }, offset) {
    const step = stepLength(tempo);
    const from = drillStart({ tempo }) / RATE + offset;
    return render(Math.round(DRILL_STEPS * step * RATE), (context, destination) => {
      [0, 4, 8, 12].forEach((beat) => kick(context, gain(context, 0.4, destination), beat * step));
      DRILL_HITS.forEach((beat) => {
        const source = context.createBufferSource();
        source.buffer = toAudioBuffer(context, [samples], RATE);
        source.connect(destination);
        source.start(beat * step, from, step * 1.8);
      });
    });
  }

  Object.assign(window.Studio, { renderExample, renderDrill, drillStart });
})();
