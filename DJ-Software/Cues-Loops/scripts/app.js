/* Verbindet Spielbrett, Klang, Rundgang und den umgebauten Song. */
(() => {
  'use strict';

  const { Studio } = window;
  const element = (id) => document.getElementById(id);

  const NOTICE_TIME = 3400; // Millisekunden
  const TEXT_DELAY = 350; // damit die Ansage nicht flackert
  const CHEER_TIME = 2600;
  const BEATS_PER_BAR = 4;

  const walk = Studio.createWalk();
  const walkView = Studio.createWalkView(walk);
  const board = Studio.createFlatBoard();
  element('flat-board').append(board.canvas);

  let isReady = false;
  let waiting = []; // Starts, die auf den Klang warten
  let notice = { text: '', until: 0 };
  let spoken = { text: '', since: 0, shown: '' };
  let cheerUntil = 0;

  const isAnyRunning = () => walk.isRunning('a') || walk.isRunning('b');

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createGameBoard({ ...options, onKey: pressKey }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => waiting.length > 0 || isAnyRunning() || walkView.isJumping
      || performance.now() < Math.max(notice.until, cheerUntil) || spoken.shown !== spoken.text,
    onTogglePlay: () => pressKey('a'),
  });

  const tour = Studio.createTour({
    steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-cues-v1',
    findObstacle: (step, goal) => goal.hurdle?.(walk) ?? null,
    onChange: prepareStep,
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, {
    nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(),
    buildControls: Studio.createWalkControls(pressKey),
  });
  const edit = Studio.createEditPanel({
    presets: element('edit-presets'), blocks: element('edit-blocks'), parts: element('edit-parts'),
    undo: element('edit-undo'), play: element('edit-play'), report: element('edit-report'),
  }, { getSound, onStart: pause });

  let shownStep = null;

  /** Läuft nach jedem Wechsel von Schritt oder Ziel. */
  function prepareStep() {
    if (tour.isComplete) cheerUntil = performance.now() + CHEER_TIME;
    else if (tour.step !== shownStep || !tour.goal || tour.goal === tour.step.goals[0]) {
      shownStep = tour.step;
      reload();
    }
    refresh();
  }

  function reload() {
    waiting = [];
    notice.until = cheerUntil = 0;
    walk.load(tour.step.setup);
    walkView.reset();
  }

  /* ---------- Bedienung ---------- */

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
  }

  function pressKey(name) {
    notice.until = 0;
    if (tour.step.controls.includes(name)) actions[name]();
    else say('Das brauchst du in diesem Schritt nicht.');
    refresh();
  }

  const pressFlag = (number) => () => {
    // Springen startet einen stehenden Song, dafür muss er berechnet sein.
    if (walk.isRunning('a') || walk.flags[number] === undefined) walk.pressFlag(number);
    else whenReady(() => walk.pressFlag(number));
  };

  const actions = {
    a: () => toggle('a'),
    b: () => toggle('b'),
    cue() {
      if (walk.isRunning('a') && walk.cue === null) say('Es gibt noch kein „Los“. Halt an und drück CUE im Stand.');
      else walk.pressCue();
    },
    flag1: pressFlag(1), flag2: pressFlag(2), flag3: pressFlag(3), flag4: pressFlag(4),
    clear: walk.clearFlags,
    magnet: walk.toggleMagnet,
    slip: walk.toggleSlip,
    half: () => walk.resizeLoop(0.5),
    double: () => walk.resizeLoop(2),
    loop() {
      if (walk.isRunning('a')) walk.toggleLoop();
      else say('Ein Loop braucht einen laufenden Song.');
    },
    retry: restart,
  };

  /** Fängt den Schritt neu an, auch wenn schon Ziele erreicht sind. Freies Spiel hat keine Nummer. */
  function restart() {
    tour.go(tour.index < 0 ? tour.steps.length : tour.index);
  }

  function whenReady(start) {
    edit.stop();
    if (isReady) start();
    else waiting.push(start);
  }

  function toggle(name) {
    if (waiting.length) waiting = [];
    else if (walk.isRunning(name)) walk.stop([name]);
    else whenReady(() => walk.start(name));
  }

  /** Hält das Brett an, bevor der umgebaute Song spielt. */
  function pause() {
    walk.stop();
    refresh();
  }

  function getSound() {
    if (!isReady || !walk.wake()) return null;
    return { context: walk.context, output: walk.output, song: walk.songs.a };
  }

  /* ---------- Anzeige ---------- */

  const barsOf = (beat) => `${Studio.PART_NAMES[Math.floor(beat / Studio.PART_BEATS)]}, Takt ${Math.floor((beat % Studio.PART_BEATS) / BEATS_PER_BAR) + 1}`;

  function describe() {
    if (performance.now() < notice.until) return notice.text;
    if (waiting.length) return 'Einen Moment, die Songs werden berechnet …';
    if (!isAnyRunning()) return walk.isOver ? 'Der Song ist zu Ende.' : `Die Figur steht. ${barsOf(walk.beatOf('a'))}.`;
    const parts = [];
    if (walk.isRunning('a')) {
      const length = walk.loopSize === 1 ? 'einen Schlag' : `${walk.loopSize} Schläge`;
      parts.push(walk.loop ? `Loop über ${length}, Runde ${walk.rounds + 1}` : `${tour.step.controls.includes('b') ? 'A: ' : ''}${barsOf(walk.beatOf('a'))}`);
    }
    if (walk.isRunning('b')) parts.push(`B: ${barsOf(walk.beatOf('b'))}`);
    return parts.join(' · ');
  }

  /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. Antworten auf einen Druck kommen sofort. */
  function announce(text) {
    const now = performance.now();
    if (text !== spoken.text) Object.assign(spoken, { text, since: now });
    if (now < notice.until || now - spoken.since > TEXT_DELAY || !spoken.shown) spoken.shown = text;
    if (element('now').textContent !== spoken.shown) element('now').textContent = spoken.shown;
  }

  function litKeys() {
    const lit = new Set(['a', 'b'].filter(walk.isRunning));
    if (waiting.length) lit.add('a');
    if (walk.cue !== null) lit.add('cue');
    if (walk.isQuantized) lit.add('magnet');
    if (walk.isSlipping) lit.add('slip');
    if (walk.loop) lit.add('loop');
    Object.keys(walk.flags).forEach((number) => lit.add(`flag${number}`));
    return lit;
  }

  /** Aufschriften, die vom Stand abhängen. */
  function labels() {
    const flagNames = [1, 2, 3, 4].map((number) => [`flag${number}`, `Fahne ${number} ${walk.flags[number] === undefined ? 'stecken' : 'anspringen'}`]);
    return { ...Object.fromEntries(flagNames), loop: walk.loop ? 'Loop aus' : `Loop, ${walk.loopSize === 1 ? '1 Schlag' : `${walk.loopSize} Schläge`}` };
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    walk.update();
    tour.check({ walk });
    const lit = litKeys();
    panel.show({ lit, labels: labels() });
    announce(describe());
    const state = {
      ...walkView.read({ hasB: tour.step.controls.includes('b') }),
      mood: walk.heard().mood, isCheering: performance.now() < cheerUntil, lit, target: tour.target,
    };
    if (document.body.classList.contains('is-flat')) board.draw(state);
    view.device?.show(state);
  }

  function refresh() {
    follow();
    view.wake();
  }

  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.cueNames, Studio.cueRemarks);
  Studio.setupCourse({ folder: 'Cues-Loops' });
  prepareStep();
  view.start();
  walk.prepare().then(() => {
    isReady = true;
    waiting.splice(0).forEach((start) => start());
    refresh();
  });
})();
