/* Verbindet Bühne, Rundgang, Wegweiser, Hörtest und Namensliste. */
(() => {
  'use strict';

  const { Studio } = window;
  const element = (id) => document.getElementById(id);
  const wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });
  const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

  const CENTERED = { fader: 1, low: 0, mid: 0, high: 0, filter: 0 };
  const SCRATCH = [[-3, 220], [3, 260], [-3, 180], [3, 180]]; // Tempo und Dauer in Millisekunden

  const { tourSteps: steps } = Studio;
  const DECKS = ['a', 'b'];

  let known = { device: null, parts: '', signs: null }; // was das Pult zuletzt gezeigt hat

  const stage = Studio.createDeskStage({
    onTouch: () => earTest.stop(),
    onTogglePlay: () => stage.byHand(() => (DECKS.some(stage.booth.isRunning) ? stage.stopAll() : stage.toggleDeck('a'))),
    onFrame: (heard) => { if (!earTest.isRunning && !guide.isOpen) tour.check({ booth, heard }); },
    onRender: showTour,
    shownScene: () => (earTest.isSecret ? { ...stage.booth.scene, a: { ...stage.booth.scene.a, ...CENTERED } } : stage.booth.scene),
    guestList: () => ({ guests: guestCount() }),
    wording: describeMix,
  });
  const { booth } = stage;

  const tour = Studio.createTour({
    steps, freePlay: Studio.freePlay, storageKey: 'dj-rundgang-v1',
    findObstacle: findSilentDeck,
    // „Mitte“ trifft von Hand niemand genau, also rastet der Regler ein.
    onGoal: ({ rest = [] }) => rest.forEach(({ deck, control }) => booth.setControl(deck, control, 0)),
    onChange: () => showTour(),
  });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, {
    nextLabel: 'Nächstes Teil',
    onStep: (index) => stage.byHand(() => {
      booth.centerControls();
      tour.go(index);
    }),
    onNext: stage.render,
    buildControls: Studio.createStepControls(booth, {
      onKey: (deck, key) => stage.byHand(() => stage.pressKey(deck, key)),
      onControl: (deck, control, value) => stage.byHand(() => booth.setControl(deck, control, value)),
      onScratch: scratch,
    }),
  });
  /** Alle Stationen, die ein Teil am Pult haben. Station 1 ist das Pult selbst. */
  const signedStations = Studio.course.stations.map((station, index) => ({ ...station, number: index + 1 })).filter(({ desk }) => desk);
  const guide = Studio.createGuide({
    steps: element('guide-steps'), title: element('guide-title'), text: element('guide-text'), open: element('guide-open'), close: element('guide-close'),
  }, signedStations, () => stage.render());
  const earTest = Studio.createEarTest({
    start: element('ear-start'), sides: document.querySelectorAll('[name=side]'), answers: element('ear-answers'), result: element('ear-result'),
  }, { startTheme: booth.playTheme, whenReady: stage.whenReady, render: stage.render }, Studio.earTasks, ({ control, value }, isOn) => booth.setControl('a', control, isOn ? value : 0));
  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.partNames, Studio.partRemarks);

  /** Ein Ziel, das man hören soll, braucht laufende Decks. */
  function findSilentDeck(step, goal) {
    const deck = (goal.needs ?? step.needs).find((name) => !booth.isRunning(name));
    return deck ? { text: `Starte Deck ${deck.toUpperCase()}, damit du etwas hörst.`, point: `${deck}.play` } : null;
  }

  /** Teile auf dem Pult. `null` heißt alle. */
  const shownParts = () => (tour.index < 0 || guide.isOpen ? null : steps.slice(0, tour.index + 1).flatMap(({ parts }) => parts));
  const stepNumberOf = (part) => String(steps.findIndex((step) => step.parts.includes(part)) + 1);
  /** Gäste kommen erst, wenn der Schritt geschafft ist. */
  const guestCount = () => (guide.isOpen ? Studio.freePlay.guests : tour.isComplete || tour.index < 0 ? tour.step.guests : (steps[tour.index - 1]?.guests ?? 0));

  /** Scratchen ohne Maus: Die Platte läuft kurz rückwärts und wieder vor. */
  async function scratch(deck) {
    if (!booth.isPlaying(deck)) return;
    booth.decks[deck].hold();
    for (const [rate, time] of SCRATCH) {
      booth.decks[deck].scratch(rate);
      await wait(time);
      await nextFrame(); // sonst entgeht dem Rundgang ein Zug, wenn der Browser gerade hakt
    }
    booth.letGo(deck);
    stage.render();
  }

  /** Bei leerem Club passen die üblichen Ansagen nicht. */
  function describeMix({ mood, text }) {
    if (mood === 'wait' && !guestCount()) return 'Stille. Es ist noch niemand da.';
    return guestCount() === 1 ? text.replace('Die Leute tanzen.', 'Der erste Gast tanzt.') : text;
  }

  /** Sagt, dass fehlende Teile Absicht sind. Im letzten Schritt ist das Pult komplett. */
  function showBuildNote() {
    const isGrowing = !guide.isOpen && tour.index >= 0 && tour.index < steps.length - 1;
    element('build-note').hidden = !isGrowing;
    if (isGrowing) element('build-count').textContent = `Aufbau: ${tour.index + 1} von ${steps.length}.`;
  }

  function createSigns(device) {
    const signs = Studio.createSigns({
      stations: signedStations, placeOf: device.placeOf, onPick: guide.open,
      isCalm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    device.addSigns(signs);
    return signs;
  }

  /** Die Adresse nennt eine Station, wenn jemand von dort kommt: `#Tempo`. */
  function openFromAddress() {
    const folder = window.location.hash.slice(1);
    if (guide.has(folder)) guide.open(folder);
  }

  function showTour() {
    element('tour').hidden = guide.isOpen;
    element('guide').hidden = !guide.isOpen;
    element('step-controls').hidden = guide.isOpen;
    showBuildNote();
    panel.show({ a: booth.litKeys('a'), b: booth.litKeys('b') });
    const { device } = stage;
    if (!device) return;
    const signs = device === known.device ? known.signs : createSigns(device);
    signs.choose(guide.folder);
    const parts = shownParts();
    if (device !== known.device || String(parts) !== known.parts) device.showParts(parts, stepNumberOf);
    known = { device, parts: String(parts), signs };
    device.showSigns(guide.isOpen);
    device.pointAt(earTest.isRunning || guide.isOpen ? null : tour.target);
  }

  element('guide-show').addEventListener('click', () => {
    guide.open();
    element('guide-title').focus({ preventScroll: true });
  });
  element('guide-close').addEventListener('click', () => element('step-title').focus({ preventScroll: true }));
  window.addEventListener('hashchange', openFromAddress);

  Studio.setupCourse({ folder: 'Pult' });
  openFromAddress();
  stage.start();
})();
