/*
 * Wo eine Spielfigur steht. Sie hüpft mit jedem Schlag ein Feld weiter und springt in hohem Bogen, wenn der Song springt.
 * Beide Ansichten zeichnen dieselbe Stelle: `col` in Schlägen vom Zeilenanfang, `row` als Zeile, `lift` als Höhe.
 */
(() => {
  'use strict';

  const { trackGrid, PART_BEATS } = window.Studio;

  const JUMP = { time: 0.34, height: 2.6 };
  const HOP = 0.3;
  const TAKE_OFF = 0.45; // so lange bleibt sie auf dem Feld stehen, in Schlägen
  const LAST = trackGrid.totalBeats - 1;

  const smooth = (share) => share * share * (3 - 2 * share);
  const mix = (from, to, share) => ({ col: from.col + (to.col - from.col) * share, row: from.row + (to.row - from.row) * share });
  /** Mitte eines Feldes. Krumme Stellen liegen zwischen zwei Feldern. */
  const cellOf = (beat) => ({ col: (beat % PART_BEATS) + 0.5, row: Math.floor(beat / PART_BEATS) });

  function createHopper() {
    let shown = null;
    let field = null;
    let expected = null; // Feld, auf das sie ohne Sprung als nächstes kommt
    let jump = null;

    function nextField(current, region) {
      if (region && current + 1 >= region.end - 1e-3) return Math.floor(region.start + 1e-3);
      return Math.min(current + 1, LAST);
    }

    /**
     * @param {number} beat
     * @param {{ isRunning: boolean, region: { start, end } | null, now: number }} state `now` in Sekunden
     * @returns {{ col: number, row: number, lift: number }}
     */
    function place(beat, { isRunning, region, now }) {
      const current = Math.floor(beat + 1e-3);
      const next = nextField(current, region);
      if (field !== null && current !== field && current !== expected) jump = { from: shown, at: now };
      field = current;
      expected = next;
      const step = isRunning ? smooth(Math.min(Math.max((beat - current - TAKE_OFF) / (1 - TAKE_OFF), 0), 1)) : 0;
      let point = mix(cellOf(current), cellOf(next), step);
      const isFar = Math.abs(next - current) > 1;
      let lift = Math.sin(step * Math.PI) * (isFar ? HOP * 3 : HOP);
      const share = jump ? (now - jump.at) / JUMP.time : 1;
      if (share < 1) {
        point = mix(jump.from, point, smooth(share));
        lift = Math.max(lift, Math.sin(share * Math.PI) * JUMP.height);
      } else jump = null;
      shown = { ...point, lift };
      return shown;
    }

    return {
      place,
      /** Stellt sie ohne Sprung an einen neuen Platz. */
      reset() { shown = field = expected = jump = null; },
      get isJumping() { return Boolean(jump); },
    };
  }

  Object.assign(window.Studio, { createHopper, cellOf });
})();
