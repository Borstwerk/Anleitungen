/*
 * Taktgeber: plant Schritte ein Stück im Voraus auf der genauen Uhr des Audiosystems
 * und merkt sich, wann die Anzeige welchen Schritt zeigen soll.
 */
(() => {
  'use strict';

  const TICK_MS = 25;
  const LOOKAHEAD = 0.15;
  const LOOKAHEAD_HIDDEN = 1.6; // Hintergrund-Tabs drosseln Timer auf etwa einen Aufruf pro Sekunde.
  const START_DELAY = 0.08;
  const STEPS_PER_BEAT = 4;

  /**
   * @param {BaseAudioContext} context
   * @param {number} startTempo Schläge pro Minute
   * @param {(step: { position, time, duration }) => object} planStep plant die Töne eines Schritts
   *   und gibt zurück, was die Anzeige dazu wissen muss
   */
  function createClock(context, startTempo, planStep) {
    let tempo = startTempo;
    let timer = null;
    let nextTime = 0;
    let position = 0;
    let upcoming = [];
    let current = null;

    /** Plant alles, was bis zum angegebenen Zeitpunkt fällig wird. */
    function scheduleUntil(limit) {
      while (nextTime < limit) {
        const step = { position, time: nextTime, duration: 60 / tempo / STEPS_PER_BEAT };
        upcoming.push({ ...step, ...planStep(step) });
        nextTime += step.duration;
        position += 1;
      }
    }

    function tick() {
      // Nach einer Drosselung nicht Versäumtes nachholen, sondern ab jetzt weiterspielen.
      nextTime = Math.max(nextTime, context.currentTime);
      scheduleUntil(context.currentTime + (document.hidden ? LOOKAHEAD_HIDDEN : LOOKAHEAD));
    }

    function start() {
      if (timer) return;
      position = 0;
      nextTime = context.currentTime + START_DELAY;
      tick();
      timer = setInterval(tick, TICK_MS);
    }

    function stop() {
      clearInterval(timer);
      timer = null;
      upcoming = [];
      current = null;
    }

    const audibleTime = () => context.currentTime - (context.outputLatency ?? 0);

    /** Liefert die Schritte, die inzwischen hörbar sind, jeden genau einmal. */
    function takeDue() {
      const now = audibleTime();
      const due = upcoming.filter((step) => step.time <= now);
      upcoming = upcoming.filter((step) => step.time > now);
      current = due.at(-1) ?? current;
      return due;
    }

    /** Hörbare Stelle in Schritten seit dem Start, mit Nachkommastellen für fließende Bewegung. */
    function currentPosition() {
      if (!current) return 0;
      return current.position + Math.min((audibleTime() - current.time) / current.duration, 1);
    }

    return {
      start, stop, takeDue, currentPosition, scheduleUntil,
      setTempo: (value) => { tempo = value; },
      isPlaying: () => timer !== null,
    };
  }

  window.Studio.createClock = createClock;
})();
