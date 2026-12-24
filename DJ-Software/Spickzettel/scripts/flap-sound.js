/* Das Klappern der Tafel: kurzes Rauschen, jedes Blatt ein wenig anders. */
(() => {
  'use strict';

  const LENGTH = 0.035;
  const LEVEL = 0.16;

  function createFlapSound() {
    let context = null;
    let noise = null;

    /** Der Browser erlaubt Ton erst nach einem Klick, deshalb entsteht alles beim ersten Aufruf. */
    function wake() {
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume();
      if (noise) return;
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * LENGTH), context.sampleRate);
      const samples = noise.getChannelData(0);
      samples.forEach((_, index) => { samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 4; });
    }

    /** @param {number} strength 0 bis 1 */
    function clack(strength) {
      if (context?.state !== 'running') return;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = noise;
      source.playbackRate.value = 0.8 + Math.random() * 0.5;
      Object.assign(filter, { type: 'bandpass' });
      filter.frequency.value = 1500 + Math.random() * 900;
      filter.Q.value = 0.9;
      gain.gain.value = LEVEL * strength;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start();
    }
    return { wake, clack };
  }

  window.Studio.createFlapSound = createFlapSound;
})();
