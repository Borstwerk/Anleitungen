/* Verbindet Steckturm, Klang, Rundgang, Hörtest und die vier Handgriffe. */
(() => {
  'use strict';

  const { Studio } = window;
  const { stemParts } = Studio;
  const { songs, kinds, partsOf } = stemParts;
  const element = (id) => document.getElementById(id);
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LOOKAHEAD = 0.12; // Sekunden, die ein Wechsel vor der Eins eingeplant wird
  const NOTICE_TIME = 4000;
  const ACTIONS = {
    real: { label: 'Wie im Programm', field: 'isReal' }, lows: { label: 'Tiefen von „Nachtbus“ raus', field: 'isLowCut' },
    swapping: { label: 'Tauschen auf der Eins', field: 'isSwapping' }, clear: { label: 'Turm abräumen' },
  };

  let player = null; // erst da, wenn die Teile berechnet sind
  let readLevel = () => 0;
  let owner = null; // wer gerade spielt: 'tower', 'ear', 'recipe' oder null
  let wanted = null; // was losgehen soll, sobald die Teile da sind
  let changedAt = 0; // Schlag der letzten Änderung am Turm
  let shownStep = null;
  let notice = { text: '', until: 0 };

  const stack = Studio.createStack((atBeat) => applyStack(atBeat));
  const { state } = stack;

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createTowerDevice({ ...options, handlers: { onPart: press } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => owner !== null || performance.now() < notice.until,
    onTogglePlay: toggleSound,
  });
  const tour = Studio.createTour({ steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-stems-v1', onChange: startGoal });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, { nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(), buildControls });
  const partList = Studio.createPartList(element('parts'), press);
  const flatTower = Studio.createFlatTower(element('flat-view'), press);

  /* ---------- Klang: Nur ein Teil der Seite spielt auf einmal ---------- */

  function take(name) {
    owner = name;
    if (name !== 'ear') earTest.stop();
    if (name !== 'recipe') recipes.stop();
  }

  /** Führt `action` aus, sobald die Teile berechnet sind. Nur der letzte Wunsch zählt. */
  function whenReady(action) {
    if (player) { action(); return; }
    wanted = action;
    refresh();
  }

  function silence() {
    take(null);
    wanted = null;
    player?.stop();
    stack.forgetTime();
    refresh();
  }

  function playTower() {
    whenReady(() => {
      take('tower');
      stack.forgetTime();
      changedAt = 0;
      player.start(stack.mix());
      refresh();
    });
  }

  function toggleSound() {
    if (owner || wanted) silence();
    else playTower();
  }

  /** Läuft nach jeder Änderung am Turm. */
  function applyStack(atBeat) {
    if (owner === 'tower') {
      player.setMix(stack.mix(), atBeat);
      changedAt = atBeat ?? player.beatNow();
    }
    refresh();
  }

  const mixOf = (parts) => ({ parts: new Set(parts), residues: new Set(), isLowCut: false });

  let earSong = 'b';
  const earTest = Studio.createEarTest({
    start: element('ear-start'), sides: document.querySelectorAll('[name=side]'), answers: element('ear-answers'), result: element('ear-result'),
  }, {
    whenReady,
    render: () => refresh(),
    startTheme() {
      take('ear');
      earSong = earSong === 'a' ? 'b' : 'a';
      player.start(mixOf(partsOf(earSong)));
    },
  }, Studio.missingTasks, ({ name }, isMissing) => {
    if (owner === 'ear') player.setMix(mixOf(partsOf(earSong).filter((id) => !isMissing || id !== stemParts.idOf(earSong, name))));
  });

  const recipes = Studio.createRecipePanel({
    choices: element('recipes'), story: element('recipe-story'), plan: element('plan'), play: element('recipe-play'), tower: element('recipe-tower'),
  }, {
    start: (parts) => whenReady(() => { take('recipe'); player.start(mixOf(parts)); refresh(); }),
    change: (parts, beat) => player.setMix(mixOf(parts), beat),
    stop: silence,
    beatNow: () => (owner === 'recipe' ? player.beatNow() : 0),
    beatAhead: () => (owner === 'recipe' ? player.beatAhead(LOOKAHEAD) : 0),
    levelOf: (id, beat) => readLevel(id, beat),
  });

  /* ---------- Rundgang ---------- */

  function startGoal() {
    if (tour.step === shownStep) { refresh(); return; }
    shownStep = tour.step;
    notice.until = 0;
    stack.setUp(shownStep.setup);
  }

  /** Ein Teil wurde angetippt, auf der Bühne oder in der Liste. */
  function press(id) {
    const { side, kind } = stemParts.parts.find((part) => part.id === id);
    if (side === 'b' && !state.hasB) {
      say(`„${songs[1].title}“ schläft noch. Er kommt in Schritt 5 dazu.`);
      return;
    }
    notice.until = 0;
    if (state.isSwapping) {
      whenReady(() => {
        if (owner !== 'tower') playTower();
        stack.queueSwap(kind, player.beatNow());
        refresh();
      });
      return;
    }
    stack.toggle(id);
    if (owner !== 'tower') playTower();
  }

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
    refresh();
  }

  const pressAction = {
    real: () => stack.setReal(!state.isReal),
    lows: () => stack.setLowCut(!state.isLowCut),
    swapping() { Object.assign(state, { isSwapping: !state.isSwapping, waiting: null }); refresh(); },
    clear: () => stack.clear(),
  };

  /** @returns {() => void} */
  function buildControls(step, container) {
    const chips = Studio.createChips(container, step.actions.map((name) => ({ name, ...ACTIONS[name] })), ({ name, field }) => {
      pressAction[name]();
      if (field && owner !== 'tower') playTower();
    });
    return () => chips.forEach(({ chip, field }) => { if (field) chip.setAttribute('aria-pressed', String(state[field])); });
  }

  /* ---------- Anzeige ---------- */

  const listOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} und ${words.at(-1)}` : words[0]);
  const labelsOf = (side) => kinds.filter(({ kind }) => stack.has(stemParts.idOf(side, kind))).map(({ label }) => label);

  function describeConflict() {
    const [hasTwoBasses, hasTwoVoices] = ['bass', 'vocals'].map((kind) => stack.count(kind) > 1);
    if (hasTwoBasses && hasTwoVoices) return 'Zwei Bässe brummen, zwei Stimmen streiten.';
    if (hasTwoBasses) return 'Zwei Bässe brummen gegeneinander.';
    return hasTwoVoices ? 'Zwei Stimmen reden durcheinander.' : null;
  }

  /** Was ein einzelner Song gerade abgibt. */
  function describeSong(side) {
    const labels = labelsOf(side);
    const title = `„${songs.find((song) => song.side === side).title}“`;
    if (labels.length === kinds.length) return `${title}, vollständig`;
    if (labels.length === 3 && !labels.includes('Gesang')) return `${title} als Instrumental`;
    if (labels.length === 1 && labels[0] === 'Gesang') return `${title} als Acapella`;
    return `${listOf(labels)} von ${title}`;
  }

  function describeWaiting() {
    const { kind, beat } = state.waiting;
    const left = Math.max(1, Math.ceil(beat - player.beatNow()));
    return `${kinds.find((entry) => entry.kind === kind).label} tauscht in ${left} ${left === 1 ? 'Schlag' : 'Schlägen'}.`;
  }

  function describe() {
    if (performance.now() < notice.until) return notice.text;
    if (wanted) return 'Einen Moment, die Songs werden zerlegt …';
    if (owner === 'ear') return 'Der Hörtest läuft. Der Turm verrät nichts.';
    if (owner === 'recipe') return 'Gerade läuft ein Handgriff weiter unten.';
    if (state.waiting && owner === 'tower') return describeWaiting();
    if (!state.parts.size) return 'Der Turm ist leer.';
    const text = describeConflict() ?? `${songs.filter(({ side }) => labelsOf(side).length).map(({ side }) => describeSong(side)).join(' und ')}.`;
    return state.isLowCut ? `${text.slice(0, -1)}, ohne Tiefen.` : text;
  }

  const countConflicts = () => ['bass', 'vocals'].filter((kind) => stack.count(kind) > 1).length + (state.parts.size > 6 ? 0.4 : 0);

  function show() {
    const isSounding = owner === 'tower';
    const beat = isSounding ? player.beatNow() : 0;
    const { parts, residues, isLowCut } = stack.mix();
    const next = {
      parts, residues, isLowCut, hasB: state.hasB, isSounding, beat, conflicts: countConflicts(),
      waiting: state.waiting?.kind ?? null, target: tour.target, levelOf: (id) => readLevel(id, beat),
    };
    panel.show(next);
    partList.show(next);
    flatTower.show(next, isCalm);
    const text = describe();
    if (element('now').textContent !== text) element('now').textContent = text;
    element('sound').textContent = owner === 'tower' || wanted ? 'Stopp' : 'Anhören';
    view.device?.show(next);
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    if (recipes.isPlaying) recipes.follow();
    if (owner === 'tower') {
      if (state.waiting && player.beatAhead(LOOKAHEAD) >= state.waiting.beat) stack.swap();
      tour.check({ stack, heard: player.beatNow() - changedAt });
    }
    show();
  }

  function refresh() {
    show();
    view.wake();
  }

  element('sound').addEventListener('click', toggleSound);
  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.stemNames, Studio.stemRemarks);
  Studio.setupCourse({ folder: 'Stems' });
  startGoal();
  view.start();
  Studio.renderStems().then((stems) => {
    player = Studio.createStemPlayer(stems);
    readLevel = Studio.createLevelReader(stems);
    const action = wanted;
    wanted = null;
    action?.();
    refresh();
  });
})();
