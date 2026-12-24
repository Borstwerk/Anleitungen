/*
 * Vier Übergänge zum Zuschauen. Jeder besteht nur aus Reglerkurven und Tastendrücken, gemessen in Schlägen ab dem Start.
 * `hints` beschriftet die Spur „Effekt“ auf dem Fahrplan: [von, bis, Text]. `endA` nennt den Schlag, ab dem A steht.
 */
(() => {
  'use strict';

  const { valueAt } = window.Studio;

  const TOTAL = 72; // Schläge
  const ONE = 48; // hier wechselt der Song
  const A_START = 80; // vier Takte vor dem Schlussteil von „Nachtbus“
  const NEUTRAL = { fader: 1, low: 0, mid: 0, high: 0, filter: 0 };

  /** `curves`: Regler → [Schlag, Wert], dazwischen gerade Linien. `keys`: [Schlag, Deck, Effekt, Optionen]. */
  const transitions = [
    {
      name: 'bass', label: 'Bass tauschen',
      story: 'B kommt ohne Tiefen dazu. Auf der Eins wechselt der Bass.',
      startB: { at: 16, beat: 0 },
      curves: {
        'b.fader': [[16, 0], [30, 1]], 'b.low': [[0, -1], [48, -1], [49, 0]],
        'a.low': [[48, 0], [49, -1]], 'a.high': [[48, 0], [62, -0.8]], 'a.fader': [[50, 1], [64, 0]],
      },
      keys: [],
      hints: [],
    },
    {
      name: 'echo', label: 'Echo-Ausstieg',
      story: 'A verschwindet auf der Eins, nur sein Echo klingt über B aus.',
      startB: { at: 48, beat: 32 },
      curves: { 'a.fader': [[48, 1], [48.2, 0]] },
      keys: [[44, 'a', 'echo', { isOn: true, amount: 0.75, beats: 0.75 }], [48.5, 'a', 'echo', { isOn: false }]],
      hints: [[44, 48.5, 'Echo']],
    },
    {
      name: 'filter', label: 'Filterfahrt',
      story: 'A wird immer dünner, B taucht aus der Tiefe auf.',
      startB: { at: 16, beat: 0 },
      curves: {
        'a.filter': [[16, 0], [48, 0.85]], 'a.low': [[16, 0], [24, -0.5], [32, -1]], 'b.low': [[16, -1], [24, -1], [32, 0]], 'a.fader': [[44, 1], [56, 0]],
        'b.filter': [[16, -0.95], [32, -0.6], [48, 0]], 'b.fader': [[16, 0], [20, 0.9], [48, 1]],
      },
      keys: [[24, 'a', 'phaser', { isOn: true, amount: 0.8, beats: 1 }], [56, 'a', 'phaser', { isOn: false }]],
      hints: [[16, 24, 'Filter'], [24, 56, 'Filter und Phaser']],
    },
    {
      name: 'spin', label: 'Roll und Rückspulen',
      story: 'A stottert schneller und schneller, dann reißt die Platte zurück.',
      startB: { at: 48, beat: 32 },
      endA: 50,
      curves: { 'a.low': [[47.9, 0], [48, -1]] }, // sonst dröhnen beim Rückspulen beide Bässe
      keys: [
        [40, 'a', 'roll', { isOn: true, beats: 1 }], [44, 'a', 'roll', { isOn: true, beats: 0.5 }],
        [46, 'a', 'roll', { isOn: true, beats: 0.25 }], [48, 'a', 'backspin', {}],
      ],
      hints: [[40, 48, 'Roll'], [48, 52, 'Zurück']],
    },
  ];

  /** Stand eines Reglers wie 'a.fader' zu einem Schlag, ohne Kurve die Grundstellung. */
  function controlAt({ curves }, path, beat) {
    return curves[path] ? valueAt(curves[path], beat) : NEUTRAL[path.split('.')[1]];
  }

  /**
   * @param {{ now: () => number, tempo: number, onStart, onStartB, onValue, onKey, onEnd }} desk
   *   `now` ist die Zeit in Sekunden, `onValue(deck, Regler, Wert)` stellt einen Regler
   */
  function createAutopilot({ now, tempo, onStart, onStartB, onValue, onKey, onEnd }) {
    let running = null; // { transition, startTime, keys, hasB }

    const beatNow = () => ((now() - running.startTime) * tempo) / 60;

    function start(transition) {
      running = { transition, startTime: now(), keys: [...transition.keys], hasB: false };
      ['a', 'b'].forEach((deck) => Object.entries(NEUTRAL).forEach(([control, value]) => onValue(deck, control, value)));
      moveControls(0);
      onStart(A_START);
    }

    function moveControls(beat) {
      Object.keys(running.transition.curves).forEach((path) => {
        const [deck, control] = path.split('.');
        onValue(deck, control, controlAt(running.transition, path, beat));
      });
    }

    /** In jedem Bild aufrufen. */
    function follow() {
      if (!running) return;
      const beat = beatNow();
      const { transition: { startB }, keys } = running;
      if (!running.hasB && beat >= startB.at) {
        running.hasB = true;
        // Etwas verspätet, aber genau an der Stelle, an der B jetzt wäre.
        onStartB(startB.beat + beat - startB.at);
      }
      while (keys.length && beat >= keys[0][0]) {
        const [, deck, effect, options] = keys.shift();
        onKey(deck, effect, options);
      }
      moveControls(beat);
      if (beat >= TOTAL) {
        running = null;
        onEnd();
      }
    }

    return {
      start, follow,
      stop() { running = null; },
      get current() { return running?.transition ?? null; },
      /** Fortschritt von 0 bis 1. */
      get progress() { return running ? Math.min(1, beatNow() / TOTAL) : 0; },
    };
  }

  Object.assign(window.Studio, { transitions, controlAt, createAutopilot, TRANSITION: { total: TOTAL, one: ONE } });
})();
