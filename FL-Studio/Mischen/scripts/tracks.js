/* Die sechs Spuren, ihre Grenzen und zwei fertige Mischungen: das Chaos vom Anfang und ein aufgeräumter Vorschlag. */
(() => {
  'use strict';

  /** `lowCut` ist die Grenze in Hertz, `needsLowCut` heißt: Unter der Grenze ist nur Matsch. */
  const tracks = [
    { name: 'kick', label: 'Kick', lowCut: 30, needsLowCut: false },
    { name: 'clap', label: 'Clap', lowCut: 150, needsLowCut: true },
    { name: 'hat', label: 'Hats', lowCut: 400, needsLowCut: true },
    { name: 'bass', label: 'Bass', lowCut: 35, needsLowCut: false },
    { name: 'pad', label: 'Akkorde', lowCut: 250, needsLowCut: true },
    { name: 'lead', label: 'Stimme', lowCut: 150, needsLowCut: true },
  ];

  /** Regelbereiche. `level` und `drive` in Dezibel, `pan` von ganz links bis ganz rechts, `send` in Prozent. */
  const limits = {
    level: { min: -30, max: 6, step: 1 }, pan: { min: -100, max: 100, step: 5 }, send: { min: 0, max: 100, step: 5 },
    master: { min: -24, max: 6, step: 1 }, drive: { min: 0, max: 12, step: 1 },
  };

  const track = (level, settings) => ({ level, pan: 0, send: 0, hasLowCut: false, isCompressed: false, isMuted: false, isSolo: false, ...settings });
  const master = (settings) => ({ level: 0, drive: 0, isMono: false, isLimited: false, ...settings });

  const mixes = {
    chaos: {
      kick: track(0), clap: track(0), hat: track(0), bass: track(3, { send: 30 }), pad: track(2, { send: 40 }), lead: track(-6), master: master(),
    },
    tidy: {
      kick: track(-4), clap: track(-9, { hasLowCut: true, send: 15, pan: 10 }), hat: track(-13, { hasLowCut: true, pan: 45 }),
      bass: track(-7, { isCompressed: true }), pad: track(-12, { hasLowCut: true, send: 30, pan: -45 }),
      lead: track(-4, { hasLowCut: true, isCompressed: true, send: 20 }), master: master({ isLimited: true, drive: 5 }),
    },
  };

  /** Unabhängige Kopie, damit Änderungen die Vorlage nicht treffen. */
  const copyMix = (mix) => Object.fromEntries(Object.entries(mix).map(([name, settings]) => [name, { ...settings }]));

  /** Stumm geschaltete Spuren schweigen. Sobald eine auf Solo steht, schweigen auch alle anderen. */
  function isAudible(mix, name) {
    const hasSolo = tracks.some((entry) => mix[entry.name].isSolo);
    return !mix[name].isMuted && (!hasSolo || mix[name].isSolo);
  }

  Object.assign(window.Studio, { tracks, limits, mixes, copyMix, isAudible });
})();
