/* Verbindet das Drum-Labor: ein Groove, drei Ansichten (Platte, Kreis, Raster) und der Klang. */
(() => {
  'use strict';

  const { Studio } = window;
  const { drumTracks, genres, groove: rules, demos, drawDial, storage } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'fl-beats-lab-v1';
  const START_GENRE = 'hiphop';
  const TEMPO_RANGE = { min: 60, max: 180 };

  /** Regler: Feld im Groove, Beschriftung des Werts. */
  const SLIDERS = {
    tempo: (value) => `${Math.round(value)} BPM`,
    swing: (value) => `${value} %`,
    snareDelay: (value) => (value ? `${value} %` : 'aus'),
  };

  let groove = readSaved() ?? rules.createGroove(START_GENRE);
  let mode = 'set';
  let activeDemo = null; // Name des Knopfs, der die Wiedergabe gestartet hat.
  let audio = null;
  let dialHand = null;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createTurntable({
      ...options,
      tempoRange: TEMPO_RANGE,
      handlers: { onChange, onStep: editStep, onPlay: togglePlay, onTempoDrag: (change) => setTempo(groove.tempo + change) },
    }),
    onFrame(isVisible) {
      audio?.clock.takeDue().forEach(showStep);
      if (isPlaying() && isVisible) view.device?.setPosition(audio.clock.currentPosition());
    },
    onLayout: () => renderGroove(),
    isPlaying: () => isPlaying(),
    onTogglePlay: () => togglePlay(),
  });

  const grid = Studio.createStepGrid(element('grid'), { onStep: editStep, onListen: (trackId) => preview(trackId) });

  function readSaved() {
    const saved = storage.read(STORAGE_KEY);
    const isComplete = drumTracks.every(({ id }) => saved.rows?.[id]?.length === rules.STEPS);
    return isComplete ? saved : null;
  }

  const save = () => storage.write(STORAGE_KEY, groove);

  /* ---------- Klang ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const synth = Studio.createSynth(context);
      synth.setMastered(true);
      audio = { context, synth, clock: Studio.createClock(context, groove.tempo, planStep) };
      audio.synth.setTempo(groove.tempo);
    }
    audio.context.resume();
    return audio;
  }

  function planStep({ position, time, duration }) {
    const step = position % rules.STEPS;
    const hits = rules.hitsAt(groove, step, duration);
    hits.forEach(({ trackId, delay, ...sound }) => audio.synth.play(trackId, { ...sound, time: time + delay }));
    return { step, hits };
  }

  const isPlaying = () => Boolean(audio?.clock.isPlaying());

  function play() {
    const { clock } = ensureAudio();
    if (!clock.isPlaying()) clock.start();
    renderPlaying();
  }

  function stop() {
    if (!isPlaying()) return;
    audio.clock.stop();
    audio.synth.release();
    activeDemo = null;
    grid.setStep(null);
    renderPlaying();
  }

  function togglePlay() {
    if (isPlaying()) stop(); else play();
  }

  /** Startet neu, damit ein Vergleich immer auf Schritt 1 beginnt. */
  function restart() {
    if (isPlaying()) {
      audio.clock.stop();
      audio.synth.release();
    }
    play();
  }

  function preview(trackId, velocity = 0.9) {
    const { synth, context } = ensureAudio();
    synth.play(trackId, { time: context.currentTime, velocity });
    view.device?.hit(trackId, -1, velocity);
    view.wake();
  }

  /* ---------- Änderungen am Beat ---------- */

  function setGroove(next) {
    groove = next;
    audio?.clock.setTempo(groove.tempo);
    audio?.synth.setTempo(groove.tempo);
    save();
    renderGroove();
  }

  function editStep(trackId, step) {
    activeDemo = null;
    setGroove(rules.editStep(groove, trackId, step, mode));
    const { level } = groove.rows[trackId][step];
    if (level && !isPlaying()) preview(trackId, rules.LEVELS[level].velocity);
  }

  function setTempo(value) {
    setGroove({ ...groove, tempo: Math.min(TEMPO_RANGE.max, Math.max(TEMPO_RANGE.min, value)) });
  }

  function playDemo(name, next) {
    if (activeDemo === name && isPlaying()) {
      stop();
      return;
    }
    activeDemo = name;
    setGroove(next);
    restart();
  }

  /* ---------- Anzeige ---------- */

  function renderGroove() {
    const genre = genres[groove.genreId];
    const title = genre?.name ?? 'Eigener Beat';
    view.device?.setGroove(groove, title);
    dialHand = drawDial(element('dial'), groove);
    grid.render(groove);
    element('beat-title').textContent = title;
    element('beat-about').textContent = genre?.about ?? 'Du hast den Beat verändert. Ein Genre-Knopf bringt dich zurück zum Ausgangspunkt.';
    Object.entries(SLIDERS).forEach(([field, format]) => {
      element(field).value = groove[field];
      element(`${field}-value`).textContent = format(groove[field]);
    });
    element('isHumanized').checked = groove.isHumanized;
    element('isCut').checked = groove.isCut;
    all('[data-genre]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.genre === groove.genreId)));
    renderPlaying();
  }

  function renderPlaying() {
    view.device?.setPlaying(isPlaying());
    all('.play').forEach((button) => {
      button.textContent = isPlaying() ? 'Stopp' : 'Abspielen';
      button.setAttribute('aria-pressed', String(isPlaying()));
    });
    all('[data-demo]').forEach((button) => {
      button.setAttribute('aria-pressed', String(isPlaying() && button.dataset.demo === activeDemo));
    });
    view.wake();
  }

  function showStep({ step, hits }) {
    grid.setStep(step);
    dialHand.setAttribute('transform', `rotate(${(step / rules.STEPS) * 360})`);
    hits.forEach(({ trackId, velocity }) => view.device?.hit(trackId, step, velocity));
  }

  /** Zeilen des Genre-Vergleichs entstehen aus denselben Daten wie die Beats. */
  function buildGenres() {
    const template = element('genre-row');
    Object.entries(genres).forEach(([id, { name, facts }]) => {
      const button = document.createElement('button');
      Object.assign(button, { type: 'button', className: 'chip', textContent: name });
      button.dataset.genre = id;
      element('genre-buttons').append(button);

      const row = template.content.cloneNode(true);
      row.querySelector('h3').textContent = name;
      row.querySelectorAll('[data-fact]').forEach((node) => { node.textContent = facts[node.dataset.fact]; });
      drawDial(row.querySelector('svg'), rules.createGroove(id));
      const listen = row.querySelector('[data-demo]');
      listen.dataset.demo = `genre-${id}`;
      listen.setAttribute('aria-label', `${name} anhören`);
      element('genre-list').append(row);
    });
    all('[data-shape]').forEach((svg) => drawDial(svg, rules.createGroove(svg.dataset.shape), { outline: svg.dataset.outline }));
  }

  function grooveForDemo(name) {
    const [kind, id] = name.split('-');
    return kind === 'genre' ? rules.createGroove(id) : demos[kind][id]();
  }

  /* ---------- Eingaben ---------- */

  buildGenres();
  Studio.setupCourse({ folder: 'Beats-Drums', checksKey: 'fldrums-v1' });

  all('.play').forEach((button) => button.addEventListener('click', togglePlay));
  all('[data-genre]').forEach((button) => button.addEventListener('click', () => {
    activeDemo = null;
    setGroove(rules.createGroove(button.dataset.genre));
  }));
  all('[data-demo]').forEach((button) => button.addEventListener('click', () => (
    playDemo(button.dataset.demo, grooveForDemo(button.dataset.demo)))));
  all('[name=mode]').forEach((input) => input.addEventListener('change', () => { mode = input.value; }));
  element('tempo').addEventListener('input', (event) => setTempo(Number(event.target.value)));
  ['swing', 'snareDelay'].forEach((field) => element(field).addEventListener('input', (event) => (
    setGroove({ ...groove, [field]: Number(event.target.value) }))));
  ['isHumanized', 'isCut'].forEach((field) => element(field).addEventListener('change', (event) => (
    setGroove({ ...groove, [field]: event.target.checked }))));
  element('clear').addEventListener('click', () => { activeDemo = null; setGroove(rules.clear(groove)); });

  view.start();
  Studio.app = { get groove() { return groove; }, get device() { return view.device; }, get audio() { return audio; }, isPlaying };
})();
