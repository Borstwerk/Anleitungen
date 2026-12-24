/*
 * Ein Song vor dem Spiegel: Deck A mit allen Effekten, dazu Song B, der nur starten und anhalten kann.
 * Damit es immer etwas zu hören gibt, kreisen beide Songs im Höhepunkt, sobald sie dort sind. Um den Bass kümmert sich
 * die Seite selbst: Er gehört A, solange A zu hören ist.
 */
(() => {
  'use strict';

  const { createBooth, djEffects, wrapped, trackGrid } = window.Studio;

  const NAMES = ['a', 'b'];
  const CLIMAX = { start: 64, end: 96 };
  const DEFAULTS = { a: CLIMAX.start, b: 32, effects: [], amount: 0.6, beats: 0.5, isExclusive: false };
  const BASS_LEVEL = 0.4; // ab diesem Reglerstand gehört der Bass A
  const STAYS_ON = new Set(djEffects.filter(({ kind }) => kind === 'hold').map(({ name }) => name));

  function createFxSession() {
    const booth = createBooth();
    let places = { a: DEFAULTS.a, b: DEFAULTS.b }; // wo die Songs stehen, solange sie nicht laufen
    let isExclusive = false; // ein neuer Effekt schaltet den alten aus
    let isGuided = true; // Höhepunkt und Bass regelt die Seite
    let startTimes = { a: 0, b: 0 };
    let release = null; // { effect, beat }, der zuletzt ausgeschaltete Effekt
    let ending = null; // { effect, time }, die letzte Bremse oder das letzte Rückspulen
    let settingSince = 0; // seit wann die Effekte unverändert laufen

    const seconds = () => performance.now() / 1000;
    const { isRunning, isPlaying } = booth;
    const beatOf = (name) => (isRunning(name) ? booth.beatOf(name) : places[name]);

    /** Stellt alles für einen Schritt auf. Fehlende Angaben kommen aus `DEFAULTS`. */
    function load(setup = {}) {
      const start = { ...DEFAULTS, ...setup };
      booth.reset();
      booth.centerControls();
      start.effects.forEach((effect) => booth.effects.a.active.add(effect));
      booth.setEffectOptions('a', { amount: start.amount, beats: start.beats });
      places = { a: start.a, b: start.b };
      ({ isExclusive } = start);
      isGuided = true;
      release = ending = null;
      settingSince = seconds();
    }

    function start(name) {
      booth.startDeck(name, places[name], name === 'a');
      startTimes[name] = settingSince = seconds();
    }

    function stop(names = NAMES) {
      names.filter(isRunning).forEach((name) => {
        places[name] = beatOf(name);
        booth.stopDeck(name);
      });
    }

    /* ---------- Effekte auf Deck A ---------- */

    const isOn = (effect) => booth.litKeys('a').has(effect);

    /** @returns {boolean} `false`, wenn der Effekt einen laufenden Song braucht */
    function press(effect) {
      const { active } = booth.effects.a;
      if (!STAYS_ON.has(effect) && !isPlaying('a')) return false;
      const wasOn = isOn(effect);
      if (isExclusive) active.clear();
      if (!STAYS_ON.has(effect)) booth.pressEffect('a', effect);
      else active[wasOn ? 'delete' : 'add'](effect);
      booth.setEffectOptions('a', {});
      if (wasOn) release = { effect, beat: beatOf('a') };
      if (isOn('brake') || isOn('backspin')) ending = { effect, time: seconds() };
      settingSince = seconds();
      return true;
    }

    /** @param {{ amount?: number, beats?: number }} options */
    function setOptions(options) {
      booth.setEffectOptions('a', options);
      if (options.beats) settingSince = seconds();
    }

    /* ---------- Ablesen ---------- */

    /** In jedem Bild aufrufen. */
    function update() {
      const wasEnding = NAMES.filter((name) => booth.decks?.[name].status === 'ending');
      booth.settle();
      wasEnding.filter((name) => !isRunning(name)).forEach((name) => { places[name] = CLIMAX.start; });
      if (isGuided) {
        stayInClimax();
        shareBass();
      }
    }

    function shareBass() {
      const low = isRunning('a') && booth.scene.a.fader > BASS_LEVEL ? -1 : 0;
      if (booth.scene.b.low !== low) booth.setControl('b', 'low', low);
    }

    function stayInClimax() {
      NAMES.filter(isPlaying).forEach((name) => {
        const deck = booth.decks[name];
        const beat = deck.beat(booth.context.currentTime);
        // Der Höhepunkt wiederholt sich alle vier Takte, deshalb passt der Sprung an seinen Anfang.
        if (!deck.region && beat >= CLIMAX.end) deck.play(beat - (CLIMAX.end - CLIMAX.start));
      });
    }

    return {
      booth, load, start, stop, press, setOptions, update, isRunning, isPlaying, isOn, beatOf,
      /** Für Übergänge, die den ganzen Song brauchen und den Bass selbst tauschen. */
      letLoose() { isGuided = false; },
      get startTimes() { return startTimes; },
      setControl: (deck, control, value) => booth.setControl(deck, control, value),
      get options() { return booth.effects.a; },
      get scene() { return booth.scene; },
      get release() { return release; },
      get ending() { return ending; },
      /** Schläge, seit denen Effekte und Länge unverändert zu hören sind. */
      get heardBeats() { return isPlaying('a') ? ((seconds() - settingSince) * booth.tempoOf('a')) / 60 : 0; },
      /** Abstand einer Stelle zur nächsten Eins in Schlägen, negativ heißt zu früh. */
      distanceToOne: (beat) => wrapped(beat, trackGrid.BEATS_PER_BAR),
      now: seconds,
    };
  }

  window.Studio.createFxSession = createFxSession;
})();
