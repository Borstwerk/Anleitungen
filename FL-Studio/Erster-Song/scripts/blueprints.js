/*
 * Vier Baupläne für den ersten Song: Tempo, Akkorde, Bass, Melodie und Beat.
 * Töne sind MIDI-Nummern, 60 ist das mittlere C und heißt in FL Studio C5. Zeiten zählen in Sechzehnteln.
 */
(() => {
  'use strict';

  const STEPS_PER_BAR = 16;
  const LOOP_BARS = 4;
  const LOOP_STEPS = LOOP_BARS * STEPS_PER_BAR;
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const MINOR = { root: 'A', scale: 'Minor Natural (Aeolian)', key: 'a-Moll', fiveNotes: 'A, C, D, E, G' };
  const MAJOR = { root: 'C', scale: 'Major (Ionian)', key: 'C-Dur', fiveNotes: 'C, D, E, G, A' };
  const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
  const chord = (name, ...notes) => ({ name, notes });

  /** Spuren in der Reihenfolge, in der sie in der Playlist stehen. */
  const tracks = [
    { name: 'drums', label: 'Drums', color: '#ee6a34' },
    { name: 'bass', label: 'Bass', color: '#8fbcd6' },
    { name: 'chords', label: 'Akkorde', color: '#efa3a6' },
    { name: 'melody', label: 'Melodie', color: '#e9ab22' },
  ];

  /**
   * `melody` sind Paare aus Schritt und Ton. `sounds` nennt je Stimme den Klang im Browser und seinen Pegel,
   * `instruments` den Vorschlag für FL Studio.
   */
  const styles = [
    {
      name: 'pop', label: 'Pop', mood: 'fröhlich und eingängig', tempo: 100, ...MAJOR, hull: '#fff6e3',
      chords: [chord('C', 60, 64, 67), chord('G', 59, 62, 67), chord('Am', 57, 60, 64), chord('F', 57, 60, 65)],
      bass: [36, 31, 33, 29], bassSteps: [0, 6, 8, 11],
      beat: { kick: [0, 8, 10], snare: [4, 12], hat: EIGHTHS },
      melody: [[0, 72], [2, 72], [4, 74], [6, 76], [10, 74], [12, 72], [16, 71], [18, 71], [20, 72], [22, 74], [26, 71], [28, 67], [32, 69], [34, 69], [36, 71], [38, 72], [42, 76], [44, 74], [48, 72], [52, 74], [56, 72]],
      sounds: { snare: ['clap', 0.5], hat: ['hat', 0.5], chords: ['piano', 0.7], melody: ['lead', 0.5] },
      instruments: { chords: 'FL Keys', melody: 'ein Synth aus FLEX' },
    },
    {
      name: 'hiphop', label: 'Hip-Hop', mood: 'entspannt, mit kräftigem Beat', tempo: 90, ...MINOR, hull: '#a9d6bf',
      chords: [chord('Am', 57, 60, 64), chord('F', 57, 60, 65), chord('C', 55, 60, 64), chord('G', 55, 59, 62)],
      bass: [33, 29, 36, 31], bassSteps: [0, 6, 8, 11],
      beat: { kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 13, 14, 15] },
      melody: [[0, 76], [3, 74], [6, 72], [8, 69], [16, 72], [19, 74], [22, 76], [24, 79], [32, 76], [35, 74], [38, 72], [40, 74], [48, 72], [51, 69], [54, 67], [56, 69]],
      sounds: { snare: ['snare', 0.7], hat: ['hat', 0.5], chords: ['piano', 0.7], melody: ['bell', 0.9] },
      instruments: { chords: 'FL Keys', melody: 'ein weicher Synth aus FLEX' },
    },
    {
      name: 'house', label: 'House', mood: 'tanzbar, mit durchgehender Kick', tempo: 124, ...MINOR, hull: '#8fbcd6',
      chords: [chord('Am', 57, 60, 64), chord('F', 57, 60, 65), chord('C', 55, 60, 64), chord('G', 55, 59, 62)],
      bass: [45, 41, 48, 43], bassSteps: [2, 6, 10, 14],
      beat: { kick: [0, 4, 8, 12], snare: [4, 12], openHat: [2, 6, 10, 14] },
      melody: [[0, 81], [3, 81], [6, 79], [8, 76], [11, 76], [14, 74], [16, 76], [24, 72], [27, 72], [30, 74], [32, 76], [35, 76], [38, 79], [40, 81], [48, 79], [51, 76], [54, 74], [56, 72]],
      sounds: { snare: ['clap', 0.5], openHat: ['openHat', 0.75], chords: ['choir', 0.55], melody: ['pluck', 1.1] },
      instruments: { chords: 'eine Orgel oder Fläche aus FLEX', melody: 'ein Pluck aus FLEX' },
    },
    {
      name: 'lofi', label: 'Lo-Fi', mood: 'ruhig, mit weichen Akkorden', tempo: 80, ...MAJOR, hull: '#d3b9a0',
      chords: [chord('Fmaj7', 53, 57, 60, 64), chord('Em7', 52, 55, 59, 62), chord('Dm7', 50, 53, 57, 60), chord('Cmaj7', 48, 52, 55, 59)],
      bass: [29, 28, 26, 24], bassSteps: [0, 6, 8, 11],
      beat: { kick: [0, 10], snare: [4, 12], hat: EIGHTHS },
      melody: [[0, 76], [4, 74], [6, 72], [8, 69], [16, 74], [20, 72], [22, 71], [24, 67], [32, 72], [36, 71], [38, 69], [40, 64], [48, 67], [52, 69], [56, 72]],
      sounds: { snare: ['rim', 0.9], hat: ['hat', 0.35], chords: ['piano', 0.62], melody: ['piano', 0.8] }, isMuffled: true,
      instruments: { chords: 'FL Keys', melody: 'FL Keys, leise und sparsam gespielt' },
    },
  ];
  const drumLabels = { kick: 'Kick', snare: 'Snare oder Clap', hat: 'Hi-Hat', openHat: 'Offene Hi-Hat' };
  const TRIMS = { kick: 0.5, bass: 0.4, voice: 0.8 };

  const findStyle = (name) => styles.find((style) => style.name === name);
  const noteName = (note) => `${NAMES[note % 12]}${Math.floor(note / 12)}`;

  /** Noten einer Spur für die vier Takte, mit Anfang und Länge in Sechzehnteln. */
  function listNotes({ chords, bass, bassSteps, melody }, track) {
    if (track === 'chords') {
      return chords.flatMap(({ notes }, bar) => notes.map((note) => ({ start: bar * STEPS_PER_BAR, length: STEPS_PER_BAR, note })));
    }
    if (track === 'bass') {
      return bass.flatMap((note, bar) => bassSteps.map((step) => ({ start: bar * STEPS_PER_BAR + step, length: 2, note })));
    }
    return melody.map(([start, note], index) => {
      const next = melody[index + 1]?.[0] ?? LOOP_STEPS;
      return { start, length: Math.min(next - start, 4), note };
    });
  }

  /** Die Stimme antwortet am Ende jedes zweiten Takts, dort lässt die Melodie Platz. */
  function planVoice({ chords }, place) {
    const bar = Math.floor(place / STEPS_PER_BAR);
    const hook = { 10: 1, 12: 2, 14: 1 }[place % STEPS_PER_BAR];
    if (bar % 2 === 0 || !hook) return [];
    return [{ track: 'voice', voice: 'chop', trim: TRIMS.voice, velocity: 0.8, notes: [chords[bar].notes[hook] + 12], length: 1.8 }];
  }

  /**
   * @param {Set<string>} parts Spuren, die spielen, dazu wahlweise `voice`
   * @param {number} place Sechzehntel innerhalb der vier Takte
   * @returns {{ track, voice, trim, velocity, notes, length }[]} `length` in Sechzehnteln
   */
  function planStep(style, parts, place) {
    const { sounds, beat } = style;
    const step = place % STEPS_PER_BAR;
    const planned = [];
    const add = (track, [voice, trim], details = {}) => planned.push({ track, voice, trim, velocity: 0.8, notes: [], length: 1, ...details });
    if (parts.has('drums')) {
      Object.entries(beat).forEach(([drum, steps]) => {
        if (steps.includes(step)) add('drums', sounds[drum] ?? ['kick', TRIMS.kick]);
      });
    }
    ['bass', 'chords', 'melody'].filter((track) => parts.has(track)).forEach((track) => {
      const due = listNotes(style, track).filter(({ start }) => start === place);
      if (due.length) add(track, sounds[track] ?? ['bass', TRIMS.bass], { notes: due.map(({ note }) => note), length: due[0].length * 0.95 });
    });
    if (parts.has('voice')) planned.push(...planVoice(style, place));
    return planned;
  }

  window.Studio.blueprints = { tracks, styles, drumLabels, findStyle, noteName, listNotes, planStep, STEPS_PER_BAR, LOOP_STEPS };
})();
