/* Ohrproben: je zwei Klänge, die sich in einem Baustein unterscheiden, gespielt mit denselben Tönen. */
(() => {
  'use strict';

  const { recipes, initialPatch } = window.Studio;

  const osc = (wave, fine = 0, mix = 0) => ({ wave, coarse: 0, fine, mix });
  const single = (wave) => [osc(wave), osc('saw'), osc('square')];
  const plain = { ...initialPatch, oscillators: single('saw'), cutoff: 16000, resonance: 0, sustain: 0.9, octave: 3, level: 0.8 };

  /** Töne als [Halbtöne über C, Beginn, Länge] in Schlägen. */
  const LINE = [[0, 0, 0.9], [3, 1, 0.9], [7, 2, 1.8]];
  const LONG = [[0, 0, 3.5]];
  const LEGATO = [[0, 0, 1.1], [7, 1, 1.1], [3, 2, 1.8]];

  const pair = (notes, a, b) => ({ a: { patch: { ...plain, ...a }, notes }, b: { patch: { ...plain, ...b }, notes } });

  window.Studio.demos = {
    wave: pair(LINE, { oscillators: single('sine'), level: 1.1 }, {}),
    filter: pair(LINE, {}, { cutoff: 320, resonance: 3, level: 1.1 }),
    detune: pair(LONG, { cutoff: 3000 }, { level: 1.1, cutoff: 3000, oscillators: [osc('saw', -14), osc('saw', 14, 50), osc('square')] }),
    envelope: pair(LINE, { level: 1.3, cutoff: 2500, attack: 0.002, decay: 0.3, sustain: 0 }, { cutoff: 2500, attack: 0.45, release: 0.6 }),
    lfo: pair([[0, 0, 3.5]], { ...recipes.wobble.patch, lfoTarget: 'none', cutoff: 700 }, recipes.wobble.patch),
    glide: pair(LEGATO, { cutoff: 2500 }, { cutoff: 2500, isMono: true, glide: 0.18 }),
  };
})();
