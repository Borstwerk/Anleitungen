/* Der Fahrplan eines ruhigen Übergangs. Der Autopilot fährt ihn vor, und das Schaubild zeichnet ihn. */
(() => {
  'use strict';

  const START = { a: 56, b: 64 }; // Schlag von A, bei dem die Vorführung beginnt, und bei dem B startet
  const SETUP = { a: START.a, b: 0, fader: { a: 1, b: 0 }, low: { a: 0, b: -1 } };
  const SWAP = 32; // Schläge nach dem Start von B: ein Wagen
  const FADE_IN = [2, 28];
  const FADE_OUT = [36, 60];
  const END = 62;

  const share = (beat, [from, to]) => Math.min(Math.max((beat - from) / (to - from), 0), 1);

  /** Reglerstände, `beat` Schläge nach dem Start von B. */
  function planAt(beat) {
    const hasSwapped = beat >= SWAP;
    return {
      a: { fader: 1 - share(beat, FADE_OUT), low: hasSwapped ? -1 : 0 },
      b: { fader: share(beat, FADE_IN), low: hasSwapped ? 0 : -1 },
    };
  }

  /** Der Plan im Format des Fahrtenschreibers. */
  function planRide() {
    const samples = Array.from({ length: END * 2 + 1 }, (_, index) => {
      const beat = index / 2;
      const plan = planAt(beat);
      const levels = { a: plan.a.fader ** 2, b: plan.b.fader ** 2 };
      return { beat, levels, bass: { a: (1 + plan.a.low) * levels.a, b: (1 + plan.b.low) * levels.b } };
    });
    return { startBeat: START.b, offset: 0, samples, elapsed: END };
  }

  function createDemoDrive(trip) {
    let isRunning = false;
    let isShowing = false; // bleibt bis zum nächsten Neuanfang, damit die Vorführung nicht als eigene Fahrt zählt

    function start() {
      if (!trip.start('a')) return false;
      isRunning = isShowing = true;
      return true;
    }

    /** In jedem Bild aufrufen. */
    function update() {
      if (!isRunning) return;
      const beat = trip.beatOf('a') - START.b;
      if (beat < 0 && !trip.isRunning('b')) return;
      if (!trip.isRunning('b')) trip.start('b');
      const plan = planAt(beat);
      ['a', 'b'].forEach((name) => ['fader', 'low'].forEach((control) => {
        if (trip.scene[name][control] !== plan[name][control]) trip.setControl(name, control, plan[name][control]);
      }));
      if (beat < END) return;
      trip.stop(['a']);
      isRunning = false;
    }

    return {
      setup: SETUP, start, update,
      stop() { isRunning = false; },
      reset() { isRunning = isShowing = false; },
      get isRunning() { return isRunning; },
      get isShowing() { return isShowing; },
    };
  }

  Object.assign(window.Studio, { createDemoDrive, planRide });
})();
