/*
 * Was im Spiegel zu sehen ist. Übersetzt Regler und Effekte eines Decks in Zahlen, die beide Ansichten zeichnen.
 * Größe steht für Lautstärke: Ein leiser Song ist ein kleines Spiegelbild, ein stummer ist nicht zu sehen.
 */
(() => {
  'use strict';

  const { approach, crossGain } = window.Studio;

  const FULL_TURN = Math.PI * 2;
  const ECHOES = 4;
  const HISTORY = 4.5; // Sekunden, so weit reicht das längste Echo zurück
  const SWEEP_BEATS = 8; // wie im Klang, siehe effect-units.js
  const HALL_FADE = 1.6; // je Sekunde
  const ENDING_TIME = 1.1; // Sekunden
  const ROLL_SHIFT = 0.32; // Anteil der Körpergröße
  const REST = 0.004;

  /** @param {'a' | 'b'} name */
  function createReflection({ booth }, name) {
    const eased = { size: 0, flanger: 0, phaser: 0, crusher: 0, gate: 0, low: 0, high: 0, hall: 0 };
    let past = []; // { time, beat, size }, was ins Echo geflossen ist
    let phase = 0;
    let lastBeat = 0;
    let endingSince = null;
    let isSettled = true;

    const shareOf = (effect, amount) => (booth.effects[name].active.has(effect) ? amount : 0);

    /** Das Echo zeigt, wie die Figur vor einer, zwei, drei … Längen aussah. */
    function readEchoes(time, { amount, beats }) {
      const delay = (beats * 60) / booth.tempoOf(name);
      const feedback = 0.3 + 0.45 * amount;
      past = past.filter((moment) => time - moment.time < HISTORY);
      return Array.from({ length: ECHOES }, (_, index) => {
        const moment = past.findLast((entry) => entry.time <= time - delay * (index + 1));
        return { beat: moment?.beat ?? 0, size: moment ? moment.size * Math.sqrt(feedback ** index) : 0 };
      });
    }

    /**
     * @param {number} time in Sekunden
     * @param {boolean} isHidden zeigt nichts, zum Beispiel beim Hörtest
     */
    function read(time, dt, isHidden = false) {
      const strip = booth.scene[name];
      const { amount, beats } = booth.effects[name];
      const deck = booth.decks?.[name];
      const isRunning = booth.isRunning(name);
      const beat = booth.beatOf(name);
      const level = isRunning && !isHidden ? strip.fader ** 2 * crossGain[name](booth.scene.cross) : 0;

      const endingEffect = ['brake', 'backspin'].find((effect) => booth.litKeys(name).has(effect));
      endingSince = endingEffect ? endingSince ?? time : null;
      const ended = endingEffect ? Math.min(1, (time - endingSince) / ENDING_TIME) : 0;

      const targets = {
        size: Math.sqrt(level),
        flanger: shareOf('flanger', 0.4 + 0.6 * amount), phaser: shareOf('phaser', 0.4 + 0.6 * amount),
        crusher: shareOf('crusher', 0.4 + 0.6 * amount), gate: shareOf('gate', 0.4 + 0.6 * amount),
        low: Math.max(0, strip.filter), high: Math.max(0, -strip.filter),
        hall: shareOf('reverb', 0.35 + 0.65 * amount) * Math.sqrt(level),
      };
      isSettled = true;
      Object.entries(targets).forEach(([key, target]) => {
        const isFading = key === 'hall' && target < eased.hall;
        eased[key] = approach(eased[key], target, isFading ? HALL_FADE : 13, dt);
        if (Math.abs(eased[key] - target) < REST) eased[key] = target;
        else isSettled = false;
      });
      const moved = beat - lastBeat;
      if (moved > 0 && moved < 1) phase = (phase + (moved / (beats * SWEEP_BEATS)) * FULL_TURN) % (FULL_TURN * 8);
      lastBeat = beat;

      const send = shareOf('echo', 0.62 + 0.3 * amount) * eased.size;
      if (send > REST || past.length) past.push({ time, beat, size: send });
      const echoes = readEchoes(time, { amount, beats });
      if (echoes.some(({ size }) => size > 0.02)) isSettled = false;
      else if (!send) past = [];

      const { region } = deck ?? {};
      const isRolling = Boolean(deck?.isRolling && region);
      return {
        ...eased, beat, phase, echoes, isRunning,
        shift: isRolling ? ((beat - region.start) / (region.end - region.start)) * ROLL_SHIFT : 0,
        fall: endingEffect === 'brake' ? ended ** 2 : 0,
        spin: endingEffect === 'backspin' ? ended : 0,
      };
    }

    return {
      read,
      /** Ob ohne neue Eingabe nichts mehr passiert. */
      get isSettled() { return isSettled; },
    };
  }

  Object.assign(window.Studio, { createReflection, ECHO_COUNT: ECHOES });
})();
