/* Verbindet Läufer, Klang, Anzeigetafel und Rundgang. */
(() => {
  'use strict';

  const { Studio } = window;
  const element = (id) => document.getElementById(id);

  const NOTICE_TIME = 3200; // Millisekunden
  const MOOD_DELAY = 350; // damit die Ansage nicht flackert
  const CHEER_TIME = 2600;
  const START_KEYS = { startA: 'a', startB: 'b' };
  const RANDOM = { least: 0.25, most: 0.55 }; // Anteil des Reglerwegs, um den B anfangs danebenliegt
  const FREE_PAIRS = [['nachtbus', 'morgenlicht'], ['zebra', 'discokugel'], ['discokugel', 'nachtbus'], ['blitzeis', 'kellertreppe'], ['nachtbus', 'zebra']];

  const pair = Studio.createPair();
  const paceCheck = Studio.createPaceCheck(pair);
  const board = Studio.createPhaseBoard();
  element('flat-board').append(board.canvas);

  let waiting = []; // Starts, die auf den Klang warten
  let notice = { text: '', until: 0 };
  let mood = { text: '', since: 0, shown: '' };
  let cheerUntil = 0;
  let guesses = { right: 0 };
  let freeRound = 0;
  let shownSetup = null;
  let heard = paceCheck.check();

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createTrack({ ...options, board, handlers: { onKey: pressKey, onTempo: (change) => regulate(() => pair.moveTempo(change)) } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => waiting.length > 0 || pair.isPlaying('a') || pair.isPlaying('b') || performance.now() < Math.max(notice.until, cheerUntil) || mood.shown !== mood.text,
    onTogglePlay: () => pressKey('start'),
  });

  const tour = Studio.createTour({
    steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-gleichschritt-v1',
    onChange: prepareGoal,
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, {
    nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(),
    buildControls: Studio.createRunControls(pair, { onKey: pressKey, onTempo: (tempo) => regulate(() => pair.setTempo(tempo)), onGuess: guess, onNext: nextPair }),
  });

  /* ---------- Songs auflegen ---------- */

  /** Tempo, das zu A passt, plus ein Fehler in zufälliger Richtung. */
  function randomPitch([nameA, nameB]) {
    const tempoOf = (name) => Studio.crateSongs.find((song) => song.name === name).tempo;
    const match = (tempoOf(nameA) / tempoOf(nameB) - 1) / 0.08;
    const error = RANDOM.least + Math.random() * (RANDOM.most - RANDOM.least);
    const side = Math.random() < 0.5 ? -1 : 1;
    return Math.abs(match + side * error) < 0.98 ? match + side * error : match - side * error;
  }

  async function putOn({ isRandom, ...setup }) {
    waiting = [];
    if (isRandom) Object.assign(setup, { pitch: randomPitch(setup.songs), lag: Math.random() * 0.6 - 0.3 });
    paceCheck.reset();
    const isLoading = pair.load(setup);
    refresh();
    if (!await isLoading) return; // inzwischen liegt etwas anderes auf
    waiting.splice(0).forEach((start) => start());
    refresh();
  }

  /** Nächste Runde beim Raten: gleich gestartet, aber verschieden schnell. */
  const nextGuess = () => putOn({ songs: Studio.tourSteps[1].setup.songs, pitch: randomPitch(Studio.tourSteps[1].setup.songs) });

  function nextPair() {
    freeRound++;
    putOn({ songs: FREE_PAIRS[freeRound % FREE_PAIRS.length], isRandom: true });
  }

  /** Läuft nach jedem Wechsel von Schritt oder Ziel. */
  function prepareGoal() {
    const { step, goal, isComplete } = tour;
    if (isComplete) cheerUntil = performance.now() + CHEER_TIME;
    const setup = goal?.setup ?? step.setup;
    // Beim erreichten letzten Ziel bleibt alles stehen, wie es ist.
    if (!isComplete && setup !== shownSetup) {
      shownSetup = setup;
      guesses = { right: 0 };
      notice.until = cheerUntil = 0;
      const wasRunning = Boolean(goal?.setup) && pair.isPlaying('a');
      if (step.name === 'ohr') nextGuess();
      else putOn(setup);
      if (wasRunning) whenReady(pair.startBoth);
    }
    refresh();
  }

  /* ---------- Bedienung ---------- */

  /** Startet, sobald die Songs berechnet sind. */
  function whenReady(start) {
    if (!start()) waiting.push(start);
    refresh();
  }

  function pressKey(name) {
    notice.until = 0;
    if (name === 'start') toggleBoth();
    else if (START_KEYS[name]) toggleOne(START_KEYS[name]);
    else if (name === 'sync') toggleSync();
    else if (!pair.isPlaying('b')) say('Schieben geht nur, wenn B läuft.');
    else pair.push(name === 'faster' ? 1 : -1);
    refresh();
  }

  function toggleBoth() {
    if (waiting.length || pair.isPlaying('a') || pair.isPlaying('b')) {
      waiting = [];
      pair.stop();
    } else whenReady(pair.startBoth);
  }

  function toggleOne(name) {
    if (pair.isPlaying(name)) pair.stop([name]);
    else whenReady(() => pair.startOne(name));
  }

  function toggleSync() {
    if (tour.step.isBlind) say('Sync kommt im nächsten Schritt. Hier zählt dein Ohr.');
    else pair.toggleSync();
  }

  function regulate(action) {
    if (tour.step.name === 'ohr') say('Hier nur hören und raten.');
    else action();
    refresh();
  }

  function guess(isFaster) {
    if (!pair.isPlaying('b')) {
      say('Drück erst auf Start und hör zu.');
      refresh();
      return;
    }
    const wasFaster = pair.tempoOf('b') > pair.tempoOf('a');
    const answer = `B war ${wasFaster ? 'schneller' : 'langsamer'}`;
    const isRight = isFaster === wasFaster;
    if (isRight) guesses.right++;
    tour.check({ pair, heard, guesses });
    say(isRight ? `Richtig, ${answer}. ${guesses.right} von 3.` : `Nein, ${answer}. Neue Runde.`);
    if (tour.isComplete) return;
    nextGuess();
    whenReady(pair.startBoth);
  }

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
  }

  /* ---------- Anzeige ---------- */

  function describe() {
    if (performance.now() < notice.until) return notice.text;
    if (waiting.length) return 'Einen Moment, die Songs werden berechnet …';
    const { pace, phase, barPhase, steadyBeats } = heard;
    if (pace === 'still') return 'Beide warten auf den Start.';
    if (pace === 'alone') return `Nur ${pair.isPlaying('a') ? 'A' : 'B'} läuft.`;
    if (tour.step.name === 'ohr') return 'Wohin rutscht B?';
    if (tour.step.name === 'blind' && !tour.isComplete && steadyBeats >= 1) return `Zusammen: ${Math.min(16, Math.floor(steadyBeats))} von 16 Schlägen.`;
    if (pace === 'together') return Math.abs(barPhase) < 1 || tour.step.name !== 'eins' ? 'Im Gleichschritt.' : 'Die Füße passen, aber B zählt falsch.';
    if (tour.step.isBlind) return 'Noch nicht zusammen. Wohin rutscht B?';
    return `B kommt ${pace === 'close' ? 'etwas ' : ''}${phase > 0 ? 'zu früh' : 'zu spät'}.`;
  }

  /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. Antworten auf einen Druck kommen sofort. */
  function announce(text) {
    const now = performance.now();
    const isAnswer = now < notice.until;
    if (text !== mood.text) Object.assign(mood, { text, since: now });
    if (isAnswer || now - mood.since > MOOD_DELAY || !mood.shown) mood.shown = text;
    if (element('now').textContent !== mood.shown) element('now').textContent = mood.shown;
  }

  function litKeys() {
    const lit = new Set(Object.entries(START_KEYS).filter(([, name]) => pair.isPlaying(name)).map(([key]) => key));
    if (lit.size || waiting.length) lit.add('start');
    if (pair.state.isSynced) lit.add('sync');
    return lit;
  }

  function drawBoard(isPair) {
    const { songs, channels, gridShift } = pair.state;
    const isBlind = Boolean(tour.step.isBlind) && !tour.isComplete;
    board.draw({
      lanes: ['a', 'b'].map((name) => ({
        name, title: songs[name].title, channels: isBlind ? null : channels?.[name], beat: pair.beatOf(name), gridShift: name === 'b' ? gridShift : 0, tempo: isBlind ? null : pair.tempoOf(name),
      })),
      phase: isBlind ? null : (isPair ? heard.phase : 0),
      isGood: heard.pace === 'together',
    });
  }

  function show() {
    const isPair = pair.isPlaying('a') && pair.isPlaying('b');
    const lit = litKeys();
    drawBoard(isPair);
    panel.show({ lit, isBlind: Boolean(tour.step.isBlind) && !tour.isComplete });
    announce(describe());
    const runnerOf = (name) => {
      const beat = pair.beatOf(name);
      return { beat, gridBeat: beat - (name === 'b' ? pair.state.gridShift : 0), isRunning: pair.isPlaying(name) };
    };
    view.device?.show({
      a: runnerOf('a'), b: runnerOf('b'), phase: heard.phase, isPair, isApart: heard.pace === 'apart',
      isCheering: performance.now() < cheerUntil, lit,
      pitch: tour.step.name === 'ohr' ? 0 : pair.state.pitch, // der Schieber darf die Lösung nicht verraten
      target: lit.has(tour.target) ? null : tour.target, // was schon gedrückt ist, braucht keinen Pfeil
    });
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    heard = paceCheck.check();
    tour.check({ pair, heard, guesses });
    show();
  }

  function refresh() {
    if (!pair.state.songs.a) return; // der erste Schritt legt erst noch auf
    follow();
    view.wake();
  }

  Studio.createDriftLab({ canvas: element('drift-canvas'), difference: element('drift'), output: element('drift-value'), result: element('drift-result') });
  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.tempoNames, Studio.tempoRemarks);
  Studio.setupCourse({ folder: 'Tempo' });
  prepareGoal();
  view.start();
})();
