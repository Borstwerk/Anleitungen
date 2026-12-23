/*
 * Alle Regler des Klangwerks: Bereich, Skala, Anzeige und wo der Regler in FL Studio sitzt.
 * Labor, Drehknöpfe und Steckbriefe lesen dieselbe Liste.
 */
(() => {
  'use strict';

  const number = (value, digits = 0) => value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const signed = (value) => (value > 0 ? `+${number(value)}` : number(value).replace('-', '−'));

  const FORMATS = {
    frequency: (value) => (value < 1000 ? `${number(value)} Hz` : `${number(value / 1000, 1)} kHz`),
    time: (value) => (value < 1 ? `${number(value * 1000)} ms` : `${number(value, 2)} s`),
    glide: (value) => (value ? `${number(value * 1000)} ms` : 'aus'),
    share: (value) => `${number(value * 100)} %`,
    percent: (value) => `${number(value)} %`,
    decibels: (value) => `${number(value)} dB`,
    octaves: (value) => (value ? `${number(value, 1)} Okt.` : 'aus'),
    semitones: (value) => (value ? `${signed(value)} HT` : '0 HT'),
    cents: (value) => `${signed(value)} ct`,
    hertz: (value) => `${number(value, 1)} Hz`,
  };

  const TIME = { min: 0.002, max: 4, scale: 'log', format: FORMATS.time };

  const PARAMETERS = {
    cutoff: { label: 'Cutoff', min: 40, max: 16000, scale: 'log', format: FORMATS.frequency },
    resonance: { label: 'Resonanz', min: 0, max: 20, format: FORMATS.decibels },
    filterAmount: { label: 'Menge', knobLabel: 'Filter-Hub', min: 0, max: 6, format: FORMATS.octaves },
    filterAttack: { label: 'Attack', ...TIME },
    filterDecay: { label: 'Decay', ...TIME },
    attack: { label: 'Attack', ...TIME },
    decay: { label: 'Decay', ...TIME },
    sustain: { label: 'Sustain', min: 0, max: 1, format: FORMATS.share },
    release: { label: 'Release', ...TIME },
    pitchAmount: { label: 'Menge', min: 0, max: 24, step: 1, format: FORMATS.semitones },
    pitchDecay: { label: 'Decay', ...TIME },
    lfoRate: { label: 'Tempo', knobLabel: 'LFO-Tempo', min: 0.1, max: 12, scale: 'log', format: FORMATS.hertz },
    lfoDepth: { label: 'Stärke', knobLabel: 'LFO-Stärke', min: 0, max: 100, format: FORMATS.percent },
    glide: { label: 'Glide', min: 0, max: 0.4, format: FORMATS.glide },
  };

  const OSCILLATOR_PARAMETERS = {
    coarse: { label: 'Coarse', min: -24, max: 24, step: 1, format: FORMATS.semitones },
    fine: { label: 'Fine', min: -50, max: 50, step: 1, format: FORMATS.cents },
    mix: { label: 'Mix Level', min: 0, max: 100, step: 1, format: FORMATS.percent },
  };

  const CHOICES = {
    wave: { sine: 'Sinus', triangle: 'Dreieck', square: 'Rechteck', saw: 'Sägezahn', noise: 'Rauschen' },
    filterType: { lowpass: 'Tiefpass (LP)', highpass: 'Hochpass (HP)', bandpass: 'Bandpass (BP)' },
    lfoTarget: { none: 'aus', cutoff: 'Filter (Wobble)', pitch: 'Tonhöhe (Vibrato)', volume: 'Lautstärke (Tremolo)' },
    lfoWave: { sine: 'Sinus', triangle: 'Dreieck', square: 'Rechteck' },
  };

  /** Reglerstellung zwischen 0 und 1. */
  function toPosition({ min, max, scale }, value) {
    const share = scale === 'log' ? Math.log(Math.max(value, min) / min) / Math.log(max / min) : (value - min) / (max - min);
    return Math.min(1, Math.max(0, share));
  }

  function fromPosition({ min, max, scale, step }, position) {
    const share = Math.min(1, Math.max(0, position));
    const value = scale === 'log' ? min * (max / min) ** share : min + (max - min) * share;
    return step ? Math.round(value / step) * step : value;
  }

  window.Studio.parameters = { PARAMETERS, OSCILLATOR_PARAMETERS, CHOICES, toPosition, fromPosition };
})();
