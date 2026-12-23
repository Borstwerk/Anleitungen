/* Verbindet Aufnahmekabine, Klang und Gerät mit Hörvergleichen, Laboren und Checklisten. */
(() => {
  'use strict';

  const { Studio } = window;
  const { booth, levelStrip, phraseFormat, studioParts, waveform } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flaufnahme-v1';
  const { min: GAIN_MIN, max: GAIN_MAX } = booth.LIMITS.gain;

  let phrase = null;
  let settings = { ...booth.GOOD };
  /** Aktuelle Aufnahme des Geräts mit ihren Ausschlägen. */
  let take = null;
  let columns = [];
  /** Was läuft: 'device', 'echo', ein Hörvergleich wie 'far:bad', oder null. */
  let playing = null;
  /** Abspielen gedrückt, bevor die Phrase berechnet war. */
  let isWaiting = false;
  let audio = null;

  const latencyLab = Studio.createLatencyLab(element('latency'), { onChange: () => { if (playing === 'echo') audio.echo.setDelay(latencyLab.delay); } });
  const micTest = Studio.createMicTest(
    { button: element('mic-test'), canvas: element('mic-strip'), verdict: element('mic-verdict'), name: element('mic-name') }, { onStart: stop });

  const flatBooth = Studio.createFlatBooth(element('flat-booth'));
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => {
      const device = Studio.createRecordingStudio({
        ...options,
        handlers: {
          onChange, onPlay: togglePlay,
          onToggle: (name) => (name === 'foam' ? change({ hasFoam: !settings.hasFoam }) : change({ hasFilter: !settings.hasFilter })),
          onDistance: (delta) => change({ distance: studioParts.shareToDistance(studioParts.distanceToShare(settings.distance) + delta) }),
          onGain: (delta) => change({ gain: settings.gain + delta }),
        },
      });
      device.setSettings(settings);
      if (take) device.setStrip(columns);
      return device;
    },
    onFrame: follow,
    onLayout() { view.device?.setPlaying(playing === 'device'); },
    isPlaying: () => playing === 'device',
    onTogglePlay: togglePlay,
  });

  /* ---------- Einstellungen ---------- */

  function change(changes) {
    settings = { ...settings, ...changes };
    settings.gain = Math.min(Math.max(settings.gain, GAIN_MIN), GAIN_MAX);
    render();
    refreshTake();
  }

  /** Beim Ziehen kommen viele Änderungen je Bild an. Gerechnet wird höchstens einmal. */
  let refreshRequest = null;
  function refreshTake() {
    if (!phrase || refreshRequest !== null) return;
    refreshRequest = setTimeout(() => {
      refreshRequest = null;
      record();
      if (playing === 'device') playTake(take);
    }, 40);
  }

  function record() {
    take = booth.createTake(phrase, settings);
    columns = waveform.measureColumns(take.recorded, studioParts.STRIP.columns);
    view.device?.setStrip(columns);
    drawCanvas(element('flat-strip'), columns);
    const { mood, title, text } = booth.judge(settings, take);
    element('now').textContent = title;
    element('now').dataset.mood = mood;
    element('verdict').textContent = text;
    element('peak').textContent = `Spitze ${take.peak >= 0 ? 'über 0' : formatDecibels(take.peak)} dB`;
    view.wake();
  }

  const drawCanvas = (canvas, values) => levelStrip.drawStrip(canvas.getContext('2d'), canvas.width, canvas.height, values);
  const formatDecibels = (value) => String(Math.round(value)).replace('-', '−');

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const { audible } = booth.createTake(phrase, booth.GOOD);
      audio = { context, player: Studio.createLoopPlayer(context), echo: Studio.createEchoPlayer(context, audible) };
    }
    audio.context.resume();
    return audio;
  }

  const playTake = ({ audible }) => audio.player.play(Studio.toAudioBuffer(audio.context, [audible], phraseFormat.RATE));

  function play(kind) {
    stop();
    isWaiting = !phrase;
    if (isWaiting) return;
    micTest.stop();
    const { echo } = ensureAudio();
    if (kind === 'echo') echo.start(latencyLab.delay);
    else playTake(kind === 'device' ? take : takeForComparison(kind));
    playing = kind;
    renderPlaying();
  }

  function stop() {
    if (!playing) return;
    audio.player.stop();
    audio.echo.stop();
    playing = null;
    renderPlaying();
  }

  const toggle = (kind) => (playing === kind ? stop() : play(kind));
  function togglePlay() { toggle('device'); }

  function takeForComparison(kind) {
    const [name, side] = kind.split(':');
    return booth.createTake(phrase, side === 'good' ? booth.GOOD : booth.PRESETS[name].settings);
  }

  /* ---------- Gerät und Papier folgen dem Ton ---------- */

  function follow() {
    if (playing !== 'device') return;
    const share = audio.player.position() / phraseFormat.DURATION;
    const level = columns[Math.floor(share * columns.length) % columns.length];
    const mouth = phrase.mouth[Math.floor(share * phrase.mouth.length) % phrase.mouth.length];
    view.device?.setSound({ share, mouth, level: Math.min(level, 1), isClipped: level >= 0.999 });
    if (!isCalm) flatBooth.setMouth(mouth);
    element('playhead').style.left = `${share * 100}%`;
  }

  /* ---------- Anzeige ---------- */

  function render() {
    const { distance, gain, hasFoam, hasFilter } = settings;
    const share = studioParts.distanceToShare(distance);
    element('distance').value = Math.round(share * 100);
    element('distance').setAttribute('aria-valuetext', `${Math.round(distance)} Zentimeter`);
    element('distance-value').textContent = `${Math.round(distance)} cm`;
    element('gain').value = Math.round(gain);
    element('gain-value').textContent = `${gain > 0.5 ? '+' : ''}${formatDecibels(gain)} dB`;
    element('foam').setAttribute('aria-pressed', String(hasFoam));
    element('filter').setAttribute('aria-pressed', String(hasFilter));
    all('[data-preset]').forEach((button) => {
      const preset = booth.PRESETS[button.dataset.preset].settings;
      button.setAttribute('aria-pressed', String(Object.keys(preset).every((key) => Math.abs(preset[key] - settings[key]) < 0.5)));
    });
    flatBooth.setSettings(settings, share);
    view.device?.setSettings(settings);
    view.wake();
  }

  function renderPlaying() {
    const isDevice = playing === 'device';
    view.device?.setPlaying(isDevice);
    if (!isDevice) flatBooth.rest();
    element('playhead').hidden = !isDevice;
    showPressed(document.querySelector('.play'), isDevice, 'Abspielen');
    showPressed(element('echo-play'), playing === 'echo', 'So hörst du dich');
    all('[data-take]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.take === playing)));
    view.wake();
  }

  function showPressed(button, isPressed, idleText) {
    button.textContent = isPressed ? 'Stopp' : idleText;
    button.setAttribute('aria-pressed', String(isPressed));
  }

  function buildPresets() {
    element('presets').append(...Object.entries(booth.PRESETS).map(([name, { label, settings: preset }]) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: label });
      chip.dataset.preset = name;
      chip.addEventListener('click', () => change(preset));
      return chip;
    }));
  }

  /** Kleine Wellenformen neben den Hörvergleichen. */
  function drawComparisons() {
    all('canvas[data-strip]').forEach((canvas) => {
      drawCanvas(canvas, waveform.measureColumns(takeForComparison(canvas.dataset.strip).recorded, 120));
    });
  }

  Studio.setupCourse({ folder: 'Aufnahme', checksKey: STORAGE_KEY });
  Studio.createChecklist(element('setup'), { key: STORAGE_KEY, field: 'setup', count: element('setup-count'), doneText: 'Alles eingerichtet. Du kannst aufnehmen.' });
  Studio.createChecklist(element('room'), { key: STORAGE_KEY, field: 'room' });
  buildPresets();
  drawCanvas(element('flat-strip'), [0]); // leeres Papier, bis die Phrase berechnet ist
  render();

  document.querySelector('.play').addEventListener('click', togglePlay);
  element('echo-play').addEventListener('click', () => toggle('echo'));
  element('distance').addEventListener('input', ({ target }) => change({ distance: studioParts.shareToDistance(target.value / 100) }));
  element('gain').addEventListener('input', ({ target }) => change({ gain: Number(target.value) }));
  element('foam').addEventListener('click', () => change({ hasFoam: !settings.hasFoam }));
  element('filter').addEventListener('click', () => change({ hasFilter: !settings.hasFilter }));
  all('[data-take]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.take)));

  view.start();
  Studio.createPhrase().then((parts) => {
    phrase = parts;
    record();
    drawComparisons();
    if (isWaiting) play('device');
  });
  Studio.app = {
    get settings() { return settings; }, get take() { return take; }, get playing() { return playing; }, get device() { return view.device; },
    get audio() { return audio; }, get phrase() { return phrase; }, change, play, stop,
  };
})();
