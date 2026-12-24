/* Der Weg aufs Band: Pegelregler, dann die harte Grenze. Was darüber liegt, wird abgeschnitten, wie bei einer digitalen Aufnahme. */
(() => {
  'use strict';

  const HEADROOM = 1.9; // Verstärkung bei ganz aufgedrehtem Regler
  const GLIDE = 0.02;

  /** Läuft im Browser genauso wie beim Berechnen der Aufnahme. */
  function createTapeInput(context) {
    const input = context.createGain();
    const limit = context.createWaveShaper();
    limit.curve = new Float32Array([-1, 0, 1]);
    input.connect(limit);
    return {
      input, output: limit,
      /** @param {number} level Stellung des Reglers, 0 bis 1 */
      setLevel(level, time = context.currentTime) {
        if (time <= 0) input.gain.setValueAtTime(level * HEADROOM, 0);
        else input.gain.setTargetAtTime(level * HEADROOM, time, GLIDE);
      },
    };
  }

  window.Studio.createTapeInput = createTapeInput;
})();
