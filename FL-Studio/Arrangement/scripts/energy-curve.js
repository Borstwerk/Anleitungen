/*
 * Die Energiekurve eines Songs, zugleich die Strecke der Achterbahn.
 * Innerhalb eines Abschnitts folgt sie den Spuren, an den Grenzen den Übergängen:
 * Riser und Snare-Roll ziehen sie über den nächsten Abschnitt hinaus, Stille reißt eine Lücke.
 */
(() => {
  'use strict';

  const { energyOf, barsOf } = window.Studio.songForm;

  const OVERSHOOT = 1.8;
  /** Länge von Anstieg und Gefälle: in Takten, in langen Songs als Anteil am Ganzen, damit keine Klippen entstehen. */
  const SLOPES = {
    climb: { bars: 1.5, share: 0.02 }, tenseClimb: { bars: 5, share: 0.05 },
    fall: { bars: 2, share: 0.035 }, softFall: { bars: 4, share: 0.07 },
  };
  const LIMIT = { climb: 0.6, fall: 0.4 }; // Anteil am Abschnitt, damit sich beide nicht überschneiden
  // Echte Stille dauert nur zwei Schläge. Im ganzen Song wäre die Lücke unsichtbar, deshalb eine Mindestbreite.
  const GAP = { bars: 0.5, share: 0.03 };

  const smooth = (share) => {
    const x = Math.min(Math.max(share, 0), 1);
    return x * x * (3 - 2 * x);
  };

  const isTense = ({ exit }) => exit.includes('riser') || exit.includes('roll');

  /** @returns {{ total, starts, gaps, heightAt(bar): number, sectionAt(bar): number }} Höhe in Energiepunkten */
  function createEnergyCurve(sections) {
    const total = barsOf(sections);
    const starts = [];
    sections.reduce((start, { bars }) => { starts.push(start); return start + bars; }, 0);
    const levels = sections.map(energyOf);
    /** Höhe der Kuppe zwischen einem Abschnitt und dem nächsten. */
    const crests = levels.slice(1).map((next, index) => (
      Math.max(levels[index], next) + (isTense(sections[index]) ? OVERSHOOT : 0)));

    const lengthOf = ({ bars, share }, limit = Infinity) => Math.min(Math.max(bars, total * share), limit);
    const gapWidth = lengthOf(GAP);
    const gaps = starts.slice(1)
      .map((start) => ({ from: start - gapWidth, to: start }))
      .filter((_, index) => sections[index].exit.includes('silence'));

    function sectionAt(bar) {
      const index = starts.findLastIndex((start) => start <= bar);
      return Math.max(index, 0);
    }

    function heightAt(bar) {
      const index = sectionAt(bar);
      const { bars } = sections[index];
      const level = levels[index];
      const passed = bar - starts[index];
      let height = level;
      if (index < crests.length) {
        const climb = lengthOf(isTense(sections[index]) ? SLOPES.tenseClimb : SLOPES.climb, bars * LIMIT.climb);
        height += (crests[index] - level) * smooth(1 - (bars - passed) / climb);
      }
      if (index > 0) {
        const isSoft = sections[index - 1].exit.includes('downlifter');
        const fall = lengthOf(isSoft ? SLOPES.softFall : SLOPES.fall, bars * LIMIT.fall);
        height += (crests[index - 1] - level) * smooth(1 - passed / fall);
      }
      return height;
    }

    return { total, starts, gaps, heightAt, sectionAt };
  }

  Object.assign(window.Studio, { createEnergyCurve, CURVE_TOP: window.Studio.songForm.MAX_ENERGY + OVERSHOOT });
})();
