/*
 * Regeln der Tonart-Uhr. Eine Tonart ist eine Zahl von 1 bis 12 und ein Buchstabe: A für Moll, B für Dur.
 * Hier steht, welche Tonarten und Tempi zusammenpassen. Alles andere auf der Seite fragt hier nach.
 */
(() => {
  'use strict';

  const HOURS = 12;
  const STEPS_PER_SEMITONE = 7; // einen Halbton höher heißt auf der Uhr sieben Zahlen weiter
  const TEMPO_RANGE = 0.06; // so weit lässt sich ein Song verstellen, ohne dass es auffällt
  const NAMES = {
    A: ['as-Moll', 'es-Moll', 'b-Moll', 'f-Moll', 'c-Moll', 'g-Moll', 'd-Moll', 'a-Moll', 'e-Moll', 'h-Moll', 'fis-Moll', 'cis-Moll'],
    B: ['H-Dur', 'Fis-Dur', 'Des-Dur', 'As-Dur', 'Es-Dur', 'B-Dur', 'F-Dur', 'C-Dur', 'G-Dur', 'D-Dur', 'A-Dur', 'E-Dur'],
  };

  const parse = (code) => ({ hour: parseInt(code, 10), ring: code.at(-1) });
  const wrap = (hour) => ((((hour - 1) % HOURS) + HOURS) % HOURS) + 1;
  const nameOf = (code) => NAMES[parse(code).ring][parse(code).hour - 1];

  /** Tonart nach dem Verschieben um einige Halbtöne. */
  function shiftCode(code, semitones) {
    const { hour, ring } = parse(code);
    return `${wrap(hour + semitones * STEPS_PER_SEMITONE)}${ring}`;
  }

  /** @returns {'same' | 'partner' | 'neighbour' | 'near' | 'clash'} die ersten drei passen, 'near' ist Geschmackssache */
  function relate(first, second) {
    const a = parse(first);
    const b = parse(second);
    const apart = Math.abs(a.hour - b.hour);
    const distance = Math.min(apart, HOURS - apart);
    if (a.ring === b.ring) return ['same', 'neighbour', 'near'][distance] ?? 'clash';
    return ['partner', 'near'][distance] ?? 'clash';
  }

  const isMatch = (first, second) => ['same', 'partner', 'neighbour'].includes(relate(first, second));

  /** Die Plätze, die zu einer Tonart passen, sie selbst eingeschlossen. */
  function friendsOf(code) {
    const { hour, ring } = parse(code);
    return [code, `${hour}${ring === 'A' ? 'B' : 'A'}`, `${wrap(hour - 1)}${ring}`, `${wrap(hour + 1)}${ring}`];
  }

  /**
   * Wie sich ein Song an ein Tempo angleichen lässt, notfalls halb oder doppelt so schnell gezählt.
   * @returns {{ target: number, change: number, factor: number, isFitting: boolean }} `change` ist die Verstellung als Anteil
   */
  function fitTempo(master, tempo) {
    const options = [1, 0.5, 2].map((factor) => ({ factor, target: master * factor, change: (master * factor) / tempo - 1 }));
    const best = options.reduce((a, b) => (Math.abs(b.change) < Math.abs(a.change) ? b : a));
    return { ...best, isFitting: Math.abs(best.change) <= TEMPO_RANGE };
  }

  window.Studio.keyClock = { HOURS, TEMPO_RANGE, parse, nameOf, shiftCode, relate, isMatch, friendsOf, fitTempo };
})();
