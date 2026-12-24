/* Startseite des Kurses: verbindet Plattenspieler, Klang, Lernstand und Stationsliste. */
(() => {
  'use strict';

  const { Studio } = window;
  const { course, groovePieces, RECORD_TEMPO, createChips, valueAt } = Studio;
  const { stations } = course;
  const element = (id) => document.getElementById(id);

  const TURNS_PER_SECOND = RECORD_TEMPO / 60 / 4; // ein Takt pro Umdrehung
  const EMPTY = 'Hier ist die Platte noch leer. Es knistert nur.';
  const OUTRO = [[0, 1], [1.1, 0]]; // Sekunden: So lange läuft die Platte aus
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Station aus der Adresse, etwa `#Tempo`. So führt jede Station zu ihrer Rille zurück. Sonst die erste, die noch fehlt. */
  function firstChoice() {
    const requested = stations.findIndex(({ folder }) => `#${folder}` === window.location.hash);
    if (requested >= 0) return requested;
    return Math.max(0, stations.findIndex(({ folder, state }) => state === 'ready' && !course.isDone(folder)));
  }

  const session = Studio.createRecordSession(stations);
  let selected = firstChoice();
  let turns = 0; // für die flache Ansicht
  let endingSince = 0;
  let lastFrame = performance.now();

  const isActive = () => session.status !== 'resting';

  const view = Studio.createStageView({
    createDevice: (options) => {
      const device = Studio.createTurntable({
        ...options, stations,
        handlers: { onGroove: drop, onKey: toggle, onHold: session.hold, onScratch: session.scratch, onLetGo: session.letGo },
      });
      device.press(course.doneList());
      return device;
    },
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: isActive,
    onTogglePlay: toggle,
  });
  const flat = Studio.createFlatPlayer(element('flat-player'), stations, { isCalm, onGroove: drop });
  const chips = createChips(element('grooves'), stations.map((station, index) => ({ ...station, label: String(index + 1) })), ({ folder }) => {
    drop(stations.findIndex((station) => station.folder === folder));
  });
  chips.forEach(({ chip, title, color }, index) => {
    chip.setAttribute('aria-label', `Rille ${index + 1}: ${title}`);
    chip.style.setProperty('--track', color);
  });
  const list = Studio.createTrackList(element('tracks'), stations, {
    onPlay: (index) => (index === session.groove ? toggle() : drop(index)),
    onDone: setDone,
  });

  /* ---------- Bedienung ---------- */

  function drop(index) {
    session.drop(index);
    refresh();
  }

  function toggle() {
    if (isActive()) session.stop();
    else session.drop(selected);
    refresh();
  }

  function setDone(index, value) {
    course.setDone(stations[index].folder, value);
    renderProgress();
    refresh();
  }

  /* ---------- Anzeige ---------- */

  function renderProgress() {
    const done = course.doneList();
    const count = done.filter(Boolean).length;
    view.device?.press(done);
    chips.forEach(({ chip }, index) => chip.classList.toggle('is-done', done[index]));
    element('progress').textContent = count ? `${count} von ${stations.length} Rillen sind schon deine.` : 'Noch ist keine Rille deine. Station 1 dauert nur ein paar Minuten.';
  }

  function describe() {
    const number = session.groove + 1;
    const piece = groovePieces[stations[session.groove]?.folder];
    return {
      resting: 'Die Nadel ruht. Such dir eine Rille aus.',
      waiting: 'Einen Moment, die Songs werden berechnet …',
      moving: `Die Nadel schwenkt zu Rille ${number}.`,
      playing: piece ? piece.hears : EMPTY,
      held: 'Du hältst die Platte fest. Dreh sie vor und zurück.',
      ending: 'Die Platte läuft aus.',
    }[session.status];
  }

  function setText(id, text) {
    if (element(id).textContent !== text) element(id).textContent = text;
  }

  function renderStation() {
    const { folder, title, lesson, state } = stations[selected];
    const isReady = state === 'ready';
    setText('station-title', title);
    setText('station-lesson', lesson);
    setText('open', `Station ${selected + 1} öffnen`);
    element('open').href = `../${folder}/index.html`;
    element('open').hidden = !isReady;
    element('done-label').hidden = !isReady;
    element('done').checked = course.isDone(folder);
    element('open-note').hidden = isReady;
    chips.forEach(({ chip }, index) => {
      if (index === selected) chip.setAttribute('aria-current', 'step');
      else chip.removeAttribute('aria-current');
    });
  }

  /** Drehzahl des Motors. Beim Auslaufen wird die Platte mit dem Klang langsamer. */
  function motorSpeed() {
    if (session.status !== 'ending') {
      endingSince = 0;
      return ['resting', 'held'].includes(session.status) ? 0 : TURNS_PER_SECOND;
    }
    endingSince ||= performance.now();
    return TURNS_PER_SECOND * valueAt(OUTRO, (performance.now() - endingSince) / 1000);
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    const now = performance.now();
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (isActive()) session.update(dt);
    const { groove, progress, status } = session;
    if (groove >= 0) selected = groove;
    const turnsPerSecond = motorSpeed();
    turns += turnsPerSecond * dt;
    const done = course.doneList();
    renderStation();
    setText('now', describe());
    setText('play', isActive() ? 'Stopp' : 'Nadel auflegen');
    list.show({ done, playing: groove });
    flat.press(done, selected);
    flat.show({ groove, progress: status === 'playing' ? progress : 0, turns });
    view.device?.show({
      status, groove, progress, turnsPerSecond,
      beats: Object.fromEntries(['a', 'b'].map((name) => [name, session.isAudible(name) ? session.beatOf(name) : null])),
    });
  }

  function refresh() {
    follow();
    view.wake();
  }

  /* ---------- Eingaben ---------- */

  element('play').addEventListener('click', toggle);
  element('done').addEventListener('change', (event) => setDone(selected, event.target.checked));
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const index = Number(event.key) - 1;
    if (stations[index]) drop(index);
  });
  window.addEventListener('hashchange', () => {
    if (!isActive()) selected = firstChoice();
    refresh();
  });
  // Wer aus einer Station zurückkommt, hat dort vielleicht ein Häkchen gesetzt.
  window.addEventListener('pageshow', () => {
    renderProgress();
    refresh();
  });
  window.addEventListener('pagehide', () => session.stop());

  Studio.createProgramSwitch(element('programs'), ({ label }) => setText('program-note', `Jede Station zeigt dir jetzt zuerst die Namen aus ${label}.`));
  renderProgress();
  view.start();
  session.prepare().then(refresh);
})();
