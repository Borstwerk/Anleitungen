/* Spielt einzelne Scheiben zu einem genauen Zeitpunkt, live und im Voraus berechnet. */
(() => {
  'use strict';

  const { STEPS, stepLength, toAudioBuffer } = window.Studio;
  const { RATE, gain } = window.Studio.singer;

  const FADE = { in: 0.0015, out: 0.01, cut: 0.005 }; // Sekunden

  /**
   * @param {BaseAudioContext} context
   * @param {AudioNode} destination
   */
  function createSlicePlayer(context, destination) {
    let buffers = null; // { forward, backward, length }
    let options = { isCutItself: true, isDeclicked: true };
    let ringing = []; // { source, level, end }

    function setRecording({ samples }) {
      buffers = {
        length: samples.length,
        forward: toAudioBuffer(context, [samples], RATE),
        backward: toAudioBuffer(context, [samples.slice().reverse()], RATE),
      };
    }

    function silence(time) {
      ringing.filter(({ end }) => end > time).forEach(({ source, level }) => {
        const fade = options.isDeclicked ? FADE.cut : 0;
        level.gain.setValueAtTime(1, time);
        level.gain.linearRampToValueAtTime(0, time + fade);
        source.stop(time + fade);
      });
      ringing = [];
    }

    /** @param {{ pitch: number, isReversed: boolean }} place höher heißt auch kürzer, wie bei einer schneller gedrehten Platte */
    function play({ start, end }, { pitch, isReversed }, time) {
      if (options.isCutItself) silence(time);
      const rate = 2 ** (pitch / 12);
      const duration = (end - start) / RATE / rate;
      const level = gain(context, 1, destination);
      const envelope = gain(context, 1, level);
      if (options.isDeclicked) {
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(1, time + FADE.in);
        envelope.gain.setValueAtTime(1, Math.max(time + duration - FADE.out, time + FADE.in));
        envelope.gain.linearRampToValueAtTime(0, time + duration);
      }
      const source = context.createBufferSource();
      source.buffer = isReversed ? buffers.backward : buffers.forward;
      source.playbackRate.value = rate;
      source.connect(envelope);
      source.start(time, (isReversed ? buffers.length - end : start) / RATE, (end - start) / RATE);
      ringing.push({ source, level, end: time + duration });
    }

    return {
      setRecording, play, silence,
      setOptions(next) { options = next; },
    };
  }

  /** Berechnet einen ganzen Durchlauf des Bretts. */
  async function renderBoard({ recording, slices, board, tempo, isCutItself = true, isDeclicked = true }) {
    const step = stepLength(tempo);
    const context = new OfflineAudioContext(1, Math.round(STEPS * step * RATE), RATE);
    const player = createSlicePlayer(context, context.destination);
    player.setRecording(recording);
    player.setOptions({ isCutItself, isDeclicked });
    board.forEach((place, index) => { if (place && slices[place.slice]) player.play(slices[place.slice], place, index * step); });
    return (await context.startRendering()).getChannelData(0);
  }

  Object.assign(window.Studio, { createSlicePlayer, renderBoard });
})();
