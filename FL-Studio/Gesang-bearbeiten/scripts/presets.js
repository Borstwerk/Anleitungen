/* Voreinstellungen der Gesangskette. Ausgangswerte zum Hören, keine Regeln. */
(() => {
  'use strict';

  const PRESETS = {
    pop: {
      label: 'Pop',
      settings: {
        highpass: { isOn: true, frequency: 110 },
        eq: { isOn: true, mud: -8, presence: 4, air: 5 },
        deesser: { isOn: true, threshold: -34 },
        compressor: { isOn: true, threshold: -24, ratio: 4, makeup: 13 },
        reverb: { isOn: true, send: 22, length: 2 },
        delay: { isOn: true, send: 24 },
      },
    },
    rap: {
      label: 'Rap',
      settings: {
        highpass: { isOn: true, frequency: 120 },
        eq: { isOn: true, mud: -9, presence: 6, air: 3 },
        deesser: { isOn: true, threshold: -36 },
        compressor: { isOn: true, threshold: -28, ratio: 6, makeup: 16 },
        reverb: { isOn: true, send: 8, length: 1 },
        delay: { isOn: true, send: 12 },
      },
    },
    ballad: {
      label: 'Ballade',
      settings: {
        highpass: { isOn: true, frequency: 90 },
        eq: { isOn: true, mud: -6, presence: 3, air: 5 },
        deesser: { isOn: true, threshold: -34 },
        compressor: { isOn: true, threshold: -22, ratio: 3, makeup: 11 },
        reverb: { isOn: true, send: 40, length: 3.4 },
        delay: { isOn: true, send: 14 },
      },
    },
  };

  window.Studio.vocalPresets = PRESETS;
})();
