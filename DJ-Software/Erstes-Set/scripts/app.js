/* Verbindet Maschine, Set, Band und Rundgang. */
(() => {
  'use strict';

  const { Studio } = window;
  const { songForm } = Studio;
  const { CHANGES, FIRST_SET, OUTRO, END } = songForm;
  const element = (id) => document.getElementById(id);
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const NOTICE_TIME = 4500;
  const VERDICT_BEATS = 10; // so lange steht das Urteil über einen Wechsel da
  const RED = 0.75; // Hier beginnt auf der Anzeige das rote Feld, siehe machine-parts.js.
  const PEAK_MEMORY = 1100; // Millisekunden, über die der höchste Pegel zählt
  const RUN_UP = 4; // Sekunden vor einem Wechsel auf dem Übungsband
  const LISTENED = 2.5; // Sekunden danach gilt er als gehört
  const TOLERANCE = 0.1;
  const TURNS_PER_SECOND = 0.3;
  const KEY_LABELS = [['rec', 'Aufnahme'], ['music', 'Musik ab'], ['change', 'Wechsel'], ['loop', 'Loop'], ['stop', 'Stopp']];
  const NEEDS_MUSIC = ['change', 'loop'];

  let changeType = 'blend';
  let stepTape = null; // Band, das in diesem Schritt entstanden ist
  let lastTape = null;
  let demo = null; // { tape, heard, near, isFound }
  let peaks = []; // { time, value }
  let shownStep = null;
  let notice = { text: '', until: 0 };

  const store = Studio.createLoopStore();
  const live = Studio.createLiveSet({ store, onChange: () => refresh() });
  const player = Studio.createTapePlayer({ store, getContext: () => live.context, onChange: () => refresh() });

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createMachineDevice({ ...options, handlers: { onKey: press, onLevel: (change) => live.setLevel(live.level + change) } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => live.isPlaying || live.isStarting || live.isRecording || player.isPlaying() || player.isLoading || performance.now() < notice.until,
    onTogglePlay: () => press(isBusy() ? 'stop' : 'music'),
  });
  const tour = Studio.createTour({ steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-erstes-set-v1', findObstacle, onChange: startGoal });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, { nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(), buildControls });
  const flatMachine = Studio.createFlatMachine(element('flat-view'));
  const setList = Studio.createSetList(element('set-list'), (names) => { live.load(names); refresh(); });
  const keys = new Map(Studio.createChips(element('keys'), KEY_LABELS.map(([name, label]) => ({ name, label })), ({ name }) => press(name)).map(({ name, chip }) => [name, chip]));
  const tapePanel = Studio.createTapePanel({
    panel: element('tape'), empty: element('tape-empty'), strip: element('tape-strip'), summary: element('tape-summary'), changes: element('tape-changes'),
    play: element('tape-play'), name: element('tape-name'), save: element('tape-save'), status: element('tape-status'),
  }, {
    play(tape, from) { finish(); live.wake(); player.play(tape, from); },
    stop() { player.stop(); refresh(); },
    recordingOf: player.recordingOf,
  });

  const isBusy = () => live.isPlaying || live.isStarting || live.isRecording || player.isPlaying() || player.isLoading;

  function say(text) {
    notice = { text, until: performance.now() + NOTICE_TIME };
    refresh();
  }

  /* ---------- Tasten ---------- */

  /** Hält alles an. Liegt danach Musik auf dem Band, wird es das neue „Dein Band“. */
  function finish() {
    keepTape(live.stop());
    player.stop();
  }

  function keepTape(tape) {
    if (!tape) return;
    if (!tape.clips.length) { say('Auf diesem Band ist nur Stille.'); return; }
    stepTape = tape;
    lastTape = tape;
    tapePanel.setTape(tape);
  }

  const actions = {
    rec() {
      if (live.isRecording) { say('Das Band läuft schon.'); return; }
      player.stop();
      stepTape = null;
      live.record();
    },
    music() {
      if (live.isRecording && live.isPlaying && !live.isSilent) { say('Die Musik läuft schon. Weiter geht es mit „Wechsel“.'); return; }
      player.stop();
      live.start(tour.step.setup.start);
    },
    change() {
      const answer = live.change(changeType);
      const texts = {
        idle: 'Es läuft noch nichts. Drück „Musik ab“.', busy: 'Der Wechsel ist schon unterwegs.',
        last: 'Das ist der letzte Song. Lass ihn ausklingen und drück „Stopp“.',
        loading: `„${live.songs[live.index + 1]?.title}“ lädt noch.`,
      };
      if (texts[answer]) say(texts[answer]);
    },
    loop() {
      const texts = { idle: 'Im Moment gibt es nichts festzuhalten.', early: 'Noch nicht. Hier fängt der Loop nur das Outro auf.', over: 'Zu spät, der Song ist schon aus.' };
      const answer = live.hold();
      if (texts[answer]) say(texts[answer]);
    },
    stop: finish,
  };

  function press(name) {
    notice.until = 0;
    if (tour.step.setup.isDemo && name === 'music') { finish(); playDemo(0); return; }
    if (tour.step.setup.isDemo && name !== 'stop') { say('Hier hörst du nur zu. „Musik ab“ startet das Übungsband.'); return; }
    actions[name]();
    refresh();
  }

  /* ---------- Übungsband ---------- */

  function playDemo(from) {
    live.wake();
    player.play(demo.tape, from);
  }

  function jumpTo(index) {
    demo.near = index;
    playDemo(demo.tape.changes[index].time - RUN_UP);
  }

  function markFault() {
    if (demo.near === null) { say('Spring erst zu einem Wechsel.'); return; }
    demo.isFound = !demo.tape.changes[demo.near].isClean;
    if (!demo.isFound) say(`Wechsel ${demo.near + 1} ist in Ordnung. Achte auf den Takt.`);
    refresh();
  }

  function followDemo() {
    const near = demo.tape.changes.findLastIndex(({ time }) => player.position >= time - RUN_UP - TOLERANCE);
    if (near < 0) return;
    demo.near = near;
    if (player.position > demo.tape.changes[near].time + LISTENED) demo.heard.add(near);
  }

  /* ---------- Rundgang ---------- */

  function startGoal() {
    if (tour.step === shownStep) { refresh(); return; }
    shownStep = tour.step;
    const { setup } = shownStep;
    demo = setup.isDemo ? { tape: Studio.createDemoTape(), heard: new Set(), near: null, isFound: false } : null;
    finish();
    changeType = 'blend';
    stepTape = null;
    peaks = [];
    notice.until = 0;
    live.load(setup.songs ?? FIRST_SET);
    live.setLevel(setup.level);
  }

  const hasCleanStart = () => live.isRecording && live.readTape().clips.every(({ start }) => start > 0);

  /** Was erst in Ordnung kommen muss, bevor das Ziel wieder zählt. */
  function findObstacle(step, goal) {
    if (goal.point === 'rec' && live.isPlaying && !hasCleanStart()) return { text: 'Jetzt fehlt dem Band der Anfang. Drück „Stopp“ und beginne mit „Aufnahme“.', point: 'stop' };
    if (goal.needsTape && !live.isRecording && step.goals.indexOf(goal) > 0) return { text: 'Das Band steht. Noch einmal: erst „Aufnahme“, dann „Musik ab“.', point: 'rec' };
    if (!goal.retry || !live.isPlaying) return null;
    if (live.isSilent) return { text: `Stille. Das passiert jedem einmal. ${goal.retry}`, point: 'music' };
    const verdict = live.lastChange;
    return goal.expects && verdict && verdict.name !== goal.expects ? { text: `${verdict.text} ${goal.retry}`, point: 'music' } : null;
  }

  /** @returns {() => void} */
  function buildControls({ controls }, container) {
    const updates = [];
    if (controls.includes('changes')) {
      const chips = Studio.createChips(container, Object.entries(CHANGES).map(([name, { label }]) => ({ name, label })), ({ name }) => { changeType = name; refresh(); });
      updates.push(() => chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === changeType))));
    }
    if (controls.includes('level')) {
      const row = document.createElement('label');
      row.className = 'slider';
      row.innerHTML = '<span>Pegel</span><input type="range" min="0" max="100">';
      const slider = row.lastElementChild;
      slider.addEventListener('input', () => live.setLevel(slider.value / 100));
      container.append(row);
      updates.push(() => { slider.value = Math.round(live.level * 100); });
    }
    if (controls.includes('jumps')) {
      const chips = Studio.createChips(container, demo.tape.changes.map((_, index) => ({ label: `Wechsel ${index + 1}`, index })), ({ index }) => jumpTo(index));
      Studio.createChips(container, [{ label: 'Hier hakt es' }], markFault);
      updates.push(() => chips.forEach(({ chip, index }) => {
        chip.setAttribute('aria-pressed', String(player.isPlaying() && index === demo.near));
        chip.classList.toggle('is-heard', demo.heard.has(index));
      }));
    }
    return () => updates.forEach((update) => update());
  }

  /* ---------- Anzeige ---------- */

  function describe() {
    if (performance.now() < notice.until) return notice.text;
    if (live.isStarting || player.isLoading) return 'Einen Moment, die Musik wird berechnet …';
    if (player.isPlaying()) return demo && player.isPlaying(demo.tape) ? 'Das Übungsband läuft.' : 'Dein Band läuft.';
    if (!live.isPlaying) return live.isRecording ? 'Das Band läuft. Noch ist es still.' : 'Alles steht.';
    if (live.isSilent) return live.index === live.songs.length - 1 ? 'Der letzte Song ist aus.' : 'Stille.';
    const { title } = live.songs[live.index];
    if (live.isWaiting) return `Gleich kommt „${live.songs[live.index + 1].title}“.`;
    if (live.isHeld) return live.isNextReady ? 'Das Outro läuft im Kreis. Du hast Zeit.' : `Das Outro läuft im Kreis. „${live.songs[live.index + 1].title}“ lädt noch.`;
    if (live.lastChange && live.heardBeats < VERDICT_BEATS) return live.lastChange.text;
    return `„${title}“ läuft.`;
  }

  /** Wie viele Schläge noch bleiben und wofür. */
  function countDown() {
    if (!live.isPlaying || live.isSilent) return null;
    const beat = live.beat();
    if (live.isWaiting) return [live.wait, 'bis zum Wechsel'];
    if (live.isHeld) return null;
    return beat < OUTRO ? [OUTRO - beat, 'bis zum Outro'] : [END - beat, 'bis zur Stille'];
  }

  function showCount() {
    const count = countDown();
    element('count').textContent = count ? `Noch ${Math.max(1, Math.ceil(count[0]))} ${Math.ceil(count[0]) <= 1 ? 'Schlag' : 'Schläge'} ${count[1]}` : '';
  }

  function readPeak() {
    const now = performance.now();
    const value = player.isPlaying() ? player.peak() : live.peak();
    peaks = [...peaks.filter(({ time }) => now - time < PEAK_MEMORY), { time: now, value }];
    return value;
  }

  const highestPeak = () => peaks.reduce((highest, { value }) => Math.max(highest, value), 0);

  /** Was gerade auf den Spulen liegt: das laufende Band, das Übungsband oder das letzte eigene. */
  function readReels() {
    if (live.isRecording) { const tape = live.readTape(); return Studio.fillReels(tape, tape.length); }
    if (demo) return Studio.fillReels(demo.tape, player.isPlaying(demo.tape) ? player.position : 0);
    if (!lastTape) return Studio.fillReels(null, 0);
    return Studio.fillReels(lastTape, player.isPlaying(lastTape) ? player.position : lastTape.length);
  }

  function litKeys() {
    const lit = new Set();
    if (live.isRecording) lit.add('rec');
    if (live.isPlaying || player.isPlaying()) lit.add('music');
    if (live.isWaiting) lit.add('change');
    if (live.isHeld) lit.add('loop');
    return lit;
  }

  /** Die Taste, die als Nächstes dran ist. */
  function targetOf() {
    if (NEEDS_MUSIC.includes(tour.target) && !live.isPlaying) return 'music';
    if (tour.target === 'rec' && live.isRecording) return 'music';
    return tour.target;
  }

  function show(value = 0) {
    const isTurning = live.isRecording || player.isPlaying();
    const lit = litKeys();
    const next = {
      ...readReels(), motion: isTurning ? 'play' : 'idle', needle: Math.min(1, value * RED), level: live.level, lit, target: targetOf(),
      isRecording: live.isRecording, isShocked: live.isSilent, turn: isTurning && !isCalm ? (performance.now() / 1000) * TURNS_PER_SECOND % 1 : 0,
    };
    panel.show(next);
    flatMachine.show(next);
    view.device?.show(next);
    setList.show({ songs: live.songs, hasChoice: Boolean(tour.step.setup.hasChoice), index: live.index, beat: live.beat(), isHeld: live.isHeld, isWaiting: live.isWaiting });
    tapePanel.show({ isPlaying: player.isPlaying(tapePanel.tape), isLoading: player.isLoading && !demo, position: player.position });
    keys.forEach((chip, name) => {
      if (name !== 'stop' && name !== 'change') chip.setAttribute('aria-pressed', String(lit.has(name)));
      chip.classList.toggle('is-wanted', name === next.target);
    });
    showCount();
    const text = describe();
    if (element('now').textContent !== text) element('now').textContent = text;
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    keepTape(live.follow());
    const value = readPeak();
    if (live.isSilent && tour.step.setup.repeats) live.start(tour.step.setup.start);
    if (demo && player.isPlaying(demo.tape)) followDemo();
    tour.check({ live, demo, tape: stepTape, peak: highestPeak() });
    show(value);
  }

  function refresh() {
    show();
    view.wake();
  }

  Studio.createPacking({
    length: element('set-length'), turn: element('song-length'), lengthOut: element('set-length-out'), turnOut: element('song-length-out'),
    crate: element('crate'), result: element('packing-result'),
  });
  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.recordNames, Studio.recordRemarks);
  Studio.setupCourse({ folder: 'Erstes-Set' });
  startGoal();
  view.start();
  // Zweizeilige Knöpfe nehmen der Maschine Platz weg, ohne dass die Bühne ihre Größe ändert.
  new ResizeObserver(() => { view.device?.frame(); view.wake(); }).observe(element('device-slot'));
})();
