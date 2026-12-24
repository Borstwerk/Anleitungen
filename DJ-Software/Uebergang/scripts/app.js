/* Verbindet Züge, Klang, Schaubild und Rundgang. */
(() => {
  'use strict';

  const { Studio } = window;
  const element = (id) => document.getElementById(id);

  const NOTICE_TIME = 3400; // Millisekunden
  const MOOD_DELAY = 350; // damit die Ansage nicht flackert
  const CHEER_TIME = 2600;
  const DECKS = ['a', 'b'];
  const CONTROL_NAMES = { 'a.fader': 'faderA', 'a.low': 'lowA', 'b.fader': 'faderB', 'b.low': 'lowB' };
  const LIMITS = { fader: [0, 1], low: [-1, 0] };

  const trip = Studio.createTrip();
  const recorder = Studio.createTripRecorder(trip);
  const demo = Studio.createDemoDrive(trip);
  const crowd = Studio.createCrowd();
  const board = Studio.createTrainBoard();
  element('flat-board').append(board.canvas);

  let isReady = false;
  let waiting = []; // Starts, die auf den Klang warten
  let notice = { text: '', until: 0 };
  let mood = { text: '', since: 0, shown: '' };
  let cheerUntil = 0;
  let call = null; // Abstand des letzten „Jetzt“ zum Wagenanfang
  let heard = trip.heard();

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createRailway({ ...options, guests: crowd.guests, handlers: { onKey: pressKey, onControl: moveControl } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => waiting.length > 0 || DECKS.some(trip.isRunning) || performance.now() < Math.max(notice.until, cheerUntil) || mood.shown !== mood.text,
    onTogglePlay: toggleBoth,
  });

  const tour = Studio.createTour({
    steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-umsteigen-v1',
    findObstacle: (step, goal) => goal.hurdle?.(trip, ownReport()) ?? null,
    onChange: prepareStep,
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, {
    nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(),
    buildControls: Studio.createTripControls({ onKey: pressKey, onControl: setControl }),
  });
  const log = Studio.createTripLog({
    canvas: element('trip-chart'), choices: element('trip-choices'), report: element('trip-report'),
  });

  let shownStep = null;

  /** Läuft nach jedem Wechsel von Schritt oder Ziel. */
  function prepareStep() {
    if (tour.isComplete) cheerUntil = performance.now() + CHEER_TIME;
    else if (tour.step !== shownStep || tour.goal === tour.step.goals?.[0] || !tour.goal) {
      shownStep = tour.step;
      reload();
    }
    refresh();
  }

  function reload(setup = tour.step.setup) {
    waiting = [];
    call = null;
    notice.until = cheerUntil = 0;
    demo.reset();
    recorder.reset();
    trip.load(setup);
  }

  /** Was der Autopilot vormacht, zählt nicht als eigene Fahrt. */
  const ownReport = () => (demo.isShowing ? null : recorder.finished?.report ?? null);

  /* ---------- Bedienung ---------- */

  /** Startet, sobald die Songs berechnet sind. */
  function whenReady(start) {
    if (isReady) start();
    else waiting.push(start);
    refresh();
  }

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
  }

  /** Während der Vorführung und außerhalb des Schritts bleiben Teile am Pult gesperrt. */
  function mayUse(name) {
    const { controls } = tour.step;
    if (demo.isShowing && !['retry', 'demo'].includes(name)) say('Hier fährt der Autopilot. „Noch mal von vorn“ gibt dir das Pult zurück.');
    else if (controls.includes(name) || (controls.includes('start') && DECKS.includes(name))) return true;
    else say('Das brauchst du in diesem Schritt nicht.');
    return false;
  }

  function pressKey(name) {
    notice.until = 0;
    if (mayUse(name)) actions[name]();
    refresh();
  }

  const actions = {
    start: toggleBoth,
    a: () => toggleOne('a'),
    b: () => toggleOne('b'),
    call: countIn,
    ears: () => trip.listenIn(!trip.isListening),
    swap: () => trip.swapBass(),
    retry: () => reload(),
    demo() {
      reload(demo.setup);
      whenReady(demo.start);
    },
  };

  function toggleOne(name) {
    // Wo es nur „Start“ gibt, fahren beide zusammen los.
    if (tour.step.controls.includes('start') && !DECKS.some(trip.isRunning)) toggleBoth();
    else if (trip.isRunning(name)) trip.stop([name]);
    else whenReady(() => trip.start(name));
  }

  function toggleBoth() {
    const { controls } = tour.step;
    if (waiting.length || DECKS.some(trip.isRunning)) {
      waiting = [];
      demo.stop();
      trip.stop();
    } else if (!demo.isShowing) whenReady(controls.includes('start') ? trip.startBoth : () => trip.start('a'));
    refresh();
  }

  function countIn() {
    if (!trip.isRunning('a')) {
      say('Drück erst auf Start und hör zu.');
      return;
    }
    call = trip.toEdge();
    tour.check(context());
    if (tour.isComplete) return;
    say(call < 0 && call > -8 ? 'Etwas zu früh. Zähl bis acht und warte auf die Eins.' : 'Das war mitten im Wagen. Achte auf die Lücke.');
  }

  function setControl(deck, control, value) {
    if (mayUse(CONTROL_NAMES[`${deck}.${control}`])) {
      const [min, max] = LIMITS[control];
      trip.setControl(deck, control, Math.min(Math.max(value, min), max));
    }
    refresh();
  }

  const moveControl = (deck, control, change) => setControl(deck, control, trip.scene[deck][control] + change);

  /* ---------- Anzeige ---------- */

  const context = () => ({ trip, heard, call, report: ownReport() });

  function describe() {
    if (performance.now() < notice.until) return notice.text;
    if (waiting.length) return 'Einen Moment, die Songs werden berechnet …';
    const part = (name) => `${name.toUpperCase()}: ${Studio.PART_NAMES[trip.partOf(name)]}, Takt ${trip.barOf(name)}`;
    if (demo.isShowing && !demo.isRunning) return 'So geht es. „Noch mal von vorn“ gibt dir das Pult zurück.';
    if (!DECKS.some(trip.isRunning)) return 'Beide Züge warten.';
    if (heard.mood === 'mud') return 'Zwei Elefanten! Alles dröhnt.';
    if (trip.isListening) return trip.isRunning('b') ? 'Im Kopfhörer: B. Für alle anderen: A.' : 'Im Kopfhörer ist es noch still.';
    if (heard.mood === 'wait') return 'Stille. Alle schauen dich an.';
    return DECKS.filter(trip.isRunning).map(part).join(' · ');
  }

  /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. Antworten auf einen Druck kommen sofort. */
  function announce(text) {
    const now = performance.now();
    if (text !== mood.text) Object.assign(mood, { text, since: now });
    if (now < notice.until || now - mood.since > MOOD_DELAY || !mood.shown) mood.shown = text;
    if (element('now').textContent !== mood.shown) element('now').textContent = mood.shown;
  }

  function litKeys() {
    const lit = new Set(DECKS.filter(trip.isRunning));
    if (lit.size || waiting.length) lit.add('start');
    if (trip.isListening) lit.add('ears');
    if (trip.scene.a.low < -0.9 && trip.scene.b.low > -0.2) lit.add('swap');
    if (demo.isShowing) lit.add('demo');
    return lit;
  }

  function trainOf(name) {
    const height = trip.scene[name].fader;
    const isRunning = trip.isRunning(name);
    return { beat: trip.beatOf(name), height, air: isRunning ? trip.airOf(name) * Math.min(1, height * 1.4) : 0, isRunning };
  }

  function show() {
    const lit = litKeys();
    const { scene } = trip;
    const { target } = tour;
    const state = {
      a: trainOf('a'), b: trainOf('b'), guests: crowd.update(heard.levels), mood: heard.mood, scene, lit,
      isCheering: performance.now() < cheerUntil,
      target: demo.isShowing ? null : target,
    };
    if (document.body.classList.contains('is-flat')) board.draw(state);
    panel.show({ lit, scene });
    announce(describe());
    view.device?.show(state);
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    demo.update();
    heard = trip.heard();
    if (tour.step.isRecorded) recorder.update(heard);
    if (recorder.finished && !demo.isShowing) log.keep(recorder.finished);
    tour.check(context());
    show();
  }

  function refresh() {
    follow();
    view.wake();
  }

  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.transitionNames, Studio.transitionRemarks);
  Studio.setupCourse({ folder: 'Uebergang' });
  prepareStep();
  view.start();
  trip.prepare().then(() => {
    isReady = true;
    waiting.splice(0).forEach((start) => start());
    refresh();
  });
})();
