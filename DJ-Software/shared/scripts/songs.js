/*
 * Die Plattenkiste des Kurses: zwölf Songs als zweitaktige Schleifen. Ein Takt hat 16 Schritte.
 * `root` ist der Grundton als MIDI-Note, `isMinor` das Geschlecht. `chords` nennt je Takt die Stufe der Tonleiter, 0 ist der Grundakkord.
 * `measured` ist das Tempo, das die Analyse fälschlich findet. `code` ist die Tonart in Zahlen, die viele DJ-Programme zeigen.
 */
(() => {
  'use strict';

  const all = (distance, first = 0) => Array.from({ length: Math.ceil((16 - first) / distance) }, (_, index) => first + index * distance);
  const HOUSE = { kick: all(4), clap: [4, 12], openHat: all(4, 2), shaker: all(2, 1) };

  const songs = [
    {
      name: 'nachtbus', title: 'Nachtbus', style: 'House', tempo: 124, key: 'a-Moll', code: '8A', color: '#e9ab22',
      root: 57, isMinor: true, chords: [0, 5], drums: HOUSE,
      chord: { voice: 'piano', steps: [0, 3, 6, 11, 14] }, bass: [2, 6, 10, 13],
    },
    {
      name: 'kaugummi', title: 'Kaugummi', style: 'Funk', tempo: 100, key: 'C-Dur', code: '8B', color: '#efa3a6',
      root: 60, isMinor: false, chords: [0, 3], drums: { kick: [0, 6, 10], snare: [4, 12], hat: all(1), congaHigh: [7, 14] },
      chord: { voice: 'pluck', steps: [2, 5, 10, 13], isArpeggio: true }, bass: [0, 3, 6, 10, 14],
    },
    {
      name: 'rolltreppe', title: 'Rolltreppe', style: 'Drum & Bass', tempo: 174, measured: 87, key: 'h-Moll', code: '10A', color: '#ee6a34',
      root: 59, isMinor: true, chords: [0, 5], drums: { kick: [0, 10], snare: [4, 12], hat: all(2), shaker: all(2, 1) },
      chord: { voice: 'strings', steps: [0] }, bass: [0, 3, 6, 10, 13],
    },
    {
      name: 'hinterhof', title: 'Hinterhof', style: 'Hip-Hop', tempo: 86, key: 'd-Moll', code: '7A', color: '#8fbcd6',
      root: 50, isMinor: true, chords: [0, 3], drums: { kick: [0, 7, 10], snare: [4, 12], hat: all(2) },
      chord: { voice: 'brass', steps: [0, 6], octave: 12 }, bass: [0, 7, 10],
    },
    {
      name: 'discokugel', title: 'Discokugel', style: 'Disco', tempo: 120, key: 'D-Dur', code: '10B', color: '#a9d6bf',
      root: 62, isMinor: false, chords: [0, 4], drums: { kick: all(4), snare: [4, 12], openHat: all(4, 2), hat: all(4) },
      chord: { voice: 'strings', steps: [0, 8] }, bass: all(2),
    },
    {
      name: 'kellertreppe', title: 'Kellertreppe', style: 'Techno', tempo: 134, key: 'f-Moll', code: '4A', color: '#8a93b8',
      root: 53, isMinor: true, chords: [0, 0], drums: { kick: all(4), rim: [3, 6, 11, 14], openHat: all(4, 2) },
      chord: { voice: 'lead', steps: [0, 3, 8, 11], isArpeggio: true }, bass: [2, 3, 6, 7, 10, 11, 14, 15],
    },
    {
      name: 'sonntag', title: 'Sonntagskaffee', style: 'Lo-Fi', tempo: 78, key: 'F-Dur', code: '7B', color: '#d9a066',
      root: 53, isMinor: false, chords: [0, 5], drums: { kick: [0, 7, 10], rim: [4, 12], hat: all(2) },
      chord: { voice: 'piano', steps: [0, 6], octave: 12 }, bass: [0, 10],
    },
    {
      name: 'morgenlicht', title: 'Morgenlicht', style: 'House', tempo: 128, key: 'e-Moll', code: '9A', color: '#f08aa6',
      root: 64, isMinor: true, chords: [0, 5], drums: { kick: all(4), snare: [4, 12], hat: all(2), congaHigh: [3, 6, 11], congaLow: [8, 14] },
      chord: { voice: 'pluck', steps: all(2), isArpeggio: true }, bass: [0, 3, 6, 8, 11, 14],
    },
    {
      name: 'strandkorb', title: 'Strandkorb', style: 'Reggaeton', tempo: 94, key: 'B-Dur', code: '6B', color: '#f3cf5b',
      root: 58, isMinor: false, chords: [0, 3], drums: { kick: all(4), snare: [3, 6, 11, 14], hat: all(2) },
      chord: { voice: 'bell', steps: [0, 3, 6, 8, 11, 14], isArpeggio: true, octave: 12 }, bass: [0, 6, 8, 14],
    },
    {
      name: 'blitzeis', title: 'Blitzeis', style: 'Trance', tempo: 140, key: 'c-Moll', code: '5A', color: '#a8dbe2',
      root: 60, isMinor: true, chords: [0, 5], drums: { kick: all(4), clap: [4, 12], openHat: all(4, 2) },
      chord: { voice: 'pluck', steps: all(1), isArpeggio: true, octave: 12 }, bass: [2, 3, 6, 7, 10, 11, 14, 15],
    },
    {
      name: 'zebra', title: 'Zebrastreifen', style: 'Pop', tempo: 118, key: 'G-Dur', code: '9B', color: '#f0e2c4',
      root: 55, isMinor: false, chords: [0, 3], drums: { kick: all(4), clap: [4, 12], hat: all(2) },
      chord: { voice: 'piano', steps: [0, 4, 8, 12], octave: 12 }, bass: [0, 6, 8, 14],
    },
    {
      name: 'gummistiefel', title: 'Gummistiefel', style: 'Afrobeats', tempo: 108, key: 'g-Moll', code: '6A', color: '#93c47a',
      root: 55, isMinor: true, chords: [0, 3], drums: { kick: [0, 6, 8, 14], rim: [3, 6, 12], shaker: all(1), congaLow: [10, 13] },
      chord: { voice: 'choir', steps: [0] }, bass: [0, 6, 11],
    },
  ];

  window.Studio.crateSongs = songs;
})();
