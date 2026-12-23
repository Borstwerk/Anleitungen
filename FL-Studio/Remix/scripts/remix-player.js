/*
 * Spielt Band und Gesang im Takt. Der Gesang kommt in Stücken von einer Viertel, die nahtlos ineinander blenden.
 * So bleibt er auch dann auf dem Schlag, wenn jemand am Tempo dreht.
 */
(() => {
  'use strict';

  const { createSynth, createClock, fitVocal, toAudioBuffer, band, remixRules } = window.Studio;
  const { LOOP_STEPS } = remixRules;

  const RATE = 44100;
  const PIECE = 4; // Sechzehntel
  const BLEND = 0.012; // Sekunden
  const VOCAL = { bus: 'drums', gain: 0.84, reverb: 0.22, delay: 0.1 }; // über den Bus ohne Sidechain, die Stimme soll vorn bleiben
  const SETTLE = 140; // Millisekunden Ruhe, bevor neu gestreckt wird

  /** Startet ein Viertel des Gesangs. Passen Geschwindigkeit und Stelle, hört man die Nahtstelle nicht. */
  function playPiece(context, destination, { buffer, rate }, { place, time, duration }) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = context.createGain();
    const end = time + PIECE * duration;
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(1, time + BLEND);
    level.gain.setValueAtTime(1, end);
    level.gain.linearRampToValueAtTime(0, end + BLEND);
    source.connect(level).connect(destination);
    source.start(time, (place / LOOP_STEPS) * buffer.duration);
    source.stop(end + BLEND);
    return source;
  }

  /**
   * @param {AudioContext} context
   * @param {Float32Array} vocal der Gesang im Tempo der Aufnahme
   * @param {() => { tempo, mode, pitch, chords, beat, isSolo }} getScene wird vor jedem Schritt neu gefragt
   */
  function createRemixPlayer(context, vocal, getScene) {
    const synth = createSynth(context);
    const vocalInput = synth.createInput(VOCAL);
    synth.setMastered(true);
    let fitted = null;
    let fittedFor = '';
    let pieces = [];
    let settleTimer = null;

    const clock = createClock(context, getScene().tempo, ({ position, time, duration }) => {
      const scene = getScene();
      const step = { place: position % LOOP_STEPS, time, duration };
      const hits = scene.isSolo ? {} : band.playBand(synth, scene, step);
      if (step.place % PIECE === 0) pieces = [...pieces.slice(-2), playPiece(context, vocalInput, fitted, step)];
      return { place: step.place, ...hits };
    });

    function fit() {
      const { tempo, mode, pitch } = getScene();
      const wanted = `${mode} ${tempo} ${pitch}`;
      if (wanted === fittedFor) return;
      fittedFor = wanted;
      const { samples, rate } = fitVocal(vocal, { tempo, mode, pitch });
      fitted = { buffer: toAudioBuffer(context, [samples], RATE), rate };
    }

    /** Übernimmt Tempo und Tonhöhe. Resample gilt sofort, Strecken muss erst gerechnet werden. */
    function apply() {
      const { tempo, mode } = getScene();
      clock.setTempo(tempo);
      synth.setTempo(tempo);
      clearTimeout(settleTimer);
      if (!fitted || mode === 'resample') fit(); else settleTimer = setTimeout(fit, SETTLE);
    }

    function stop() {
      clock.stop();
      synth.release();
      pieces.forEach((source) => source.stop(context.currentTime + 0.06));
      pieces = [];
    }

    apply();
    return {
      apply, stop,
      play() {
        stop();
        apply();
        clearTimeout(settleTimer);
        fit();
        clock.start();
      },
      takeDue: clock.takeDue,
      currentPlace: () => clock.currentPosition() % LOOP_STEPS,
    };
  }

  Object.assign(window.Studio, { createRemixPlayer, playPiece, VOCAL_CHANNEL: VOCAL });
})();
