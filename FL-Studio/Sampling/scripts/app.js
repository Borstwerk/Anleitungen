/* Verbindet Laib, Brett, Bedienfeld, Schnittübung und Hörvergleiche. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { recordings, patterns, cutModes, limits, STEPS } = Studio;
  const { RATE } = Studio.singer;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flsampling-v1';
  const VOLUME = 0.75;
  const CRUSTS = { beat: '#b06a2c', piano: '#dba03e', voice: '#7d4a2b', own: '#c07f4a' };

  const store = Studio.createBakeryStore(STORAGE_KEY);
  const state = store.load();
  let hand = Studio.putSlice(0);
  const loaves = {}; // berechnete Aufnahmen: { samples, tempo }
  let slices = [];
  let ownBuffer = null;
  /** Was läuft: 'device', 'whole', 'drill', ein Hörbeispiel wie 'tempo:slices', oder null. */
  let playing = null;
  let waitingFor = null; // gedrückt, bevor alles berechnet war
  let audio = null;

  const handlers = {
    onPlay: togglePlay,
    onCut: () => setMode(cutModes[(cutModes.findIndex(({ name }) => name === state.mode) + 1) % cutModes.length].name),
    onReverse: () => changeHand({ isReversed: !hand.isReversed }),
    onPitch: (steps) => changeHand({ pitch: clamp(hand.pitch + steps, limits.pitch) }),
    onTempo: (steps) => setTempo(clamp(state.tempo + steps, limits.tempo)),
    onSlice: takeSlice,
    onPlace: usePlace,
  };
  const panel = Studio.createBakeryPanel({ onSource: setSource, onMode: setMode, onPattern: usePattern, onTempo: setTempo, onHand: changeHand, onOption: toggleOption });
  const flat = Studio.createFlatBakery({ loaf: element('flat-loaf'), board: element('flat-board') }, handlers);
  const drill = Studio.createCutDrill(
    { canvas: element('drill-wave'), slider: element('drill-offset'), output: element('drill-value'), verdict: element('drill-verdict') },
    () => { if (playing === 'drill') play('drill'); },
  );
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createBakery({ ...options, handlers: { ...handlers, onChange } }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      showOnDevice();
      view.device.setPlaying(playing === 'device');
    },
    isPlaying: () => playing === 'device',
    onTogglePlay: togglePlay,
  });

  function clamp(value, { min, max }) { return Math.min(Math.max(value, min), max); }

  /* ---------- Laib und Brett ---------- */

  const currentLoaf = () => ({ recording: loaves[state.source], slices, crust: CRUSTS[state.source] });

  /** Schneidet neu und legt das Brett passend dazu. */
  function cut() {
    slices = Studio.cutRecording(loaves[state.source], state.mode);
    hand = Studio.putSlice(0);
    audio?.setRecording(loaves[state.source]);
    flat.setLoaf(currentLoaf());
  }

  function arrange(name) {
    state.pattern = name;
    state.board = patterns.find((pattern) => pattern.name === name).arrange(slices, state.source);
  }

  function setSource(name) {
    if (!loaves[name]) return;
    state.source = name;
    state.tempo = clamp(loaves[name].tempo, limits.tempo);
    cut();
    arrange('original');
    if (playing === 'whole') play('whole');
    update();
  }

  function setMode(name) {
    if (!loaves[state.source]) return;
    state.mode = name;
    cut();
    arrange(state.pattern ?? 'original');
    update();
  }

  function usePattern(name) {
    if (!slices.length) return;
    arrange(name);
    const { tempoFor } = patterns.find((pattern) => pattern.name === name);
    state.tempo = tempoFor?.(state.source) ?? state.tempo;
    if (name === 'original') state.tempo = clamp(loaves[state.source].tempo, limits.tempo);
    update();
  }

  function setTempo(value) {
    state.tempo = value;
    update();
  }

  function toggleOption(name) {
    state[name] = !state[name];
    update();
  }

  function changeHand(settings) {
    hand = { ...hand, ...settings };
    render();
  }

  function takeSlice(index) {
    changeHand({ slice: index });
    const { taste, context } = ensureAudio();
    taste.play(slices[index], hand, context.currentTime + 0.01);
    view.device?.showSlice(index);
  }

  /** Dieselbe Scheibe noch einmal auf denselben Platz heißt: wegnehmen. */
  function usePlace(step) {
    if (!slices.length) return;
    state.board = state.board.map((place, index) => {
      if (index !== step) return place;
      return Studio.isSamePlace(place, hand) ? null : { ...hand };
    });
    state.pattern = null;
    update();
  }

  /* ---------- Anzeige ---------- */

  function update() {
    store.save(state);
    audio?.apply(state);
    render();
  }

  function render() {
    if (!slices.length) return;
    panel.show({ state, hand, count: slices.length, originalTempo: loaves[state.source].tempo });
    flat.setBoard(state.board);
    flat.setHand(hand);
    if (view.device) showOnDevice();
    view.wake();
  }

  function showOnDevice() {
    if (!slices.length) return;
    view.device.setLoaf(currentLoaf());
    view.device.setBoard(state.board);
    view.device.setHand(hand);
    view.device.setTempo(state.tempo);
  }

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function ensureAudio() {
    audio ??= createAudio();
    audio.context.resume();
    return audio;
  }

  function createAudio() {
    const context = new AudioContext({ sampleRate: RATE });
    const volume = Studio.singer.gain(context, VOLUME, context.destination);
    const board = Studio.createSlicePlayer(context, volume);
    const taste = Studio.createSlicePlayer(context, volume); // damit Probieren den Beat nicht abschneidet
    const clock = Studio.createClock(context, state.tempo, ({ position, time }) => {
      const place = state.board[position % STEPS];
      if (place && slices[place.slice]) board.play(slices[place.slice], place, time);
      return {};
    });
    const next = {
      context, board, taste, clock,
      loop: Studio.createLoopPlayer(context, volume),
      setRecording: (recording) => [board, taste].forEach((player) => player.setRecording(recording)),
      apply({ tempo, isCutItself, isDeclicked }) {
        clock.setTempo(tempo);
        [board, taste].forEach((player) => player.setOptions({ isCutItself, isDeclicked }));
      },
    };
    if (loaves[state.source]) next.setRecording(loaves[state.source]);
    next.apply(state);
    return next;
  }

  const getSamples = {
    whole: () => loaves[state.source].samples,
    drill: () => Studio.renderDrill(loaves.beat, drill.readOffset()),
  };

  async function play(kind) {
    if (!slices.length) {
      waitingFor = kind;
      return;
    }
    const { context, clock, board, loop } = ensureAudio();
    if (playing === 'device') {
      clock.stop();
      board.silence(context.currentTime);
    }
    if (kind === 'device') loop.stop();
    playing = kind;
    renderPlaying();
    if (kind === 'device') {
      clock.start();
      return;
    }
    const samples = await (getSamples[kind]?.() ?? Studio.renderExample(kind));
    if (playing === kind) loop.play(Studio.toAudioBuffer(context, [samples], RATE)); // inzwischen kann etwas anderes gewählt sein
  }

  function stop() {
    waitingFor = null;
    if (!playing) return;
    audio.clock.stop();
    audio.board.silence(audio.context.currentTime);
    audio.loop.stop();
    playing = null;
    renderPlaying();
  }

  const toggle = (kind) => (playing === kind ? stop() : play(kind));
  function togglePlay() { toggle('device'); }

  function follow() {
    if (playing !== 'device') return;
    audio.clock.takeDue().forEach(({ position }) => {
      const step = position % STEPS;
      view.device?.showStep(step);
      flat.showStep(step, state.board[step]);
    });
  }

  function renderPlaying() {
    if (playing !== 'device') flat.showStep(null);
    view.device?.setPlaying(playing === 'device');
    all('[data-sound]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.sound === playing)));
    all('[data-sound][data-idle]').forEach((button) => { button.textContent = button.dataset.sound === playing ? 'Stopp' : button.dataset.idle; });
    view.wake();
  }

  /* ---------- Eigene Datei ---------- */

  const readOwnTempo = () => clamp(Math.round(Number(element('own-tempo').value)) || 90, limits.tempo);

  function useOwnBuffer() {
    loaves.own = Studio.fromBuffer(ownBuffer, readOwnTempo());
    setSource('own');
  }

  async function useFile(file) {
    try {
      const { buffer, label } = await Studio.readAudioFile(file, ensureAudio().context);
      ownBuffer = buffer;
      element('own-settings').hidden = false;
      useOwnBuffer();
      element('file-name').textContent = `${label}: ${(loaves.own.samples.length / RATE).toLocaleString('de', { maximumFractionDigits: 1 })} Sekunden auf dem Tisch. Stimmt das Tempo?`;
      play('device');
    } catch {
      element('file-name').textContent = Studio.UNREADABLE_FILE;
    }
  }

  /* ---------- Start ---------- */

  async function prepare() {
    await Promise.all(Object.keys(recordings).map(async (name) => { loaves[name] = await Studio.renderRecording(name); }));
    drill.setRecording(loaves.beat);
    cut();
    // Feste Muster entstehen neu, gespeichert zählt nur das selbst Belegte und das Zufällige.
    if (!state.board || !['random', null].includes(state.pattern)) arrange(state.pattern ?? 'original');
    state.board = state.board.map((place) => (slices[place?.slice] ? place : null));
    audio?.setRecording(loaves[state.source]);
    render();
    if (waitingFor) play(waitingFor);
  }

  Studio.setupCourse({ folder: 'Sampling', checksKey: STORAGE_KEY, checksField: 'ex' });
  all('[data-sound]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.sound)));
  element('file').addEventListener('change', ({ target }) => {
    const [file] = target.files;
    target.value = ''; // sonst löst dieselbe Datei kein zweites Mal aus
    if (file) useFile(file);
  });
  element('own-tempo').addEventListener('change', () => { if (ownBuffer) useOwnBuffer(); });

  renderPlaying();
  view.start();
  prepare();
  Studio.app = {
    state, loaves, handlers, get hand() { return hand; }, get slices() { return slices; }, get playing() { return playing; }, get audio() { return audio; },
    get device() { return view.device; }, setSource, setMode, usePattern, setTempo, toggleOption, useFile, play, stop,
  };
})();
