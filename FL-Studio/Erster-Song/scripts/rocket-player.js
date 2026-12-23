/*
 * Spielt entweder den ganzen Song nach Flugplan oder vier Takte in Schleife.
 * Was gerade gilt, fragt der Spieler vor jedem Schritt neu ab.
 */
(() => {
  'use strict';

  const { createSynth, createClock, blueprints, flightPlan } = window.Studio;
  const { planStep, STEPS_PER_BAR, LOOP_STEPS } = blueprints;
  const { sectionAt, activeTracks, TOTAL_BARS } = flightPlan;

  const RATE = 44100;
  const CLICK = { voice: 'rim', trim: 0.7, first: 1, other: 0.5 };
  const LOUD = 1.5; // Schritt 9: gegen den Limiter gefahren
  const MUFFLED = 3800; // Hertz, Lo-Fi klingt wie von einer alten Kassette

  /**
   * @param {() => { style, plan, parts: Set<string> | null, hasClick, isMixed, isLoud }} getScene
   *   ohne `parts` spielt der ganze Song nach Plan
   * @param {() => void} onEnd nach dem letzten Takt des Songs
   */
  function createRocketPlayer(getScene, onEnd) {
    const context = new AudioContext({ sampleRate: RATE });
    const synth = createSynth(context);
    synth.setDucking(false);
    let start = 0; // Schritt, bei dem die Wiedergabe begann

    const clock = createClock(context, getScene().style.tempo, ({ position, time, duration }) => {
      const { style, plan, parts, hasClick, isLoud } = getScene();
      const place = parts ? position % LOOP_STEPS : start + position;
      const bar = place / STEPS_PER_BAR;
      if (!parts && bar >= TOTAL_BARS) return { place, isEnd: true, sounds: [] };
      const playing = parts ?? new Set(activeTracks(plan, sectionAt(bar)));
      const sounds = planStep(style, playing, place % LOOP_STEPS);
      sounds.forEach(({ voice, trim, velocity, notes, length }) => synth.play(voice, {
        time, velocity, notes, trim: isLoud ? trim * LOUD : trim, duration: length * duration,
      }));
      if (hasClick && place % 4 === 0) {
        synth.play(CLICK.voice, { time, trim: CLICK.trim, velocity: place % STEPS_PER_BAR ? CLICK.other : CLICK.first });
      }
      return { place, sounds };
    });

    function stop() {
      clock.stop();
      synth.release();
    }

    return {
      /** Überträgt Tempo und Klang der aktuellen Szene. */
      apply() {
        const { style, isMixed } = getScene();
        clock.setTempo(style.tempo);
        synth.setTempo(style.tempo);
        synth.setMastered(isMixed);
        synth.muffle(isMixed && style.isMuffled ? MUFFLED : undefined);
      },
      play(fromBar = 0) {
        context.resume();
        stop();
        start = fromBar * STEPS_PER_BAR;
        clock.start();
      },
      stop,
      /** Hörbare Stelle im Song in Takten. */
      currentBar: () => (start + clock.currentPosition()) / STEPS_PER_BAR,
      takeDue() {
        const due = clock.takeDue();
        if (due.some(({ isEnd }) => isEnd)) onEnd();
        return due.filter(({ isEnd }) => !isEnd);
      },
    };
  }

  window.Studio.createRocketPlayer = createRocketPlayer;
})();
