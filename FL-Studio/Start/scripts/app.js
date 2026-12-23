/* Verbindet Lernstand, Song, Klang und Ansichten. */
(() => {
  'use strict';

  const { Studio } = window;
  const { keys, stations, song, guideUrl, TEMPO_RANGE } = Studio;
  const element = (id) => document.getElementById(id);

  // Tastenreihen 1–8 und Q–I, nach Position und damit unabhängig vom Tastaturlayout.
  const KEY_CODES = [
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8',
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI',
  ];

  /** Taste aus der Adresse, etwa `#Sampling`. So kommt man von jeder Station zu ihrer Taste zurück. */
  function requestedKey() {
    const folder = decodeURIComponent(window.location.hash.slice(1));
    const index = folder === 'Nachschlagen' ? stations.length : stations.findIndex((station) => station.folder === folder);
    return index < 0 ? null : index;
  }

  const progress = Studio.createProgress(refresh);
  const state = {
    mode: progress.doneIndexes().length ? 'mine' : 'song',
    selected: requestedKey() ?? Math.max(progress.nextIndex(), 0),
    tempo: song.TEMPO,
    songTracks: null,
    step: -1,
  };

  let audio = null;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createDevice({
      ...options,
      keys,
      handlers: { onChange, onStation: playKey, onPlay: togglePlay, onTempoDrag: (change) => setTempo(state.tempo + change) },
    }),
    onFrame(isVisible) {
      audio?.sequencer.takeDue().forEach(showStep);
      if (isPlaying() && isVisible) renderDisplay();
    },
    onLayout() {
      applyTempo();
      refresh();
    },
    isPlaying: () => isPlaying(),
    onTogglePlay: () => togglePlay(),
  });

  const keypad = Studio.createKeypad(element('keypad'), {
    onStation: playKey,
    onFocus: (index) => { view.device?.setFocus(index); view.wake(); },
  });
  const plan = Studio.createTrackPlan(element('tracks'), (index, value) => progress.setDone(index, value));

  /* ---------- Klang ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const synth = Studio.createSynth(context);
      const sequencer = Studio.createSongSequencer(context, synth, tracksAt);
      synth.setMastered(true);
      audio = { context, synth, sequencer };
      applyTempo();
    }
    audio.context.resume();
    return audio;
  }

  /** Der Mix allein klingt nicht, er braucht mindestens eine Spur zum Mischen. */
  const hasTracks = (indexes) => indexes.some((index) => index !== song.MIX_TRACK);

  /** Ohne erledigte Spur spielt die erste als Vorgeschmack. */
  function myTracks() {
    const done = progress.doneIndexes();
    return hasTracks(done) ? done : [0, ...done];
  }

  const tracksAt = (bar) => (state.mode === 'song' ? song.songTracksAt(bar) : myTracks());
  const isPlaying = () => Boolean(audio?.sequencer.isPlaying());

  function playKey(index) {
    const { synth, context } = ensureAudio();
    const time = context.currentTime;
    [song.keySounds[index]].flat().forEach(({ voice, notes, trim, length = 1 }) => {
      synth.play(voice, { time, notes, trim, duration: length * (15 / state.tempo), velocity: 0.9 });
    });
    state.selected = index;
    hit(index, 1);
    refresh();
  }

  function togglePlay() {
    const { sequencer, synth } = ensureAudio();
    if (sequencer.isPlaying()) {
      sequencer.stop();
      synth.release();
      synth.setMastered(true);
      state.songTracks = null;
      state.step = -1;
      plan.setPosition(null);
    } else {
      sequencer.start();
    }
    view.device?.setPlaying(isPlaying());
    refresh();
  }

  function setMode(mode) {
    state.mode = mode;
    if (isPlaying()) {
      togglePlay();
      togglePlay();
    }
    refresh();
  }

  function setTempo(tempo) {
    state.tempo = Math.min(TEMPO_RANGE.max, Math.max(TEMPO_RANGE.min, tempo));
    applyTempo();
    view.wake();
  }

  function applyTempo() {
    const rounded = Math.round(state.tempo);
    element('tempo').value = rounded;
    element('tempo-value').textContent = `${rounded} BPM`;
    view.device?.setTempo(state.tempo);
    audio?.sequencer.setTempo(state.tempo);
    audio?.synth.setTempo(state.tempo);
  }

  /* ---------- Anzeige ---------- */

  function stationStates() {
    const active = state.songTracks ?? (state.mode === 'song' ? null : myTracks());
    return keys.map((_, index) => ({
      isOn: index >= stations.length || !active || active.includes(index),
      isDone: index < stations.length && progress.isDone(index),
    }));
  }

  function hit(index, velocity) {
    keypad.hit(index, velocity);
    view.device?.hit(index, velocity);
  }

  function refresh() {
    const states = stationStates();
    view.device?.setStations(states);
    keypad.setStations(states, state.selected);
    plan.setStations(states);
    renderPanel();
    renderTransport();
    renderDisplay();
    view.wake();
  }

  function renderPanel() {
    const { selected } = state;
    const key = keys[selected];
    const isStation = selected < stations.length;
    element('panel-number').textContent = isStation ? `Station ${selected + 1}` : 'Zwischendurch';
    element('panel-title').textContent = key.title;
    element('panel-lesson').textContent = key.lesson;
    element('panel-track').textContent = `${key.track}: ${key.trackDetail}`;
    const links = isStation ? [{ folder: key.folder, title: 'Anleitung öffnen' }] : key.links;
    element('panel-links').replaceChildren(...links.map(({ folder, title }) => {
      const link = document.createElement('a');
      link.className = 'button';
      link.href = guideUrl(folder);
      link.textContent = title;
      return link;
    }));
    element('panel-check').hidden = !isStation;
    element('panel-done').checked = isStation && progress.isDone(selected);
  }

  function renderTransport() {
    const count = progress.doneIndexes().length;
    element('play').textContent = isPlaying() ? 'Stopp' : 'Abspielen';
    element('play').setAttribute('aria-pressed', String(isPlaying()));
    document.querySelectorAll('[name=mode]').forEach((input) => { input.checked = input.value === state.mode; });
    element('mode-hint').textContent = describeMode(count);
  }

  function describeMode(count) {
    if (state.mode === 'song') return 'Takt für Takt kommt eine Station dazu, bis der ganze Song läuft.';
    if (!count) return 'Noch nichts abgehakt. Du hörst die Kick als Vorgeschmack.';
    if (!hasTracks(progress.doneIndexes())) return 'Zum Mischen fehlt noch eine Spur. Du hörst solange die Kick.';
    if (count === stations.length) return 'Alle 15 Spuren. Das ist dein Song.';
    return `${count} von ${stations.length} Spuren hast du dir schon erarbeitet.`;
  }

  function renderDisplay() {
    if (!view.device) return;
    // Beim Aufbau des Songs zeigt der Bildschirm die Station, die gerade dazugekommen ist.
    const newest = state.songTracks?.at(-1);
    const isBuilding = state.mode === 'song' && newest < stations.length - 1 && state.songTracks.length === newest + 1;
    const index = isBuilding ? newest : state.selected;
    const key = keys[index];
    view.device.showOnDisplay({
      number: index < stations.length ? String(index + 1).padStart(2, '0') : '?',
      title: key.title,
      detail: `Spur: ${key.track}`,
      step: state.step,
      analyser: isPlaying() ? audio.synth.analyser : undefined,
    });
  }

  function showStep({ bar, step, tracks, hits }) {
    state.step = step;
    if (step === 0 && String(tracks) !== String(state.songTracks)) {
      state.songTracks = tracks;
      const states = stationStates();
      view.device?.setStations(states);
      keypad.setStations(states, state.selected);
      plan.setStations(states);
    }
    hits.forEach(({ track, velocity }) => hit(track, velocity));
    if (tracks.includes(song.MIX_TRACK) && step % 4 === 0) hit(song.MIX_TRACK, 0.7);
    plan.setPosition((bar % song.BARS) * song.STEPS_PER_BAR + step);
  }

  /* ---------- Eingaben ---------- */

  element('play').addEventListener('click', togglePlay);
  element('tempo').addEventListener('input', (event) => setTempo(Number(event.target.value)));
  element('panel-done').addEventListener('change', (event) => progress.setDone(state.selected, event.target.checked));
  document.querySelectorAll('[name=mode]').forEach((input) => input.addEventListener('change', () => setMode(input.value)));

  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const index = KEY_CODES.indexOf(event.code);
    if (index >= 0) playKey(index);
  });

  view.start();
  Studio.app = { state, get device() { return view.device; }, get audio() { return audio; }, isPlaying };
})();
