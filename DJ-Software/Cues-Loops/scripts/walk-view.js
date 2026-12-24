/* Übersetzt den Stand des Spaziergangs in das, was beide Spielbretter zeichnen: Figuren, Fahnen, Startplatz und Zaun. */
(() => {
  'use strict';

  const { createHopper, cellOf, wrapped, PART_BEATS } = window.Studio;

  const CROOKED = 0.06; // Schläge neben dem Raster

  /** Teilt einen Loop auf die Zeilen auf, über die er reicht. */
  function fenceOf(loop) {
    const pieces = [];
    for (let start = loop?.start; loop && start < loop.end - 1e-3;) {
      const row = Math.floor(start / PART_BEATS + 1e-6);
      const end = Math.min(loop.end, (row + 1) * PART_BEATS);
      pieces.push({ row, from: start - row * PART_BEATS, to: end - row * PART_BEATS });
      start = end;
    }
    return pieces;
  }

  function createWalkView(walk) {
    const hoppers = { a: createHopper(), b: createHopper(), ghost: createHopper() };

    /** @param {{ hasB: boolean }} options ob Song B mitspielt */
    function read({ hasB }) {
      const now = performance.now() / 1000;
      const { ghostBeat, loop } = walk;
      const place = (name, beat, isRunning, region = null) => hoppers[name].place(beat, { isRunning, region, now });
      if (ghostBeat === null) hoppers.ghost.reset();
      return {
        pawns: {
          a: place('a', walk.beatOf('a'), walk.isRunning('a'), loop),
          b: hasB ? place('b', walk.beatOf('b'), walk.isRunning('b')) : null,
          ghost: ghostBeat === null ? null : place('ghost', ghostBeat, true),
        },
        flags: Object.entries(walk.flags).map(([number, beat]) => ({ number: Number(number), ...cellOf(beat), isCrooked: Math.abs(wrapped(beat, 1)) > CROOKED })),
        start: walk.cue === null ? null : cellOf(walk.cue),
        fence: fenceOf(loop),
        loopSize: walk.loopSize,
        beat: walk.isRunning('a') || !walk.isRunning('b') ? walk.beatOf('a') : walk.beatOf('b'),
      };
    }

    return {
      read,
      reset() { Object.values(hoppers).forEach((hopper) => hopper.reset()); },
      get isJumping() { return Object.values(hoppers).some((hopper) => hopper.isJumping); },
    };
  }

  Object.assign(window.Studio, { createWalkView, FLAG_COLORS: ['#e5431f', '#2f8f86', '#3f6fb0', '#8453a8'] });
})();
