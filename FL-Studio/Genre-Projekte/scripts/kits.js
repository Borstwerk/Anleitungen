/*
 * Die drei Bausätze: Spuren, Noten und Bauschritte.
 *
 * Eine Spur ist ein Schlagmuster (`pattern`), eine Notenfolge (`notes`) oder ein Effekt (`effect`).
 * Muster: ein Zeichen pro Sechzehntel, `.` aus, `g` leise, `x` normal, `X` laut.
 * Noten: [Schritt, Länge in Schritten, Ton oder Akkord], über vier Takte, also 64 Schritte. 60 heißt in FL Studio C5.
 */
(() => {
  'use strict';

  const BARS = 4;
  const STEPS_PER_BAR = 16;
  const LENGTH = BARS * STEPS_PER_BAR;

  const everyBar = (bar) => bar.repeat(BARS);
  /** Schreibt Noten taktweise auf: Schritt 0 bis 15 innerhalb des Takts. */
  const byBar = (...bars) => bars.flatMap((notes, bar) => notes.map(([step, length, pitch]) => [bar * STEPS_PER_BAR + step, length, pitch]));
  const eighths = (...pitches) => pitches.map((pitch, index) => [index * 2, 2, pitch]);
  const offbeats = (pitch) => [2, 6, 10, 14].map((step) => [step, 2, pitch]);

  const COLOR = {
    drums: '#e2592a', drumsLight: '#f08a4b', hats: '#e9ab22', chords: '#6fa8c9', bass: '#8f6fc4', melody: '#e8759c', cheese: '#e9ab22', effect: '#7fbf9f',
    plain: '#cdb894', finish: '#c23c12',
  };

  const kits = {
    trap: {
      name: 'Trap', model: 'Mausefalle', tempo: 140, key: 'c-Moll', swing: 0,
      layers: {
        melody: {
          role: 'melody', label: 'Glocken', color: COLOR.cheese, sound: 'bell',
          notes: byBar(eighths(75, 72, 79, 72, 75, 72, 77, 75), eighths(75, 72, 79, 72, 75, 72, 74, 72),
            eighths(75, 72, 80, 72, 75, 72, 79, 77), eighths(74, 70, 77, 70, 74, 70, 79, 77)),
        },
        chords: { role: 'chords', label: 'Akkorde', color: COLOR.melody, sound: 'pad', notes: [[0, 32, [60, 63, 67]], [32, 16, [56, 60, 63]], [48, 16, [58, 62, 65]]] },
        hat: { role: 'drums', label: 'Hi-Hat', color: COLOR.chords, voices: ['hat'], pattern: everyBar('x.x.x.x.x.x.x.x.') },
        snare: { role: 'drums', label: 'Snare und Clap', color: COLOR.drums, voices: ['snare', 'clap'], pattern: everyBar('........X.......') },
        kick: { role: 'drums', label: 'Kick', color: COLOR.drumsLight, voices: ['kick'], pattern: `${'X.....x...X.....'.repeat(3)}X.....x...x.x...` },
        bass: {
          role: 'bass', label: '808', color: COLOR.bass, sound: 'boom',
          notes: [[0, 6, 36], [6, 4, 36], [10, 6, 36], [16, 6, 36], [22, 4, 36], [26, 7, 36], [32, 6, 44], [38, 4, 44], [42, 6, 44], [48, 6, 46], [54, 4, 46], [58, 6, 46]],
        },
        // Schritt → Zahl der Schläge, verteilt auf eine Achtel
        rolls: { role: 'drums', label: 'Hi-Hat-Rolls', color: COLOR.chords, effect: 'rolls', target: 'hat', at: { 14: 2, 30: 3, 46: 2, 56: 2, 60: 4, 62: 3 } },
      },
      steps: [
        { piece: 'Brett', color: COLOR.plain }, { piece: 'Käse', adds: ['melody'] }, { piece: 'Wand', adds: ['chords'] },
        { piece: 'Feder', adds: ['hat'] }, { piece: 'Bügel', adds: ['snare'] }, { piece: 'Klammern', adds: ['kick'] },
        { piece: 'Haltestange', adds: ['bass'] }, { piece: 'Auslöser', adds: ['rolls'] },
        { piece: 'Maus', color: COLOR.plain }, { piece: 'Fahne', color: COLOR.finish },
      ],
    },
    house: {
      name: 'House', model: 'Haus', tempo: 124, key: 'a-Moll', swing: 10,
      layers: {
        kick: { role: 'drums', label: 'Kick', color: COLOR.drums, voices: ['kick'], pattern: everyBar('X...X...X...X...') },
        clap: { role: 'drums', label: 'Clap', color: COLOR.drumsLight, voices: ['clap'], pattern: everyBar('....X.......X...') },
        hat: { role: 'drums', label: 'Hi-Hat zu', color: COLOR.hats, voices: ['hat'], pattern: everyBar('x..gx..gx..gx..g') },
        openHat: { role: 'drums', label: 'Hi-Hat offen', color: COLOR.hats, voices: ['openHat'], pattern: everyBar('..x...x...x...x.') },
        chords: { role: 'chords', label: 'Akkord-Stabs', color: COLOR.chords, sound: 'pluck', notes: byBar(offbeats([57, 60, 64]), offbeats([57, 60, 65]), offbeats([55, 60, 64]), offbeats([55, 59, 62])) },
        bass: { role: 'bass', label: 'Bass', color: COLOR.bass, sound: 'offbeat', notes: byBar(offbeats(45), offbeats(41), offbeats(48), offbeats(43)) },
        sidechain: { role: 'sound', label: 'Sidechain', color: COLOR.effect, effect: 'sidechain' },
        melody: {
          role: 'melody', label: 'Lead', color: COLOR.melody, sound: 'lead',
          notes: byBar([[0, 4, 76], [4, 2, 74], [6, 2, 72], [8, 8, 69]], [[0, 4, 77], [4, 2, 76], [6, 2, 74], [8, 8, 72]],
            [[0, 4, 76], [4, 2, 79], [6, 2, 76], [8, 8, 72]], [[0, 4, 74], [4, 2, 71], [6, 2, 74], [8, 8, 76]]),
        },
        shaker: { role: 'drums', label: 'Shaker', color: COLOR.effect, voices: ['shaker'], pattern: everyBar('gxxxgxxxgxxxgxxx') },
      },
      steps: [
        { piece: 'Grundstück', color: '#7fbf9f' }, { piece: 'Fundament', adds: ['kick'] }, { piece: 'Wände', adds: ['clap', 'hat', 'openHat'] },
        { piece: 'Fenster', adds: ['chords'] }, { piece: 'Tür', adds: ['bass'] }, { piece: 'Giebel', adds: ['sidechain'] },
        { piece: 'Dach', adds: ['melody'] }, { piece: 'Schornstein', adds: ['shaker'] },
        { piece: 'Baum', color: '#4f8f74' }, { piece: 'Fahne', color: COLOR.finish },
      ],
    },
    lofi: {
      name: 'Lo-Fi', model: 'Kassettenrekorder', tempo: 82, key: 'F-Dur', swing: 60,
      layers: {
        chords: { role: 'chords', label: 'E-Piano', color: COLOR.chords, sound: 'keys', isStrummed: true, notes: [[0, 16, [55, 58, 62, 65]], [16, 16, [52, 55, 58, 60]], [32, 16, [53, 57, 60, 64]], [48, 16, [50, 53, 57, 60]]] },
        kick: { role: 'drums', label: 'Kick', color: COLOR.drums, voices: ['kick'], pattern: everyBar('X......X..X.....') },
        snare: { role: 'drums', label: 'Snare', color: COLOR.drumsLight, voices: ['snare'], pattern: everyBar('....X.......X...') },
        hat: { role: 'drums', label: 'Hi-Hat', color: COLOR.hats, voices: ['hat'], pattern: everyBar('x.xgx.xgx.xgx.xg') },
        bass: { role: 'bass', label: 'Bass', color: COLOR.bass, sound: 'round', notes: [[0, 7, 43], [10, 4, 50], [16, 7, 48], [26, 4, 43], [32, 7, 41], [42, 4, 48], [48, 7, 38], [58, 4, 45]] },
        melody: { role: 'melody', label: 'Melodie', color: COLOR.melody, sound: 'flute', notes: [[4, 4, 74], [8, 2, 72], [10, 6, 70], [20, 4, 76], [24, 2, 74], [26, 6, 72], [36, 4, 69], [40, 2, 72], [42, 6, 76], [52, 4, 74], [56, 8, 69]] },
        vinyl: { role: 'sound', label: 'Vinyl und Filter', color: COLOR.effect, effect: 'vinyl' },
        humanize: { role: 'feel', label: 'Humanize', color: COLOR.plain, effect: 'humanize' },
      },
      steps: [
        { piece: 'Füße', color: '#6b5560' }, { piece: 'Gehäuse', adds: ['chords'] }, { piece: 'Kassette', adds: ['kick', 'snare', 'hat'] },
        { piece: 'Lautsprecher', adds: ['bass'] }, { piece: 'Antenne', adds: ['melody'] }, { piece: 'Klappe', adds: ['vinyl'] },
        { piece: 'Griff', adds: ['humanize'] }, { piece: 'Tasten', color: COLOR.hats }, { piece: 'Fahne', color: COLOR.finish },
      ],
    },
  };

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  /** Schreibweise des Piano Rolls: englisch, das mittlere C heißt C5. */
  const noteName = (note) => `${NOTE_NAMES[note % 12]}${Math.floor(note / 12)}`;

  /** Alle Spuren, die bis einschließlich `step` eingebaut sind. */
  const layersUntil = (kit, step) => kit.steps.slice(0, step + 1).flatMap(({ adds = [] }) => adds);

  /** Ein Teil hat die Farbe seiner Spur, Teile ohne Spur bringen eine eigene mit. */
  const colorOf = (kit, { color, adds }) => color ?? kit.layers[adds[0]].color;

  Object.assign(window.Studio, { kits, kitRules: { BARS, STEPS_PER_BAR, LENGTH, noteName, layersUntil, colorOf } });
})();
