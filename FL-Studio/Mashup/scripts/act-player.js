/* Spielt eine Nummer: 16 Takte in Schleife. Ein Plan entscheidet Schritt für Schritt, was beide Kanäle tun. */
(() => {
  'use strict';

  const { createClock, createDecks, actRules, songGrid } = window.Studio;
  const { TIMES, settingsAt } = actRules;
  const { STEPS_PER_BAR, TEMPO } = songGrid;

  const TOTAL_STEPS = TIMES.total * STEPS_PER_BAR;
  const BOUNDARY = (TIMES.start + TIMES.length / 2) * STEPS_PER_BAR;
  const LATE_STEPS = 8; // zwei Schläge
  const CLASH_SHIFT = 1; // Halbtöne: aus e-Moll wird f-Moll
  const SILENT = 0.002;

  /** Welches Stück wiederholt der Loop-Roll? Zwei Viertel, zwei Achtel, vier Sechzehntel. */
  function rollPiece(beat) {
    if (beat < 8) return 4;
    return beat < 12 ? 2 : 1;
  }

  /** Stelle in Song A. Beim Loop-Roll springt sie immer wieder an den Taktanfang. */
  function placeOfA(settings, step) {
    if (!settings.roll) return step;
    const beat = step % STEPS_PER_BAR;
    return step - beat + (beat % rollPiece(Math.floor(beat)));
  }

  const placeOfB = (step, isLate) => (isLate ? step - LATE_STEPS : step);

  /** Plan für die acht Nummern. @param {() => { act, isClash, isLate }} getScene */
  const createActPlan = (getScene) => ({ step: position, time, duration }, { a, b }, setTempo) => {
    const { act, isClash, isLate } = getScene();
    const step = position % TOTAL_STEPS;
    const settings = settingsAt(act, step / STEPS_PER_BAR);
    setTempo(settings.tempo);
    a.set({ level: settings.aLevel, bass: settings.aBass, thin: settings.aThin, echo: settings.aEcho }, time);
    b.set({ level: settings.bLevel, bass: settings.bBass }, time);
    if (settings.aLevel > SILENT) {
      const maxLength = settings.roll ? rollPiece(step % STEPS_PER_BAR) * duration : undefined;
      a.play({ step: placeOfA(settings, step), time, duration, hasVoice: settings.aVoice > 0, maxLength });
    }
    if (settings.bLevel > SILENT) {
      b.play({ step: placeOfB(step, isLate), time, duration, shift: isClash ? CLASH_SHIFT : 0, hasBand: settings.bBand > 0 });
    }
    if (step === BOUNDARY) b.crash(time);
    return {};
  };

  function createDeckPlayer(context, voices) {
    const decks = createDecks(context, voices);
    let plan = null;
    let offset = 0;
    let tempo = 0;

    function setTempo(value) {
      if (value === tempo) return;
      tempo = value;
      clock.setTempo(value);
      decks.setTempo(value);
    }

    const clock = createClock(context, TEMPO, ({ position, ...moment }) => plan({ step: position + offset, ...moment }, decks, setTempo));

    function stop() {
      clock.stop();
      decks.release();
    }

    return {
      decks, stop,
      /** @param {number} startStep Sechzehntel, bei dem es losgeht */
      play(nextPlan, startStep = 0) {
        stop();
        plan = nextPlan;
        offset = startStep;
        setTempo(TEMPO);
        decks.open();
        clock.start();
      },
      takeDue: () => clock.takeDue().map((due) => ({ ...due, step: due.position + offset })),
      currentStep: () => clock.currentPosition() + offset,
    };
  }

  Object.assign(window.Studio, { createDeckPlayer, createActPlan, actPlaces: { TOTAL_STEPS, placeOfA, placeOfB } });
})();
