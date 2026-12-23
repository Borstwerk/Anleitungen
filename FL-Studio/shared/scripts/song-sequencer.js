/* Spielt den Song: übersetzt jeden Schritt des Taktgebers in Töne der aktiven Spuren. */
(() => {
  'use strict';

  const { song, createClock } = window.Studio;

  /**
   * @param {BaseAudioContext} context
   * @param {object} synth aus createSynth()
   * @param {(bar: number) => number[]} tracksAt welche Spuren in diesem Takt spielen
   */
  function createSongSequencer(context, synth, tracksAt) {
    let tracks = [];

    return createClock(context, song.TEMPO, ({ position, time, duration }) => {
      const bar = Math.floor(position / song.STEPS_PER_BAR);
      const step = position % song.STEPS_PER_BAR;
      if (step === 0) {
        tracks = tracksAt(bar);
        synth.setMastered(tracks.includes(song.MIX_TRACK), time);
      }
      const swungTime = time + (step % 2 ? duration * song.SWING : 0);
      const hits = tracks.flatMap((track) => playTrack(track, bar % song.BARS, step, swungTime, duration));
      return { bar, step, tracks, hits };
    });

    function playTrack(track, bar, step, time, stepDuration) {
      const events = song.patterns[track].filter((event) => event.bar === bar && event.step === step);
      events.forEach((event) => synth.play(event.voice, { ...event, time, duration: event.length * stepDuration }));
      return events.length ? [{ track, velocity: Math.max(...events.map((event) => event.velocity)) }] : [];
    }
  }

  window.Studio.createSongSequencer = createSongSequencer;
})();
