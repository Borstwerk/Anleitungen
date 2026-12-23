/*
 * Der Song als Daten: vier Takte zu 16 Schritten, eine Spur pro Station.
 * Hier steht nur, WAS gespielt wird. Wie es klingt, steht in synth.js.
 *
 * Ein Ereignis: { bar, step, length, notes, velocity, voice }
 *   length in Schritten, notes als MIDI-Nummern, velocity 0 bis 1.
 */
(() => {
  'use strict';

  const BARS = 4;
  const STEPS_PER_BAR = 16;
  const VELOCITIES = { g: 0.3, x: 0.65, X: 1 };
  const CLAP_TRIM = 1.7; // Der Clap fällt immer auf eine Kick und ginge sonst neben ihr unter.

  /** Schlagzeug-Schreibweise: „X“ laut, „x“ normal, „g“ leise, „.“ Pause. Ein Takt oder vier. */
  function drums(voice, ...patterns) {
    const events = [];
    for (let bar = 0; bar < BARS; bar++) {
      const pattern = patterns[bar % patterns.length];
      [...pattern].forEach((symbol, step) => {
        if (symbol === '.') return;
        events.push({ bar, step, length: 1, notes: [], velocity: VELOCITIES[symbol], voice });
      });
    }
    return events;
  }

  /** Noten-Schreibweise: pro Takt eine Liste aus [Schritt, Länge, Note(n), Lautstärke]. */
  function notes(voice, bars) {
    return bars.flatMap((bar, index) =>
      bar.map(([step, length, pitch, velocity = 0.8]) => (
        { bar: index, step, length, notes: [pitch].flat(), velocity, voice }
      )));
  }

  const chords = {
    dm9: [53, 57, 60, 64],
    g13: [53, 57, 59, 64],
    cmaj9: [52, 55, 59, 62],
    am9: [55, 59, 60, 64],
  };
  const progression = [chords.dm9, chords.g13, chords.cmaj9, chords.am9];
  const bassRoots = [38, 43, 36, 45];

  const chordRhythm = [[0, 2.5, 0.85], [3, 1.5, 0.6], [6, 3, 0.75], [11, 1.5, 0.55]];
  const bassRhythm = [[0, 2, 0, 1], [3, 1, 0, 0.7], [6, 1.5, 12, 0.8], [8, 1.5, 0, 0.85], [11, 1, 7, 0.7], [14, 1.5, 12, 0.75]];
  const arpeggioOrder = [0, 2, 1, 3, 2, 0, 3, 1];

  const melody = [
    [[0, 3, 69], [4, 2, 72], [7, 3, 74], [12, 3.5, 76, 0.9]],
    [[0, 4, 74], [6, 2, 71], [8, 2, 69, 0.7], [12, 3.5, 67]],
    [[0, 3, 67, 0.7], [4, 2, 69], [7, 4, 71, 0.9], [12, 3, 74]],
    [[0, 5, 72, 0.9], [8, 2, 71, 0.7], [10, 5, 69]],
  ];

  const patterns = [
    drums('kick', 'X...X...X...X...', 'X...X...X...X...', 'X...X...X...X...', 'X...X...X...X.g.'),
    drums('rim', '...x......x.....', '...x......x..g..'),
    drums('clap', '....X.......X...', '....X.......X..g').map((event) => ({ ...event, trim: CLAP_TRIM })),
    drums('hat', 'x.gxg.xgx.gxg.xx'),
    notes('piano', progression.map((chord) =>
      chordRhythm.map(([step, length, velocity]) => [step, length, chord, velocity]))),
    notes('bass', bassRoots.map((root) =>
      bassRhythm.map(([step, length, interval, velocity]) => [step, length, root + interval, velocity]))),
    [
      ...drums('openHat', '..x...x...x...x.'),
      { bar: 0, step: 0, length: 16, notes: [], velocity: 0.8, voice: 'crash' },
      ...drums('snare', '................', '................', '................', '..........gxgxxX'),
    ],
    [
      ...drums('congaHigh', '..x..x....x..x..', '..x..x....x.xx..'),
      ...drums('congaLow', '.......x.......x', '.......xx......x'),
      ...drums('shaker', 'xgxgxgxgxgxgxgxg'),
    ],
    notes('choir', [
      [[0, 16, [57, 64], 0.7]], [[0, 16, [59, 64], 0.7]],
      [[0, 16, [55, 62], 0.7]], [[0, 16, [57, 60], 0.7]],
    ]),
    notes('chop', [
      [[2, 1, 76], [3, 1, 76, 0.6], [6, 1.5, 72], [10, 1, 74]],
      [[2, 1, 74], [6, 1.5, 71], [9, 1, 69, 0.6]],
      [[2, 1, 74], [3, 1, 74, 0.6], [6, 1.5, 71], [10, 1, 67]],
      [[2, 1, 72], [6, 1.5, 69], [13, 1, 72, 0.6], [14, 1, 74, 0.7]],
    ]),
    notes('pluck', progression.map((chord) =>
      Array.from({ length: STEPS_PER_BAR }, (_, step) => (
        [step, 1, chord[arpeggioOrder[step % arpeggioOrder.length]] + 24, step % 3 === 0 ? 0.8 : 0.45])))),
    [], // Station 12 ist der Mix selbst, siehe setMastered() in synth.js.
    [
      ...notes('brass', progression.map((chord, bar) => {
        const chop = chord.map((note) => note + 12);
        return bar % 2 === 0
          ? [[4, 1, chop, 0.7], [5, 0.6, chop, 0.4], [14, 1.5, chop, 0.8]]
          : [[7, 1, chop, 0.7], [10, 0.6, chop, 0.5], [12, 1, chop, 0.6]];
      })),
      ...Array.from({ length: BARS }, (_, bar) => (
        { bar, step: 0, length: 16, notes: [], velocity: 1, voice: 'crackle' })),
    ],
    notes('lead', melody),
    [
      ...notes('strings', [[[0, 16, 81]], [[0, 16, 79]], [[0, 16, 76]], [[0, 10, 76], [10, 6, 79]]]),
      { bar: 3, step: 0, length: 16, notes: [], velocity: 0.7, voice: 'riser' },
    ],
  ];

  /** Station 12 ist keine Spur. Ihre Taste spielt deshalb viele Spuren auf einmal, mit Hall und Sidechain. */
  const mixMoment = [
    { voice: 'kick' }, { voice: 'clap' }, { voice: 'crash', length: 8 }, { voice: 'bass', notes: [38], length: 6 },
    { voice: 'piano', notes: chords.dm9, length: 6 }, { voice: 'choir', notes: [57, 64], length: 8 }, { voice: 'lead', notes: [76], length: 6 },
  ];

  /** Was erklingt, wenn man eine Taste von Hand drückt: ein typischer Moment der Spur, ein Klang oder mehrere zugleich. */
  const keySounds = [
    { voice: 'kick' }, { voice: 'rim' }, { voice: 'clap', trim: CLAP_TRIM }, { voice: 'hat' },
    { voice: 'piano', notes: chords.dm9, length: 4 }, { voice: 'bass', notes: [38], length: 3 },
    { voice: 'crash', length: 8 }, { voice: 'congaHigh' },
    { voice: 'choir', notes: [57, 64], length: 6 }, { voice: 'chop', notes: [76], length: 1.5 },
    { voice: 'pluck', notes: [77], length: 1 }, mixMoment,
    { voice: 'brass', notes: [65, 69, 72, 76], length: 1.5 }, { voice: 'lead', notes: [76], length: 4 },
    { voice: 'strings', notes: [81], length: 6 }, { voice: 'bell', notes: [88], length: 4 },
  ];

  const MIX_TRACK = 11;
  const TRACK_COUNT = patterns.length;
  const BREAK_START = 24;
  const BREAK_END = 28;
  const SONG_BARS = 32;
  const BREAK_TRACKS = [4, 8, 9, 10, 11, 12, 13];

  /**
   * Bauplan des fertigen Songs: Takt für Takt kommt eine Station dazu, dann läuft alles zusammen,
   * dann eine Pause ohne Schlagzeug. Danach springt der Song zurück an die Stelle, an der alles spielt.
   */
  function songTracksAt(bar) {
    const position = bar < SONG_BARS ? bar : TRACK_COUNT + ((bar - SONG_BARS) % (SONG_BARS - TRACK_COUNT - 1)) + 1;
    if (position >= BREAK_START && position < BREAK_END) return BREAK_TRACKS;
    const count = Math.min(position + 1, TRACK_COUNT);
    return Array.from({ length: count }, (_, index) => index);
  }

  Object.assign(window.Studio, {
    song: { BARS, STEPS_PER_BAR, TRACK_COUNT, MIX_TRACK, TEMPO: 116, SWING: 0.2, patterns, keySounds, songTracksAt },
  });
})();
