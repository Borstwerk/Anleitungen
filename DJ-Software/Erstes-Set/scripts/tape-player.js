/* Spielt ein fertiges Band ab und springt darin. */
(() => {
  'use strict';

  const { renderTape } = window.Studio;
  const EDGE = 0.02;

  /** @param {{ store: object, getContext: () => AudioContext, onChange: () => void }} options */
  function createTapePlayer({ store, getContext, onChange }) {
    const recordings = new WeakMap(); // Band → Versprechen auf die Aufnahme
    let playing = null; // { tape, source, level, startTime, from }
    let analyser = null;
    let samples = null;
    let ticket = 0;
    let isLoading = false;

    function recordingOf(tape) {
      if (!recordings.has(tape)) recordings.set(tape, renderTape(tape, store));
      return recordings.get(tape);
    }

    function stop() {
      ticket++;
      isLoading = false;
      if (!playing) return;
      const { source, level } = playing;
      const context = getContext();
      source.onended = null;
      level.gain.setTargetAtTime(0, context.currentTime, EDGE / 3);
      source.stop(context.currentTime + EDGE);
      playing = null;
    }

    async function play(tape, from = 0) {
      stop();
      const mine = ticket;
      isLoading = true;
      onChange();
      const buffer = await recordingOf(tape);
      if (mine !== ticket) return;
      isLoading = false;
      const context = getContext();
      if (!analyser) {
        analyser = context.createAnalyser();
        samples = new Float32Array(analyser.fftSize);
        analyser.connect(context.destination);
      }
      const source = context.createBufferSource();
      const level = context.createGain();
      source.buffer = buffer;
      source.connect(level).connect(analyser);
      source.onended = () => { playing = null; onChange(); };
      source.start(0, from);
      playing = { tape, source, level, startTime: context.currentTime, from };
      onChange();
    }

    return {
      play, stop, recordingOf,
      isPlaying: (tape) => (tape ? playing?.tape === tape : Boolean(playing)),
      get isLoading() { return isLoading; },
      /** Hörbare Stelle in Sekunden. */
      get position() {
        if (!playing) return 0;
        const context = getContext();
        return Math.max(playing.from, playing.from + context.currentTime - (context.outputLatency ?? 0) - playing.startTime);
      },
      peak() {
        if (!playing) return 0;
        analyser.getFloatTimeDomainData(samples);
        return samples.reduce((highest, value) => Math.max(highest, Math.abs(value)), 0);
      },
    };
  }

  window.Studio.createTapePlayer = createTapePlayer;
})();
