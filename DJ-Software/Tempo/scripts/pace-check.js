/* Beobachtet die zwei Läufer: Treten sie gleichzeitig auf, und wie lange schon? */
(() => {
  'use strict';

  const TOGETHER = 0.07; // Schläge, bis hierher klingen zwei Bassdrums wie eine
  const APART = 0.2; // ab hier stolpert es deutlich
  const SLACK = 0.1; // so weit darf es beim Halten kurz abweichen

  function createPaceCheck(pair) {
    let last = performance.now();
    let steadyBeats = 0;
    let apartTime = 0;

    /**
     * In jedem Bild aufrufen.
     * @returns {{ pace: 'still' | 'alone' | 'together' | 'close' | 'apart', phase: number, barPhase: number, steadyBeats: number, apartTime: number }}
     *   `steadyBeats` zählt die Schläge im Gleichschritt, `apartTime` die Sekunden im Stolpern
     */
    function check() {
      const now = performance.now();
      const seconds = Math.min((now - last) / 1000, 0.25);
      last = now;
      const running = ['a', 'b'].filter(pair.isPlaying).length;
      const phase = pair.phase();
      const distance = Math.abs(phase);
      const isPair = running === 2;
      steadyBeats = isPair && distance < SLACK ? steadyBeats + (seconds * pair.tempoOf('a')) / 60 : 0;
      apartTime = isPair && distance > APART ? apartTime + seconds : 0;
      const pace = running < 2 ? ['still', 'alone'][running] : (distance <= TOGETHER ? 'together' : (distance <= APART ? 'close' : 'apart'));
      return { pace, phase, barPhase: pair.barPhase(), steadyBeats, apartTime };
    }

    return { check, reset() { steadyBeats = apartTime = 0; } };
  }

  window.Studio.createPaceCheck = createPaceCheck;
})();
