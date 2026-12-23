/* Verbindet Arrangement, Klang und Achterbahn mit Labor, Hörbeispielen und Rettungsschritten. */
(() => {
  'use strict';

  const { Studio } = window;
  const { songForm, songPlayer, demos, rescueSteps, song, storage } = Studio;
  const { TRACKS, TRACK_NAMES, SECTIONS, TRANSITIONS, TRANSITION_NAMES, FORMS } = songForm;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'fl-arrangement-lab-v1';
  const TEMPO_RANGE = { min: 90, max: 150 };
  const MAX_SECTIONS = 16;
  const LENGTHS = [4, 8, 16, 32];

  let { sections, selected, mode, tempo } = readSaved()
    ?? { sections: songForm.createForm('edm'), selected: 0, mode: 'preview', tempo: song.TEMPO };
  /** Was gerade läuft: das eigene Arrangement (`id` ist null) oder ein Hörbeispiel. */
  let tour = null;
  let audio = null;
  let shownSection = null;

  const heroChart = Studio.createSongChart(element('hero-chart'));
  const board = Studio.createSongBoard(element('board'), { onSection: selectSection, onCell: toggleTrack });
  const stepCharts = new Map(); // id des Rettungsschritts → Zeichnung

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => {
      const device = Studio.createCoaster({
        ...options,
        handlers: {
          onChange, onPlay: togglePlay, onSection: selectSection, onSlab: toggleTrack,
          onTempo: (delta) => setTempo(tempo + delta),
          onTrack: (name) => toggleTrack(selected, name),
        },
      });
      device.setArrangement(sections, selected);
      return device;
    },
    onFrame: follow,
    onLayout() {
      view.device?.setTempo(tempoShare());
      view.device?.setPlaying(isPlayingSong());
      if (!tour) showPosition(null);
    },
    isPlaying: () => tour !== null,
    onTogglePlay: () => togglePlay(),
  });

  /* ---------- Arrangement ändern ---------- */

  function readSaved() {
    const saved = storage.read(STORAGE_KEY);
    const isKnown = ({ type, bars, tracks, exit }) => SECTIONS[type] && LENGTHS.includes(bars)
      && tracks?.every((name) => TRACKS[name]) && exit?.every((name) => TRANSITIONS[name]);
    const isValid = saved.sections?.length > 0 && saved.sections.every(isKnown) && saved.sections[saved.selected];
    return isValid ? saved : null;
  }

  const save = () => storage.write(STORAGE_KEY, { sections, selected, mode, tempo });

  /** Spuren und Übergänge wirken sofort, auch während der Song läuft. */
  function changeSection(index, changes) {
    sections = sections.map((section, i) => (i === index ? { ...section, ...changes } : section));
    if (isPlayingSong()) tour.sections = sections;
    selected = index;
    save();
    render();
  }

  function toggleTrack(index, name) {
    const tracks = songForm.toggled(sections[index].tracks, name, TRACK_NAMES);
    changeSection(index, { tracks });
    say(`${SECTIONS[sections[index].type].label}: ${TRACKS[name].label} ${tracks.includes(name) ? 'an' : 'aus'}`);
  }

  function toggleTransition(name) {
    const exit = songForm.toggled(sections[selected].exit, name, TRANSITION_NAMES);
    changeSection(selected, { exit });
    say(`${TRANSITIONS[name]} ${exit.includes(name) ? 'an' : 'aus'}`);
  }

  /** Ändern sich Reihenfolge oder Länge, beginnt ein laufender Song beim gewählten Abschnitt neu. */
  function rearrange(nextSections, nextSelected) {
    const wasPlaying = isPlayingSong();
    stop();
    sections = nextSections;
    selected = nextSelected;
    save();
    render();
    announceSong();
    if (wasPlaying) play();
  }

  const replaced = (start, count, ...items) => sections.toSpliced(start, count, ...items);

  const actions = {
    duplicate: () => rearrange(replaced(selected, 0, { ...sections[selected] }), selected + 1),
    remove: () => rearrange(replaced(selected, 1), Math.min(selected, sections.length - 2)),
    earlier: () => rearrange(replaced(selected - 1, 2, sections[selected], sections[selected - 1]), selected - 1),
    later: () => rearrange(replaced(selected, 2, sections[selected + 1], sections[selected]), selected + 1),
    insert: () => rearrange(replaced(selected + 1, 0, songForm.createSection(element('new-section').value)), selected + 1),
  };

  function setLength(bars) {
    rearrange(replaced(selected, 1, { ...sections[selected], bars }), selected);
  }

  /** Ein Druck auf ein Schild stellt den Zug dorthin. Läuft der Song, spielt er dort weiter. */
  function selectSection(index) {
    selected = index;
    save();
    render();
    if (isPlayingSong()) play();
    else say(describe(sections[index]));
  }

  function loadForm(name) {
    rearrange(songForm.createForm(name), 0);
  }

  function setMode(next) {
    mode = next;
    save();
    render();
    if (isPlayingSong()) play();
  }

  const tempoShare = () => (tempo - TEMPO_RANGE.min) / (TEMPO_RANGE.max - TEMPO_RANGE.min);

  function setTempo(value) {
    tempo = Math.min(Math.max(value, TEMPO_RANGE.min), TEMPO_RANGE.max);
    audio?.clock.setTempo(Math.round(tempo));
    audio?.synth.setTempo(Math.round(tempo));
    view.device?.setTempo(tempoShare());
    save();
    renderTempo();
    view.wake();
  }

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const synth = Studio.createSynth(context);
      synth.setMastered(true);
      synth.setTempo(Math.round(tempo));
      const clock = Studio.createClock(context, Math.round(tempo), (step) => songPlayer.planSongStep(synth, tour, step));
      audio = { context, synth, clock };
    }
    audio.context.resume();
    return audio;
  }

  const isPlayingSong = () => tour !== null && tour.id === null;

  function startTour(next) {
    stop();
    tour = next;
    ensureAudio().clock.start();
    renderPlaying();
  }

  function play() {
    startTour({ id: null, sections, mode, start: selected });
  }

  function stop() {
    if (!tour) return;
    audio.clock.stop();
    audio.synth.release();
    tour = null;
    shownSection = null;
    showPosition(null);
    renderPlaying();
  }

  function togglePlay() {
    if (isPlayingSong()) {
      stop();
      announceSong();
    } else play();
  }

  /** Derselbe Knopf hält das Hörbeispiel wieder an. */
  function togglePart(id, partSections, partMode) {
    const isSame = tour?.id === id;
    stop();
    if (!isSame) startTour({ id, sections: partSections, mode: partMode, start: 0 });
  }

  /* ---------- Der Zug folgt dem Ton ---------- */

  function follow() {
    if (!tour) return;
    if (audio.clock.takeDue().some(({ isEnd }) => isEnd)) {
      const wasSong = isPlayingSong();
      stop();
      if (wasSong) selectSection(0);
      return;
    }
    const position = audio.clock.currentPosition();
    const place = songPlayer.locate(tour.sections, tour, Math.floor(position / song.STEPS_PER_BAR));
    if (place) showPosition(place, songPlayer.trackPosition(tour.sections, place, position % song.STEPS_PER_BAR));
  }

  /** @param {object | null} place Abschnitt, der klingt, @param {number} bar Stelle auf der Strecke */
  function showPosition(place, bar) {
    const share = place ? bar / songForm.barsOf(tour.sections) : null;
    const isSong = isPlayingSong() && place;
    heroChart.setPosition(isSong ? share : null);
    board.setPosition(isSong ? place.index : null, isSong ? share : null);
    stepCharts.forEach((chart, id) => chart.setPosition(place && tour.id === id ? share : null));
    const parkedAt = songForm.barsOf(sections.slice(0, selected));
    view.device?.setPosition(isSong ? bar : parkedAt, isSong ? place.index : null);
    if (isSong && place.index !== shownSection) {
      shownSection = place.index;
      const next = sections[place.index + 1];
      say(`${SECTIONS[sections[place.index].type].label}${next ? `, danach ${SECTIONS[next.type].label}` : ', dann ist Schluss'}`);
    }
  }

  /* ---------- Anzeige ---------- */

  function say(text) {
    if (element('now').textContent !== text) element('now').textContent = text;
  }

  const formOf = () => Object.keys(FORMS).find((name) => JSON.stringify(songForm.createForm(name).map(normalized)) === JSON.stringify(sections.map(normalized)));
  const normalized = ({ type, bars, tracks, exit }) => [type, bars, [...tracks].sort(), [...exit].sort()];
  const describe = ({ type, bars }) => `${SECTIONS[type].label}, ${bars} Takte`;

  function lengthText() {
    const bars = songForm.barsOf(sections);
    return `${bars} Takte, ${songForm.formatDuration(bars, Math.round(tempo))} Minuten`;
  }

  function announceSong() {
    const form = formOf();
    say(`${form ? FORMS[form].label : 'Dein Song'}: ${lengthText()}`);
  }

  function render() {
    const section = sections[selected];
    const next = sections[selected + 1];
    const form = formOf();
    heroChart.draw(sections);
    board.render(sections, selected);
    view.device?.setArrangement(sections, selected);
    if (!tour) showPosition(null);
    all('[data-form]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.form === form)));
    all('[name=mode]').forEach((input) => { input.checked = input.value === mode; });
    all('.rewind').forEach((button) => { button.hidden = selected === 0; });

    element('section-title').textContent = `${selected + 1}. ${SECTIONS[section.type].label}`;
    element('section-about').textContent = SECTIONS[section.type].about;
    element('section-bars').value = section.bars;
    element('exit-title').textContent = next ? `Übergang zu ${SECTIONS[next.type].label}` : 'Kein Übergang';
    element('exit-hint').textContent = next
      ? 'Die ersten fünf passieren vor der Grenze, Crash und Downlifter fallen auf die Eins danach.'
      : 'Nach diesem Abschnitt ist der Song zu Ende.';
    element('exits').hidden = !next;
    all('[data-exit]').forEach((button) => button.setAttribute('aria-pressed', String(section.exit.includes(button.dataset.exit))));
    const isBlocked = {
      remove: sections.length === 1, earlier: selected === 0, later: !next,
      duplicate: sections.length >= MAX_SECTIONS, insert: sections.length >= MAX_SECTIONS,
    };
    all('[data-action]').forEach((button) => { button.disabled = Boolean(isBlocked[button.dataset.action]); });
    renderTempo();
    view.wake();
  }

  function renderTempo() {
    all('[data-tempo]').forEach((input) => {
      input.value = Math.round(tempo);
      input.nextElementSibling.textContent = `${Math.round(tempo)} BPM`;
    });
    element('song-length').textContent = lengthText();
  }

  function renderPlaying() {
    view.device?.setPlaying(isPlayingSong());
    all('.play').forEach((button) => {
      button.textContent = isPlayingSong() ? 'Stopp' : 'Abspielen';
      button.setAttribute('aria-pressed', String(isPlayingSong()));
    });
    all('[data-part]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.part === tour?.id)));
    view.wake();
  }

  /* ---------- Bedienelemente aus Daten ---------- */

  function createChip(text, onClick, data = {}) {
    const chip = document.createElement('button');
    Object.assign(chip, { type: 'button', className: 'chip', textContent: text });
    Object.assign(chip.dataset, data);
    chip.addEventListener('click', onClick);
    return chip;
  }

  function buildChoices() {
    all('.form-choice').forEach((container) => container.append(...Object.entries(FORMS)
      .map(([name, { label }]) => createChip(label, () => loadForm(name), { form: name }))));
    element('exits').append(...TRANSITION_NAMES.map((name) => createChip(TRANSITIONS[name], () => toggleTransition(name), { exit: name })));
    element('new-section').append(...Object.entries(SECTIONS).map(([type, { label }]) => new Option(label, type)));
    element('new-section').value = 'chorus';
    element('section-bars').append(...LENGTHS.map((bars) => new Option(`${bars} Takte`, bars)));
  }

  function buildFormPictures() {
    all('[data-picture]').forEach((container) => Studio.createSongChart(container).draw(songForm.createForm(container.dataset.picture)));
  }

  function buildRescueSteps() {
    const template = element('step-template');
    element('steps').append(...rescueSteps.map(({ id, title, text, sections: stepSections }) => {
      const item = template.content.cloneNode(true);
      const chart = Studio.createSongChart(item.querySelector('.step-chart'));
      chart.draw(stepSections);
      stepCharts.set(id, chart);
      item.querySelector('h3').textContent = title;
      item.querySelector('p').textContent = text;
      item.querySelector('.step-buttons').append(
        createChip('Anhören', () => togglePart(id, stepSections, 'preview'), { part: id }),
        createChip('Ins Labor', () => {
          rearrange(stepSections, 0);
          element('labor').scrollIntoView();
        }),
      );
      item.querySelectorAll('.step-buttons .chip').forEach((chip) => chip.setAttribute('aria-label', `${title}: ${chip.textContent}`));
      return item;
    }));
  }

  Studio.setupCourse({ folder: 'Arrangement', checksKey: 'flarr-v1' });
  buildChoices();
  buildFormPictures();
  buildRescueSteps();
  render();
  announceSong();

  all('.play').forEach((button) => button.addEventListener('click', togglePlay));
  all('.rewind').forEach((button) => button.addEventListener('click', () => selectSection(0)));
  all('[data-action]').forEach((button) => button.addEventListener('click', () => actions[button.dataset.action]()));
  all('[data-tempo]').forEach((input) => {
    Object.assign(input, TEMPO_RANGE);
    input.addEventListener('input', () => setTempo(Number(input.value)));
  });
  renderTempo();
  all('[name=mode]').forEach((input) => input.addEventListener('change', () => setMode(input.value)));
  element('section-bars').addEventListener('change', ({ target }) => setLength(Number(target.value)));
  all('.compare [data-part]').forEach((button) => button.addEventListener('click', () => {
    const [topic, side] = button.dataset.part.split('-');
    togglePart(button.dataset.part, demos[topic][side], 'full');
  }));

  view.start();
  Studio.app = {
    get sections() { return sections; }, get selected() { return selected; }, get device() { return view.device; },
    get audio() { return audio; }, get tour() { return tour; }, play, stop, loadForm, selectSection,
  };
})();
