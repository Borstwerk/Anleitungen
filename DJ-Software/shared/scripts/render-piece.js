/* Berechnet ein Stück Musik vorab, samt Nachklang. */
(() => {
  'use strict';

  const { createSynth } = window.Studio;

  const RATE = 44100;
  const LEAD = 0.5; // Sekunden Vorlauf. Der Synthesizer schwingt erst ein, sonst wäre der erste Schlag zu leise.

  /**
   * @param {{ tempo: number, length: number, tail: number }} size `length` und `tail` in Samples
   * @param {(synth: { play: Function }) => void} plan setzt die Töne, Zeit 0 ist der Anfang des Stücks
   * @returns {Promise<Float32Array[]>} zwei Kanäle mit `length + tail` Samples
   */
  async function renderPiece({ tempo, length, tail }, plan) {
    const lead = LEAD * RATE;
    const context = new OfflineAudioContext(2, lead + length + tail, RATE);
    const synth = createSynth(context);
    synth.setMastered(true, 0);
    synth.setTempo(tempo);
    plan({ play: (voice, options) => synth.play(voice, { ...options, time: options.time + LEAD }) });
    const rendered = await context.startRendering();
    return [0, 1].map((side) => rendered.getChannelData(side).subarray(lead));
  }

  Object.assign(window.Studio, { renderPiece, RENDER_RATE: RATE });
})();
