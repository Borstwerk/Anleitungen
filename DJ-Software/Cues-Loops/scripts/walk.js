/*
 * Der Spaziergang durch den Song: Deck A mit Startplatz, vier Fahnen (Cues), Magnet (Quantize), Loop und Slip.
 * Song B kann nur starten und anhalten. Alle Stellen sind Schläge.
 */
(() => {
  'use strict';

  const { createBooth, checkMix, trackGrid, wrapped } = window.Studio;

  const NAMES = ['a', 'b'];
  const FLAGS = 4;
  const LOOP_SIZES = { min: 1, max: 16 };
  const DEFAULTS = { a: 0, b: 0, flags: {}, loopSize: 4, isQuantized: true, isSlipping: false, low: {} };
  const OFF_GRID = 0.08; // ab hier hört man einen Sprung stolpern
  const STUMBLE_TIME = 1.8; // Sekunden
  const END = trackGrid.totalBeats - 0.05; // knapp vor Schluss anhalten, sonst beginnt der Song von vorn

  function createWalk() {
    const booth = createBooth();
    let places = { a: 0, b: 0 }; // wo die Songs stehen, solange sie nicht laufen
    let flags = {}; // Nummer der Fahne → Schlag
    let cue = null;
    let loopSize = DEFAULTS.loopSize;
    let isQuantized = true;
    let isSlipping = false;
    let isOver = false; // A ist bis zum Ende gelaufen
    let lastJump = null; // { flag, from, isCrooked, time }, ein neuer Loop vergisst ihn
    let rounds = 0; // so oft ist die Schleife schon von vorn losgegangen
    let lastBeat = 0;

    const isRunning = booth.isPlaying;
    const beatOf = (name) => (isRunning(name) ? booth.beatOf(name) : places[name]);
    const deck = () => booth.decks.a;
    const region = () => booth.decks?.a.region ?? null;
    /** Stelle, die gerade berechnet wird. Hörbar ist sie einen Hauch später. */
    const exactBeat = () => (isRunning('a') ? deck().beat(booth.context.currentTime) : places.a);
    const snap = (beat) => (isQuantized ? Math.round(beat) : beat);

    /** Stellt alles für einen Schritt auf. Fehlende Angaben kommen aus `DEFAULTS`. */
    function load(setup) {
      const start = { ...DEFAULTS, ...setup };
      stop();
      booth.reset();
      booth.centerControls();
      NAMES.forEach((name) => booth.setControl(name, 'low', start.low[name] ?? 0));
      places = { a: start.a, b: start.b };
      flags = { ...start.flags };
      ({ loopSize, isQuantized, isSlipping } = start);
      cue = lastJump = null;
      isOver = false;
      rounds = 0;
    }

    /* ---------- Laufen ---------- */

    function start(name) {
      if (name === 'a') {
        isOver = false;
        lastBeat = places.a;
      }
      booth.startDeck(name, places[name], name === 'a');
    }

    /** Hält an und bleibt stehen, wo der Song gerade ist. */
    function stop(names = NAMES) {
      names.filter(isRunning).forEach((name) => {
        places[name] = beatOf(name);
        booth.stopDeck(name);
      });
    }

    /* ---------- Startplatz und Fahnen ---------- */

    /** Im Stand setzt CUE den Startplatz, im Laufen geht es dorthin zurück. */
    function pressCue() {
      if (!isRunning('a')) cue = places.a = snap(places.a);
      else if (cue !== null) {
        stop(['a']);
        places.a = cue;
      }
    }

    function pressFlag(number) {
      if (flags[number] === undefined) flags[number] = snap(exactBeat()) % trackGrid.totalBeats;
      else jumpTo(number);
    }

    /** Mit Magnet bleibt der Abstand zum Schlag erhalten, so läuft der Takt ohne Bruch weiter. */
    function jumpTo(number) {
      const from = exactBeat();
      const target = flags[number];
      const landing = isRunning('a') && isQuantized ? Math.max(0, target + wrapped(from, 1)) : target;
      const isCrooked = isRunning('a') && Math.abs(wrapped(landing - from, 1)) > OFF_GRID;
      lastJump = { flag: number, from, isCrooked, time: performance.now() / 1000 };
      if (isRunning('a')) deck().play(landing);
      else {
        places.a = landing;
        start('a');
      }
      lastBeat = landing;
    }

    /* ---------- Loop ---------- */

    function toggleLoop() {
      if (!isRunning('a')) return;
      rounds = 0;
      if (region()) deck().loop(null);
      else {
        deck().loop(loopSize, isSlipping, snap(exactBeat()));
        lastJump = null;
      }
      lastBeat = exactBeat();
    }

    /** @param {number} factor 2 oder 0,5 */
    function resizeLoop(factor) {
      loopSize = Math.min(Math.max(loopSize * factor, LOOP_SIZES.min), LOOP_SIZES.max);
      if (region()) deck().loop(loopSize, deck().isRolling);
      lastBeat = exactBeat();
    }

    /* ---------- Ablesen ---------- */

    /** In jedem Bild aufrufen: zählt Runden und hält am Ende des Songs an. */
    function update() {
      NAMES.filter(isRunning).forEach((name) => {
        const isLooping = name === 'a' && region();
        if (isLooping || beatOf(name) < END) return;
        stop([name]);
        places[name] = 0;
        if (name === 'a') isOver = true;
      });
      if (!isRunning('a')) return;
      const beat = beatOf('a');
      if (region() && beat < lastBeat - 0.4) rounds++;
      lastBeat = beat;
    }

    function heard() {
      const motion = Object.fromEntries(NAMES.map((name) => [name, { isRunning: isRunning(name), beat: beatOf(name) }]));
      const result = checkMix(booth.scene, motion);
      const hasStumbled = lastJump?.isCrooked && performance.now() / 1000 - lastJump.time < STUMBLE_TIME;
      return hasStumbled && result.mood !== 'wait' ? { ...result, mood: 'stumble' } : result;
    }

    return {
      load, start, stop, pressCue, pressFlag, toggleLoop, resizeLoop, update, heard, isRunning, beatOf,
      prepare: booth.prepare,
      toggleMagnet() { isQuantized = !isQuantized; },
      toggleSlip() { isSlipping = !isSlipping; },
      clearFlags() { flags = {}; },
      get flags() { return flags; },
      get cue() { return cue; },
      get loopSize() { return loopSize; },
      get loop() { return region(); },
      get rounds() { return rounds; },
      get isQuantized() { return isQuantized; },
      get isSlipping() { return isSlipping; },
      get isOver() { return isOver; },
      get lastJump() { return lastJump; },
      /** Wo der Song ohne Loop wäre, wenn Slip an ist, sonst `null`. */
      get ghostBeat() { return booth.decks?.a.slippedBeat ?? null; },
      get context() { return booth.context; },
      get songs() { return booth.songs; },
      /** Summe des Mischpults, auch für andere Klänge der Seite. */
      get output() { return booth.mixer.sum; },
      wake: booth.wake,
    };
  }

  Object.assign(window.Studio, { createWalk, CUE_FLAGS: FLAGS });
})();
