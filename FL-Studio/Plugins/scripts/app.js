/* Verbindet Pedalbrett, Klang, Hörvergleiche und Katalog. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { pedals, pedalBoards, sources, stutterRate } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flplugins-v1';
  const SOURCES = { arpeggio: 'Arpeggio', voice: 'Stimme', beat: 'Beat' };
  const FIRST_BOARD = pedalBoards[0].awake;
  const clamp = (value) => Math.min(Math.max(value, 0), 1);
  const pedalNamed = (name) => pedals.find((pedal) => pedal.name === name);

  /** Alle sechs Pedale von vorn nach hinten: { name, isAwake, amount }. */
  let order = pedals.map(({ name, amount }) => ({ name, amount: FIRST_BOARD[name] ?? amount, isAwake: name in FIRST_BOARD }));
  let selected = 'chorus';
  let source = 'arpeggio';
  let ownBuffer = null;
  let samples = null; // berechnete Quellen
  /** Was läuft: 'device', ein Hörbeispiel wie 'trick:vocoder', oder null. */
  let playing = null;
  let waitingFor = null; // gedrückt, bevor alles berechnet war
  let audio = null;

  const flatBoard = Studio.createFlatBoard(element('flat-board'));
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createPedalboard({
      ...options,
      handlers: {
        onChange, onPlay: togglePlay, onSource: setSource, onToggle: togglePedal, onMove: movePedal,
        onAmount: (name, change) => setAmount(name, entryOf(name).amount + change),
      },
    }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      view.device.setOrder(order);
      view.device.setSource(source);
      view.device.setPlaying(playing === 'device');
    },
    isPlaying: () => playing === 'device',
    onTogglePlay: togglePlay,
  });

  /* ---------- Pedale ---------- */

  const entryOf = (name) => order.find((entry) => entry.name === name);

  function togglePedal(name) {
    const entry = entryOf(name);
    entry.isAwake = !entry.isAwake;
    selected = name;
    renderBoard();
  }

  function movePedal(name, index) {
    const entry = entryOf(name);
    order = order.filter((other) => other !== entry);
    order.splice(index, 0, entry);
    selected = name;
    renderBoard();
  }

  function setAmount(name, amount) {
    entryOf(name).amount = clamp(amount);
    selected = name;
    renderBoard();
  }

  /** Wache Pedale zuerst und in der Reihenfolge der Voreinstellung, die schlafenden dahinter. */
  function useBoard({ awake }) {
    const names = Object.keys(awake);
    order = [
      ...names.map((name) => ({ name, isAwake: true, amount: awake[name] })),
      ...order.filter(({ name }) => !names.includes(name)).map((entry) => ({ ...entry, isAwake: false })),
    ];
    [selected] = names;
    renderBoard();
  }

  const matchesBoard = ({ awake }) => {
    const current = order.filter(({ isAwake }) => isAwake);
    const wanted = Object.entries(awake);
    return current.length === wanted.length && wanted.every(([name, amount], index) => current[index].name === name && Math.abs(current[index].amount - amount) < 0.005);
  };

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const limiter = context.createDynamicsCompressor(); // schützt vor Übersteuern, wenn viele Pedale wach sind
      limiter.threshold.value = -3;
      limiter.ratio.value = 20;
      limiter.connect(context.destination);
      const chain = Studio.createEffectChain(context, limiter);
      chain.apply(order);
      audio = { context, chain, device: Studio.createLoopPlayer(context, chain.input), example: Studio.createLoopPlayer(context) };
    }
    audio.context.resume();
    return audio;
  }

  const toBuffer = (channels) => Studio.toAudioBuffer(audio.context, channels, sources.RATE);

  function playDevice() {
    audio.device.play(source === 'own' ? ownBuffer : toBuffer([samples[source]]));
    audio.chain.sync(audio.device.startTime);
  }

  async function play(kind) {
    if (!samples) {
      waitingFor = kind;
      return;
    }
    const { device, example } = ensureAudio();
    if (kind === 'device') example.stop(); else device.stop();
    playing = kind;
    renderPlaying();
    if (kind === 'device') {
      playDevice();
      return;
    }
    const channels = await Studio.renderExample(kind);
    if (playing === kind) example.play(toBuffer(channels)); // inzwischen kann etwas anderes gewählt sein
  }

  function stop() {
    waitingFor = null;
    if (!playing) return;
    audio.device.stop();
    audio.example.stop();
    playing = null;
    renderPlaying();
  }

  const toggle = (kind) => (playing === kind ? stop() : play(kind));
  function togglePlay() { toggle('device'); }

  function setSource(name) {
    source = name;
    renderSource();
    if (playing === 'device') playDevice();
  }

  async function useFile(file) {
    const { context } = ensureAudio();
    try {
      const { buffer, label } = await Studio.readAudioFile(file, context);
      ownBuffer = buffer;
      element('file-name').textContent = label;
      setSource('own');
      play('device');
    } catch {
      element('file-name').textContent = Studio.UNREADABLE_FILE;
    }
  }

  /* ---------- Gerät folgt dem Ton ---------- */

  function follow() {
    if (playing !== 'device') return;
    const slice = sources.BEAT / stutterRate(entryOf('stutter').amount).slices;
    view.device?.setSound({ ...audio.chain.readLevels(), beat: (audio.device.position() % slice) / slice });
  }

  /* ---------- Anzeige ---------- */

  const chips = new Map(pedals.map(({ name, effect, animal }) => {
    const item = document.createElement('li');
    item.innerHTML = `<button type="button" class="chip"><b>${effect}</b> <small>${animal}</small></button>`;
    item.firstChild.addEventListener('click', () => togglePedal(name));
    return [name, item];
  }));

  function renderBoard() {
    element('chain').append(...order.map(({ name }) => chips.get(name)));
    order.forEach(({ name, isAwake }) => {
      const chip = chips.get(name).firstChild;
      chip.setAttribute('aria-pressed', String(isAwake));
      chip.classList.toggle('is-selected', name === selected);
    });
    renderSelected();
    all('[data-board]').forEach((chip, index) => chip.setAttribute('aria-pressed', String(matchesBoard(pedalBoards[index]))));
    flatBoard.setOrder(order);
    view.device?.setOrder(order);
    audio?.chain.apply(order);
    view.wake();
  }

  function renderSelected() {
    const { effect, animal, text, plugin, knob, step, format } = pedalNamed(selected);
    const { amount, isAwake } = entryOf(selected);
    const index = order.findIndex(({ name }) => name === selected);
    element('now').textContent = `${animal}: ${effect}${isAwake ? '' : ' (schläft)'}`;
    element('pedal-text').textContent = text;
    element('pedal-plugin').textContent = `In FL Studio: ${plugin}`;
    element('knob-label').textContent = knob;
    const input = element('knob');
    Object.assign(input, { step, value: amount });
    input.setAttribute('aria-valuetext', format(amount));
    element('knob-value').textContent = format(amount);
    element('earlier').disabled = index === 0;
    element('later').disabled = index === order.length - 1;
  }

  function renderSource() {
    all('[data-source]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.source === source)));
    view.device?.setSource(source === 'own' ? 'voice' : source);
    view.wake();
  }

  function renderPlaying() {
    view.device?.setPlaying(playing === 'device');
    all('[data-sound]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.sound === playing)));
    all('[data-sound][data-idle]').forEach((button) => { button.textContent = button.dataset.sound === playing ? 'Stopp' : button.dataset.idle; });
    view.wake();
  }

  function addChips(container, entries, onPick) {
    container.append(...entries.map(({ label, data }) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: label });
      Object.assign(chip.dataset, data);
      chip.addEventListener('click', () => onPick(chip.dataset));
      return chip;
    }));
  }

  async function prepare() {
    const [arpeggio, voice, beat] = await Promise.all([sources.renderArpeggio(), sources.renderVoice(), sources.renderBeat()]);
    samples = { arpeggio, voice, beat };
    if (waitingFor) play(waitingFor);
  }

  Studio.setupCourse({ folder: 'Plugins', checksKey: STORAGE_KEY });
  Studio.createCatalogView({
    search: element('search'), kinds: element('kinds'), editions: element('editions'), editionText: element('edition-text'), count: element('count'), list: element('catalog-list'),
  }, STORAGE_KEY);
  addChips(element('boards'), pedalBoards.map(({ label }, index) => ({ label, data: { board: index } })), ({ board }) => useBoard(pedalBoards[board]));
  addChips(element('sources'), Object.entries(SOURCES).map(([name, label]) => ({ label, data: { source: name } })), (data) => setSource(data.source));

  all('[data-sound]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.sound)));
  element('knob').addEventListener('input', ({ target }) => setAmount(selected, Number(target.value)));
  [['earlier', -1], ['later', 1]].forEach(([id, change]) => element(id).addEventListener('click', () => {
    movePedal(selected, order.findIndex(({ name }) => name === selected) + change);
  }));
  element('file').addEventListener('change', ({ target }) => {
    const [file] = target.files;
    target.value = ''; // dieselbe Datei lässt sich so noch einmal wählen
    if (file) useFile(file);
  });

  renderBoard();
  renderSource();
  view.start();
  prepare();
  Studio.app = {
    get order() { return order; }, get playing() { return playing; }, get source() { return source; }, get audio() { return audio; }, get device() { return view.device; },
    get samples() { return samples; }, togglePedal, movePedal, setAmount, useBoard, setSource, useFile, play, stop,
  };
})();
