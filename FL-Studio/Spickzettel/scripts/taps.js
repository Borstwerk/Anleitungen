/* Klang der Schritte und ihr Zeitplan, den auch der Tänzer benutzt. */
(() => {
  'use strict';

  const TIMES = { step: 0.12, flight: 0.2 }; // Sekunden zwischen zwei Schritten und in der Luft
  const FOOT = [{ voice: 'rim', trim: 1 }, { voice: 'rim', trim: 0.8 }, { voice: 'congaHigh', trim: 1.2 }];
  const FINISH = { good: [79, 84, 88], bad: [48, 47] }; // Notennummern
  const FINISH_GAP = 0.09;

  function createTaps() {
    let context = null;
    let synth = null;

    /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Klang beim ersten Schritt. */
    function wake() {
      context ??= new AudioContext();
      synth ??= window.Studio.createSynth(context);
      context.resume();
      return context.currentTime;
    }

    return {
      /**
       * @param {number} count Schritte nacheinander
       * @param {{ first?: number, finish?: 'good' | 'bad' | null }} options `first` zählt Füße mit, die schon stehen
       */
      play(count, { first = 0, finish = null } = {}) {
        const start = wake() + TIMES.flight;
        for (let index = 0; index < count; index++) {
          const { voice, trim } = FOOT[(first + index) % FOOT.length];
          synth.play(voice, { time: start + index * TIMES.step, velocity: 0.8, trim });
        }
        if (!finish) return;
        const end = start + count * TIMES.step;
        FINISH[finish].forEach((note, index) => synth.play(finish === 'good' ? 'bell' : 'bass', { time: end + index * FINISH_GAP, notes: [note], duration: 0.16, velocity: 0.7 }));
      },
    };
  }

  Object.assign(window.Studio, { createTaps, tapTimes: TIMES });
})();
