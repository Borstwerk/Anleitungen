/* Mischpult mit zwei Kanälen: Klangregler → Filter → Lautstärke → Crossfader → Effekte → Limiter. */
(() => {
  'use strict';

  const { createEffectChain } = window.Studio;

  const GLIDE = 0.012;
  const EQ = {
    low: { type: 'lowshelf', frequency: 220 },
    mid: { type: 'peaking', frequency: 1000, Q: 0.6 },
    high: { type: 'highshelf', frequency: 3200 },
  };
  const EQ_RANGE = { cut: 36, boost: 6 }; // Dezibel
  const FILTER = { low: [20000, 140], high: [20, 3800], resonance: 5 };
  const SUM_LEVEL = 0.85;
  const LIMITER = { threshold: -5, knee: 3, ratio: 18, attack: 0.003, release: 0.12 };

  /** Reglerstellung von -1 bis 1 in Dezibel. */
  const toGain = (value) => value * (value < 0 ? EQ_RANGE.cut : EQ_RANGE.boost);
  const between = ([from, to], share) => from * (to / from) ** share;

  /** In der Mitte sind beide Decks ganz da, nach außen verschwindet das andere. */
  const crossGain = { a: (cross) => Math.min(1, 1 - cross), b: (cross) => Math.min(1, 1 + cross) };

  function createMixer(context, beatLengths) {
    const limiter = context.createDynamicsCompressor();
    Object.entries(LIMITER).forEach(([name, value]) => { limiter[name].value = value; });
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    limiter.connect(analyser).connect(context.destination);
    const sum = context.createGain();
    sum.gain.value = SUM_LEVEL;
    sum.connect(limiter);

    function createFilter({ type, frequency, Q = 0.7 }) {
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = Q;
      return filter;
    }

    function createChannel(name) {
      const eq = Object.fromEntries(Object.entries(EQ).map(([band, settings]) => [band, createFilter(settings)]));
      const highpass = createFilter({ type: 'highpass', frequency: FILTER.high[0] });
      const lowpass = createFilter({ type: 'lowpass', frequency: FILTER.low[0] });
      const fader = context.createGain();
      const effects = createEffectChain(context, sum, beatLengths[name]);
      eq.low.connect(eq.mid).connect(eq.high).connect(highpass).connect(lowpass).connect(fader).connect(effects.input);
      return {
        input: eq.low,
        effects,
        set(settings, cross) {
          const time = context.currentTime;
          Object.keys(EQ).forEach((band) => eq[band].gain.setTargetAtTime(toGain(settings[band]), time, GLIDE));
          const { filter } = settings;
          highpass.frequency.setTargetAtTime(between(FILTER.high, Math.max(0, filter)), time, GLIDE);
          lowpass.frequency.setTargetAtTime(between(FILTER.low, Math.max(0, -filter)), time, GLIDE);
          highpass.Q.setTargetAtTime(filter > 0.02 ? FILTER.resonance : 0.7, time, GLIDE);
          lowpass.Q.setTargetAtTime(filter < -0.02 ? FILTER.resonance : 0.7, time, GLIDE);
          fader.gain.setTargetAtTime(settings.fader * settings.fader * crossGain[name](cross), time, GLIDE);
        },
      };
    }

    return { a: createChannel('a'), b: createChannel('b'), analyser, sum };
  }

  Object.assign(window.Studio, { createMixer, crossGain });
})();
