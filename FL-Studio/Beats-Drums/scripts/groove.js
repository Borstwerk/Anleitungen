/*
 * Rechenregeln eines Beats, ohne Klang und ohne Anzeige.
 * Ein Groove besteht aus Muster und Reglern. Alle Funktionen geben neue Werte zurück und ändern nichts.
 */
(() => {
  'use strict';

  const { drumTracks, genres } = window.Studio;

  const STEPS = 16;
  const MAX_ROLL = 4;
  const LEVELS = [
    { velocity: 0, label: 'aus' },
    { velocity: 0.35, label: 'leise' },
    { velocity: 0.7, label: 'normal' },
    { velocity: 1, label: 'laut' },
  ];
  const [OFF, SOFT, NORMAL, LOUD] = LEVELS.keys();
  const LEVEL_BY_CHARACTER = { '.': OFF, g: SOFT, x: NORMAL, X: LOUD };

  const FULL_SWING = 0.33; // Bei 100 % kommt jede zweite Sechzehntel um ein Drittel Schritt später.
  const OPEN_HAT_DECAY = 0.5;
  const HUMAN_TIMING = 0.006; // Sekunden
  const HUMAN_LEVEL = 0.15;

  const emptyRow = () => Array.from({ length: STEPS }, () => ({ level: OFF, roll: 1 }));

  function rowFrom(pattern, rolls = {}) {
    if (!pattern) return emptyRow();
    return [...pattern].map((character, step) => ({ level: LEVEL_BY_CHARACTER[character], roll: rolls[step] ?? 1 }));
  }

  function createGroove(genreId) {
    const { tempo, swing = 0, snareDelay = 0, isHumanized = false, patterns, rolls = {} } = genres[genreId];
    const rows = Object.fromEntries(drumTracks.map(({ id }) => [id, rowFrom(patterns[id], rolls[id])]));
    return { genreId, tempo, swing, snareDelay, isHumanized, isCut: true, rows };
  }

  function clear(groove) {
    return { ...groove, genreId: null, rows: Object.fromEntries(drumTracks.map(({ id }) => [id, emptyRow()])) };
  }

  /** Was ein Klick auf einen Schritt bewirkt, je nach Modus. */
  const edits = {
    set: ({ level }) => ({ level: level === OFF ? NORMAL : OFF, roll: 1 }),
    level: ({ level, roll }) => ({ level: { [OFF]: NORMAL, [NORMAL]: LOUD, [LOUD]: SOFT, [SOFT]: NORMAL }[level], roll }),
    roll: ({ level, roll }) => ({ level: level || NORMAL, roll: level && roll < MAX_ROLL ? roll + 1 : 1 + Number(!level) }),
  };

  function editStep(groove, trackId, step, mode) {
    return mapSteps(groove, trackId, (cell, index) => (index === step ? edits[mode](cell) : cell));
  }

  function mapSteps(groove, trackId, change) {
    return { ...groove, genreId: null, rows: { ...groove.rows, [trackId]: groove.rows[trackId].map(change) } };
  }

  /** Verschiebung hinter das Raster in Schritten: Swing für jede zweite Sechzehntel, dazu die späte Snare. */
  function offsetOf(groove, trackId, step) {
    const swing = step % 2 ? (groove.swing / 100) * FULL_SWING : 0;
    const isLaidBack = trackId === 'snare' || trackId === 'clap';
    return swing + (isLaidBack ? groove.snareDelay / 100 : 0);
  }

  /** Abstand in Schritten bis zur nächsten geschlossenen Hi-Hat, die eine offene abschneidet. */
  function stepsUntilClosedHat(groove, step) {
    for (let distance = 1; distance <= STEPS; distance++) {
      const next = (step + distance) % STEPS;
      if (groove.rows.hat[next].level) return distance + offsetOf(groove, 'hat', next) - offsetOf(groove, 'openHat', step);
    }
    return Infinity;
  }

  /** Alle Schläge eines Schritts, Rolls bereits aufgelöst. `delay` in Sekunden ab Schrittbeginn. */
  function hitsAt(groove, step, stepDuration, random = Math.random) {
    const spread = (amount) => (groove.isHumanized ? (random() * 2 - 1) * amount : 0);
    return drumTracks.flatMap(({ id }) => {
      const { level, roll } = groove.rows[id][step];
      if (!level) return [];
      const start = offsetOf(groove, id, step) * stepDuration + spread(HUMAN_TIMING);
      return Array.from({ length: roll }, (_, index) => {
        const swell = roll > 1 ? 0.55 + (0.45 * (index + 1)) / roll : 1;
        const hit = {
          trackId: id,
          delay: Math.max(0, start + (index * stepDuration) / roll),
          velocity: Math.min(1, LEVELS[level].velocity * swell * (1 + spread(HUMAN_LEVEL))),
        };
        if (id === 'openHat') {
          hit.decay = OPEN_HAT_DECAY;
          if (groove.isCut) hit.cutAfter = (stepsUntilClosedHat(groove, step) - index / roll) * stepDuration;
        }
        return hit;
      });
    });
  }

  window.Studio.groove = { STEPS, LEVELS, SOFT, NORMAL, createGroove, clear, editStep, mapSteps, offsetOf, hitsAt };
})();
