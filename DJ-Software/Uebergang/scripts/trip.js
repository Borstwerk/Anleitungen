/*
 * Die Fahrt: zwei Songs auf dem Pult, gelesen als Züge. Ein Wagen ist ein Teil des Songs und acht Takte lang.
 * A und B laufen immer im Sync. Offen ist nur, wann B startet, wie laut jeder ist und wer den Bass hat.
 */
(() => {
  'use strict';

  const { createBooth, checkMix, trackGrid, wrapped, PART_NAMES, PART_BEATS } = window.Studio;

  const NAMES = ['a', 'b'];
  const OUT = -0.9; // so weit links ist der Bass weg
  const IN = -0.2;
  const EARS = { level: 0.6, room: 0.16, glide: 0.03 }; // beim Vorhören wird der Raum leiser

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function createTrip() {
    const booth = createBooth();
    let starts = { a: 0, b: 0 };
    let ears = null; // Kopfhörerweg, entsteht mit dem Ton
    let roomLevel = 1;
    let isListening = false;
    let swap = null; // Schläge zwischen dem letzten Basstausch und dem nächsten Wagenanfang

    const isRunning = booth.isPlaying;
    const beatOf = (name) => (isRunning(name) ? booth.beatOf(name) : starts[name]);
    const { scene } = booth;

    /**
     * Stellt beide Züge an ihren Platz, alles steht still.
     * @param {{ a?: number, b?: number, fader?: object, low?: object }} setup Startschläge und Regler
     */
    function load({ a = 0, b = 0, fader = {}, low = {} }) {
      stop();
      booth.reset();
      booth.centerControls();
      starts = { a, b };
      NAMES.forEach((name) => {
        booth.setControl(name, 'fader', fader[name] ?? 1);
        booth.setControl(name, 'low', low[name] ?? 0);
      });
      swap = null;
      listenIn(false);
    }

    /* ---------- Fahren ---------- */

    /** @returns {boolean} ob die Songs schon berechnet sind */
    const start = (name) => booth.startDeck(name, starts[name]);
    const startBoth = () => start('a') && start('b');
    const stop = (names = NAMES) => names.forEach(booth.stopDeck);

    /* ---------- Regler ---------- */

    const hasSwapped = () => scene.a.low < OUT && scene.b.low > IN;

    function setControl(name, control, value) {
      const before = hasSwapped();
      booth.setControl(name, control, value);
      if (hasSwapped() !== before) swap = before ? null : toEdge();
    }

    /** Gibt den Bass an den anderen Song weiter. */
    function swapBass() {
      const next = hasSwapped() ? 'a' : 'b';
      setControl(next === 'a' ? 'b' : 'a', 'low', -1);
      setControl(next, 'low', 0);
    }

    /** Vorhören: B ist im Kopfhörer zu hören, egal wie leise er für die Gäste ist. */
    function listenIn(isOn) {
      isListening = isOn;
      if (!ears && !isOn) return; // ohne Not keinen Ton aufwecken
      if (!booth.wake()) return;
      const { context, mixer } = booth;
      if (!ears) {
        ears = context.createGain();
        ears.gain.value = 0;
        mixer.b.input.connect(ears).connect(context.destination);
        roomLevel = mixer.sum.gain.value;
      }
      ears.gain.setTargetAtTime(isOn ? EARS.level : 0, context.currentTime, EARS.glide);
      mixer.sum.gain.setTargetAtTime(roomLevel * (isOn ? EARS.room : 1), context.currentTime, EARS.glide);
    }

    /* ---------- Ablesen ---------- */

    const toEdge = () => wrapped(beatOf('a'), PART_BEATS);

    function heard() {
      const motion = Object.fromEntries(NAMES.map((name) => [name, { isRunning: isRunning(name), beat: beatOf(name) }]));
      return checkMix(scene, motion);
    }

    return {
      load, start, startBoth, stop, setControl, swapBass, listenIn, isRunning, beatOf, toEdge, heard,
      scene,
      async prepare() {
        await booth.prepare();
        if (isListening) listenIn(true); // der Kopfhörer saß schon, bevor es etwas zu hören gab
      },
      /** Nummer des Teils, 0 bis 3. */
      partOf: (name) => Math.floor(beatOf(name) / PART_BEATS) % PART_NAMES.length,
      barOf: (name) => Math.floor((beatOf(name) % PART_BEATS) / trackGrid.BEATS_PER_BAR) + 1,
      /** Um so viele Schläge beginnen die Teile von B zu früh oder zu spät, -16 bis 16. */
      partOffset: () => wrapped(beatOf('b') - beatOf('a'), PART_BEATS),
      /** Wie viel Bass jeder hat, 0 bis 1. */
      airOf: (name) => clamp(1 + Math.min(scene[name].low, 0), 0, 1),
      get swap() { return swap; },
      get isListening() { return isListening; },
    };
  }

  window.Studio.createTrip = createTrip;
})();
