/* Verbindet Startrampe, Flugplan, Bauplan und die neun Schritte. */
(() => {
  'use strict';

  const { Studio } = window;
  const { blueprints, flightPlan } = Studio;
  const { styles, tracks, findStyle, LOOP_STEPS } = blueprints;
  const { sections, sectionAt, activeTracks, TOTAL_BARS } = flightPlan;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'flsong-v1';
  const COUNT_WORDS = ['kein Triebwerk', 'ein Triebwerk', 'zwei Triebwerke', 'drei Triebwerke', 'alle vier Triebwerke'];
  const BAND = tracks.map(({ name }) => name);
  /** Was nach jedem der neun Schritte zu hören ist. Ohne `parts` spielt der ganze Song. */
  const previews = [
    { parts: [], hasClick: true }, { parts: ['drums'] }, { parts: ['drums', 'chords'] }, { parts: ['drums', 'chords', 'bass'] }, { parts: BAND },
    { parts: null }, { parts: [...BAND, 'voice'] }, { parts: [...BAND, 'voice'], isMixed: true }, { parts: [...BAND, 'voice'], isMixed: true, isLoud: true },
  ];

  const store = Studio.createFirstSongStore(STORAGE_KEY);
  let song = store.load();
  let player = null;
  /**
   * Was gerade läuft: `source` ist 'song', 'engine', 'blueprint' oder 'step', `id` unterscheidet Knöpfe derselben Art.
   * `parts` als Menge spielt vier Takte in Schleife, null den ganzen Song.
   */
  let playing = null;
  let hasLanded = false;
  let shownSection = null;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createLaunchPad({
      ...options,
      handlers: { onChange, onPlay: toggleSong, onTile: toggleTile, onEngine: pressEngine, onPilot: nextStyle, onMoon: returnHome },
    }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      view.device.setPlaying(Boolean(playing));
      showOnDevice();
    },
    isPlaying: () => Boolean(playing),
    onTogglePlay: () => (playing ? stop() : toggleSong()),
  });

  const boards = ['flat-board', 'plan-board'].map((id) => Studio.createPlanBoard(element(id), { onToggle: toggleTile, onStart: playSection }));
  const blueprint = Studio.createBlueprintView();
  const styleChips = ['styles', 'plan-styles'].flatMap((id) => Studio.createChips(element(id), styles, ({ name }) => setStyle(name)));
  const sectionChips = Studio.createChips(element('sections'), sections.map(({ label }, index) => ({ label, index })), ({ index }) => playSection(index));
  const partChips = Studio.createChips(element('parts'), [
    { id: 'all', label: 'Alles', parts: BAND }, ...tracks.map(({ name, label }) => ({ id: name, label, parts: [name] })),
  ], ({ id, parts }) => togglePlay({ source: 'blueprint', id, parts: new Set(parts), isMixed: true }));
  const stepButtons = [...document.querySelectorAll('[data-hear]')];
  const stepNames = [...document.querySelectorAll('#exercises label b')].map((title) => title.textContent);

  /* ---------- Wiedergabe ---------- */

  const isSame = (next) => playing?.source === next.source && playing.id === next.id;
  const togglePlay = (next) => (isSame(next) ? stop() : play(next));

  /** @param {number} fromBar nur für den ganzen Song */
  function play(next, fromBar = 0) {
    // Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Spieler beim ersten Druck.
    player ??= Studio.createRocketPlayer(() => ({ ...song, ...playing }), land);
    playing = next;
    hasLanded = false;
    shownSection = null;
    player.apply();
    player.play(fromBar);
    render();
  }

  function stop() {
    player?.stop();
    playing = null;
    render();
  }

  function land() {
    stop();
    hasLanded = true;
    render();
  }

  function returnHome() {
    hasLanded = false;
    if (playing) stop(); else render();
  }

  function toggleSong() { togglePlay({ source: 'song', parts: null, isMixed: true }); }
  function playSection(index) { play({ source: 'song', parts: null, isMixed: true }, sections[index].start); }

  function pressEngine(track) {
    if (playing && !playing.parts) toggleTile(track, sectionAt(player.currentBar()));
    else if (hasLanded) returnHome();
    else togglePlay({ source: 'engine', id: track, parts: new Set([track]), isMixed: true });
  }

  function hearStep(index) {
    const { parts, ...preview } = previews[index];
    togglePlay({ source: 'step', id: index, parts: parts && new Set(parts), isMixed: false, ...preview });
  }

  /* ---------- Song ändern ---------- */

  function change(changes) {
    song = { ...song, ...changes };
    store.save(song);
    player?.apply();
    shownSection = null;
    render();
  }

  const setStyle = (name) => change({ style: findStyle(name) });
  function nextStyle() { change({ style: styles[(styles.indexOf(song.style) + 1) % styles.length] }); }
  function toggleTile(track, section) { change({ plan: flightPlan.toggle(song.plan, track, section) }); }

  /* ---------- Anzeige ---------- */

  const currentBar = () => Math.min(player.currentBar(), TOTAL_BARS - 0.001);

  function describe() {
    if (hasLanded) return 'Gelandet. Nicht perfekt, aber fertig.';
    if (!playing) return `${song.style.label} mit ${song.style.tempo} BPM, ${flightPlan.formatTime(flightPlan.secondsOf(song.style.tempo))} Minuten Flugzeit.`;
    if (playing.source === 'engine') return `Probelauf: nur ${tracks.find(({ name }) => name === playing.id).label}.`;
    if (playing.parts) return `Probe am Boden: ${playing.source === 'step' ? stepNames[playing.id] : 'vier Takte aus dem Bauplan'}.`;
    const section = sectionAt(currentBar());
    return `${sections[section].label}: ${COUNT_WORDS[activeTracks(song.plan, section).length]}.`;
  }

  function showOnDevice() {
    if (!view.device) return;
    view.device.setState({ ...song, left: exercises.filter((box) => !box.checked).length });
    const isFlying = Boolean(playing) && !playing.parts;
    view.device.setFlight({
      phase: hasLanded ? 'moon' : isFlying ? 'flight' : 'ground',
      bar: isFlying ? currentBar() : 0, parts: playing?.parts ?? null,
    });
  }

  function renderReview() {
    element('review').replaceChildren(...flightPlan.review(song.plan).map(({ isGood, good, tip }) => {
      const row = document.createElement('li');
      row.className = isGood ? 'is-good' : '';
      row.textContent = isGood ? good : tip;
      return row;
    }));
  }

  function renderCountdown() {
    const open = exercises.filter((box) => !box.checked);
    const minutes = open.reduce((sum, box) => sum + Number(box.dataset.minutes), 0);
    const hours = Math.floor(minutes / 60);
    const rest = [hours && `${hours} Std.`, minutes % 60 && `${minutes % 60} Min.`].filter(Boolean).join(' ');
    element('countdown').textContent = open.length;
    element('countdown-text').textContent = open.length ? `${open.length === 1 ? 'Schritt' : 'Schritte'} bis zum Start, etwa ${rest}` : 'Start frei. Dein erster Song ist fertig.';
  }

  /** Bringt alles auf den Stand von Song und Wiedergabe. */
  function render() {
    const { style, plan } = song;
    const isSong = playing?.source === 'song';
    boards.forEach((board) => { board.show(plan); if (!playing || playing.parts) board.mark(null); });
    styleChips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === style.name)));
    partChips.forEach(({ id, chip }) => chip.setAttribute('aria-pressed', String(isSame({ source: 'blueprint', id }))));
    stepButtons.forEach((button, index) => {
      const isHeard = isSame({ source: 'step', id: index });
      button.setAttribute('aria-pressed', String(isHeard));
      button.textContent = isHeard ? 'Stopp' : 'So klingt es';
    });
    if (!playing || playing.parts) markSection(null);
    element('play').textContent = isSong ? 'Stopp' : 'Starten';
    element('play').setAttribute('aria-pressed', String(isSong));
    blueprint.show(style);
    blueprint.highlight(playing?.source === 'blueprint' ? playing.parts : null);
    if (!playing?.parts) blueprint.mark(null);
    element('now').textContent = describe();
    renderReview();
    view.device?.setPlaying(isSong);
    showOnDevice();
    view.wake();
  }

  function markSection(section) {
    sectionChips.forEach(({ index, chip }) => chip.setAttribute('aria-pressed', String(index === section)));
  }

  /** Läuft bei jedem Bild, solange etwas spielt. */
  function follow() {
    if (!playing) return;
    const due = player.takeDue();
    if (!playing) return; // Der Song ist mit diesem Bild zu Ende gegangen.
    due.forEach((step) => view.device?.showStep(step));
    if (playing.parts) {
      if (due.length) blueprint.mark(due.at(-1).place % LOOP_STEPS);
      return;
    }
    const bar = currentBar();
    boards.forEach((board) => board.mark(bar));
    view.device?.setFlight({ phase: 'flight', bar, parts: null });
    const section = sectionAt(bar);
    if (section === shownSection) return;
    shownSection = section;
    markSection(section);
    element('now').textContent = describe();
  }


  /* ---------- Start ---------- */

  const exercises = [...document.querySelectorAll('#exercises input')];
  element('play').addEventListener('click', toggleSong);
  element('reset-plan').addEventListener('click', () => change({ plan: flightPlan.createPlan() }));
  element('play-plan').addEventListener('click', toggleSong);
  stepButtons.forEach((button, index) => button.addEventListener('click', () => hearStep(index)));

  Studio.setupCourse({ folder: 'Erster-Song', checksKey: STORAGE_KEY, checksField: 'steps' });
  element('exercises').addEventListener('change', () => { renderCountdown(); showOnDevice(); view.wake(); });
  renderCountdown();
  render();
  view.start();
  Studio.app = {
    get song() { return song; }, get playing() { return playing; }, get device() { return view.device; }, get player() { return player; }, get hasLanded() { return hasLanded; },
    play, stop, playSection, hearStep, follow, previews,
  };
})();
