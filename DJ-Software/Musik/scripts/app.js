/* Verbindet Kiste, Regal, Songliste, Rundgang und Rasterlabor. */
(() => {
  'use strict';

  const { Studio } = window;
  const element = (id) => document.getElementById(id);
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SCAN_TIME = 2600; // Millisekunden
  const SCAN_COLUMNS = 6;
  const NOTICE_TIME = 2600;
  const VERDICT_TIME = 1300; // so lange zeigt der Gast, was er von der Wahl hält
  const VERDICTS = { slow: '„Viel zu langsam!“', fast: '„Viel zu schnell!“' };
  const ACTIONS = {
    tap: 'Tap', analyze: 'Analyse', half: '÷2', double: '×2', tempo: 'Nach BPM', key: 'Nach Tonart', title: 'Nach Titel', list: 'In die Liste',
  };
  const NEEDS_ANALYSIS = ['half', 'double', 'tempo', 'key'];

  const loops = Studio.createLoopShelf();
  let context = null;
  let player = null;
  let playing = null; // laufender Song
  let scanStart = null;
  let notice = { text: '', until: 0 };
  let shownStep = null;
  const seconds = {}; // Suchzeit je Wunsch, zum Vergleichen

  const crate = Studio.createCrate(() => refresh());
  const { state } = crate;

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createShelfDevice({ ...options, handlers: { onCover: chooseSong, onKey: pressKey } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => Boolean(playing) || scanStart !== null || isWaitingGuest() || performance.now() < notice.until,
    onTogglePlay: () => (playing ? stop() : chooseSong(state.selected ?? state.order[0])),
  });

  const tour = Studio.createTour({
    steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-kiste-v1',
    onChange: startGoal,
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, { nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(), buildControls });
  const songList = Studio.createSongList(element('songs'), crate.songs, chooseSong);
  const gridLab = Studio.createGridLab({
    canvas: element('grid-canvas'), start: element('grid-start'), next: element('grid-next'), shift: element('grid-shift'), result: element('grid-result'),
  }, { loops, wake, onStart: stop });

  /* ---------- Klang ---------- */

  function wake() {
    context ??= new AudioContext();
    context.resume();
    return context;
  }

  async function chooseSong(name) {
    gridLab.stop();
    if (playing === name) { stop(); return; }
    playing = name;
    wake();
    crate.select(name);
    const buffer = await loops.getBuffer(context, crate.songOf(name));
    if (playing !== name) return; // inzwischen etwas anderes gewählt
    player ??= Studio.createLoopPlayer(context);
    player.play(buffer);
    refresh();
  }

  function stop() {
    playing = null;
    player?.stop();
    refresh();
  }

  const beat = () => (playing && player ? (player.position() * crate.songOf(playing).tempo) / 60 : 0);

  /* ---------- Bedienung ---------- */

  function pressKey(name) {
    if (NEEDS_ANALYSIS.includes(name) && !state.isAnalyzed) say('Dafür fehlen die Zettel. Erst analysieren.');
    else if (['half', 'double', 'list'].includes(name) && !state.selected) say('Tippe zuerst ein Cover an.');
    else if (name === 'tap' && !playing) say('Lass zuerst einen Song laufen.');
    else if (name === 'list' && state.list.length === crate.LIST_SIZE && !state.list.includes(state.selected)) say('Die Liste ist voll. Nimm erst einen Song heraus.');
    else {
      hush();
      press[name]();
    }
    refresh();
  }

  const press = {
    tap: crate.tap,
    analyze: startScan,
    half: () => crate.scaleTempo(0.5),
    double: () => crate.scaleTempo(2),
    tempo: () => crate.sort('tempo'),
    key: () => crate.sort('key'),
    title: () => crate.sort('title'),
    list: () => crate.toggleList(),
  };

  function startScan() {
    if (state.isAnalyzed) return;
    scanStart = isCalm ? null : performance.now();
    crate.analyze();
  }

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
  }

  const hush = () => { notice.until = 0; };

  /* ---------- Rundgang ---------- */

  /** Bereitet einen neuen Schritt vor und lässt den Gast seinen Wunsch sagen. */
  function startGoal() {
    const { step, goal } = tour;
    if (step !== shownStep) {
      shownStep = step;
      scanStart = null;
      hush();
      crate.setUp(step.setup);
      if (step.name === 'liste') state.list = [];
    }
    const request = goal?.request ?? (goal && step.request);
    if (request && state.request?.name !== request.name) crate.startRequest(request);
    refresh();
  }

  /** @returns {(view: object) => void} */
  function buildControls(step, container) {
    const buttons = step.actions.map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = ['tap', 'analyze'].includes(name) ? 'button' : 'chip';
      button.textContent = ACTIONS[name];
      // Beim Tippen zählt der Moment des Drückens, nicht der des Loslassens.
      if (name === 'tap') {
        button.addEventListener('pointerdown', () => pressKey(name));
        button.addEventListener('click', (event) => { if (event.detail === 0) pressKey(name); }); // Tastatur
      } else button.addEventListener('click', () => pressKey(name));
      container.append(button);
      return { name, button };
    });
    return ({ lit }) => buttons.forEach(({ name, button }) => {
      if (['tempo', 'key', 'title', 'list'].includes(name)) button.setAttribute('aria-pressed', String(lit.has(name)));
      if (name === 'list') button.textContent = lit.has(name) ? 'Aus der Liste nehmen' : ACTIONS.list;
    });
  }

  /* ---------- Anzeige ---------- */

  const scanProgress = () => (scanStart === null ? null : Math.min(1, (performance.now() - scanStart) / SCAN_TIME));
  const isWaitingGuest = () => state.request?.seconds === null;

  /** Bei der Analyse erscheinen die Zettel dort, wo der Lichtbalken schon war. */
  function infoOf(name) {
    if (!state.isAnalyzed) return null;
    const scan = scanProgress();
    const column = state.order.indexOf(name) % SCAN_COLUMNS;
    if (scan !== null && scan * SCAN_COLUMNS < column + 0.5) return null;
    return { tempo: state.tempos[name], code: crate.songOf(name).code };
  }

  function guestMood() {
    const { request } = state;
    const isJudging = request?.verdict && performance.now() - request.judgedAt < VERDICT_TIME;
    if (isJudging && request.verdict !== 'right') return { mood: 'mud', isCheering: false };
    return { mood: playing ? 'dance' : 'wait', isCheering: Boolean(isJudging) || tour.isComplete };
  }

  function describe() {
    const now = performance.now();
    if (now < notice.until) return notice.text;
    if (scanStart !== null) return 'Die Analyse hört alle zwölf Songs durch …';
    const { request } = state;
    if (request) {
      if (request.seconds !== null) return describeSearch(request);
      return request.verdict && now - request.judgedAt < VERDICT_TIME ? VERDICTS[request.verdict] : `„${request.text}“`;
    }
    if (tour.step.actions.includes('tap') && state.taps.length) return describeTaps();
    if (tour.step.actions.includes('list')) return `Liste: ${state.list.length} von ${crate.LIST_SIZE}${describeUnfit()}`;
    if (!playing) return 'Stille. Der Gast wartet.';
    const { title, key } = crate.songOf(playing);
    const info = infoOf(playing);
    return `„${title}“ läuft${info ? `: ${Math.round(info.tempo)} BPM, ${key}` : '. Tempo unbekannt'}.`;
  }

  const inSeconds = (count) => (count === 1 ? 'eine Sekunde' : `${count} Sekunden`);

  function describeSearch({ name, seconds: time }) {
    seconds[name] = time;
    const before = name === 'second' && seconds.first ? ` Vorhin ohne Zettel: ${inSeconds(seconds.first)}.` : '';
    return `„Perfekt!“ Gesucht: ${inSeconds(time)}.${before}`;
  }

  function describeTaps() {
    const tempo = crate.tappedTempo();
    const missing = crate.leastTaps - state.taps.length;
    const progress = missing > 0 ? `noch ${missing}` : (crate.isTapRight() ? 'genau im Takt' : 'noch nicht im Takt, tippe weiter');
    return `${tempo ? `${Math.round(tempo)} BPM` : 'Getippt'}, ${progress}.`;
  }

  /** Nennt in der Aufgabe den ersten Song, der zu schnell zum Warmwerden ist. */
  function describeUnfit() {
    const unfit = tour.goal && state.list.map(crate.songOf).find(({ tempo }) => tempo >= Studio.WARM_UP);
    return unfit ? `. „${unfit.title}“ ist zu schnell zum Warmwerden.` : '.';
  }

  const write = (target, text) => { if (target.textContent !== text) target.textContent = text; };

  function showTimer() {
    const { request } = state;
    const time = isWaitingGuest() ? Math.floor((performance.now() - request.startedAt) / 1000) : null;
    write(element('timer'), time === null ? '' : `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`);
  }

  function litKeys() {
    const lit = new Set(state.sorting ? [state.sorting] : []);
    if (state.isAnalyzed) lit.add('analyze');
    if (state.list.includes(state.selected)) lit.add('list');
    return lit;
  }

  function show() {
    const lit = litKeys();
    const next = {
      order: state.order, playing, beat: beat(), isTidy: state.sorting !== null, infoOf, list: state.list,
      scan: scanProgress(), lit, target: tour.target, guest: { beat: beat(), energy: 1, ...guestMood() },
    };
    panel.show(next);
    songList.show(next);
    write(element('now'), describe());
    showTimer();
    view.device?.show(next);
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    if (scanStart !== null && scanProgress() === 1) scanStart = null;
    tour.check({ crate, isScanning: scanStart !== null });
    show();
  }

  function refresh() {
    follow();
    view.wake();
  }

  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.libraryNames, Studio.libraryRemarks);
  Studio.setupCourse({ folder: 'Musik' });
  startGoal();
  view.start();
  loops.prepare();
})();
