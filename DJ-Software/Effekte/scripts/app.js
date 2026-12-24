/* Verbindet Spiegel, Klang, Rundgang, Hörtest und Übergänge. */
(() => {
  'use strict';

  const { Studio } = window;
  const { djEffects, beatChoices } = Studio;
  const element = (id) => document.getElementById(id);

  const NOTICE_TIME = 3400; // Millisekunden
  const TEXT_DELAY = 350; // damit die Ansage nicht flackert
  const DECKS = ['a', 'b'];
  const DIALS = ['fader', 'amount', 'filter'];
  const lengthOf = (name) => beatChoices.find((choice) => choice.name === name);

  const session = Studio.createFxSession();
  const { booth } = session;
  const reflections = Object.fromEntries(DECKS.map((name) => [name, Studio.createReflection(session, name)]));
  const flat = Studio.createFlatMirror();
  element('flat-mirror').append(flat.canvas);

  let isReady = false;
  let waiting = []; // Starts, die auf den Klang warten
  let notice = { text: '', until: 0 };
  let spoken = { text: '', since: 0, shown: '' };
  let lastFrame = 0;
  let shownStep = null;

  const isAnyRunning = () => DECKS.some(session.isRunning);
  const isOccupied = () => earTest.isRunning || transitions.isRunning; // die Bühne gehört gerade einem Abschnitt weiter unten

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createMirrorHall({ ...options, handlers: { onKey: pressKey, onDial: turnDial } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => waiting.length > 0 || isAnyRunning() || DECKS.some((name) => !reflections[name].isSettled)
      || performance.now() < notice.until || spoken.shown !== spoken.text,
    onTogglePlay: () => pressKey('a'),
  });

  const tour = Studio.createTour({
    steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-effekte-v1',
    findObstacle: (step, goal) => goal.hurdle?.(session) ?? null,
    // „Mitte“ trifft von Hand niemand genau, also rastet der Regler ein.
    onGoal: ({ rest }) => { if (rest) session.setControl('a', rest, 0); },
    onChange: prepareStep,
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, {
    nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(),
    buildControls: Studio.createFxControls({ onKey: pressKey, onSlide: slide }),
  });
  const earTest = Studio.createEarTest({
    start: element('ear-start'), sides: document.querySelectorAll('[name=side]'), answers: element('ear-answers'), result: element('ear-result'),
  }, {
    startTheme: booth.playTheme, render: refresh,
    whenReady: (start) => whenReady(() => {
      transitions.stop();
      session.load({ amount: 0.8 });
      session.letLoose();
      start();
    }),
  }, Studio.fxEarTasks, ({ name }, isOn) => {
    booth.effects.a.active[isOn ? 'add' : 'delete'](name);
    session.setOptions({});
  });
  const transitions = Studio.createTransitionPanel({
    choices: element('transitions'), story: element('story'), plan: element('plan'), play: element('auto'),
  }, {
    booth, whenReady, render: refresh,
    onStart() {
      earTest.stop();
      session.load();
      session.letLoose();
    },
    onEnd: reload,
  });

  /** Läuft nach jedem Wechsel von Schritt oder Ziel. */
  function prepareStep() {
    if (!tour.isComplete && (tour.step !== shownStep || !tour.goal || tour.goal === tour.step.goals[0])) {
      shownStep = tour.step;
      reclaimStage();
      reload();
    }
    refresh();
  }

  function reload() {
    waiting = [];
    notice.until = 0;
    session.load(tour.step.setup);
  }

  /* ---------- Bedienung ---------- */

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
  }

  /** Wer auf der Bühne eingreift, beendet Hörtest und Vorspiel. */
  function reclaimStage() {
    if (!isOccupied()) return;
    earTest.stop();
    transitions.stop();
    reload();
  }

  function mayUse(name) {
    const control = lengthOf(name) ? 'beats' : name;
    if (tour.step.controls.includes(control)) return true;
    say('Das brauchst du in diesem Schritt nicht.');
    return false;
  }

  function pressKey(name) {
    notice.until = 0;
    reclaimStage();
    if (mayUse(name)) {
      if (DECKS.includes(name)) toggle(name);
      else if (name === 'retry') restart();
      else if (lengthOf(name)) session.setOptions({ beats: lengthOf(name).beats });
      else if (!session.press(name)) say('Dafür muss Song A laufen.');
    }
    refresh();
  }

  /** Fängt den Schritt neu an, auch wenn schon Ziele erreicht sind. Freies Spiel hat keine Nummer. */
  function restart() {
    tour.go(tour.index < 0 ? tour.steps.length : tour.index);
  }

  function toggle(name) {
    if (waiting.length) waiting = [];
    else if (session.isRunning(name)) session.stop([name]);
    else whenReady(() => session.start(name));
  }

  function whenReady(start) {
    waiting = [start];
    if (isReady) runWaiting();
    refresh();
  }

  function runWaiting() {
    if (waiting.length) booth.wake();
    waiting.splice(0).forEach((start) => start());
  }

  function slide(name, value) {
    reclaimStage();
    if (!mayUse(name)) return refresh();
    if (name === 'amount') session.setOptions({ amount: Math.min(Math.max(value, 0), 1) });
    else session.setControl('a', name, value);
    return refresh();
  }

  const readDials = () => ({ fader: session.scene.a.fader, filter: session.scene.a.filter, amount: session.options.amount });

  /** Ein Drehknopf läuft von -1 bis 1, Lautstärke und Stärke nur von 0 bis 1. */
  function turnDial(name, change) {
    slide(name, readDials()[name] + (name === 'filter' ? change : change / 2));
  }

  /* ---------- Anzeige ---------- */

  function litKeys() {
    const lit = new Set(earTest.isSecret ? [] : booth.litKeys('a'));
    DECKS.filter(session.isRunning).forEach((name) => lit.add(name));
    if (waiting.length) lit.add('a');
    lit.add(beatChoices.find(({ beats }) => beats === session.options.beats).name);
    return lit;
  }

  function describe(lit) {
    if (performance.now() < notice.until) return notice.text;
    if (waiting.length) return 'Einen Moment, die Songs werden berechnet …';
    if (earTest.isRunning) return 'Der Hörtest läuft. Der Spiegel verrät nichts.';
    if (!isAnyRunning()) return reflections.a.isSettled ? 'Stille. Der Spiegel ist leer.' : 'Song A ist weg, sein Nachklang noch da.';
    const active = djEffects.filter(({ name }) => lit.has(name)).map(({ label }) => label);
    if (active.length > 3) return `Song A mit ${active.length} Effekten. Erkennst du ihn noch?`;
    const songs = DECKS.filter(session.isRunning).map((name) => name.toUpperCase());
    const effects = active.length ? ` mit ${active.join(' und ')}` : '';
    return songs.length > 1 ? `Songs A und B laufen${effects && `, A${effects}`}.` : `Song ${songs[0]} läuft${effects}.`;
  }

  /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. Antworten auf einen Druck kommen sofort. */
  function announce(text) {
    const now = performance.now();
    if (text !== spoken.text) Object.assign(spoken, { text, since: now });
    if (now < notice.until || now - spoken.since > TEXT_DELAY || !spoken.shown) spoken.shown = text;
    if (element('now').textContent !== spoken.shown) element('now').textContent = spoken.shown;
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    const now = performance.now() / 1000;
    const dt = Math.min(now - lastFrame, 0.1);
    lastFrame = now;
    session.update();
    transitions.follow();
    if (!isOccupied()) tour.check({ session });
    const lit = litKeys();
    const values = readDials();
    panel.show({ lit, values });
    transitions.show();
    announce(describe(lit));
    const images = Object.fromEntries(DECKS.map((name) => [name, reflections[name].read(now, dt, earTest.isSecret)]));
    if (document.body.classList.contains('is-flat')) flat.draw(images);
    view.device?.show({
      reflections: images, lit, target: isOccupied() ? null : tour.target,
      dials: Object.fromEntries(DIALS.map((name) => [name, name === 'filter' ? values.filter : values[name] * 2 - 1])),
    });
  }

  function refresh() {
    follow();
    view.wake();
  }

  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.fxNames, Studio.fxRemarks);
  Studio.setupCourse({ folder: 'Effekte' });
  prepareStep();
  view.start();
  booth.prepare().then(() => {
    isReady = true;
    runWaiting();
    refresh();
  });
})();
