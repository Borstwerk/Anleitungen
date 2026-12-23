/* Vergleiche für den Abschnitt „Groove“: derselbe Beat einmal ohne und einmal mit dem jeweiligen Regler. */
(() => {
  'use strict';

  const { groove: rules } = window.Studio;
  const { createGroove, mapSteps, SOFT, NORMAL } = rules;

  const flattenLevels = (groove) => Object.keys(groove.rows).reduce((result, trackId) => (
    mapSteps(result, trackId, (cell) => ({ ...cell, level: cell.level ? NORMAL : cell.level }))), groove);
  const withoutGhosts = (groove) => mapSteps(groove, 'snare', (cell) => (cell.level === SOFT ? { level: 0, roll: 1 } : cell));

  const demos = {
    // Lo-Fi, weil dort Sechzehntel zwischen den Achteln liegen. Nur sie verschiebt der Swing.
    swing: { without: () => ({ ...createGroove('lofi'), snareDelay: 0, swing: 0 }), with: () => ({ ...createGroove('lofi'), snareDelay: 0 }) },
    level: { without: () => flattenLevels(createGroove('lofi')), with: () => createGroove('lofi') },
    ghosts: { without: () => withoutGhosts(createGroove('hiphop')), with: () => createGroove('hiphop') },
    shift: { without: () => ({ ...createGroove('lofi'), snareDelay: 0 }), with: () => ({ ...createGroove('lofi'), snareDelay: 25 }) },
    cut: { without: () => ({ ...createGroove('house'), isCut: false }), with: () => createGroove('house') },
  };

  window.Studio.demos = demos;
})();
