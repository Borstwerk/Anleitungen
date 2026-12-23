/* Die Band unter dem Gesang: Beat, Bass und Akkorde. Spielt live und in den Hörvergleichen dieselben Noten. */
(() => {
  'use strict';

  const { findChords } = window.Studio.remixRules;
  const STEPS_PER_BAR = 16;

  const every = (distance, first = 0) => Array.from({ length: Math.ceil((STEPS_PER_BAR - first) / distance) }, (_, index) => first + index * distance);

  /** Schritte je Takt. `name` steht so im Speicher und darf sich nicht ändern. */
  const beats = [
    { name: 'house', label: 'House', drums: { kick: every(4), clap: [4, 12], openHat: every(4, 2), hat: every(2, 1) }, bass: every(4, 2), stabs: [0, 3, 6, 10, 13] },
    { name: 'hiphop', label: 'Hip-Hop', drums: { kick: [0, 7, 10], snare: [4, 12], hat: every(2) }, bass: [0, 7, 10], stabs: [0, 10] },
    { name: 'half', label: 'Halftime', drums: { kick: [0, 11], clap: [8], hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] }, bass: [0, 11], stabs: [0] },
    { name: 'none', label: 'Kein Beat', drums: {}, bass: [0], stabs: [0] },
  ];
  const TRIMS = { kick: 0.5, clap: 0.52, snare: 0.6, openHat: 0.62, hat: 0.5, strings: 1, piano: 0.7, bass: 0.62 };
  const LOWEST_BASS = 28;

  const findBeat = (name) => beats.find((beat) => beat.name === name) ?? beats[0];

  /** Grundton zwei Oktaven tiefer, aber nicht so tief, dass ihn kleine Lautsprecher verschlucken. */
  function bassNote([root]) {
    const note = root - 24;
    return note < LOWEST_BASS ? note + 12 : note;
  }

  /** Abstand bis zum nächsten Anschlag, der letzte klingt bis zum Taktende. */
  const lengthAt = (hits, step) => (hits.find((hit) => hit > step) ?? STEPS_PER_BAR) - step;

  /**
   * Plant ein Sechzehntel.
   * @param {{ beat: string, chords: string }} scene
   * @param {{ place: number, time: number, duration: number }} step `place` zählt Sechzehntel seit dem Anfang der Schleife
   */
  function playBand(synth, { beat, chords }, { place, time, duration }) {
    const { drums, bass, stabs } = findBeat(beat);
    const { chords: sequence } = findChords(chords);
    const step = place % STEPS_PER_BAR;
    const chord = sequence[Math.floor(place / STEPS_PER_BAR) % sequence.length];
    const play = (voice, options) => synth.play(voice, { time, trim: TRIMS[voice], velocity: 0.8, ...options });

    Object.entries(drums).forEach(([voice, hits]) => { if (hits.includes(step)) play(voice, {}); });
    if (bass.includes(step)) play('bass', { notes: [bassNote(chord)], duration: Math.min(lengthAt(bass, step), 6) * duration * 0.85 });
    if (stabs.includes(step)) play('piano', { notes: chord, duration: lengthAt(stabs, step) * duration * 0.8 });
    if (step === 0) chord.forEach((note) => play('strings', { notes: [note], duration: STEPS_PER_BAR * duration }));
    return { isKick: Boolean(drums.kick?.includes(step)), isSnare: Boolean((drums.clap ?? drums.snare)?.includes(step)) };
  }

  window.Studio.band = { beats, playBand };
})();
