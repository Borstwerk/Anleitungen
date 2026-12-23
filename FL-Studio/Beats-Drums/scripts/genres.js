/*
 * Spuren und Genres des Drum-Labors.
 * Muster: ein Zeichen pro Sechzehntel. `.` aus, `g` leise (Ghost Note), `x` normal, `X` laut.
 */
(() => {
  'use strict';

  /** Die `id` ist zugleich der Name des Klangs in synth.js. */
  const drumTracks = [
    { id: 'kick', name: 'Kick', color: '#e9ab22' },
    { id: 'snare', name: 'Snare', color: '#ee6a34' },
    { id: 'clap', name: 'Clap', color: '#efa3a6' },
    { id: 'hat', name: 'Hi-Hat zu', color: '#a9d6bf' },
    { id: 'openHat', name: 'Hi-Hat offen', color: '#8fbcd6' },
    { id: 'rim', name: 'Rim', color: '#f0e2c4' },
  ];

  const genres = {
    house: {
      name: 'House', tempo: 124, swing: 10,
      patterns: { kick: 'X...X...X...X...', clap: '....X.......X...', hat: 'x..gx..gx..gx..g', openHat: '..x...x...x...x.' },
      about: 'Kick auf jedem Schlag, Clap auf 2 und 4, offene Hi-Hat dazwischen. Die Cut-Gruppe hält die offene Hat kurz.',
      facts: { tempo: '120 bis 128', kick: 'jeder Schlag', snare: 'Clap auf 2 und 4', hats: 'offen auf dem Off-Beat', typical: 'wenig Swing, Cut-Gruppe für die Hats' },
    },
    techno: {
      name: 'Techno', tempo: 132,
      patterns: { kick: 'X...X...X...X...', clap: '....x.......x...', hat: '..x...x...x...x.', rim: '...x..x....x..x.' },
      about: 'Wie House, aber gerader und härter. Kein Swing, die Rim-Schläge sorgen für Bewegung.',
      facts: { tempo: '125 bis 140', kick: 'jeder Schlag, oft hart', snare: 'leise oder gar keine', hats: 'Off-Beat, gerade', typical: 'kein Swing, Bewegung über Percussion' },
    },
    hiphop: {
      name: 'Hip-Hop', tempo: 90, swing: 55, snareDelay: 6, isHumanized: true,
      patterns: { kick: 'X.....x...X.....', snare: '....X..g....X.g.', hat: 'x.x.x.x.x.x.x.x.' },
      about: 'Boom Bap: Kick auf 1 und rund um die 3, Snare auf 2 und 4, dazu zwei leise Ghost Notes. Der Swing schiebt die erste davon nach hinten.',
      facts: { tempo: '85 bis 95', kick: '1 und rund um die 3, wandert', snare: '2 und 4, mit Ghost Notes', hats: 'Achtel', typical: 'viel Swing, Humanize' },
    },
    trap: {
      name: 'Trap', tempo: 140,
      patterns: { kick: 'X.....x...X.....', snare: '........X.......', clap: '........X.......', hat: 'x.x.x.xxx.x.x.xx' },
      rolls: { hat: { 6: 3, 12: 2, 14: 4 } },
      about: 'Halftime: Snare und Clap nur auf der 3. Die Hi-Hats laufen in Achteln mit schnellen Rolls.',
      facts: { tempo: '130 bis 150, halftime', kick: 'sparsam, oft mit 808-Bass', snare: 'nur auf der 3', hats: 'Achtel und Sechzehntel mit Rolls', typical: 'Rolls im Piano Roll, Lautstärke ansteigend' },
    },
    drumAndBass: {
      name: 'Drum & Bass', tempo: 174,
      patterns: { kick: 'X.........X.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', rim: '...g......g....g' },
      about: 'Two-Step: Kick auf 1 und eine Achtel nach der 3, Snare auf 2 und 4. Sehr schnell, trotzdem viel Luft.',
      facts: { tempo: '170 bis 176', kick: '1 und eine Achtel nach der 3', snare: '2 und 4', hats: 'Achtel oder Sechzehntel', typical: 'Breakbeats als Sample' },
    },
    reggaeton: {
      name: 'Reggaeton', tempo: 95,
      patterns: { kick: 'X...X...X...X...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.' },
      about: 'Dembow: Die Kick läuft gerade, die Snare stolpert auf Schritt 4, 7, 12 und 15 dagegen.',
      facts: { tempo: '90 bis 100', kick: 'jeder Schlag', snare: 'Schritt 4, 7, 12 und 15', hats: 'Achtel', typical: 'der Snare-Rhythmus ist das Erkennungszeichen' },
    },
    lofi: {
      name: 'Lo-Fi', tempo: 80, swing: 62, snareDelay: 22, isHumanized: true,
      patterns: { kick: 'X......X..X.....', snare: '....X.......X...', hat: 'x.xgx.xgx.xgx.xg' },
      about: 'Langsam, viel Swing, Snare hinter dem Raster, leise Zwischen-Hats. Klingt müde und gemütlich.',
      facts: { tempo: '70 bis 90', kick: 'locker, wie live gespielt', snare: '2 und 4, etwas später', hats: 'Achtel mit leisen Zwischenschlägen', typical: 'viel Swing, Shift, Humanize' },
    },
  };

  Object.assign(window.Studio, { drumTracks, genres });
})();
