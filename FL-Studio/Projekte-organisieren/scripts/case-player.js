/* Spielt den Song in Schleife. Bei jedem Schritt entscheidet die Seite neu, welche Gepäckstücke zu hören sind. */
(() => {
  'use strict';

  const { createSynth, createClock, luggage } = window.Studio;
  const { planStep, LOOP_STEPS, TEMPO } = luggage;

  const RATE = 44100;
  const WHEELS = { every: 2, voice: 'rim', trim: 0.3, velocity: 0.6 }; // Rollgeräusch unterwegs

  /** @param {() => { alive: Set<string>, isTravelling: boolean }} getScene */
  function createCasePlayer(getScene) {
    const context = new AudioContext({ sampleRate: RATE });
    const synth = createSynth(context);
    synth.setMastered(true);
    synth.setDucking(false);
    synth.setTempo(TEMPO);

    const clock = createClock(context, TEMPO, ({ position, time, duration }) => {
      const { alive, isTravelling } = getScene();
      const place = position % LOOP_STEPS;
      if (isTravelling) {
        if (place % WHEELS.every === 0) synth.play(WHEELS.voice, { time, trim: WHEELS.trim, velocity: WHEELS.velocity });
        return { place, sounds: [] };
      }
      const sounds = planStep(place).filter(({ item }) => alive.has(item));
      sounds.forEach(({ voice, trim, velocity, notes, length }) => synth.play(voice, { time, trim, velocity, notes, duration: length * duration }));
      return { place, sounds };
    });

    return {
      clock,
      play() {
        context.resume();
        clock.start();
      },
      stop() {
        clock.stop();
        synth.release();
      },
      hush: synth.release,
    };
  }

  window.Studio.createCasePlayer = createCasePlayer;
})();
