/* Zwei Geräusche: durch die Falltür fallen und wieder auftauchen. */
(() => {
  'use strict';

  const LEVEL = 0.11;

  function createCastingSound() {
    let context = null;

    /** Der Browser erlaubt Ton erst nach einem Klick. */
    function wake() {
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume();
    }

    /** Ein Ton, der von `from` nach `to` gleitet. */
    function glide({ from, to, start, length, type = 'sine', level = LEVEL }) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = type;
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + length);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + length);
      tone.connect(gain).connect(context.destination);
      tone.start(start);
      tone.stop(start + length + 0.02);
    }

    const isReady = () => context?.state === 'running';

    return {
      wake,
      /** Klappe, Pfeifen, Matte. @param {number} delay Sekunden */
      fall(delay) {
        if (!isReady()) return;
        const start = context.currentTime + delay;
        glide({ from: 210, to: 90, start, length: 0.07, type: 'square', level: LEVEL * 0.5 });
        glide({ from: 1250, to: 260, start: start + 0.06, length: 0.42 });
        glide({ from: 120, to: 45, start: start + 0.5, length: 0.2, level: LEVEL * 2 });
      },
      rise(delay) {
        if (!isReady()) return;
        glide({ from: 320, to: 980, start: context.currentTime + delay, length: 0.2 });
      },
    };
  }

  window.Studio.createCastingSound = createCastingSound;
})();
