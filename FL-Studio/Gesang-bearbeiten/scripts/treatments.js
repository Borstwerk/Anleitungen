/* Hörvergleiche für die Handgriffe vor den Effekten. Jede Fassung entsteht erst, wenn sie gebraucht wird. */
(() => {
  'use strict';

  const { takes, singer } = window.Studio;
  const { RATE, PARTS } = takes;

  const everywhere = (part) => PARTS.map(() => part);
  const CRISP_CUTS = [0.62, 1.98, 3.2, 4.42]; // Sekunden, mitten in gehaltenen Vokalen
  const GAP = 0.3;

  /** Lauteste Stelle in den nächsten 15 Millisekunden. Dort ist der Sprung am größten. */
  function findPeak(samples, start) {
    let peak = start;
    for (let i = start; i < start + 0.015 * RATE; i++) if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i;
    return peak;
  }

  /** Gesummt statt gesungen: In einer dunklen Stimme ist das Knacken eines Schnitts deutlich zu hören. */
  async function hum() {
    const voice = await takes.renderVoice({ sharpness: 0 });
    return singer.render(takes.LENGTH, (context, destination) => {
      const source = context.createBufferSource();
      source.buffer = window.Studio.toAudioBuffer(context, [voice], RATE);
      source.connect(singer.filter(context, 'lowpass', 900, 0, singer.filter(context, 'lowpass', 900, 0, singer.gain(context, 1.5, destination))));
      source.start();
    });
  }

  /** Schneidet Lücken in die Stimme. Ohne Blende springt die Welle auf null, das knackt. */
  async function cutGaps(fade) {
    const samples = (await hum()).slice();
    CRISP_CUTS.forEach((time) => {
      const from = findPeak(samples, Math.round(time * RATE));
      const to = from + Math.round(GAP * RATE);
      for (let i = from; i < to; i++) {
        const distance = Math.min(i - from, to - i) / RATE;
        samples[i] *= Math.max(0, 1 - distance / fade);
      }
    });
    return [samples];
  }

  async function sing(options, backing) {
    const voice = await takes.renderVoice(options);
    return [backing ? takes.mix(voice, backing) : voice];
  }

  /** Zwei weitere Takes, leicht verstimmt und versetzt, links und rechts leiser dazu. */
  async function double(backing) {
    const lead = await takes.renderVoice();
    const sides = await Promise.all([{ cents: -9, delay: 0.018 }, { cents: 8, delay: 0.026 }].map((part) => takes.renderVoice({ parts: everywhere(part) })));
    return sides.map((side) => takes.mix(lead, side.map((value) => value * 0.6), backing));
  }

  const OFF_KEY = [-45, 38, -50, -40].map((cents) => ({ cents }));
  const OFF_BEAT = [0.11, 0.13, 0.09, 0.12].map((delay) => ({ delay }));

  /** Name der Fassung: berechnet ihre Kanäle. `backing` ist der Beat, damit Takt und Tonhöhe hörbar werden. */
  const TREATMENTS = {
    'noise:before': () => sing({ noise: 0.07 }),
    'noise:after': () => sing(),
    'breath:before': () => sing({ parts: everywhere({ breath: 0.5 }) }),
    'breath:after': () => sing({ parts: everywhere({ breath: 0.1 }) }),
    'cut:before': () => cutGaps(0.0001),
    'cut:after': () => cutGaps(0.03),
    'timing:before': (backing) => sing({ parts: OFF_BEAT }, backing),
    'timing:after': (backing) => sing({}, backing),
    'pitch:before': (backing) => sing({ parts: OFF_KEY }, backing),
    'pitch:after': (backing) => sing({}, backing),
    'pitch:hard': (backing) => sing({ isHard: true }, backing),
    'double:before': (backing) => sing({}, backing),
    'double:after': double,
  };

  window.Studio.renderTreatment = (name, backing) => TREATMENTS[name](backing);
})();
