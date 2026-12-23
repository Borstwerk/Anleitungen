/* Verbindet Mischbühne, Pult, Messung, Aufgaben und Hörvergleiche. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { tracks, copyMix, stems, loudness } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flmischen-v1';
  const MEASURE_DELAY = 220; // Millisekunden Ruhe, bevor neu gemessen wird

  const store = Studio.createMixStore(STORAGE_KEY);
  let mix = store.load();
  let selected = 'lead';
  let samples = null; // berechnete Spuren
  /** Was läuft: 'device', ein Hörbeispiel wie 'lowcut:on', oder null. */
  let playing = null;
  let waitingFor = null; // gedrückt, bevor alles berechnet war
  let context = null;
  let audio = null;
  let measured = null;
  let measureTimer = null;

  const handlers = {
    onSelect: select, onPlace: changeTrack, onPlay: togglePlay,
    onLimiter: () => changeMaster({ isLimited: !mix.master.isLimited }),
    onMono: () => changeMaster({ isMono: !mix.master.isMono }),
    onDrive: turnDrive,
  };
  const panel = Studio.createMixPanel({ onSelect: select, onTrack: (settings) => changeTrack(selected, settings), onMaster: changeMaster, onPreset: useMix });
  const flatStage = Studio.createFlatStage(element('flat-stage'), handlers);
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createMixStage({ ...options, handlers: { ...handlers, onChange } }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      view.device.setMix(mix);
      view.device.setSelected(selected);
      view.device.setPlaying(playing === 'device');
    },
    isPlaying: () => playing === 'device',
    onTogglePlay: togglePlay,
  });

  /* ---------- Mischung ---------- */

  function select(name) {
    selected = name;
    renderMix();
  }

  function changeTrack(name, settings) {
    Object.assign(mix[name], settings);
    selected = name;
    updateMix();
  }

  function changeMaster(settings) {
    Object.assign(mix.master, settings);
    updateMix();
  }

  /** Am Knopf zählen auch Bruchteile, eingestellt werden ganze Dezibel. */
  let driveRemainder = 0;
  function turnDrive(change) {
    driveRemainder += change;
    const steps = Math.trunc(driveRemainder);
    if (!steps) return;
    driveRemainder -= steps;
    const { min, max } = Studio.limits.drive;
    changeMaster({ drive: Math.min(Math.max(mix.master.drive + steps, min), max) });
  }

  function useMix(next) {
    mix = copyMix(next);
    updateMix();
  }

  function updateMix() {
    store.save(mix);
    audio?.desk.apply(mix);
    renderMix();
    scheduleMeasurement();
  }

  function renderMix() {
    panel.showMix(mix, selected);
    flatStage.setMix(mix, selected);
    view.device?.setMix(mix);
    view.device?.setSelected(selected);
    view.wake();
  }

  /* ---------- Messung: die ganze Schleife im Voraus berechnet, nicht nur der Augenblick ---------- */

  function scheduleMeasurement() {
    clearTimeout(measureTimer);
    measureTimer = setTimeout(measure, MEASURE_DELAY);
  }

  async function measure() {
    if (!samples) return;
    const current = JSON.stringify(mix);
    const channels = await Studio.renderMix(samples, mix);
    if (current !== JSON.stringify(mix)) return; // inzwischen wurde weitergedreht
    measured = { peak: loudness.measurePeak(channels), loudness: loudness.measureLoudness(channels, stems.RATE) };
    panel.showMeasurement(mix, measured);
  }

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck, auch wenn die Spuren noch fehlen. */
  function wakeContext() {
    context ??= new AudioContext({ sampleRate: stems.RATE }); // der Hallraum ist für diese Rate berechnet
    context.resume();
  }

  function ensureAudio() {
    if (!audio) {
      const desk = Studio.createMixDesk(context, context.destination, samples);
      desk.apply(mix);
      audio = { desk, example: Studio.createLoopPlayer(context) };
    }
    return audio;
  }

  const masterView = Studio.createMasterView(element('masters'));

  /** @param {string} name Gruppe und Fassung, etwa 'master:open' */
  function getExample(name) {
    const [group, version] = name.split(':');
    return group === 'master' ? masterView.channelsOf(version) : Studio.renderExample(samples, name);
  }

  async function play(kind) {
    wakeContext();
    waitingFor = samples ? null : kind;
    if (waitingFor) {
      renderPlaying();
      return;
    }
    const { desk, example } = ensureAudio();
    if (playing === 'device') desk.stop();
    if (kind === 'device') example.stop();
    playing = kind;
    renderPlaying();
    if (kind === 'device') {
      desk.start();
      return;
    }
    const channels = await getExample(kind);
    if (playing === kind) example.play(Studio.toAudioBuffer(context, channels, stems.RATE)); // inzwischen kann etwas anderes gewählt sein
  }

  function stop() {
    waitingFor = null;
    if (playing === 'device') audio.desk.stop();
    audio?.example.stop();
    playing = null;
    renderPlaying();
  }

  const toggle = (kind) => ([playing, waitingFor].includes(kind) ? stop() : play(kind));
  function togglePlay() { toggle('device'); }

  function follow() {
    if (playing !== 'device') return;
    const levels = audio.desk.readLevels();
    view.device?.setLevels(levels);
    flatStage.setLevels(levels);
  }

  function describeButton({ sound, idle }) {
    if (sound === waitingFor) return 'Moment …';
    return sound === playing ? 'Stopp' : idle;
  }

  function renderPlaying() {
    if (playing !== 'device') flatStage.setLevels({ master: 0 });
    view.device?.setPlaying(playing === 'device');
    all('[data-sound]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.sound === playing)));
    all('[data-sound][data-idle]').forEach((button) => { button.textContent = describeButton(button.dataset); });
    view.wake();
  }

  /* ---------- Start ---------- */

  async function prepare() {
    samples = await stems.renderStems();
    if (waitingFor) play(waitingFor);
    await Promise.all([measure(), masterView.prepare(samples)]);
  }

  Studio.setupCourse({ folder: 'Mischen', checksKey: STORAGE_KEY });
  Studio.drawFrequencyMap(element('frequency-map'));
  all('[data-sound]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.sound)));
  all('[name=leveled]').forEach((input) => input.addEventListener('change', () => {
    masterView.setLeveled(element('leveled').checked);
    if (playing?.startsWith('master:')) play(playing);
  }));

  renderMix();
  renderPlaying();
  view.start();
  prepare();
  Studio.app = {
    get mix() { return mix; }, get measured() { return measured; }, get playing() { return playing; }, get selected() { return selected; },
    get audio() { return audio; }, get device() { return view.device; }, get samples() { return samples; },
    changeTrack, changeMaster, useMix, select, play, stop, tracks,
  };
})();
