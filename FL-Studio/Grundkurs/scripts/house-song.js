/*
 * Der Song des Hauses: Klänge, Steps, Noten, Clips und Pegel, dazu der Plan, was in welchem Sechzehntel klingt.
 * Reine Regeln ohne Ton und ohne Anzeige, damit Abspielen, Haus und Export dasselbe Stück meinen.
 */
(() => {
  'use strict';

  const { CHORDS, progressions, MELODY_NOTES } = window.Studio.theory;

  const STEPS_PER_BAR = 16;
  const MELODY_STEPS = 16; // Achtel, also zwei Takte
  const BARS_PER_CLIP = 2;
  const CLIPS = 8;
  const LOOP_STEPS = 4 * STEPS_PER_BAR; // eine Runde durch die vier Akkorde
  const SONG_STEPS = CLIPS * BARS_PER_CLIP * STEPS_PER_BAR;
  const TEMPO = { min: 60, max: 180 };
  const HEADROOM = 0.75; // damit die Summe in der Grundstellung Luft bis 0 dB hat
  const BASS_STEPS = { 0: 3, 3: 3, 6: 2, 8: 3, 11: 3, 14: 2 }; // Schritt: Länge in Schritten
  const CHORD_STEPS = { 0: 7, 8: 7 };

  /** Reihenfolge der Fenster ist der Weg eines Songs. `key` ist die Taste auf dieser Seite, `cap` die in FL Studio. */
  const rooms = [
    { name: 'browser', title: 'Browser', key: '8', cap: { mac: 'Option+F8', windows: 'Alt+F8' }, color: '#8fbcd6' },
    { name: 'rack', title: 'Channel Rack', key: '6', cap: { mac: 'F6', windows: 'F6' }, color: '#ee6a34' },
    { name: 'piano', title: 'Piano Roll', key: '7', cap: { mac: 'F7', windows: 'F7' }, color: '#efa3a6' },
    { name: 'playlist', title: 'Playlist', key: '5', cap: { mac: 'F5', windows: 'F5' }, color: '#a9d6bf' },
    { name: 'mixer', title: 'Mixer', key: '9', cap: { mac: 'F9', windows: 'F9' }, color: '#e9ab22' },
  ];

  const tracks = [
    { name: 'drums', label: 'Drums', color: '#ee6a34' },
    { name: 'bass', label: 'Bass', color: '#8fbcd6' },
    { name: 'chords', label: 'Akkorde', color: '#efa3a6' },
    { name: 'melody', label: 'Melodie', color: '#e9ab22' },
  ];

  const drums = [
    { name: 'kick', label: 'Kick', job: 'das Fundament' },
    { name: 'clap', label: 'Clap', job: 'der Backbeat' },
    { name: 'hat', label: 'Hi-Hat', job: 'der Antrieb' },
  ];

  /** Je Klang: Stimme des Synthesizers und Pegel. Die Pegel sind gemessen, siehe README. */
  const kits = {
    club: {
      label: 'Club',
      voices: { kick: ['kick', 0.42], clap: ['clap', 0.42], hat: ['hat', 0.42], bass: ['bass', 0.36], chords: ['piano', 0.5], melody: ['pluck', 1.1] },
    },
    street: {
      label: 'Straße',
      voices: { kick: ['kick', 0.42], clap: ['snare', 0.34], hat: ['shaker', 0.8], bass: ['bass', 0.36], chords: ['brass', 0.75], melody: ['lead', 0.7] },
    },
    cloud: {
      label: 'Wolke',
      voices: { kick: ['congaLow', 0.85], clap: ['rim', 0.5], hat: ['shaker', 0.9], bass: ['bass', 0.36], chords: ['choir', 0.55], melody: ['bell', 0.75] },
    },
  };

  /** So klingt es, solange im Browser noch nichts ausgesucht ist. */
  const BEEPS = {
    voices: { kick: ['beep', 1], clap: ['beep', 0.5], hat: ['beep', 0.3], bass: ['beep', 0.6], chords: ['beep', 0.22], melody: ['beep', 0.4] },
    drumNotes: { kick: [36], clap: [67], hat: [91] },
  };

  /** Pegel, bevor jemand gemischt hat: die Melodie schreit, der Beat verschwindet. */
  const UNMIXED = { drums: 0.45, bass: 0.7, chords: 1.5, melody: 1.8 };

  const beats = [
    { name: 'house', label: 'House', kick: [0, 4, 8, 12], clap: [4, 12], hat: [2, 6, 10, 14] },
    { name: 'hiphop', label: 'Hip-Hop', kick: [0, 7, 10], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { name: 'trap', label: 'Trap', kick: [0, 6, 14], clap: [8], hat: [0, 2, 4, 6, 7, 8, 10, 12, 13, 14, 15] },
    { name: 'empty', label: 'Leeren', kick: [], clap: [], hat: [] },
  ];

  const toRow = (steps) => Array.from({ length: STEPS_PER_BAR }, (_, step) => steps.includes(step));
  const toSteps = (beat) => Object.fromEntries(drums.map(({ name }) => [name, toRow(beat[name])]));
  const toClips = (text) => [...text].map((sign) => sign === 'x');

  const arrangements = [
    { name: 'song', label: 'Mit Spannung', clips: { drums: '.xxx.xx.', bass: '..xx.xx.', chords: 'xxxxxxxx', melody: '...xxxx.' } },
    { name: 'loop', label: 'Alles immer', clips: { drums: 'xxxxxxxx', bass: 'xxxxxxxx', chords: 'xxxxxxxx', melody: 'xxxxxxxx' } },
    { name: 'empty', label: 'Leeren', clips: { drums: '........', bass: '........', chords: '........', melody: '........' } },
  ];

  const readClips = ({ clips }) => Object.fromEntries(tracks.map(({ name }) => [name, toClips(clips[name])]));

  const createSong = () => ({
    kit: 'club',
    tempo: 120,
    steps: toSteps(beats[0]),
    progression: 'epic',
    melody: [2, null, 3, 4, null, 4, 3, null, 2, null, 1, 0, null, 1, 2, null], // Zeile in MELODY_NOTES
    clips: readClips(arrangements[0]),
    levels: { drums: 75, bass: 75, chords: 75, melody: 75 },
    reverb: 50,
  });

  const chordAt = (song, position) => {
    const { chords } = progressions.find(({ name }) => name === song.progression);
    return chords[Math.floor(position / STEPS_PER_BAR) % chords.length];
  };
  const clipAt = (position) => Math.floor(position / (BARS_PER_CLIP * STEPS_PER_BAR)) % CLIPS;
  const lengthOf = (song) => (SONG_STEPS * 60) / song.tempo / 4;
  /** Regler zu Lautstärke: 75 ist unverändert, 100 sind knapp neun Dezibel mehr. */
  const toGain = (level) => (level / 75) ** 3.5;

  /**
   * Alle Töne eines Sechzehntels.
   * @param {Set<string>} open offene Fenster: Jedes bringt seinen Teil zum Klang
   * @returns {{ track, part, voice, trim, velocity, length, notes }[]} `length` in Schritten
   */
  function planStep(song, open, position) {
    const isArranged = open.has('playlist');
    const step = position % STEPS_PER_BAR;
    const plays = (track) => !isArranged || song.clips[track][clipAt(position)];
    const { voices, drumNotes = {} } = open.has('browser') ? kits[song.kit] : BEEPS;
    const sounds = [];

    function add(track, part, details) {
      if (!plays(track)) return;
      const [voice, balance] = voices[part];
      const level = open.has('mixer') ? toGain(song.levels[track]) : UNMIXED[track];
      sounds.push({ track, part, voice, trim: balance * level * HEADROOM, velocity: 0.8, length: 1, notes: drumNotes[part] ?? [], ...details });
    }

    if (open.has('rack')) {
      drums.forEach(({ name }) => {
        // Hi-Hats zwischen den Schlägen etwas leiser, sonst klingt es nach Nähmaschine.
        const velocity = name === 'hat' && step % 4 !== 2 ? 0.5 : 0.85;
        if (song.steps[name][step]) add('drums', name, { velocity });
      });
    }
    if (open.has('piano')) {
      const chord = CHORDS[chordAt(song, position)];
      if (BASS_STEPS[step]) add('bass', 'bass', { notes: [chord.bass], length: BASS_STEPS[step] });
      if (CHORD_STEPS[step]) add('chords', 'chords', { notes: chord.notes, length: CHORD_STEPS[step] });
      const row = step % 2 ? null : song.melody[(position / 2) % MELODY_STEPS];
      if (row !== null) add('melody', 'melody', { notes: [MELODY_NOTES[row]], length: 2 });
    }
    return sounds;
  }

  const tasks = [
    { label: 'Four on the floor', text: 'Kick auf jede Zählzeit: Schritt 1, 5, 9 und 13.', isSolved: ({ kick }) => [0, 4, 8, 12].every((step) => kick[step]) },
    { label: 'Backbeat', text: 'Clap auf die 2 und die 4: Schritt 5 und 13.', isSolved: ({ clap }) => clap[4] && clap[12] },
    { label: 'Offbeat', text: 'Hi-Hat genau zwischen die Zählzeiten: Schritt 3, 7, 11 und 15.', isSolved: ({ hat }) => [2, 6, 10, 14].every((step) => hat[step]) },
  ];

  Object.assign(window.Studio, {
    houseSong: {
      STEPS_PER_BAR, MELODY_STEPS, BARS_PER_CLIP, CLIPS, LOOP_STEPS, SONG_STEPS, TEMPO,
      rooms, tracks, drums, kits, beats, arrangements, tasks,
      createSong, toSteps, readClips, chordAt, clipAt, lengthOf, planStep,
    },
  });
})();
