/*
 * Ein umgebauter Song: Blöcke zu vier Takten in eigener Reihenfolge.
 * Ein Teil des Songs hat zwei Blöcke. Wer ihn zweimal hintereinander wählt, hört erst den vorderen, dann den hinteren.
 */
(() => {
  'use strict';

  const { trackGrid, toAudioBuffer, PART_BEATS, tracks } = window.Studio;
  const { BLOCK_BEATS } = trackGrid;

  const HALVES = PART_BEATS / BLOCK_BEATS;
  const FADE = 0.005; // Sekunden, gegen Knacken an den Schnitten

  /**
   * @param {number[]} parts Nummern der Teile, 0 bis 3
   * @returns {{ part: number, beat: number, join: 'start' | 'through' | 'jump' | 'loop' }[]} `join` sagt, wie es zum Block kommt
   */
  function planEdit(parts) {
    let previous = null;
    return parts.map((part) => {
      const isSame = previous?.part === part;
      const half = isSame ? (previous.half + 1) % HALVES : 0;
      const beat = part * PART_BEATS + half * BLOCK_BEATS;
      let join = 'jump';
      if (!previous) join = beat === 0 ? 'start' : 'jump';
      else if (beat === previous.beat + BLOCK_BEATS) join = 'through';
      else if (isSame) join = 'loop';
      previous = { part, half, beat };
      return { part, beat, join };
    });
  }

  const secondsOf = (count) => (count * BLOCK_BEATS * 60) / tracks.a.tempo;

  /** Schneidet die Blöcke aus der Aufnahme und klebt sie aneinander. */
  function renderEdit(context, song, plan) {
    const size = Math.round(secondsOf(1) * song.rate);
    const fade = Math.round(FADE * song.rate);
    const channels = song.channels.map((samples) => {
      const result = new Float32Array(size * plan.length);
      plan.forEach(({ beat, join }, index) => {
        const from = Math.round(((beat * 60) / song.tempo) * song.rate);
        const piece = samples.slice(from, from + size);
        const isCutAfter = plan[index + 1]?.join !== 'through';
        for (let i = 0; i < fade; i++) {
          if (join !== 'through') piece[i] *= i / fade;
          if (isCutAfter) piece[piece.length - 1 - i] *= i / fade;
        }
        result.set(piece, index * size);
      });
      return result;
    });
    return toAudioBuffer(context, channels, song.rate);
  }

  Object.assign(window.Studio, { planEdit, renderEdit, editSeconds: secondsOf });
})();
