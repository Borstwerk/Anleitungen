/* Verbindet Waschanlage, Comping, Hörvergleiche und Labor. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { takes, washSteps, washCycle } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flgesang-v1';
  const BEAT = 60 / takes.TEMPO;
  const ECHO_LEVELS = [0.7, 0.4]; // Mundöffnung der Nachsänger

  let step = 0;
  let hasBeat = false;
  let cycle = null;
  let backing = null;
  let demo = null;
  /** Was läuft: 'device', 'comp', 'take:0', 'lab', ein Hörvergleich wie 'noise:before', oder null. */
  let playing = null;
  /** Gedrückt, bevor alles berechnet war. */
  let waitingFor = null;
  let audio = null;

  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flatLine = Studio.createFlatLine(element('flat-line'));
  const comping = Studio.createComping(
    { grid: element('takes'), status: element('comp-status'), reveal: element('reveal'), reset: element('comp-reset') },
    { key: STORAGE_KEY, onChange: () => { renderComp(); if (playing === 'comp') play('comp'); } });
  const lab = Studio.createChainLab({
    rack: element('rack'), presets: element('chain-presets'), bypass: element('chain-on'), beat: element('beat-level'),
    fileName: element('file-name'), clearFile: element('file-clear'), balance: element('balance'),
  }, { beat: BEAT, getDemo: () => toBuffer([demo]), getBacking: () => toBuffer([backing]) });

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => {
      const device = Studio.createWashingLine({ ...options, handlers: { onChange, onPlay: togglePlay, onStep: setStep } });
      device.setStep(step);
      if (cycle) device.setStrip(toStrip(step));
      return device;
    },
    onFrame: follow,
    onLayout() { view.device?.setPlaying(playing === 'device'); },
    isPlaying: () => playing === 'device',
    onTogglePlay: togglePlay,
  });

  /* ---------- Haltestellen ---------- */

  function setStep(next) {
    step = next;
    renderStep();
    if (playing === 'device') playDevice();
  }

  /** Ausschläge für den Papierstreifen, für alle Haltestellen im selben Maßstab. */
  const toStrip = (index) => cycle.steps[index].columns.map((value) => (value / cycle.loudest) * 0.96);

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      audio = { context, player: Studio.createLoopPlayer(context) };
    }
    audio.context.resume();
    return audio;
  }

  const toBuffer = (channels) => Studio.toAudioBuffer(audio.context, channels, takes.RATE);

  function playDevice() {
    const { channels } = cycle.steps[step];
    audio.player.play(toBuffer(hasBeat ? channels.map((samples) => takes.mix(samples, backing)) : channels));
  }

  async function play(kind) {
    if (!cycle) {
      waitingFor = kind;
      return;
    }
    const { player, context } = ensureAudio();
    if (kind === 'lab') player.stop();
    if (playing === 'lab') lab.stop();
    playing = kind;
    renderPlaying();
    if (kind === 'lab') lab.start(context);
    else if (kind === 'device') playDevice();
    else {
      const channels = await getChannels(kind);
      if (playing === kind) player.play(toBuffer(channels)); // inzwischen kann etwas anderes gewählt sein
    }
  }

  async function getChannels(kind) {
    if (kind === 'comp') return [takes.mix(comping.getComp(), backing)];
    if (kind.startsWith('take:')) return [takes.mix(comping.getTake(Number(kind.slice(5))), backing)];
    return Studio.renderTreatment(kind, backing);
  }

  function stop() {
    waitingFor = null;
    if (!playing) return;
    audio.player.stop();
    lab.stop();
    playing = null;
    renderPlaying();
  }

  const toggle = (kind) => (playing === kind ? stop() : play(kind));
  function togglePlay() { toggle('device'); }

  /* ---------- Gerät folgt dem Ton ---------- */

  function follow() {
    if (playing !== 'device') return;
    const share = audio.player.position() / takes.DURATION;
    const read = (values, at) => values[Math.floor((((at % 1) + 1) % 1) * values.length)];
    const mouth = read(cycle.mouth, share);
    const echoes = ECHO_LEVELS.map((level, index) => level * read(cycle.mouth, share - ((index + 1) * BEAT) / takes.DURATION));
    view.device?.setSound({
      share, mouth, echoes,
      level: mouth > 0.1 ? mouth : 0.5,
      reduction: read(cycle.reduction, share),
      isSharp: takes.SHARP_SPANS.some(([from, to]) => share > from && share < to),
    });
    if (!isCalm) flatLine.setMouth(mouth, echoes);
    element('playhead').style.left = `${share * 100}%`;
  }

  /* ---------- Anzeige ---------- */

  function renderStep() {
    const { title, text } = washSteps[step];
    element('now').textContent = title;
    element('step-text').textContent = text;
    all('[data-step]').forEach((chip, index) => chip.setAttribute('aria-pressed', String(index === step)));
    element('next').textContent = step === washSteps.length - 1 ? 'Von vorn' : 'Weiter';
    flatLine.setStep(step);
    view.device?.setStep(step);
    if (cycle) {
      view.device?.setStrip(toStrip(step));
      drawFlatStrip(toStrip(step));
    }
    view.wake();
  }

  function drawFlatStrip(columns) {
    const canvas = element('flat-strip');
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, canvas.width, canvas.height);
    Studio.waveform.drawBars(pen, canvas.width, canvas.height, columns, '#2b1a26');
  }

  function renderPlaying() {
    const isDevice = playing === 'device';
    view.device?.setPlaying(isDevice);
    if (!isDevice) flatLine.rest();
    element('playhead').hidden = !isDevice;
    all('[data-sound]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.sound === playing)));
    all('[data-sound][data-idle]').forEach((button) => { button.textContent = button.dataset.sound === playing ? 'Stopp' : button.dataset.idle; });
    view.wake();
  }

  function renderComp() { element('comp-play').disabled = comping.isEmpty; }

  function buildStepChips() {
    element('steps').append(...washSteps.map(({ label }, index) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: label });
      chip.dataset.step = index;
      chip.addEventListener('click', () => setStep(index));
      return chip;
    }));
  }

  async function prepare() {
    [backing, demo] = await Promise.all([takes.renderBacking(), takes.renderVoice(washCycle.RAW), comping.prepare()]);
    cycle = await washCycle.createWashCycle();
    renderStep();
    if (waitingFor) play(waitingFor);
  }

  Studio.setupCourse({ folder: 'Gesang-bearbeiten', checksKey: STORAGE_KEY });
  buildStepChips();
  renderStep();
  renderComp();

  all('[data-sound]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.sound)));
  element('next').addEventListener('click', () => setStep((step + 1) % washSteps.length));
  element('with-beat').addEventListener('click', ({ currentTarget }) => {
    hasBeat = !hasBeat;
    currentTarget.setAttribute('aria-pressed', String(hasBeat));
    if (playing === 'device') playDevice();
  });
  element('file').addEventListener('change', async ({ target }) => {
    const [file] = target.files;
    target.value = ''; // dieselbe Datei lässt sich so noch einmal wählen
    if (file && await lab.useFile(file, ensureAudio().context)) play('lab');
  });
  element('file-clear').addEventListener('click', () => {
    lab.forgetFile();
    if (playing === 'lab') play('lab');
  });

  view.start();
  prepare();
  Studio.app = {
    get step() { return step; }, get playing() { return playing; }, get cycle() { return cycle; }, get audio() { return audio; },
    get device() { return view.device; }, lab, setStep, play, stop,
  };
})();
