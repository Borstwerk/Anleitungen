/* Ohrproben: jeder Übergang einmal ohne und einmal mit, immer zwischen denselben zwei Abschnitten. */
(() => {
  'use strict';

  const { createSection } = window.Studio.songForm;

  const BARS = 2;
  const intoChorus = (exit, tracks) => [createSection('pre', BARS, exit, tracks), createSection('chorus', BARS)];
  const intoBreak = (exit) => [createSection('chorus', BARS, exit), createSection('break', BARS)];
  const pair = (scene, exit, ...options) => ({ a: scene('', ...options), b: scene(exit, ...options) });
  const WITH_BEAT = 'drums bass hats chords';

  window.Studio.demos = {
    riser: pair(intoChorus, 'riser'),
    roll: pair(intoChorus, 'roll'),
    fill: pair(intoChorus, 'fill', WITH_BEAT),
    crash: pair(intoChorus, 'crash', WITH_BEAT),
    silence: pair(intoChorus, 'silence', WITH_BEAT),
    sweep: pair(intoChorus, 'sweep', WITH_BEAT),
    downlifter: pair(intoBreak, 'downlifter'),
  };
})();
