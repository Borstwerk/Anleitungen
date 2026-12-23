/* Merkt sich Stil und Flugplan. */
(() => {
  'use strict';

  const { storage, blueprints, flightPlan } = window.Studio;
  const { styles, tracks, findStyle } = blueprints;

  const DEFAULT_STYLE = 'hiphop';
  const SAVED_AS = { drums: 'dr', bass: 'bass', chords: 'ch', melody: 'mel' };

  /** Übernimmt nur Zeilen mit der richtigen Länge. */
  function repairPlan(saved) {
    const plan = flightPlan.createPlan();
    tracks.forEach(({ name }) => {
      const row = saved?.[SAVED_AS[name]];
      if (Array.isArray(row) && row.length === flightPlan.sections.length) plan[name] = row.map(Boolean);
    });
    return plan;
  }

  window.Studio.createFirstSongStore = (key) => ({
    load() {
      const { style, arr } = storage.read(key);
      return { style: findStyle(style) ?? styles.find(({ name }) => name === DEFAULT_STYLE), plan: repairPlan(arr) };
    },
    save({ style, plan }) {
      const arr = Object.fromEntries(tracks.map(({ name }) => [SAVED_AS[name], plan[name].map(Number)]));
      storage.write(key, { style: style.name, arr });
    },
  });
})();
