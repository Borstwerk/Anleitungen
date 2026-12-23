/* Die Stimmen beider Songs, einmal berechnet. Jeder Ton lässt sich einzeln starten, deshalb darf sich das Tempo ändern. */
(() => {
  'use strict';

  const { songs, songGrid } = window.Studio;
  const { RATE, render, sing, scaled, peakOf } = window.Studio.singer;

  const PEAK = 0.7;
  const STEP = 60 / songGrid.TEMPO / 4;
  const FADE = 0.012;
  const TAIL = 0.03; // Pause vor dem nächsten Ton

  async function renderVoice({ melody, formant }) {
    const samples = await render(Math.round(songGrid.LOOP_STEPS * STEP * RATE), (context, destination) => melody.forEach(({ step, note, length, vowel }) => {
      sing(context, destination, { start: step * STEP, end: (step + length) * STEP - TAIL, note, vowel, formant, loudness: 0.8 });
    }));
    return scaled(samples, PEAK / peakOf(samples));
  }

  /** @returns {Promise<{ a: Float32Array, b: Float32Array }>} */
  async function renderVoices() {
    const [a, b] = await Promise.all([renderVoice(songs.a), renderVoice(songs.b)]);
    return { a, b };
  }

  /** Singt einen Ton der Melodie. `maxLength` in Sekunden kürzt ihn, etwa beim Loop-Roll. */
  function playNote(context, destination, buffer, { step, length }, { time, shift = 0, maxLength = Infinity }) {
    const rate = 2 ** (shift / 12);
    const duration = Math.min((length * STEP) / rate, maxLength);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = context.createGain();
    level.gain.setValueAtTime(1, time);
    level.gain.setValueAtTime(1, time + duration - FADE);
    level.gain.linearRampToValueAtTime(0, time + duration);
    source.connect(level).connect(destination);
    source.start(time, step * STEP);
    source.stop(time + duration);
    return source;
  }

  Object.assign(window.Studio, { renderVoices, playNote });
})();
