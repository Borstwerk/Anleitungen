/* Merkt sich den Song, unter eigenem Namen im Speicher der Übungen. */
(() => {
  'use strict';

  const { storage, houseSong, theory } = window.Studio;
  const { createSong, STEPS_PER_BAR, MELODY_STEPS, CLIPS, TEMPO, kits, drums, tracks } = houseSong;

  const FIELD = 'house';

  const isRow = (value, length) => Array.isArray(value) && value.length === length;
  const clamp = (value, min, max, fallback) => (Number.isFinite(value) ? Math.min(Math.max(value, min), max) : fallback);

  /** Übernimmt nur, was zur Form passt. Alles andere bleibt beim Ausgangszustand. */
  function repair(saved) {
    const song = createSong();
    if (!saved || typeof saved !== 'object') return song;
    if (kits[saved.kit]) song.kit = saved.kit;
    if (theory.progressions.some(({ name }) => name === saved.progression)) song.progression = saved.progression;
    song.tempo = Math.round(clamp(saved.tempo, TEMPO.min, TEMPO.max, song.tempo));
    song.reverb = clamp(saved.reverb, 0, 100, song.reverb);
    drums.forEach(({ name }) => { if (isRow(saved.steps?.[name], STEPS_PER_BAR)) song.steps[name] = saved.steps[name].map(Boolean); });
    tracks.forEach(({ name }) => {
      if (isRow(saved.clips?.[name], CLIPS)) song.clips[name] = saved.clips[name].map(Boolean);
      song.levels[name] = clamp(saved.levels?.[name], 0, 100, song.levels[name]);
    });
    if (isRow(saved.melody, MELODY_STEPS)) song.melody = saved.melody.map((row) => (theory.MELODY_NOTES[row] ? row : null));
    return song;
  }

  window.Studio.createSongStore = (key) => ({
    load: () => repair(storage.read(key)[FIELD]),
    save: (song) => storage.write(key, { [FIELD]: song }),
  });
})();
