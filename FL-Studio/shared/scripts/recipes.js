/*
 * Acht Rezepte als Reglerstellungen, dazu Steckbrief und Phrase.
 * `mix` rechnet wie in 3x Osc: Oszillator 2 nimmt seinen Anteil von 1 weg, Oszillator 3 von beiden.
 * `level` gleicht die Lautstärke der Rezepte an, gemessen, siehe README.
 */
(() => {
  'use strict';

  const osc = (wave, coarse = 0, fine = 0, mix = 0) => ({ wave, coarse, fine, mix });

  const INITIAL = {
    oscillators: [osc('saw'), osc('saw'), osc('square')],
    filterType: 'lowpass', cutoff: 2000, resonance: 1,
    filterAmount: 0, filterAttack: 0.005, filterDecay: 0.3,
    attack: 0.005, decay: 0.3, sustain: 0.8, release: 0.2,
    pitchAmount: 0, pitchDecay: 0.08,
    lfoTarget: 'none', lfoWave: 'sine', lfoRate: 4, lfoDepth: 0,
    isMono: false, glide: 0, octave: 4, level: 1,
  };

  /** Phrasen als [Ton, Beginn, Länge] in Schlägen, Ton relativ zum C der Oktave. Jede dauert acht Schläge. */
  const PHRASES = {
    bass: [[0, 0, 1.4], [0, 1.5, 0.4], [3, 2, 1], [-2, 3, 0.9], [0, 4, 1.4], [0, 5.5, 0.4], [7, 6, 0.9], [5, 7, 0.9]],
    boom: [[0, 0, 1.8], [0, 2, 0.9], [7, 2.75, 1.3], [5, 4, 1.8], [0, 6, 0.6], [-2, 6.5, 1.4]],
    wobble: [[0, 0, 2], [0, 2, 1], [3, 3, 1], [-2, 4, 2], [-5, 6, 2]],
    arpeggio: [0, 3, 7, 10, 12, 10, 7, 3, -2, 2, 5, 10, 14, 10, 5, 2].map((note, index) => [note, index * 0.5, 0.4]),
    pad: [[0, 0, 3.8], [3, 0, 3.8], [7, 0, 3.8], [-2, 4, 3.8], [2, 4, 3.8], [5, 4, 3.8]],
    lead: [[0, 0, 1.1], [2, 1, 0.6], [3, 1.5, 1.1], [7, 2.5, 1.6], [5, 4, 0.6], [3, 4.5, 0.6], [2, 5, 1.1], [0, 6, 1.8]],
    brass: [[0, 0, 0.9], [3, 1, 0.9], [7, 2, 1.9], [5, 4, 0.9], [3, 5, 0.9], [2, 6, 1.9]],
  };

  const recipe = (patch) => ({ ...INITIAL, ...patch });

  const RECIPES = {
    sub: {
      name: 'Sub-Bass', phrase: 'bass',
      about: 'Fast reiner Sinus. Du spürst ihn mehr, als du ihn hörst, kleine Lautsprecher verschlucken ihn. Ein Hauch der Oktave darüber macht ihn dort hörbar.',
      facts: { source: 'Sinus, leise die Oktave darüber', filter: 'Tiefpass, weit unten', shape: 'sofort da, hält, stoppt schnell', motion: 'Mono, kurzes Glide', use: 'Fundament unter der Kick' },
      patch: recipe({ level: 0.9, oscillators: [osc('sine'), osc('sine', 12, 0, 8), osc('square')], cutoff: 400, resonance: 0, decay: 0.2, sustain: 0.95, release: 0.08, isMono: true, glide: 0.03, octave: 2 }),
    },
    boom: {
      name: '808', phrase: 'boom',
      about: 'Sinus, dessen Tonhöhe am Anfang blitzschnell um eine Oktave fällt. Das gibt den Klick. Danach klingt er lang aus und gleitet zum nächsten Ton.',
      facts: { source: 'Sinus mit etwas Dreieck', filter: 'Tiefpass, mittel', shape: 'langer Decay, kein Sustain', motion: 'Tonhöhe fällt, Mono, Glide', use: 'Trap, Drill, Hip-Hop' },
      patch: recipe({ level: 1.15, oscillators: [osc('sine'), osc('triangle', 0, 0, 15), osc('square')], cutoff: 900, resonance: 0, attack: 0.002, decay: 1.2, sustain: 0, release: 0.3, pitchAmount: 12, pitchDecay: 0.06, isMono: true, glide: 0.09, octave: 2 }),
    },
    reese: {
      name: 'Reese-Bass', phrase: 'bass',
      about: 'Zwei verstimmte Sägezähne schweben gegeneinander, ein langsamer LFO bewegt das Filter. Dunkel und unruhig.',
      facts: { source: 'zwei verstimmte Sägezähne, ein dritter eine Oktave tiefer', filter: 'Tiefpass, etwas Resonanz', shape: 'hält', motion: 'langsamer LFO auf dem Filter', use: 'Drum & Bass, Dubstep' },
      patch: recipe({ level: 1.35, oscillators: [osc('saw', 0, -14), osc('saw', 0, 14, 50), osc('saw', -12, 0, 25)], cutoff: 700, resonance: 3, attack: 0.01, sustain: 0.9, release: 0.15, lfoTarget: 'cutoff', lfoWave: 'triangle', lfoRate: 0.3, lfoDepth: 35, isMono: true, glide: 0.05, octave: 2 }),
    },
    wobble: {
      name: 'Wobble-Bass', phrase: 'wobble',
      about: 'Ein schneller LFO reißt das Filter auf und zu, viel Resonanz macht jede Bewegung hörbar. Bei 120 BPM sind 4 Hz genau Achtel.',
      facts: { source: 'Sägezahn und Rechteck', filter: 'Tiefpass weit unten, viel Resonanz', shape: 'hält', motion: 'schneller LFO auf dem Filter, im Takt', use: 'Dubstep, Riddim' },
      patch: recipe({ level: 0.95, oscillators: [osc('saw'), osc('square', -12, 0, 40), osc('saw', 0, 7, 20)], cutoff: 350, resonance: 10, decay: 0.2, sustain: 1, release: 0.1, lfoTarget: 'cutoff', lfoRate: 4, lfoDepth: 85, isMono: true, octave: 2 }),
    },
    pluck: {
      name: 'Pluck', phrase: 'arpeggio',
      about: 'Die Lautstärke hat kein Sustain, und das Filter öffnet nur einen Moment. Klingt gezupft.',
      facts: { source: 'Sägezahn, Rechteck eine Oktave höher', filter: 'Tiefpass, ganz unten', shape: 'kein Sustain, kurze Filter-Hüllkurve', motion: 'keine', use: 'House, Arpeggios' },
      patch: recipe({ level: 1.6, oscillators: [osc('saw'), osc('square', 12, 0, 30), osc('saw', 0, 8, 20)], cutoff: 250, resonance: 6, filterAmount: 5, filterAttack: 0.002, filterDecay: 0.22, attack: 0.002, decay: 0.35, sustain: 0, release: 0.25 }),
    },
    pad: {
      name: 'Pad', phrase: 'pad',
      about: 'Blendet langsam ein und klingt lange nach. Drei verstimmte Sägezähne machen es breit, ein sehr langsamer LFO lässt es atmen.',
      facts: { source: 'drei verstimmte Sägezähne', filter: 'Tiefpass, mittel', shape: 'langer Attack, langer Release', motion: 'sehr langsamer LFO auf dem Filter', use: 'Flächen im Hintergrund' },
      patch: recipe({ level: 0.95, oscillators: [osc('saw', 0, -10), osc('saw', 0, 10, 50), osc('saw', 12, 4, 25)], cutoff: 1300, attack: 0.9, decay: 1, release: 1.6, lfoTarget: 'cutoff', lfoRate: 0.2, lfoDepth: 20 }),
    },
    lead: {
      name: 'Lead', phrase: 'lead',
      about: 'Hell und durchsetzungsfähig, mit Vibrato und Glide. Muss sich gegen alles andere behaupten.',
      facts: { source: 'Sägezahn, Rechteck eine Oktave höher', filter: 'Tiefpass, weit offen', shape: 'hält', motion: 'Vibrato, Mono, Glide', use: 'Hauptmelodie' },
      patch: recipe({ level: 1.45, oscillators: [osc('saw'), osc('square', 12, 0, 30), osc('saw', 0, 12, 25)], cutoff: 3200, resonance: 4, attack: 0.01, sustain: 0.85, lfoTarget: 'pitch', lfoRate: 5.5, lfoDepth: 25, isMono: true, glide: 0.08, octave: 5 }),
    },
    brass: {
      name: 'Brass', phrase: 'brass',
      about: 'Das Filter öffnet etwas langsamer als beim Pluck. So entsteht das „Bwaa“ von Blechbläsern, bekannt aus dem Synthpop der 80er.',
      facts: { source: 'zwei verstimmte Sägezähne', filter: 'Tiefpass, unten', shape: 'Filter-Hüllkurve mit etwas Attack', motion: 'keine', use: 'Akzente, Synthpop' },
      patch: recipe({ level: 1.2, oscillators: [osc('saw', 0, -6), osc('saw', 0, 6, 50), osc('square')], cutoff: 500, resonance: 2, filterAmount: 3, filterAttack: 0.08, filterDecay: 0.45, attack: 0.06, decay: 0.5, sustain: 0.75, release: 0.25 }),
    },
  };

  Object.assign(window.Studio, { recipes: RECIPES, phrases: PHRASES, initialPatch: INITIAL });
})();
