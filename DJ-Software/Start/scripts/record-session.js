/*
 * Nadel und Klang der Kursplatte. Eine Rille dauert `PIECE_BEATS` Schläge, danach gleitet die Nadel in die nächste.
 * Zustände: 'resting' (Arm liegt auf), 'waiting' (Songs werden noch berechnet), 'moving' (Arm schwenkt),
 * 'playing', 'held' (Hand auf der Platte), 'ending' (läuft aus).
 */
(() => {
  'use strict';

  const { createBooth, tracks, valueAt, groovePieces, PIECE_BEATS, renderCrackle, createNeedleSound, renderStems, pressStemPiece } = window.Studio;

  const NAMES = ['a', 'b'];
  const TEMPO = tracks.a.tempo;
  const TEMPO_RANGE = 0.08;
  const PITCH_OF_B = (TEMPO / tracks.b.tempo - 1) / TEMPO_RANGE; // so läuft B allein im Tempo von A
  const SWING_TIME = 0.85; // Sekunden, bis die Nadel aufsetzt
  const EMPTY_BEATS = 12; // so lange knistert eine leere Rille
  const SCRATCH_EASE = 0.35;
  const STILL = 0.02;

  /** @param {{ folder: string }[]} stations */
  function createRecordSession(stations) {
    const booth = createBooth();
    let crackle = null;
    let needle = null;
    let status = 'resting';
    let groove = -1;
    let position = 0; // Schläge seit dem Anfang der Rille
    let landing = 0; // Zeitpunkt, an dem die Nadel aufsetzt
    let cues = [];
    let hand = { beats: 0, rate: 0 };

    const pieceAt = (index) => groovePieces[stations[index]?.folder] ?? null;
    const seconds = () => performance.now() / 1000;

    /** Die Handgriffe, aus denen die Stücke bestehen. */
    const desk = {
      start: (name, beat) => booth.startDeck(name, beat, true),
      startLoose(name, beat) {
        booth.toggleSync(name);
        booth.setControl(name, 'pitch', 0);
        booth.startDeck(name, beat, true);
      },
      lock: (name) => booth.toggleSync(name),
      swap(from, to, beat) {
        booth.stopDeck(from);
        booth.startDeck(to, beat, true);
      },
      loop: (name, beats) => booth.decks[name].loop(beats),
      roll: (name, beats) => booth.setEffect(name, 'roll', { beats }),
      effect: (name, effect, isOn) => booth.setEffect(name, effect, { isOn, amount: 0.6, beats: 0.5 }),
      press: (name, effect) => { if (booth.isPlaying(name)) booth.pressEffect(name, effect); },
    };

    /* ---------- Nadel ---------- */

    function silence() {
      booth.reset();
      booth.centerControls();
      booth.setControl('b', 'pitch', PITCH_OF_B);
    }

    /** Setzt die Nadel auf den Anfang einer Rille. */
    function drop(index) {
      groove = index;
      position = 0;
      if (needle) needle.lift();
      silence();
      const isAwake = booth.wake() && crackle;
      status = isAwake ? 'moving' : 'waiting';
      landing = seconds() + SWING_TIME;
    }

    function enter(index) {
      groove = index;
      position = 0;
      silence();
      const piece = pieceAt(index);
      cues = [...(piece?.cues ?? [])];
      status = 'playing';
      needle.drop(!piece);
      follow();
    }

    /** Die Platte läuft aus, erst danach hebt der Arm ab. */
    function stop() {
      const running = NAMES.filter(booth.isPlaying);
      if (status !== 'playing' || !running.length) {
        lift();
        return;
      }
      running.forEach((name) => booth.pressEffect(name, 'brake'));
      status = 'ending';
    }

    function lift() {
      silence();
      needle?.lift();
      status = 'resting';
    }

    /* ---------- Stück ---------- */

    function follow() {
      while (cues.length && position >= cues[0][0]) cues.shift()[1](desk);
      Object.entries(pieceAt(groove)?.curves ?? {}).forEach(([path, points]) => {
        const [deck, control] = path.split('.');
        booth.setControl(deck, control, valueAt(points, position));
      });
    }

    function play(dt) {
      position += (dt * TEMPO) / 60;
      const length = pieceAt(groove) ? PIECE_BEATS : EMPTY_BEATS;
      if (position < length) follow();
      else if (pieceAt(groove) && groove + 1 < stations.length) enter(groove + 1);
      else lift();
    }

    /* ---------- Hand auf der Platte ---------- */

    function hold() {
      if (status !== 'playing') return false;
      status = 'held';
      hand = { beats: 0, rate: 0 };
      NAMES.filter(booth.isRunning).forEach((name) => booth.decks[name].hold());
      return true;
    }

    /** @param {number} beats wie weit die Hand die Platte seit dem letzten Aufruf gedreht hat */
    function scratch(beats) {
      if (status === 'held') hand.beats += beats;
    }

    function moveHand(dt) {
      if (dt <= 0) return;
      const wanted = (hand.beats * 60) / TEMPO / dt;
      hand.rate += (wanted - hand.rate) * SCRATCH_EASE;
      position = Math.min(Math.max(position + hand.beats, 0), PIECE_BEATS - 0.01);
      hand.beats = 0;
      NAMES.forEach((name) => booth.decks[name].scratch(Math.abs(hand.rate) < STILL ? 0 : hand.rate));
    }

    function letGo() {
      if (status !== 'held') return;
      NAMES.filter((name) => booth.decks[name].status === 'held').forEach((name) => booth.letGo(name));
      status = 'playing';
    }

    /** In jedem Bild aufrufen. */
    function update(dt) {
      booth.settle();
      if (status === 'waiting' && crackle && booth.wake()) {
        status = 'moving';
        landing = seconds() + SWING_TIME;
      }
      if (status === 'moving' && seconds() >= landing) {
        needle ??= createNeedleSound(booth.context, booth.mixer.sum, crackle);
        enter(groove);
      } else if (status === 'playing') play(dt);
      else if (status === 'held') moveHand(dt);
      else if (status === 'ending' && !NAMES.some(booth.isRunning)) lift();
    }

    return {
      drop, stop, hold, scratch, letGo, update,
      async prepare() {
        const stems = renderStems();
        [crackle] = await Promise.all([renderCrackle(), booth.prepare(async ({ a }) => pressStemPiece(a, await stems))]);
      },
      isAudible: (name) => booth.isRunning(name) && booth.scene[name].fader > 0.05,
      beatOf: booth.beatOf,
      get status() { return status; },
      /** Rille unter der Nadel, -1 solange der Arm aufliegt. */
      get groove() { return status === 'resting' ? -1 : groove; },
      /** Wie weit die Nadel in der Rille ist, von 0 bis 1. */
      get progress() { return position / PIECE_BEATS; },
      get analyser() { return booth.mixer?.analyser ?? null; },
      booth,
    };
  }

  Object.assign(window.Studio, { createRecordSession, RECORD_TEMPO: TEMPO });
})();
