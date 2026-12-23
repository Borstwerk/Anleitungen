/* Verbindet Schichten, Song, Batterie und Labor. */
(() => {
  'use strict';

  const { Studio } = window;
  const { layers, layerIndex, stations, song, codeMap } = Studio;
  const element = (id) => document.getElementById(id);

  const ALL_TRACKS = stations.map((_, index) => index);
  const POWER_LOSS = { seconds: 0.7, tempo: 46 }; // Ohne Strom leiert der Song aus.

  const state = { selected: 'ideas', isApart: true, hasBattery: true, isPlaying: false, step: -1 };
  let audio = null; // { context, synth, sequencer, power, sound }
  let fading = null; // Zeitgeber, solange der Song ausleiert
  let resumes = false; // spielte der Song, als die Batterie herauskam?

  const flat = Studio.createFlatLayers(element('flat-layers'), pressLayer);
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createExplodedMachine({ ...options, handlers: { onChange, onLayer: pressLayer, onPlay: togglePlay } }),
    onFrame: follow,
    onLayout: render,
    isPlaying: () => state.isPlaying,
    onTogglePlay: togglePlay,
  });
  const lab = Studio.createPlaceLab({
    floor: element('floor'), figure: element('figure'), code: element('code'), values: element('values'), getSound: () => audio?.sound,
  });

  /* ---------- Schichten ---------- */

  function select(id) {
    state.selected = id;
    render();
  }

  /** In der zusammengebauten Maschine ist nur die oberste Schicht zu erreichen, also erst zerlegen. */
  function pressLayer(id) {
    if (!state.isApart) state.isApart = true;
    select(id);
  }

  function toggleApart() {
    state.isApart = !state.isApart;
    if (!state.isApart && !state.hasBattery) toggleBattery();
    render();
  }

  function toggleBattery() {
    state.hasBattery = !state.hasBattery;
    if (state.hasBattery) {
      if (resumes) play();
    } else {
      state.isApart = true;
      resumes = state.isPlaying;
      if (state.isPlaying) losePower();
    }
    render();
  }

  /* ---------- Song ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const sound = { panner: context.createStereoPanner(), volume: context.createGain() };
      sound.panner.channelCount = 1; // Eine Figur ist eine einzelne Quelle. Zweikanalig würde es ganz außen übersteuern.
      const power = context.createGain();
      sound.panner.connect(sound.volume).connect(power).connect(context.destination);
      const synth = Studio.createSynth(context, sound.panner);
      audio = { context, synth, power, sound, sequencer: Studio.createSongSequencer(context, synth, () => ALL_TRACKS) };
      lab.apply();
    }
    audio.context.resume();
  }

  function setPower(value, seconds = 0) {
    const { gain } = audio.power;
    const now = audio.context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(value, now + seconds);
  }

  function play() {
    if (!state.hasBattery) return;
    ensureAudio();
    finishFading();
    setPower(1, 0.01);
    audio.sequencer.setTempo(song.TEMPO);
    audio.sequencer.start();
    state.isPlaying = true;
    render();
  }

  function silence() {
    audio.sequencer.stop();
    audio.synth.release();
  }

  function stop() {
    silence();
    state.isPlaying = false;
    state.step = -1;
    render();
  }

  function togglePlay() {
    if (state.isPlaying) stop(); else play();
  }

  function losePower() {
    state.isPlaying = false;
    state.step = -1;
    audio.sequencer.setTempo(POWER_LOSS.tempo);
    setPower(0, POWER_LOSS.seconds);
    fading = setTimeout(finishFading, POWER_LOSS.seconds * 1000);
  }

  function finishFading() {
    if (fading === null) return;
    clearTimeout(fading);
    fading = null;
    silence();
  }

  /** Läuft bei jedem Bild, solange der Song spielt. */
  function follow(isVisible) {
    if (!state.isPlaying) return;
    audio.sequencer.takeDue().forEach(({ step, hits, tracks }) => {
      state.step = step;
      hits.forEach(({ track, velocity }) => hit(track, velocity));
      if (tracks.includes(song.MIX_TRACK) && step % 4 === 0) hit(song.MIX_TRACK, 0.7);
    });
    if (isVisible) renderDisplay();
  }

  function hit(index, velocity) {
    view.device?.hit(index, velocity);
    if (document.body.classList.contains('is-flat')) flat.hit(index, velocity);
  }

  /* ---------- Anzeige ---------- */

  function renderDisplay() {
    const index = layerIndex(state.selected);
    view.device?.showOnDisplay(state.hasBattery ? {
      number: String(index + 1).padStart(2, '0'), title: layers[index].name, detail: layers[index].part,
      step: state.step, analyser: state.isPlaying ? audio.synth.analyser : undefined,
    } : null);
  }

  function describePower() {
    if (!state.hasBattery) return 'Kein Strom, kein Song. Leg die Batterie wieder ein.';
    return 'Alle 15 Spuren. Der Song entsteht beim Abspielen, Ton für Ton.';
  }

  function render() {
    const layer = layers[layerIndex(state.selected)];
    const { isApart, hasBattery, isPlaying } = state;
    view.device?.setScene(state);
    view.device?.setPlaying(isPlaying);
    flat.show(state);
    renderDisplay();

    element('layer-part').textContent = layer.part;
    element('layer-name').textContent = layer.name;
    element('layer-text').textContent = layer.text;
    element('layer-link').href = layer.link.href;
    element('layer-link').textContent = layer.link.title;
    element('battery').hidden = layer.id !== 'human';
    element('battery').textContent = hasBattery ? 'Batterie herausnehmen' : 'Batterie einlegen';
    element('layers').querySelectorAll('input').forEach((input) => { input.checked = input.value === layer.id; });
    element('apart').textContent = isApart ? 'Zusammenbauen' : 'Zerlegen';
    element('power').textContent = describePower();
    document.querySelectorAll('.play').forEach((button) => {
      button.textContent = isPlaying ? 'Stopp' : 'Abspielen';
      button.disabled = !hasBattery;
    });
    view.wake();
  }

  function fillPage() {
    element('layers').innerHTML = layers.map(({ id, part }) => `<label><input type="radio" name="layer" value="${id}"><span>${part}</span></label>`).join('');
    element('shared-files').textContent = codeMap.files.length;
    element('shared-lines').textContent = codeMap.totalLines.toLocaleString('de-DE');
    element('counted').textContent = codeMap.COUNTED;
  }

  fillPage();
  element('layers').addEventListener('change', ({ target }) => pressLayer(target.value));
  element('apart').addEventListener('click', toggleApart);
  element('battery').addEventListener('click', toggleBattery);
  document.querySelectorAll('.play').forEach((button) => button.addEventListener('click', togglePlay));

  Studio.setupLookupPage({});
  render();
  view.start();

  Studio.app = { state, pressLayer, toggleApart, toggleBattery, togglePlay, lab, get device() { return view.device; }, get audio() { return audio; } };
})();
