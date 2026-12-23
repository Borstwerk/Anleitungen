/*
 * Klänge der drei Projekte. Vier stammen unverändert aus den Rezepten der Station Sounddesign,
 * denn darauf verweisen die Bauschritte. Die übrigen sind so einfach, dass der Schritt sie selbst erklärt.
 * `channel` ist der Platz im Mischpult: Pegel, Panorama, Hall und Echo.
 */
(() => {
  'use strict';

  const { recipes, initialPatch } = window.Studio;

  const osc = (wave, coarse = 0, mix = 0) => ({ wave, coarse, fine: 0, mix });
  const silent = osc('sine');
  const patch = (settings) => ({ ...initialPatch, resonance: 0, ...settings });

  const sounds = {
    bell: {
      patch: patch({ oscillators: [osc('sine'), osc('triangle', 12, 30), silent], cutoff: 6000, attack: 0.002, decay: 0.7, sustain: 0, release: 0.4 }),
      channel: { gain: 0.62, reverb: 0.45, delay: 0.25 },
    },
    pad: { patch: recipes.pad.patch, channel: { gain: 0.38, reverb: 0.5 } },
    boom: { patch: recipes.boom.patch, channel: { gain: 1.25 } },
    pluck: { patch: recipes.pluck.patch, channel: { gain: 0.42, reverb: 0.2, delay: 0.15 } },
    offbeat: {
      patch: patch({ oscillators: [osc('saw'), osc('square', -12, 40), silent], cutoff: 600, resonance: 2, attack: 0.004, sustain: 0.85, release: 0.06 }),
      channel: { gain: 0.8 },
    },
    lead: { patch: recipes.lead.patch, channel: { gain: 0.36, reverb: 0.4, delay: 0.3 } },
    keys: {
      patch: patch({ oscillators: [osc('sine'), osc('triangle', 12, 15), silent], cutoff: 2400, attack: 0.005, decay: 1.4, sustain: 0.25, release: 0.5 }),
      channel: { gain: 0.5, reverb: 0.25 },
    },
    round: {
      patch: patch({ oscillators: [osc('sine'), osc('triangle', 0, 25), silent], cutoff: 700, attack: 0.008, decay: 0.8, sustain: 0.7, release: 0.1, isMono: true, glide: 0.02 }),
      channel: { gain: 0.8 },
    },
    flute: {
      patch: patch({ oscillators: [osc('triangle'), osc('sine', 12, 15), silent], cutoff: 3000, attack: 0.05, sustain: 0.8, release: 0.25, lfoTarget: 'pitch', lfoRate: 4.6, lfoDepth: 15 }),
      channel: { gain: 0.42, reverb: 0.5, delay: 0.25 },
    },
  };

  window.Studio.kitSounds = sounds;
})();
